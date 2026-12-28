"""
Build 10 crisp 2x2-aligned pixel-art symbols for the Gemini-chan +10 Extra Cursor Pack:
  ZoomIn, ZoomOut, PanLeft, PanRight, Copy, Alias, ColResize, RowResize, Cell, VerticalText.

Every symbol uses integer scale=2 so 128x128 -> 64x64 Nearest-Neighbor downscaling
preserves 100% unbroken outlines and zero blur.
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SYM_DIR = os.path.join(ROOT, 'project', 'sprites', 'symbols_extracted')
OUT_PREVIEW = os.path.join(ROOT, 'project', 'sprites', '_qc_extra10_symbols.png')

PAL = {
    'K': (18, 15, 26, 255),      # #120f1a outline
    'W': (255, 255, 255, 255),   # #ffffff pure white highlight
    '1': (214, 218, 255, 255),   # #d6daff ice lavender light
    '2': (162, 166, 244, 255),   # #a2a6f4 periwinkle mid
    '3': (124, 120, 212, 255),   # #7c78d4 lavender shade
    'P': (210, 160, 255, 255),   # #d2a0ff pink-violet crystal
    'C': (118, 212, 255, 255),   # #76d4ff crystal cyan
    'c': (216, 244, 255, 255),   # #d8f4ff pale cyan lens
    'G': (248, 216, 102, 255),   # #f8d866 gold rim bright
    'g': (212, 152, 48, 255),    # #d49830 gold rim shade
    'E': (86, 232, 166, 255),    # #56e8a6 crisp mint-green (+) badge
    'e': (42, 168, 118, 255),    # #2aa876 mint shade
}


def grid_to_img(grid, scale=2):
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


# 1. ZoomIn (15x15 -> 30x30, hotspot at lens center (5,5)*2 = (11,11))
# Gold-rimmed round crystal magnifying glass with crystal-clear '+' inside + diagonal handle
ZOOM_IN_GRID = [
    "...KKKKKK......",
    "..KGGGGGGK.....",
    ".KGcWccK2GK....",
    "KGcWccK2K2GK...",
    "KGcccKKKccGK...",
    "KGcKK222KKGK...",
    "KGcccKKK2cGK...",
    "KGc2ccK22cGK...",
    ".KG22cK22GK....",
    "..KGGgGGgKK....",
    "...KKKKKKgGK...",
    ".........KgGK..",
    "..........KgGK.",
    "...........KggK",
    "............KK.",
]

# Re-design ZoomIn & ZoomOut with razor-clear, high-contrast centered '+' and '-' on pale crystal glass!
ZOOM_IN_GRID = [
    "...KKKKKK......",
    "..KGGGGGGK.....",
    ".KGcWccccGK....",
    "KGcWccKcccGK...",
    "KGccccKcccGK...",
    "KGccKKKKK2GK...",
    "KGccccK222GK...",
    "KGc2ccK222GK...",
    ".KG222222GK....",
    "..KGGgGGgKK....",
    "...KKKKKKgGK...",
    ".........KgGK..",
    "..........KgGK.",
    "...........KggK",
    "............KK.",
]

# 2. ZoomOut (15x15 -> 30x30, hotspot=(11,11))
ZOOM_OUT_GRID = [
    "...KKKKKK......",
    "..KGGGGGGK.....",
    ".KGcWccccGK....",
    "KGcWccccccGK...",
    "KGccccccccGK...",
    "KGccKKKKK2GK...",
    "KGcccc2222GK...",
    "KGc2222222GK...",
    ".KG222222GK....",
    "..KGGgGGgKK....",
    "...KKKKKKgGK...",
    ".........KgGK..",
    "..........KgGK.",
    "...........KggK",
    "............KK.",
]

# 3. PanLeft (15x11 -> 30x22, hotspot at right orb center (11,5)*2 = (23,11))
# Crisp leftward crystal arrow + round glowing crystal anchor orb (sibling of PanUp/PanDown!)
PAN_LEFT_GRID = [
    "....KK.........",
    "...K12K........",
    "..KW12K........",
    ".KW112K....KKK.",
    "KW1112KKKKKWW2K",
    "K111122222KW12K",
    "KW1223KKKKK123K",
    ".KW223K....KKK.",
    "..K233K........",
    "...K33K........",
    "....KK.........",
]

# 4. PanRight (15x11 -> 30x22, hotspot at left orb center (3,5)*2 = (7,11))
PAN_RIGHT_GRID = [
    ".........KK....",
    "........K21K...",
    "........K21WK..",
    ".KKK....K211WK.",
    "K2WWKKKKK2111WK",
    "K21WK222221111K",
    "K321KKKKK3221WK",
    ".KKK....K322WK.",
    "........K332K..",
    "........K33K...",
    ".........KK....",
]

# 5. Copy (16x16 -> 32x32, hotspot at arrow tip (1,1)*2 = (2,2))
# Crisp Gemini crystal pointer arrow + vivid mint-green '+' badge at lower-right
COPY_GRID = [
    "KK..............",
    "K1K.............",
    "KW1K............",
    "KW11K...........",
    "KW112K..........",
    "KW1122K.........",
    "KW11223K........",
    "KW112233K.......",
    "KW112KKKK.KKKK..",
    "KW1K2K...KEEEK..",
    "K1K.K2K..KEWEEKK",
    "KK..K23KKKWWWEK.",
    ".....K3KKEWWWWK.",
    "......KK.KEWEEKK",
    ".........KEEEK..",
    "..........KKKK..",
]

# Clean symmetrical 7x7 '+' badge for Copy (16x16 -> 32x32)
COPY_GRID = [
    "KK..............",
    "K1K.............",
    "KW1K............",
    "KW11K...........",
    "KW112K..........",
    "KW1122K.........",
    "KW11223K........",
    "KW112233K.......",
    "KW112KKKK.KKKKK.",
    "KW1K2K...KEEWEEK",
    "K1K.K2K..KEWWWEK",
    "KK..K23K.KEEWEEK",
    ".....K3K.KeeeeeK",
    "......KK..KKKKK.",
    "................",
    "................",
]

# Cleaner Alias badge: crisp lavender-white square with high-contrast curved shortcut arrow
ALIAS_GRID = [
    "KK..............",
    "K1K.............",
    "KW1K............",
    "KW11K...........",
    "KW112K..........",
    "KW1122K.........",
    "KW11223K........",
    "KW112233K.......",
    "KW112KKKK.KKKKKK",
    "KW1K2K...KWWKKWK",
    "K1K.K2K..KWKKKWK",
    "KK..K23K.KW1K1WK",
    ".....K3K.K1K111K",
    "......KK.K11122K",
    "..........KKKKKK",
    "................",
]

# 7. ColResize (17x13 -> 34x26, hotspot at center (8,6)*2 = (17,13))
# Twin vertical crystal divider bars + sharp left/right arrows
COL_RESIZE_GRID = [
    "......KK.KK......",
    "......K1K1K......",
    "....KKK1K1KKK....",
    "...K1KK1K1KK2K...",
    "..KW1KK1K1KK23K..",
    ".KW11KK1K1KK233K.",
    "KW1111K1K1K22333K",
    ".KW11KK1K1KK233K.",
    "..K21KK1K1KK33K..",
    "...K2KK1K1KK3K...",
    "....KKK2K2KKK....",
    "......K2K2K......",
    "......KK.KK......",
]

# 8. RowResize (13x17 -> 26x34, hotspot at center (6,8)*2 = (13,17))
# Twin horizontal crystal divider bars + sharp up/down arrows
ROW_RESIZE_GRID = [
    "......K......",
    ".....KWK.....",
    "....KW12K....",
    "...KW1123K...",
    "..KW111233K..",
    "..KKKK1KKKK..",
    "KKKKKK1KKKKKK",
    "K11111111112K",
    "KKKKKKKKKKKKK",
    "K11111122222K",
    "KKKKKK2KKKKKK",
    "..KKKK2KKKK..",
    "..K1222333K..",
    "...K22333K...",
    "....K233K....",
    ".....K3K.....",
    "......K......",
]

# 9. Cell (13x13 -> 26x26, hotspot at center (6,6)*2 = (13,13))
# Crisp high-contrast spreadsheet thick crystal cross (with gold center glint)
CELL_GRID = [
    "....KKKKK....",
    "....KWW1K....",
    "....KW12K....",
    "....KW12K....",
    "KKKKKW12KKKKK",
    "KWWW11G11122K",
    "KW111GGG2223K",
    "K12222G22333K",
    "KKKKK223KKKKK",
    "....K223K....",
    "....K233K....",
    "....K333K....",
    "....KKKKK....",
]

# 10. VerticalText (15x9 -> 30x18, hotspot at center (7,4)*2 = (15,9))
# Horizontal crystal I-beam (exact sister of Text.png rotated 90 degrees with gold end caps!)
VERTICAL_TEXT_GRID = [
    "KKK.........KKK",
    "KGGK.......KGGK",
    ".KgGK.....KGgK.",
    "..KgGKKKKKGgK..",
    "..K1111W1222K..",
    "..KgGKKKKKGgK..",
    ".KgGK.....KGgK.",
    "KggK.......KggK",
    "KKK.........KKK",
]

SPECS = [
    ('ZoomIn', ZOOM_IN_GRID, (11, 11)),
    ('ZoomOut', ZOOM_OUT_GRID, (11, 11)),
    ('PanLeft', PAN_LEFT_GRID, (23, 11)),
    ('PanRight', PAN_RIGHT_GRID, (7, 11)),
    ('Copy', COPY_GRID, (2, 2)),
    ('Alias', ALIAS_GRID, (2, 2)),
    ('ColResize', COL_RESIZE_GRID, (17, 13)),
    ('RowResize', ROW_RESIZE_GRID, (13, 17)),
    ('Cell', CELL_GRID, (13, 13)),
    ('VerticalText', VERTICAL_TEXT_GRID, (15, 9)),
]


def main():
    os.makedirs(SYM_DIR, exist_ok=True)
    imgs = []
    for name, grid, hs in SPECS:
        im = grid_to_img(grid, scale=2)
        out_path = os.path.join(SYM_DIR, f'{name}.png')
        im.save(out_path)
        imgs.append((name, im, hs))
        print(f'Saved {name}.png: size={im.size}, hs={hs}')

    # Build 5x2 QC preview showing BOTH 4x zoomed AND 64-scale (1:1 nearest half) side by side
    cols, rows = 5, 2
    cw, ch = 180, 190
    pad = 16
    sheet = Image.new('RGBA', (cols * cw + pad * 2, rows * ch + pad * 2), (26, 30, 48, 255))
    draw = ImageDraw.Draw(sheet)
    for idx, (name, im, hs) in enumerate(imgs):
        r, c = divmod(idx, cols)
        ox = pad + c * cw
        oy = pad + r * ch
        draw.rectangle([ox + 4, oy + 24, ox + cw - 4, oy + ch - 6], fill=(42, 48, 72, 255), outline=(96, 106, 152, 255))
        draw.text((ox + 10, oy + 6), f'{name} ({im.width}x{im.height})', fill=(235, 240, 255, 255))
        big = im.resize((im.width * 4, im.height * 4), Image.Resampling.NEAREST)
        bx = ox + (cw - big.width) // 2
        by = oy + 24 + (ch - 30 - big.height) // 2
        sheet.alpha_composite(big, (bx, by))
    sheet.save(OUT_PREVIEW)
    print('Saved QC preview:', OUT_PREVIEW)


if __name__ == '__main__':
    main()
