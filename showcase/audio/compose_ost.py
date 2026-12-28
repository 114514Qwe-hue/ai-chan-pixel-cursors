"""
《Gemini 娘 · 32 种动态像素鼠标指针》方案 A 原创配乐与全套音效合成器
曲名：《Starlight Grid Paper（星光方格纸）》
风格：现代 Kawaii Future Bass × 8-bit 像素风格点缀（120 BPM · D 大调 · 106.0 秒）

输出文件（位于 showcase/audio/）：
- timeline.json   : 全片唯一节拍与事件真源（Remotion 共用）
- bgm_only.wav    : 纯原创 BGM（44.1kHz 16-bit 立体声）
- sfx_only.wav    : 纯全套交互音效 + 32 级上行解锁音 + 速度联动纸张滑动底噪
- master_mix.wav  : BGM + SFX 完整母带混音版
- master_mix.mp3  : 320kbps 试听版（由 ffmpeg 编码）
"""
from __future__ import annotations

import math
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, filtfilt, lfilter

from timeline import (
    BEAT_SEC,
    BPM,
    DURATION_SEC,
    SCROLL_SPEED_KEYFRAMES,
    SFX_EVENTS,
    UNLOCKS,
    export_json,
)

SR = 44100
N_SAMPLES = int(DURATION_SEC * SR)
OUT_DIR = Path(__file__).resolve().parent


# ============================================================
# 基础音频与滤波工具
# ============================================================
def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def lowpass(sig: np.ndarray, cutoff_hz: float, order: int = 2) -> np.ndarray:
    nyq = SR * 0.5
    wn = max(0.001, min(0.98, cutoff_hz / nyq))
    b, a = butter(order, wn, btype="low")
    return lfilter(b, a, sig)


def highpass(sig: np.ndarray, cutoff_hz: float, order: int = 2) -> np.ndarray:
    nyq = SR * 0.5
    wn = max(0.001, min(0.98, cutoff_hz / nyq))
    b, a = butter(order, wn, btype="high")
    return lfilter(b, a, sig)


def bandpass(sig: np.ndarray, lo_hz: float, hi_hz: float, order: int = 2) -> np.ndarray:
    nyq = SR * 0.5
    w1 = max(0.001, min(0.95, lo_hz / nyq))
    w2 = max(w1 + 0.005, min(0.98, hi_hz / nyq))
    b, a = butter(order, [w1, w2], btype="band")
    return lfilter(b, a, sig)


def adsr(n: int, a: float, d: float, s: float, r: float) -> np.ndarray:
    """快速自然 ADSR 包络（秒）。"""
    env = np.zeros(n, dtype=np.float64)
    na = max(1, min(n, int(a * SR)))
    nd = max(1, min(n - na, int(d * SR)))
    nr = max(1, min(n, int(r * SR)))
    ns = max(0, n - na - nd - nr)
    idx = 0
    env[idx:idx + na] = np.linspace(0.0, 1.0, na, endpoint=False)
    idx += na
    if nd > 0:
        env[idx:idx + nd] = np.linspace(1.0, s, nd, endpoint=False)
        idx += nd
    if ns > 0:
        env[idx:idx + ns] = s
        idx += ns
    rem = n - idx
    if rem > 0:
        start_val = env[idx - 1] if idx > 0 else s
        env[idx:] = np.linspace(start_val, 0.0, rem)
    return env


def mix_stereo(buf: np.ndarray, sig: np.ndarray, start_sec: float, gain: float = 1.0, pan: float = 0.0) -> None:
    """将单声道或立体声片段叠加到全局立体声缓冲 buf[2, N]。pan in [-1, 1]。"""
    i0 = int(round(start_sec * SR))
    if i0 >= N_SAMPLES:
        return
    if sig.ndim == 1:
        n = sig.shape[0]
        if i0 < 0:
            sig = sig[-i0:]
            n = sig.shape[0]
            i0 = 0
        i1 = min(N_SAMPLES, i0 + n)
        if i1 <= i0:
            return
        seg = sig[: i1 - i0] * gain
        ang = (pan + 1.0) * (math.pi / 4.0)
        buf[0, i0:i1] += seg * math.cos(ang)
        buf[1, i0:i1] += seg * math.sin(ang)
    else:
        n = sig.shape[1]
        if i0 < 0:
            sig = sig[:, -i0:]
            n = sig.shape[1]
            i0 = 0
        i1 = min(N_SAMPLES, i0 + n)
        if i1 <= i0:
            return
        buf[0, i0:i1] += sig[0, : i1 - i0] * gain
        buf[1, i0:i1] += sig[1, : i1 - i0] * gain


# ============================================================
# 现代电子乐 × 8-bit 风格核心音色合成器
# ============================================================
def bandlimited_pulse(phase: np.ndarray, duty: float = 0.5, harmonics: int = 10) -> np.ndarray:
    """限带傅里叶方波/脉冲波，清脆有 8-bit 像素味但绝无刺耳混叠杂音。"""
    out = np.zeros_like(phase)
    for k in range(1, harmonics + 1):
        amp = (2.0 / (math.pi * k)) * math.sin(math.pi * k * duty)
        out += amp * np.cos(k * phase)
    return out


def bandlimited_saw(phase: np.ndarray, harmonics: int = 14) -> np.ndarray:
    out = np.zeros_like(phase)
    for k in range(1, harmonics + 1):
        out += ((-1.0) ** (k + 1)) * (1.0 / k) * np.sin(k * phase)
    return out * (2.0 / math.pi)


def synth_epiano_note(midi: float, dur: float, vel: float = 1.0) -> np.ndarray:
    """温暖清透的现代 FM 电钢琴（浅色方格纸质感底色）。"""
    total = dur + 0.45
    n = int(total * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f = midi_to_hz(midi)
    # 柔和铃声瞬态 FM 调制
    mod_env = np.exp(-t * 9.5) * 1.15
    mod = mod_env * np.sin(2.0 * math.pi * (f * 2.0) * t)
    car = np.sin(2.0 * math.pi * f * t + mod)
    # 叠加一点柔滑泛音
    body = car + 0.22 * np.sin(2.0 * math.pi * (f * 3.0) * t) * np.exp(-t * 6.0)
    # 轻微木琴/晶体点击头
    tine = 0.14 * np.sin(2.0 * math.pi * (f * 7.0) * t) * np.exp(-t * 32.0)
    env = adsr(n, 0.008, 0.18, 0.52, 0.42)
    sig = (body + tine) * env * vel
    return lowpass(sig, 4600.0, order=2)


def synth_kawaii_lead(midi: float, dur: float, vel: float = 1.0, bright: float = 1.0, prev_midi: float | None = None) -> np.ndarray:
    """清脆甜美 Kawaii Future Bass Pluck-Lead + 8-bit 像素风格明快轮廓（告别笛子感）。"""
    total = dur + 0.14
    n = int(total * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f_target = midi_to_hz(midi)
    if prev_midi is not None and abs(prev_midi - midi) <= 7:
        f_start = midi_to_hz(prev_midi)
        glide = np.exp(-t / 0.014)
        freq = f_target + (f_start - f_target) * glide
    else:
        freq = np.full(n, f_target, dtype=np.float64)

    # 极克制的微颤音，保持可爱电子清澈感
    vib_depth = np.clip((t - 0.18) / 0.20, 0.0, 1.0) * 0.0022
    freq = freq * (1.0 + vib_depth * np.sin(2.0 * math.pi * 5.2 * t))
    phase = 2.0 * math.pi * np.cumsum(freq) / SR

    # 清脆 8-bit 25% 脉冲 + 现代明亮柔锯齿 + 水晶弹跳 Pluck 瞬态
    pixel_core = 0.46 * bandlimited_pulse(phase, duty=0.25, harmonics=10)
    modern_saw = 0.36 * bandlimited_saw(phase, harmonics=9)
    warm_fund = 0.24 * np.sin(phase)
    pluck_spark = 0.24 * bandlimited_pulse(phase * 2.0, duty=0.15, harmonics=5) * np.exp(-t * 28.0)

    # Pluck 感包络：起音利落有弹性，延音干净透亮
    pluck_decay = 0.62 + 0.38 * np.exp(-t * 14.0)
    sig = (pixel_core + modern_saw + warm_fund + pluck_spark) * pluck_decay
    env = adsr(n, 0.004, 0.09, 0.64, 0.12)
    sig = sig * env * vel
    cutoff = 3200.0 + 4200.0 * bright
    return lowpass(sig, cutoff, order=2)


def synth_sparkle_arp(midi: float, dur: float, vel: float = 1.0) -> np.ndarray:
    """8-bit 风格晶莹星光琶音（12.5% 像素脉冲 + 清脆水晶泛音）。"""
    total = dur + 0.10
    n = int(total * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f = midi_to_hz(midi)
    phase = 2.0 * math.pi * f * t
    sig = 0.65 * bandlimited_pulse(phase, duty=0.15, harmonics=8) + 0.45 * np.sin(phase)
    env = np.exp(-t / max(0.055, dur * 0.75)) * np.minimum(1.0, t / 0.004)
    return lowpass(sig * env * vel, 6200.0, order=2)


def synth_supersaw_chord(midis: list[float], dur: float, vel: float = 1.0, bright: float = 1.0, pump: bool = True) -> np.ndarray:
    """现代 Future Bass 宽声场 7 层超锯齿和弦（带立体声展开与 120 BPM 侧链呼吸感）。"""
    total = dur + 0.18
    n = int(total * SR)
    t = np.arange(n, dtype=np.float64) / SR
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)

    detunes_cents = [-21.0, -13.0, -5.5, 0.0, 5.5, 13.0, 21.0]
    pans = [-0.85, -0.55, -0.25, 0.0, 0.25, 0.55, 0.85]
    rng = np.random.default_rng(int(sum(midis) * 100))

    for m in midis:
        f0 = midi_to_hz(m)
        for c, p in zip(detunes_cents, pans):
            f = f0 * (2.0 ** (c / 1200.0))
            ph0 = rng.uniform(0.0, 2.0 * math.pi)
            wave_saw = bandlimited_saw(2.0 * math.pi * f * t + ph0, harmonics=12)
            ang = (p + 1.0) * (math.pi / 4.0)
            left += wave_saw * math.cos(ang)
            right += wave_saw * math.sin(ang)

    norm = 1.0 / (len(midis) * 3.8)
    left *= norm
    right *= norm

    # 现代 Kawaii Future Bass 灵魂：随每拍下压再上扬的侧链呼吸包络
    base_env = adsr(n, 0.015, 0.12, 0.85, 0.16)
    if pump:
        beat_phase = (t % BEAT_SEC) / BEAT_SEC
        # 拍头轻微闪避给底鼓让位，0.14 拍后丝滑膨胀起来
        sidechain = 0.24 + 0.76 * (1.0 - np.exp(-beat_phase * 7.5))
        env = base_env * sidechain
    else:
        env = base_env

    # 动态滤波器：高潮明亮透彻，中场温柔暖绒
    fc = 1400.0 + 4800.0 * bright
    left = lowpass(left * env * vel, fc, order=2)
    right = lowpass(right * env * vel, fc, order=2)
    return np.vstack([left, right])


def synth_bass_note(midi: float, dur: float, vel: float = 1.0, punch: float = 1.0) -> np.ndarray:
    """现代紧实 Sub-Bass + 轻微复古像素三角波泛音（低频扎实有弹跳感）。"""
    total = dur + 0.06
    n = int(total * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f = midi_to_hz(midi)
    ph = 2.0 * math.pi * f * t
    # 纯净 Sub 正弦 + 轻微中低频弹跳锯齿/三角波
    sub = np.sin(ph)
    tri = (2.0 / math.pi) * np.arcsin(np.sin(ph))
    mid_pluck = 0.35 * punch * bandlimited_saw(ph, harmonics=5) * np.exp(-t * 9.0)
    sig = 0.72 * sub + 0.28 * tri + mid_pluck
    env = adsr(n, 0.005, 0.09, 0.78, 0.055)
    return lowpass(sig * env * vel, 720.0 + 400.0 * punch, order=2)


# ============================================================
# 现代电子鼓组
# ============================================================
def make_kick(heavy: float = 1.0) -> np.ndarray:
    n = int(0.24 * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f_sweep = 46.0 + (125.0 + 35.0 * heavy) * np.exp(-t * 36.0)
    ph = 2.0 * math.pi * np.cumsum(f_sweep) / SR
    body = np.sin(ph) * np.exp(-t * (11.5 - 2.0 * heavy))
    click = np.sin(2.0 * math.pi * 1650.0 * t) * np.exp(-t * 210.0) * 0.22
    sig = np.tanh((body + click) * (1.25 + 0.35 * heavy))
    return sig * 0.85


def make_snare(big: float = 1.0) -> np.ndarray:
    rng = np.random.default_rng(101 + int(big * 10))
    n = int(0.22 * SR)
    t = np.arange(n, dtype=np.float64) / SR
    tone = np.sin(2.0 * math.pi * (195.0 + 60.0 * np.exp(-t * 45.0)) * t) * np.exp(-t * 26.0)
    noise = bandpass(rng.standard_normal(n), 1100.0, 8200.0, order=2)
    # 叠加一点多声部 Clap 质感
    clap_env = (
        np.exp(-t * 28.0)
        + 0.65 * np.exp(-np.maximum(0.0, t - 0.011) * 26.0) * (t >= 0.011)
        + 0.45 * np.exp(-np.maximum(0.0, t - 0.022) * 20.0) * (t >= 0.022)
    )
    sig = 0.48 * tone + 0.58 * noise * clap_env * (0.85 + 0.25 * big)
    return np.tanh(sig * 1.15) * 0.72


def make_hat(open_hat: bool = False) -> np.ndarray:
    rng = np.random.default_rng(202 if open_hat else 201)
    dur = 0.18 if open_hat else 0.055
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    noise = highpass(rng.standard_normal(n), 6800.0, order=2)
    decay = 16.0 if open_hat else 68.0
    env = np.exp(-t * decay) * np.minimum(1.0, t / 0.002)
    return noise * env * (0.28 if open_hat else 0.22)


def make_crash() -> np.ndarray:
    rng = np.random.default_rng(303)
    n = int(1.35 * SR)
    t = np.arange(n, dtype=np.float64) / SR
    noise = bandpass(rng.standard_normal(n), 3200.0, 12500.0, order=2)
    env = np.exp(-t * 2.9) * np.minimum(1.0, t / 0.008)
    return noise * env * 0.28


def make_riser(dur: float) -> np.ndarray:
    """纯净现代 Future Bass Riser：动态扫频白噪 + D 大调八度加速星光琶音（绝无刺耳警笛感）。"""
    rng = np.random.default_rng(404)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    p = t / max(0.01, dur)
    # 纯空气感滤波白噪上升
    noise = bandpass(rng.standard_normal(n), 1000.0, 8200.0, order=2) * 0.48
    # D 大调清脆 16 分星光爬坡
    arp = np.zeros(n, dtype=np.float64)
    scale = [62, 66, 69, 73, 74, 78, 81, 85, 86, 90, 93, 98]
    step = dur / len(scale)
    for i, m in enumerate(scale):
        i0 = int(i * step * SR)
        seg_n = min(n - i0, int(0.14 * SR))
        if seg_n <= 0:
            break
        ts = np.arange(seg_n) / SR
        arp[i0:i0 + seg_n] += bandlimited_pulse(2.0 * math.pi * midi_to_hz(m) * ts, 0.25, 7) * np.exp(-ts * 16.0) * 0.24
    env = (p ** 1.55) * np.minimum(1.0, (dur - t) / 0.015)
    return (noise + arp) * env


# ============================================================
# 立体声延迟与轻柔空气混响（让音色彻底告别干涩！）
# ============================================================
def apply_pingpong_delay(stereo: np.ndarray, delay_sec: float = 0.375, feedback: float = 0.26, wet: float = 0.22) -> np.ndarray:
    """1/8 附点立体声 Ping-Pong 延迟，瞬间提升现代电音通透度。"""
    d = int(delay_sec * SR)
    out = stereo.copy()
    fb_l = np.zeros(N_SAMPLES, dtype=np.float64)
    fb_r = np.zeros(N_SAMPLES, dtype=np.float64)
    # 4 次反射足够干净通透
    gain = wet
    src_l, src_r = stereo[0], stereo[1]
    for k in range(1, 5):
        shift = d * k
        if shift >= N_SAMPLES:
            break
        if k % 2 == 1:
            fb_l[shift:] += src_r[:-shift] * gain
            fb_r[shift:] += src_l[:-shift] * gain
        else:
            fb_l[shift:] += src_l[:-shift] * gain
            fb_r[shift:] += src_r[:-shift] * gain
        gain *= feedback
    out[0] += lowpass(fb_l, 4200.0, order=1)
    out[1] += lowpass(fb_r, 4200.0, order=1)
    return out


def apply_light_reverb(stereo: np.ndarray, wet: float = 0.16) -> np.ndarray:
    """多抽头早反射 + 丝滑扩散混响，营造明亮精致的空间感。"""
    taps_l = [(0.023, 0.45), (0.041, 0.36), (0.067, 0.28), (0.103, 0.21), (0.149, 0.14), (0.211, 0.09)]
    taps_r = [(0.029, 0.45), (0.047, 0.36), (0.073, 0.28), (0.109, 0.21), (0.157, 0.14), (0.223, 0.09)]
    rev_l = np.zeros(N_SAMPLES, dtype=np.float64)
    rev_r = np.zeros(N_SAMPLES, dtype=np.float64)
    for dt, g in taps_l:
        s = int(dt * SR)
        rev_l[s:] += (0.7 * stereo[0, :-s] + 0.3 * stereo[1, :-s]) * g
    for dt, g in taps_r:
        s = int(dt * SR)
        rev_r[s:] += (0.7 * stereo[1, :-s] + 0.3 * stereo[0, :-s]) * g
    rev_l = highpass(lowpass(rev_l, 5200.0, order=1), 180.0, order=1)
    rev_r = highpass(lowpass(rev_r, 5200.0, order=1), 180.0, order=1)
    out = stereo.copy()
    out[0] += rev_l * wet
    out[1] += rev_r * wet
    return out


# ============================================================
# 完整 53 小节编曲（D 大调皇家元气进行）
# ============================================================
# D Major 常用明亮和弦（MIDI 音高，电钢琴/超锯齿共用）
CHORDS = {
    "Dmaj9": [62, 66, 69, 73, 76],  # D4 F#4 A4 C#5 E5
    "Gmaj9": [55, 62, 66, 69, 71],  # G3 D4 F#4 A4 B4
    "A13":   [57, 64, 67, 73, 78],  # A3 E4 G4 C#5 F#5
    "F#m7":  [54, 61, 64, 69, 73],  # F#3 C#4 E4 A4 C#5
    "Bm9":   [59, 62, 66, 69, 73],  # B3 D4 F#4 A4 C#5
    "Em9":   [52, 59, 62, 66, 71],  # E3 B3 D4 F#4 B4
    "A7sus": [57, 62, 64, 67, 71],  # A3 D4 E4 G4 B4
    "Gmaj7": [55, 59, 62, 66, 71],
}
BASS_ROOT = {
    "Dmaj9": 38, "Gmaj9": 43, "A13": 45, "F#m7": 42,
    "Bm9": 47, "Em9": 40, "A7sus": 45, "Gmaj7": 43,
}

# 4 组精心谱写、可爱俏皮且极具记忆点的 D 大调旋律乐句（每组 4 小节 = 16 拍）
# 格式：(相对起始拍, 时值拍, MIDI音高, 力度)
MELODY_VERSE_A = [
    # Bar 1 (Gmaj9): 轻快跳跃登场主题
    (0.0, 0.5, 78, 0.92), (0.5, 0.5, 76, 0.85), (1.0, 0.75, 74, 0.95), (1.75, 0.25, 73, 0.78),
    (2.0, 0.5, 74, 0.90), (2.5, 0.5, 78, 0.92), (3.0, 0.75, 81, 0.96), (3.75, 0.25, 78, 0.80),
    # Bar 2 (A13): 甜美应答
    (4.0, 0.75, 76, 0.92), (4.75, 0.25, 74, 0.80), (5.0, 0.5, 73, 0.88), (5.5, 0.5, 74, 0.88),
    (6.0, 1.0, 76, 0.94), (7.0, 0.5, 73, 0.82), (7.5, 0.5, 69, 0.80),
    # Bar 3 (F#m7 -> Bm9): 猫步上行俏皮感
    (8.0, 0.5, 74, 0.90), (8.5, 0.5, 76, 0.88), (9.0, 0.5, 78, 0.95), (9.5, 0.5, 81, 0.95),
    (10.0, 0.75, 83, 0.98), (10.75, 0.25, 81, 0.85), (11.0, 0.5, 78, 0.90), (11.5, 0.5, 76, 0.85),
    # Bar 4 (Em9 -> A13): 轻盈悬停收句
    (12.0, 0.75, 74, 0.92), (12.75, 0.25, 76, 0.82), (13.0, 0.5, 78, 0.90), (13.5, 0.5, 74, 0.86),
    (14.0, 1.5, 76, 0.95), (15.5, 0.5, 73, 0.80),
]

MELODY_VERSE_B = [
    # 更有切分律动的书写台/数据表/窗口工坊变奏
    (0.0, 0.5, 81, 0.95), (0.5, 0.25, 78, 0.82), (0.75, 0.5, 76, 0.90), (1.25, 0.25, 74, 0.82),
    (1.5, 0.5, 78, 0.94), (2.0, 0.75, 81, 0.96), (2.75, 0.25, 83, 0.88), (3.0, 0.5, 81, 0.92), (3.5, 0.5, 78, 0.86),
    (4.0, 0.5, 76, 0.92), (4.5, 0.5, 78, 0.90), (5.0, 0.5, 81, 0.95), (5.5, 0.5, 76, 0.88),
    (6.0, 0.75, 74, 0.92), (6.75, 0.25, 73, 0.80), (7.0, 1.0, 74, 0.90),
    (8.0, 0.5, 78, 0.94), (8.5, 0.5, 81, 0.95), (9.0, 0.75, 83, 0.98), (9.75, 0.25, 81, 0.85),
    (10.0, 0.5, 85, 1.00), (10.5, 0.5, 83, 0.92), (11.0, 0.5, 81, 0.92), (11.5, 0.5, 78, 0.88),
    (12.0, 0.5, 76, 0.92), (12.5, 0.5, 78, 0.92), (13.0, 0.5, 81, 0.96), (13.5, 0.5, 83, 0.96),
    (14.0, 1.5, 86, 1.00), (15.5, 0.5, 81, 0.86),
]

MELODY_CHORUS_DROP = [
    # 第 6 幕高潮副歌（01:20–01:31）：高八度超级元气 Future Bass 爆发旋律！
    (0.0, 0.75, 86, 1.00), (0.75, 0.25, 85, 0.88), (1.0, 0.5, 81, 0.96), (1.5, 0.5, 78, 0.92),
    (2.0, 0.5, 81, 0.96), (2.5, 0.5, 83, 0.98), (3.0, 0.75, 86, 1.00), (3.75, 0.25, 85, 0.88),
    (4.0, 0.5, 88, 1.00), (4.5, 0.5, 86, 0.96), (5.0, 0.5, 85, 0.95), (5.5, 0.5, 81, 0.92),
    (6.0, 1.0, 83, 0.98), (7.0, 0.5, 81, 0.92), (7.5, 0.5, 78, 0.90),
    (8.0, 0.5, 81, 0.96), (8.5, 0.5, 83, 0.96), (9.0, 0.5, 86, 1.00), (9.5, 0.5, 88, 1.00),
    (10.0, 0.75, 90, 1.00), (10.75, 0.25, 88, 0.92), (11.0, 0.5, 86, 0.98), (11.5, 0.5, 83, 0.94),
    (12.0, 0.5, 81, 0.95), (12.5, 0.5, 83, 0.96), (13.0, 0.5, 86, 1.00), (13.5, 0.5, 88, 1.00),
    (14.0, 1.0, 90, 1.00), (15.0, 0.5, 88, 0.95), (15.5, 0.5, 85, 0.92),
]

# 每 2 拍或每 4 拍的和弦进行模板（4 小节循环）
PROG_ROYAL = ["Gmaj9", "A13", "F#m7", "Bm9", "Em9", "A13", "Dmaj9", "A7sus"]  # 每 2 拍换一个和弦


def build_bgm() -> np.ndarray:
    print("  [1/3] 正在编曲与合成原创 120 BPM Kawaii Future Bass（8-bit 风格）BGM...")
    epiano_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)
    lead_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)
    arp_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)
    saw_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)
    bass_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)
    drum_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)

    kick_soft = make_kick(0.6)
    kick_hard = make_kick(1.2)
    snare_soft = make_snare(0.75)
    snare_big = make_snare(1.25)
    hat_c = make_hat(False)
    hat_o = make_hat(True)
    crash = make_crash()

    # 全片共 53 小节 (bar 0..52, t = bar * 2.0s)
    # 分区能量配置：
    # bar 0-1 (0-4s): Intro 星星落地（电钢琴+星光琶音，2.0s 起轻鼓）
    # bar 2 (4-5s) + bar 2.5-9 (5-20s): Act 1 开机对话框（明亮主歌 A）
    # bar 10-13 (20-28s): Act 2 书写台（主歌 B + 活泼琶音）
    # bar 14-17 (28-36s): Act 3 数据表（律动推进 + 35s PART 1 CLEAR）
    # bar 18-20 (36-41s): 中场长卷一瞥（Half-time 宽阔 Future Bass Pad 呼吸过门）
    # bar 20.5-27 (41-55s): Act 4 窗口工坊（强劲节奏 + 44-47s 四连重拍）
    # bar 27.5-33 (55-68s): Act 5 文件与名片（俏皮魔法律动）
    # bar 34-38 (68-78s): Act 6 Build-up（能量层层拉满）
    # 78.0-78.5s: PanCenter 全片唯一静音留白！！78.5-80.0s 极速 Riser 冲顶！
    # bar 40-45.5 (80-91s): Act 6 副歌大爆发（7 层侧链 Future Bass + 双层主旋律 + 狂飙 8-bit 琶音！）
    # bar 45.5-46 (91-94s): COMPLETE 32/32 辉煌胜利大九和弦尾韵
    # bar 47-52 (94-106s): 尾声图鉴墙（回归温暖清透电钢琴 + 像素铃音收尾）

    for bar in range(53):
        t_bar = bar * 2.0
        # PanCenter 静音与 Riser 特殊区间（bar 39: 78.0–80.0s）单独精雕
        if bar == 39:
            # 78.0–78.5s 完全留白（0.5 秒呼吸抽空！）
            # 78.5–80.0s：三拍极速 Riser + 加速小军鼓滚奏冲顶副歌！
            mix_stereo(drum_bus, make_riser(1.48), 78.5, gain=0.62, pan=0.0)
            roll_times = [78.5, 78.75, 79.0, 79.25, 79.4, 79.55, 79.68, 79.80, 79.90]
            for idx_r, tr in enumerate(roll_times):
                g_r = 0.28 + 0.08 * idx_r
                mix_stereo(drum_bus, snare_big, tr, gain=g_r, pan=0.0)
            continue

        # 判断段落标签
        if bar < 2:
            sec = "intro"
        elif bar < 10:
            sec = "act1"
        elif bar < 14:
            sec = "act2"
        elif bar < 18:
            sec = "act3"
        elif bar < 20:
            sec = "interlude"
        elif bar == 20:
            sec = "interlude_fill"
        elif bar < 28:
            sec = "act4"
        elif bar < 34:
            sec = "act5"
        elif bar < 39:
            sec = "buildup"
        elif bar < 46:
            sec = "chorus"
        elif bar == 46:
            sec = "complete"
        else:
            sec = "outro"

        # 挑选当前小节的两个和弦（各占 2 拍 = 1.0s）
        c_idx = (bar % 4) * 2
        chords_bar = [PROG_ROYAL[c_idx], PROG_ROYAL[c_idx + 1]]
        if sec == "intro":
            chords_bar = ["Dmaj9", "Gmaj9"] if bar == 0 else ["Em9", "A13"]
        elif sec == "complete":
            chords_bar = ["Dmaj9", "Dmaj9"]
        elif sec == "outro" and bar >= 51:
            chords_bar = ["Gmaj9", "A13"] if bar == 51 else ["Dmaj9", "Dmaj9"]

        # 1) 现代温暖电钢琴铺底（几乎全片都有，保持高级浅色空气感）
        ep_gain = 0.24 if sec in ("intro", "interlude", "outro") else (0.16 if sec == "chorus" else 0.20)
        for h_i, cname in enumerate(chords_bar):
            t_ch = t_bar + h_i * 1.0
            if t_ch >= 104.2:
                continue
            notes = CHORDS[cname]
            # 轻柔滚奏（Arpeggiated Strum）更像真实电钢
            for ni, m in enumerate(notes):
                note_dur = 1.8 if (bar == 52 and h_i == 0) else 0.92
                if bar == 52 and h_i == 1:
                    continue
                sig = synth_epiano_note(m, note_dur, vel=0.72 + 0.05 * ni)
                pan = -0.35 + 0.175 * ni
                mix_stereo(epiano_bus, sig, t_ch + ni * 0.018, gain=ep_gain / len(notes) * 2.1, pan=pan)

        # 2) Future Bass 超锯齿和弦（中场温柔铺开，Build-up 渐进，第 6 幕副歌火力全开！）
        if sec in ("interlude", "interlude_fill", "buildup", "chorus", "complete"):
            for h_i, cname in enumerate(chords_bar):
                t_ch = t_bar + h_i * 1.0
                if sec == "chorus" and bar == 45 and h_i == 1:
                    # 91.0s 白闪瞬间留出 0.02s 切口接胜利大九和弦
                    saw = synth_supersaw_chord(CHORDS["Dmaj9"], 1.9, vel=1.0, bright=1.15, pump=False)
                    mix_stereo(saw_bus, saw, 91.0, gain=0.40)
                    continue
                if sec == "complete":
                    continue
                bright = 0.42 if sec.startswith("interlude") else (0.58 + 0.08 * (bar - 34) if sec == "buildup" else 1.12)
                g_saw = 0.25 if sec.startswith("interlude") else (0.28 if sec == "buildup" else 0.48)
                saw = synth_supersaw_chord(CHORDS[cname], 0.98, vel=1.0, bright=bright, pump=(sec != "interlude"))
                mix_stereo(saw_bus, saw, t_ch, gain=g_saw)

        # 3) 8-bit 风格晶莹星光琶音（贯穿像素可爱感！）
        if sec in ("intro", "act2", "act3", "interlude", "act4", "act5", "buildup", "chorus", "outro"):
            if bar == 52:
                # 尾声最后两秒轻盈收束三音
                for k, m in enumerate([74, 78, 86]):
                    mix_stereo(arp_bus, synth_sparkle_arp(m, 0.55, 0.8), 104.0 + k * 0.18, gain=0.16, pan=-0.3 + 0.3 * k)
            else:
                step = 0.125 if sec in ("chorus", "buildup") else 0.25
                n_steps = int(round(2.0 / step))
                arp_gain = 0.14 if sec in ("intro", "interlude", "outro") else (0.20 if sec == "chorus" else 0.16)
                for s_i in range(n_steps):
                    t_s = t_bar + s_i * step
                    if t_s >= 104.0:
                        break
                    cname = chords_bar[0] if (s_i * step) < 1.0 else chords_bar[1]
                    pool = CHORDS[cname]
                    m = pool[s_i % len(pool)] + (12 if (s_i % 4 == 3 or sec == "chorus") else 0)
                    pan = math.sin(s_i * 0.9) * 0.55
                    mix_stereo(arp_bus, synth_sparkle_arp(m, step * 0.9, 0.85), t_s, gain=arp_gain, pan=pan)

        # 4) 现代紧实 Bass（Intro 后半及 Outro 前半轻托，副歌强力支撑）
        if sec not in ("intro", "complete") and bar < 51:
            bass_gain = 0.36 if sec == "chorus" else (0.24 if sec in ("interlude", "outro") else 0.31)
            punch = 1.2 if sec in ("chorus", "act4", "buildup") else 0.7
            for h_i, cname in enumerate(chords_bar):
                root = BASS_ROOT[cname]
                t_ch = t_bar + h_i * 1.0
                if sec in ("interlude", "outro"):
                    mix_stereo(bass_bus, synth_bass_note(root, 0.95, 0.9, punch=0.4), t_ch, gain=bass_gain)
                else:
                    # 俏皮八度弹跳 Bass 律动
                    pat = [(0.0, 0.35, root, 1.0), (0.375, 0.20, root + 12, 0.72), (0.5, 0.25, root, 0.88), (0.75, 0.22, root + 12, 0.78)]
                    for dt, ddur, bm, bv in pat:
                        mix_stereo(bass_bus, synth_bass_note(bm, ddur, bv, punch=punch), t_ch + dt, gain=bass_gain)

        # 5) 现代电子鼓组（按段落层次渐进）
        if sec == "intro":
            # 2.0s 撞星后轻切鼓点
            if bar == 1:
                mix_stereo(drum_bus, kick_soft, 2.0, gain=0.45)
                mix_stereo(drum_bus, hat_c, 2.5, gain=0.22, pan=0.2)
                mix_stereo(drum_bus, kick_soft, 3.0, gain=0.45)
                mix_stereo(drum_bus, snare_soft, 3.5, gain=0.40)
        elif sec == "interlude":
            # Half-time 舒展呼吸鼓
            mix_stereo(drum_bus, kick_soft, t_bar + 0.0, gain=0.52)
            mix_stereo(drum_bus, snare_soft, t_bar + 1.0, gain=0.44)
            for q in range(4):
                mix_stereo(drum_bus, hat_c, t_bar + q * 0.5 + 0.25, gain=0.20, pan=0.25)
        elif sec == "interlude_fill":
            # 40.0–41.0s 小军鼓滚奏推入下半场！
            mix_stereo(drum_bus, kick_soft, t_bar + 0.0, gain=0.55)
            mix_stereo(drum_bus, make_riser(0.95), t_bar + 0.05, gain=0.42)
            for k in range(6):
                mix_stereo(drum_bus, snare_big, t_bar + 0.25 + k * 0.125, gain=0.30 + 0.08 * k)
            # 41.0s（第四幕）落拍 Crash + 重底鼓
            mix_stereo(drum_bus, crash, 41.0, gain=0.55)
        elif sec == "complete":
            mix_stereo(drum_bus, crash, 91.0, gain=0.80)
            mix_stereo(drum_bus, kick_hard, 91.0, gain=0.78)
        elif sec == "outro":
            if bar < 51:
                mix_stereo(drum_bus, kick_soft, t_bar + 0.0, gain=0.38)
                mix_stereo(drum_bus, hat_c, t_bar + 0.5, gain=0.20, pan=0.2)
                mix_stereo(drum_bus, kick_soft, t_bar + 1.0, gain=0.34)
                mix_stereo(drum_bus, snare_soft, t_bar + 1.5, gain=0.30)
        else:
            is_drop = (sec == "chorus")
            is_build = (sec == "buildup")
            k_snd = kick_hard if (is_drop or sec == "act4") else kick_soft
            s_snd = snare_big if (is_drop or sec == "act4") else snare_soft
            k_g = 0.72 if is_drop else 0.55
            s_g = 0.65 if is_drop else 0.48

            # 段落首小节落 Crash
            if bar in (2, 10, 14, 28, 34, 40):
                mix_stereo(drum_bus, crash, t_bar, gain=0.65 if is_drop else 0.38)

            # 经典动感 4/4 + 切分电音鼓点
            kick_pos = [0.0, 0.75, 1.0, 1.75] if is_drop else [0.0, 1.0, 1.75]
            # 第四幕 44–47s 四向拉伸每秒强拍加重击！
            if bar in (22, 23):
                kick_pos = [0.0, 0.5, 1.0, 1.5]
            for kp in kick_pos:
                if t_bar + kp < 91.0 or not is_drop:
                    mix_stereo(drum_bus, k_snd, t_bar + kp, gain=k_g)

            for sp in [0.5, 1.5]:
                if t_bar + sp < 91.0 or not is_drop:
                    mix_stereo(drum_bus, s_snd, t_bar + sp, gain=s_g)

            # 16 分音符细腻 Hi-hat 律动
            for h_i in range(8):
                th = t_bar + h_i * 0.25
                if is_drop and th >= 91.0:
                    break
                if h_i in (3, 7) and (is_drop or sec in ("act2", "act4", "act5", "buildup")):
                    mix_stereo(drum_bus, hat_o, th, gain=0.28 if is_drop else 0.20, pan=0.28)
                else:
                    vel_h = 0.24 if h_i % 2 == 0 else 0.14
                    mix_stereo(drum_bus, hat_c, th, gain=vel_h, pan=-0.22 if h_i % 2 else 0.22)

            # Build-up 末尾加密 Snare
            if is_build and bar == 38:
                for k in range(8):
                    mix_stereo(drum_bus, snare_soft, t_bar + k * 0.25, gain=0.22 + 0.05 * k)

    # 6) 编排主旋律（按 4 小节完整乐句铺设，确保连贯、有呼吸与滑音）
    melody_blocks = [
        (4.0,  MELODY_VERSE_A, 0.27, 0.85, 0),    # 04–12s Act 1 前半
        (12.0, MELODY_VERSE_A, 0.26, 0.75, 0),    # 12–20s Act 1 后半（含 T1）
        (20.0, MELODY_VERSE_B, 0.28, 0.95, 0),    # 20–28s Act 2 书写台
        (28.0, MELODY_VERSE_A, 0.28, 1.00, 0),    # 28–36s Act 3 数据表
        (41.0, MELODY_VERSE_B, 0.30, 1.00, 0),    # 41–49s Act 4 窗口工坊
        (49.0, MELODY_VERSE_A, 0.28, 0.92, 0),    # 49–57s T3 → Act 5 开端
        (57.0, MELODY_VERSE_B, 0.29, 1.00, 0),    # 57–65s Act 5 传送门
        (68.0, MELODY_VERSE_A, 0.30, 1.05, 0),    # 68–76s Act 6 Build-up
        (80.0, MELODY_CHORUS_DROP, 0.35, 1.25, 0),# 80–88s 副歌大爆发 Part 1！
        (88.0, MELODY_CHORUS_DROP[:12], 0.36, 1.30, 0), # 88–91s 冲破天际推向顶点！
        (94.0, MELODY_VERSE_A[:18], 0.23, 0.65, 0),     # 94–102.5s 尾声温暖主题回归
    ]
    for start_t, phrase, gain_m, bright_m, transpose in melody_blocks:
        prev_m = None
        for beat_off, beat_dur, midi_n, vel_n in phrase:
            t_note = start_t + beat_off * BEAT_SEC
            if t_note >= 77.9 and start_t < 78.0:
                break
            if t_note >= 91.0 and start_t == 88.0:
                break
            if t_note >= 103.5:
                break
            dur_s = beat_dur * BEAT_SEC * 0.92
            sig = synth_kawaii_lead(midi_n + transpose, dur_s, vel=vel_n, bright=bright_m, prev_midi=prev_m)
            mix_stereo(lead_bus, sig, t_note, gain=gain_m, pan=0.05)
            # 副歌叠加一层宽声场低八度暖叠音
            if start_t >= 80.0 and start_t < 91.0:
                sig_lo = synth_kawaii_lead(midi_n - 12, dur_s, vel=vel_n * 0.6, bright=0.65, prev_midi=None)
                mix_stereo(lead_bus, sig_lo, t_note, gain=gain_m * 0.45, pan=-0.28)
            prev_m = midi_n + transpose

    # 91.0s COMPLETE 辉煌主音长音收顶
    mix_stereo(lead_bus, synth_kawaii_lead(86, 2.2, vel=1.0, bright=1.1), 91.0, gain=0.34, pan=0.0)

    # 给旋律和星光琶音加上立体声 Ping-Pong 延迟，让声场无比通透
    lead_bus = apply_pingpong_delay(lead_bus, delay_sec=0.375, feedback=0.25, wet=0.24)
    arp_bus = apply_pingpong_delay(arp_bus, delay_sec=0.25, feedback=0.22, wet=0.20)

    # 合并音乐总线
    bgm = epiano_bus + lead_bus + arp_bus + saw_bus + bass_bus + drum_bus

    # 第一幕 11.5–15.0s Busy/Unavailable 轻微暗角滤波（俏皮“卡顿压暗”氛围）
    i_dark0, i_dark1 = int(11.4 * SR), int(15.2 * SR)
    bgm_dark_l = lowpass(bgm[0, i_dark0:i_dark1], 1650.0, order=2)
    bgm_dark_r = lowpass(bgm[1, i_dark0:i_dark1], 1650.0, order=2)
    fade_len = int(0.35 * SR)
    w_dark = np.ones(i_dark1 - i_dark0, dtype=np.float64)
    w_dark[:fade_len] = np.linspace(0.0, 1.0, fade_len)
    w_dark[-fade_len:] = np.linspace(1.0, 0.0, fade_len)
    bgm[0, i_dark0:i_dark1] = bgm[0, i_dark0:i_dark1] * (1.0 - 0.72 * w_dark) + bgm_dark_l * (0.72 * w_dark)
    bgm[1, i_dark0:i_dark1] = bgm[1, i_dark0:i_dark1] * (1.0 - 0.72 * w_dark) + bgm_dark_r * (0.72 * w_dark)

    # 空间混响（先加混响，再做 78.0–78.5s 真空静音抽空，制造极致骤停反差！）
    bgm = apply_light_reverb(bgm, wet=0.17)

    # 78.0–78.5s PanCenter 全片唯一绝对静音抽空（连混响一起瞬间吸入真空！）
    i_m0, i_m1 = int(78.0 * SR), int(78.5 * SR)
    f_edge = int(0.012 * SR)
    mute_env = np.ones(N_SAMPLES, dtype=np.float64)
    mute_env[i_m0:i_m0 + f_edge] = np.linspace(1.0, 0.0, f_edge)
    mute_env[i_m0 + f_edge:i_m1 - f_edge] = 0.0
    mute_env[i_m1 - f_edge:i_m1] = np.linspace(0.0, 1.0, f_edge)
    bgm *= mute_env

    # 开场 0–0.8s 柔淡入，片尾 103.8–106.0s 柔淡出
    fi = int(0.8 * SR)
    fo = int(2.2 * SR)
    bgm[:, :fi] *= np.linspace(0.0, 1.0, fi)
    bgm[:, -fo:] *= np.linspace(1.0, 0.0, fo) ** 1.4
    return bgm


# ============================================================
# 全套交互音效 + 32 级上行 8-bit 风格解锁音 + 速度联动纸张摩擦底噪
# ============================================================
def synth_unlock_ding(order_1_to_32: int, is_ext: bool) -> np.ndarray:
    """
    通用规则第六节：8-bit 上行音阶「叮」，音高随进度 1→32 逐级升高，闭眼也能听出快到终点！
    使用 D 大调五声/大调明亮音阶平滑爬升 2 个八度（D5 → D7），扩展形态加一颗高五度星光和声。
    """
    scale_d_maj = [0, 2, 4, 5, 7, 9, 11]
    # 将 0..31 映射到 0..14 个自然音阶阶梯（约 2 个八度）
    step_idx = int(round((order_1_to_32 - 1) * 14.0 / 31.0))
    octave = step_idx // 7
    deg = scale_d_maj[step_idx % 7]
    midi = 74 + octave * 12 + deg  # D5 (74) -> D7 (98)

    n = int(0.32 * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f1 = midi_to_hz(midi)
    f2 = midi_to_hz(midi + (7 if is_ext else 12))  # 扩展形态加纯五度/八度双星闪烁

    p1 = 2.0 * math.pi * f1 * t
    p2 = 2.0 * math.pi * f2 * t
    # 0.045s 两音快速上行跳音，经典可爱游戏收集感
    e1 = np.exp(-t * 14.0) * np.minimum(1.0, t / 0.003)
    t2 = np.maximum(0.0, t - 0.048)
    e2 = (t >= 0.048) * np.exp(-t2 * 11.0) * np.minimum(1.0, t2 / 0.003)

    tone1 = (0.40 * np.sin(p1) + 0.60 * bandlimited_pulse(p1, 0.25, 8)) * e1
    tone2 = (0.45 * np.sin(p2) + 0.55 * bandlimited_pulse(p2, 0.18, 8)) * e2
    sig = lowpass(tone1 + 0.85 * tone2, 8200.0, order=2)
    return sig * 0.52


def synth_sfx_piece(ev: dict) -> tuple[np.ndarray, float]:
    """根据事件类型合成干净精致的交互音效，返回 (mono_or_stereo_sig, gain)。"""
    typ = ev["type"]
    rng = np.random.default_rng(int(ev["t"] * 1000) + len(typ))

    if typ == "star_burst":
        # 撞星清脆星尘爆闪
        n = int(0.55 * SR)
        t = np.arange(n) / SR
        sig = np.zeros(n)
        for i, m in enumerate([74, 78, 81, 86, 90, 93]):
            t0 = i * 0.032
            tt = np.maximum(0.0, t - t0)
            sig += (t >= t0) * np.sin(2 * math.pi * midi_to_hz(m) * tt) * np.exp(-tt * 10.0) * 0.35
        spark = bandpass(rng.standard_normal(n), 3500, 10000) * np.exp(-t * 12.0) * 0.25
        return sig + spark, 0.55

    if typ == "btn_click":
        n = int(0.06 * SR)
        t = np.arange(n) / SR
        sig = np.sin(2 * math.pi * (920 + 600 * np.exp(-t * 140)) * t) * np.exp(-t * 70)
        return sig, 0.36

    if typ == "typewriter":
        cnt = ev.get("count", 8)
        step = ev.get("step", 0.1)
        dur = cnt * step + 0.08
        n = int(dur * SR)
        out = np.zeros(n)
        for i in range(cnt):
            i0 = int(i * step * SR)
            m = int(0.04 * SR)
            t = np.arange(m) / SR
            f = 1350 + (i % 4) * 180
            click = (0.5 * np.sin(2 * math.pi * f * t) + 0.5 * bandpass(rng.standard_normal(m), 2200, 7500)) * np.exp(-t * 95)
            out[i0:i0 + m] += click * 0.5
        return out, 0.32

    if typ == "progress_tick":
        cnt, step = ev["count"], ev["step"]
        n = int((cnt * step + 0.15) * SR)
        out = np.zeros(n)
        for i in range(cnt):
            i0 = int(i * step * SR)
            m = int(0.09 * SR)
            t = np.arange(m) / SR
            f = midi_to_hz(74 + i * 2)
            out[i0:i0 + m] += bandlimited_pulse(2 * math.pi * f * t, 0.25, 5) * np.exp(-t * 32) * 0.35
        return out, 0.28

    if typ == "stall_beep":
        cnt, step = ev["count"], ev["step"]
        n = int((cnt * step + 0.15) * SR)
        out = np.zeros(n)
        for i in range(cnt):
            i0 = int(i * step * SR)
            m = int(0.11 * SR)
            t = np.arange(m) / SR
            out[i0:i0 + m] += np.sin(2 * math.pi * 660 * t) * np.exp(-t * 25) * 0.3
        return out, 0.26

    if typ == "error_deny":
        # 可爱两声否定「嘟-嘟」
        n = int(0.32 * SR)
        t = np.arange(n) / SR
        s1 = bandlimited_pulse(2 * math.pi * 330 * t, 0.35, 5) * np.exp(-t * 20) * (t < 0.13)
        t2 = np.maximum(0.0, t - 0.13)
        s2 = bandlimited_pulse(2 * math.pi * 260 * t2, 0.35, 5) * np.exp(-t2 * 16) * (t >= 0.13)
        return lowpass(s1 + s2, 2200), 0.36

    if typ == "progress_done":
        n = int(0.35 * SR)
        t = np.arange(n) / SR
        s = (np.sin(2 * math.pi * midi_to_hz(78) * t) * np.exp(-t * 14) +
             (t > 0.06) * np.sin(2 * math.pi * midi_to_hz(86) * np.maximum(0, t - 0.06)) * np.exp(-np.maximum(0, t - 0.06) * 9))
        return s, 0.42

    if typ in ("brush_glide", "stretch_whoosh", "marquee_zip"):
        # 纯净柔和空气感滤波滑音，去掉无调性口哨音，绝不与音乐打架
        dur = ev.get("dur", 1.2)
        n = int(dur * SR)
        t = np.arange(n) / SR
        p = t / dur
        noise = bandpass(rng.standard_normal(n), 1400, 5200, order=2) * 0.42
        env = (np.sin(math.pi * p) ** 0.85)
        # 轻点 D 大调水晶尾音（D6 / A6）
        spark = np.sin(2 * math.pi * midi_to_hz(86 if typ != "marquee_zip" else 93) * t) * np.exp(-t * 14.0) * 0.16
        return (noise * env + spark), 0.24

    if typ == "glasses_glint":
        n = int(0.35 * SR)
        t = np.arange(n) / SR
        s = (np.sin(2 * math.pi * 2349 * t) * np.exp(-t * 18) +
             (t > 0.05) * np.sin(2 * math.pi * 3520 * np.maximum(0, t - 0.05)) * np.exp(-np.maximum(0, t - 0.05) * 12))
        return s, 0.34

    if typ in ("milestone_fanfare", "milestone_half"):
        notes = [74, 78, 81, 86, 90] if typ == "milestone_fanfare" else [81, 86, 90]
        n = int(0.85 * SR)
        t = np.arange(n) / SR
        out = np.zeros(n)
        for i, m in enumerate(notes):
            t0 = i * 0.065
            tt = np.maximum(0, t - t0)
            out += (t >= t0) * (0.6 * np.sin(2 * math.pi * midi_to_hz(m) * tt) + 0.4 * bandlimited_pulse(2 * math.pi * midi_to_hz(m) * tt, 0.25, 6)) * np.exp(-tt * 6.5) * 0.32
        return out, 0.45

    if typ == "handle_pop":
        cnt, step = ev["count"], ev["step"]
        n = int((cnt * step + 0.12) * SR)
        out = np.zeros(n)
        for i in range(cnt):
            i0 = int(i * step * SR)
            m = int(0.06 * SR)
            t = np.arange(m) / SR
            f = 520 + i * 95
            out[i0:i0 + m] += np.sin(2 * math.pi * f * t) * np.exp(-t * 55) * 0.45
        return out, 0.30

    if typ == "snap_lock":
        n = int(0.08 * SR)
        t = np.arange(n) / SR
        return (np.sin(2 * math.pi * 1400 * t) * np.exp(-t * 80) + np.sin(2 * math.pi * 620 * t) * np.exp(-t * 60)) * 0.5, 0.42

    if typ == "ctrl_pop":
        n = int(0.28 * SR)
        t = np.arange(n) / SR
        # 键帽咔 + 文件夹一分为二「啵」
        k = np.sin(2 * math.pi * 1100 * t) * np.exp(-t * 95) * 0.5
        t2 = np.maximum(0, t - 0.08)
        f_pop = 380 + 520 * (1.0 - np.exp(-t2 * 35))
        pop = (t >= 0.08) * np.sin(2 * math.pi * np.cumsum(f_pop) / SR) * np.exp(-t2 * 22) * 0.65
        return k + pop, 0.45

    if typ in ("portal_open", "portal_warp"):
        # 梦幻 D 大调星光谐振 + 空气 Whoosh（无刺耳警笛感）
        dur = ev.get("dur", 1.5)
        n = int(dur * SR)
        t = np.arange(n) / SR
        p = t / dur
        whoosh = bandpass(rng.standard_normal(n), 900, 4600, order=2) * 0.45
        # D 大调星光闪烁和弦粒子
        chord_shimmer = (
            np.sin(2 * math.pi * midi_to_hz(74) * t)
            + 0.7 * np.sin(2 * math.pi * midi_to_hz(81) * t)
            + 0.5 * np.sin(2 * math.pi * midi_to_hz(86) * t)
        ) * (0.14 + 0.10 * np.sin(2 * math.pi * 12 * t))
        env = np.sin(math.pi * p) ** 0.75
        return (whoosh + chord_shimmer) * env, 0.32

    if typ == "bounce_pop":
        cnt, step = ev["count"], ev["step"]
        n = int((cnt * step + 0.18) * SR)
        out = np.zeros(n)
        for i in range(cnt):
            i0 = int(i * step * SR)
            m = int(0.12 * SR)
            t = np.arange(m) / SR
            f = 420 + 380 * (1 - np.exp(-t * 25))
            out[i0:i0 + m] += np.sin(2 * math.pi * np.cumsum(f) / SR) * np.exp(-t * 26) * 0.5
        return out, 0.36

    if typ == "pin_thunk":
        # 图钉「笃」扎进卡片
        n = int(0.14 * SR)
        t = np.arange(n) / SR
        f = 160 + 260 * np.exp(-t * 55)
        return np.sin(2 * math.pi * np.cumsum(f) / SR) * np.exp(-t * 28), 0.52

    if typ == "paper_grab":
        cnt, step = ev["count"], ev["step"]
        n = int((cnt * step + 0.5) * SR)
        out = np.zeros(n)
        for i in range(cnt):
            i0 = int(i * step * SR)
            m = int(0.36 * SR)
            t = np.arange(m) / SR
            env = np.sin(math.pi * t / 0.36) ** 1.1
            out[i0:i0 + m] += bandpass(rng.standard_normal(m), 900, 3800) * env * 0.55
        return out, 0.38

    if typ in ("zoom_in", "zoom_out"):
        # 清脆 D 大调两音阶缩放跳音（D5→A5 放大，A5→D5 缩小），完全和谐可爱
        n = int(0.24 * SR)
        t = np.arange(n) / SR
        n1, n2 = (74, 81) if typ == "zoom_in" else (81, 74)
        s1 = bandlimited_pulse(2 * math.pi * midi_to_hz(n1) * t, 0.25, 6) * np.exp(-t * 28) * (t < 0.08)
        t2 = np.maximum(0.0, t - 0.075)
        s2 = bandlimited_pulse(2 * math.pi * midi_to_hz(n2) * t2, 0.25, 6) * np.exp(-t2 * 16) * (t >= 0.075)
        return lowpass(s1 + s2, 5200), 0.34

    if typ == "middle_click":
        # 全片唯一静音留白瞬间的清脆中键咔哒 + 呼吸蓄力吸气感
        n = int(0.45 * SR)
        t = np.arange(n) / SR
        click = (np.sin(2 * math.pi * 1600 * t) * np.exp(-t * 110) + np.sin(2 * math.pi * 480 * t) * np.exp(-t * 55)) * 0.65
        inhale = bandpass(rng.standard_normal(n), 1400, 4800) * np.clip(t / 0.40, 0, 1) ** 2 * 0.14
        return click + inhale, 0.55

    if typ in ("hyper_whoosh", "dive_whoosh", "rewind_whoosh", "ascend_whoosh"):
        # 纯净动感风声气流（倒带段加入 16 分音符切片律动感），不带刺耳滑频
        dur = ev.get("dur", 2.2)
        n = int(dur * SR)
        t = np.arange(n) / SR
        p = t / dur
        lo, hi = (1200, 6200) if typ == "ascend_whoosh" else ((600, 3200) if typ == "dive_whoosh" else (900, 5000))
        noise = bandpass(rng.standard_normal(n), lo, hi, order=2) * 0.45
        if typ == "rewind_whoosh":
            # 倒带机械切音节奏感（8Hz 磁带倒带纹理）
            noise *= 0.65 + 0.35 * np.sin(2 * math.pi * 16 * t)
        env = (np.sin(math.pi * p) ** 0.55) * (0.65 + 0.35 * (p if typ == "ascend_whoosh" else 1.0 - 0.3 * p))
        return noise * env, 0.28

    if typ == "white_flash_complete":
        # 冲破天际白闪 + 璀璨 32/32 黄金胜利琶音
        n = int(1.8 * SR)
        t = np.arange(n) / SR
        out = bandpass(rng.standard_normal(n), 1800, 9500) * np.exp(-t * 4.5) * 0.30
        for i, m in enumerate([74, 78, 81, 85, 86, 90, 93, 98]):
            t0 = i * 0.055
            tt = np.maximum(0, t - t0)
            out += (t >= t0) * (0.65 * np.sin(2 * math.pi * midi_to_hz(m) * tt) + 0.35 * bandlimited_pulse(2 * math.pi * midi_to_hz(m) * tt, 0.25, 6)) * np.exp(-tt * 3.8) * 0.26
        return out, 0.52

    if typ == "get_click":
        n = int(0.6 * SR)
        t = np.arange(n) / SR
        s = (np.sin(2 * math.pi * midi_to_hz(81) * t) * np.exp(-t * 10) +
             (t > 0.08) * np.sin(2 * math.pi * midi_to_hz(86) * np.maximum(0, t - 0.08)) * np.exp(-np.maximum(0, t - 0.08) * 6.0))
        return s, 0.45

    return np.zeros(10), 0.0


def build_sfx() -> np.ndarray:
    print("  [2/3] 正在合成 32 级上行解锁音、速度联动纸张底噪与全套交互音效...")
    sfx = np.zeros((2, N_SAMPLES), dtype=np.float64)

    # 1) 极轻的纸张滑动白噪声（音量严格随 SCROLL_SPEED_KEYFRAMES 变化，赋予长卷触感）
    rng = np.random.default_rng(777)
    raw_noise = rng.standard_normal(N_SAMPLES)
    paper_l = bandpass(raw_noise, 1100.0, 4600.0, order=2)
    paper_r = bandpass(rng.standard_normal(N_SAMPLES), 1200.0, 4800.0, order=2)
    t_all = np.arange(N_SAMPLES, dtype=np.float64) / SR
    kf_t = np.array([k[0] for k in SCROLL_SPEED_KEYFRAMES], dtype=np.float64)
    kf_v = np.array([k[1] for k in SCROLL_SPEED_KEYFRAMES], dtype=np.float64)
    speed_env = np.interp(t_all, kf_t, kf_v)
    # 保持极轻且有质感，绝不盖过音乐
    paper_gain = np.clip(speed_env, 0.0, 3.5) * 0.022
    sfx[0] += paper_l * paper_gain
    sfx[1] += paper_r * paper_gain

    # 2) 32 态上行解锁「叮」
    for u in UNLOCKS:
        ding = synth_unlock_ding(u["order"], u["ext"])
        # 左右声道微微随进度从左往右移动，呼应顶部 32 颗星从左往右点亮！
        pan = -0.45 + 0.90 * ((u["order"] - 1) / 31.0)
        mix_stereo(sfx, ding, u["t"], gain=0.82, pan=pan)

    # 3) 全套窗口与转场交互音效
    for ev in SFX_EVENTS:
        piece, g = synth_sfx_piece(ev)
        mix_stereo(sfx, piece, ev["t"], gain=g, pan=0.0)

    return apply_light_reverb(sfx, wet=0.10)


def save_wav(path: Path, stereo: np.ndarray) -> None:
    peak = float(np.max(np.abs(stereo))) + 1e-9
    norm = stereo / max(1.0, peak / 0.89)
    # 轻微柔和饱和防削波
    shaped = np.tanh(norm * 1.04) / math.tanh(1.04) * 0.92
    pcm = np.clip(shaped * 32767.0, -32768, 32767).astype(np.int16)
    interleaved = np.empty(N_SAMPLES * 2, dtype=np.int16)
    interleaved[0::2] = pcm[0]
    interleaved[1::2] = pcm[1]
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(interleaved.tobytes())


def main() -> None:
    export_json(OUT_DIR / "timeline.json")
    bgm = build_bgm()
    sfx = build_sfx()

    print("  [3/3] 正在母带混音与导出 WAV / MP3...")
    # 平衡混音：BGM 主导氛围，SFX 清脆点缀
    master = bgm * 0.86 + sfx * 0.78

    save_wav(OUT_DIR / "bgm_only.wav", bgm)
    save_wav(OUT_DIR / "sfx_only.wav", sfx)
    save_wav(OUT_DIR / "master_mix.wav", master)

    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg:
        for stem in ("master_mix", "bgm_only"):
            subprocess.run(
                [
                    ffmpeg, "-y", "-loglevel", "error",
                    "-i", str(OUT_DIR / f"{stem}.wav"),
                    "-c:a", "libmp3lame", "-b:a", "256k",
                    str(OUT_DIR / f"{stem}.mp3"),
                ],
                check=True,
            )
    print(f"完成！输出目录：{OUT_DIR}")


if __name__ == "__main__":
    main()
