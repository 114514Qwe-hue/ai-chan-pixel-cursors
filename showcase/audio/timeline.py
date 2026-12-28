"""
《Gemini 娘 · 32 种动态像素鼠标指针》方案 A（长卷主片）
全片唯一时间轴真源（Single Source of Truth）：120 BPM · 53 小节 · 106.0 秒 · 60fps = 6360 帧

所有音频作曲、音效触发、Remotion 镜头、32 态解锁点均从此文件生成的 timeline.json 读取，
确保 100% 音画强拍同步。
"""
from __future__ import annotations

import json
from pathlib import Path

BPM = 120.0
BEAT_SEC = 60.0 / BPM          # 0.5s
BAR_SEC = BEAT_SEC * 4         # 2.0s
FPS = 60
DURATION_SEC = 106.0           # 53 bars = 106.0s = 6360 frames
TOTAL_FRAMES = int(DURATION_SEC * FPS)

# 6 幕元数据与主色（严格遵循 60-30-10 配色表）
ACTS = [
    {"id": 1, "name": "开机对话框", "en": "ACT 01 · BOOT DIALOG", "start": 5.0, "end": 20.0, "color": "#7C84F0"},
    {"id": 2, "name": "书写台",     "en": "ACT 02 · WRITING DESK", "start": 20.0, "end": 28.0, "color": "#5698FF"},
    {"id": 3, "name": "数据表",     "en": "ACT 03 · SPREADSHEET",  "start": 28.0, "end": 36.0, "color": "#80E0FF"},
    {"id": 4, "name": "窗口工坊",   "en": "ACT 04 · WINDOW CRAFT", "start": 41.0, "end": 55.0, "color": "#5C5CC6"},
    {"id": 5, "name": "文件与名片", "en": "ACT 05 · FILES & CARD", "start": 55.0, "end": 68.0, "color": "#E27EFF"},
    {"id": 6, "name": "极速漫游",   "en": "ACT 06 · HYPER PAN",    "start": 68.0, "end": 94.0, "color": "#FF5CA8"},
]

# 32 态严格按通用规则出场顺序 + 强拍解锁时间（全部落在 .0s 或 .5s 拍点上）
UNLOCKS = [
    # 第一幕 · 开机对话框 (01–06)
    {"order": 1,  "state": "Normal",       "cn": "正常选择",   "act": 1, "ext": False, "fps": 12, "t": 5.5,  "milestone": "开始收集 · 共 32 种形态"},
    {"order": 2,  "state": "Help",         "cn": "帮助选择",   "act": 1, "ext": False, "fps": 12, "t": 7.5},
    {"order": 3,  "state": "Working",      "cn": "后台运行",   "act": 1, "ext": False, "fps": 12, "t": 9.5},
    {"order": 4,  "state": "Busy",         "cn": "忙 / 加载中", "act": 1, "ext": False, "fps": 12, "t": 11.5},
    {"order": 5,  "state": "Unavailable",  "cn": "不可用",     "act": 1, "ext": False, "fps": 12, "t": 13.5},
    {"order": 6,  "state": "Link",         "cn": "链接选择",   "act": 1, "ext": False, "fps": 12, "t": 15.5},
    # 第二幕 · 书写台 (07–09)
    {"order": 7,  "state": "Text",         "cn": "文本输入",   "act": 2, "ext": False, "fps": 12, "t": 20.5},
    {"order": 8,  "state": "VerticalText", "cn": "竖排文本",   "act": 2, "ext": True,  "fps": 12, "t": 22.5},
    {"order": 9,  "state": "Handwriting",  "cn": "手写涂鸦",   "act": 2, "ext": False, "fps": 12, "t": 25.5},
    # 第三幕 · 数据表 (10–12)
    {"order": 10, "state": "Cell",         "cn": "表格选格",   "act": 3, "ext": True,  "fps": 12, "t": 29.5},
    {"order": 11, "state": "ColResize",    "cn": "列宽拖拽",   "act": 3, "ext": True,  "fps": 12, "t": 31.5},
    {"order": 12, "state": "RowResize",    "cn": "行高拖拽",   "act": 3, "ext": True,  "fps": 12, "t": 33.5, "milestone_after": {"t": 35.0, "text": "PART 1 CLEAR · 还剩 20"}},
    # 第四幕 · 窗口工坊 (13–18)
    {"order": 13, "state": "Move",         "cn": "移动窗口",   "act": 4, "ext": False, "fps": 12, "t": 41.5},
    {"order": 14, "state": "Vertical",     "cn": "垂直缩放",   "act": 4, "ext": False, "fps": 12, "t": 44.0},
    {"order": 15, "state": "Horizontal",   "cn": "水平缩放",   "act": 4, "ext": False, "fps": 12, "t": 45.0},
    {"order": 16, "state": "Diagonal1",    "cn": "对角缩放 ↖↘", "act": 4, "ext": False, "fps": 12, "t": 46.0, "milestone": "过半！还剩 16"},
    {"order": 17, "state": "Diagonal2",    "cn": "对角缩放 ↗↙", "act": 4, "ext": False, "fps": 12, "t": 47.0},
    {"order": 18, "state": "Precision",    "cn": "精确十字",   "act": 4, "ext": False, "fps": 12, "t": 49.0},
    # 第五幕 · 文件与名片 (19–23)
    {"order": 19, "state": "Alternate",    "cn": "候选选择",   "act": 5, "ext": False, "fps": 12, "t": 55.5},
    {"order": 20, "state": "Copy",         "cn": "拖拽复制",   "act": 5, "ext": True,  "fps": 12, "t": 57.5},
    {"order": 21, "state": "Alias",        "cn": "快捷传送门", "act": 5, "ext": True,  "fps": 12, "t": 60.5},
    {"order": 22, "state": "Person",       "cn": "人物选择",   "act": 5, "ext": False, "fps": 12, "t": 64.5},
    {"order": 23, "state": "Pin",          "cn": "位置图钉",   "act": 5, "ext": False, "fps": 12, "t": 66.5},
    # 第六幕 · 极速漫游 (24–32)
    {"order": 24, "state": "Grab",         "cn": "悬停抓手",   "act": 6, "ext": True,  "fps": 12, "t": 68.5},
    {"order": 25, "state": "Grabbing",     "cn": "抓纸拖动",   "act": 6, "ext": True,  "fps": 12, "t": 70.5},
    {"order": 26, "state": "ZoomIn",       "cn": "放大特写",   "act": 6, "ext": True,  "fps": 12, "t": 74.5},
    {"order": 27, "state": "ZoomOut",      "cn": "缩小退远",   "act": 6, "ext": True,  "fps": 12, "t": 76.5},
    {"order": 28, "state": "PanCenter",    "cn": "中键蓄力",   "act": 6, "ext": True,  "fps": 12, "t": 78.0},
    {"order": 29, "state": "PanRight",     "cn": "极速右冲",   "act": 6, "ext": True,  "fps": 15, "t": 80.0},
    {"order": 30, "state": "PanDown",      "cn": "极速俯冲",   "act": 6, "ext": True,  "fps": 15, "t": 82.5},
    {"order": 31, "state": "PanLeft",      "cn": "倒带左冲",   "act": 6, "ext": True,  "fps": 15, "t": 85.5, "milestone": "最后一个！"},
    {"order": 32, "state": "PanUp",        "cn": "冲破天际",   "act": 6, "ext": True,  "fps": 15, "t": 88.5, "milestone_after": {"t": 91.0, "text": "COMPLETE · 32/32"}},
]

# 交互音效与运动事件（驱动 SFX 与纸张滑动底噪）
SFX_EVENTS = [
    {"t": 2.0,  "type": "star_burst",   "desc": "白箭头撞击四角星变身"},
    {"t": 4.0,  "type": "typewriter",   "count": 10, "step": 0.08, "desc": "片名打字机"},
    {"t": 7.5,  "type": "btn_click",    "desc": "点击问号按钮"},
    {"t": 9.5,  "type": "progress_tick","count": 6, "step": 0.25, "desc": "进度格逐格填入"},
    {"t": 11.5, "type": "stall_beep",   "count": 3, "step": 0.45, "desc": "进度卡住青蓝闪烁"},
    {"t": 13.5, "type": "error_deny",   "desc": "点击关闭被拒红闪摇头"},
    {"t": 15.2, "type": "progress_done","desc": "进度条啪地填满"},
    {"t": 17.0, "type": "btn_click",    "desc": "点击 More Info 触发 T1 长滑"},
    {"t": 20.6, "type": "typewriter",   "count": 11, "step": 0.11, "desc": "Notepad 横排打字"},
    {"t": 22.8, "type": "typewriter",   "count": 9,  "step": 0.14, "desc": "Notepad 竖排打字"},
    {"t": 25.5, "type": "btn_click",    "desc": "选中 Paint 铅笔"},
    {"t": 26.0, "type": "brush_glide",  "dur": 2.8,  "desc": "青色曲线一笔画冲出画布连到第三幕"},
    {"t": 29.5, "type": "glasses_glint","desc": "Cell 推镜框白光闪过"},
    {"t": 31.8, "type": "stretch_whoosh","dur": 1.0, "desc": "ColResize 撑开B列"},
    {"t": 33.8, "type": "stretch_whoosh","dur": 1.0, "desc": "RowResize 拉高第2行"},
    {"t": 35.0, "type": "milestone_fanfare", "desc": "PART 1 CLEAR"},
    {"t": 43.0, "type": "handle_pop",   "count": 8, "step": 0.09, "desc": "8个缩放手柄哒哒弹出"},
    {"t": 46.0, "type": "milestone_half","desc": "过半！第16颗星金闪三下"},
    {"t": 51.0, "type": "marquee_zip",  "dur": 3.5, "desc": "虚线选区冲出窗口吸附文件管理器"},
    {"t": 54.6, "type": "snap_lock",    "desc": "8手柄咔地吸附"},
    {"t": 57.5, "type": "ctrl_pop",     "desc": "Ctrl按下 + 文件夹一分为二啵"},
    {"t": 60.5, "type": "portal_open",  "dur": 2.2, "desc": "Alias 旋转传送门展开"},
    {"t": 63.0, "type": "portal_warp",  "dur": 1.0, "desc": "T4 传送门高速穿越"},
    {"t": 64.8, "type": "bounce_pop",   "count": 2, "step": 0.28, "desc": "联系人头像弹跳两下"},
    {"t": 66.8, "type": "pin_thunk",    "desc": "金色图钉笃地扎进卡片"},
    {"t": 70.8, "type": "paper_grab",   "count": 3, "step": 0.9,  "desc": "Grabbing 一顿一顿手抓方格纸拖动"},
    {"t": 74.5, "type": "zoom_in",      "desc": "放大镜推进 1.6x"},
    {"t": 76.5, "type": "zoom_out",     "desc": "缩小退远 0.85x"},
    {"t": 78.0, "type": "middle_click", "desc": "PanCenter 按下中键（0.5s 全片唯一静音留白！）"},
    {"t": 80.0, "type": "hyper_whoosh", "dur": 2.2, "desc": "PanRight 3倍速狂飙"},
    {"t": 82.5, "type": "dive_whoosh",  "dur": 2.6, "desc": "PanDown 俯冲穿过下花边"},
    {"t": 85.5, "type": "rewind_whoosh","dur": 2.8, "desc": "PanLeft 倒带飞回 + 最后一个警示"},
    {"t": 88.5, "type": "ascend_whoosh","dur": 2.5, "desc": "PanUp 垂直冲破顶栏"},
    {"t": 91.0, "type": "white_flash_complete", "desc": "白闪 + COMPLETE 32/32 金色流光"},
    {"t": 103.5,"type": "get_click",    "desc": "尾声点击 GET 按钮清澈收尾"},
]

# 镜头速度包络（用于驱动纸张滚动白噪动态音量：0=静止，1=常规滑行，3=狂飙）
SCROLL_SPEED_KEYFRAMES = [
    (0.0, 0.35), (2.0, 0.15), (4.0, 0.7), (5.0, 1.0), (5.6, 0.08),
    (16.8, 0.08), (17.2, 1.4), (19.6, 1.2), (20.2, 0.08),
    (25.0, 0.08), (25.5, 0.9), (28.0, 1.5), (29.2, 0.08),
    (35.8, 0.1), (36.4, 2.0), (40.2, 1.2), (41.2, 0.08),
    (51.0, 0.1), (51.5, 1.5), (54.6, 1.2), (55.2, 0.08),
    (62.8, 0.1), (63.1, 2.6), (64.2, 0.08),
    (67.8, 0.1), (68.2, 1.3), (68.8, 0.08),
    (70.5, 0.0), (71.0, 0.9), (71.5, 0.05), (72.0, 0.95), (72.6, 0.05), (73.1, 1.0), (73.8, 0.05),
    (77.8, 0.05), (78.0, 0.0), (79.9, 0.0),
    (80.0, 3.0), (82.4, 2.8), (82.5, 3.0), (85.4, 2.8), (85.5, 3.2), (88.4, 3.0), (88.5, 3.3), (91.0, 2.2),
    (92.0, 0.4), (94.0, 0.25), (99.0, 0.55), (103.5, 0.2), (106.0, 0.0),
]


def export_json(out_path: Path) -> None:
    payload = {
        "bpm": BPM,
        "beatSec": BEAT_SEC,
        "barSec": BAR_SEC,
        "fps": FPS,
        "durationSec": DURATION_SEC,
        "totalFrames": TOTAL_FRAMES,
        "acts": ACTS,
        "unlocks": UNLOCKS,
        "sfxEvents": SFX_EVENTS,
        "scrollSpeedKeyframes": SCROLL_SPEED_KEYFRAMES,
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    p = Path(__file__).resolve().parent / "timeline.json"
    export_json(p)
    print(f"Exported {p} ({len(UNLOCKS)} unlocks, {DURATION_SEC}s / {TOTAL_FRAMES} frames @ {FPS}fps)")
