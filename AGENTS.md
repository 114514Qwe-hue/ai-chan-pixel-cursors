# AI 娘动态像素鼠标指针仓库 · Agent 协作规范与防错表

本仓库包含多套 AI 娘 Q 版动态像素鼠标指针（Gemini 娘 32 件套、DeepSeek 娘 17 件套）及配套的开源 Windhawk 扩展光标接管 Mod。

完成任何修改、打包或发布后，运行统一校验：

```powershell
python project/shared/verify_repo.py
```

---

## 唯一标准入口

- **打包 / 编码 / HDR 调色 / `.ani` 二进制生成**：统一调用 [project/shared/cursor_pack.py](project/shared/cursor_pack.py)
  - Gemini 娘 32 件套重建：`python project/scripts/rebuild_96_and_apply.py`
  - DeepSeek 娘 17 件套重建：`python project_deepseek/scripts/rebuild_deepseek_and_apply.py`
- **Windhawk Mod 编译与热重载**：递增 [project/windhawk/gemini-extra-cursors.wh.cpp](project/windhawk/gemini-extra-cursors.wh.cpp) 顶部的 `// @version` 后运行 `python project/windhawk/build_and_install_mod.py`，由脚本自动解析版本号并更新注册表，触发 Windhawk 平滑热重载。

---

## 规则与强制执行对照表（Rule Enforcement Table）

> 原则：优先通过架构收口、运行时强校验、自动化检查与行为测试保障规范落地；仅将主观审美与交互流程约定保留在文档层。

| 正向规范 | 最高防错层级 | 强制执行机制（Enforced By） |
| :--- | :--- | :--- |
| 所有指针统一采用 `128×128` 画布与 `(32, 32)` 零跳动热点 | 架构 + 自动检查 | `project/shared/cursor_pack.py`（`CANVAS_SIZE`, `UNIFIED_HOTSPOT`, `encode_cur_frame` 运行时校验）+ `verify_repo.py` |
| `.ani` 统一输出 12 帧无压缩 32-bit BGRA `BI_RGB` DIB | 架构 + 自动检查 | `cursor_pack.py:write_ani()` + `verify_repo.py` |
| 所有打包脚本统一复用 `cursor_pack.py`；扩展光标说明统一指向本仓 Windhawk Mod | 架构 + 自动检查 | `rebuild_96_and_apply.py` 与 `rebuild_deepseek_and_apply.py` 共用 `cursor_pack.py` + `verify_repo.py` |
| Windhawk Mod 版本号以 `gemini-extra-cursors.wh.cpp` 中的 `// @version` 为唯一来源 | 架构 + 自动检查 | `build_and_install_mod.py:parse_mod_header()` + `verify_repo.py` |
| Win11 扩展光标直接取 `CursorBaseSize` 为目标尺寸，经 `PrepareNearestCachedCursorFile()` 最近邻预缩放后，在 `CURSOR_CREATION_SCALING_NONE` 下以 `LoadImageW(..., targetPx, targetPx, LR_LOADFROMFILE)` 1:1 加载 | 架构 + 自动检查 + 行为测试 | `gemini-extra-cursors.wh.cpp` + `verify_repo.py`（含实机 Win32 几何行为测试） |
| PowerShell 5.1 `.ps1` 统一使用 UTF-8 BOM；`install.inf` 统一使用 UTF-16 LE BOM + CRLF | 架构 + 自动检查 | `cursor_pack.py:write_ps1_utf8_bom()` / `write_install_inf_utf16le()` + `verify_repo.py` |
| 扩展形态左上角符号与人物主体保持像素零重叠 | 运行时断言 | `project/scripts/render_extra5_anim.py`（`if ov > 0: raise RuntimeError(...)`） |
| 临时渲染脚本在 `try/finally` 中自动清理，保持工作区整洁 | 架构 + 自动检查 | `render_extra5_anim.py` + `verify_repo.py` |
| 所有 API Key / Token 仅通过环境变量读取 | 自动检查 | `verify_repo.py` |
| 新角色/新形态严格遵循两阶段验收：先出静帧总览 → 获用户明确确认后再渲染 12 帧动画并高倍逐帧自检 | 文档约定（主观流程） | 本文件约定（依赖用户审美确认） |
| 制作前必读 `reference/` 官方高清三视图并忠实还原设定；所有视觉预览与自检统一输出轻量 PNG/GIF | 文档约定（主观审美） | 本文件约定（依赖肉眼核对） |
