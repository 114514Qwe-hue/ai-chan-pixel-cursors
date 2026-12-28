import os
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DRAFTS = os.path.join(ROOT, 'reference', 'deepseek', 'drafts')
SYM_OUT = os.path.join(ROOT, 'project_deepseek', 'sprites', 'symbols_extracted')
os.makedirs(SYM_OUT, exist_ok=True)

OUTLINE = (18, 20, 36, 255)


def is_green(r, g, b):
    return (g > 130 and g - max(r, b) > 48) or (g > 100 and r < 95 and b < 95 and g - r > 35 and g - b > 35)


def snap_color(r, g, b):
    if r < 52 and g < 55 and b < 68:
        return OUTLINE
    if g > max(r, b) + 12 and not (r > 165 and g > 130 and b < 115):
        g = max(r, b)
    return (r, g, b, 255)


def extract_grid_sprite(im, bbox, gw, gh, patch=1):
    x0, y0, x1, y1 = bbox
    bw = x1 - x0 + 1
    bh = y1 - y0 + 1
    px = im.load()
    out = Image.new('RGBA', (gw, gh), (0, 0, 0, 0))
    opx = out.load()

    total_pts = (2 * patch + 1) ** 2
    for gy in range(gh):
        cy = int(round(y0 + (gy + 0.5) * bh / gh))
        for gx in range(gw):
            cx = int(round(x0 + (gx + 0.5) * bw / gw))
            samples = []
            green_cnt = 0
            for dy in range(-patch, patch + 1):
                for dx in range(-patch, patch + 1):
                    sx = min(im.width - 1, max(0, cx + dx))
                    sy = min(im.height - 1, max(0, cy + dy))
                    r, g, b = px[sx, sy][:3]
                    if is_green(r, g, b):
                        green_cnt += 1
                    else:
                        samples.append((r, g, b))
            if green_cnt > total_pts // 2 or not samples:
                continue
            rs = sorted(s[0] for s in samples)
            gs = sorted(s[1] for s in samples)
            bs = sorted(s[2] for s in samples)
            m = len(samples) // 2
            opx[gx, gy] = snap_color(rs[m], gs[m], bs[m])
    return out


def ensure_full_1px_outline(im, color=OUTLINE):
    """Wrap any exposed non-outline edge pixel with a crisp 1px dark outline."""
    w, h = im.size
    out = Image.new('RGBA', (w + 2, h + 2), (0, 0, 0, 0))
    out.paste(im, (1, 1), im)
    px = out.load()
    res = out.copy()
    rpx = res.load()
    for y in range(h + 2):
        for x in range(w + 2):
            if px[x, y][3] == 0:
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w + 2 and 0 <= ny < h + 2:
                        p = px[nx, ny]
                        if p[3] > 0 and p != color:
                            rpx[x, y] = color
                            break
    return trim(res)


def trim(im):
    bb = im.getbbox()
    return im.crop(bb) if bb else im


def draw_ascii(grid, pal, scale=1):
    gh, gw = len(grid), len(grid[0])
    im = Image.new('RGBA', (gw * scale, gh * scale), (0, 0, 0, 0))
    px = im.load()
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch in ('.', ' '):
                continue
            c = pal[ch]
            for dy in range(scale):
                for dx in range(scale):
                    px[x * scale + dx, y * scale + dy] = c
    return im


def main():
    im_dir = Image.open(os.path.join(DRAFTS, 'symbols_directional_raw.jpg')).convert('RGB')
    im_util = Image.open(os.path.join(DRAFTS, 'symbols_utility_raw.jpg')).convert('RGB')

    def extract_dir_clean(im, box, tw, th):
        x0, y0, x1, y1 = box
        nw = max(4, int(round((x1 - x0 + 1) / 5.2)))
        nh = max(4, int(round((y1 - y0 + 1) / 5.2)))
        hi = extract_grid_sprite(im, box, nw, nh, patch=1)
        out = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
        opx = out.load()
        hpx = hi.load()
        for y in range(th):
            y_start = int(y * nh / th)
            y_end = max(y_start + 1, int((y + 1) * nh / th))
            for x in range(tw):
                x_start = int(x * nw / tw)
                x_end = max(x_start + 1, int((x + 1) * nw / tw))
                pts = []
                darks = 0
                brights = []
                for sy in range(y_start, min(nh, y_end)):
                    for sx in range(x_start, min(nw, x_end)):
                        p = hpx[sx, sy]
                        if p[3] > 0:
                            pts.append(p)
                            if p[0] < 40 and p[1] < 40 and p[2] < 55:
                                darks += 1
                            else:
                                brights.append(p)
                if not pts:
                    continue
                if len(pts) * 2 < (x_end - x_start) * (y_end - y_start) and darks == 0:
                    continue
                if brights:
                    rs = sorted(p[0] for p in brights)
                    gs = sorted(p[1] for p in brights)
                    bs = sorted(p[2] for p in brights)
                    m = len(brights) // 2
                    opx[x, y] = (rs[m], gs[m], bs[m], 255)
                elif darks > 0:
                    opx[x, y] = OUTLINE
        return ensure_full_1px_outline(trim(out))

    # Target interior dimensions so after ensure_full_1px_outline they hit crisp 30-32px!
    dir_specs = [
        ('Move',        (52, 52, 363, 363),    30, 30),
        ('Horizontal',  (468, 172, 779, 243),  30, 10),
        ('Vertical',    (1004, 52, 1075, 363), 10, 30),
        ('Diagonal1',   (89, 505, 327, 743),   26, 26),
        ('Diagonal2',   (505, 505, 743, 743),  26, 26),
        ('Alternate',   (983, 494, 1096, 753), 16, 28),
    ]
    syms = {}
    for name, box, tw, th in dir_specs:
        sp = extract_dir_clean(im_dir, box, tw, th)
        syms[name] = sp

    util_specs = [
        ('Busy',        (87, 87, 328, 328),    28, 28, True),
        ('Precision',   (494, 78, 753, 337),   30, 30, True),
        ('Text',        (988, 87, 1091, 328),  12, 28, False),
        ('Handwriting', (87, 503, 328, 744),   28, 28, False),
        ('Pin',         (564, 503, 683, 744),  14, 28, False),
        ('Normal',      (936, 503, 1143, 744), 24, 28, False),
    ]
    for name, box, gw, gh, add_out in util_specs:
        sp = trim(extract_grid_sprite(im_util, box, gw, gh, patch=1))
        if add_out:
            sp = ensure_full_1px_outline(sp)
        syms[name] = sp

    # Build remaining 5 ocean-crystal matching symbols: Help, Working, Person, Link, Unavailable
    pal_extra = {
        'K': OUTLINE,
        'W': (255, 255, 255, 255),
        'w': (210, 228, 248, 255),
        'C': (146, 236, 255, 255),
        'c': (78, 174, 246, 255),
        'B': (44, 96, 204, 255),
        'N': (32, 42, 86, 255),
        'G': (248, 214, 118, 255),
        'g': (198, 146, 56, 255),
        'R': (255, 92, 128, 255),
        'r': (204, 46, 82, 255),
        'P': (255, 192, 212, 255),
    }

    # Help: Normal arrow + slim gold-rimmed ocean-blue '?' badge on right
    q_badge = draw_ascii([
        "..KKKK..",
        ".KGCcGK.",
        "KGK..KCK",
        "KK...KCK",
        "....KCK.",
        "...KCK..",
        "...KK...",
        "...KCK..",
        "...KKK..",
    ], pal_extra, scale=2)
    help_im = Image.new('RGBA', (42, 28), (0, 0, 0, 0))
    help_im.alpha_composite(syms['Normal'], (0, 0))
    help_im.alpha_composite(q_badge, (24, 6))
    syms['Help'] = trim(help_im)

    # Working: Normal arrow + sparkling mini ocean-crystal 4-point star on right
    star_badge = draw_ascii([
        "...K...",
        "..KCK..",
        ".KCWCK.",
        "KCWWWCK",
        ".KCcCK.",
        "..KCK..",
        "...K...",
    ], pal_extra, scale=2)
    work_im = Image.new('RGBA', (40, 28), (0, 0, 0, 0))
    work_im.alpha_composite(syms['Normal'], (0, 0))
    work_im.alpha_composite(star_badge, (24, 8))
    syms['Working'] = trim(work_im)

    # Person: Normal arrow + cute glossy pink-blue heart badge on right
    heart_badge = draw_ascii([
        ".KK.KK.",
        "KPRKPRK",
        "KRRRRRK",
        "KRRrRRK",
        ".KRRRK.",
        "..KRK..",
        "...K...",
    ], pal_extra, scale=2)
    pers_im = Image.new('RGBA', (40, 28), (0, 0, 0, 0))
    pers_im.alpha_composite(syms['Normal'], (0, 0))
    pers_im.alpha_composite(heart_badge, (24, 9))
    syms['Person'] = trim(pers_im)

    # Link: Crisp white maid-glove pointing hand with ocean-blue cuff & ice shading (index fingertip at x=10, y=0)
    syms['Link'] = draw_ascii([
        "....KK........",
        "...KWWK.......",
        "...KWWK.......",
        "...KWWK.......",
        "...KWWKK......",
        "...KWWKWWK....",
        ".KKKWWKWWKK...",
        "KWWKWWKWWKWWK.",
        "KWWKWWWWWWWWK.",
        "KWWWWWWWWWWwK.",
        ".KWWWWWWWWwwK.",
        ".KWWWWWWWWwwK.",
        "..KWWWWWWwwK..",
        "..KccBBBBccK..",
        "..KccGGGGccK..",
        "...KKKKKKKK...",
    ], pal_extra, scale=2)

    # Unavailable: Ultra-regular mathematically symmetric red warning circle + 45-deg slash (30x30)
    syms['Unavailable'] = draw_ascii([
        "....KKKKKKK....",
        "..KKRRRRRRRKK..",
        ".KRPRRRRRRRRRK.",
        ".KPRKKKKKKKRRK.",
        "KRRKRRKK...KRRK",
        "KRRKKRRKK..KRRK",
        "KRRK.KKRRK.KRRK",
        "KRRK..KKRRKKRRK",
        "KRRK...KKRRKRRK",
        "KRRK....KKRRrrK",
        "KrrK.....KKrrrK",
        ".KrrKKKKKKKrrK.",
        ".KrrrRRRRrrrrK.",
        "..KKrrrrrrrKK..",
        "....KKKKKKK....",
    ], pal_extra, scale=2)
    # Wait: make inner diagonal strictly symmetric (center at 7,7; inner radius ~4)
    unav_15 = Image.new('RGBA', (15, 15), (0, 0, 0, 0))
    upx = unav_15.load()
    for y in range(15):
        for x in range(15):
            dx, dy = x - 7.0, y - 7.0
            d = (dx * dx + dy * dy) ** 0.5
            on_ring = 4.5 <= d <= 6.6
            on_slash = (d <= 6.4) and (abs(dx - dy) <= 1.05)
            if on_ring or on_slash:
                if dx + dy < -5.5:
                    upx[x, y] = pal_extra['P']
                elif dy > 3.2:
                    upx[x, y] = pal_extra['r']
                else:
                    upx[x, y] = pal_extra['R']
    # Add crisp 1px dark navy outline on both outside AND inside transparent pixels
    unav_out = unav_15.copy()
    uopx = unav_out.load()
    for y in range(15):
        for x in range(15):
            if upx[x, y][3] == 0:
                for ox, oy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + ox, y + oy
                    if 0 <= nx < 15 and 0 <= ny < 15 and upx[nx, ny][3] > 0:
                        uopx[x, y] = OUTLINE
                        break
    syms['Unavailable'] = unav_out.resize((30, 30), Image.NEAREST)

    all_17 = ['Normal', 'Help', 'Working', 'Busy', 'Precision', 'Text', 'Handwriting',
              'Unavailable', 'Vertical', 'Horizontal', 'Diagonal1', 'Diagonal2',
              'Move', 'Alternate', 'Link', 'Person', 'Pin']
    for n in all_17:
        syms[n].save(os.path.join(SYM_OUT, f'{n}.png'))
        print(f'SYM {n:12s}: {syms[n].size}')

    # Build 3x6 visual verification sheet (3x zoom)
    cols, rows = 6, 3
    cw, ch = 152, 152
    sheet = Image.new('RGBA', (cols * cw + 16, rows * ch + 16), (26, 28, 44, 255))
    draw = ImageDraw.Draw(sheet)
    for idx, n in enumerate(all_17):
        sp = syms[n]
        r, c = divmod(idx, cols)
        ox, oy = 8 + c * cw, 8 + r * ch
        draw.rectangle([ox + 4, oy + 22, ox + cw - 4, oy + ch - 4], fill=(38, 42, 64, 255), outline=(92, 98, 142, 255))
        draw.text((ox + 8, oy + 5), f'{n} ({sp.width}x{sp.height})', fill=(235, 240, 255, 255))
        up = sp.resize((sp.width * 3, sp.height * 3), Image.NEAREST)
        px_x = ox + 4 + (cw - 8 - up.width) // 2
        px_y = oy + 22 + (ch - 26 - up.height) // 2
        sheet.paste(up, (px_x, px_y), up)
    sheet.save(os.path.join(SYM_OUT, '_all17_symbols_check.png'))
    print('Saved _all17_symbols_check.png')


if __name__ == '__main__':
    main()
