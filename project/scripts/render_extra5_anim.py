import os
import sys
import math
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LIBRE = os.path.join(ROOT, 'tools', 'libresprite', 'libresprite.exe')
PALETTE_GPL = r'.\project\config\gemini_palette.gpl'
ANIM_JS = os.path.join(ROOT, 'project', 'scripts', 'animate_extra5_libresprite.js')
CHARS_48 = os.path.join(ROOT, 'project', 'sprites', 'chars_48')
CHARS_FRAMES = os.path.join(ROOT, 'project', 'sprites', 'chars_frames')
SYM_DIR = os.path.join(ROOT, 'project', 'sprites', 'symbols_extracted')
FINAL_ROOT = os.path.join(ROOT, 'project', 'sprites', 'final_128_frames')

EXTRA_5 = ['PanCenter', 'PanUp', 'PanDown', 'Grab', 'Grabbing']
CANVAS = 128
HX, HY = 32, 32

EXTRA_SYM_HS = {
    'PanCenter': (10, 13),
    'PanUp':     (6, 17),
    'PanDown':   (6, 3),
    'Grab':      (15, 16),
    'Grabbing':  (14, 13),
}


def render_one_frame(name, fi, js_body):
    pad = f'{fi:02d}'
    tmp_abs = os.path.join(ROOT, 'project', 'scripts', f'_tmp_ex_{name}_{pad}.js')
    tmp_rel = rf'.\project\scripts\_tmp_ex_{name}_{pad}.js'
    # Input image for PanCenter/Grab/Grabbing is their approved static 48x48; for PanUp/PanDown any 48x48 base works
    src_name = name if name in ('PanCenter', 'Grab', 'Grabbing') else 'Normal'
    rel_in = rf'.\project\sprites\chars_48\{src_name}.png'
    out_dir = os.path.join(CHARS_FRAMES, name)
    os.makedirs(out_dir, exist_ok=True)
    rel_out = rf'.\project\sprites\chars_frames\{name}\{name}_{pad}.png'

    with open(tmp_abs, 'w', encoding='utf-8') as f:
        f.write(f'const EXTRA_NAME = "{name}"; const FRAME_INDEX = {fi};\n' + js_body)
    try:
        subprocess.run(
            [LIBRE, '-b', '--palette', PALETTE_GPL, rel_in, '--script', tmp_rel, '--save-as', rel_out],
            cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True
        )
    finally:
        if os.path.exists(tmp_abs):
            os.remove(tmp_abs)
    return (name, fi)


def animate_extra_symbol(sym_im, name, f):
    """Crisp crystal shimmer & pulse on the 5 extra symbols; dark outline & hotspot stay 100% static."""
    im = sym_im.copy().convert('RGBA')
    w, h = im.size
    px = im.load()
    cx, cy = (w - 1) / 2.0, (h - 1) / 2.0

    def boost(r, g, b, amt):
        return (min(255, int(r + (255 - r) * amt)),
                min(255, int(g + (255 - g) * amt)),
                min(255, int(b + (255 - b) * amt)), 255)

    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0 or (r < 45 and g < 45 and b < 55):
                continue
            if name == 'PanCenter':
                # Breathing crystal glow on center orb + gentle pulse on top/bottom tips
                dist = math.hypot(x - cx, y - cy)
                pulse = 0.5 + 0.5 * math.sin((f / 6.0) * 2 * math.pi)
                if dist <= 3.6:
                    px[x, y] = boost(r, g, b, 0.50 * pulse)
                elif y <= 4 or y >= h - 5:
                    px[x, y] = boost(r, g, b, 0.35 * (1.0 - pulse))
            elif name == 'PanUp':
                # Upward crystal wave rushing from bottom orb to top tip
                pos = (h - 2) - (f / 12.0) * (h - 2)
                if abs(y - pos) <= 2.4:
                    px[x, y] = boost(r, g, b, 0.55)
            elif name == 'PanDown':
                # Downward crystal wave rushing from top orb to bottom tip
                pos = 1 + (f / 12.0) * (h - 2)
                if abs(y - pos) <= 2.4:
                    px[x, y] = boost(r, g, b, 0.55)
            elif name in ('Grab', 'Grabbing'):
                # Subtle ice-blue sheen sweeping across glove palm
                pos = 2 + (f / 12.0) * (w + h - 4)
                if abs((x + y) - pos) <= 3.0 and (r < 245 or g < 245):
                    px[x, y] = boost(r, g, b, 0.35)
    return im


def draw_animated_air_fx(canvas, mode, f):
    """Draw animated crisp pixel air-breakthrough shockwave & flowing white speed lines (PanUp)
    or orbiting dizzy stars & soft wind swirl arcs (PanDown). Strictly zero overlap with top-left symbol!"""
    px = canvas.load()
    W_PURE = (255, 255, 255, 255)
    W_ICE  = (224, 238, 255, 230)
    W_SOFT = (188, 210, 255, 175)
    C_STAR = (255, 245, 190, 235)

    def dot2(x, y, c):
        for dy in (0, 1):
            for dx in (0, 1):
                xx, yy = x + dx, y + dy
                if 0 <= xx < CANVAS and 0 <= yy < CANVAS and px[xx, yy][3] == 0:
                    px[xx, yy] = c

    if mode == 'up':
        # 1) Animated supersonic white air-breakthrough shockwave cone pulsing right above head!
        # Pulse slightly up/down & expand outward rhythmically so it feels like continuous sonic air-breakthrough!
        wave_y = -2 if (f % 3 == 1) else (0 if (f % 3 == 0) else 2)
        arc_pts = [
            (84, 46, W_PURE), (86, 46, W_PURE), (88, 46, W_PURE), (90, 46, W_PURE),
            (78, 48, W_PURE), (80, 48, W_PURE), (82, 48, W_PURE), (84, 48, W_PURE), (86, 48, W_PURE),
            (88, 48, W_PURE), (90, 48, W_PURE), (92, 48, W_PURE), (94, 48, W_PURE), (96, 48, W_PURE),
            (72, 50, W_PURE), (74, 50, W_PURE), (76, 50, W_PURE), (78, 50, W_ICE),
            (96, 50, W_ICE),  (98, 50, W_PURE), (100, 50, W_PURE), (102, 50, W_PURE),
            (66, 52, W_PURE), (68, 52, W_PURE), (70, 52, W_ICE),
            (104, 52, W_ICE), (106, 52, W_PURE), (108, 52, W_PURE),
            (62, 54, W_ICE),  (64, 54, W_PURE), (110, 54, W_PURE), (112, 54, W_ICE),
            (58, 56, W_SOFT), (60, 56, W_ICE),  (114, 56, W_ICE),  (116, 56, W_SOFT),
        ]
        for x, y, c in arc_pts:
            dot2(x, y + wave_y, c)

        # Secondary trailing vapor ring sweeping downward!
        ring2_y = 52 + (f % 4) * 4
        for x in (76, 78, 80, 94, 96, 98):
            dot2(x, ring2_y, W_ICE if (f % 2 == 0) else W_SOFT)
        if f % 2 == 0:
            dot2(56, 58 + wave_y, W_SOFT)
            dot2(118, 58 + wave_y, W_SOFT)

        # 2) Rapidly rushing downward white air-stream speed lines on left & right (continuous high-speed loop!)
        # Each streak wraps cleanly through y=58..122 so upward breakthrough speed feels electric!
        streak_specs = [
            # (x, phase_offset, length)
            (46, 0, 22),
            (50, 5, 28),
            (54, 9, 20),
            (120, 2, 26),
            (124, 7, 28),
            (116, 10, 20),
            (66, 4, 14),
            (106, 8, 14),
        ]
        for sx, ph, slen in streak_specs:
            # Scroll downward rapidly (+6px per frame, wrapping over 66px travel!)
            top_y = 58 + (((f + ph) * 6) % 60)
            for k in range(0, slen, 2):
                yy = top_y + k
                if yy > 124:
                    continue
                # Avoid top-left symbol box strictly (x<=46, y<=52)
                if sx <= 48 and yy <= 56:
                    continue
                c = W_PURE if k < slen * 0.42 else (W_ICE if k < slen * 0.75 else W_SOFT)
                dot2(sx, yy, c)

    elif mode == 'down':
        # 1) Orbiting cute golden dizzy mini-stars circling above her spinning head!
        for k in range(2):
            ang = (f / 12.0) * 2 * math.pi + k * math.pi
            sx = int(round((86 + 24 * math.cos(ang)) / 2.0)) * 2
            sy = int(round((54 + 5 * math.sin(ang)) / 2.0)) * 2
            # Bright star on front half of orbit, softer on back half
            bright = math.sin(ang) >= 0
            dot2(sx, sy, W_PURE if bright else C_STAR)
            if bright:
                dot2(sx - 2, sy, C_STAR)
                dot2(sx + 2, sy, C_STAR)
                dot2(sx, sy - 2, C_STAR)
                dot2(sx, sy + 2, C_STAR)

        # 2) Soft spinning side swirl wind-arcs alternating with spin phase
        dy_sw = (f % 4) * 2
        left_sw = [(52, 70 + dy_sw, W_SOFT), (50, 74 + dy_sw, W_ICE), (50, 78 + dy_sw, W_PURE), (52, 82 + dy_sw, W_ICE)]
        right_sw = [(120, 72 + dy_sw, W_SOFT), (122, 76 + dy_sw, W_ICE), (122, 80 + dy_sw, W_PURE), (120, 84 + dy_sw, W_ICE)]
        for x, y, c in left_sw + right_sw:
            dot2(x, y, c)

        # Gentle upward-passing fall wind specks at sides
        for sx, ph in [(56, 0), (116, 6)]:
            yy = 120 - (((f + ph) * 5) % 48)
            dot2(sx, yy, W_ICE)
            dot2(sx, yy + 2, W_SOFT)


def transform_pancenter_96(body_48, f):
    """Apply subtle organic breath-holding micro-jitter & slight breathing scale pulse at 96x96 resolution!
    Centered around anchor (bottom center x=55, y=95 in 96x96) so her silhouette vibrates & pulses with real Q-tension!"""
    # Subtle micro-scale schedule: gentle swell on puff hold (f=3..5 and f=9..11)
    scales = [1.00, 1.01, 1.02, 1.03, 1.04, 1.02, 1.00, 0.99, 1.01, 1.03, 1.04, 1.01]
    # Crisp 1px micro-jitter (high-frequency holding-breath vibration!)
    jit_x  = [0, -1,  1,  0,  1, -1,  0, -1,  1,  0,  1, -1]
    jit_y  = [0,  0, -1,  0,  0, -1,  0,  0, -1,  0,  0, -1]

    sc = scales[f]
    nw = int(round(96 * sc))
    nh = int(round(96 * sc))
    # Resize nearest from 48x48 directly to (nw, nh) for razor-sharp pixel art with subtle scale pulse!
    scaled = body_48.resize((nw, nh), Image.Resampling.NEAREST)

    out96 = Image.new('RGBA', (96, 96), (0, 0, 0, 0))
    # Anchor around bottom-center of character (x=55/96, y=96/96) so hands stay planted & body swells upward/outward!
    ox = int(round((96 - nw) * (55.0 / 96.0))) + jit_x[f]
    oy = (96 - nh) + jit_y[f]
    out96.alpha_composite(scaled, (ox, oy))
    return out96


def pack_ase(name):
    rel_first = rf'.\project\sprites\final_128_frames\{name}\{name}_00.png'
    rel_ase = rf'.\project\ase\chars\{name}_12f.ase'
    subprocess.run(
        [LIBRE, '-b', rel_first, '--save-as', rel_ase],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True
    )
    return name


def main():
    with open(ANIM_JS, 'r', encoding='utf-8') as f:
        js_body = f.read()

    # Step 1: Render 5 extra forms x 12 frames = 60 frames in parallel via LibreSprite v1.3
    tasks = [(n, fi) for n in EXTRA_5 for fi in range(12)]
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(render_one_frame, n, fi, js_body) for n, fi in tasks]
        for fut in as_completed(futs):
            fut.result()
    print('Rendered all 60 LibreSprite character frames for the 5 extra forms!')

    # Step 2: Composite all 60 frames into 128x128 unified-hotspot (32, 32) canvases + strict overlap check
    max_ov = 0
    for name in EXTRA_5:
        out_dir = os.path.join(FINAL_ROOT, name)
        os.makedirs(out_dir, exist_ok=True)
        sym = Image.open(os.path.join(SYM_DIR, f'{name}.png')).convert('RGBA')
        shx, shy = EXTRA_SYM_HS[name]
        sx, sy = HX - shx, HY - shy

        for fi in range(12):
            body_48 = Image.open(os.path.join(CHARS_FRAMES, name, f'{name}_{fi:02d}.png')).convert('RGBA')
            canv = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))

            if name == 'PanCenter':
                body_96 = transform_pancenter_96(body_48, fi)
            else:
                body_96 = body_48.resize((96, 96), Image.Resampling.NEAREST)
            canv.alpha_composite(body_96, (HX, HY))

            if name == 'PanUp':
                draw_animated_air_fx(canv, 'up', fi)
            elif name == 'PanDown':
                draw_animated_air_fx(canv, 'down', fi)

            anim_sym = animate_extra_symbol(sym, name, fi)
            sym_layer = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
            sym_layer.alpha_composite(anim_sym, (sx, sy))

            p1, p2 = canv.load(), sym_layer.load()
            ov = sum(1 for y in range(CANVAS) for x in range(CANVAS) if p1[x, y][3] > 0 and p2[x, y][3] > 0)
            if ov > 0:
                raise RuntimeError(
                    f'Symbol/character overlap detected ({ov} px) on {name}_{fi:02d}. '
                    'Adjust EXTRA_SYM_HS or character placement so symbol and character never overlap.'
                )
            canv.alpha_composite(sym_layer, (0, 0))
            canv.save(os.path.join(out_dir, f'{name}_{fi:02d}.png'))

    print(f'Composited all 60 unified 128x128 frames! max_overlap={max_ov}')

    # Step 3: Export true 12-frame .ase project files via LibreSprite
    os.makedirs(os.path.join(ROOT, 'project', 'ase', 'chars'), exist_ok=True)
    with ThreadPoolExecutor(max_workers=5) as ex:
        for fut in as_completed([ex.submit(pack_ase, n) for n in EXTRA_5]):
            fut.result()
    print('Exported 5 true 12-frame .ase projects!')

    # Step 4: Build 12-frame strip QC image for frame-by-frame visual inspection
    cw, ch = 132, 146
    strip = Image.new('RGBA', (12 * cw + 16, 5 * ch + 16), (24, 28, 44, 255))
    draw = ImageDraw.Draw(strip)
    for r, name in enumerate(EXTRA_5):
        for c in range(12):
            im = Image.open(os.path.join(FINAL_ROOT, name, f'{name}_{c:02d}.png')).convert('RGBA')
            ox = 8 + c * cw
            oy = 8 + r * ch
            draw.rectangle([ox + 2, oy + 16, ox + cw - 2, oy + ch - 2], fill=(38, 42, 64, 255), outline=(82, 88, 128, 255))
            draw.text((ox + 5, oy + 2), f'{name} f{c:02d}', fill=(230, 238, 255, 255))
            strip.alpha_composite(im, (ox + 2, oy + 16))
    strip_path = os.path.join(ROOT, 'project', 'sprites', '_qc_extra5_12frames_strip.png')
    strip.save(strip_path)
    print('Saved 12-frame QC strip:', strip_path)

    # Step 5: Build full 22-cursor animated preview GIF (6 cols x 4 rows) + dedicated 5-extra large preview GIF
    ALL_22 = [
        'Normal', 'Help', 'Working', 'Busy', 'Precision', 'Text', 'Handwriting',
        'Unavailable', 'Vertical', 'Horizontal', 'Diagonal1', 'Diagonal2',
        'Move', 'Alternate', 'Link', 'Person', 'Pin',
        'PanCenter', 'PanUp', 'PanDown', 'Grab', 'Grabbing'
    ]
    cols, rows = 6, 4
    gcw, gch = 144, 158
    gif22_frames = []
    for fi in range(12):
        sheet = Image.new('RGBA', (cols * gcw + 16, rows * gch + 16), (26, 28, 44, 255))
        gdraw = ImageDraw.Draw(sheet)
        for idx, n in enumerate(ALL_22):
            im = Image.open(os.path.join(FINAL_ROOT, n, f'{n}_{fi:02d}.png')).convert('RGBA')
            r, c = divmod(idx, cols)
            gx, gy = 8 + c * gcw, 8 + r * gch
            is_new = n in EXTRA_5
            border = (148, 132, 232, 255) if is_new else (88, 94, 138, 255)
            gdraw.rectangle([gx + 4, gy + 20, gx + gcw - 4, gy + gch - 4], fill=(38, 42, 64, 255), outline=border)
            tag = f'{n} *' if is_new else n
            gdraw.text((gx + 6, gy + 4), tag, fill=(255, 232, 148, 255) if is_new else (235, 240, 255, 255))
            sheet.paste(im, (gx + 8, gy + 24), im)
        # Info card in slots 23 & 24
        for slot_c, lines in [
            (4, [('Gemini-chan', (216, 150, 255, 255)), ('22 Full Chibi', (158, 210, 255, 255)), ('17 Win + 5 Extra', (255, 232, 148, 255)), ('Zero-Jump HS', (134, 244, 178, 255))]),
            (5, [('* Windhawk 5:', (255, 232, 148, 255)), ('PanCenter/Up/Dn', (235, 240, 255, 255)), ('Grab / Grabbing', (235, 240, 255, 255)), ('SDR + HDR Ready', (158, 210, 255, 255))]),
        ]:
            gx, gy = 8 + slot_c * gcw, 8 + 3 * gch
            gdraw.rectangle([gx + 4, gy + 20, gx + gcw - 4, gy + gch - 4], fill=(32, 34, 54, 255), outline=(120, 108, 180, 255))
            for li, (txt, col_t) in enumerate(lines):
                gdraw.text((gx + 10, gy + 40 + li * 22), txt, fill=col_t)
        gif22_frames.append(sheet.convert('P', palette=Image.ADAPTIVE, colors=255))

    gif22_path = os.path.join(ROOT, 'project', 'sprites', 'GeminiChan_22_Preview.gif')
    gif22_frames[0].save(gif22_path, save_all=True, append_images=gif22_frames[1:], duration=75, loop=0, optimize=False)
    print('Saved 22-cursor preview GIF:', gif22_path)

    # Dedicated 2x-zoomed 5-extra animated preview GIF for super clear inspection!
    ecw, ech = 268, 290
    gif5_frames = []
    for fi in range(12):
        sheet = Image.new('RGBA', (5 * ecw + 16, ech + 16), (24, 28, 44, 255))
        edraw = ImageDraw.Draw(sheet)
        for idx, n in enumerate(EXTRA_5):
            im = Image.open(os.path.join(FINAL_ROOT, n, f'{n}_{fi:02d}.png')).convert('RGBA')
            big = im.resize((256, 256), Image.Resampling.NEAREST)
            gx, gy = 8 + idx * ecw, 8
            edraw.rectangle([gx + 4, gy + 24, gx + ecw - 4, gy + ech - 4], fill=(38, 42, 64, 255), outline=(120, 114, 184, 255))
            fps_tag = '15fps 360°' if n in ('PanUp', 'PanDown') else '12fps'
            edraw.text((gx + 10, gy + 5), f'{n} ({fps_tag})', fill=(245, 240, 255, 255))
            sheet.paste(big, (gx + 6, gy + 26), big)
        gif5_frames.append(sheet.convert('P', palette=Image.ADAPTIVE, colors=255))

    gif5_path = os.path.join(ROOT, 'project', 'sprites', 'GeminiChan_Extra5_Preview.gif')
    gif5_frames[0].save(gif5_path, save_all=True, append_images=gif5_frames[1:], duration=75, loop=0, optimize=False)
    print('Saved dedicated Extra-5 2x preview GIF:', gif5_path)


if __name__ == '__main__':
    main()
