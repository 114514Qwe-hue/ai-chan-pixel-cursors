import os
import math
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PROJ = os.path.join(ROOT, 'project_deepseek')
LIBRE = os.path.join(ROOT, 'tools', 'libresprite', 'libresprite.exe')
PAL = r'.\project_deepseek\config\deepseek_palette.gpl'
BUILD_JS_PATH = os.path.join(PROJ, 'scripts', 'build_17_deepseek_chars_libresprite.js')
ANIM_JS_PATH = os.path.join(PROJ, 'scripts', 'animate_deepseek_libresprite.js')

ALL_17 = ['Normal', 'Help', 'Working', 'Busy', 'Precision', 'Text', 'Handwriting',
          'Unavailable', 'Vertical', 'Horizontal', 'Diagonal1', 'Diagonal2',
          'Move', 'Alternate', 'Link', 'Person', 'Pin']

CANVAS_SIZE = 128
HX, HY = 32, 32

SYM_HS = {
    'Normal':      (0, 0),
    'Help':        (0, 0),
    'Working':     (0, 0),
    'Person':      (0, 0),
    'Link':        (8, 0),
    'Unavailable': (15, 15),
    'Busy':        (15, 15),
    'Precision':   (16, 16),
    'Text':        (6, 14),
    'Handwriting': (1, 1),
    'Alternate':   (8, 1),
    'Pin':         (7, 27),
    'Move':        (16, 16),
    'Horizontal':  (16, 5),
    'Vertical':    (5, 16),
    'Diagonal1':   (13, 13),
    'Diagonal2':   (13, 13),
}


def build_one_static(name, build_js_text):
    rel_tmp = rf'.\project_deepseek\scripts\_tmp_b_{name}.js'
    abs_tmp = os.path.join(PROJ, 'scripts', f'_tmp_b_{name}.js')
    with open(abs_tmp, 'w', encoding='utf-8') as f:
        f.write(f'const CHAR_NAME = "{name}";\n' + build_js_text)
    try:
        subprocess.run(
            [LIBRE, '-b', '--palette', PAL, r'.\project_deepseek\sprites\chars_48\DeepSeek_Base.png',
             '--script', rel_tmp, '--save-as', rf'.\project_deepseek\sprites\chars_48\{name}.png'],
            cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
        )
    finally:
        if os.path.exists(abs_tmp):
            os.remove(abs_tmp)
    return name


def render_one_frame(name, fi, anim_js_text):
    pad = f'{fi:02d}'
    rel_tmp = rf'.\project_deepseek\scripts\_tmp_a_{name}_{pad}.js'
    abs_tmp = os.path.join(PROJ, 'scripts', f'_tmp_a_{name}_{pad}.js')
    rel_in = rf'.\project_deepseek\sprites\chars_48\{name}.png'
    rel_out = rf'.\project_deepseek\sprites\chars_frames\{name}\{name}_{pad}.png'
    os.makedirs(os.path.join(PROJ, 'sprites', 'chars_frames', name), exist_ok=True)
    with open(abs_tmp, 'w', encoding='utf-8') as f:
        f.write(f'const CHAR_NAME = "{name}"; const FRAME_INDEX = {fi};\n' + anim_js_text)
    try:
        subprocess.run(
            [LIBRE, '-b', '--palette', PAL, rel_in, '--script', rel_tmp, '--save-as', rel_out],
            cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
        )
    finally:
        if os.path.exists(abs_tmp):
            os.remove(abs_tmp)
    return (name, fi)


def animate_ocean_symbol(sym_im, name, f):
    """Apply crisp ocean-ice crystal shimmer to all 17 DeepSeek symbols while keeping hotspot & 1px dark outline 100% static!"""
    im = sym_im.copy().convert('RGBA')
    w, h = im.size
    px = im.load()
    cx, cy = (w - 1) / 2.0, (h - 1) / 2.0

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
            if a == 0:
                continue
            if r < 45 and g < 45 and b < 58:
                continue  # Never touch dark navy outline!

            if name in ('Normal', 'Help', 'Working', 'Person'):
                # Gentle diagonal ice-wave shimmer across the ocean crystal arrow
                pos = (f / 12.0) * 34.0
                if x < 24 and abs((x + y) - pos) <= 2.4:
                    px[x, y] = boost(r, g, b, 0.42)
                # Twinkle side badge on Working/Help/Person
                if x >= 24:
                    pulse = 0.5 + 0.5 * math.sin((f / 12.0) * 2 * math.pi)
                    if pulse > 0.55:
                        px[x, y] = boost(r, g, b, 0.45 * (pulse - 0.55) / 0.45)

            elif name == 'Link':
                # Subtle ice sheen on the ocean-blue maid glove cuff (y >= 24)
                if y >= 24:
                    pos = 4 + (f / 12.0) * 20.0
                    if abs(x - pos) <= 2.5:
                        px[x, y] = boost(r, g, b, 0.45)

            elif name == 'Unavailable':
                # Gentle warning pulse
                pulse = 0.5 + 0.5 * math.sin((f / 12.0) * 2 * math.pi)
                if pulse > 0.65 and r > 180:
                    px[x, y] = boost(r, g, b, 0.25 * (pulse - 0.65) / 0.35)

            elif name == 'Busy':
                # Rotating ocean-crystal star gleam + twinkling corner sparkles
                ang = math.atan2(y - cy, x - cx)
                wave = 0.5 + 0.5 * math.cos(2 * ang - (f / 12.0) * 2 * math.pi)
                if wave > 0.70:
                    px[x, y] = boost(r, g, b, 0.48 * (wave - 0.70) / 0.30)
                if abs(x - cx) >= 5 and abs(y - cy) >= 5:
                    if (x > cx and (f % 6) in (0, 1)) or (x < cx and (f % 6) in (3, 4)):
                        px[x, y] = (255, 255, 255, 255)

            elif name == 'Precision':
                dist = max(abs(x - cx), abs(y - cy))
                target = 14.0 - (f % 6) * 2.2
                if abs(dist - target) <= 1.8:
                    px[x, y] = boost(r, g, b, 0.55)

            elif name == 'Text':
                if abs(y - cy) <= 3.5:
                    pulse = 0.5 + 0.5 * math.sin((f / 12.0) * 2 * math.pi)
                    px[x, y] = boost(r, g, b, 0.48 * pulse)

            elif name == 'Handwriting':
                diag = x + y
                if 14 <= diag <= 44:
                    pos = 14 + (f / 12.0) * 30.0
                    if abs(diag - pos) <= 2.5:
                        px[x, y] = boost(r, g, b, 0.52)

            elif name == 'Alternate':
                pos = (h - 2) - (f / 12.0) * (h - 3)
                if abs(y - pos) <= 2.2:
                    px[x, y] = boost(r, g, b, 0.52)

            elif name == 'Pin':
                if y <= 14:
                    ang = math.atan2(y - 7.0, x - cx)
                    wave = 0.5 + 0.5 * math.cos(2 * ang - (f / 12.0) * 2 * math.pi)
                    if wave > 0.65:
                        px[x, y] = boost(r, g, b, 0.50)

            elif name == 'Move':
                dist = max(abs(x - cx), abs(y - cy))
                target = (f % 6) * 2.8
                if abs(dist - target) <= 1.8:
                    px[x, y] = boost(r, g, b, 0.50)

            elif name == 'Horizontal':
                t = abs((f / 6.0) - 1.0)
                pos = 3 + t * (w - 6)
                if abs(x - pos) <= 2.2:
                    px[x, y] = boost(r, g, b, 0.55)

            elif name == 'Vertical':
                t = abs((f / 6.0) - 1.0)
                pos = 3 + t * (h - 6)
                if abs(y - pos) <= 2.2:
                    px[x, y] = boost(r, g, b, 0.55)

            elif name == 'Diagonal1':
                t = abs((f / 6.0) - 1.0)
                pos = 4 + t * (w + h - 10)
                if abs((x + y) - pos) <= 2.8:
                    px[x, y] = boost(r, g, b, 0.55)

            elif name == 'Diagonal2':
                t = abs((f / 6.0) - 1.0)
                pos = 4 + t * (w + h - 10)
                if abs(((w - 1 - x) + y) - pos) <= 2.8:
                    px[x, y] = boost(r, g, b, 0.55)

    return im


def pack_ase(name):
    rel_first = rf'.\project_deepseek\sprites\final_128_frames\{name}\{name}_00.png'
    rel_ase = rf'.\project_deepseek\ase\chars\{name}_12f.ase'
    subprocess.run(
        [LIBRE, '-b', rel_first, '--save-as', rel_ase],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    return name


def main():
    # Step 0: Rebuild refined 3-row-chest DeepSeek_Base.png & DeepSeek_Base.ase
    subprocess.run(
        [LIBRE, '-b', '--palette', PAL, r'.\project_deepseek\sprites\chars_48\_raw_B_48.png',
         '--script', r'.\project_deepseek\scripts\refine_deepseek_B_libresprite.js',
         '--save-as', r'.\project_deepseek\sprites\chars_48\DeepSeek_Base.png'],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    subprocess.run(
        [LIBRE, '-b', r'.\project_deepseek\sprites\chars_48\DeepSeek_Base.png',
         '--save-as', r'.\project_deepseek\ase\chars\DeepSeek_Base.ase'],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    print('Rebuilt 3-row-chest DeepSeek_Base.png & DeepSeek_Base.ase!')

    # Step 1: Build all 17 static 48x48 expressions via LibreSprite
    build_js_text = open(BUILD_JS_PATH, 'r', encoding='utf-8').read()
    with ThreadPoolExecutor(max_workers=6) as ex:
        for fut in as_completed([ex.submit(build_one_static, n, build_js_text) for n in ALL_17]):
            fut.result()
    print('Built all 17 static 48x48 DeepSeek-chan sprites!')

    # Step 2: Render all 17 x 12 = 204 Q-bounce character frames via LibreSprite
    anim_js_text = open(ANIM_JS_PATH, 'r', encoding='utf-8').read()
    tasks = [(n, fi) for n in ALL_17 for fi in range(12)]
    done = 0
    with ThreadPoolExecutor(max_workers=6) as ex:
        for fut in as_completed([ex.submit(render_one_frame, n, fi, anim_js_text) for n, fi in tasks]):
            fut.result()
            done += 1
    print(f'Rendered {done} LibreSprite 12-frame Q-bounce character frames (17 chars x 12 frames)!')

    # Step 3: Composite all 204 frames into crisp 128x128 unified-hotspot (32, 32) final frames with 0-overlap check
    final_root = os.path.join(PROJ, 'sprites', 'final_128_frames')
    sym_dir = os.path.join(PROJ, 'sprites', 'symbols_extracted')
    os.makedirs(final_root, exist_ok=True)
    max_ov = 0

    for name in ALL_17:
        out_dir = os.path.join(final_root, name)
        os.makedirs(out_dir, exist_ok=True)
        sym = Image.open(os.path.join(sym_dir, f'{name}.png')).convert('RGBA')
        shx, shy = SYM_HS[name]
        ox, oy = HX - shx, HY - shy
        for fi in range(12):
            body = Image.open(os.path.join(PROJ, 'sprites', 'chars_frames', name, f'{name}_{fi:02d}.png')).convert('RGBA')
            c_body = Image.new('RGBA', (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))
            c_body.alpha_composite(body.resize((96, 96), Image.NEAREST), (HX, HY))
            anim_sym = animate_ocean_symbol(sym, name, fi)
            c_sym = Image.new('RGBA', (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))
            c_sym.alpha_composite(anim_sym, (ox, oy))
            p1, p2 = c_body.load(), c_sym.load()
            ov = sum(1 for y in range(CANVAS_SIZE) for x in range(CANVAS_SIZE) if p1[x, y][3] > 0 and p2[x, y][3] > 0)
            max_ov = max(max_ov, ov)
            c_body.alpha_composite(c_sym, (0, 0))
            c_body.save(os.path.join(out_dir, f'{name}_{fi:02d}.png'))
    print(f'Composited all 204 unified 128x128 frames! max_overlap={max_ov}')

    # Step 4: Pack all 17 characters into true 12-frame .ase projects via LibreSprite
    os.makedirs(os.path.join(PROJ, 'ase', 'chars'), exist_ok=True)
    with ThreadPoolExecutor(max_workers=6) as ex:
        for fut in as_completed([ex.submit(pack_ase, n) for n in ALL_17]):
            fut.result()
    print('Exported all 17 12-frame 128x128 .ase projects via LibreSprite!')

    # Step 5: Build animated preview GIF + f07 keyframe check + hotspot crosshair check
    cols, rows, cw, ch = 6, 3, 144, 158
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
        gx, gy = 8 + 5 * cw, 8 + 2 * ch
        draw.rectangle([gx + 4, gy + 20, gx + cw - 4, gy + ch - 4], fill=(32, 34, 54, 255), outline=(88, 156, 224, 255))
        draw.text((gx + 14, gy + 44), 'DeepSeek-chan', fill=(126, 224, 255, 255))
        draw.text((gx + 14, gy + 66), 'All 17 Chibi', fill=(235, 240, 255, 255))
        draw.text((gx + 14, gy + 86), 'Zero-Jump HS', fill=(134, 244, 178, 255))
        draw.text((gx + 14, gy + 106), '12fps SDR+HDR', fill=(248, 216, 102, 255))
        gif_frames.append(sheet.convert('P', palette=Image.ADAPTIVE, colors=255))

    gif_path = os.path.join(PROJ, 'sprites', 'DeepSeekChan_17_Preview.gif')
    gif_frames[0].save(gif_path, save_all=True, append_images=gif_frames[1:], duration=83, loop=0, optimize=False)
    print('Saved preview GIF:', gif_path)

    # Save f07 bounce keyframe + crosshair inspection sheet
    check = Image.new('RGBA', (cols * cw + 16, rows * ch + 16), (26, 28, 44, 255))
    draw = ImageDraw.Draw(check)
    for idx, n in enumerate(ALL_17):
        im = Image.open(os.path.join(final_root, n, f'{n}_07.png')).convert('RGBA')
        r, c = divmod(idx, cols)
        gx, gy = 8 + c * cw, 8 + r * ch
        draw.rectangle([gx + 4, gy + 20, gx + cw - 4, gy + ch - 4], fill=(38, 42, 64, 255), outline=(88, 94, 138, 255))
        draw.text((gx + 6, gy + 4), f'{n} f07', fill=(235, 240, 255, 255))
        px0, py0 = gx + 8, gy + 24
        check.paste(im, (px0, py0), im)
        draw.line([(px0 + HX, py0), (px0 + HX, py0 + 127)], fill=(255, 70, 90, 140), width=1)
        draw.line([(px0, py0 + HY), (px0 + 127, py0 + HY)], fill=(255, 70, 90, 140), width=1)
    check.save(os.path.join(PROJ, 'sprites', '_all17_f07_hotspot_check.png'))

    # Save 12-frame strip of Normal (to visually inspect Q-bounce, whale fin flap, ahoge sway, hands!)
    strip = Image.new('RGBA', (12 * 104 + 16, 130), (34, 38, 56, 255))
    sdraw = ImageDraw.Draw(strip)
    for fi in range(12):
        fr = Image.open(os.path.join(PROJ, 'sprites', 'chars_frames', 'Normal', f'Normal_{fi:02d}.png')).convert('RGBA')
        sdraw.text((12 + fi * 104, 6), f'f{fi:02d}', fill=(200, 230, 255, 255))
        strip.alpha_composite(fr.resize((96, 96), Image.NEAREST), (8 + fi * 104, 24))
    strip.save(os.path.join(PROJ, 'sprites', '_normal_12f_strip.png'))
    print('Saved _all17_f07_hotspot_check.png and _normal_12f_strip.png')


if __name__ == '__main__':
    main()
