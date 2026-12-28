import os
import sys
import math
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LIBRE = os.path.join(ROOT, 'tools', 'libresprite', 'libresprite.exe')
PALETTE_GPL = r'.\project\config\gemini_palette.gpl'
ANIM_JS_PATH = os.path.join(ROOT, 'project', 'scripts', 'animate_chars_libresprite.js')

OLD_6 = ['Normal', 'Link', 'Working', 'Help', 'Unavailable', 'Person']
NEW_11 = ['Busy', 'Precision', 'Text', 'Handwriting', 'Alternate', 'Pin',
          'Move', 'Horizontal', 'Vertical', 'Diagonal1', 'Diagonal2']
ALL_17 = ['Normal', 'Help', 'Working', 'Busy', 'Precision', 'Text', 'Handwriting',
          'Unavailable', 'Vertical', 'Horizontal', 'Diagonal1', 'Diagonal2',
          'Move', 'Alternate', 'Link', 'Person', 'Pin']

# Unified 128x128 canvas & unified hotspot (32, 32) for ALL 17 cursors!
# Every cursor places the 96x96 character body at (32, 32) and aligns its symbol's exact hotspot to (32, 32).
# Result: 0.0px character jump when switching between Normal <-> Text <-> Link <-> any other state!
CANVAS_SIZE = 128
HX, HY = 32, 32

# Old 6 symbol hotspot offsets inside the original 96x96 canvas (top-left symbol mask in 48x48 is x<=18, y<=16)
OLD_6_SYM_SHIFT = {
    'Normal':      (0, 0),
    'Help':        (0, 0),
    'Working':     (0, 0),
    'Person':      (0, 0),
    'Link':        (-8, 0),
    'Unavailable': (-16, -16),
}

# New 11 native-grid symbol hotspot coordinates (relative to each symbol's own top-left)
SYM_HS_11 = {
    'Busy':        (14, 14),
    'Precision':   (14, 14),
    'Text':        (6, 14),
    'Handwriting': (1, 1),
    'Alternate':   (10, 1),
    'Pin':         (8, 27),
    'Move':        (16, 16),
    'Horizontal':  (16, 6),
    'Vertical':    (6, 16),
    'Diagonal1':   (13, 13),
    'Diagonal2':   (13, 13),
}

PLACEMENTS = {k: (HX - sx, HY - sy) for k, (sx, sy) in SYM_HS_11.items()}


def render_one_char_frame(name, fi, anim_js_text):
    pad = f'{fi:02d}'
    rel_tmp = rf'.\project\scripts\_tmp_a_{name}_{pad}.js'
    abs_tmp = os.path.join(ROOT, 'project', 'scripts', f'_tmp_a_{name}_{pad}.js')
    rel_in = rf'.\project\sprites\chars_48\{name}.png'
    rel_out = rf'.\project\sprites\chars_frames\{name}\{name}_{pad}.png'
    os.makedirs(os.path.join(ROOT, 'project', 'sprites', 'chars_frames', name), exist_ok=True)
    with open(abs_tmp, 'w', encoding='utf-8') as f:
        f.write(f'const CHAR_NAME = "{name}"; const FRAME_INDEX = {fi};\n' + anim_js_text)
    try:
        res = subprocess.run(
            [LIBRE, '-b', '--palette', PALETTE_GPL, rel_in, '--script', rel_tmp, '--save-as', rel_out],
            cwd=ROOT,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
        )
        return (name, fi, res.returncode)
    finally:
        if os.path.exists(abs_tmp):
            os.remove(abs_tmp)


def animate_symbol(sym_im, name, f):
    """Apply subtle, crisp crystal shimmer animation to the extracted native-grid symbol.
    Hotspot geometry & 1px dark outline stay 100% static and rock-solid!"""
    im = sym_im.copy().convert('RGBA')
    w, h = im.size
    px = im.load()
    cx, cy = (w - 1) / 2.0, (h - 1) / 2.0

    def boost_px(r, g, b, amt, tint=None):
        if tint is None:
            nr = min(255, int(r + (255 - r) * amt))
            ng = min(255, int(g + (255 - g) * amt))
            nb = min(255, int(b + (255 - b) * amt))
        else:
            nr = min(255, int(r * (1 - amt) + tint[0] * amt))
            ng = min(255, int(g * (1 - amt) + tint[1] * amt))
            nb = min(255, int(b * (1 - amt) + tint[2] * amt))
        return (nr, ng, nb, 255)

    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            # Never touch dark outline!
            if r < 45 and g < 45 and b < 55:
                continue

            if name == 'Busy':
                # Rotating crystal shimmer around star center + twinkling side sparkles
                ang = math.atan2(y - cy, x - cx)
                wave = 0.5 + 0.5 * math.cos(2 * ang - (f / 12.0) * 2 * math.pi)
                if wave > 0.72:
                    px[x, y] = boost_px(r, g, b, 0.42 * (wave - 0.72) / 0.28)
                # Twinkle outer mini stars (distance from center > 6 and off axes)
                if abs(x - cx) >= 4 and abs(y - cy) >= 4:
                    if (x > cx and (f % 6) in (0, 1)) or (x < cx and (f % 6) in (3, 4)):
                        px[x, y] = (255, 255, 255, 255)

            elif name == 'Precision':
                # Subtle inward pulse along the 4 needles
                dist = max(abs(x - cx), abs(y - cy))
                target = 13.0 - (f % 6) * 2.0
                if abs(dist - target) <= 1.6:
                    px[x, y] = boost_px(r, g, b, 0.55)

            elif name == 'Text':
                # Gentle crystal glow pulse at center gem + subtle vertical sheen
                dist = abs(y - cy)
                if dist <= 3.0:
                    pulse = 0.5 + 0.5 * math.sin((f / 12.0) * 2 * math.pi)
                    px[x, y] = boost_px(r, g, b, 0.48 * pulse)

            elif name == 'Handwriting':
                # Smooth crystal sheen traveling down the lavender pen barrel (never touches NW gold nib x+y < 14!)
                diag = x + y
                if diag >= 14 and diag <= 44:
                    pos = 14 + (f / 12.0) * 30.0
                    if abs(diag - pos) <= 2.5:
                        px[x, y] = boost_px(r, g, b, 0.52)

            elif name == 'Alternate':
                # Upward crystal wave + sparkling gold wings
                pos = (h - 2) - (f / 12.0) * (h - 3)
                if abs(y - pos) <= 2.2:
                    px[x, y] = boost_px(r, g, b, 0.52)
                # Gold wing sparkle
                if r > 200 and g > 150 and b < 110 and (f in (3, 4, 9, 10)):
                    px[x, y] = boost_px(r, g, b, 0.45)

            elif name == 'Pin':
                # Rotating crystal shimmer inside the circular star gem head (y <= 15)
                if y <= 16 and not (r > 200 and g > 150 and b < 120):
                    ang = math.atan2(y - 8.5, x - cx)
                    wave = 0.5 + 0.5 * math.cos(2 * ang - (f / 12.0) * 2 * math.pi)
                    if wave > 0.65:
                        px[x, y] = boost_px(r, g, b, 0.48)

            elif name == 'Move':
                # Outward crystal pulse from center along 4 arrows
                dist = max(abs(x - cx), abs(y - cy))
                target = (f % 6) * 2.8
                if abs(dist - target) <= 1.8:
                    px[x, y] = boost_px(r, g, b, 0.50)

            elif name == 'Horizontal':
                # Horizontal shimmer sweep left->right->left
                t = abs((f / 6.0) - 1.0)
                pos = 3 + t * (w - 6)
                if abs(x - pos) <= 2.2:
                    px[x, y] = boost_px(r, g, b, 0.55)

            elif name == 'Vertical':
                # Vertical shimmer sweep top->bottom->top
                t = abs((f / 6.0) - 1.0)
                pos = 3 + t * (h - 6)
                if abs(y - pos) <= 2.2:
                    px[x, y] = boost_px(r, g, b, 0.55)

            elif name == 'Diagonal1':
                # NW <-> SE shimmer sweep
                t = abs((f / 6.0) - 1.0)
                pos = 4 + t * (w + h - 10)
                if abs((x + y) - pos) <= 2.8:
                    px[x, y] = boost_px(r, g, b, 0.55)

            elif name == 'Diagonal2':
                # NE <-> SW shimmer sweep
                t = abs((f / 6.0) - 1.0)
                pos = 4 + t * (w + h - 10)
                if abs(((w - 1 - x) + y) - pos) <= 2.8:
                    px[x, y] = boost_px(r, g, b, 0.55)

    return im


def pack_ase_from_frames(name):
    rel_first = rf'.\project\sprites\final_128_frames\{name}\{name}_00.png'
    rel_ase = rf'.\project\ase\chars\{name}_12f.ase'
    subprocess.run(
        [LIBRE, '-b', rel_first, '--save-as', rel_ase],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
    )
    return name


def split_old_48(src_48):
    """Split an OLD_6 48x48 frame into (symbol_only_48, body_only_48) using the clean top-left icon zone."""
    sym_48 = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    body_48 = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    p_src = src_48.load()
    p_sym = sym_48.load()
    p_body = body_48.load()
    for y in range(48):
        for x in range(48):
            px = p_src[x, y]
            if px[3] == 0:
                continue
            if x <= 18 and y <= 16:
                p_sym[x, y] = px
            else:
                p_body[x, y] = px
    return sym_48, body_48


def main():
    skip_render = '--composite-only' in sys.argv
    if not skip_render:
        with open(ANIM_JS_PATH, 'r', encoding='utf-8') as f:
            anim_js_text = f.read()

        # Step 1: Render 11 new characters x 12 frames via LibreSprite (6 concurrent workers)
        tasks = [(n, fi) for n in NEW_11 for fi in range(12)]
        done = 0
        with ThreadPoolExecutor(max_workers=6) as ex:
            futs = [ex.submit(render_one_char_frame, n, fi, anim_js_text) for n, fi in tasks]
            for fut in as_completed(futs):
                fut.result()
                done += 1
        print(f'Rendered {done} LibreSprite character frames (11 chars x 12 frames).')

    # Step 2: Composite all 17 characters into crisp 128x128 final frames with UNIFIED hotspot (32, 32)
    final_root = os.path.join(ROOT, 'project', 'sprites', 'final_128_frames')
    os.makedirs(final_root, exist_ok=True)
    max_ov_all = 0

    for name in OLD_6:
        out_dir = os.path.join(final_root, name)
        os.makedirs(out_dir, exist_ok=True)
        sdx, sdy = OLD_6_SYM_SHIFT[name]
        for fi in range(12):
            src = Image.open(os.path.join(ROOT, 'project', 'sprites', 'chars_frames', name, f'{name}_{fi:02d}.png')).convert('RGBA')
            canv = Image.new('RGBA', (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))
            if sdx == 0 and sdy == 0:
                canv.alpha_composite(src.resize((96, 96), Image.NEAREST), (HX, HY))
            else:
                sym_48, body_48 = split_old_48(src)
                body_96 = body_48.resize((96, 96), Image.NEAREST)
                sym_96 = sym_48.resize((96, 96), Image.NEAREST)
                canv.alpha_composite(body_96, (HX, HY))
                # Check zero overlap
                sym_layer = Image.new('RGBA', (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))
                sym_layer.alpha_composite(sym_96, (HX + sdx, HY + sdy))
                p1, p2 = canv.load(), sym_layer.load()
                ov = sum(1 for y in range(CANVAS_SIZE) for x in range(CANVAS_SIZE) if p1[x, y][3] > 0 and p2[x, y][3] > 0)
                max_ov_all = max(max_ov_all, ov)
                canv.alpha_composite(sym_layer, (0, 0))
            canv.save(os.path.join(out_dir, f'{name}_{fi:02d}.png'))

    for name in NEW_11:
        out_dir = os.path.join(final_root, name)
        os.makedirs(out_dir, exist_ok=True)
        sym = Image.open(os.path.join(ROOT, 'project', 'sprites', 'symbols_extracted', f'{name}.png')).convert('RGBA')
        ox, oy = PLACEMENTS[name]
        for fi in range(12):
            body = Image.open(os.path.join(ROOT, 'project', 'sprites', 'chars_frames', name, f'{name}_{fi:02d}.png')).convert('RGBA')
            canv = Image.new('RGBA', (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))
            canv.alpha_composite(body.resize((96, 96), Image.NEAREST), (HX, HY))
            anim_sym = animate_symbol(sym, name, fi)
            sym_layer = Image.new('RGBA', (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))
            sym_layer.alpha_composite(anim_sym, (ox, oy))
            p1, p2 = canv.load(), sym_layer.load()
            ov = sum(1 for y in range(CANVAS_SIZE) for x in range(CANVAS_SIZE) if p1[x, y][3] > 0 and p2[x, y][3] > 0)
            max_ov_all = max(max_ov_all, ov)
            canv.alpha_composite(sym_layer, (0, 0))
            canv.save(os.path.join(out_dir, f'{name}_{fi:02d}.png'))
    print(f'Composited all 17 x 12 = 204 crisp 128x128 unified-anchor frames! max_overlap={max_ov_all}')

    # Step 3: Pack all 17 characters into true 12-frame .ase files via LibreSprite
    os.makedirs(os.path.join(ROOT, 'project', 'ase', 'chars'), exist_ok=True)
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(pack_ase_from_frames, n) for n in ALL_17]
        for fut in as_completed(futs):
            fut.result()
    print('Exported all 17 12-frame 128x128 .ase projects via LibreSprite!')

    # Step 4: Build full 17-character animated preview GIF (6 cols x 3 rows)
    cols, rows = 6, 3
    cw, ch = 144, 158
    gif_frames = []
    for fi in range(12):
        sheet = Image.new('RGBA', (cols * cw + 16, rows * ch + 16), (26, 28, 44, 255))
        draw = ImageDraw.Draw(sheet)
        for idx, n in enumerate(ALL_17):
            im = Image.open(os.path.join(final_root, n, f'{n}_{fi:02d}.png')).convert('RGBA')
            r, c = divmod(idx, cols)
            gx, gy = 8 + c * cw, 8 + r * ch
            draw.rectangle([gx + 4, gy + 20, gx + cw - 4, gy + ch - 4], fill=(38, 42, 64, 255), outline=(88, 94, 138, 255))
            draw.text((gx + 6, gy + 4), n, fill=(235, 240, 255, 255))
            sheet.paste(im, (gx + 8, gy + 24), im)
        # Info card in slot 18
        gx, gy = 8 + 5 * cw, 8 + 2 * ch
        draw.rectangle([gx + 4, gy + 20, gx + cw - 4, gy + ch - 4], fill=(32, 34, 54, 255), outline=(120, 108, 180, 255))
        draw.text((gx + 14, gy + 44), 'Gemini-chan', fill=(216, 150, 255, 255))
        draw.text((gx + 14, gy + 66), 'All 17 Chibi', fill=(158, 210, 255, 255))
        draw.text((gx + 14, gy + 86), 'Zero-Jump HS', fill=(134, 244, 178, 255))
        draw.text((gx + 14, gy + 106), '12fps SDR+HDR', fill=(248, 216, 102, 255))
        gif_frames.append(sheet.convert('P', palette=Image.ADAPTIVE, colors=255))

    gif_path = os.path.join(ROOT, 'project', 'sprites', 'GeminiChan_17_Preview.gif')
    gif_frames[0].save(gif_path, save_all=True, append_images=gif_frames[1:], duration=83, loop=0, optimize=False)
    print('Saved full 17-character preview GIF:', gif_path)

    # Save crosshair hotspot verification sheet (red crosshair at (32, 32) on every cursor)
    check = Image.new('RGBA', (cols * cw + 16, rows * ch + 16), (26, 28, 44, 255))
    draw = ImageDraw.Draw(check)
    for idx, n in enumerate(ALL_17):
        im = Image.open(os.path.join(final_root, n, f'{n}_00.png')).convert('RGBA')
        r, c = divmod(idx, cols)
        gx, gy = 8 + c * cw, 8 + r * ch
        draw.rectangle([gx + 4, gy + 20, gx + cw - 4, gy + ch - 4], fill=(38, 42, 64, 255), outline=(88, 94, 138, 255))
        draw.text((gx + 6, gy + 4), f'{n} hs(32,32)', fill=(235, 240, 255, 255))
        px0, py0 = gx + 8, gy + 24
        check.paste(im, (px0, py0), im)
        # Subtle crosshair lines at unified hotspot (32, 32)
        draw.line([(px0 + HX, py0), (px0 + HX, py0 + 127)], fill=(255, 70, 90, 140), width=1)
        draw.line([(px0, py0 + HY), (px0 + 127, py0 + HY)], fill=(255, 70, 90, 140), width=1)
    check.save(os.path.join(ROOT, 'project', 'sprites', '_all17_hotspot_check.png'))
    print('Saved _all17_hotspot_check.png')


if __name__ == '__main__':
    main()
