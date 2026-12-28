import os
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SYM_DIR = os.path.join(ROOT, 'project', 'sprites', 'symbols_extracted')
OUT_PREVIEW = os.path.join(ROOT, 'project', 'sprites', '_qc_extra5_symbols.png')

# Exact Gemini palette matching Link.png & Vertical.png
PAL = {
    'K': (18, 15, 26, 255),      # #120f1a outline
    'W': (255, 255, 255, 255),   # #ffffff pure white highlight
    '1': (214, 218, 255, 255),   # #d6daff ice lavender light
    '2': (162, 166, 244, 255),   # #a2a6f4 periwinkle mid
    '3': (124, 120, 212, 255),   # #7c78d4 lavender shade
    'P': (210, 160, 255, 255),   # #d2a0ff pink-violet crystal accent
    'G': (248, 216, 102, 255),   # #f8d866 gold star glint
}


def grid_to_img(grid, scale=1):
    h = len(grid)
    w = max(len(r) for r in grid)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    px = im.load()
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch in PAL:
                px[x, y] = PAL[ch]
    if scale > 1:
        im = im.resize((w * scale, h * scale), Image.Resampling.NEAREST)
    return im


# 1. PanCenter (20x26 native 128-canvas pixels, hotspot=(10, 13))
# Mathematically round symmetrical Gemini crystal ring (18x18) + crisp 6x6 round core + top/bottom mini arrows!
PAN_CENTER_GRID = [
    ".........KK.........",
    "........KWWK........",
    ".......KW123K.......",
    "......KW11223K......",
    ".....KKKK12KKKK.....",
    "......KKW122KK......",
    "....KKW1122332KK....",
    "...KW11KKKKKK232K...",
    "..KW1KK......KK23K..",
    "..K1K....KK....K2K..",
    ".KW1K...KWWK...K23K.",
    ".K11K..KWW12K..K22K.",
    ".K12K..KW123K..K32K.",
    ".K12K..KW123K..K32K.",
    ".K22K..K1223K..K32K.",
    ".K22K...K23K...K33K.",
    "..K2K....KK....K3K..",
    "..K23KK......KK33K..",
    "...K232KKKKKK333K...",
    "....KK23333332KK....",
    "......KK2232KK......",
    ".....KKKK23KKKK.....",
    "......KW12233K......",
    ".......KW123K.......",
    "........K23K........",
    ".........KK.........",
]

# 2. PanUp (12x21 native 128-canvas pixels, hotspot=(6, 17))
# Exact sister of Vertical.png top arrow + glowing 6x6 round crystal orb below
PAN_UP_GRID = [
    ".....KK.....",
    "....K12K....",
    "...K2123K...",
    "...KW122K...",
    "..KW11232K..",
    ".KW1112332K.",
    "KKKKK12KKKKK",
    "....K12K....",
    "....K12K....",
    "....K12K....",
    "....K12K....",
    "....K12K....",
    "....K12K....",
    "....K12K....",
    "....KKKK....",
    "...KW122K...",
    "..KWW1223K..",
    "..KW11223K..",
    "..K112233K..",
    "...K2233K...",
    "....KKKK....",
]

# 3. PanDown (12x21 native 128-canvas pixels, hotspot=(6, 3))
# Exact vertical mirror of PanUp: glowing 6x6 round orb above + Vertical-style crisp down arrow
PAN_DOWN_GRID = [
    "....KKKK....",
    "...KW122K...",
    "..KWW1223K..",
    "..KW11223K..",
    "..K112233K..",
    "...K2233K...",
    "....KKKK....",
    "....K12K....",
    "....K12K....",
    "....K12K....",
    "....K12K....",
    "....K12K....",
    "....K12K....",
    "....K12K....",
    "KKKKK12KKKKK",
    ".KW1112332K.",
    "..KW11232K..",
    "...KW122K...",
    "...K2123K...",
    "....K12K....",
    ".....KK.....",
]

# 4. Grab (15x16 base pixel grid -> 2x to 30x32, exact sibling of Link.png 14x16 white glove!)
# Natural open 5-finger palm, hotspot at palm center (7, 8) -> (15, 16) at 2x
GRAB_GRID = [
    "......KK.KK....",
    "....KKWWKWWK...",
    "...KWWKWWKWWKK.",
    "...KWWKWWKWWKWK",
    "...KWWKWWKWWKWK",
    ".KKKWWKWWKWWKWK",
    "KWWKWWKWWKWWKWK",
    "KWWKWWWWWWWWWWK",
    ".KWW1WWWWWWWW1K",
    ".KW111WWWWWW11K",
    "..KW1111111112K",
    "..K1111111112K.",
    "...K111111122K.",
    "...K11111122K..",
    "....K222222K...",
    ".....KKKKKK....",
]

# 5. Grabbing (14x13 base pixel grid -> 2x to 28x26, exact sibling of Grab & Link white glove!)
# Crisp clenched fist: 4 curled knuckles tucked tight + clear tucked thumb
GRABBING_GRID = [
    "..............",
    "...KK.KK.KK...",
    "..KWWKWWKWWKK.",
    "..KWWKWWKWWKWK",
    ".KK11K11K11K1K",
    "KWWKKKKKKKKK1K",
    "KW11111111111K",
    "KW11111111112K",
    ".KW111111112K.",
    "..K111111122K.",
    "..K11111122K..",
    "...K222222K...",
    "....KKKKKK....",
]


def main():
    specs = [
        ('PanCenter', PAN_CENTER_GRID, 1),
        ('PanUp', PAN_UP_GRID, 1),
        ('PanDown', PAN_DOWN_GRID, 1),
        ('Grab', GRAB_GRID, 2),
        ('Grabbing', GRABBING_GRID, 2),
    ]
    imgs = {}
    for name, grid, scale in specs:
        im = grid_to_img(grid, scale=scale)
        out_path = os.path.join(SYM_DIR, f'{name}.png')
        im.save(out_path)
        imgs[name] = im
        print(f'Saved {name}.png: {im.size}')

    # Side-by-side QC comparison against existing Link, Vertical, Move
    link_full = Image.open(os.path.join(ROOT, 'project', 'sprites', 'chars_48', 'Link.png')).convert('RGBA')
    link_sym = link_full.crop((0, 0, 14, 16)).resize((28, 32), Image.Resampling.NEAREST)
    vert_sym = Image.open(os.path.join(SYM_DIR, 'Vertical.png')).convert('RGBA')
    move_sym = Image.open(os.path.join(SYM_DIR, 'Move.png')).convert('RGBA')

    items = [
        ('Ref: Link', link_sym),
        ('New: Grab', imgs['Grab']),
        ('New: Grabbing', imgs['Grabbing']),
        ('Ref: Vertical', vert_sym),
        ('Ref: Move', move_sym),
        ('New: PanCenter', imgs['PanCenter']),
        ('New: PanUp', imgs['PanUp']),
        ('New: PanDown', imgs['PanDown']),
    ]

    zoom = 5
    cell = 200
    pad = 16
    W = len(items) * cell + pad * 2
    H = cell + 46
    canvas = Image.new('RGBA', (W, H), (30, 34, 52, 255))
    draw = ImageDraw.Draw(canvas)
    for i, (label, im) in enumerate(items):
        cx = pad + i * cell
        draw.rectangle([cx + 4, 28, cx + cell - 4, 28 + cell - 8], fill=(42, 48, 72, 255), outline=(92, 100, 140, 255))
        draw.text((cx + 10, 8), label, fill=(235, 240, 255, 255))
        big = im.resize((im.width * zoom, im.height * zoom), Image.Resampling.NEAREST)
        bx = cx + (cell - big.width) // 2
        by = 28 + (cell - 8 - big.height) // 2
        canvas.alpha_composite(big, (bx, by))

    canvas.save(OUT_PREVIEW)
    print('Saved QC preview:', OUT_PREVIEW)


if __name__ == '__main__':
    main()
