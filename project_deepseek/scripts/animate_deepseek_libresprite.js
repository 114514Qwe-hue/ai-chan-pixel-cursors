// LibreSprite v1.3 native 12-frame Q-bounce animation renderer for all 17 DeepSeek-chan (Refined B, 3-row chest)
// Features:
//   1. Squishy mochi head Q-bounce (dy=+1 on f=2,3,7) while compact 3-row maid chest & desk edge stay anchored
//   2. Whale fin ears graceful swim-flap & playful alternating ear flick (f=3,4 follow-through; f=9 left, f=10 right)
//   3. Signature airy looping ahoge bouncy sway (delayed springy wave!)
//   4. Alternating cute peeking hands patting the bottom edge (left up f=1..4, right up f=7..10)
//   5. Seamless lower blue-cyan curls gentle sway (zero 1px seams!)
//   6. Per-expression living animation (Busy sweat slide, Horizontal eye-glance, Unavailable tear shimmer, Alternate star twinkle)
// Globals injected per run: CHAR_NAME, FRAME_INDEX (0..11)

(function() {
  const sprite = app.activeSprite;
  const img = sprite.layer(0).cel(0).image;
  const W = img.width, H = img.height;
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
  function hex(h) {
    const v = parseInt(h.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255, 255];
  }

  const f = FRAME_INDEX;

  // Exact region classifiers for Refined B (head shifted +1px down; chin at y=43, 3-row chest at y=44..46):
  function isLeftHand(x, y)   { return (x >= 15 && x <= 20 && y >= 44 && y <= 47); }
  function isRightHand(x, y)  { return (x >= 35 && x <= 40 && y >= 44 && y <= 47); }
  function isCollarBase(x, y) { return (x >= 21 && x <= 34 && y >= 44 && y <= 47); }
  function isLeftCurl(x, y)   { return (x >= 10 && x <= 14 && y >= 39 && y <= 47); }
  function isRightCurl(x, y)  { return (x >= 41 && x <= 45 && y >= 39 && y <= 47); }
  // Raised whale fin ears sit at y=29..36 (after +1px head shift -> y=30..36, x=8..14 & x=41..47)
  function isLeftFin(x, y)    { return (x >= 8  && x <= 14 && y >= 30 && y <= 36); }
  function isRightFin(x, y)   { return (x >= 41 && x <= 47 && y >= 30 && y <= 36); }
  // Airy open-curve ahoge sits at y=11..16 (after +1px head shift -> y=12..16, x=17..29)
  function isAhoge(x, y)      { return (x >= 17 && x <= 29 && y >= 11 && y <= 16); }
  function isSweat(x, y)      { return (CHAR_NAME === 'Busy' && x >= 8 && x <= 13 && y >= 22 && y <= 28); }

  // Q-bounce schedule (12 frames)
  const headDy     = (f === 2 || f === 3 || f === 7) ? 1 : 0;
  const leftFinDy  = (f === 3 || f === 4) ? 1 : ((f === 9) ? -1 : 0);
  const rightFinDy = (f === 3 || f === 4) ? 1 : ((f === 10) ? -1 : 0);
  const ahogeDx    = (f === 1 || f === 2) ? -1 : ((f === 7 || f === 8) ? 1 : 0);
  const ahogeDy    = (f === 3 || f === 4) ? 1 : 0;
  const curlDx     = (f === 3 || f === 4 || f === 5) ? -1 : ((f === 8 || f === 9) ? 1 : 0);
  const leftHandDy = (f >= 1 && f <= 4) ? -1 : 0;
  const rightHandDy= (f >= 7 && f <= 10) ? -1 : 0;

  // Pass 1: Static compact 3-row maid chest & desk anchor
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (isCollarBase(x, y)) {
        const p = getPx(src, x, y);
        if (p[3] > 0) setPx(out, x, y, p[0], p[1], p[2], p[3]);
      }
    }
  }

  // Pass 2: Seamless lower blue-cyan curls with gentle sway
  for (let y = 39; y <= 47; y++) {
    for (let x = 10; x <= 15; x++) {
      const p = getPx(src, x, y);
      if (p[3] === 0) continue;
      const sx = (x <= 14) ? (x + curlDx) : x;
      setPx(out, sx, y, p[0], p[1], p[2], p[3]);
      if (curlDx < 0 && x === 14) setPx(out, 14, y, p[0], p[1], p[2], p[3]);
    }
    for (let x = 40; x <= 45; x++) {
      const p = getPx(src, x, y);
      if (p[3] === 0) continue;
      const sx = (x >= 41) ? (x - curlDx) : x;
      setPx(out, sx, y, p[0], p[1], p[2], p[3]);
      if (curlDx < 0 && x === 41) setPx(out, 41, y, p[0], p[1], p[2], p[3]);
    }
  }

  // Pass 3: Main head, face, scalloped lace headband, ear bows & cyan locks with Q-bounce (headDy)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (isCollarBase(x, y) || isLeftHand(x, y) || isRightHand(x, y) ||
          isLeftCurl(x, y) || isRightCurl(x, y) ||
          isLeftFin(x, y) || isRightFin(x, y) ||
          isAhoge(x, y) || isSweat(x, y)) continue;
      const p = getPx(src, x, y);
      if (p[3] === 0) continue;
      const ny = y + headDy;
      if (ny <= 45) setPx(out, x, ny, p[0], p[1], p[2], p[3]);
    }
  }

  // Pass 4: Whale fin ears with graceful swim-flap & playful flick
  for (let y = 30; y <= 36; y++) {
    for (let x = 8; x <= 14; x++) {
      const p = getPx(src, x, y);
      if (p[3] === 0) continue;
      const tipShift = (x <= 12) ? leftFinDy : headDy;
      setPx(out, x, y + tipShift, p[0], p[1], p[2], p[3]);
      if (tipShift !== headDy && x === 12) setPx(out, x, y + headDy, p[0], p[1], p[2], p[3]);
    }
    for (let x = 41; x <= 47; x++) {
      const p = getPx(src, x, y);
      if (p[3] === 0) continue;
      const tipShift = (x >= 43) ? rightFinDy : headDy;
      setPx(out, x, y + tipShift, p[0], p[1], p[2], p[3]);
      if (tipShift !== headDy && x === 43) setPx(out, x, y + headDy, p[0], p[1], p[2], p[3]);
    }
  }

  // Pass 5: Signature airy looping ahoge with springy sway (root anchored tightly to headDy, zero floating gap!)
  for (let y = 11; y <= 16; y++) {
    for (let x = 17; x <= 29; x++) {
      const p = getPx(src, x, y);
      if (p[3] === 0) continue;
      // Upper loop (y<=15) sways horizontally; root (y=15..16, x>=26) stays seamlessly anchored to crown!
      const isRoot = (y >= 15 && x >= 26);
      const dx = isRoot ? 0 : ahogeDx;
      const dy = isRoot ? headDy : Math.max(headDy, ahogeDy);
      setPx(out, x + dx, y + dy, p[0], p[1], p[2], p[3]);
      // Bridge 1px connector when upper arch sways horizontally at y=15, x=26..27
      if (y === 15 && x === 27 && dx !== 0) {
        setPx(out, 27, 15 + headDy, p[0], p[1], p[2], p[3]);
      }
    }
  }

  // Pass 6: Alternating cute peeking little hands patting the bottom edge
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
  const K = hex('#121424');
  if (leftHandDy < 0) {
    for (let x = 16; x <= 19; x++) setPx(out, x, 47, K[0], K[1], K[2], 255);
  }
  if (rightHandDy < 0) {
    for (let x = 36; x <= 39; x++) setPx(out, x, 47, K[0], K[1], K[2], 255);
  }

  // Pass 7: Per-expression living secondary animations (all face y coordinates include +1px head shift!)
  const Y_OFF = 1;
  if (CHAR_NAME === 'Busy') {
    const dropDy = Math.floor((f % 6) / 2);
    for (let y = 22; y <= 28; y++) {
      for (let x = 8; x <= 13; x++) {
        const p = getPx(src, x, y);
        if (p[3] > 0) setPx(out, x, y + dropDy, p[0], p[1], p[2], p[3]);
      }
    }
    const WHT = hex('#ffffff'), CY = hex('#88e6ff');
    if (f % 4 < 2) {
      setPx(out, 21, 35 + Y_OFF + headDy, WHT[0], WHT[1], WHT[2], 255);
      setPx(out, 32, 35 + Y_OFF + headDy, WHT[0], WHT[1], WHT[2], 255);
    } else {
      setPx(out, 22, 34 + Y_OFF + headDy, CY[0], CY[1], CY[2], 255);
      setPx(out, 33, 34 + Y_OFF + headDy, CY[0], CY[1], CY[2], 255);
    }
  }
  else if (CHAR_NAME === 'Horizontal' && f >= 6 && f <= 11) {
    const WHT = hex('#ffffff'), ED = hex('#1a388e'), EM = hex('#2b6be0'), EC = hex('#56d2ff'), EL = hex('#b8f2ff');
    for (const x0 of [20, 31]) {
      for (let y = 34; y <= 37; y++) {
        for (let x = x0; x <= x0 + 4; x++) {
          if (y === 34 && (x === x0 || x === x0 + 4)) continue;
          setPx(out, x, y + Y_OFF + headDy, WHT[0], WHT[1], WHT[2], 255);
        }
      }
      const px0 = x0 + 2;
      setPx(out, px0, 34 + Y_OFF + headDy, ED[0], ED[1], ED[2], 255);
      setPx(out, px0+1, 34 + Y_OFF + headDy, ED[0], ED[1], ED[2], 255);
      setPx(out, px0+2, 34 + Y_OFF + headDy, ED[0], ED[1], ED[2], 255);
      setPx(out, px0, 35 + Y_OFF + headDy, WHT[0], WHT[1], WHT[2], 255);
      setPx(out, px0+1, 35 + Y_OFF + headDy, ED[0], ED[1], ED[2], 255);
      setPx(out, px0+2, 35 + Y_OFF + headDy, EM[0], EM[1], EM[2], 255);
      setPx(out, px0, 36 + Y_OFF + headDy, EM[0], EM[1], EM[2], 255);
      setPx(out, px0+1, 36 + Y_OFF + headDy, EC[0], EC[1], EC[2], 255);
      setPx(out, px0+2, 36 + Y_OFF + headDy, EC[0], EC[1], EC[2], 255);
      setPx(out, px0+1, 37 + Y_OFF + headDy, EL[0], EL[1], EL[2], 255);
    }
  }
  else if (CHAR_NAME === 'Unavailable') {
    const WHT = hex('#ffffff'), TC = hex('#82e4ff');
    const c = (f % 4 < 2) ? WHT : TC;
    setPx(out, 20, 38 + Y_OFF + headDy, c[0], c[1], c[2], 255);
    setPx(out, 35, 38 + Y_OFF + headDy, c[0], c[1], c[2], 255);
  }
  else if (CHAR_NAME === 'Alternate' && (f % 4 === 0 || f % 4 === 1)) {
    const WHT = hex('#ffffff');
    setPx(out, 22, 35 + Y_OFF + headDy, WHT[0], WHT[1], WHT[2], 255);
    setPx(out, 33, 35 + Y_OFF + headDy, WHT[0], WHT[1], WHT[2], 255);
  }

  img.putImageData(out);
})();
