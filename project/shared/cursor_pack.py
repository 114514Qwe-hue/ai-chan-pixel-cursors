"""
Single Source of Truth for AI-chan Animated Pixel Cursor Packs.

All cursor packs (Gemini-chan, DeepSeek-chan, future AI-chans) MUST import
constants, encoding writers, HDR grading, and .ani/.inf/.ps1 builders from here
instead of duplicating logic across per-character scripts.
"""
from __future__ import annotations

import colorsys
import os
import shutil
import struct
import zipfile
from typing import Dict, Iterable, List, Optional, Sequence, Tuple

from PIL import Image

# Canonical cursor geometry (Zero-Jump Unified Anchor Architecture)
CANVAS_SIZE: int = 128
UNIFIED_HOTSPOT: Tuple[int, int] = (32, 32)
DEFAULT_BASE_SIZE: int = 64
FRAMES_PER_CURSOR: int = 12

STANDARD_17: Tuple[str, ...] = (
    'Normal', 'Help', 'Working', 'Busy', 'Precision', 'Text', 'Handwriting',
    'Unavailable', 'Vertical', 'Horizontal', 'Diagonal1', 'Diagonal2',
    'Move', 'Alternate', 'Link', 'Person', 'Pin',
)

EXTRA_5: Tuple[str, ...] = (
    'PanCenter', 'PanUp', 'PanDown', 'Grab', 'Grabbing',
)

EXTRA_10: Tuple[str, ...] = (
    'ZoomIn', 'ZoomOut', 'PanLeft', 'PanRight', 'Copy',
    'Alias', 'ColResize', 'RowResize', 'Cell', 'VerticalText',
)

EXTRA_15: Tuple[str, ...] = EXTRA_5 + EXTRA_10

ALL_22: Tuple[str, ...] = STANDARD_17 + EXTRA_5
ALL_32: Tuple[str, ...] = STANDARD_17 + EXTRA_15

# Windows Registry value name -> cursor stem
WIN_REG_CURSOR_MAP: Tuple[Tuple[str, str], ...] = (
    ('Arrow', 'Normal'),
    ('Help', 'Help'),
    ('AppStarting', 'Working'),
    ('Wait', 'Busy'),
    ('Crosshair', 'Precision'),
    ('IBeam', 'Text'),
    ('NWPen', 'Handwriting'),
    ('No', 'Unavailable'),
    ('SizeNS', 'Vertical'),
    ('SizeWE', 'Horizontal'),
    ('SizeNWSE', 'Diagonal1'),
    ('SizeNESW', 'Diagonal2'),
    ('SizeAll', 'Move'),
    ('UpArrow', 'Alternate'),
    ('Hand', 'Link'),
    ('Person', 'Person'),
    ('Pin', 'Pin'),
)


def hdr_grade(
    im: Image.Image,
    gamma: float = 1.35,
    sat_boost: float = 1.28,
    white_cap: float = 0.92,
) -> Image.Image:
    """Apply HDR anti-washout color grading while preserving crisp dark outlines."""
    im = im.convert('RGBA')
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    px_in = im.load()
    px_out = out.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px_in[x, y]
            if a == 0:
                continue
            if r < 30 and g < 30 and b < 42:
                px_out[x, y] = (r, g, b, a)
                continue
            rf = (r / 255.0) ** gamma
            gf = (g / 255.0) ** gamma
            bf = (b / 255.0) ** gamma
            hh, ss, vv = colorsys.rgb_to_hsv(rf, gf, bf)
            rr, gg, bb = colorsys.hsv_to_rgb(hh, min(1.0, ss * sat_boost), min(white_cap, vv))
            px_out[x, y] = (
                int(round(rr * 255)),
                int(round(gg * 255)),
                int(round(bb * 255)),
                a,
            )
    return out


def encode_cur_frame(
    img: Image.Image,
    hotspot: Tuple[int, int] = UNIFIED_HOTSPOT,
) -> bytes:
    """
    Encode a single RGBA image as an uncompressed 32-bit BGRA BI_RGB .CUR blob.
    Uncompressed BI_RGB DIB is required so both Windows 10/11 and the Windhawk
    Nearest-Neighbor cursor resampler can load/scale frames with zero blur.
    """
    img = img.convert('RGBA')
    w, h = img.size
    if w != CANVAS_SIZE or h != CANVAS_SIZE:
        raise ValueError(
            f'Cursor frame must be {CANVAS_SIZE}x{CANVAS_SIZE}, got {w}x{h}. '
            'Use project/shared/cursor_pack.py CANVAS_SIZE.'
        )
    hx, hy = hotspot
    if not (0 <= hx < w and 0 <= hy < h):
        raise ValueError(f'Hotspot ({hx}, {hy}) out of bounds for {w}x{h}')

    px = img.load()
    bih = struct.pack(
        '<IiiHHIIiiII',
        40, w, h * 2, 1, 32, 0, w * h * 4, 0, 0, 0, 0,
    )

    xor_bytes = bytearray()
    for y in range(h - 1, -1, -1):
        for x in range(w):
            r, g, b, a = px[x, y]
            xor_bytes.extend((b, g, r, a))

    row_stride = ((w + 31) // 32) * 4
    and_bytes = bytearray()
    for y in range(h - 1, -1, -1):
        row = bytearray(row_stride)
        for x in range(w):
            if px[x, y][3] == 0:
                row[x // 8] |= (1 << (7 - (x % 8)))
        and_bytes.extend(row)

    dib_data = bih + bytes(xor_bytes) + bytes(and_bytes)
    icondir = struct.pack('<HHH', 0, 2, 1)
    bw = 0 if w >= 256 else w
    bh = 0 if h >= 256 else h
    entry = struct.pack('<BBBBHHII', bw, bh, 0, 0, hx, hy, len(dib_data), 22)
    return icondir + entry + dib_data


def write_ani(
    path: str,
    frames: Sequence[Image.Image],
    hotspot: Tuple[int, int] = UNIFIED_HOTSPOT,
    jiffies: int = 5,
) -> None:
    """Write a standard RIFF ACON (.ani) cursor file with unified anchor validation."""
    if len(frames) != FRAMES_PER_CURSOR:
        raise ValueError(
            f'Expected {FRAMES_PER_CURSOR} frames for {path}, got {len(frames)}'
        )
    cur_blobs = [encode_cur_frame(fr, hotspot=hotspot) for fr in frames]
    n = len(cur_blobs)
    anih_payload = struct.pack('<9I', 36, n, n, 0, 0, 0, 1, jiffies, 1)
    anih_chunk = b'anih' + struct.pack('<I', len(anih_payload)) + anih_payload

    fram_body = bytearray(b'fram')
    for blob in cur_blobs:
        fram_body.extend(b'icon')
        fram_body.extend(struct.pack('<I', len(blob)))
        fram_body.extend(blob)
        if len(blob) & 1:
            fram_body.append(0)
    list_chunk = b'LIST' + struct.pack('<I', len(fram_body)) + bytes(fram_body)
    acon_body = b'ACON' + anih_chunk + list_chunk
    riff = b'RIFF' + struct.pack('<I', len(acon_body)) + acon_body
    with open(path, 'wb') as f:
        f.write(riff)


def write_install_inf_utf16le(path: str, scheme_name: str, cur_dir: str, base_size: int = DEFAULT_BASE_SIZE) -> None:
    """Write Windows install.inf strictly as UTF-16 LE with BOM and CRLF (prevents garbled Chinese scheme names)."""
    inf_text = f'''[Version]
signature="$CHICAGO$"

[DefaultInstall]
CopyFiles = Scheme.Cur
AddReg    = Scheme.Reg,Wreg

[DestinationDirs]
Scheme.Cur = 10,"%CUR_DIR%"

[Scheme.Reg]
HKCU,"Control Panel\\Cursors\\Schemes","%SCHEME_NAME%",,"%10%\\%CUR_DIR%\\%pointer%,%10%\\%CUR_DIR%\\%help%,%10%\\%CUR_DIR%\\%working%,%10%\\%CUR_DIR%\\%busy%,%10%\\%CUR_DIR%\\%precision%,%10%\\%CUR_DIR%\\%text%,%10%\\%CUR_DIR%\\%hand%,%10%\\%CUR_DIR%\\%unavailable%,%10%\\%CUR_DIR%\\%vert%,%10%\\%CUR_DIR%\\%horz%,%10%\\%CUR_DIR%\\%dgn1%,%10%\\%CUR_DIR%\\%dgn2%,%10%\\%CUR_DIR%\\%move%,%10%\\%CUR_DIR%\\%alternate%,%10%\\%CUR_DIR%\\%link%,%10%\\%CUR_DIR%\\%pin%,%10%\\%CUR_DIR%\\%person%"

[Wreg]
HKCU,"Control Panel\\Cursors",,0x00020000,"%SCHEME_NAME%"
HKCU,"Control Panel\\Cursors",CursorBaseSize,0x00010001,{base_size}
HKCU,"Control Panel\\Cursors",AppStarting,0x00020000,"%10%\\%CUR_DIR%\\%working%"
HKCU,"Control Panel\\Cursors",Arrow,0x00020000,"%10%\\%CUR_DIR%\\%pointer%"
HKCU,"Control Panel\\Cursors",Crosshair,0x00020000,"%10%\\%CUR_DIR%\\%precision%"
HKCU,"Control Panel\\Cursors",Hand,0x00020000,"%10%\\%CUR_DIR%\\%link%"
HKCU,"Control Panel\\Cursors",Help,0x00020000,"%10%\\%CUR_DIR%\\%help%"
HKCU,"Control Panel\\Cursors",IBeam,0x00020000,"%10%\\%CUR_DIR%\\%text%"
HKCU,"Control Panel\\Cursors",No,0x00020000,"%10%\\%CUR_DIR%\\%unavailable%"
HKCU,"Control Panel\\Cursors",NWPen,0x00020000,"%10%\\%CUR_DIR%\\%hand%"
HKCU,"Control Panel\\Cursors",SizeAll,0x00020000,"%10%\\%CUR_DIR%\\%move%"
HKCU,"Control Panel\\Cursors",SizeNESW,0x00020000,"%10%\\%CUR_DIR%\\%dgn2%"
HKCU,"Control Panel\\Cursors",SizeNS,0x00020000,"%10%\\%CUR_DIR%\\%vert%"
HKCU,"Control Panel\\Cursors",SizeNWSE,0x00020000,"%10%\\%CUR_DIR%\\%dgn1%"
HKCU,"Control Panel\\Cursors",SizeWE,0x00020000,"%10%\\%CUR_DIR%\\%horz%"
HKCU,"Control Panel\\Cursors",UpArrow,0x00020000,"%10%\\%CUR_DIR%\\%alternate%"
HKCU,"Control Panel\\Cursors",Wait,0x00020000,"%10%\\%CUR_DIR%\\%busy%"
HKCU,"Control Panel\\Cursors",Person,0x00020000,"%10%\\%CUR_DIR%\\%person%"
HKCU,"Control Panel\\Cursors",Pin,0x00020000,"%10%\\%CUR_DIR%\\%pin%"

[Scheme.Cur]
"Normal.ani"
"Help.ani"
"Working.ani"
"Busy.ani"
"Precision.ani"
"Text.ani"
"Handwriting.ani"
"Unavailable.ani"
"Vertical.ani"
"Horizontal.ani"
"Diagonal1.ani"
"Diagonal2.ani"
"Move.ani"
"Alternate.ani"
"Link.ani"
"Person.ani"
"Pin.ani"

[Strings]
CUR_DIR     = "{cur_dir}"
SCHEME_NAME = "{scheme_name}"
pointer     = "Normal.ani"
help        = "Help.ani"
working     = "Working.ani"
busy        = "Busy.ani"
precision   = "Precision.ani"
text        = "Text.ani"
hand        = "Handwriting.ani"
unavailable = "Unavailable.ani"
vert        = "Vertical.ani"
horz        = "Horizontal.ani"
dgn1        = "Diagonal1.ani"
dgn2        = "Diagonal2.ani"
move        = "Move.ani"
alternate   = "Alternate.ani"
link        = "Link.ani"
person      = "Person.ani"
pin         = "Pin.ani"
'''.replace('\r\n', '\n').replace('\n', '\r\n')
    with open(path, 'wb') as f:
        f.write(b'\xff\xfe' + inf_text.encode('utf-16-le'))


def write_ps1_utf8_bom(path: str, content: str) -> None:
    """Write PowerShell 5.1 script strictly as UTF-8 with BOM (prevents GBK mojibake on Chinese text/paths)."""
    normalized = content.replace('\r\n', '\n').replace('\n', '\r\n')
    with open(path, 'w', encoding='utf-8-sig', newline='') as f:
        f.write(normalized)


def make_apply_ps1(
    folder_prefix: str,
    local_dest_prefix: str,
    display_name: str,
    class_name: str,
    base_size: int = DEFAULT_BASE_SIZE,
) -> str:
    map_lines = '\n'.join(f"    {reg_k:<11} = '{stem}.ani'" for reg_k, stem in WIN_REG_CURSOR_MAP)
    return f'''param(
    [ValidateSet("SDR", "HDR")]
    [string]$Mode = "SDR",
    [ValidateRange(32, 128)]
    [int]$BaseSize = {base_size}
)
$srcDir = Join-Path $PSScriptRoot ("{folder_prefix}_" + $Mode)
$destDir = Join-Path $env:LOCALAPPDATA ("{local_dest_prefix}_" + $Mode)
New-Item -ItemType Directory -Force -Path $destDir | Out-Null
Copy-Item -Path (Join-Path $srcDir "*.ani") -Destination $destDir -Force

$reg = 'HKCU:\\Control Panel\\Cursors'
Set-ItemProperty -Path $reg -Name 'CursorBaseSize' -Type DWord -Value $BaseSize
$map = @{{
{map_lines}
}}
foreach ($k in $map.Keys) {{
    Set-ItemProperty -Path $reg -Name $k -Value (Join-Path $destDir $map[$k])
}}
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class {class_name} {{
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}}
"@
[{class_name}]::SystemParametersInfo(0x2029, 0, [IntPtr]$BaseSize, 3) | Out-Null
[{class_name}]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 2) | Out-Null
Write-Host ("已应用 {display_name} 全套 17 件 Q 版动态表情指针 (" + $Mode + " 版, BaseSize=" + $BaseSize + ")！")
'''


def make_restore_ps1(class_name: str = 'CursorRestoreHelper') -> str:
    return f'''$reg = 'HKCU:\\Control Panel\\Cursors'
Set-ItemProperty -Path $reg -Name 'CursorBaseSize' -Type DWord -Value 32
$sys = "$env:SystemRoot\\Cursors"
$defaults = @{{
    Arrow       = "$sys\\aero_arrow.cur"
    Help        = "$sys\\aero_helpsel.cur"
    AppStarting = "$sys\\aero_working.ani"
    Wait        = "$sys\\aero_busy.ani"
    Crosshair   = ""
    IBeam       = ""
    NWPen       = "$sys\\aero_pen.cur"
    No          = "$sys\\aero_unavail.cur"
    SizeNS      = "$sys\\aero_ns.cur"
    SizeWE      = "$sys\\aero_ew.cur"
    SizeNWSE    = "$sys\\aero_nwse.cur"
    SizeNESW    = "$sys\\aero_nesw.cur"
    SizeAll     = "$sys\\aero_move.cur"
    UpArrow     = "$sys\\aero_up.cur"
    Hand        = "$sys\\aero_link.cur"
    Person      = "$sys\\aero_person.cur"
    Pin         = "$sys\\aero_pin.cur"
}}
foreach ($k in $defaults.Keys) {{
    Set-ItemProperty -Path $reg -Name $k -Value $defaults[$k]
}}
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class {class_name} {{
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}}
"@
[{class_name}]::SystemParametersInfo(0x2029, 0, [IntPtr]32, 3) | Out-Null
[{class_name}]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 2) | Out-Null
Write-Host "已恢复 Windows 默认鼠标指针！"
'''


def build_cursor_pack(
    *,
    final_frames_dir: str,
    dist_dir: str,
    zip_path: str,
    cursor_names: Sequence[str],
    folder_prefix: str,
    local_dest_prefix: str,
    scheme_name: str,
    cur_dir_base: str,
    apply_ps1_name: str,
    apply_class_name: str,
    readme_text: str,
    jiffies_map: Optional[Dict[str, int]] = None,
    extra_files: Optional[Sequence[Tuple[str, str]]] = None,
    base_size: int = DEFAULT_BASE_SIZE,
) -> None:
    """Build complete SDR + HDR cursor pack, INF files, PowerShell scripts, and ZIP archive."""
    if os.path.exists(dist_dir):
        shutil.rmtree(dist_dir)

    sdr_dir = os.path.join(dist_dir, f'{folder_prefix}_SDR')
    hdr_dir = os.path.join(dist_dir, f'{folder_prefix}_HDR')
    os.makedirs(sdr_dir, exist_ok=True)
    os.makedirs(hdr_dir, exist_ok=True)

    jmap = jiffies_map or {}
    for name in cursor_names:
        frs_sdr = [
            Image.open(os.path.join(final_frames_dir, name, f'{name}_{i:02d}.png')).convert('RGBA')
            for i in range(FRAMES_PER_CURSOR)
        ]
        frs_hdr = [hdr_grade(fr) for fr in frs_sdr]
        jif = jmap.get(name, 5)
        write_ani(os.path.join(sdr_dir, f'{name}.ani'), frs_sdr, hotspot=UNIFIED_HOTSPOT, jiffies=jif)
        write_ani(os.path.join(hdr_dir, f'{name}.ani'), frs_hdr, hotspot=UNIFIED_HOTSPOT, jiffies=jif)

    write_install_inf_utf16le(os.path.join(sdr_dir, 'install.inf'), scheme_name, cur_dir_base, base_size=base_size)
    write_install_inf_utf16le(os.path.join(hdr_dir, 'install.inf'), f'{scheme_name} (HDR)', f'{cur_dir_base}HDR', base_size=base_size)

    write_ps1_utf8_bom(
        os.path.join(dist_dir, apply_ps1_name),
        make_apply_ps1(folder_prefix, local_dest_prefix, scheme_name, apply_class_name, base_size=base_size),
    )
    write_ps1_utf8_bom(
        os.path.join(dist_dir, 'Restore_DefaultCursors.ps1'),
        make_restore_ps1(),
    )

    with open(os.path.join(dist_dir, 'README.txt'), 'w', encoding='utf-8-sig', newline='\r\n') as f:
        f.write(readme_text.replace('\r\n', '\n'))

    for src, dst_rel in (extra_files or ()):
        if os.path.exists(src):
            shutil.copy2(src, os.path.join(dist_dir, dst_rel))

    zip_dir = os.path.dirname(zip_path)
    if zip_dir:
        os.makedirs(zip_dir, exist_ok=True)
    with zipfile.ZipFile(zip_path, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
        for root, _, files in os.walk(dist_dir):
            for fn in sorted(files):
                full = os.path.join(root, fn)
                rel = os.path.relpath(full, dist_dir)
                zf.write(full, rel)
