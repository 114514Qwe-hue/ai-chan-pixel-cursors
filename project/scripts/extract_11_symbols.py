import os
import json
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DRAFTS = os.path.join(ROOT, 'reference', 'drafts')
OUT_DIR = os.path.join(ROOT, 'project', 'sprites', 'symbols_extracted')
os.makedirs(OUT_DIR, exist_ok=True)


def is_green(r, g, b):
    # Pure bright green screen #00FF00 plus JPEG ringing halo around green
    return (g > 130 and g - max(r, b) > 48) or (g > 100 and r < 95 and b < 95 and g - r > 38 and g - b > 38)


def snap_color(r, g, b):
    # Clean any slight green JPEG bleed on dark outlines or light pixels
    if r < 68 and g < 75 and b < 78:
        return (18, 15, 26, 255)  # crisp #120f1a outline
    # Remove subtle green tint on boundary pixels where g slightly exceeds r and b on purple/blue/white
    if g > max(r, b) + 12 and not (r > 170 and g > 140 and b < 110):  # protect gold!
        g = max(r, b)
    return (r, g, b, 255)


def extract_grid_sprite(im, bbox, gw, gh):
    """Sample exact center of each native pixel cell (gw x gh) inside bbox."""
    x0, y0, x1, y1 = bbox
    bw = x1 - x0 + 1
    bh = y1 - y0 + 1
    px = im.load()
    out = Image.new('RGBA', (gw, gh), (0, 0, 0, 0))
    opx = out.load()

    for gy in range(gh):
        # Sample small 3x3 patch around cell center and take median/non-green representative
        cy = int(round(y0 + (gy + 0.5) * bh / gh))
        for gx in range(gw):
            cx = int(round(x0 + (gx + 0.5) * bw / gw))
            samples = []
            green_cnt = 0
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    sx = min(im.width - 1, max(0, cx + dx))
                    sy = min(im.height - 1, max(0, cy + dy))
                    r, g, b = px[sx, sy][:3]
                    if is_green(r, g, b):
                        green_cnt += 1
                    else:
                        samples.append((r, g, b))
            if green_cnt >= 5 or not samples:
                continue
            # Median per channel among non-green samples for ultra-clean JPEG de-ringing
            rs = sorted(s[0] for s in samples)
            gs = sorted(s[1] for s in samples)
            bs = sorted(s[2] for s in samples)
            m = len(samples) // 2
            opx[gx, gy] = snap_color(rs[m], gs[m], bs[m])
    return out


def trim_transparent(im):
    bb = im.getbbox()
    return im.crop(bb) if bb else im


def main():
    im_dir = Image.open(os.path.join(DRAFTS, 'symbols_directional_raw.jpg')).convert('RGB')
    im_util = Image.open(os.path.join(DRAFTS, 'symbols_utility_raw.jpg')).convert('RGB')

    specs = [
        # (name, src_im, bbox, native_gw, native_gh)
        ('Move',        im_dir,  (42, 42, 373, 373),   32, 32),
        ('Horizontal',  im_dir,  (458, 146, 789, 269), 32, 12),
        ('Vertical',    im_dir,  (978, 42, 1101, 373), 12, 32),
        ('Diagonal1',   im_dir,  (73, 489, 342, 758),  26, 26),
        ('Diagonal2',   im_dir,  (489, 489, 758, 758), 26, 26),
        ('Alternate',   im_dir,  (936, 478, 1143, 769),20, 28),
        ('Busy',        im_util, (82, 82, 333, 333),   28, 28),
        ('Precision',   im_util, (497, 82, 750, 333),  28, 28),
        ('Text',        im_util, (986, 82, 1093, 333), 12, 28),
        ('Handwriting', im_util, (82, 498, 333, 749),  28, 28),
        ('Pin',         im_util, (552, 498, 695, 749), 16, 28),
    ]

    extracted = {}
    for name, src, box, gw, gh in specs:
        sp = extract_grid_sprite(src, box, gw, gh)
        sp = trim_transparent(sp)
        sp.save(os.path.join(OUT_DIR, f'{name}.png'))
        extracted[name] = sp
        print(f'Extracted {name:12s}: {sp.size}')

    # Verify exact extraction on dark background (4x zoom)
    cols, rows = 4, 3
    cw, ch = 160, 170
    sheet = Image.new('RGBA', (cols*cw + 16, rows*ch + 16), (26, 28, 44, 255))
    draw = ImageDraw.Draw(sheet)
    for idx, (name, _, _, _, _) in enumerate(specs):
        sp = extracted[name]
        r, c = divmod(idx, cols)
        ox, oy = 8 + c*cw, 8 + r*ch
        draw.rectangle([ox+4, oy+22, ox+cw-4, oy+ch-4], fill=(38, 42, 64, 255), outline=(92, 98, 142, 255))
        draw.text((ox+8, oy+5), f'{name} ({sp.width}x{sp.height})', fill=(235, 240, 255, 255))
        up = sp.resize((sp.width*4, sp.height*4), Image.NEAREST)
        px_x = ox + 4 + (cw - 8 - up.width) // 2
        px_y = oy + 22 + (ch - 26 - up.height) // 2
        sheet.paste(up, (px_x, px_y), up)
    sheet.save(os.path.join(OUT_DIR, '_extracted_check.png'))
    print('Saved _extracted_check.png')


if __name__ == '__main__':
    main()
