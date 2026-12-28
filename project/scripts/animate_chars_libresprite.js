// LibreSprite v1.3 native 12-frame Q-bounce animation renderer for all 6 Gemini-chan character cursors
// Features:
//   1. Q-bounce head squash/stretch rhythm (dy=+1 on f=2,3,7) while collar/desk edge stays anchored
//   2. Cat ear secondary motion + playful ear twitch (f=3,4 follow-through; f=9,10 twitch)
//   3. Alternating bouncing/patting little hands on the bottom edge (left up f=1..4, right up f=7..10)
//   4. Flowing hair motion (delayed ahoge sway + side hair wisp bounce + lower curl sway)
//   5. Per-cursor iconic expression & badge animation (hotspots 100% static!)
// Globals injected per run: CHAR_NAME, FRAME_INDEX (0..11)

function renderCharFrame(charName, f) {
  const sprite = app.activeSprite;
  const img = sprite.layer(0).cel(0).image;
  const W = img.width;
  const H = img.height;
  const src = img.getImageData();
  const out = new Uint8Array(src.length);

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
  function hexRGB(h) {
    const v = parseInt(h.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255, 255];
  }
  function putList(pts, rgba) {
    for (let i = 0; i < pts.length; i++) setPx(out, pts[i][0], pts[i][1], rgba[0], rgba[1], rgba[2], rgba[3]);
  }
  function isIconRegion(x, y) {
    // Top-left cursor icon zone stays 100% outside head bounce!
    return (x <= 18 && y <= 17);
  }
  function isLeftHand(x, y) {
    return (x >= 15 && x <= 20 && y >= 44 && y <= 47);
  }
  function isRightHand(x, y) {
    return (x >= 35 && x <= 40 && y >= 44 && y <= 47);
  }
  function isCollarBase(x, y) {
    return (x >= 21 && x <= 34 && y >= 43 && y <= 47);
  }
  function isLeftEarTip(x, y) {
    return (x >= 13 && x <= 19 && y >= 18 && y <= 22);
  }
  function isRightEarTip(x, y) {
    return (x >= 37 && x <= 43 && y >= 18 && y <= 22);
  }
  function isLeftWisp(x, y) {
    return (x >= 8 && x <= 12 && y >= 34 && y <= 37);
  }
  function isRightWisp(x, y) {
    return (x >= 44 && x <= 47 && y >= 34 && y <= 37);
  }
  function isLeftCurl(x, y) {
    return (x >= 10 && x <= 14 && y >= 39 && y <= 46);
  }
  function isRightCurl(x, y) {
    return (x >= 41 && x <= 45 && y >= 39 && y <= 46);
  }

  // Q-bounce schedule (12 frames):
  // Head squashes down +1px on f=2,3 and f=7 for lively double-bounce feel
  const headDy = (f === 2 || f === 3 || f === 7) ? 1 : 0;

  // Cat ear follow-through (1 frame delayed after bounce) + playful twitch on f=9,10
  const leftEarDy  = (f === 3 || f === 4) ? 1 : ((f === 9) ? 1 : 0);
  const rightEarDy = (f === 3 || f === 4) ? 1 : ((f === 10) ? 1 : 0);

  // Side hair wisps & curls secondary sway (1 frame delayed after bounce)
  const wispDy = (f === 3 || f === 4 || f === 8) ? 1 : 0;
  const curlDx = (f === 3 || f === 4 || f === 5) ? -1 : ((f === 8 || f === 9) ? 1 : 0);

  // Hands alternating cute tap/bounce up -1px
  const leftHandDy  = (f >= 1 && f <= 4) ? -1 : 0;
  const rightHandDy = (f >= 7 && f <= 10) ? -1 : 0;

  // ------------------------------------------------------------------
  // Pass 1: Copy static collar/desk anchor & top-left icon zone
  // ------------------------------------------------------------------
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (isIconRegion(x, y) || isCollarBase(x, y)) {
        const p = getPx(src, x, y);
        if (p[3] > 0) setPx(out, x, y, p[0], p[1], p[2], p[3]);
      }
    }
  }

  // ------------------------------------------------------------------
  // Pass 2: Draw lower flowing curls with gentle horizontal sway (seamless, zero 1px gap!)
  // ------------------------------------------------------------------
  for (let y = 39; y <= 46; y++) {
    for (let x = 10; x <= 15; x++) {
      const p = getPx(src, x, y);
      if (p[3] > 0) {
        const ny = Math.min(46, y + (headDy && y < 44 ? 1 : 0));
        // Keep base inner column anchored so swaying outer tip never leaves a seam
        if (y >= 42 && curlDx < 0 && x === 14) {
          setPx(out, x, ny, p[0], p[1], p[2], p[3]);
        }
        const nx = x + (y >= 42 && x <= 14 ? curlDx : 0);
        setPx(out, nx, ny, p[0], p[1], p[2], p[3]);
      }
    }
    for (let x = 40; x <= 45; x++) {
      const p = getPx(src, x, y);
      if (p[3] > 0) {
        const ny = Math.min(46, y + (headDy && y < 44 ? 1 : 0));
        if (y >= 42 && curlDx < 0 && x === 41) {
          setPx(out, x, ny, p[0], p[1], p[2], p[3]);
        }
        const nx = x - (y >= 42 && x >= 41 ? curlDx : 0);
        setPx(out, nx, ny, p[0], p[1], p[2], p[3]);
      }
    }
  }

  // ------------------------------------------------------------------
  // Pass 3: Draw main character head with Q-bounce (headDy),
  //         plus seamless vertical cat-ear squash & side wisp bounce
  // ------------------------------------------------------------------
  for (let y = 14; y <= 43; y++) {
    for (let x = 8; x <= 47; x++) {
      if (isIconRegion(x, y)) continue;
      if (isLeftCurl(x, y) || isRightCurl(x, y)) continue;
      if (isCollarBase(x, y) && y >= 43) continue;
      if (x >= 25 && x <= 32 && y >= 14 && y <= 18) continue;

      const p = getPx(src, x, y);
      if (p[3] === 0) continue;

      let dy = headDy;
      if (isLeftEarTip(x, y)) {
        dy = Math.min(2, headDy + leftEarDy);
      } else if (isRightEarTip(x, y)) {
        dy = Math.min(2, headDy + rightEarDy);
      } else if (isLeftWisp(x, y)) {
        dy = wispDy;
      } else if (isRightWisp(x, y)) {
        dy = wispDy;
      }

      const ny = y + dy;
      if (ny <= 45) {
        setPx(out, x, ny, p[0], p[1], p[2], p[3]);
      }
    }
  }

  // Fill any 1px gap between ear tip & ear base when ear bobs down/out
  const C_K = hexRGB("#120f1a");
  const C_EAR_OUT = hexRGB("#a2a6f4");
  if (leftEarDy > 0) {
    // ensure ear base continuity
    const b1 = getPx(out, 16, 22 + headDy);
    if (b1[3] === 0) setPx(out, 16, 22 + headDy, C_EAR_OUT[0], C_EAR_OUT[1], C_EAR_OUT[2], 255);
  }
  if (rightEarDy > 0) {
    const b2 = getPx(out, 40, 22 + headDy);
    if (b2[3] === 0) setPx(out, 40, 22 + headDy, C_EAR_OUT[0], C_EAR_OUT[1], C_EAR_OUT[2], 255);
  }

  // ------------------------------------------------------------------
  // Pass 4: Delayed elastic Ahoge sway (attached to headDy!)
  // ------------------------------------------------------------------
  const C_HAIR_LT = hexRGB("#a2a6f4");
  const ay = headDy;
  if (f >= 2 && f <= 5) {
    // Sway right
    putList([[29,14+ay],[30,14+ay],[28,15+ay],[31,15+ay],[27,16+ay],[29,16+ay],[26,17+ay],[28,17+ay],[26,18+ay],[28,18+ay]], C_K);
    putList([[29,15+ay],[30,15+ay],[28,16+ay],[27,17+ay],[27,18+ay]], C_HAIR_LT);
  } else if (f >= 8 && f <= 10) {
    // Sway left/perky
    putList([[27,14+ay],[28,14+ay],[29,14+ay],[26,15+ay],[30,15+ay],[26,16+ay],[28,16+ay],[26,17+ay],[28,17+ay],[26,18+ay],[28,18+ay]], C_K);
    putList([[27,15+ay],[28,15+ay],[29,15+ay],[27,16+ay],[27,17+ay],[27,18+ay]], C_HAIR_LT);
  } else {
    // Default neutral ahoge shifted by headDy
    for (let y = 14; y <= 18; y++) {
      for (let x = 25; x <= 32; x++) {
        const p = getPx(src, x, y);
        if (p[3] > 0) setPx(out, x, y + ay, p[0], p[1], p[2], p[3]);
      }
    }
  }

  // ------------------------------------------------------------------
  // Pass 5: Alternating bouncy little hands on bottom edge (drawn on top!)
  // ------------------------------------------------------------------
  for (let y = 44; y <= 47; y++) {
    for (let x = 15; x <= 20; x++) {
      const p = getPx(src, x, y);
      if (p[3] > 0) setPx(out, x, y + leftHandDy, p[0], p[1], p[2], p[3]);
    }
    for (let x = 35; x <= 40; x++) {
      const p = getPx(src, x, y);
      if (p[3] > 0) setPx(out, x, y + rightHandDy, p[0], p[1], p[2], p[3]);
    }
  }
  // Clean bottom black outline under raised hand so no jagged gap appears
  if (leftHandDy < 0) {
    for (let x = 16; x <= 19; x++) setPx(out, x, 47, 0, 0, 0, 0);
    for (let x = 16; x <= 19; x++) setPx(out, x, 46, C_K[0], C_K[1], C_K[2], 255);
  }
  if (rightHandDy < 0) {
    for (let x = 36; x <= 39; x++) setPx(out, x, 47, 0, 0, 0, 0);
    for (let x = 36; x <= 39; x++) setPx(out, x, 46, C_K[0], C_K[1], C_K[2], 255);
  }

  // ------------------------------------------------------------------
  // Pass 6: Shimmering Gemini Hairpin & Chest Star (follows headDy!)
  // ------------------------------------------------------------------
  const STAR_COLS = [hexRGB("#76bcff"), hexRGB("#a8c8ff"), hexRGB("#d48cff"), hexRGB("#9e84ff")];
  const C_WHITE = hexRGB("#ffffff");
  const C_GOLD_HI = hexRGB("#fff6c2");
  const phase = Math.floor(f / 3) % 4;
  setPx(out, 38, 29 + headDy, ...STAR_COLS[(0 + phase) % 4]);
  setPx(out, 39, 28 + headDy, ...STAR_COLS[(1 + phase) % 4]);
  setPx(out, 40, 29 + headDy, ...STAR_COLS[(2 + phase) % 4]);
  setPx(out, 39, 30 + headDy, ...STAR_COLS[(3 + phase) % 4]);
  if (f === 4 || f === 10) {
    setPx(out, 39, 27 + headDy, ...C_GOLD_HI);
    setPx(out, 37, 29 + headDy, ...C_GOLD_HI);
    setPx(out, 27, 44, ...C_WHITE);
  } else {
    setPx(out, 27, 44, ...STAR_COLS[(0 + phase) % 4]);
    setPx(out, 28, 44, ...STAR_COLS[(2 + phase) % 4]);
    setPx(out, 27, 45, ...STAR_COLS[(3 + phase) % 4]);
    setPx(out, 28, 45, ...STAR_COLS[(1 + phase) % 4]);
  }

  // ------------------------------------------------------------------
  // Pass 7: Per-character expression & top-left icon animation
  // ------------------------------------------------------------------
  const C_SKIN = hexRGB("#ffeadc");
  const C_BLUSH = hexRGB("#ee92ae");
  const C_BLUSH2 = hexRGB("#f66a98");
  const C_LASH = hexRGB("#602e34");
  const C_TR = hexRGB("#76d4ff");
  const C_T2 = hexRGB("#d8f4ff");
  const C_ARROW_LT = hexRGB("#d6daff");

  if (charName === "Normal") {
    // Natural blink on f=6,7,8 (follows headDy!)
    if (f === 6 || f === 8) {
      putList([[20,33+headDy],[21,33+headDy],[22,33+headDy],[23,33+headDy],[24,33+headDy]], C_SKIN);
      putList([[20,34+headDy],[21,34+headDy],[22,34+headDy],[23,34+headDy]], C_K);
      putList([[24,34+headDy],[20,35+headDy]], C_LASH);
      putList([[21,35+headDy],[22,35+headDy],[23,35+headDy],[24,35+headDy]], hexRGB("#b02466"));
      putList([[22,35+headDy]], C_WHITE);

      putList([[31,33+headDy],[32,33+headDy],[33,33+headDy],[34,33+headDy],[35,33+headDy]], C_SKIN);
      putList([[31,34+headDy],[35,35+headDy]], C_LASH);
      putList([[32,34+headDy],[33,34+headDy],[34,34+headDy],[35,34+headDy]], C_K);
      putList([[31,35+headDy],[32,35+headDy],[33,35+headDy],[34,35+headDy]], hexRGB("#ce7e22"));
      putList([[32,35+headDy]], C_WHITE);
    } else if (f === 7) {
      for (let y = 33; y <= 37; y++) {
        for (let x = 20; x <= 24; x++) setPx(out, x, y + headDy, ...C_SKIN);
        for (let x = 31; x <= 35; x++) setPx(out, x, y + headDy, ...C_SKIN);
      }
      putList([[21,35+headDy],[22,35+headDy],[23,35+headDy],[32,35+headDy],[33,35+headDy],[34,35+headDy]], C_K);
      putList([[20,36+headDy],[24,36+headDy],[31,36+headDy],[35,36+headDy]], C_LASH);
      putList([[21,37+headDy],[22,37+headDy],[23,37+headDy],[32,37+headDy],[33,37+headDy],[34,37+headDy]], C_BLUSH);
    }
    // Subtle arrow sheen
    if (f === 1) putList([[3,5],[3,6],[4,6]], C_ARROW_LT);
    else if (f === 2) { putList([[4,7],[5,7],[5,8],[6,8]], C_ARROW_LT); putList([[3,6]], C_WHITE); }
    else if (f === 3) putList([[6,9],[7,9],[5,9]], C_ARROW_LT);
  }
  else if (charName === "Link") {
    // Cheerful left-eye blink at f=7 while right eye stays winking!
    if (f === 7) {
      for (let y = 33; y <= 37; y++)
        for (let x = 20; x <= 24; x++) setPx(out, x, y + headDy, ...C_SKIN);
      putList([[21,35+headDy],[22,35+headDy],[23,35+headDy]], C_K);
      putList([[20,36+headDy],[24,36+headDy]], C_LASH);
      putList([[21,37+headDy],[22,37+headDy],[23,37+headDy]], C_BLUSH);
    }
  }
  else if (charName === "Working") {
    // Spin/shimmer the mini Gemini star next to the arrow (x=11..17, y=6..12)
    setPx(out, 13, 9, ...STAR_COLS[(0 + f) % 4]);
    setPx(out, 14, 8, ...STAR_COLS[(1 + f) % 4]);
    setPx(out, 15, 9, ...STAR_COLS[(2 + f) % 4]);
    setPx(out, 14, 10, ...STAR_COLS[(3 + f) % 4]);
    if (f % 3 === 0) {
      setPx(out, 14, 7, ...C_GOLD_HI);
      setPx(out, 12, 9, ...C_GOLD_HI);
    }
  }
  else if (charName === "Help") {
    // Bounce the '?' icon gently up 1px on f=2..5 (arrow at x=0..10 stays 100% static!)
    const qDy = (f >= 2 && f <= 5) ? -1 : 0;
    if (qDy !== 0) {
      for (let y = 3; y <= 16; y++)
        for (let x = 11; x <= 18; x++) setPx(out, x, y, 0, 0, 0, 0);
      for (let y = 4; y <= 15; y++)
        for (let x = 11; x <= 18; x++) {
          const p = getPx(src, x, y);
          if (p[3] > 0) setPx(out, x, y + qDy, p[0], p[1], p[2], p[3]);
        }
    }
  }
  else if (charName === "Unavailable") {
    // Sparkling animated tears trembling & dripping 1px down cheeks
    const tearDy = (f >= 4 && f <= 9) ? 1 : 0;
    setPx(out, 20, 38 + headDy + tearDy, ...C_TR);
    setPx(out, 35, 38 + headDy + tearDy, ...C_TR);
    if (f % 2 === 0) {
      setPx(out, 21, 36 + headDy, ...C_WHITE);
      setPx(out, 34, 36 + headDy, ...C_WHITE);
    } else {
      setPx(out, 21, 36 + headDy, ...C_T2);
      setPx(out, 34, 36 + headDy, ...C_T2);
    }
    // Subtle pulse on prohibition sign highlight
    if (f >= 5 && f <= 8) {
      setPx(out, 5, 4, ...C_WHITE);
      setPx(out, 4, 5, ...C_WHITE);
    }
  }
  else if (charName === "Person") {
    // Heartbeat bounce up 1px on f=2,3 and f=7,8 + shy blush glow
    const hDy = (f === 2 || f === 3 || f === 7 || f === 8) ? -1 : 0;
    if (hDy !== 0) {
      for (let y = 4; y <= 15; y++)
        for (let x = 10; x <= 18; x++) setPx(out, x, y, 0, 0, 0, 0);
      for (let y = 6; y <= 13; y++)
        for (let x = 10; x <= 18; x++) {
          const p = getPx(src, x, y);
          if (p[3] > 0) setPx(out, x, y + hDy, p[0], p[1], p[2], p[3]);
        }
      // Extra rosy blush pulse
      putList([[20,38+headDy],[22,38+headDy],[33,38+headDy],[35,38+headDy]], C_BLUSH2);
    }
  }
  else if (charName === "Busy") {
    // Sweat drop slides gently 1px down on f=4..8 + sparkling star-pupil twinkle
    const C_T1 = hexRGB("#76d4ff");
    const swDy = (f >= 4 && f <= 8) ? 1 : 0;
    if (swDy !== 0) {
      // Clear original sweat drop position at headDy and redraw +1px down
      for (let y = 21; y <= 25; y++)
        for (let x = 8; x <= 10; x++) setPx(out, x, y + headDy, 0, 0, 0, 0);
      putList([[9,21+headDy+swDy],[8,22+headDy+swDy],[10,22+headDy+swDy],[8,23+headDy+swDy],[10,23+headDy+swDy],[8,24+headDy+swDy],[10,24+headDy+swDy],[9,25+headDy+swDy]], C_K);
      setPx(out, 9, 22 + headDy + swDy, ...C_WHITE);
      setPx(out, 9, 23 + headDy + swDy, ...C_T2);
      setPx(out, 9, 24 + headDy + swDy, ...C_T1);
    }
    if (f % 4 === 0 || f % 4 === 1) {
      setPx(out, 23, 34 + headDy, ...C_WHITE);
      setPx(out, 33, 34 + headDy, ...C_WHITE);
    }
  }
  else if (charName === "Precision") {
    // Crisp sniper lock-on eye glint on f=5,6
    if (f === 5 || f === 6) {
      setPx(out, 22, 35 + headDy, ...C_WHITE);
      setPx(out, 23, 35 + headDy, ...C_T2);
      setPx(out, 33, 35 + headDy, ...C_WHITE);
      setPx(out, 32, 35 + headDy, ...C_T2);
    }
  }
  else if (charName === "Text") {
    // Polite blink at f=7 while keeping attentive typing rhythm
    if (f === 7) {
      for (let y = 33; y <= 37; y++) {
        for (let x = 20; x <= 24; x++) setPx(out, x, y + headDy, ...C_SKIN);
        for (let x = 31; x <= 35; x++) setPx(out, x, y + headDy, ...C_SKIN);
      }
      putList([[21,35+headDy],[22,35+headDy],[23,35+headDy],[32,35+headDy],[33,35+headDy],[34,35+headDy]], C_K);
      putList([[20,36+headDy],[24,36+headDy],[31,36+headDy],[35,36+headDy]], C_LASH);
      putList([[21,37+headDy],[22,37+headDy],[23,37+headDy],[32,37+headDy],[33,37+headDy],[34,37+headDy]], C_BLUSH);
    }
  }
  else if (charName === "Handwriting") {
    // Playful blink at f=7 while tiny tongue stays cute!
    if (f === 7) {
      for (let y = 33; y <= 37; y++) {
        for (let x = 20; x <= 24; x++) setPx(out, x, y + headDy, ...C_SKIN);
        for (let x = 31; x <= 35; x++) setPx(out, x, y + headDy, ...C_SKIN);
      }
      putList([[21,35+headDy],[22,35+headDy],[23,35+headDy],[32,35+headDy],[33,35+headDy],[34,35+headDy]], C_K);
      putList([[20,36+headDy],[24,36+headDy],[31,36+headDy],[35,36+headDy]], C_LASH);
      putList([[21,37+headDy],[22,37+headDy],[23,37+headDy],[32,37+headDy],[33,37+headDy],[34,37+headDy]], C_BLUSH);
    }
  }
  else if (charName === "Alternate") {
    // Starry upward-gaze eye twinkle on f=3,4 and f=9,10
    if (f === 3 || f === 4 || f === 9 || f === 10) {
      setPx(out, 23, 36 + headDy, ...C_WHITE);
      setPx(out, 33, 36 + headDy, ...C_WHITE);
    }
  }
  else if (charName === "Pin") {
    // Happy rosy cheek pulse on f=2,3 and f=7,8
    if (f === 2 || f === 3 || f === 7 || f === 8) {
      putList([[20,38+headDy],[21,38+headDy],[34,38+headDy],[35,38+headDy]], C_BLUSH2);
    }
  }
  else if (charName === "Move") {
    // Effort rosy cheek puff pulse on f=2,3,7,8
    if (f === 2 || f === 3 || f === 7 || f === 8) {
      putList([[19,38+headDy],[22,38+headDy],[33,38+headDy],[36,38+headDy]], C_BLUSH2);
    }
  }
  else if (charName === "Horizontal") {
    // Lively eyes glancing left (f=0..5) then right (f=6..11)!
    if (f >= 6) {
      const C_M1 = hexRGB("#f6529e"), C_Y1 = hexRGB("#ffd048");
      // Shift left eye gaze right
      putList([[20,36+headDy],[20,37+headDy]], C_WHITE);
      putList([[22,35+headDy],[23,35+headDy],[22,36+headDy],[23,36+headDy],[24,36+headDy]], C_M1);
      setPx(out, 23, 35 + headDy, ...C_WHITE);
      // Shift right eye gaze right
      putList([[31,36+headDy],[31,37+headDy]], C_WHITE);
      putList([[33,35+headDy],[34,35+headDy],[33,36+headDy],[34,36+headDy],[35,36+headDy]], C_Y1);
      setPx(out, 34, 35 + headDy, ...C_WHITE);
    }
  }
  else if (charName === "Vertical") {
    // Bright cheerful blink at f=7
    if (f === 7) {
      for (let y = 33; y <= 37; y++) {
        for (let x = 20; x <= 24; x++) setPx(out, x, y + headDy, ...C_SKIN);
        for (let x = 31; x <= 35; x++) setPx(out, x, y + headDy, ...C_SKIN);
      }
      putList([[21,35+headDy],[22,35+headDy],[23,35+headDy],[32,35+headDy],[33,35+headDy],[34,35+headDy]], C_K);
      putList([[20,36+headDy],[24,36+headDy],[31,36+headDy],[35,36+headDy]], C_LASH);
      putList([[21,37+headDy],[22,37+headDy],[23,37+headDy],[32,37+headDy],[33,37+headDy],[34,37+headDy]], C_BLUSH);
    }
  }
  else if (charName === "Diagonal1") {
    // Cheeky left-eye wink at f=7 (keeping fang smirk!)
    if (f === 7) {
      for (let y = 33; y <= 37; y++)
        for (let x = 20; x <= 24; x++) setPx(out, x, y + headDy, ...C_SKIN);
      putList([[21,35+headDy],[22,35+headDy],[23,35+headDy]], C_K);
      putList([[20,36+headDy],[24,36+headDy]], C_LASH);
      putList([[21,37+headDy],[22,37+headDy],[23,37+headDy]], C_BLUSH);
    }
  }
  else if (charName === "Diagonal2") {
    // Mirrored sweet right-eye wink at f=7 + soft blush
    if (f === 7) {
      for (let y = 33; y <= 37; y++)
        for (let x = 31; x <= 35; x++) setPx(out, x, y + headDy, ...C_SKIN);
      putList([[32,35+headDy],[33,35+headDy],[34,35+headDy]], C_K);
      putList([[31,36+headDy],[35,36+headDy]], C_LASH);
      putList([[32,37+headDy],[33,37+headDy],[34,37+headDy]], C_BLUSH);
    }
  }

  img.putImageData(out);
}

renderCharFrame(CHAR_NAME, FRAME_INDEX);
