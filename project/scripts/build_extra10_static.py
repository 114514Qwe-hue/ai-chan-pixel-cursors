"""
Phase 1 Static Keyframe Builder for Gemini-chan +10 New Extra Cursor Forms (Refined QC Pass):
  ZoomIn, ZoomOut, PanLeft, PanRight, Copy, Alias, ColResize, RowResize, Cell, VerticalText.

Strictly anchored to approved `project/sprites/chars_48/Normal.png` palette & proportions
and the official 10_Gemini turnaround sheet.
Zero 4-hand bugs, zero disconnected floating limbs, crisp post-scale eyes & outlines,
and strict zero overlap with top-left symbols on 128x128 unified-hotspot (32, 32) canvas.
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CHARS_48 = os.path.join(ROOT, 'project', 'sprites', 'chars_48')
SYM_DIR = os.path.join(ROOT, 'project', 'sprites', 'symbols_extracted')
OUT_128 = os.path.join(ROOT, 'project', 'sprites', 'extra10_static_128')
OUT_PREVIEW = os.path.join(ROOT, 'project', 'sprites', 'GeminiChan_Extra10_Static_Preview.png')

CANVAS = 128
HX, HY = 32, 32

C = {
    'K': (18, 15, 26, 255),      # outline black
    'W': (255, 255, 255, 255),   # pure white
    'L': (214, 218, 255, 255),   # hair light ice-lavender
    'H': (162, 166, 244, 255),   # hair main periwinkle
    'h': (124, 120, 212, 255),   # hair mid shade
    'd': (82, 76, 156, 255),     # hair deep shadow
    'P': (196, 152, 246, 255),   # pink-violet hair
    'p': (210, 160, 255, 255),   # bright pink-violet
    'q': (156, 114, 216, 255),   # pink-violet shade
    'E': (255, 186, 206, 255),   # inner ear pink
    'e': (247, 180, 198, 255),   # inner ear soft pink
    'S': (255, 234, 220, 255),   # skin light
    's': (244, 204, 186, 255),   # skin shade
    'B': (238, 146, 174, 255),   # blush pink
    'b': (246, 106, 152, 255),   # deep blush / open mouth
    'O': (234, 150, 164, 255),   # soft mouth
    'o': (200, 88, 120, 255),    # mouth accent
    'R': (96, 46, 52, 255),      # lash brown
    'M': (246, 82, 158, 255),    # left eye magenta bright
    'm': (176, 36, 102, 255),    # left eye magenta deep
    'Y': (255, 208, 72, 255),    # right eye gold bright
    'y': (206, 126, 34, 255),    # right eye amber
    'G': (248, 216, 102, 255),   # gold bright
    'g': (212, 152, 48, 255),    # gold shade
    'D': (35, 35, 70, 255),      # navy dark
    'N': (54, 54, 104, 255),     # navy mid
    'C': (118, 212, 255, 255),   # crystal cyan
    'c': (216, 244, 255, 255),   # pale cyan
    'V': (146, 98, 238, 255),    # portal violet
    'v': (86, 52, 172, 255),     # portal deep purple
    'T': (0, 0, 0, 0),
}

EXTRA_10 = [
    'ZoomIn', 'ZoomOut', 'PanLeft', 'PanRight', 'Copy',
    'Alias', 'ColResize', 'RowResize', 'Cell', 'VerticalText',
]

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


def load_clean_base():
    im = Image.open(os.path.join(CHARS_48, 'Normal.png')).convert('RGBA')
    px = im.load()
    for y in range(17):
        for x in range(17):
            px[x, y] = (0, 0, 0, 0)
    return im


def put(im, x, y, col):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x, y), C[col] if isinstance(col, str) else col)


def put_list(im, pts, col):
    cc = C[col] if isinstance(col, str) else col
    for x, y in pts:
        if 0 <= x < im.width and 0 <= y < im.height:
            im.putpixel((x, y), cc)


def fill_rect(im, x0, y0, x1, y1, col):
    cc = C[col] if isinstance(col, str) else col
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if 0 <= x < im.width and 0 <= y < im.height:
                im.putpixel((x, y), cc)


def draw_grid(im, grid, ox, oy, cmap=None):
    pal = cmap or C
    for ry, row in enumerate(grid):
        for rx, ch in enumerate(row):
            if ch in ('.', ' '):
                continue
            if ch in pal:
                put(im, ox + rx, oy + ry, pal[ch])


def clear_eye_boxes(im):
    fill_rect(im, 19, 32, 25, 37, 'S')
    fill_rect(im, 30, 32, 36, 37, 'S')


def clear_mouth_box(im):
    fill_rect(im, 24, 38, 31, 41, 'S')


def draw_clean_no_hands_bottom(im):
    """Replace Normal's bottom desk-resting hands (y=42..47) with clean navy-gold-white collar/bodice
    so raised/outstretched hands NEVER create a 4-hand bug!"""
    fill_rect(im, 10, 42, 46, 47, 'T')
    draw_grid(im, [
        ".KPPpPPdhhKKKKKKKKKKKKhhdPPpPPPPK.",  # y=42
        "KPPPPpPdKWGNddWWCWWddNGWKdPdpPPPPK",  # y=43
        "KPPPppPKWWGGNNNWWWWNNNGGWWKppPPPPK",  # y=44
        "KPPpPPKLLNGGddWWGCWWddGGNLLKPPPppK",  # y=45
        ".KPhhPKddNNddGGGGGGGGddNNddKPPPhK.",  # y=46
        "..KKKKKKKKKKKKKKKKKKKKKKKKKKKKKK..",  # y=47
    ], 11, 42)


# ---------------------------------------------------------------------------
# 1. ZoomIn: Leaning eagerly closer (+8% bigger), starry sparkling heterochromia,
#    excited open smile, paws pressed on front edge, curiosity glints!
# ---------------------------------------------------------------------------
def make_zoom_in():
    im = load_clean_base()
    clear_eye_boxes(im)
    # Left eye magenta star sparkle
    put_list(im, [(20, 33), (21, 33), (22, 33), (23, 33), (24, 33)], 'K')
    put_list(im, [(20, 34), (24, 34)], 'R')
    put_list(im, [(21, 34), (22, 34), (23, 34), (20, 35), (21, 35), (23, 35), (24, 35), (21, 36), (22, 36), (23, 36)], 'M')
    put_list(im, [(20, 36), (24, 36), (21, 37), (22, 37), (23, 37)], 'm')
    put_list(im, [(22, 35), (22, 34), (22, 36), (21, 35), (23, 35)], 'W')
    put_list(im, [(21, 34)], 'c')

    # Right eye gold star sparkle
    put_list(im, [(31, 33), (32, 33), (33, 33), (34, 33), (35, 33)], 'K')
    put_list(im, [(31, 34), (35, 34)], 'R')
    put_list(im, [(32, 34), (33, 34), (34, 34), (31, 35), (32, 35), (34, 35), (35, 35), (32, 36), (33, 36), (34, 36)], 'Y')
    put_list(im, [(31, 36), (35, 36), (32, 37), (33, 37), (34, 37)], 'y')
    put_list(im, [(33, 35), (33, 34), (33, 36), (32, 35), (34, 35)], 'W')
    put_list(im, [(32, 34)], 'c')

    put_list(im, [(20, 31), (21, 31), (22, 31), (33, 31), (34, 31), (35, 31)], 'R')
    put_list(im, [(18, 38), (19, 38), (20, 38), (21, 38), (19, 39), (20, 39)], 'b')
    put_list(im, [(34, 38), (35, 38), (36, 38), (37, 38), (35, 39), (36, 39)], 'b')

    clear_mouth_box(im)
    put_list(im, [(26, 38), (27, 38), (28, 38), (29, 38), (26, 39), (29, 39), (27, 40), (28, 40)], 'o')
    put_list(im, [(27, 39), (28, 39)], 'b')

    body = im.crop((8, 14, 48, 48))
    big = body.resize((43, 37), Image.Resampling.NEAREST)
    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    out.alpha_composite(big, (5, 11))

    draw_grid(out, [".G.", "GWG", ".G."], 43, 13)
    draw_grid(out, [".c.", "cWc", ".c."], 10, 14)
    return out


# ---------------------------------------------------------------------------
# 2. ZoomOut: Cute proportional step-back (~0.84x, round & tall — NOT flat!),
#    full rounded head dome, gently drooped diagonal airplane cat ears, clean ahoge,
#    crisp post-scale squinting '盯——' stare & defensive tucked paws!
# ---------------------------------------------------------------------------
def make_zoom_out():
    im = load_clean_base()
    # 1) Keep a FULL, ROUND head dome & 100% authentic Normal.png side hair framing + rounded chin!
    fill_rect(im, 12, 18, 21, 23, 'T')
    fill_rect(im, 34, 18, 43, 23, 'T')
    draw_grid(im, [
        ".....KKKKKKKKKK.....",  # y=19
        "...KKLLHHHHHHLLKK...",  # y=20
        "..KLLHHHHHHHHHHLLK..",  # y=21
        ".KLHHHHHHHHHHHHHHLK.",  # y=22
    ], 18, 19)
    # Clean crisp ahoge rising naturally from the round crown
    fill_rect(im, 24, 13, 31, 18, 'T')
    draw_grid(im, [
        "..KKKK..",
        ".KLLHHK.",
        ".KK..KHK",
        ".....KHK",
        ".....KHK",
    ], 24, 14)
    # Cute gently-drooped diagonal airplane ears flanking the round crown
    draw_grid(im, [
        "...KKKKKK..",
        ".KKHHLLHHK.",
        "KHEEEHHHhhK",
        "KKeeehhhhK.",
        "..KKKKhhK..",
    ], 9, 21)
    draw_grid(im, [
        "..KKKKKK...",
        ".KHHLLHHKK.",
        "KhhHHHEEEHK",
        ".KhhhheeeKK",
        "..KhhKKKK..",
    ], 36, 21)

    # 2) Paint squinting '盯——' eyes & wavy mouth DIRECTLY on Normal's 48x48 face
    #    so the original curved side bangs & rounded chin stay 100% intact!
    clear_eye_boxes(im)
    # Left squinting magenta eye
    put_list(im, [(20, 34), (21, 34), (22, 34), (23, 34), (24, 34)], 'K')
    put_list(im, [(20, 35), (21, 35), (23, 35), (24, 35), (20, 36), (21, 36), (22, 36), (23, 36), (24, 36)], 'M')
    put_list(im, [(22, 35)], 'W')
    put_list(im, [(21, 37), (22, 37), (23, 37)], 'm')

    # Right squinting gold eye
    put_list(im, [(31, 34), (32, 34), (33, 34), (34, 34), (35, 34)], 'K')
    put_list(im, [(31, 35), (32, 35), (34, 35), (35, 35), (31, 36), (32, 36), (33, 36), (34, 36), (35, 36)], 'Y')
    put_list(im, [(33, 35)], 'W')
    put_list(im, [(32, 37), (33, 37), (34, 37)], 'y')

    # Keep Normal's soft cheek blush & curved chin; draw sceptical wavy mouth '~'
    clear_mouth_box(im)
    put_list(im, [(25, 39), (26, 40), (27, 39), (28, 40), (29, 39), (30, 39)], 'o')

    # Defensive paws tucked in front of chest (keeps Normal's sleek lower hair silhouette!)
    draw_clean_no_hands_bottom(im)
    draw_grid(im, [
        "KKK..KKK",
        "KSSKKSSK",
        "KssKKssK",
        ".KKKKKK.",
    ], 24, 43)

    # Proportional step-back shrink (34x30) — preserves Normal's exact rounded face & bangs!
    body = im.crop((8, 14, 48, 48))  # 40x34
    small = body.resize((34, 30), Image.Resampling.NEAREST)
    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    out.alpha_composite(small, (12, 18))
    return out


# ---------------------------------------------------------------------------
# 3 & 4. PanLeft & PanRight: Windswept leaning aerial dash!
#    Connected sleeved dash paws (ZERO floating hands!), wavy twin streaming hair locks,
#    authentic left-magenta / right-gold heterochromia, crisp white speed lines!
# ---------------------------------------------------------------------------
def make_pan_horizontal(direction='left'):
    im = load_clean_base()
    clear_eye_boxes(im)
    clear_mouth_box(im)
    if direction == 'left':
        # Left eye wind-squinted '>', right eye big sparkling gold
        put_list(im, [(20, 33), (21, 34), (22, 35), (21, 36), (20, 37)], 'K')
        put_list(im, [(21, 33), (22, 34), (23, 35), (22, 36), (21, 37)], 'R')
        put_list(im, [(31, 33), (32, 33), (33, 33), (34, 33), (35, 33)], 'K')
        put_list(im, [(31, 34), (32, 34), (34, 34), (35, 34), (31, 35), (32, 35), (33, 35), (34, 35), (35, 35)], 'Y')
        put_list(im, [(32, 36), (33, 36), (34, 36)], 'y')
        put_list(im, [(32, 34), (33, 34)], 'W')
        put_list(im, [(25, 39), (26, 40), (27, 39), (28, 40), (29, 39)], 'o')
        put_list(im, [(26, 39), (28, 39)], 'b')
    else:
        # Left eye big sparkling magenta, right eye wind-squinted '<'
        put_list(im, [(20, 33), (21, 33), (22, 33), (23, 33), (24, 33)], 'K')
        put_list(im, [(20, 34), (21, 34), (23, 34), (24, 34), (20, 35), (21, 35), (22, 35), (23, 35), (24, 35)], 'M')
        put_list(im, [(21, 36), (22, 36), (23, 36)], 'm')
        put_list(im, [(21, 34), (22, 34)], 'W')
        put_list(im, [(35, 33), (34, 34), (33, 35), (34, 36), (35, 37)], 'K')
        put_list(im, [(34, 33), (33, 34), (32, 35), (33, 36), (34, 37)], 'R')
        put_list(im, [(26, 39), (27, 40), (28, 39), (29, 40), (30, 39)], 'o')
        put_list(im, [(27, 39), (29, 39)], 'b')

    # Compact floating outfit bottom (no desk hands)
    fill_rect(im, 10, 42, 46, 47, 'T')
    draw_grid(im, [
        "..KPPpPhhKKKKKKKKKKKKhhPpPPK..",
        ".KPPpPdKWGNddWWCWWddNGWdPpPPK.",
        "..KPhPKWddGNNWWWWNNNGddKPhPK..",
        "...KKK.KddNKKKWWKKKNddK.KKK...",
        "........KKKK......KKKK........",
    ], 13, 42)

    body = im.crop((9, 14, 47, 47))
    shrunk = body.resize((34, 30), Image.Resampling.NEAREST)
    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    px_s = shrunk.load()
    sign = -1 if direction == 'left' else 1
    base_ox = 6 if direction == 'left' else 8
    base_oy = 15
    for y in range(shrunk.height):
        shift = int(round(sign * ((shrunk.height - 1 - y) / float(shrunk.height) - 0.35) * 4.5))
        for x in range(shrunk.width):
            c = px_s[x, y]
            if c[3] > 0:
                tx = base_ox + x + shift
                ty = base_oy + y
                if 0 <= tx < 48 and 0 <= ty < 48:
                    out.putpixel((tx, ty), c)

    if direction == 'left':
        # Wavy graceful twin purple hair locks whipping right (attached to right hair edge!)
        draw_grid(out, [
            "....KKKKKK..",
            "KKKKHHLPPPK.",
            "HHLPPPPpPPPK",
            ".KPPpPhKKKKK",
            "..KKPPPpPK..",
            "...KKKKKK...",
        ], 36, 28)
        # Connected forward left dash paw with crisp white-gold sleeve!
        draw_grid(out, [
            ".KKKKKK.",
            "KSSKWGNK",
            "KssKWNNK",
            ".KKKKKK.",
        ], 4, 35)
        # Crisp rushing white/cyan speed lines behind her
        put_list(out, [(40, 20), (41, 20), (42, 20), (43, 20), (44, 20)], 'W')
        put_list(out, [(45, 20), (46, 20)], 'c')
        put_list(out, [(39, 24), (40, 24), (41, 24), (42, 24)], 'c')
        put_list(out, [(41, 38), (42, 38), (43, 38), (44, 38), (45, 38)], 'W')
        put_list(out, [(46, 38)], 'c')
        put_list(out, [(39, 43), (40, 43), (41, 43), (42, 43)], 'C')
    else:
        # Connected forward right superman dash fist with white-gold sleeve!
        draw_grid(out, [
            ".KKKKKK.",
            "KNGWKSSK",
            "KNNWKssK",
            ".KKKKKK.",
        ], 37, 35)
        # Wavy graceful twin purple hair locks whipping left (attached to left hair edge!)
        draw_grid(out, [
            "..KKKKKK....",
            ".KPPPLHHKKKK",
            "KPPpPPPPLHHK",
            "KKKKKhPpPPK.",
            "..KPpPPPKK..",
            "...KKKKKK...",
        ], 2, 28)
        # Speed lines rushing leftward behind her (top-left symbol zone x<=16, y<=16 completely empty!)
        put_list(out, [(3, 22), (4, 22), (5, 22), (6, 22), (7, 22)], 'W')
        put_list(out, [(1, 22), (2, 22)], 'c')
        put_list(out, [(4, 38), (5, 38), (6, 38), (7, 38), (8, 38)], 'W')
        put_list(out, [(2, 38), (3, 38)], 'c')
        put_list(out, [(6, 43), (7, 43), (8, 43), (9, 43)], 'C')
    return out


# ---------------------------------------------------------------------------
# 5. Copy: Happy curved '^ω^' main Gemini-chan + unmistakable MINI HOLOGRAM CLONE
#    Gemini-chan (with cat ears, blue-violet hair, magenta/gold eyes & glowing cyan aura)!
# ---------------------------------------------------------------------------
def make_copy():
    base = load_clean_base()
    clear_eye_boxes(base)
    clear_mouth_box(base)
    # Truly curved smiling '^ ^' cat eyes!
    put_list(base, [(20, 36), (21, 35), (22, 34), (23, 35), (24, 36)], 'K')
    put_list(base, [(21, 36), (22, 35), (23, 36)], 'M')
    put_list(base, [(31, 36), (32, 35), (33, 34), (34, 35), (35, 36)], 'K')
    put_list(base, [(32, 36), (33, 35), (34, 36)], 'Y')
    put_list(base, [(25, 39), (26, 40), (27, 39), (28, 40), (29, 39)], 'o')
    put_list(base, [(19, 38), (20, 38), (21, 38), (34, 38), (35, 38), (36, 38)], 'b')

    body = base.crop((8, 14, 48, 48))
    main_im = body.resize((35, 30), Image.Resampling.NEAREST)
    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))

    # Unmistakable glowing holographic MINI GEMINI-CHAN CLONE peeking from right shoulder!
    # Clear cat ears, ahoge, blue-purple hair bangs, skin face, M/Y heterochromia, cyan holo rim!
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
    draw_grid(out, mini_clone, 31, 12)
    out.alpha_composite(main_im, (5, 18))

    # Hologram sparkle particles
    put_list(out, [(46, 10), (45, 11), (46, 11), (47, 11), (46, 12)], 'G')
    put_list(out, [(46, 11)], 'W')
    put_list(out, [(30, 14), (29, 15), (30, 15)], 'c')
    return out


# ---------------------------------------------------------------------------
# 6. Alias: Glowing blue-violet elliptical PORTAL RING underneath,
#    Gemini-chan emerging from the portal with playful Wink & hands resting on front rim!
# ---------------------------------------------------------------------------
def make_alias():
    base = load_clean_base()
    clear_eye_boxes(base)
    clear_mouth_box(base)
    put_list(base, [(20, 33), (21, 33), (22, 33), (23, 33), (24, 33)], 'K')
    put_list(base, [(20, 34), (21, 34), (23, 34), (24, 34), (20, 35), (21, 35), (22, 35), (23, 35), (24, 35)], 'M')
    put_list(base, [(21, 36), (22, 36), (23, 36)], 'm')
    put_list(base, [(21, 34), (22, 34)], 'W')
    # Right eye cheerful curved wink
    put_list(base, [(31, 36), (32, 35), (33, 34), (34, 35), (35, 36)], 'K')
    put_list(base, [(32, 36), (33, 35), (34, 36)], 'Y')
    put_list(base, [(26, 39), (27, 40), (28, 40), (29, 39)], 'o')
    put_list(base, [(27, 39), (28, 39)], 'b')

    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    cx, cy, rx, ry = 27.5, 41.5, 19.0, 5.5
    for y in range(35, 48):
        for x in range(8, 48):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d <= 1.0:
                if d > 0.78:
                    put(out, x, y, 'K')
                elif d > 0.56:
                    put(out, x, y, 'C' if (x + y) % 3 == 0 else 'V')
                elif d > 0.36:
                    put(out, x, y, 'c' if y < 41 else 'p')
                else:
                    put(out, x, y, 'D')

    upper = base.crop((8, 14, 48, 43))
    emerg = upper.resize((35, 25), Image.Resampling.NEAREST)
    out.alpha_composite(emerg, (10, 15))

    for y in range(41, 48):
        for x in range(8, 48):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if 0.42 <= d <= 1.0:
                if d > 0.80:
                    put(out, x, y, 'K')
                elif d > 0.60:
                    put(out, x, y, 'C' if (x % 4 < 2) else 'p')
                else:
                    put(out, x, y, 'W' if (x % 5 == 0) else 'c')

    draw_grid(out, [
        ".KKK.........KKK.",
        "KSSSK.......KSSSK",
        "KSssK.......KSssK",
        ".KKK.........KKK.",
    ], 19, 39)
    put_list(out, [(11, 35), (44, 34), (45, 35)], 'G')
    put_list(out, [(12, 34), (43, 35)], 'W')
    return out


# ---------------------------------------------------------------------------
# 7. ColResize: Clean NO bottom hands + CONNECTED sleeved arms pushing outward
#    against two glowing crystal vertical divider walls!
# ---------------------------------------------------------------------------
def make_col_resize():
    base = load_clean_base()
    clear_eye_boxes(base)
    clear_mouth_box(base)
    draw_clean_no_hands_bottom(base)  # ZERO 4-hand bug!

    # Straining '> <' eyes + clenched effort mouth
    put_list(base, [(20, 33), (21, 34), (22, 35), (21, 36), (20, 37)], 'K')
    put_list(base, [(21, 34), (22, 35), (21, 36)], 'R')
    put_list(base, [(35, 33), (34, 34), (33, 35), (34, 36), (35, 37)], 'K')
    put_list(base, [(34, 34), (33, 35), (34, 36)], 'R')
    put_list(base, [(25, 39), (26, 39), (27, 39), (28, 39), (29, 39), (30, 39)], 'o')
    put_list(base, [(26, 40), (29, 40)], 'o')
    put_list(base, [(18, 38), (19, 38), (20, 38), (21, 38), (34, 38), (35, 38), (36, 38), (37, 38)], 'b')

    body = base.crop((8, 14, 48, 48))
    mid = body.resize((34, 31), Image.Resampling.NEAREST)
    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    out.alpha_composite(mid, (7, 17))

    # Glowing crystal vertical divider walls at x=3..5 and x=43..45
    for y in range(22, 48):
        for wx in (3, 43):
            put(out, wx, y, 'K')
            put(out, wx + 1, y, 'W' if (y % 4 == 0) else 'C')
            put(out, wx + 2, y, 'K')
    put_list(out, [(4, 21), (44, 21)], 'K')

    # CONNECTED pushing arms (white cuff + navy/gold sleeve bridging all the way from shoulders to walls!)
    draw_grid(out, [
        "KKKKKKKKK",
        "KSSKWGNNK",
        "KssKWWNNK",
        "KKKKKKKKK",
    ], 5, 41)
    draw_grid(out, [
        "KKKKKKKKK",
        "KNNGWKSSK",
        "KNNWWKssK",
        "KKKKKKKKK",
    ], 35, 41)

    # Effort sweat drop top-right
    draw_grid(out, [".K.", "KWK", "KCK", ".K."], 39, 17)
    return out


# ---------------------------------------------------------------------------
# 8. RowResize: Clean NO bottom hands + CONNECTED raised sleeved arms pushing UP
#    a glowing horizontal crystal divider bar directly above her ears!
#    Crisp POST-SCALE eyes so lashes never get washed out!
# ---------------------------------------------------------------------------
def make_row_resize():
    base = load_clean_base()
    clear_eye_boxes(base)
    clear_mouth_box(base)
    draw_clean_no_hands_bottom(base)  # ZERO 4-hand bug!

    body = base.crop((8, 14, 48, 48))
    squish = body.resize((38, 28), Image.Resampling.NEAREST)
    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    out.alpha_composite(squish, (8, 20))

    # Crisp POST-SCALE wide-open determined eyes looking UP + puffed effort blush & mouth!
    fill_rect(out, 19, 33, 37, 42, 'S')
    # Left eye wide bright magenta looking UP
    put_list(out, [(20, 34), (21, 34), (22, 34), (23, 34), (24, 34)], 'K')
    put_list(out, [(20, 35), (21, 35), (23, 35), (24, 35), (20, 36), (21, 36), (22, 36), (23, 36), (24, 36), (21, 37), (22, 37), (23, 37)], 'M')
    put_list(out, [(20, 37), (24, 37), (21, 38), (22, 38), (23, 38)], 'm')
    put_list(out, [(21, 35), (22, 35)], 'W')
    # Right eye wide bright gold looking UP
    put_list(out, [(31, 34), (32, 34), (33, 34), (34, 34), (35, 34)], 'K')
    put_list(out, [(31, 35), (32, 35), (34, 35), (35, 35), (31, 36), (32, 36), (33, 36), (34, 36), (35, 36), (32, 37), (33, 37), (34, 37)], 'Y')
    put_list(out, [(31, 37), (35, 37), (32, 38), (33, 38), (34, 38)], 'y')
    put_list(out, [(32, 35), (33, 35)], 'W')
    # Effort brows, rosy blush & puffed clenched mouth
    put_list(out, [(21, 33), (22, 33), (23, 33), (32, 33), (33, 33), (34, 33)], 'R')
    put_list(out, [(19, 39), (20, 39), (21, 39), (34, 39), (35, 39), (36, 39)], 'b')
    put_list(out, [(26, 40), (27, 39), (28, 39), (29, 40)], 'o')

    # Glowing horizontal crystal divider beam resting RIGHT above her head/ears (y=19..21, x=8..46)!
    for x in range(9, 46):
        put(out, x, 19, 'K')
        put(out, x, 20, 'W' if (x % 5 == 0) else ('C' if x % 2 == 0 else 'L'))
        put(out, x, 21, 'K')
    put(out, 8, 20, 'K')
    put(out, 46, 20, 'K')

    # Cute chubby raised paws with bright white-gold flared sleeves curving gently down to shoulders!
    draw_grid(out, [
        ".KKKK.",
        "KSSSWK",
        "KSSssK",
        "KWWGWK",
        ".KLLWK",
        ".KNNWK",
        "..KNNK",
        "..KKK.",
    ], 11, 21)
    draw_grid(out, [
        ".KKKK.",
        "KWSSSK",
        "KssSSK",
        "KWGWWK",
        "KWLLK.",
        "KWNNK.",
        "KNNK..",
        ".KKK..",
    ], 38, 21)
    return out


# ---------------------------------------------------------------------------
# 9. Cell: Scholar Gemini-chan wearing crisp gold-rimmed round glasses +
#    ONLY right hand raised adjusting glasses & left hand resting (ZERO 3rd hand!)
# ---------------------------------------------------------------------------
def make_cell():
    im = load_clean_base()
    # Remove ONLY the bottom-right resting hand (x=34..39, y=43..47) so right hand is uniquely raised!
    draw_grid(im, [
        "dWWNGWK",
        "NNNGGWW",
        "ddGGNLL",
        "GGddNNd",
        "KKKKKKK",
    ], 32, 43)

    # Crisp thin gold-rimmed glasses leaving magenta/gold irises super bright & clear!
    put_list(im, [(20, 32), (21, 32), (22, 32), (23, 32), (24, 32)], 'G')
    put_list(im, [(19, 33), (19, 34), (19, 35), (19, 36), (19, 37)], 'G')
    put_list(im, [(25, 33), (25, 34), (25, 35), (25, 36), (25, 37)], 'g')
    put_list(im, [(20, 38), (21, 38), (22, 38), (23, 38), (24, 38)], 'g')
    put_list(im, [(20, 33), (21, 33)], 'W')

    put_list(im, [(26, 34), (27, 34), (28, 34), (29, 34)], 'G')
    put_list(im, [(27, 35), (28, 35)], 'g')

    put_list(im, [(31, 32), (32, 32), (33, 32), (34, 32), (35, 32)], 'G')
    put_list(im, [(30, 33), (30, 34), (30, 35), (30, 36), (30, 37)], 'g')
    put_list(im, [(36, 33), (36, 34), (36, 35), (36, 36), (36, 37)], 'G')
    put_list(im, [(31, 38), (32, 38), (33, 38), (34, 38), (35, 38)], 'g')
    put_list(im, [(31, 33), (32, 33), (31, 34)], 'W')

    clear_mouth_box(im)
    put_list(im, [(26, 39), (27, 40), (28, 40), (29, 39)], 'o')

    # Connected raised right hand gently pushing right rim of glasses!
    draw_grid(im, [
        ".KKK.",
        "KSSSK",
        "KSSsK",
        "KWWGK",
        "KNNNK",
        "KddNK",
        ".KKK.",
    ], 37, 35)
    return im


# ---------------------------------------------------------------------------
# 10. VerticalText: Adorable 22-degree HEAD TILT ("歪头杀") reading vertical text
#     with crisp cleaned-up outline & cute gold '?' spark!
# ---------------------------------------------------------------------------
def make_vertical_text():
    base = load_clean_base()
    clear_mouth_box(base)
    put_list(base, [(27, 39), (28, 39), (27, 40), (28, 40)], 'o')
    put_list(base, [(27, 39)], 'b')

    body = base.crop((8, 14, 48, 48))
    shrunk = body.resize((36, 31), Image.Resampling.NEAREST)
    pad = Image.new('RGBA', (56, 56), (0, 0, 0, 0))
    pad.alpha_composite(shrunk, (10, 12))
    tilted = pad.rotate(-22, resample=Image.Resampling.NEAREST, expand=False)
    bb = tilted.getbbox()
    cropped = tilted.crop(bb)

    out = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    ox = min(48 - cropped.width, max(8, (48 - cropped.width) // 2 + 4))
    oy = 48 - cropped.height
    out.alpha_composite(cropped, (ox, oy))

    # Remove any isolated 1px stray black dust created by rotation
    px = out.load()
    for y in range(1, 47):
        for x in range(1, 47):
            if px[x, y] == C['K']:
                nbrs = sum(1 for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)) if px[x + dx, y + dy][3] > 0)
                if nbrs == 0:
                    px[x, y] = (0, 0, 0, 0)

    draw_grid(out, [
        ".KKK.",
        "KGGGK",
        "K.KGK",
        "..KK.",
        "..KGK",
        "...K.",
    ], 42, 13)
    return out


BUILDERS = {
    'ZoomIn': make_zoom_in,
    'ZoomOut': make_zoom_out,
    'PanLeft': lambda: make_pan_horizontal('left'),
    'PanRight': lambda: make_pan_horizontal('right'),
    'Copy': make_copy,
    'Alias': make_alias,
    'ColResize': make_col_resize,
    'RowResize': make_row_resize,
    'Cell': make_cell,
    'VerticalText': make_vertical_text,
}


def main():
    os.makedirs(OUT_128, exist_ok=True)
    composites = []
    for name in EXTRA_10:
        im48 = BUILDERS[name]()
        im48.save(os.path.join(CHARS_48, f'{name}.png'))

        canv = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
        body96 = im48.resize((96, 96), Image.Resampling.NEAREST)
        canv.alpha_composite(body96, (HX, HY))

        sym = Image.open(os.path.join(SYM_DIR, f'{name}.png')).convert('RGBA')
        shx, shy = SYM_HS[name]
        sx, sy = HX - shx, HY - shy
        sym_layer = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
        sym_layer.alpha_composite(sym, (sx, sy))

        p1, p2 = canv.load(), sym_layer.load()
        ov = sum(1 for y in range(CANVAS) for x in range(CANVAS) if p1[x, y][3] > 0 and p2[x, y][3] > 0)
        if ov > 0:
            raise RuntimeError(f'Overlap detected ({ov} px) on {name}!')
        print(f'{name:14s}: sym_pos=({sx:2d},{sy:2d}) sym_sz={sym.size} overlap=0')
        canv.alpha_composite(sym_layer, (0, 0))
        canv.save(os.path.join(OUT_128, f'{name}.png'))
        composites.append((name, canv))

    cols, rows = 5, 2
    cw, ch = 280, 310
    pad = 16
    sheet = Image.new('RGBA', (cols * cw + pad * 2, rows * ch + pad * 2 + 34), (24, 28, 44, 255))
    draw = ImageDraw.Draw(sheet)
    draw.text((pad + 4, 10), 'Gemini-chan +10 Extra Forms - Phase 1 Static Keyframes (2x Zoom + Real 64x64 Preview)', fill=(240, 244, 255, 255))

    for idx, (name, im128) in enumerate(composites):
        r, c = divmod(idx, cols)
        ox = pad + c * cw
        oy = pad + 34 + r * ch
        draw.rectangle([ox + 4, oy + 24, ox + cw - 4, oy + ch - 6], fill=(38, 44, 66, 255), outline=(108, 118, 168, 255))
        draw.text((ox + 10, oy + 5), f'{idx+1}. {name}', fill=(235, 242, 255, 255))

        big = im128.resize((256, 256), Image.Resampling.NEAREST)
        sheet.alpha_composite(big, (ox + 12, oy + 32))

        real64 = im128.resize((64, 64), Image.Resampling.NEAREST)
        rx, ry = ox + cw - 74, oy + 30
        draw.rectangle([rx - 2, ry - 2, rx + 65, ry + 65], fill=(246, 248, 255, 255), outline=(140, 150, 195, 255))
        sheet.alpha_composite(real64, (rx, ry))

    sheet.save(OUT_PREVIEW)
    print('Saved refined Phase 1 Static Overview:', OUT_PREVIEW)


if __name__ == '__main__':
    main()
