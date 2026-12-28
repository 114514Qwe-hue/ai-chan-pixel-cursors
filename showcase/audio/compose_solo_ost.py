"""
《Gemini 娘 · 32 种指针独立展示片》专属原创配乐合成器
曲名：《Starlight Grid Paper · Solo Gallery Ver.（星光展廊版）》

以原曲 compose_ost.py（《星光方格纸》120 BPM · D 大调 · 106.0s）为基准：
- 完全保留原曲核心音色、Kawaii Future Bass × 8-bit 像素风格、调性与主题动机
- 彻底重构段落结构与能量曲线，精准贴合独立展示片的时间轴：
    0.0 -   6.0s : 开场 32 格全形态总览墙（星光亮相 + 轻快 Riser 过门）
    6.0 -  30.0s : 标准指针 01-08（明快 A 主题，全程透亮不闷暗）
   30.0 -  57.0s : 标准指针 09-17（灵动 B 主题变奏 + 55.5s 推入扩展篇）
   57.0 -  78.0s : 扩展指针 18-24（璀璨 Future Bass 副歌 A 盛大展开）
   78.0 - 102.0s : 扩展指针 25-32（高八度元气 Chorus Drop 推进终章）
  102.0 - 106.0s : 片尾 32/32 大合影（辉煌 Dmaj9 胜利尾韵 + 柔和淡出）
- 每 3.0s 精确卡点一颗轻柔的 D 大调像素切换星铃（与 32 次形态切换严格同步）

输出文件（位于 showcase/audio/，绝不覆盖原曲文件）：
- solo_bgm_only.wav
- solo_sfx_only.wav
- solo_master_mix.wav
- solo_master_mix.mp3
"""
from __future__ import annotations

import math
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np

# 复用原曲全部基准音色、和弦、主题动机与混音器
import compose_ost as base

SR = base.SR
BEAT_SEC = base.BEAT_SEC
DURATION_SEC = 106.0
N_SAMPLES = int(DURATION_SEC * SR)
OUT_DIR = Path(__file__).resolve().parent

INTRO_SEC = 6.0
PER_CURSOR_SEC = 3.0
NUM_CURSORS = 32
STD_COUNT = 17
EXT_START_SEC = INTRO_SEC + STD_COUNT * PER_CURSOR_SEC  # 57.0s
OUTRO_START_SEC = INTRO_SEC + NUM_CURSORS * PER_CURSOR_SEC  # 102.0s

# 在原曲动机基础上新增一组优雅活泼的「展廊过渡/副歌回应」动机，避免 32 形态重复疲劳
MELODY_GALLERY_C = [
    # 轻快灵动的跳跃分解和弦应答（D 大调 4 小节 = 16 拍）
    (0.0, 0.5, 81, 0.92), (0.5, 0.5, 83, 0.94), (1.0, 0.5, 86, 0.98), (1.5, 0.5, 81, 0.88),
    (2.0, 0.75, 78, 0.92), (2.75, 0.25, 81, 0.84), (3.0, 0.5, 83, 0.95), (3.5, 0.5, 85, 0.92),
    (4.0, 0.5, 88, 0.98), (4.5, 0.5, 85, 0.92), (5.0, 0.75, 81, 0.94), (5.75, 0.25, 78, 0.84),
    (6.0, 0.5, 76, 0.90), (6.5, 0.5, 78, 0.90), (7.0, 1.0, 81, 0.95),
    (8.0, 0.5, 83, 0.94), (8.5, 0.5, 86, 0.98), (9.0, 0.75, 85, 0.96), (9.75, 0.25, 81, 0.86),
    (10.0, 0.5, 78, 0.92), (10.5, 0.5, 81, 0.94), (11.0, 0.5, 83, 0.96), (11.5, 0.5, 86, 0.98),
    (12.0, 0.5, 88, 0.98), (12.5, 0.5, 86, 0.94), (13.0, 0.5, 83, 0.92), (13.5, 0.5, 81, 0.90),
    (14.0, 1.0, 85, 0.96), (15.0, 0.5, 83, 0.90), (15.5, 0.5, 81, 0.86),
]

# 稍微丰富一下和弦色彩：扩展篇使用更具前进感的 4 小节循环
PROG_GALLERY = ["Gmaj9", "A13", "F#m7", "Bm9", "Em9", "A13", "Dmaj9", "A7sus"]
PROG_EXT = ["Gmaj9", "A13", "F#m7", "Bm9", "Gmaj7", "A13", "Dmaj9", "A13"]


def build_solo_bgm() -> np.ndarray:
    print("  [1/3] 合成新版《星光方格纸 · 星光展廊版》120 BPM D 大调 BGM...")
    epiano_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)
    lead_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)
    arp_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)
    saw_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)
    bass_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)
    drum_bus = np.zeros((2, N_SAMPLES), dtype=np.float64)

    kick_soft = base.make_kick(0.60)
    kick_hard = base.make_kick(1.15)
    snare_soft = base.make_snare(0.75)
    snare_big = base.make_snare(1.18)
    hat_c = base.make_hat(False)
    hat_o = base.make_hat(True)
    crash = base.make_crash()

    # 53 小节 (0..52, 每小节 2.0s)
    for bar in range(53):
        t_bar = bar * 2.0
        if bar < 3:
            sec = "intro"        # 0-6s   开场 32 格总览
        elif bar < 15:
            sec = "std_a"        # 6-30s  标准 01-08
        elif bar < 28:
            sec = "std_b"        # 30-56s 标准 09-17（前 16.5 个）
        elif bar == 28:
            sec = "ext_bridge"   # 56-58s 跨越标准 17 -> 扩展 18 (57.0s 精确交接!)
        elif bar < 39:
            sec = "ext_a"        # 58-78s 扩展 18-24 副歌 A 盛大展开
        elif bar < 51:
            sec = "ext_b"        # 78-102s 扩展 25-32 终极高能副歌 B
        else:
            sec = "outro"        # 102-106s 片尾 32/32 大合影

        prog = PROG_EXT if sec in ("ext_a", "ext_b") else PROG_GALLERY
        c_idx = (bar % 4) * 2
        chords_bar = [prog[c_idx], prog[c_idx + 1]]
        if sec == "intro":
            if bar == 0:
                chords_bar = ["Dmaj9", "Gmaj9"]
            elif bar == 1:
                chords_bar = ["Em9", "A13"]
            else:
                chords_bar = ["Gmaj9", "A7sus"]
        elif sec == "ext_bridge":
            # 56.0-57.0s 蓄力悬停 A7sus，57.0s 准点落下明亮 Gmaj9!
            chords_bar = ["A7sus", "Gmaj9"]
        elif sec == "outro":
            chords_bar = ["Dmaj9", "Dmaj9"]

        # 1) 温暖 FM 电钢琴铺底（全曲明亮通透，保留方格纸手账灵魂）
        ep_gain = (
            0.25 if sec in ("intro", "outro")
            else (0.17 if sec in ("ext_a", "ext_b") else 0.21)
        )
        for h_i, cname in enumerate(chords_bar):
            t_ch = t_bar + h_i * 1.0
            if t_ch >= 104.2:
                continue
            notes = base.CHORDS[cname]
            for ni, m in enumerate(notes):
                note_dur = 2.6 if (bar == 51 and h_i == 0) else 0.94
                if bar == 52:
                    continue
                if bar == 51 and h_i == 1:
                    continue
                sig = base.synth_epiano_note(m, note_dur, vel=0.72 + 0.05 * ni)
                pan = -0.36 + 0.18 * ni
                base.mix_stereo(
                    epiano_bus, sig, t_ch + ni * 0.016,
                    gain=ep_gain / len(notes) * 2.1, pan=pan
                )

        # 2) Future Bass 7 层超锯齿和弦（标准 B 温柔托底，扩展 A/B 璀璨全开！）
        if sec in ("std_b", "ext_bridge", "ext_a", "ext_b"):
            for h_i, cname in enumerate(chords_bar):
                t_ch = t_bar + h_i * 1.0
                if sec == "ext_bridge" and h_i == 0:
                    # 56.0-57.0s 温柔收气准备迎接 57.0s 扩展大幕
                    saw = base.synth_supersaw_chord(base.CHORDS[cname], 0.85, vel=0.85, bright=0.45, pump=False)
                    base.mix_stereo(saw_bus, saw, t_ch, gain=0.22)
                    continue
                if sec == "ext_bridge" and h_i == 1:
                    saw = base.synth_supersaw_chord(base.CHORDS[cname], 0.98, vel=1.0, bright=1.05, pump=True)
                    base.mix_stereo(saw_bus, saw, 57.0, gain=0.46)
                    continue
                bright = 0.44 if sec == "std_b" else (0.98 if sec == "ext_a" else 1.15)
                g_saw = 0.22 if sec == "std_b" else (0.42 if sec == "ext_a" else 0.48)
                saw = base.synth_supersaw_chord(base.CHORDS[cname], 0.98, vel=1.0, bright=bright, pump=(sec != "std_b" or bar >= 21))
                base.mix_stereo(saw_bus, saw, t_ch, gain=g_saw)
        elif bar == 51:
            # 102.0s 片尾 32/32 辉煌 Dmaj9 长音宽声场铺开
            saw = base.synth_supersaw_chord(base.CHORDS["Dmaj9"], 3.0, vel=1.0, bright=1.02, pump=False)
            base.mix_stereo(saw_bus, saw, 102.0, gain=0.38)

        # 3) 8-bit 晶莹星光琶音
        if sec == "outro":
            if bar == 51:
                for k, m in enumerate([74, 78, 81, 86, 90, 93, 98]):
                    base.mix_stereo(
                        arp_bus, base.synth_sparkle_arp(m, 0.55, 0.85),
                        102.0 + k * 0.14, gain=0.17, pan=-0.45 + 0.15 * k
                    )
            elif bar == 52:
                for k, m in enumerate([74, 78, 86]):
                    base.mix_stereo(
                        arp_bus, base.synth_sparkle_arp(m, 0.65, 0.78),
                        104.0 + k * 0.18, gain=0.15, pan=-0.3 + 0.3 * k
                    )
        else:
            step = 0.125 if sec in ("ext_a", "ext_b") else 0.25
            n_steps = int(round(2.0 / step))
            arp_gain = (
                0.14 if sec == "intro"
                else (0.16 if sec in ("std_a", "std_b") else (0.19 if sec == "ext_a" else 0.21))
            )
            for s_i in range(n_steps):
                t_s = t_bar + s_i * step
                if 56.45 <= t_s < 56.98:
                    continue
                cname = chords_bar[0] if (s_i * step) < 1.0 else chords_bar[1]
                pool = base.CHORDS[cname]
                m = pool[s_i % len(pool)] + (12 if (s_i % 4 == 3 or sec in ("ext_a", "ext_b")) else 0)
                pan = math.sin(s_i * 0.9) * 0.55
                base.mix_stereo(arp_bus, base.synth_sparkle_arp(m, step * 0.9, 0.85), t_s, gain=arp_gain, pan=pan)

        # 4) 紧实弹性 Bass
        if sec not in ("intro", "outro"):
            bass_gain = 0.29 if sec == "std_a" else (0.31 if sec == "std_b" else (0.34 if sec == "ext_a" else 0.36))
            punch = 0.75 if sec == "std_a" else (0.95 if sec == "std_b" else 1.22)
            for h_i, cname in enumerate(chords_bar):
                root = base.BASS_ROOT[cname]
                t_ch = t_bar + h_i * 1.0
                if sec == "ext_bridge" and h_i == 0:
                    base.mix_stereo(bass_bus, base.synth_bass_note(root, 0.55, 0.9, punch=0.7), t_ch, gain=bass_gain)
                    continue
                pat = [
                    (0.0, 0.34, root, 1.0),
                    (0.375, 0.19, root + 12, 0.70),
                    (0.5, 0.24, root, 0.88),
                    (0.75, 0.22, root + 12, 0.76),
                ]
                for dt, ddur, bm, bv in pat:
                    base.mix_stereo(bass_bus, base.synth_bass_note(bm, ddur, bv, punch=punch), t_ch + dt, gain=bass_gain)
        elif bar == 51:
            base.mix_stereo(bass_bus, base.synth_bass_note(38, 2.2, 0.9, punch=0.5), 102.0, gain=0.28)

        # 5) 现代电子鼓组
        if sec == "intro":
            if bar == 1:
                base.mix_stereo(drum_bus, kick_soft, 2.0, gain=0.40)
                base.mix_stereo(drum_bus, hat_c, 2.5, gain=0.18, pan=0.2)
                base.mix_stereo(drum_bus, kick_soft, 3.0, gain=0.40)
                base.mix_stereo(drum_bus, snare_soft, 3.5, gain=0.34)
            elif bar == 2:
                # 4.0-6.0s 轻盈开场 Riser + 温柔小军鼓迎接 01 Normal！
                base.mix_stereo(drum_bus, kick_soft, 4.0, gain=0.48)
                base.mix_stereo(drum_bus, base.make_riser(1.92), 4.02, gain=0.42)
                for k in range(4):
                    base.mix_stereo(drum_bus, snare_soft, 5.0 + k * 0.25, gain=0.24 + 0.08 * k)
        elif sec == "ext_bridge":
            # 55.6-57.0s Riser + 滚奏推入扩展 15 形态盛大开篇！
            base.mix_stereo(drum_bus, base.make_riser(1.38), 55.6, gain=0.52)
            for idx_r, tr in enumerate([56.0, 56.25, 56.5, 56.66, 56.80, 56.90]):
                base.mix_stereo(drum_bus, snare_big, tr, gain=0.28 + 0.07 * idx_r)
            # 57.0s 扩展篇盛大 Crash + 重底鼓！
            base.mix_stereo(drum_bus, crash, 57.0, gain=0.72)
            base.mix_stereo(drum_bus, kick_hard, 57.0, gain=0.76)
            base.mix_stereo(drum_bus, hat_o, 57.25, gain=0.24, pan=0.25)
            base.mix_stereo(drum_bus, snare_big, 57.5, gain=0.62)
            base.mix_stereo(drum_bus, kick_hard, 57.75, gain=0.66)
        elif sec == "outro":
            if bar == 51:
                base.mix_stereo(drum_bus, crash, 102.0, gain=0.68)
                base.mix_stereo(drum_bus, kick_hard, 102.0, gain=0.62)
        else:
            is_ext = sec in ("ext_a", "ext_b")
            k_snd = kick_hard if is_ext else kick_soft
            s_snd = snare_big if is_ext else snare_soft
            k_g = 0.68 if sec == "ext_b" else (0.62 if sec == "ext_a" else 0.52)
            s_g = 0.60 if sec == "ext_b" else (0.55 if sec == "ext_a" else 0.45)

            # 段落起始点轻落 Crash
            if bar in (3, 15, 39):
                base.mix_stereo(drum_bus, crash, t_bar, gain=0.58 if is_ext else 0.36)

            kick_pos = [0.0, 0.75, 1.0, 1.75] if is_ext else [0.0, 1.0, 1.75]
            for kp in kick_pos:
                base.mix_stereo(drum_bus, k_snd, t_bar + kp, gain=k_g)
            for sp in [0.5, 1.5]:
                base.mix_stereo(drum_bus, s_snd, t_bar + sp, gain=s_g)

            for h_i in range(8):
                th = t_bar + h_i * 0.25
                if h_i in (3, 7) and sec != "std_a":
                    base.mix_stereo(drum_bus, hat_o, th, gain=0.25 if is_ext else 0.19, pan=0.28)
                else:
                    vel_h = 0.23 if h_i % 2 == 0 else 0.13
                    base.mix_stereo(drum_bus, hat_c, th, gain=vel_h, pan=-0.22 if h_i % 2 else 0.22)

    # 6) 编排主旋律乐句（以原曲 A / B / Chorus Drop 为核心动机，穿插新写的 Gallery C！）
    melody_blocks = [
        # 标准篇 (6.0-56.0s): 明朗亲切，逐步升温
        (6.0,  base.MELODY_VERSE_A,     0.27, 0.88, 0, False),  # 06-14s
        (14.0, base.MELODY_VERSE_B,     0.27, 0.92, 0, False),  # 14-22s
        (22.0, base.MELODY_VERSE_A,     0.28, 0.96, 0, False),  # 22-30s
        (30.0, MELODY_GALLERY_C,        0.28, 0.98, 0, False),  # 30-38s 新写展廊回应句
        (38.0, base.MELODY_VERSE_B,     0.29, 1.00, 0, False),  # 38-46s
        (46.0, base.MELODY_VERSE_A,     0.29, 1.02, 0, False),  # 46-54s
        (54.0, MELODY_GALLERY_C[:7],    0.27, 0.92, 0, False),# 54-56s 轻盈收束入桥段
        # 扩展篇 (57.0-102.0s): 盛大副歌 + 晶莹双层八度叠音!
        (57.0, base.MELODY_CHORUS_DROP, 0.33, 1.18, 0, True),   # 57-65s 扩展篇华丽开幕!
        (65.0, MELODY_GALLERY_C,        0.32, 1.15, 0, True),   # 65-73s
        (73.0, base.MELODY_VERSE_B,     0.32, 1.15, 0, True),   # 73-81s
        (81.0, base.MELODY_CHORUS_DROP, 0.34, 1.24, 0, True),   # 81-89s
        (89.0, MELODY_GALLERY_C,        0.33, 1.22, 0, True),   # 89-97s
        (97.0, base.MELODY_CHORUS_DROP[:16], 0.34, 1.26, 0, True), # 97-102s 推向收尾巅峰
    ]
    for start_t, phrase, gain_m, bright_m, transpose, double_oct in melody_blocks:
        prev_m = None
        for beat_off, beat_dur, midi_n, vel_n in phrase:
            t_note = start_t + beat_off * BEAT_SEC
            if start_t == 54.0 and t_note >= 56.0:
                break
            if start_t == 97.0 and t_note >= 102.0:
                break
            dur_s = beat_dur * BEAT_SEC * 0.92
            sig = base.synth_kawaii_lead(midi_n + transpose, dur_s, vel=vel_n, bright=bright_m, prev_midi=prev_m)
            base.mix_stereo(lead_bus, sig, t_note, gain=gain_m, pan=0.05)
            if double_oct:
                sig_lo = base.synth_kawaii_lead(midi_n - 12, dur_s, vel=vel_n * 0.56, bright=0.68, prev_midi=None)
                base.mix_stereo(lead_bus, sig_lo, t_note, gain=gain_m * 0.44, pan=-0.26)
            prev_m = midi_n + transpose

    # 102.0s 片尾 32/32 明亮长音收顶
    base.mix_stereo(lead_bus, base.synth_kawaii_lead(86, 2.8, vel=1.0, bright=1.08), 102.0, gain=0.33, pan=0.0)

    lead_bus = base.apply_pingpong_delay(lead_bus, delay_sec=0.375, feedback=0.25, wet=0.23)
    arp_bus = base.apply_pingpong_delay(arp_bus, delay_sec=0.25, feedback=0.22, wet=0.19)

    bgm = epiano_bus + lead_bus + arp_bus + saw_bus + bass_bus + drum_bus
    bgm = base.apply_light_reverb(bgm, wet=0.17)

    # 柔和淡入与淡出（与视频画面 0.0s 亮相 / 最后 0.75s 淡出严丝合缝）
    fi = int(0.45 * SR)
    fo = int(2.2 * SR)
    bgm[:, :fi] *= np.linspace(0.0, 1.0, fi)
    bgm[:, -fo:] *= np.linspace(1.0, 0.0, fo) ** 1.45
    return bgm


def build_solo_sfx() -> np.ndarray:
    print("  [2/3] 合成 32 拍轻柔像素切换星铃与段落转场音效...")
    sfx = np.zeros((2, N_SAMPLES), dtype=np.float64)

    # 0.2s 开场 32 卡片墙轻柔星尘亮相
    star_in, g_in = base.synth_sfx_piece({"t": 0.2, "type": "star_burst"})
    base.mix_stereo(sfx, star_in, 0.15, gain=g_in * 0.72, pan=0.0)

    # 32 次独立形态切换：极克制柔和的 D 大调上行像素星铃「叮」
    for idx in range(NUM_CURSORS):
        order = idx + 1
        t_sw = INTRO_SEC + idx * PER_CURSOR_SEC
        is_ext = order > STD_COUNT
        ding = base.synth_unlock_ding(order, is_ext)
        pan = -0.35 + 0.70 * (idx / 31.0)
        base.mix_stereo(sfx, ding, t_sw, gain=0.38, pan=pan)

    # 57.0s 标准 → 扩展 15 形态分界点：清澈和弦星尘闪光
    half_fx, g_half = base.synth_sfx_piece({"t": 57.0, "type": "milestone_half"})
    base.mix_stereo(sfx, half_fx, 57.0, gain=g_half * 0.65, pan=0.0)

    # 102.0s 片尾 32/32 黄金完成琶音
    fin_fx, g_fin = base.synth_sfx_piece({"t": 102.0, "type": "white_flash_complete"})
    base.mix_stereo(sfx, fin_fx, 102.0, gain=g_fin * 0.62, pan=0.0)

    return base.apply_light_reverb(sfx, wet=0.12)


def main() -> None:
    bgm = build_solo_bgm()
    sfx = build_solo_sfx()

    print("  [3/3] 母带混音并导出 solo_bgm_only / solo_sfx_only / solo_master_mix...")
    master = bgm * 0.88 + sfx * 0.72

    base.save_wav(OUT_DIR / "solo_bgm_only.wav", bgm)
    base.save_wav(OUT_DIR / "solo_sfx_only.wav", sfx)
    base.save_wav(OUT_DIR / "solo_master_mix.wav", master)

    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg:
        for stem in ("solo_master_mix", "solo_bgm_only"):
            subprocess.run(
                [
                    ffmpeg, "-y", "-loglevel", "error",
                    "-i", str(OUT_DIR / f"{stem}.wav"),
                    "-c:a", "libmp3lame", "-b:a", "256k",
                    str(OUT_DIR / f"{stem}.mp3"),
                ],
                check=True,
            )
    print(f"完成！已生成新版专属配乐至：{OUT_DIR}")


if __name__ == "__main__":
    main()
