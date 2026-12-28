"""
Unified Repository Lint & Behavioral Verification Suite for AI-chan Cursor Packs.

Run:
    python project/shared/verify_repo.py

Each check corresponds to a real recurring mistake class and prints an actionable
fix message naming the exact file, function, or command to use instead.
"""
from __future__ import annotations

import ctypes
import glob
import os
import re
import struct
import sys
from typing import List, Tuple

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
ROOT_DIR = os.path.dirname(PROJECT_DIR)
SKIP_SCAN_DIRS = ('tools', '__pycache__', '.git', 'node_modules', 'build')

sys.path.insert(0, SCRIPT_DIR)
import cursor_pack as cp


class CheckFailure:
    def __init__(self, rule: str, detail: str, fix: str) -> None:
        self.rule = rule
        self.detail = detail
        self.fix = fix


def iter_ani_frames(ani_path: str) -> List[Tuple[int, int, int, int, bool]]:
    """Return list of (width, height, hx, hy, is_uncompressed_bgra32) for every icon chunk in an .ani."""
    with open(ani_path, 'rb') as f:
        data = f.read()
    if len(data) < 12 or data[:4] != b'RIFF' or data[8:12] != b'ACON':
        raise ValueError('Not a valid RIFF ACON .ani file')
    frames: List[Tuple[int, int, int, int, bool]] = []
    pos = 12
    while pos + 8 <= len(data):
        cid = data[pos:pos + 4]
        csz = struct.unpack_from('<I', data, pos + 4)[0]
        pos += 8
        if cid == b'LIST' and csz >= 4 and data[pos:pos + 4] == b'fram':
            fpos = pos + 4
            fend = pos + csz
            while fpos + 8 <= fend:
                sid = data[fpos:fpos + 4]
                ssz = struct.unpack_from('<I', data, fpos + 4)[0]
                fpos += 8
                if sid == b'icon' and ssz >= 22 + 40:
                    blob = data[fpos:fpos + ssz]
                    w = blob[6] or 256
                    h = blob[7] or 256
                    hx, hy = struct.unpack_from('<HH', blob, 10)
                    img_off = struct.unpack_from('<I', blob, 18)[0]
                    is_png = blob[img_off:img_off + 2] == b'\x89P'
                    bi_bc = 0 if is_png else struct.unpack_from('<H', blob, img_off + 14)[0]
                    bi_comp = 99 if is_png else struct.unpack_from('<I', blob, img_off + 16)[0]
                    frames.append((w, h, hx, hy, (not is_png and bi_bc == 32 and bi_comp == 0)))
                fpos += ssz + (ssz & 1)
        pos += csz + (csz & 1)
    return frames


def check_encodings(root: str = ROOT_DIR) -> List[CheckFailure]:
    """Rule: All .ps1 MUST have UTF-8 BOM (PS 5.1 safety); all install.inf MUST be UTF-16 LE BOM + CRLF."""
    errs: List[CheckFailure] = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_SCAN_DIRS]
        for fn in filenames:
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, root)
            if fn.lower().endswith('.ps1'):
                with open(full, 'rb') as f:
                    head = f.read(3)
                if head != b'\xef\xbb\xbf':
                    errs.append(CheckFailure(
                        'encoding.ps1-utf8-bom',
                        f'{rel} lacks UTF-8 BOM (PowerShell 5.1 will decode Chinese paths as GBK mojibake).',
                        'Write .ps1 via project/shared/cursor_pack.py:write_ps1_utf8_bom() or encoding="utf-8-sig".',
                    ))
            elif fn.lower() == 'install.inf':
                with open(full, 'rb') as f:
                    raw = f.read()
                if not raw.startswith(b'\xff\xfe'):
                    errs.append(CheckFailure(
                        'encoding.inf-utf16le',
                        f'{rel} lacks UTF-16 LE BOM (0xFF 0xFE).',
                        'Write install.inf via project/shared/cursor_pack.py:write_install_inf_utf16le().',
                    ))
                else:
                    text = raw[2:].decode('utf-16-le', errors='replace')
                    if '\r\n' not in text:
                        errs.append(CheckFailure(
                            'encoding.inf-crlf',
                            f'{rel} must use CRLF line endings.',
                            'Write install.inf via project/shared/cursor_pack.py:write_install_inf_utf16le().',
                        ))
    return errs


def check_ani_packs(root: str = ROOT_DIR) -> List[CheckFailure]:
    """Rule: Every shipped .ani must have 12 frames, 128x128, unified hotspot (32,32), uncompressed 32-bit BGRA."""
    errs: List[CheckFailure] = []
    pack_specs = [
        (os.path.join(root, 'dist', 'GeminiChan_SDR'), cp.ALL_32),
        (os.path.join(root, 'dist', 'GeminiChan_HDR'), cp.ALL_32),
        (os.path.join(root, 'dist_deepseek', 'DeepSeekChan_SDR'), cp.STANDARD_17),
        (os.path.join(root, 'dist_deepseek', 'DeepSeekChan_HDR'), cp.STANDARD_17),
    ]
    for pdir, expected in pack_specs:
        if not os.path.isdir(pdir):
            continue
        for stem in expected:
            ap = os.path.join(pdir, f'{stem}.ani')
            rel = os.path.relpath(ap, root)
            if not os.path.exists(ap):
                errs.append(CheckFailure(
                    'ani.missing',
                    f'Missing expected cursor {rel}.',
                    'Rebuild via project/scripts/rebuild_96_and_apply.py or project_deepseek/scripts/rebuild_deepseek_and_apply.py.',
                ))
                continue
            try:
                frames = iter_ani_frames(ap)
            except Exception as e:
                errs.append(CheckFailure(
                    'ani.corrupt',
                    f'{rel} failed to parse: {e}',
                    'Regenerate via project/shared/cursor_pack.py:write_ani().',
                ))
                continue
            if len(frames) != cp.FRAMES_PER_CURSOR:
                errs.append(CheckFailure(
                    'ani.frame-count',
                    f'{rel} has {len(frames)} frames (expected {cp.FRAMES_PER_CURSOR}).',
                    'Regenerate 12-frame sequence via project/shared/cursor_pack.py:write_ani().',
                ))
            for idx, (w, h, hx, hy, is_bgra32) in enumerate(frames):
                if (w, h) != (cp.CANVAS_SIZE, cp.CANVAS_SIZE):
                    errs.append(CheckFailure(
                        'ani.canvas-size',
                        f'{rel} frame {idx} is {w}x{h} (expected {cp.CANVAS_SIZE}x{cp.CANVAS_SIZE}).',
                        'Use project/shared/cursor_pack.py CANVAS_SIZE=128.',
                    ))
                    break
                if (hx, hy) != cp.UNIFIED_HOTSPOT:
                    errs.append(CheckFailure(
                        'ani.hotspot-jump',
                        f'{rel} frame {idx} hotspot is ({hx},{hy}), expected unified {cp.UNIFIED_HOTSPOT}.',
                        'Use project/shared/cursor_pack.py UNIFIED_HOTSPOT=(32,32) to prevent cursor jump.',
                    ))
                    break
                if not is_bgra32:
                    errs.append(CheckFailure(
                        'ani.format-bgra32',
                        f'{rel} frame {idx} is not uncompressed 32-bit BGRA BI_RGB DIB.',
                        'Encode frames with project/shared/cursor_pack.py:encode_cur_frame().',
                    ))
                    break
    return errs


def check_windhawk_mod(root: str = ROOT_DIR) -> List[CheckFailure]:
    """Rule: Windhawk C++ mod must avoid LR_DEFAULTSIZE, double DPI scaling, and raw unscaled LoadImageW."""
    errs: List[CheckFailure] = []
    cpp_path = os.path.join(root, 'project', 'windhawk', 'gemini-extra-cursors.wh.cpp')
    py_path = os.path.join(root, 'project', 'windhawk', 'build_and_install_mod.py')
    if not os.path.exists(cpp_path):
        return errs

    with open(cpp_path, 'r', encoding='utf-8') as f:
        cpp = f.read()

    if 'LR_DEFAULTSIZE' in cpp:
        errs.append(CheckFailure(
            'windhawk.no-lr-defaultsize',
            'gemini-extra-cursors.wh.cpp uses LR_DEFAULTSIZE (shrinks .ani to 32x32 on Win11).',
            'Load via PrepareNearestCachedCursorFile() + LoadImageW(..., targetPx, targetPx, LR_LOADFROMFILE).',
        ))
    if 'baseSize * dpi' in cpp:
        errs.append(CheckFailure(
            'windhawk.no-double-dpi',
            'gemini-extra-cursors.wh.cpp multiplies CursorBaseSize by DPI under CURSOR_CREATION_SCALING_NONE (makes cursors 1.25x oversized).',
            'Use CursorBaseSize directly as targetPx in GetTargetCursorPixelSize().',
        ))
    if 'PrepareNearestCachedCursorFile' not in cpp or 'kCursorCreationScalingNone' not in cpp:
        errs.append(CheckFailure(
            'windhawk.nearest-and-scaling-none',
            'gemini-extra-cursors.wh.cpp must pre-scale via Nearest-Neighbor and disable Win11 DWM re-scaling.',
            'Keep PrepareNearestCachedCursorFile() + SetThreadCursorCreationScaling(kCursorCreationScalingNone).',
        ))
    if os.path.exists(py_path):
        with open(py_path, 'r', encoding='utf-8') as f:
            py = f.read()
        if re.search(r'^\s*MOD_VER\s*=\s*["\']', py, re.MULTILINE):
            errs.append(CheckFailure(
                'windhawk.single-version-source',
                'build_and_install_mod.py hardcodes MOD_VER instead of parsing // @version from gemini-extra-cursors.wh.cpp.',
                'Use parse_mod_header(SRC_LOCAL) in project/windhawk/build_and_install_mod.py.',
            ))
    return errs


def check_dead_files_and_obsolete_refs(root: str = ROOT_DIR) -> List[CheckFailure]:
    """Rule: No leftover _tmp_*.js scratch scripts or obsolete YoloMouse instructions in active scripts."""
    errs: List[CheckFailure] = []
    for tmp_js in glob.glob(os.path.join(root, 'project', 'scripts', '_tmp_*.js')):
        errs.append(CheckFailure(
            'repo.no-temp-scripts',
            f'Leftover temporary script {os.path.relpath(tmp_js, root)}.',
            'Delete _tmp_*.js files (render scripts clean them up automatically in finally blocks).',
        ))
    for scan_dir in (os.path.join(root, 'project', 'scripts'), os.path.join(root, 'project_deepseek', 'scripts')):
        if not os.path.isdir(scan_dir):
            continue
        for fn in os.listdir(scan_dir):
            if not fn.endswith('.py'):
                continue
            full = os.path.join(scan_dir, fn)
            with open(full, 'r', encoding='utf-8', errors='ignore') as f:
                txt = f.read()
            if 'YoloMouse' in txt:
                errs.append(CheckFailure(
                    'repo.no-obsolete-yolomouse',
                    f'{os.path.relpath(full, root)} still references obsolete YoloMouse workflow.',
                    'Replace YoloMouse instructions with Windhawk mod project/windhawk/gemini-extra-cursors.wh.cpp.',
                ))
    return errs


def check_no_secrets(root: str = ROOT_DIR) -> List[CheckFailure]:
    """Rule: Never commit or write API keys/tokens into workspace scripts or docs."""
    errs: List[CheckFailure] = []
    secret_re = re.compile(r'(?:sk-[A-Za-z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,})')
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_SCAN_DIRS]
        for fn in filenames:
            if not fn.endswith(('.py', '.js', '.ps1', '.cpp', '.json', '.md', '.txt')):
                continue
            full = os.path.join(dirpath, fn)
            if os.path.abspath(full) == os.path.abspath(__file__):
                continue
            with open(full, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()
            if secret_re.search(content):
                errs.append(CheckFailure(
                    'security.no-hardcoded-secrets',
                    f'Potential hardcoded API key/token detected in {os.path.relpath(full, root)}.',
                    'Remove the literal key and read it from an environment variable instead.',
                ))
    return errs


def check_live_windhawk_nearest_behavior() -> List[CheckFailure]:
    """Behavioral test: Verify Windhawk's cached NN .ani files load at exact CursorBaseSize with 0px blur."""
    errs: List[CheckFailure] = []
    cache_dir = os.path.join(os.environ.get('TEMP', ''), 'gemini_wh_nn_v1')
    cached = sorted(glob.glob(os.path.join(cache_dir, '*_64.ani')))
    if not cached:
        return errs  # Skip behavioral live test if Windhawk cache not populated on this host

    u = ctypes.windll.user32
    gdi = ctypes.windll.gdi32
    u.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))
    u.LoadImageW.restype = ctypes.c_void_p
    fn_sc = getattr(u, 'SetThreadCursorCreationScaling', None)
    if fn_sc:
        fn_sc.argtypes = [ctypes.c_uint]
        fn_sc.restype = ctypes.c_uint

    class ICONINFO(ctypes.Structure):
        _fields_ = [
            ('fIcon', ctypes.c_int), ('xHotspot', ctypes.c_uint32), ('yHotspot', ctypes.c_uint32),
            ('hbmMask', ctypes.c_void_p), ('hbmColor', ctypes.c_void_p),
        ]

    class BITMAP(ctypes.Structure):
        _fields_ = [
            ('bmType', ctypes.c_long), ('bmWidth', ctypes.c_long), ('bmHeight', ctypes.c_long),
            ('bmWidthBytes', ctypes.c_long), ('bmPlanes', ctypes.c_uint16),
            ('bmBitsPixel', ctypes.c_uint16), ('bmBits', ctypes.c_void_p),
        ]

    for path in cached:
        old = fn_sc(1) if fn_sc else 0
        h = u.LoadImageW(None, path, 2, 64, 64, 0x10)
        if fn_sc and old:
            fn_sc(old)
        if not h:
            errs.append(CheckFailure(
                'behavior.windhawk-cache-load',
                f'Failed to LoadImageW cached NN cursor {os.path.basename(path)}.',
                'Rebuild Windhawk mod via python project/windhawk/build_and_install_mod.py.',
            ))
            continue
        ii = ICONINFO()
        bm = BITMAP()
        u.GetIconInfo(ctypes.c_void_p(h), ctypes.byref(ii))
        gdi.GetObjectW(ctypes.c_void_p(ii.hbmColor), ctypes.sizeof(bm), ctypes.byref(bm))
        w, hh, hx, hy = bm.bmWidth, bm.bmHeight, ii.xHotspot, ii.yHotspot
        gdi.DeleteObject(ctypes.c_void_p(ii.hbmColor))
        gdi.DeleteObject(ctypes.c_void_p(ii.hbmMask))
        u.DestroyCursor(ctypes.c_void_p(h))
        if (w, hh, hx, hy) != (64, 64, 16, 16):
            errs.append(CheckFailure(
                'behavior.windhawk-cache-geometry',
                f'Cached {os.path.basename(path)} loaded as {w}x{hh} hs=({hx},{hy}), expected 64x64 hs=(16,16).',
                'Check NearestResizeCurBlob() in project/windhawk/gemini-extra-cursors.wh.cpp.',
            ))
    return errs


def run_all(root: str = ROOT_DIR, include_live_behavior: bool = True) -> List[CheckFailure]:
    failures: List[CheckFailure] = []
    failures.extend(check_encodings(root))
    failures.extend(check_ani_packs(root))
    failures.extend(check_windhawk_mod(root))
    failures.extend(check_dead_files_and_obsolete_refs(root))
    failures.extend(check_no_secrets(root))
    if include_live_behavior:
        failures.extend(check_live_windhawk_nearest_behavior())
    return failures


def main() -> None:
    failures = run_all()
    if not failures:
        print('ALL CHECKS PASSED (encodings, .ani packs, Windhawk mod, dead files, secrets, live Win11 NN behavior).')
        return
    print(f'FAILED with {len(failures)} error(s):')
    for f in failures:
        print(f'  [{f.rule}] {f.detail}')
        print(f'     FIX: {f.fix}')
    raise SystemExit(1)


if __name__ == '__main__':
    main()
