r"""Build clean release packages for Gemini-chan 32-cursor pack.

Outputs under <repo>/release/:
  1. Gemini猫猫指针\              (ready-to-test unpacked folder)
  2. Gemini猫猫指针.zip           (lightweight pack: ~1-3 MB, official website guide if no Windhawk)
  3. Gemini猫猫指针_离线完整版.zip (offline all-in-one pack, built automatically when
                                   windhawk_setup_offline.exe is present)
"""
import glob
import os
import re
import shutil
import subprocess
import zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DIST_SDR = os.path.join(ROOT, "dist", "GeminiChan_SDR")
INSTALLER_SRC = os.path.join(ROOT, "project", "installer")
WH_SRC_DIR = os.path.join(ROOT, "project", "windhawk")
WH_CPP = os.path.join(WH_SRC_DIR, "gemini-extra-cursors.wh.cpp")
RELEASE_DIR = os.path.join(ROOT, "release")
STAGE_DIR = os.path.join(RELEASE_DIR, "Gemini猫猫指针")

COMPILER_DIR = r"C:\Program Files\Windhawk\Compiler"
CLANG = os.path.join(COMPILER_DIR, "bin", "clang++.exe")

OFFLINE_CANDIDATES = [
    os.path.join(INSTALLER_SRC, "windhawk_setup_offline.exe"),
    os.path.join(RELEASE_DIR, "windhawk_setup_offline.exe"),
    r"D:\下载\windhawk_setup_offline.exe",
]


def parse_mod_header(src_path: str) -> tuple[str, str]:
    with open(src_path, "r", encoding="utf-8") as f:
        head = f.read(4096)
    m_id = re.search(r"^//\s*@id\s+(\S+)", head, re.MULTILINE)
    m_ver = re.search(r"^//\s*@version\s+(\S+)", head, re.MULTILINE)
    raw_id = m_id.group(1) if m_id else "gemini-extra-cursors"
    ver = m_ver.group(1) if m_ver else "1.1.0"
    mod_id = raw_id if raw_id.startswith("local@") else f"local@{raw_id}"
    return mod_id, ver


def find_engine_dir() -> str | None:
    base = r"C:\Program Files\Windhawk\Engine"
    if not os.path.isdir(base):
        return None
    versions = sorted(d for d in os.listdir(base) if os.path.isdir(os.path.join(base, d)))
    return os.path.join(base, versions[-1]) if versions else None


def build_prebuilt_dlls(prebuilt_root: str) -> None:
    mod_id, mod_ver = parse_mod_header(WH_CPP)
    dll_name = f"{mod_id}_{mod_ver}_prebuilt.dll"
    engine_dir = find_engine_dir()

    built_ok = False
    if os.path.isfile(CLANG) and engine_dir:
        targets = [
            ("64", "x86_64-w64-mingw32"),
            ("32", "i686-w64-mingw32"),
        ]
        all_ok = True
        for arch, triple in targets:
            wh_lib = os.path.join(engine_dir, arch, "windhawk.lib")
            out_dir = os.path.join(prebuilt_root, arch)
            os.makedirs(out_dir, exist_ok=True)
            out_dll = os.path.join(out_dir, dll_name)
            cmd = [
                CLANG,
                "-std=c++23",
                "-O2",
                "-shared",
                "-DUNICODE",
                "-D_UNICODE",
                "-DWINVER=0x0A00",
                "-D_WIN32_WINNT=0x0A00",
                "-D_WIN32_IE=0x0A00",
                "-DNTDDI_VERSION=0x0A000008",
                "-D__USE_MINGW_ANSI_STDIO=0",
                "-DWH_MOD",
                f'-DWH_MOD_ID=L"{mod_id}"',
                f'-DWH_MOD_VERSION=L"{mod_ver}"',
                wh_lib,
                "-x",
                "c++",
                WH_CPP,
                "-include",
                "windhawk_api.h",
                "-target",
                triple,
                "-Wl,--export-all-symbols",
                "-o",
                out_dll,
                "-lgdi32",
                "-luser32",
                "-ladvapi32",
            ]
            res = subprocess.run(cmd, cwd=COMPILER_DIR, capture_output=True, text=True)
            if res.returncode != 0:
                print(f"[WARN] clang build failed for {arch}: {res.stderr}")
                all_ok = False
                break
            print(f"[OK] Prebuilt {arch}-bit DLL: {out_dll} ({os.path.getsize(out_dll)} bytes)")
        built_ok = all_ok

    if not built_ok:
        for arch in ("64", "32"):
            src_glob = glob.glob(rf"C:\ProgramData\Windhawk\Engine\Mods\{arch}\{mod_id}_{mod_ver}_*.dll")
            if not src_glob:
                src_glob = glob.glob(rf"C:\ProgramData\Windhawk\Engine\Mods\{arch}\{mod_id}_*.dll")
            if not src_glob:
                raise RuntimeError(f"Cannot build or find prebuilt {arch}-bit DLL for {mod_id}")
            latest = max(src_glob, key=os.path.getmtime)
            out_dir = os.path.join(prebuilt_root, arch)
            os.makedirs(out_dir, exist_ok=True)
            out_dll = os.path.join(out_dir, dll_name)
            shutil.copy2(latest, out_dll)
            print(f"[OK] Copied existing {arch}-bit DLL: {latest} -> {out_dll}")


def copy_with_utf8_bom(src: str, dst: str) -> None:
    """PowerShell 5.1 requires UTF-8 BOM to reliably parse Chinese characters."""
    with open(src, "r", encoding="utf-8-sig") as f:
        text = f.read()
    with open(dst, "w", encoding="utf-8-sig", newline="\r\n") as f:
        f.write(text)


def zip_folder(folder: str, zip_path: str, extra_files: list[tuple[str, str]] | None = None) -> None:
    base_name = os.path.basename(folder)
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for root, _, files in os.walk(folder):
            for fn in sorted(files):
                full = os.path.join(root, fn)
                rel = os.path.relpath(full, folder)
                zf.write(full, os.path.join(base_name, rel))
        if extra_files:
            for src, rel_arc in extra_files:
                comp = zipfile.ZIP_STORED if src.lower().endswith(".exe") else zipfile.ZIP_DEFLATED
                zf.write(src, os.path.join(base_name, rel_arc), compress_type=comp)
    size_mb = os.path.getsize(zip_path) / (1024 * 1024)
    print(f"[ZIP] {zip_path} ({size_mb:.2f} MB)")


def main() -> None:
    if os.path.isdir(STAGE_DIR):
        shutil.rmtree(STAGE_DIR)
    os.makedirs(STAGE_DIR, exist_ok=True)

    assets_dir = os.path.join(STAGE_DIR, "assets")
    cursors_dir = os.path.join(assets_dir, "cursors")
    wh_dir = os.path.join(assets_dir, "windhawk")
    prebuilt_dir = os.path.join(wh_dir, "prebuilt")
    os.makedirs(cursors_dir, exist_ok=True)
    os.makedirs(wh_dir, exist_ok=True)

    # 1. Root launcher (strict ASCII + CRLF for cmd.exe compatibility) & README
    with open(os.path.join(INSTALLER_SRC, "双击安装_Gemini猫猫指针.bat"), "r", encoding="utf-8-sig") as f:
        bat_text = f.read()
    for dst_bat in (
        os.path.join(INSTALLER_SRC, "双击安装_Gemini猫猫指针.bat"),
        os.path.join(STAGE_DIR, "双击安装_Gemini猫猫指针.bat"),
    ):
        with open(dst_bat, "w", encoding="ascii", newline="\r\n") as f:
            f.write(bat_text)
    shutil.copy2(
        os.path.join(INSTALLER_SRC, "README_RELEASE.txt"),
        os.path.join(STAGE_DIR, "README.txt"),
    )

    # 2. PowerShell UI script (enforce UTF-8 BOM for PowerShell 5.1)
    copy_with_utf8_bom(
        os.path.join(INSTALLER_SRC, "installer_ui.ps1"),
        os.path.join(assets_dir, "installer_ui.ps1"),
    )
    # Also normalize source file to UTF-8 BOM
    copy_with_utf8_bom(
        os.path.join(INSTALLER_SRC, "installer_ui.ps1"),
        os.path.join(INSTALLER_SRC, "installer_ui.ps1"),
    )

    # 3. Copy all 32 lossless SDR .ani cursors
    ani_files = sorted(glob.glob(os.path.join(DIST_SDR, "*.ani")))
    if len(ani_files) != 32:
        raise RuntimeError(f"Expected 32 .ani files in {DIST_SDR}, found {len(ani_files)}")
    for f in ani_files:
        shutil.copy2(f, os.path.join(cursors_dir, os.path.basename(f)))
    print(f"[OK] Copied {len(ani_files)} .ani cursors.")

    # 4. Copy Windhawk Mod source + prebuilt 64/32 DLLs
    shutil.copy2(WH_CPP, os.path.join(wh_dir, "gemini-extra-cursors.wh.cpp"))
    build_prebuilt_dlls(prebuilt_dir)

    # 5. Build lightweight zip: Gemini猫猫指针.zip
    light_zip = os.path.join(RELEASE_DIR, "Gemini猫猫指针.zip")
    zip_folder(STAGE_DIR, light_zip)

    # 6. Build offline all-in-one zip if windhawk_setup_offline.exe is available
    offline_exe = next((p for p in OFFLINE_CANDIDATES if os.path.isfile(p)), None)
    if offline_exe:
        full_zip = os.path.join(RELEASE_DIR, "Gemini猫猫指针_离线完整版.zip")
        zip_folder(STAGE_DIR, full_zip, extra_files=[(offline_exe, os.path.join("assets", "windhawk_setup_offline.exe"))])
    else:
        print(
            "[INFO] 未检测到 windhawk_setup_offline.exe，本次仅生成了精简包。\n"
            f"       将官方离线安装包放至 {os.path.join(INSTALLER_SRC, 'windhawk_setup_offline.exe')} 后重新运行本脚本，\n"
            "       即可自动同时产出 Gemini猫猫指针_离线完整版.zip。"
        )


if __name__ == "__main__":
    main()
