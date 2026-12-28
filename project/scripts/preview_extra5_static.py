import os
import subprocess
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LIBRE = os.path.join(ROOT, 'tools', 'libresprite', 'libresprite.exe')
PALETTE_GPL = r'.\project\config\gemini_palette.gpl'
NORMAL_SRC = r'.\project\sprites\Normal_Gemini_v2_48x48.png'
BUILD_JS = os.path.join(ROOT, 'project', 'scripts', 'build_extra5_static_libresprite.js')
CHARS_48 = os.path.join(ROOT, 'project', 'sprites', 'chars_48')
SYM_DIR = os.path.join(ROOT, 'project', 'sprites', 'symbols_extracted')

CANVAS = 128
HX, HY = 32, 32

# Exact hotspot of each new symbol inside its own image (aligned to (32, 32) on 128x128 canvas)
EXTRA_SYM_HS = {
    'PanCenter': (10, 13),
    'PanUp':     (6, 17),
    'PanDown':   (6, 3),
    'Grab':      (15, 16),
    'Grabbing':  (14, 13),
}

TARGETS = [
    'PanCenter', 'Grab', 'Grabbing',
    'PanUp_0', 'PanUp_90', 'PanUp_180', 'PanUp_270',
    'PanDown_0', 'PanDown_90', 'PanDown_180', 'PanDown_270',
]


def render_static_48(target_name):
    with open(BUILD_JS, 'r', encoding='utf-8') as f:
        js_body = f.read()
    tmp_abs = os.path.join(ROOT, 'project', 'scripts', f'_tmp_s_{target_name}.js')
    tmp_rel = rf'.\project\scripts\_tmp_s_{target_name}.js'
    out_rel = rf'.\project\sprites\chars_48\{target_name}.png'
    with open(tmp_abs, 'w', encoding='utf-8') as f:
        f.write(f'const TARGET_FORM = "{target_name}";\n' + js_body)
    try:
        subprocess.run(
            [LIBRE, '-b', '--palette', PALETTE_GPL, NORMAL_SRC, '--script', tmp_rel, '--save-as', out_rel],
            cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True
        )
    finally:
        if os.path.exists(tmp_abs):
            os.remove(tmp_abs)


def draw_air_breakthrough_fx(canvas, mode='up'):
    """Draw crisp anime pixel-art white air-breakthrough shockwave & speed lines around floating Gemini-chan!
    Strictly stays clear of top-left symbol zone (x<=46, y<=46) so hotspot stays 100% crisp and overlap=0."""
    px = canvas.load()
    W_PURE = (255, 255, 255, 255)
    W_ICE  = (224, 238, 255, 230)
    W_SOFT = (188, 210, 255, 175)
    C_STAR = (255, 245, 190, 230)

    def dot2(x, y, c):
        # 2x2 crisp pixel block aligned to 2x grid for unified pixel density
        for dy in (0, 1):
            for dx in (0, 1):
                xx, yy = x + dx, y + dy
                if 0 <= xx < 128 and 0 <= yy < 128:
                    # Do not paint over opaque character or symbol pixels unless semi-overlay
                    if px[xx, yy][3] == 0:
                        px[xx, yy] = c

    if mode == 'up':
        # 1) Iconic supersonic white air-breakthrough shockwave cone right over her head (y=46..66, x=56..118)
        arc_pts = [
            # Bright supersonic leading edge
            (84, 46, W_PURE), (86, 46, W_PURE), (88, 46, W_PURE), (90, 46, W_PURE),
            (78, 48, W_PURE), (80, 48, W_PURE), (82, 48, W_PURE), (84, 48, W_PURE), (86, 48, W_PURE), (88, 48, W_PURE), (90, 48, W_PURE), (92, 48, W_PURE), (94, 48, W_PURE), (96, 48, W_PURE),
            (72, 50, W_PURE), (74, 50, W_PURE), (76, 50, W_PURE), (78, 50, W_ICE),  (96, 50, W_ICE),  (98, 50, W_PURE), (100, 50, W_PURE), (102, 50, W_PURE),
            (66, 52, W_PURE), (68, 52, W_PURE), (70, 52, W_ICE),  (104, 52, W_ICE), (106, 52, W_PURE), (108, 52, W_PURE),
            (62, 54, W_ICE),  (64, 54, W_PURE), (110, 54, W_PURE), (112, 54, W_ICE),
            (58, 56, W_SOFT), (60, 56, W_ICE),  (114, 56, W_ICE),  (116, 56, W_SOFT),
            (56, 58, W_SOFT), (118, 58, W_SOFT),
            # Secondary inner sonic vapor ring
            (80, 52, W_ICE), (82, 52, W_PURE), (92, 52, W_PURE), (94, 52, W_ICE),
            (74, 54, W_SOFT), (76, 54, W_ICE), (98, 54, W_ICE), (100, 54, W_SOFT),
        ]
        for x, y, c in arc_pts:
            dot2(x, y, c)

        # 2) Crisp white vertical air-stream speed lines rushing downward past left & right sides
        streaks = [
            (48, 64, 30),
            (52, 78, 30),
            (44, 92, 20),
            (122, 62, 32),
            (126, 78, 30),
            (118, 100, 20),
            (68, 116, 10),
            (104, 114, 12),
        ]
        for sx, sy, slen in streaks:
            for k in range(0, slen, 2):
                c = W_PURE if k < slen * 0.45 else (W_ICE if k < slen * 0.78 else W_SOFT)
                dot2(sx, sy + k, c)

    elif mode == 'down':
        # Light swirling dizzy air arcs & tiny twinkling dizzy stars (distinct from PanUp's breakthrough shockwave!)
        swirls = [
            # Left swirl arc
            (52, 72, W_ICE), (50, 76, W_PURE), (50, 80, W_PURE), (52, 84, W_ICE), (54, 88, W_SOFT),
            # Right swirl arc
            (120, 74, W_ICE), (122, 78, W_PURE), (122, 82, W_PURE), (120, 86, W_ICE), (118, 90, W_SOFT),
            # Bottom fall wind lines
            (66, 120, W_SOFT), (66, 116, W_ICE),
            (108, 120, W_SOFT), (108, 116, W_ICE),
        ]
        for x, y, c in swirls:
            dot2(x, y, c)
        # Cute little dizzy orbiting mini-stars above head
        for (sx, sy) in [(66, 56), (108, 58)]:
            dot2(sx, sy, W_PURE)
            dot2(sx - 2, sy, C_STAR)
            dot2(sx + 2, sy, C_STAR)
            dot2(sx, sy - 2, C_STAR)
            dot2(sx, sy + 2, C_STAR)


def compose_128(char_file, sym_name, fx_mode=None):
    canvas = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
    ch48 = Image.open(os.path.join(CHARS_48, f'{char_file}.png')).convert('RGBA')
    ch96 = ch48.resize((96, 96), Image.Resampling.NEAREST)
    canvas.alpha_composite(ch96, (32, 32))

    if fx_mode:
        draw_air_breakthrough_fx(canvas, mode=fx_mode)

    sym = Image.open(os.path.join(SYM_DIR, f'{sym_name}.png')).convert('RGBA')
    shx, shy = EXTRA_SYM_HS[sym_name]
    sx, sy = HX - shx, HY - shy

    # Check pixel overlap strictly!
    cpx = canvas.load()
    spx = sym.load()
    overlap = 0
    for y in range(sym.height):
        for x in range(sym.width):
            if spx[x, y][3] > 0:
                tx, ty = sx + x, sy + y
                if 0 <= tx < CANVAS and 0 <= ty < CANVAS and cpx[tx, ty][3] > 0:
                    overlap += 1
    canvas.alpha_composite(sym, (sx, sy))
    return canvas, overlap


def main():
    for t in TARGETS:
        render_static_48(t)
        print('Rendered 48x48:', t)

    # 1. Build 128x128 Full Composition Overview (with Ref Normal & Ref Link for direct alignment check!)
    ref_normal = Image.open(os.path.join(ROOT, 'project', 'sprites', 'final_128_frames', 'Normal', 'Normal_00.png')).convert('RGBA')
    ref_link = Image.open(os.path.join(ROOT, 'project', 'sprites', 'final_128_frames', 'Link', 'Link_00.png')).convert('RGBA')

    items = [
        ('Ref: Normal', ref_normal, 0),
        ('Ref: Link', ref_link, 0),
    ]
    for label, cfile, sname, fx in [
        ('1. PanCenter (Hold Breath)', 'PanCenter', 'PanCenter', None),
        ('2. PanUp 0deg (Dash+AirFX)', 'PanUp_0', 'PanUp', 'up'),
        ('3. PanDown 0deg (Dizzy @_@)', 'PanDown_0', 'PanDown', 'down'),
        ('4. Grab (Playful Wave)', 'Grab', 'Grab', None),
        ('5. Grabbing (Squash Grip)', 'Grabbing', 'Grabbing', None),
    ]:
        im128, ov = compose_128(cfile, sname, fx)
        print(f'Composed {label}: overlap={ov}')
        items.append((label, im128, ov))

    zoom = 2
    cell_w, cell_h = 276, 300
    cols = 4
    rows = 2
    sheet = Image.new('RGBA', (cols * cell_w + 24, rows * cell_h + 24), (24, 28, 44, 255))
    draw = ImageDraw.Draw(sheet)
    for idx, (label, im128, ov) in enumerate(items):
        r, c = divmod(idx, cols)
        ox = 12 + c * cell_w
        oy = 12 + r * cell_h
        draw.rectangle([ox + 4, oy + 26, ox + cell_w - 4, oy + cell_h - 4], fill=(38, 44, 68, 255), outline=(88, 98, 138, 255))
        draw.text((ox + 10, oy + 6), f'{label}', fill=(235, 240, 255, 255))
        big = im128.resize((128 * zoom, 128 * zoom), Image.Resampling.NEAREST)
        bx = ox + (cell_w - 128 * zoom) // 2
        by = oy + 26 + (cell_h - 30 - 128 * zoom) // 2
        sheet.alpha_composite(big, (bx, by))
        # Subtle hotspot crosshair mark at (32*zoom, 32*zoom) in corner margin for QC
        hx, hy = bx + HX * zoom, by + HY * zoom
        draw.line([(hx - 5, hy), (hx - 2, hy)], fill=(255, 110, 140, 200))
        draw.line([(hx + 2, hy), (hx + 5, hy)], fill=(255, 110, 140, 200))
        draw.line([(hx, hy - 5), (hx, hy - 2)], fill=(255, 110, 140, 200))
        draw.line([(hx, hy + 2), (hx, hy + 5)], fill=(255, 110, 140, 200))

    out1 = os.path.join(ROOT, 'project', 'sprites', 'Extra5_Static_Overview.png')
    sheet.save(out1)
    print('Saved:', out1)

    # 2. Build 360-Degree 4-Angle Turnaround QC Sheet (0, 90, 180 Back, 270 for PanUp & PanDown)
    t_rows = [
        [('PanUp 0° Front (Dash)', 'PanUp_0', 'PanUp', 'up'),
         ('PanUp 90° Right Profile', 'PanUp_90', 'PanUp', 'up'),
         ('PanUp 180° TRUE BACK', 'PanUp_180', 'PanUp', 'up'),
         ('PanUp 270° Left Profile', 'PanUp_270', 'PanUp', 'up')],
        [('PanDown 0° Front (@_@)', 'PanDown_0', 'PanDown', 'down'),
         ('PanDown 90° Right Profile', 'PanDown_90', 'PanDown', 'down'),
         ('PanDown 180° TRUE BACK', 'PanDown_180', 'PanDown', 'down'),
         ('PanDown 270° Left Profile', 'PanDown_270', 'PanDown', 'down')],
    ]
    tsheet = Image.new('RGBA', (4 * cell_w + 24, 2 * cell_h + 24), (24, 28, 44, 255))
    tdraw = ImageDraw.Draw(tsheet)
    for r, row_items in enumerate(t_rows):
        for c, (label, cfile, sname, fx) in enumerate(row_items):
            im128, ov = compose_128(cfile, sname, fx)
            ox = 12 + c * cell_w
            oy = 12 + r * cell_h
            tdraw.rectangle([ox + 4, oy + 26, ox + cell_w - 4, oy + cell_h - 4], fill=(38, 44, 68, 255), outline=(88, 98, 138, 255))
            tdraw.text((ox + 10, oy + 6), label, fill=(235, 240, 255, 255))
            big = im128.resize((128 * zoom, 128 * zoom), Image.Resampling.NEAREST)
            bx = ox + (cell_w - 128 * zoom) // 2
            by = oy + 26 + (cell_h - 30 - 128 * zoom) // 2
            tsheet.alpha_composite(big, (bx, by))

    out2 = os.path.join(ROOT, 'project', 'sprites', 'Extra5_Turnaround_4Views.png')
    tsheet.save(out2)
    print('Saved:', out2)


if __name__ == '__main__':
    main()
