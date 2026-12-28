DeepSeek娘（鲸鱼女仆）· 全套 17 件 Q 版动态表情像素鼠标指针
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
    powershell -ExecutionPolicy Bypass -File .\Apply_DeepSeekCursors.ps1 -Mode SDR -BaseSize 64
- 方式 B（标准 Windows INF 安装）：
  进入对应文件夹右键 install.inf -> 安装，然后在 控制面板 -> 鼠标 -> 指针 选择对应方案。
- 恢复默认：运行 Restore_DefaultCursors.ps1。
