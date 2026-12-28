"""Rebuild Gemini-chan 32-piece SDR/HDR animated cursor pack via shared single source of truth."""
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
ROOT_DIR = os.path.dirname(PROJECT_DIR)
SPRITES_DIR = os.path.join(PROJECT_DIR, 'sprites')
FINAL_FRAMES_DIR = os.path.join(SPRITES_DIR, 'final_128_frames')
DIST = os.path.join(ROOT_DIR, 'dist')
ZIP_PATH = os.path.join(ROOT_DIR, 'archive', '发布包与历史版本', 'Gemini娘_32件套动态像素鼠标指针.zip')

sys.path.insert(0, os.path.join(PROJECT_DIR, 'shared'))
import cursor_pack as cp

# 15 fps (4 jiffies) for directional high-speed autoscroll; 12 fps (5 jiffies) for all others
JIFFIES_MAP = {
    'PanUp': 4,
    'PanDown': 4,
    'PanLeft': 4,
    'PanRight': 4,
}

README = '''Gemini娘 · 全套 32 件 Q 版动态表情像素鼠标指针（17 件系统标准 + 15 件 Windhawk 全局扩展）
========================================================================================

本套指针包含 17 件 Windows 系统标准动态指针 + 15 件 Chromium/Electron 浏览器与应用专属扩展动态指针（总计 32 款不重样表情与角色微剧场动作）。
全部 32 件严格采用 128×128 统一热点 (32, 32) 零跳动锚定架构：无论在 Windows 标准状态间切换，还是由 Windhawk Mod 接管中键滚动、缩放、抓手、分栏、表格、复制、快捷方式与竖排文本形态，Gemini 娘均原地零位移丝滑变身。
默认显示尺寸为 CursorBaseSize = 64（64×64 像素级锐利对齐）。

包含两套完整配色方案：
1. GeminiChan_SDR/  —— 标准 SDR 显示器配色版（方案名：Gemini娘，默认，内含全部 32 个 .ani）
2. GeminiChan_HDR/  —— Windows HDR 屏幕防发白专调版（方案名：Gemini娘 (HDR)，内含全部 32 个 .ani）

------------------------------------------------------------------
一、Windows 基础 17 件安装方式（任选其一）
------------------------------------------------------------------
- 方式 A（免管理员权限，一键立即应用）：
  右键运行 Apply_GeminiCursors.ps1（默认 SDR 版、BaseSize=64，同时将全部 32 个 .ani 部署至本地目录）。
  自定义尺寸或切换 SDR/HDR：
    powershell -ExecutionPolicy Bypass -File .\\Apply_GeminiCursors.ps1 -Mode SDR -BaseSize 64
- 方式 B（标准 Windows INF 安装）：
  进入对应文件夹右键 install.inf -> 安装，然后在 控制面板 -> 鼠标 -> 指针 选择对应方案。
- 恢复默认：运行 Restore_DefaultCursors.ps1。

------------------------------------------------------------------
二、全套 15 件全局扩展形态（配合开源 Windhawk Mod v1.1.0 使用）
------------------------------------------------------------------
由随仓库附带的开源 Windhawk Mod `project/windhawk/gemini-extra-cursors.wh.cpp` 全自动接管
（内置纯整数像素画最近邻缩放，零模糊、零二次放大）：

  PanCenter.ani     中键静止滚轮圆圈         鼓腮憋气微抖微缩放 (12fps)
  PanUp.ani         中键向上自动滚动         兴奋 360° 旋转见背面 + 白色空气突破动线 (15fps)
  PanDown.ani       中键向下自动滚动         双眼螺旋眩晕 360° 旋转见背面 (15fps)
  PanLeft.ani       中键向左自动滚动         迎风左倾冲刺 + 右侧双缕飘发与速度线 (15fps)
  PanRight.ani      中键向右自动滚动         单拳超人右冲刺 + 左侧双缕飘发与速度线 (15fps)
  Grab.ani          可拖动元素张开手         俏皮抬手招手 + 好奇猫笑 (12fps)
  Grabbing.ani      按住拖动握拳抓手         整只压扁双爪死抠底边 + 紧张小圆豆眼 (12fps)
  ZoomIn.ani        放大镜 +                 前倾凑近星星眼狂喜脉冲 (12fps)
  ZoomOut.ani       放大镜 -                 战术性缩远后仰 + 斜垂飞机耳 + 护胸小爪 (12fps)
  Copy.ani          拖拽复制 +               开心猫笑 + 右肩弹出全息迷你分身小双子 (12fps)
  Alias.ani         快捷方式弯箭头           发光蓝紫传送门旋转探头 Wink (12fps)
  ColResize.ani     左右分栏拖动             双爪左右撑开两道发光水晶分栏墙 (12fps)
  RowResize.ani     上下分栏拖动             双手高举托起头顶发光水晶横杠 (12fps)
  Cell.ani          表格单元格粗十字         金边像素圆眼镜 + 推镜框学霸白光反光 (12fps)
  VerticalText.ani  竖排横置 I 梁            22° 大歪头杀摆头读竖排书 + 好奇问号 (12fps)

编译与热重载命令（需已安装 Windhawk 且以管理员权限运行）：
  python project\\windhawk\\build_and_install_mod.py
'''


def main() -> None:
    cp.build_cursor_pack(
        final_frames_dir=FINAL_FRAMES_DIR,
        dist_dir=DIST,
        zip_path=ZIP_PATH,
        cursor_names=cp.ALL_32,
        folder_prefix='GeminiChan',
        local_dest_prefix='GeminiCursors',
        scheme_name='Gemini娘',
        cur_dir_base=r'Cursors\GeminiChan',
        apply_ps1_name='Apply_GeminiCursors.ps1',
        apply_class_name='GeminiCursorApply',
        readme_text=README,
        jiffies_map=JIFFIES_MAP,
        extra_files=(
            (os.path.join(SPRITES_DIR, 'GeminiChan_22_Preview.gif'), 'GeminiChan_22_Preview.gif'),
            (os.path.join(SPRITES_DIR, 'GeminiChan_Extra5_Preview.gif'), 'GeminiChan_Extra5_Preview.gif'),
            (os.path.join(SPRITES_DIR, 'GeminiChan_Extra10_Preview.gif'), 'GeminiChan_Extra10_Preview.gif'),
        ),
    )
    print('Repacked Gemini-chan 32-piece zip:', ZIP_PATH, os.path.getsize(ZIP_PATH), 'bytes')


if __name__ == '__main__':
    main()
