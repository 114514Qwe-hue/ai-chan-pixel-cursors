"""
Shared Gemini-chan pixel-art palette, chunky pixel helpers, and Windows .cur / .ani binary encoder.
"""
import io
import struct
from PIL import Image

# Curated high-contrast retro pixel-art palette for Gemini-chan (48x48 chunky style)
PALETTE = {
    '.': (0, 0, 0, 0),          # Transparent
    'K': (18, 14, 26, 255),     # Pure/deep black outline (crisp on light & dark)
    'W': (255, 255, 255, 255),  # Pure white highlight / sclera / outfit white
    'w': (225, 224, 242, 255),  # Shaded white (outfit / fur shadow)

    # Hair: periwinkle-blue to lavender-purple gradient
    'H': (158, 174, 255, 255),  # Hair highlight (bright periwinkle)
    'h': (124, 132, 240, 255),  # Hair mid (signature blue-purple)
    'b': (92, 92, 198, 255),    # Hair shadow (deep indigo-violet)
    'p': (176, 128, 248, 255),  # Hair lavender-pink lower/curl accent
    'P': (208, 160, 255, 255),  # Hair bright lavender highlight

    # Cat ear inner pink & blush
    'E': (255, 192, 214, 255),  # Inner ear light pink
    'e': (236, 148, 182, 255),  # Inner ear shadow pink

    # Skin
    'S': (255, 236, 224, 255),  # Skin base
    's': (242, 206, 192, 255),  # Skin shadow
    'B': (255, 184, 194, 255),  # Cheek blush

    # Heterochromia eyes: viewer's LEFT = magenta, viewer's RIGHT = gold
    'M': (255, 92, 168, 255),   # Left eye bright magenta
    'm': (186, 36, 114, 255),   # Left eye deep magenta
    'Y': (255, 214, 72, 255),   # Right eye bright gold-yellow
    'y': (212, 134, 24, 255),   # Right eye deep amber

    # Outfit: deep navy + gold trim
    'N': (44, 42, 92, 255),     # Navy mid
    'n': (28, 26, 62, 255),     # Navy dark
    'G': (252, 218, 120, 255),  # Gold highlight
    'g': (204, 152, 56, 255),   # Gold shadow

    # Gemini Crystal Star (cyan-blue to pink-purple facets)
    'C': (128, 224, 255, 255),  # Crystal bright cyan
    'c': (86, 152, 255, 255),   # Crystal sky blue
    'V': (226, 126, 255, 255),  # Crystal bright orchid/pink-purple
    'v': (158, 86, 238, 255),   # Crystal deep violet
}


def new_canvas(size=48):
    return Image.new('RGBA', (size, size), (0, 0, 0, 0))


def put_px(img, x, y, color):
    if isinstance(color, str):
        color = PALETTE[color]
    w, h = img.size
    if 0 <= x < w and 0 <= y < h and color[3] > 0:
        img.putpixel((x, y), color)


def fill_rect(img, x0, y0, x1, y1, color):
    if isinstance(color, str):
        color = PALETTE[color]
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            put_px(img, x, y, color)


def draw_grid(img, grid, ox=0, oy=0, scale=1, palette=None):
    """Draw an ASCII pixel grid onto img at offset (ox, oy) with optional integer pixel scale."""
    pal = palette or PALETTE
    for ry, row in enumerate(grid):
        for rx, ch in enumerate(row):
            if ch in (' ', '.'):
                continue
            c = pal[ch]
            for dy in range(scale):
                for dx in range(scale):
                    put_px(img, ox + rx * scale + dx, oy + ry * scale + dy, c)


def add_outline(img, outline_color=None, thickness=1, diagonal=False):
    """Add a crisp 1px (or thicker) solid outline around non-transparent pixels."""
    if outline_color is None:
        outline_color = PALETTE['K']
    w, h = img.size
    src = img.copy()
    out = img.copy()
    neighbors = [(-1, 0), (1, 0), (0, -1), (0, 1)]
    if diagonal:
        neighbors += [(-1, -1), (1, -1), (-1, 1), (1, 1)]

    for _ in range(thickness):
        cur = out.copy()
        px_cur = cur.load()
        px_out = out.load()
        for y in range(h):
            for x in range(w):
                if px_cur[x, y][3] == 0:
                    for dx, dy in neighbors:
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h and px_cur[nx, ny][3] > 0:
                            px_out[x, y] = outline_color
                            break
    return out


def encode_cur_frame(img, hotspot_x=0, hotspot_y=0):
    """
    Encode a single 48x48 (or 32x32) RGBA Pillow Image as a standard Windows .CUR binary blob
    using 32-bit BGRA DIB + 1-bit AND mask (universally compatible with Windows 10/11).
    """
    img = img.convert('RGBA')
    w, h = img.size
    px = img.load()

    # BITMAPINFOHEADER (40 bytes), height is 2*h (XOR + AND)
    bih = struct.pack(
        '<IiiHHIIiiII',
        40,      # biSize
        w,       # biWidth
        h * 2,   # biHeight
        1,       # biPlanes
        32,      # biBitCount
        0,       # biCompression (BI_RGB)
        w * h * 4,
        0, 0, 0, 0
    )

    # XOR bitmap: bottom-up BGRA
    xor_bytes = bytearray()
    for y in range(h - 1, -1, -1):
        for x in range(w):
            r, g, b, a = px[x, y]
            xor_bytes.extend((b, g, r, a))

    # AND mask: bottom-up 1-bit per pixel, rows padded to 32-bit (4-byte) boundary
    row_stride = ((w + 31) // 32) * 4
    and_bytes = bytearray()
    for y in range(h - 1, -1, -1):
        row = bytearray(row_stride)
        for x in range(w):
            a = px[x, y][3]
            if a == 0:
                row[x // 8] |= (1 << (7 - (x % 8)))
        and_bytes.extend(row)

    dib_data = bih + bytes(xor_bytes) + bytes(and_bytes)

    # ICONDIR (6 bytes) + ICONDIRENTRY (16 bytes)
    icondir = struct.pack('<HHH', 0, 2, 1)  # reserved=0, type=2 (CUR), count=1
    bw = 0 if w >= 256 else w
    bh = 0 if h >= 256 else h
    entry = struct.pack(
        '<BBBBHHII',
        bw, bh, 0, 0,
        hotspot_x, hotspot_y,
        len(dib_data),
        6 + 16
    )
    return icondir + entry + dib_data


def write_ani(path, frames, hotspot=(0, 0), jiffies=5):
    """
    Write a standard Windows RIFF ACON (.ani) file.
    jiffies: 1/60s per frame (5 jiffies = 12 fps, matching the Miku reference pack).
    """
    hx, hy = hotspot
    cur_blobs = [encode_cur_frame(f, hx, hy) for f in frames]
    n = len(cur_blobs)

    # anih chunk (36 bytes)
    anih_payload = struct.pack(
        '<9I',
        36,        # cbSize
        n,         # nFrames
        n,         # nSteps
        0,         # iWidth (0 = from icon)
        0,         # iHeight
        0,         # iBitCount
        1,         # nPlanes
        jiffies,   # iDispRate
        1          # fl (AF_ICON = 1)
    )
    anih_chunk = b'anih' + struct.pack('<I', len(anih_payload)) + anih_payload

    # LIST fram chunk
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
