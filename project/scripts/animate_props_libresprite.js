// LibreSprite v1.3 native 12-frame animation renderer for all 11 Gemini theme props
// Globals injected per run: PROP_NAME (string), FRAME_INDEX (0..11)

function renderPropFrame(propName, f) {
  const sprite = app.activeSprite;
  const col = app.pixelColor;
  const img = sprite.layer(0).cel(0).image;
  const W = img.width;
  const H = img.height;

  const src = img.getImageData();
  const out = new Uint8Array(src.length);
  for (let i = 0; i < src.length; i++) out[i] = src[i];

  function getPx(buf, x, y) {
    if (x < 0 || x >= W || y < 0 || y >= H) return [0, 0, 0, 0];
    const i = (y * W + x) * 4;
    return [buf[i], buf[i+1], buf[i+2], buf[i+3]];
  }
  function setPx(buf, x, y, r, g, b, a) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const i = (y * W + x) * 4;
    buf[i] = r; buf[i+1] = g; buf[i+2] = b; buf[i+3] = a;
  }
  function clamp(v) { return v < 0 ? 0 : (v > 255 ? 255 : (v | 0)); }

  // Helper: draw crisp pixel sparkle (size 0=off, 1=dot, 2=plus)
  function drawSparkle(cx, cy, size, r, g, b) {
    if (size <= 0) return;
    setPx(out, cx, cy, 255, 255, 255, 255);
    if (size >= 2) {
      setPx(out, cx - 1, cy, r, g, b, 255);
      setPx(out, cx + 1, cy, r, g, b, 255);
      setPx(out, cx, cy - 1, r, g, b, 255);
      setPx(out, cx, cy + 1, r, g, b, 255);
    }
  }

  // Helper: detect crystal (blue/purple/white jewel) pixels vs gold/outline
  function isCrystal(r, g, b, a) {
    if (a === 0) return false;
    if (r < 40 && g < 40 && b < 55) return false; // dark outline
    return (b >= r - 25 && b > 120) || (r > 190 && g > 190 && b > 220);
  }

  const phase = (f / 12.0) * Math.PI * 2.0;
  const pulse = 0.5 + 0.5 * Math.sin(phase); // 0..1 smooth wave
  const expand = (f >= 4 && f <= 7) ? 1 : 0; // gentle 1px outward breath

  // ------------------------------------------------------------------
  // 1. Structural gentle 1px breath for Precision & Axis-Aligned Arrow/Move props
  //    (Diagonal1/Diagonal2 stay rock-solid with shimmer + corner sparkles to avoid diagonal seam gaps)
  // ------------------------------------------------------------------
  if (expand === 1 && (propName === "Precision" || propName === "Horizontal" || propName === "Vertical" || propName === "Move")) {
    const tmp = new Uint8Array(src.length);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const p = getPx(src, x, y);
        if (p[3] === 0) continue;
        const dx = x - 24;
        const dy = y - 24;
        let nx = x, ny = y;
        if (propName === "Precision") {
          // Keep exact center dot fixed; shift 4 blades outward 1px
          if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
            nx = x; ny = y;
          } else {
            if (dx > 2) nx = x + 1; else if (dx < -2) nx = x - 1;
            if (dy > 2) ny = y + 1; else if (dy < -2) ny = y - 1;
          }
        } else if (propName === "Horizontal") {
          if (dx > 8) nx = x + 1; else if (dx < -8) nx = x - 1;
        } else if (propName === "Vertical") {
          if (dy > 8) ny = y + 1; else if (dy < -8) ny = y - 1;
        } else if (propName === "Diagonal1") {
          if (dx > 7 && dy > 7) { nx = x + 1; ny = y + 1; }
          else if (dx < -7 && dy < -7) { nx = x - 1; ny = y - 1; }
        } else if (propName === "Diagonal2") {
          if (dx > 7 && dy < -7) { nx = x + 1; ny = y - 1; }
          else if (dx < -7 && dy > 7) { nx = x - 1; ny = y + 1; }
        } else if (propName === "Move") {
          if (dx > 8 && Math.abs(dy) <= 7) nx = x + 1;
          else if (dx < -8 && Math.abs(dy) <= 7) nx = x - 1;
          else if (dy > 8 && Math.abs(dx) <= 7) ny = y + 1;
          else if (dy < -8 && Math.abs(dx) <= 7) ny = y - 1;
        }
        setPx(tmp, nx, ny, p[0], p[1], p[2], p[3]);
      }
    }
    // Fill any 1px seam gap created at the split boundary by copying from src where tmp is transparent
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const tp = getPx(tmp, x, y);
        if (tp[3] === 0) {
          const sp = getPx(src, x, y);
          if (sp[3] > 0) {
            // Only fill interior seam (not outer tips)
            const dx = Math.abs(x - 24), dy = Math.abs(y - 24);
            if (propName !== "Precision" && (dx <= 10 && dy <= 10)) {
              setPx(tmp, x, y, sp[0], sp[1], sp[2], sp[3]);
            }
          }
        }
      }
    }
    for (let i = 0; i < out.length; i++) out[i] = tmp[i];
  }

  // ------------------------------------------------------------------
  // 2. Crystal shimmer wave (all 11 props)
  // ------------------------------------------------------------------
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = getPx(out, x, y);
      if (!isCrystal(p[0], p[1], p[2], p[3])) continue;

      let wave = 0;
      if (propName === "Busy" || propName === "Pin") {
        // Rotating angular shimmer around star center
        const cy = (propName === "Pin") ? 17 : 24;
        const ang = Math.atan2(y - cy, x - 24);
        wave = Math.sin(ang * 2.0 - phase);
      } else if (propName === "Alternate") {
        // Upward flowing energy wave
        wave = Math.sin((y * 0.25) + phase);
      } else if (propName === "Handwriting") {
        // Flowing along pen body toward bottom-left nib
        wave = Math.sin(((x - y) * 0.18) + phase);
      } else if (propName === "Text") {
        // Vertical breathing pulse from center crystal
        wave = Math.cos(Math.abs(y - 24) * 0.22 - phase);
      } else {
        // Radial shimmer from center star outward
        const dist = Math.sqrt((x - 24)*(x - 24) + (y - 24)*(y - 24));
        wave = Math.sin(dist * 0.30 - phase);
      }

      if (wave > 0.35) {
        const boost = (wave - 0.35) * 70;
        const nr = clamp(p[0] + boost * 0.85);
        const ng = clamp(p[1] + boost * 0.90);
        const nb = clamp(p[2] + boost * 1.00);
        setPx(out, x, y, nr, ng, nb, 255);
      }
    }
  }

  // ------------------------------------------------------------------
  // 3. Dedicated crisp sparkles per prop
  // ------------------------------------------------------------------
  const spA = (f % 6 === 0 || f % 6 === 1) ? 2 : ((f % 6 === 2 || f % 6 === 5) ? 1 : 0);
  const spB = ((f + 3) % 6 === 0 || (f + 3) % 6 === 1) ? 2 : (((f + 3) % 6 === 2 || (f + 3) % 6 === 5) ? 1 : 0);

  if (propName === "Busy") {
    drawSparkle(36, 12, spA, 255, 232, 130);
    drawSparkle(12, 35, spB, 255, 232, 130);
    drawSparkle(13, 13, spB > 0 ? 1 : 0, 168, 210, 255);
    drawSparkle(35, 35, spA > 0 ? 1 : 0, 220, 160, 255);
  } else if (propName === "Text") {
    drawSparkle(14, 18, spA, 255, 232, 130);
    drawSparkle(34, 17, spB, 255, 232, 130);
    drawSparkle(13, 30, spB, 168, 210, 255);
    drawSparkle(34, 31, spA, 220, 160, 255);
  } else if (propName === "Handwriting") {
    // Keep nib contour 100% clean (no blue overlay near nib); subtle gold glint near upper-right tail star
    drawSparkle(42, 6, spA > 0 ? 1 : 0, 255, 232, 130);
  } else if (propName === "Alternate") {
    drawSparkle(12, 13, spA, 168, 210, 255);
    drawSparkle(36, 13, spB, 220, 160, 255);
  } else if (propName === "Pin") {
    drawSparkle(12, 10, spA, 255, 232, 130);
    drawSparkle(36, 10, spB, 168, 210, 255);
  } else if (propName === "Diagonal1") {
    drawSparkle(35, 13, spA, 255, 232, 130);
    drawSparkle(13, 35, spB, 168, 210, 255);
  } else if (propName === "Diagonal2") {
    drawSparkle(13, 13, spA, 255, 232, 130);
    drawSparkle(35, 35, spB, 220, 160, 255);
  }

  img.putImageData(out);
}

renderPropFrame(PROP_NAME, FRAME_INDEX);
