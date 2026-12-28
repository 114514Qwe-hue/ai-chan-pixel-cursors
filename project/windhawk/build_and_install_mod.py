"""Compile and smoothly hot-reload Windhawk mod `local@gemini-extra-cursors`.

Single source of truth: @id and @version are parsed directly from
`gemini-extra-cursors.wh.cpp` so version strings can never drift out of sync.
"""
import glob
import os
import re
import shutil
import subprocess
import time
import winreg

COMPILER_DIR = r"C:\Program Files\Windhawk\Compiler"
CLANG = os.path.join(COMPILER_DIR, "bin", "clang++.exe")
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SRC_LOCAL = os.path.join(SCRIPT_DIR, "gemini-extra-cursors.wh.cpp")
SDR_DIR = os.path.join(os.environ["LOCALAPPDATA"], "GeminiCursors_SDR")


def parse_mod_header(src_path: str) -> tuple[str, str]:
    with open(src_path, "r", encoding="utf-8") as f:
        head = f.read(4096)
    m_id = re.search(r"^//\s*@id\s+(\S+)", head, re.MULTILINE)
    m_ver = re.search(r"^//\s*@version\s+(\S+)", head, re.MULTILINE)
    if not m_id or not m_ver:
        raise RuntimeError(
            f"Missing // @id or // @version metadata in {src_path}"
        )
    raw_id = m_id.group(1)
    mod_id = raw_id if raw_id.startswith("local@") else f"local@{raw_id}"
    return mod_id, m_ver.group(1)


def find_engine_dir() -> str:
    base = r"C:\Program Files\Windhawk\Engine"
    versions = sorted(
        d for d in os.listdir(base) if os.path.isdir(os.path.join(base, d))
    )
    if not versions:
        raise RuntimeError(f"No Windhawk Engine version found under {base}")
    return os.path.join(base, versions[-1])


def main() -> None:
    mod_id, mod_ver = parse_mod_header(SRC_LOCAL)
    src_wh = rf"C:\ProgramData\Windhawk\ModsSource\{mod_id}.wh.cpp"
    build_seq = int(time.time()) % 1000000
    dll_name = f"{mod_id}_{mod_ver}_{build_seq}.dll"
    engine_dir = find_engine_dir()

    os.makedirs(os.path.dirname(src_wh), exist_ok=True)
    shutil.copy2(SRC_LOCAL, src_wh)

    targets = [
        ("64", "x86_64-w64-mingw32"),
        ("32", "i686-w64-mingw32"),
    ]

    for arch_sub, triple in targets:
        wh_lib = os.path.join(engine_dir, arch_sub, "windhawk.lib")
        out_dir = rf"C:\ProgramData\Windhawk\Engine\Mods\{arch_sub}"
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
            src_wh,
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
        print(f"BUILD {arch_sub} ({triple}) {mod_id}@{mod_ver}: rc={res.returncode}")
        if res.stdout:
            print("STDOUT:", res.stdout)
        if res.stderr:
            print("STDERR:", res.stderr)
        if res.returncode != 0:
            raise SystemExit(res.returncode)
        print("DLL_SIZE:", os.path.getsize(out_dll), out_dll)

    reg_base = rf"SOFTWARE\Windhawk\Engine\Mods\{mod_id}"
    with winreg.CreateKeyEx(
        winreg.HKEY_LOCAL_MACHINE, reg_base, 0, winreg.KEY_SET_VALUE
    ) as k:
        winreg.SetValueEx(k, "LibraryFileName", 0, winreg.REG_SZ, dll_name)
        winreg.SetValueEx(k, "Disabled", 0, winreg.REG_DWORD, 0)
        winreg.SetValueEx(k, "Include", 0, winreg.REG_SZ, "*")
        winreg.SetValueEx(k, "Exclude", 0, winreg.REG_SZ, "")
        winreg.SetValueEx(k, "Architecture", 0, winreg.REG_SZ, "")
        winreg.SetValueEx(k, "Version", 0, winreg.REG_SZ, mod_ver)
        winreg.SetValueEx(k, "SettingsChangeTime", 0, winreg.REG_DWORD, int(time.time()))

    settings_str = {
        "PanCenter.curFile": os.path.join(SDR_DIR, "PanCenter.ani"),
        "PanUp.curFile": os.path.join(SDR_DIR, "PanUp.ani"),
        "PanDown.curFile": os.path.join(SDR_DIR, "PanDown.ani"),
        "PanLeft.curFile": os.path.join(SDR_DIR, "PanLeft.ani"),
        "PanRight.curFile": os.path.join(SDR_DIR, "PanRight.ani"),
        "Grab.curFile": os.path.join(SDR_DIR, "Grab.ani"),
        "Grabbing.curFile": os.path.join(SDR_DIR, "Grabbing.ani"),
        "ZoomIn.curFile": os.path.join(SDR_DIR, "ZoomIn.ani"),
        "ZoomOut.curFile": os.path.join(SDR_DIR, "ZoomOut.ani"),
        "Cell.curFile": os.path.join(SDR_DIR, "Cell.ani"),
        "VerticalText.curFile": os.path.join(SDR_DIR, "VerticalText.ani"),
        "Alias.curFile": os.path.join(SDR_DIR, "Alias.ani"),
        "Copy.curFile": os.path.join(SDR_DIR, "Copy.ani"),
        "ColResize.curFile": os.path.join(SDR_DIR, "ColResize.ani"),
        "RowResize.curFile": os.path.join(SDR_DIR, "RowResize.ani"),
    }
    with winreg.CreateKeyEx(
        winreg.HKEY_LOCAL_MACHINE, reg_base + r"\Settings", 0, winreg.KEY_SET_VALUE
    ) as ks:
        winreg.SetValueEx(ks, "CursorSizeOverride", 0, winreg.REG_DWORD, 0)
        for sk, sv in settings_str.items():
            winreg.SetValueEx(ks, sk, 0, winreg.REG_SZ, sv)
            sec = sk.split(".")[0]
            winreg.SetValueEx(ks, f"{sec}.keepOriginal", 0, winreg.REG_DWORD, 0)

    print("REGISTRY_OK (smooth hot-reload triggered, do NOT restart Windhawk service)")

    # Best-effort cleanup of stale previous DLLs after Windhawk swaps handles
    time.sleep(2)
    for arch_sub, _ in targets:
        out_dir = rf"C:\ProgramData\Windhawk\Engine\Mods\{arch_sub}"
        for old_dll in glob.glob(os.path.join(out_dir, f"{mod_id}_*.dll")):
            if os.path.basename(old_dll) != dll_name:
                try:
                    os.remove(old_dll)
                except OSError:
                    pass


if __name__ == "__main__":
    main()
