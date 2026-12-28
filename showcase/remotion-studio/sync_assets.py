"""
同步视频工程所需全部资产至 showcase/remotion-studio/public/，
并导出精确素材宽高表 assetSizes.json 与类型安全索引，同时下载开源 Fusion Pixel 12px 像素字体。
"""
from __future__ import annotations

import json
import os
import shutil
import urllib.request
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
SHOWCASE_DIR = REPO_ROOT / "showcase"
STUDIO_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = STUDIO_DIR / "public"
DATA_DIR = STUDIO_DIR / "src" / "data"

ASSETS_SRC = SHOWCASE_DIR / "assets" / "03_可用成品素材"
SPRITES_SRC = REPO_ROOT / "project" / "sprites" / "final_128_frames"
AUDIO_SRC = SHOWCASE_DIR / "audio"


def link_or_copy(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists():
        if dst.stat().st_size == src.stat().st_size and int(dst.stat().st_mtime) == int(src.stat().st_mtime):
            return
        dst.unlink()
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


def download_fusion_pixel_font() -> str:
    font_dir = PUBLIC_DIR / "fonts"
    font_dir.mkdir(parents=True, exist_ok=True)
    local_ttf = font_dir / "fusion-pixel-12px-zh_hans.ttf"
    if local_ttf.exists() and local_ttf.stat().st_size > 100_000:
        print(f"  [字体] 已存在本地 TTF {local_ttf.name} ({local_ttf.stat().st_size // 1024} KB)")
        return "fonts/fusion-pixel-12px-zh_hans.ttf"
    target = font_dir / "fusion-pixel-12px-zh_hans.woff2"
    if target.exists() and target.stat().st_size > 100_000:
        print(f"  [字体] 已存在 {target.name} ({target.stat().st_size // 1024} KB)")
        return "fonts/fusion-pixel-12px-zh_hans.woff2"

    urls = [
        "https://cdn.jsdelivr.net/npm/fusion-pixel-font@latest/dist/fusion-pixel-12px-proportional-zh_hans.otf.woff2",
        "https://cdn.jsdelivr.net/gh/TakWolf/fusion-pixel-font@master/build/fusion-pixel-12px-proportional-zh_hans.otf.woff2",
        "https://cdn.jsdelivr.net/npm/@fontsource/fusion-pixel-12px-proportional-zh-hans/files/fusion-pixel-12px-proportional-zh-hans-chinese-simplified-400-normal.woff2",
        "https://unpkg.com/fusion-pixel-font/dist/fusion-pixel-12px-proportional-zh_hans.otf.woff2",
    ]
    for url in urls:
        try:
            print(f"  [字体] 尝试下载: {url}")
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = resp.read()
                if len(data) > 50_000:
                    target.write_bytes(data)
                    print(f"  [字体] 下载成功! ({len(data) // 1024} KB)")
                    return "fonts/fusion-pixel-12px-zh_hans.woff2"
        except Exception as e:
            print(f"  [字体] 该源不可用: {e}")

    # 尝试下载 Fusion Pixel GitHub Release zip 并提取
    try:
        api_url = "https://api.github.com/repos/TakWolf/fusion-pixel-font/releases/latest"
        print(f"  [字体] 查询 GitHub 最新 Release...")
        req = urllib.request.Request(api_url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            rel = json.loads(resp.read().decode("utf-8"))
        for asset in rel.get("assets", []):
            name = asset.get("name", "")
            if "12px-proportional" in name and "woff2" in name and name.endswith(".zip"):
                dl_url = asset["browser_download_url"]
                print(f"  [字体] 下载 Release 包: {name}")
                import io, zipfile
                with urllib.request.urlopen(urllib.request.Request(dl_url, headers={"User-Agent": "Mozilla/5.0"}), timeout=45) as r2:
                    zf = zipfile.ZipFile(io.BytesIO(r2.read()))
                    for zi in zf.namelist():
                        if "zh_hans" in zi and zi.endswith(".woff2"):
                            target.write_bytes(zf.read(zi))
                            print(f"  [字体] 提取成功: {zi} ({target.stat().st_size // 1024} KB)")
                            return "fonts/fusion-pixel-12px-zh_hans.woff2"
    except Exception as e:
        print(f"  [字体] GitHub Release 提取失败: {e}")

    return ""


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)

    # 1) 同步 32 态 × 12 帧 = 384 帧真实指针帧
    print("[1/5] 同步 384 帧真实 128x128 指针帧...")
    sprite_count = 0
    for state_dir in sorted(SPRITES_SRC.iterdir()):
        if not state_dir.is_dir():
            continue
        for png in sorted(state_dir.glob("*.png")):
            link_or_copy(png, PUBLIC_DIR / "sprites" / state_dir.name / png.name)
            sprite_count += 1
    print(f"      已同步 {sprite_count} 帧")

    # 2) 同步底图与所有 4x / 平滑透明成品素材，建立纯英文别名映射 + 精确像素尺寸表
    print("[2/5] 同步定稿底图与 4x 分层零件，并记录精确尺寸...")
    asset_map: dict[str, str] = {}
    asset_sizes: dict[str, list[int]] = {}

    # 2K 浅色方格纸底图
    bg_src = SHOWCASE_DIR / "assets" / "01_定稿素材" / "02_2K浅色方格纸主底图.jpg"
    bg_rel = "assets/bg_grid_paper_2k.jpg"
    link_or_copy(bg_src, PUBLIC_DIR / bg_rel)
    with Image.open(bg_src) as im:
        asset_map["bg_grid_paper_2k"] = bg_rel
        asset_sizes["bg_grid_paper_2k"] = [im.width, im.height]

    # 映射所有 4x 与光效素材到清晰可维护的英文路径（避免中文 URL 编码隐患）
    categories = [
        ("border", ASSETS_SRC / "02_无缝滚动花边" / "4x"),
        ("props",  ASSETS_SRC / "03_像素配件与符号" / "4x"),
        ("fx",     ASSETS_SRC / "03_像素配件与符号" / "光效_平滑透明"),
        ("act123", ASSETS_SRC / "04_Windows组件_第1-3幕" / "4x"),
        ("act456", ASSETS_SRC / "05_Windows组件_第4-6幕" / "4x"),
    ]
    idx = 0
    for cat, src_dir in categories:
        if not src_dir.exists():
            continue
        for png in sorted(src_dir.glob("*.png")):
            idx += 1
            stem = png.stem
            # 用稳定 ASCII 文件名保存，但以原中文 stem 作为逻辑 key 方便对照分镜文档！
            safe_name = f"{cat}_{idx:03d}.png"
            rel = f"assets/{cat}/{safe_name}"
            link_or_copy(png, PUBLIC_DIR / rel)
            with Image.open(png) as im:
                asset_map[stem] = rel
                asset_sizes[stem] = [im.width, im.height]

    print(f"      已同步 {len(asset_map)} 个场景素材")

    # 3) 同步音频与统一时间轴 JSON
    print("[3/5] 同步音频与 timeline.json...")
    for audio_name in ("master_mix.wav", "master_mix.mp3", "bgm_only.wav", "solo_master_mix.wav", "solo_master_mix.mp3", "solo_bgm_only.wav"):
        src_a = AUDIO_SRC / audio_name
        if src_a.exists():
            link_or_copy(src_a, PUBLIC_DIR / "audio" / audio_name)
    shutil.copy2(AUDIO_SRC / "timeline.json", DATA_DIR / "timeline.json")

    # 4) 下载 Fusion Pixel 12px 像素字体
    print("[4/5] 准备 Fusion Pixel 12px 开源中文字体...")
    font_rel = download_fusion_pixel_font()

    # 5) 写出 assetsManifest.json
    print("[5/5] 写入 src/data/assetsManifest.json...")
    manifest = {
        "fontPath": font_rel,
        "paths": asset_map,
        "sizes": asset_sizes,
    }
    (DATA_DIR / "assetsManifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print("全部资产同步完成！")


if __name__ == "__main__":
    main()
