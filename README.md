# AI 娘 Q 版动态像素鼠标指针

一套专为 Windows 11 打造的 **AI 娘动态像素鼠标指针**，包含 **Gemini 娘 32 件套**（17 件系统标准 + 15 件 Windhawk 扩展接管）与 **DeepSeek 娘 17 件套**（系统标准）。

- **统一零跳动架构**：全部 `.ani` 采用 `128×128` 画布与固定热点 `(32, 32)`，跨状态切换角色原地零位移。
- **像素级锐利**：常规形态 12fps、四向中键滚轮 15fps，无压缩 32-bit BGRA `BI_RGB` DIB 帧；配合开源 Windhawk Mod 在 Chromium / Electron 应用中实现 **1:1 最近邻无模糊扩展光标接管**。
- **SDR / HDR 双配色**：内置 HDR 防发白专调版本，并支持软件光标修复选项。

---

## 下载与快速安装

- **GitHub Releases**：https://github.com/114514Qwe-hue/ai-chan-pixel-cursors/releases

> 普通玩家直接下载发行包（`Gemini猫猫指针.zip` 精简版或 `Gemini猫猫指针_离线完整版.zip`），无需克隆本仓库。

1. 解压后双击 `双击安装_Gemini猫猫指针.bat`。
2. 选择安装模式：
   - **完整 32 件套**：17 件 Windows 标准指针 + 15 件浏览器/应用扩展形态（自动搭配开源 [Windhawk](https://windhawk.net/) 与本仓 Mod `project/windhawk/gemini-extra-cursors.wh.cpp`）。
   - **仅基础 17 件**：不依赖任何第三方工具，无需管理员权限。
3. 按显示器选择指针大小（48 / 64 / 80px）及是否开启 HDR 防发白修复，点击应用即可生效。
4. 随时可再次打开并点击「恢复系统默认」还原 Windows 默认指针。

也可通过命令行手动切换（`dist/` 与 `dist_deepseek/`）：

```powershell
# 启用 Gemini 娘 SDR 版（BaseSize=64）
powershell -ExecutionPolicy Bypass -File .\dist\Apply_GeminiCursors.ps1 -Mode SDR -BaseSize 64

# 切换 Gemini 娘 HDR 版
powershell -ExecutionPolicy Bypass -File .\dist\Apply_GeminiCursors.ps1 -Mode HDR -BaseSize 64

# 切换 DeepSeek 娘 SDR 版
powershell -ExecutionPolicy Bypass -File .\dist_deepseek\Apply_DeepSeekCursors.ps1 -Mode SDR -BaseSize 64

# 恢复 Windows 默认指针
powershell -ExecutionPolicy Bypass -File .\dist\Restore_DefaultCursors.ps1
```

---

## Gemini 娘 32 种形态一览

### Windows 原生槽位（17 件 · 12fps）

`Normal` 正常选择 · `Help` 帮助选择 · `Working` 后台运行 · `Busy` 忙碌 · `Precision` 精确选择 · `Text` 文本选择 · `Handwriting` 手写 · `Unavailable` 不可用 · `Vertical` 垂直调整 · `Horizontal` 水平调整 · `Diagonal1` 对角缩放 ↖↘ · `Diagonal2` 对角缩放 ↗↙ · `Move` 移动 · `Alternate` 候选 · `Link` 链接选择 · `Person` 个人选择 · `Pin` 位置选择

### Windhawk 全局扩展槽位（15 件）

| 光标 | 场景 | 帧率 |
| :--- | :--- | :--- |
| `PanCenter` | 中键静止平移圆圈 | 12fps |
| `PanUp` / `PanDown` / `PanLeft` / `PanRight` | 中键四向自动滚动 | **15fps** |
| `Grab` / `Grabbing` | CSS 可拖动张开手 / 按住拖动抠底边 | 12fps |
| `ZoomIn` / `ZoomOut` | 放大镜 `+` / `-` | 12fps |
| `Copy` / `Alias` | 拖拽复制 `+` / 快捷方式弯箭头传送门 | 12fps |
| `ColResize` / `RowResize` | 左右 / 上下分栏拖动 | 12fps |
| `Cell` | 表格单元格粗十字（金边圆眼镜） | 12fps |
| `VerticalText` | 竖排横置 `I` 梁（22° 歪头） | 12fps |

---

## 仓库核心结构

```text
├── project/
│   ├── shared/cursor_pack.py           # 统一画布/热点/HDR调色/.ani/.inf/.ps1/ZIP 打包库
│   ├── shared/verify_repo.py           # 全仓静态检查 + Win32 实机几何行为测试
│   ├── windhawk/gemini-extra-cursors.wh.cpp  # Windhawk 扩展光标接管 Mod 源码
│   ├── windhawk/build_and_install_mod.py     # 自动编译 64/32 位 DLL 并热重载
│   ├── installer/                      # 图形化一键安装器
│   ├── scripts/                        # Gemini 娘 32 件套构建与渲染脚本
│   ├── sprites/                        # 终帧与分层像素素材
│   └── ase/                            # 真 12 帧 LibreSprite .ase 工程
├── project_deepseek/                   # DeepSeek 娘 17 件套工程
├── dist/ & dist_deepseek/              # 可直接应用的 SDR/HDR 指针与脚本
└── showcase/                           # 展示片分镜、配乐合成脚本与 Remotion 源码
```

---

## 开发者构建与校验

依赖：Python 3 + `Pillow`（重建与校验）；Windhawk 1.7+ 内置 Clang（编译 Mod）；Node.js（可选，重渲染展示片）。

```powershell
# 全仓一致性与 Win32 最近邻行为校验
python project/shared/verify_repo.py

# 重建 Gemini 娘 32 件套（SDR + HDR + ZIP）
python project/scripts/rebuild_96_and_apply.py

# 重建 DeepSeek 娘 17 件套（SDR + HDR + ZIP）
python project_deepseek/scripts/rebuild_deepseek_and_apply.py

# 编译并热重载 Windhawk Mod（需管理员权限）
python project/windhawk/build_and_install_mod.py
```

---

## 协议与致谢

- **美术与指针资产**（像素帧、`.ani`、`.ase`、封面与展示视觉）：**CC BY-NC-SA 4.0**（署名 — **非商业性使用** — 相同方式共享）。
- **代码、脚本与 Windhawk Mod 源码**：**MIT License**。
- 详情见 [LICENSE](LICENSE)。

致谢：
- 角色人设原作：[**zipzippipe**](https://space.bilibili.com/4168597)（设定集整理参考：[lmy414/ai-chan-sheets](https://github.com/lmy414/ai-chan-sheets)）
- 扩展光标运行时：[Windhawk](https://windhawk.net/)
- HDR 软件光标修复原理参考：ToastyX SoftCursor（zlib License）
- 展示片像素字体：[Fusion Pixel Font](https://github.com/TakWolf/fusion-pixel-font)（SIL OFL 1.1）
