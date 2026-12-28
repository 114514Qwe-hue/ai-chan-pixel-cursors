"""Rebuild DeepSeek-chan 17-piece SDR/HDR animated cursor pack via shared single source of truth."""
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJ_DIR = os.path.dirname(SCRIPT_DIR)
ROOT_DIR = os.path.dirname(PROJ_DIR)
SPRITES_DIR = os.path.join(PROJ_DIR, 'sprites')
FINAL_FRAMES_DIR = os.path.join(SPRITES_DIR, 'final_128_frames')
DIST = os.path.join(ROOT_DIR, 'dist_deepseek')
ZIP_PATH = os.path.join(ROOT_DIR, 'archive', '发布包与历史版本', 'DeepSeek娘_17件套动态像素鼠标指针.zip')

sys.path.insert(0, os.path.join(ROOT_DIR, 'project', 'shared'))
import cursor_pack as cp

README = '''DeepSeek娘（鲸鱼女仆）· 全套 17 件 Q 版动态表情像素鼠标指针
==================================================================

全部 17 个 Windows 指针均为独家 Q 版 DeepSeek 鲸鱼娘动态表情（17 款不重样表情 + Q 弹头/鲸鱼鳍耳摇扇/大圆弧呆毛晃动/小手拍桌/蓝白卷发摇曳 12 帧约 12 fps 动画 + 专属海洋水晶功能符号）。
采用 128×128 统一热点 (32, 32) 零跳动锚定架构：无论在 Normal / Text / Link / Move / 缩放等任意状态间切换，DeepSeek 娘均原地零位移丝滑变脸。
默认显示尺寸为 CursorBaseSize = 64（与 Gemini 娘套系视觉大小完全一致）。

包含两套完整方案：
1. DeepSeekChan_SDR/  —— 标准 SDR 显示器配色版（方案名：DeepSeek娘，默认）
2. DeepSeekChan_HDR/  —— Windows HDR 屏幕防发白专调版（方案名：DeepSeek娘 (HDR)）

安装方式（任选其一）：
- 方式 A（免管理员权限，一键立即应用）：
  右键运行 Apply_DeepSeekCursors.ps1（默认 SDR 版、BaseSize=64）。
  如需自定义尺寸或切换 SDR/HDR：
    powershell -ExecutionPolicy Bypass -File .\\Apply_DeepSeekCursors.ps1 -Mode SDR -BaseSize 64
- 方式 B（标准 Windows INF 安装）：
  进入对应文件夹右键 install.inf -> 安装，然后在 控制面板 -> 鼠标 -> 指针 选择对应方案。
- 恢复默认：运行 Restore_DefaultCursors.ps1。
'''


def main() -> None:
    cp.build_cursor_pack(
        final_frames_dir=FINAL_FRAMES_DIR,
        dist_dir=DIST,
        zip_path=ZIP_PATH,
        cursor_names=cp.STANDARD_17,
        folder_prefix='DeepSeekChan',
        local_dest_prefix='DeepSeekCursors',
        scheme_name='DeepSeek娘',
        cur_dir_base=r'Cursors\DeepSeekChan',
        apply_ps1_name='Apply_DeepSeekCursors.ps1',
        apply_class_name='DeepSeekCursorApply',
        readme_text=README,
        extra_files=(
            (os.path.join(SPRITES_DIR, 'DeepSeekChan_17_Preview.gif'), 'DeepSeekChan_17_Preview.gif'),
        ),
    )
    print('Repacked DeepSeek-chan 17-piece zip:', ZIP_PATH, os.path.getsize(ZIP_PATH), 'bytes')


if __name__ == '__main__':
    main()
