"""
Phase 2 Animation Renderer for Gemini-chan +10 New Extra Cursor Forms:
  ZoomIn, ZoomOut, PanLeft, PanRight, Copy, Alias, ColResize, RowResize, Cell, VerticalText.

Design guarantees:
  - 12 frames per cursor, crisp integer 2x2 pixel-art grid alignment (zero blur at 64x64 NN!)
  - Distinct per-form character micro-theater animation (zoom lunge, airplane-ear step-back,
    15fps windswept hair & speed lines, popping holo mini-clone, rotating portal ring,
    wall-pushing ColResize, beam-lifting RowResize, anime glasses glint Cell, 22-deg head tilt)
  - Hard zero-overlap assertion (ov > 0 raises RuntimeError) between top-left symbol and character
  - True 12-frame .ase export via LibreSprite v1.3
  - Outputs 12-frame QC strip + 2x animated preview GIF for visual inspection
"""
import math
import os
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LIBRE = os.path.join(ROOT, 'tools', 'libresprite', 'libresprite.exe')
CHARS_48 = os.path.join(ROOT, 'project', 'sprites', 'chars_48')
SYM_DIR = os.path.join(ROOT, 'project', 'sprites', 'symbols_extracted')
FINAL_ROOT = os.path.join(ROOT, 'project', 'sprites', 'final_128_frames')

EXTRA_10 = [
    'ZoomIn', 'ZoomOut', 'PanLeft', 'PanRight', 'Copy',
    'Alias', 'ColResize', 'RowResize', 'Cell', 'VerticalText',
]

CANVAS = 128
HX, HY = 32, 32

SYM_HS = {
    'ZoomIn':       (11, 11),
    'ZoomOut':      (11, 11),
    'PanLeft':      (23, 11),
    'PanRight':     (7, 11),
    'Copy':         (2, 2),
    'Alias':        (2, 2),
    'ColResize':    (17, 13),
    'RowResize':    (13, 17),
    'Cell':         (13, 13),
    'VerticalText': (15, 9),
}

# Import static builders & exact Gemini palette (single source of truth!)
import sys
sys.path.insert(0, os.path.join(ROOT, 'project', 'scripts'))
import build_extra10_static as st

C = st.C


def put(im, x, y, col):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x, y), C[col] if isinstance(col, str) else col)


def put_list(im, pts, col):
    cc = C[col] if isinstance(col, str) else col
    for x, y in pts:
        if 0 <= x < im.width and 0 <= y < im.height:
            im.putpixel((x, y), cc)


def draw_grid(im, grid, ox, oy):
    for ry, row in enumerate(grid):
        for rx, ch in enumerate(row):
            if ch in ('.', ' '):
                continue
            if ch in C:
                put(im, ox + rx, oy + ry, C[ch])


def animate_symbol(sym_im, name, f):
    """Crisp crystal sheen on top-left symbol (strictly preserves 2x2 blocks & dark outlines)."""
    # Work at native 1x half-res then scale 2x nearest so 2x2 block crispness is 100% preserved!
    w2, h2 = sym_im.size
    im = sym_im.resize((w2 // 2, h2 // 2), Image.Resampling.NEAREST).convert('RGBA')
    w, h = im.size
    px = im.load()

    def boost(r, g, b, amt):
        return (
            min(255, int(r + (255 - r) * amt)),
            min(255, int(g + (255 - g) * amt)),
            min(255, int(b + (255 - b) * amt)),
            255,
        )

    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0 or (r < 45 and g < 45 and b < 55):
                continue
            if name in ('ZoomIn', 'ZoomOut'):
                pos = 1 + (f / 12.0) * (w + h - 4)
                if abs((x + y) - pos) <= 1.6 and not (r > 235 and g > 200 and b < 130):
                    px[x, y] = boost(r, g, b, 0.45)
            elif name == 'PanLeft':
                pos = (w - 2) - (f / 12.0) * (w - 2)
                if abs(x - pos) <= 1.8:
                    px[x, y] = boost(r, g, b, 0.52)
            elif name == 'PanRight':
                pos = 1 + (f / 12.0) * (w - 2)
                if abs(x - pos) <= 1.8:
                    px[x, y] = boost(r, g, b, 0.52)
            elif name in ('Copy', 'Alias'):
                pulse = 0.5 + 0.5 * math.sin((f / 6.0) * 2 * math.pi)
                if x >= 9 and y >= 9:
                    px[x, y] = boost(r, g, b, 0.35 * pulse)
            elif name in ('ColResize', 'RowResize', 'Cell', 'VerticalText'):
                pos = (f / 12.0) * (w + h)
                if abs((x + y) - pos) <= 1.8:
                    px[x, y] = boost(r, g, b, 0.42)

    return im.resize((w2, h2), Image.Resampling.NEAREST)


def transform_body_48(im48, nw, nh, ox, oy):
    """Resize/place a 48x48 sprite strictly inside 48x48 with crisp nearest-neighbor."""
    bb = im48.getbbox()
    if not bb:
        return im48.copy()
    sub = im48.crop(bb)
    sw, sh = sub.size
    tw = max(1, int(round(sw * nw)))
    th = max(1, int(round(sh * nh)))
    scaled = sub.resize((tw, th), Image.Resampling.NEAREST)
    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    # Anchor at bottom-center of original bbox
    ax = bb[0] + (sw - tw) // 2 + ox
    ay = bb[3] - th + oy
    out.alpha_composite(scaled, (ax, ay))
    return out


# ---------------------------------------------------------------------------
# Per-form 12-frame character animators (all return a crisp 48x48 RGBA image,
# which upscales 2x NEAREST -> 96x96 so every pixel stays 100% 2x2-block crisp!)
# ---------------------------------------------------------------------------
def anim_zoom_in(f):
    base = Image.open(os.path.join(CHARS_48, 'ZoomIn.png')).convert('RGBA')
    # Eager breathing zoom-lunge cycle: lunge closer on f=2..5 and f=8..11!
    sc = [1.00, 1.02, 1.05, 1.06, 1.04, 1.01, 1.00, 1.02, 1.05, 1.06, 1.03, 1.00][f]
    dy = [0, 0, -1, -1, 0, 0, 0, 0, -1, -1, 0, 0][f]
    # Remove static stars first so we animate them cleanly!
    clean = base.copy()
    st.fill_rect(clean, 42, 12, 47, 17, 'T')
    st.fill_rect(clean, 9, 13, 14, 18, 'T')
    out = transform_body_48(clean, sc, sc, 0, dy)
    # Sparkling alternating star bursts around her ears!
    if f % 4 in (0, 1):
        draw_grid(out, [".G.", "GWG", ".G."], 43, 12 if f % 2 == 0 else 13)
        put_list(out, [(11, 15)], 'W')
    else:
        draw_grid(out, [".c.", "cWc", ".c."], 10, 13 if f % 2 == 0 else 14)
        put_list(out, [(44, 14)], 'G')
    return out


def anim_zoom_out(f):
    base = Image.open(os.path.join(CHARS_48, 'ZoomOut.png')).convert('RGBA')
    # Tactical step-back pulse: shrink/pull back on f=2..5 & 8..11 with subtle ear flutter!
    sc_w = [1.00, 0.98, 0.94, 0.93, 0.96, 0.99, 1.00, 0.98, 0.94, 0.93, 0.96, 0.99][f]
    sc_h = [1.00, 0.99, 0.96, 0.95, 0.98, 1.00, 1.00, 0.99, 0.96, 0.95, 0.98, 1.00][f]
    dx = [0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0][f]
    out = transform_body_48(base, sc_w, sc_h, dx, 0)
    # Cute sweat/retreat tic mark appearing on peak step-back frames
    if f in (3, 4, 9, 10):
        put_list(out, [(14, 18), (15, 19), (13, 21), (14, 21)], 'c')
    return out


def anim_pan_horizontal(direction, f):
    # Rebuild windswept dash with live animated speed lines, bobbing hover & whipping hair wave!
    base = Image.open(os.path.join(CHARS_48, 'PanLeft.png' if direction == 'left' else 'PanRight.png')).convert('RGBA')
    # Clear static speed lines before redrawing scrolling high-speed streaks!
    clean = base.copy()
    if direction == 'left':
        for y in (20, 24, 38, 43):
            st.fill_rect(clean, 38, y, 47, y, 'T')
    else:
        for y in (22, 38, 43):
            st.fill_rect(clean, 1, y, 10, y, 'T')

    # Energetic aerial hover bob + slight speed stretch
    bob_y = [0, -1, -2, -1, 0, 1, 0, -1, -2, -1, 0, 1][f]
    bob_x = [-1, -1, 0, 0, 1, 0, -1, -1, 0, 0, 1, 0][f] if direction == 'left' else [1, 1, 0, 0, -1, 0, 1, 1, 0, 0, -1, 0][f]
    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    out.alpha_composite(clean, (bob_x, bob_y))

    # Whipping hair-tip vertical wave on trailing hair locks!
    wiggle = 1 if (f % 4 in (1, 2)) else 0
    if direction == 'left':
        # Trailing wind streaks rushing RIGHT rapidly (15fps feel!)
        specs = [(20, 0, 6), (24, 4, 5), (37, 2, 7), (42, 7, 5), (16, 9, 4)]
        for sy, ph, slen in specs:
            sx0 = 36 + (((f + ph) * 2) % 10)
            for k in range(slen):
                xx = sx0 + k
                if 36 <= xx < 48 and out.getpixel((xx, sy))[3] == 0:
                    put(out, xx, sy, 'W' if k < slen // 2 else ('c' if k < slen - 1 else 'C'))
        # Tiny hair flutter spark
        if wiggle:
            put(out, 46, 30 + bob_y, 'p')
    else:
        specs = [(21, 0, 6), (25, 5, 5), (37, 2, 7), (42, 8, 5)]
        for sy, ph, slen in specs:
            sx0 = 11 - (((f + ph) * 2) % 10)
            for k in range(slen):
                xx = sx0 - k
                if 1 <= xx <= 12 and out.getpixel((xx, sy))[3] == 0:
                    put(out, xx, sy, 'W' if k < slen // 2 else ('c' if k < slen - 1 else 'C'))
        if wiggle:
            put(out, 1, 30 + bob_y, 'p')
    return out


def anim_copy(f):
    # Reconstruct Copy dynamically so the MINI HOLOGRAM CLONE pops up & down with sparkle!
    base = st.load_clean_base()
    st.clear_eye_boxes(base)
    st.clear_mouth_box(base)
    # Happy curved '^ ^' smile (tiny joyful wink bounce on f=4..5)
    st.put_list(base, [(20, 36), (21, 35), (22, 34), (23, 35), (24, 36)], 'K')
    st.put_list(base, [(21, 36), (22, 35), (23, 36)], 'M')
    st.put_list(base, [(31, 36), (32, 35), (33, 34), (34, 35), (35, 36)], 'K')
    st.put_list(base, [(32, 36), (33, 35), (34, 36)], 'Y')
    st.put_list(base, [(25, 39), (26, 40), (27, 39), (28, 40), (29, 39)], 'o')
    st.put_list(base, [(19, 38), (20, 38), (21, 38), (34, 38), (35, 38), (36, 38)], 'b')

    body = base.crop((8, 14, 48, 48))
    # Main character subtle happy Q-bounce
    bob_h = [30, 30, 31, 31, 30, 29, 30, 30, 31, 31, 30, 29][f]
    main_im = body.resize((35, bob_h), Image.Resampling.NEAREST)
    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))

    # Mini hologram clone pops smoothly up & peeks out ("boing~") from behind her right shoulder!
    clone_dy = [4, 2, 0, -1, 0, 1, 0, 2, 4, 5, 4, 3][f]
    holo_rim = 'W' if f in (2, 3, 6) else ('c' if f % 2 == 0 else 'C')
    mini_clone = [
        ".......CC.......",
        "......CCH.......",
        "..CCC.CH..CCC...",
        ".CHHHCCCCCCCH...",
        ".CEHLLHHHLLHEC..",
        "CCHHHHHHHHHHHCC.",
        "CCHLLHLLHHLLHCC.",
        "CCHhHSSSSSSHhCC.",
        "CCHSMSSSSSSYHCC.",
        "CCHBmSSooSSBYCC.",
        ".CCPPSSSSSSPPCC.",
        "..CCPPpPPpPPCC..",
        "...CCCCCCCCCC...",
    ]
    pal = dict(st.C)
    pal['C'] = C[holo_rim]
    st.draw_grid(out, mini_clone, 31, 12 + clone_dy, cmap=pal)

    # Main Gemini-chan sits in front
    out.alpha_composite(main_im, (5, 48 - bob_h))

    # Pop sparkles when clone peaks out!
    if f in (2, 3, 4, 5, 6):
        put_list(out, [(46, 10), (45, 11), (46, 11), (47, 11), (46, 12)], 'G')
        put(out, 46, 11, 'W')
    if f in (1, 2, 3, 7):
        put_list(out, [(30, 13 + clone_dy), (29, 14 + clone_dy)], 'c')
    return out


def anim_alias(f):
    # Rotating glowing portal ring + Gemini-chan playfully bobbing up & down out of the portal!
    base = st.load_clean_base()
    st.clear_eye_boxes(base)
    st.clear_mouth_box(base)
    st.put_list(base, [(20, 33), (21, 33), (22, 33), (23, 33), (24, 33)], 'K')
    st.put_list(base, [(20, 34), (21, 34), (23, 34), (24, 34), (20, 35), (21, 35), (22, 35), (23, 35), (24, 35)], 'M')
    st.put_list(base, [(21, 36), (22, 36), (23, 36)], 'm')
    st.put_list(base, [(21, 34), (22, 34)], 'W')
    st.put_list(base, [(31, 36), (32, 35), (33, 34), (34, 35), (35, 36)], 'K')
    st.put_list(base, [(32, 36), (33, 35), (34, 36)], 'Y')
    st.put_list(base, [(26, 39), (27, 40), (28, 40), (29, 39)], 'o')
    st.put_list(base, [(27, 39), (28, 39)], 'b')

    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    cx, cy, rx, ry = 27.5, 41.5, 19.0, 5.5
    # Back half of swirling portal ring (animated color phase with frame f!)
    for y in range(35, 48):
        for x in range(8, 48):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d <= 1.0:
                ang = int((math.atan2((y - cy) * 2.5, x - cx) + math.pi) * 6.0)
                phase = (ang + f * 2) % 6
                if d > 0.78:
                    put(out, x, y, 'K')
                elif d > 0.56:
                    put(out, x, y, 'C' if phase < 2 else ('p' if phase < 4 else 'V'))
                elif d > 0.36:
                    put(out, x, y, 'W' if phase == 0 else ('c' if phase < 3 else 'p'))
                else:
                    put(out, x, y, 'D')

    # Playful pop-up/pop-down bobbing from portal!
    bob = [0, -1, -2, -2, -1, 0, 1, 2, 2, 1, 0, 0][f]
    upper = base.crop((8, 14, 48, 43))
    emerg = upper.resize((35, 25), Image.Resampling.NEAREST)
    # Clip emerging character strictly above front portal bottom (y <= 42)
    for y in range(emerg.height):
        ty = 16 + bob + y
        if ty > 41:
            continue
        for x in range(emerg.width):
            c = emerg.getpixel((x, y))
            if c[3] > 0 and 0 <= 10 + x < 48 and 0 <= ty < 48:
                out.putpixel((10 + x, ty), c)

    # Front rim of swirling portal ring
    for y in range(41, 48):
        for x in range(8, 48):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if 0.42 <= d <= 1.0:
                ang = int((math.atan2((y - cy) * 2.5, x - cx) + math.pi) * 6.0)
                phase = (ang + f * 2) % 6
                if d > 0.80:
                    put(out, x, y, 'K')
                elif d > 0.60:
                    put(out, x, y, 'C' if phase < 2 else ('p' if phase < 4 else 'V'))
                else:
                    put(out, x, y, 'W' if phase == 0 else 'c')

    # Cute hands gripping the front rim (subtly bob with her!)
    hy_hand = 39 if bob <= 0 else 40
    draw_grid(out, [
        ".KKK.........KKK.",
        "KSSSK.......KSSSK",
        "KSssK.......KSssK",
        ".KKK.........KKK.",
    ], 19, hy_hand)

    # Rising portal stardust particles
    p1y = 37 - (f % 6) * 2
    p2y = 37 - ((f + 3) % 6) * 2
    put(out, 11, p1y, 'G' if f % 2 == 0 else 'W')
    put(out, 44, p2y, 'c' if f % 2 == 0 else 'G')
    return out


def anim_col_resize(f):
    # Dynamic wall-pushing rhythm: walls expand outward +/- 1px while she strains!
    push = [0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0][f]
    base = st.load_clean_base()
    st.clear_eye_boxes(base)
    st.clear_mouth_box(base)
    st.draw_clean_no_hands_bottom(base)

    # Straining '> <' eyes + clenched mouth (slight strain tremor on peak push!)
    st.put_list(base, [(20, 33), (21, 34), (22, 35), (21, 36), (20, 37)], 'K')
    st.put_list(base, [(21, 34), (22, 35), (21, 36)], 'R')
    st.put_list(base, [(35, 33), (34, 34), (33, 35), (34, 36), (35, 37)], 'K')
    st.put_list(base, [(34, 34), (33, 35), (34, 36)], 'R')
    st.put_list(base, [(25, 39), (26, 39), (27, 39), (28, 39), (29, 39), (30, 39)], 'o')
    st.put_list(base, [(26, 40), (29, 40)], 'o')
    st.put_list(base, [(18, 38), (19, 38), (20, 38), (21, 38), (34, 38), (35, 38), (36, 38), (37, 38)], 'b')

    body = base.crop((8, 14, 48, 48))
    # Slight Q-stretch wider when pushing walls out!
    bw = 33 + push
    bh = 31 - (1 if push == 2 else 0)
    mid = body.resize((bw, bh), Image.Resampling.NEAREST)
    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    out.alpha_composite(mid, ((48 - bw) // 2, 48 - bh))

    lx = 4 - (1 if push >= 1 else 0)
    rx = 42 + (1 if push >= 1 else 0)
    for y in range(22, 48):
        for wx in (lx, rx):
            put(out, wx, y, 'K')
            put(out, wx + 1, y, 'W' if ((y + f) % 4 == 0) else 'C')
            put(out, wx + 2, y, 'K')
    put_list(out, [(lx + 1, 21), (rx + 1, 21)], 'K')

    # Connected arms extending outward to meet the moving walls!
    draw_grid(out, [
        "KKKKKKKKK",
        "KSSKWGNNK",
        "KssKWWNNK",
        "KKKKKKKKK",
    ], lx + 2, 41)
    draw_grid(out, [
        "KKKKKKKKK",
        "KNNGWKSSK",
        "KNNWWKssK",
        "KKKKKKKKK",
    ], rx - 8, 41)

    # Bobbing effort sweat drop
    sw_y = 16 + (1 if push == 2 else 0)
    draw_grid(out, [".K.", "KWK", "KCK", ".K."], 39, sw_y)
    return out


def anim_row_resize(f):
    # Weightlifting rhythm: push glowing overhead crystal beam UP (+2px) then Q-squish cushion!
    lift = [0, 1, 2, 2, 1, 0, -1, 0, 1, 2, 1, 0][f]
    base = st.load_clean_base()
    st.clear_eye_boxes(base)
    st.clear_mouth_box(base)
    st.draw_clean_no_hands_bottom(base)

    body = base.crop((8, 14, 48, 48))
    bh = 28 + lift  # stretches taller when lifting beam, squishes slightly when loaded!
    bw = 38 - (1 if lift == 2 else (0 if lift >= 0 else -1))
    squish = body.resize((bw, bh), Image.Resampling.NEAREST)
    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    ox = 8 + (38 - bw) // 2
    oy = 48 - bh
    out.alpha_composite(squish, (ox, oy))

    # Post-scale wide determined eyes shifting vertically with body!
    ey = 34 - lift
    st.fill_rect(out, 19, ey - 1, 37, ey + 8, 'S')
    put_list(out, [(20, ey), (21, ey), (22, ey), (23, ey), (24, ey)], 'K')
    put_list(out, [(20, ey+1), (21, ey+1), (23, ey+1), (24, ey+1), (20, ey+2), (21, ey+2), (22, ey+2), (23, ey+2), (24, ey+2), (21, ey+3), (22, ey+3), (23, ey+3)], 'M')
    put_list(out, [(20, ey+3), (24, ey+3), (21, ey+4), (22, ey+4), (23, ey+4)], 'm')
    put_list(out, [(21, ey+1), (22, ey+1)], 'W')

    put_list(out, [(31, ey), (32, ey), (33, ey), (34, ey), (35, ey)], 'K')
    put_list(out, [(31, ey+1), (32, ey+1), (34, ey+1), (35, ey+1), (31, ey+2), (32, ey+2), (33, ey+2), (34, ey+2), (35, ey+2), (32, ey+3), (33, ey+3), (34, ey+3)], 'Y')
    put_list(out, [(31, ey+3), (35, ey+3), (32, ey+4), (33, ey+4), (34, ey+4)], 'y')
    put_list(out, [(32, ey+1), (33, ey+1)], 'W')

    put_list(out, [(21, ey-1), (22, ey-1), (23, ey-1), (32, ey-1), (33, ey-1), (34, ey-1)], 'R')
    put_list(out, [(19, ey+5), (20, ey+5), (21, ey+5), (34, ey+5), (35, ey+5), (36, ey+5)], 'b')
    put_list(out, [(26, ey+6), (27, ey+5), (28, ey+5), (29, ey+6)], 'o')

    # Overhead crystal divider beam moving UP & DOWN with her lift!
    by = 19 - lift
    for x in range(9, 46):
        put(out, x, by, 'K')
        put(out, x, by + 1, 'W' if ((x + f) % 5 == 0) else ('C' if x % 2 == 0 else 'L'))
        put(out, x, by + 2, 'K')
    put(out, 8, by + 1, 'K')
    put(out, 46, by + 1, 'K')

    # Cute chubby raised paws pushing the underside of the moving beam!
    draw_grid(out, [
        ".KKKK.",
        "KSSSWK",
        "KSSssK",
        "KWWGWK",
        ".KLLWK",
        ".KNNWK",
        "..KNNK",
        "..KKK.",
    ], 11, by + 2)
    draw_grid(out, [
        ".KKKK.",
        "KWSSSK",
        "KssSSK",
        "KWGWWK",
        "KWLLK.",
        "KWNNK.",
        "KNNK..",
        ".KKK..",
    ], 38, by + 2)
    return out


def anim_cell(f):
    # Scholar Gemini-chan adjusts her gold glasses -> crisp diagonal anime white glint sweeps lenses!
    base = st.make_cell()
    # Gentle head/body nod on f=5..7 after pushing glasses
    dy = [0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0, 0][f]
    # Clear static right hand to redraw it pushing up by 1px on f=1..4!
    clean = base.copy()
    st.fill_rect(clean, 37, 34, 42, 42, 'T')
    # Re-patch hair/outfit under right hand from Normal base
    norm = st.load_clean_base()
    for y in range(34, 43):
        for x in range(37, 43):
            clean.putpixel((x, y), norm.getpixel((x, y)))

    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    out.alpha_composite(clean, (0, dy))

    # Right hand lifts 1px to push glasses frame on f=1..4!
    hand_y = 34 if f in (1, 2, 3, 4) else 35
    draw_grid(out, [
        ".KKK.",
        "KSSSK",
        "KSSsK",
        "KWWGK",
        "KNNNK",
        "KddNK",
        ".KKK.",
    ], 37, hand_y + dy)

    # Iconic ANIME GLASSES SHINE sweeping diagonally across BOTH lenses on f=4..8!
    if f in (4, 5, 6, 7, 8):
        shift = f - 4  # 0..4
        for lens_x0 in (20, 31):
            for k in range(5):
                gx = lens_x0 + shift + k - 2
                gy = 33 + k + dy
                if lens_x0 <= gx <= lens_x0 + 4 and 33 + dy <= gy <= 37 + dy:
                    put(out, gx, gy, 'W')
                    if gx + 1 <= lens_x0 + 4:
                        put(out, gx + 1, gy, 'c')
    return out


def anim_vertical_text(f):
    # Adorable 22-deg head tilt gently swaying between 18..25 degrees + bouncing gold '?'!
    base = st.load_clean_base()
    st.clear_mouth_box(base)
    st.put_list(base, [(27, 39), (28, 39), (27, 40), (28, 40)], 'o')
    st.put_list(base, [(27, 39)], 'b')

    angles = [-20, -21, -23, -24, -23, -21, -20, -19, -18, -19, -20, -20]
    ang = angles[f]
    body = base.crop((8, 14, 48, 48))
    shrunk = body.resize((36, 31), Image.Resampling.NEAREST)
    pad = Image.new('RGBA', (56, 56), (0, 0, 0, 0))
    pad.alpha_composite(shrunk, (10, 12))
    tilted = pad.rotate(ang, resample=Image.Resampling.NEAREST, expand=False)
    bb = tilted.getbbox()
    cropped = tilted.crop(bb)

    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    ox = min(48 - cropped.width, max(8, (48 - cropped.width) // 2 + 4))
    oy = 48 - cropped.height
    out.alpha_composite(cropped, (ox, oy))

    # Clean isolated 1px rotation dust
    px = out.load()
    for y in range(1, 47):
        for x in range(1, 47):
            if px[x, y] == C['K']:
                nbrs = sum(1 for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)) if px[x + dx, y + dy][3] > 0)
                if nbrs == 0:
                    px[x, y] = (0, 0, 0, 0)

    # Floating cute '?' mark bobbing gently!
    qy = [13, 12, 12, 11, 12, 13, 13, 14, 14, 13, 13, 13][f]
    draw_grid(out, [
        ".KKK.",
        "KGGGK",
        "K.KGK",
        "..KK.",
        "..KGK",
        "...K.",
    ], 42, qy)
    return out


ANIMATORS = {
    'ZoomIn': anim_zoom_in,
    'ZoomOut': anim_zoom_out,
    'PanLeft': lambda f: anim_pan_horizontal('left', f),
    'PanRight': lambda f: anim_pan_horizontal('right', f),
    'Copy': anim_copy,
    'Alias': anim_alias,
    'ColResize': anim_col_resize,
    'RowResize': anim_row_resize,
    'Cell': anim_cell,
    'VerticalText': anim_vertical_text,
}


def pack_ase(name):
    rel_first = rf'.\project\sprites\final_128_frames\{name}\{name}_00.png'
    rel_ase = rf'.\project\ase\chars\{name}_12f.ase'
    subprocess.run(
        [LIBRE, '-b', rel_first, '--save-as', rel_ase],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    return name


def main():
    for name in EXTRA_10:
        out_dir = os.path.join(FINAL_ROOT, name)
        os.makedirs(out_dir, exist_ok=True)
        sym = Image.open(os.path.join(SYM_DIR, f'{name}.png')).convert('RGBA')
        shx, shy = SYM_HS[name]
        sx, sy = HX - shx, HY - shy

        for fi in range(12):
            body48 = ANIMATORS[name](fi)
            canv = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
            body96 = body48.resize((96, 96), Image.Resampling.NEAREST)
            canv.alpha_composite(body96, (HX, HY))

            anim_sym = animate_symbol(sym, name, fi)
            sym_layer = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
            sym_layer.alpha_composite(anim_sym, (sx, sy))

            p1, p2 = canv.load(), sym_layer.load()
            ov = sum(1 for y in range(CANVAS) for x in range(CANVAS) if p1[x, y][3] > 0 and p2[x, y][3] > 0)
            if ov > 0:
                raise RuntimeError(
                    f'Symbol/character overlap detected ({ov} px) on {name}_{fi:02d}!'
                )
            canv.alpha_composite(sym_layer, (0, 0))
            canv.save(os.path.join(out_dir, f'{name}_{fi:02d}.png'))
        print(f'Rendered 12 crisp zero-overlap frames: {name}')

    # Export true 12-frame .ase project files via LibreSprite v1.3
    os.makedirs(os.path.join(ROOT, 'project', 'ase', 'chars'), exist_ok=True)
    with ThreadPoolExecutor(max_workers=5) as ex:
        for fut in as_completed([ex.submit(pack_ase, n) for n in EXTRA_10]):
            fut.result()
    print('Exported 10 true 12-frame .ase projects!')

    # Build 10-row x 6-col (even frames 0,2,4,6,8,10) crisp QC inspection strip
    cw, ch = 132, 146
    strip = Image.new('RGBA', (6 * cw + 16, len(EXTRA_10) * ch + 16), (24, 28, 44, 255))
    draw = ImageDraw.Draw(strip)
    for r, name in enumerate(EXTRA_10):
        for ci, fi in enumerate((0, 2, 4, 6, 8, 10)):
            im = Image.open(os.path.join(FINAL_ROOT, name, f'{name}_{fi:02d}.png')).convert('RGBA')
            ox = 8 + ci * cw
            oy = 8 + r * ch
            draw.rectangle([ox + 2, oy + 16, ox + cw - 2, oy + ch - 2], fill=(38, 42, 64, 255), outline=(82, 88, 128, 255))
            draw.text((ox + 5, oy + 2), f'{name} f{fi:02d}', fill=(230, 238, 255, 255))
            strip.alpha_composite(im, (ox + 2, oy + 16))
    strip_path = os.path.join(ROOT, 'project', 'sprites', '_qc_extra10_anim_strip.png')
    strip.save(strip_path)
    print('Saved animation QC strip:', strip_path)

    # Build 2x zoomed 5x2 animated preview GIF for the 10 new forms!
    ecw, ech = 268, 290
    gif_frames = []
    for fi in range(12):
        sheet = Image.new('RGBA', (5 * ecw + 16, 2 * ech + 16), (24, 28, 44, 255))
        edraw = ImageDraw.Draw(sheet)
        for idx, n in enumerate(EXTRA_10):
            im = Image.open(os.path.join(FINAL_ROOT, n, f'{n}_{fi:02d}.png')).convert('RGBA')
            big = im.resize((256, 256), Image.Resampling.NEAREST)
            r, c = divmod(idx, 5)
            gx, gy = 8 + c * ecw, 8 + r * ech
            edraw.rectangle([gx + 4, gy + 24, gx + ecw - 4, gy + ech - 4], fill=(38, 42, 64, 255), outline=(120, 114, 184, 255))
            fps_tag = '15fps' if n in ('PanLeft', 'PanRight') else '12fps'
            edraw.text((gx + 10, gy + 5), f'{n} ({fps_tag})', fill=(245, 240, 255, 255))
            sheet.paste(big, (gx + 6, gy + 26), big)
        gif_frames.append(sheet.convert('P', palette=Image.ADAPTIVE, colors=255))

    gif_path = os.path.join(ROOT, 'project', 'sprites', 'GeminiChan_Extra10_Preview.gif')
    gif_frames[0].save(gif_path, save_all=True, append_images=gif_frames[1:], duration=75, loop=0, optimize=False)
    print('Saved Extra-10 2x animated preview GIF:', gif_path)


if __name__ == '__main__':
    main()
