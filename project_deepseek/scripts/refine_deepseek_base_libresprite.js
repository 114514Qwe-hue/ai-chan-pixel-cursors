// LibreSprite v1.3 script: Surgically refine extracted 48x48 DeepSeek-chan base sprite
// Fixes:
//   1. Redesigned graceful, slender looping ahoge (matching 03 Whale Maid official sheet)
//   2. Clear, centered, symmetric gentle normal smile + clean chin contour
//   3. Level left & right sparkling sapphire-ice eyes (fixing 1px vertical tilt)
//   4. Sparkling gold-rimmed sapphire brooch at the navy bow center (removing JPEG green tint)
//   5. Clean crisp 1px #121424 outline around hands, lace, and whale fin ears

(function() {
  const sprite = app.activeSprite;
  const img = sprite.layer(0).cel(0).image;
  const W = img.width, H = img.height;
  const data = new Uint8Array(img.getImageData());

  function getPx(x, y) {
    if (x < 0 || x >= W || y < 0 || y >= H) return [0, 0, 0, 0];
    const i = (y * W + x) * 4;
    return [data[i], data[i+1], data[i+2], data[i+3]];
  }
  function setPx(x, y, r, g, b, a) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const i = (y * W + x) * 4;
    data[i] = r; data[i+1] = g; data[i+2] = b; data[i+3] = a;
  }
  function hex(h) {
    const v = parseInt(h.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255, 255];
  }
  function put(x, y, c) { setPx(x, y, c[0], c[1], c[2], c[3]); }
  function clr(x, y) { setPx(x, y, 0, 0, 0, 0); }

  const K     = hex('#121424'); // Deep navy outline
  const WHT   = hex('#ffffff');
  const LACE  = hex('#e2e8f6');
  const LACE2 = hex('#c4cee8');
  const HAIR_H= hex('#63a4f2');
  const HAIR_M= hex('#3f6cc2');
  const HAIR_D= hex('#294588');
  const SKIN  = hex('#ffe9dc');
  const SKIN_S= hex('#f2c8bc');
  const BLUSH = hex('#febab9');
  const MOUTH = hex('#c9767f');
  const MOUTH_L=hex('#e29a9f');
  const GOLD  = hex('#f6d474');
  const GOLD_D= hex('#c49038');
  const GEM_C = hex('#7be0ff');
  const GEM_B = hex('#2c74e4');
  const BOW_L = hex('#64c8f2');
  const BOW_D = hex('#3484c4');
  const NAVY  = hex('#22284a');

  // ------------------------------------------------------------------
  // 1. Clean & refine the signature looping ahoge (slender, graceful, centered-left)
  // ------------------------------------------------------------------
  // Clear old oversized/thick ahoge area (x=11..26, y=7..16) above the lace headband
  for (let y = 7; y <= 16; y++) {
    for (let x = 11; x <= 26; x++) {
      // Preserve the lace headband starting at x>=16, y>=13..16
      const inLace = (y >= 13 && x >= 22) || (y >= 14 && x >= 19) || (y >= 15 && x >= 17) || (y >= 16 && x >= 16);
      if (!inLace) clr(x, y);
    }
  }
  // Restore clean lace top where old ahoge stem pierced through (x=24..26, y=12..15)
  put(24, 12, K); put(25, 12, K); put(26, 12, K);
  put(24, 13, WHT); put(25, 13, WHT); put(26, 13, LACE);
  put(25, 14, WHT); put(25, 15, LACE);

  // Draw refined graceful curving single ahoge (originating at top center x=26, curving cleanly up & left)
  // Core hair pixels (1px slender blue loop!)
  const ahogeCore = [
    [26, 13, HAIR_D],
    [26, 12, HAIR_M],
    [26, 11, HAIR_M],
    [25, 10, HAIR_H],
    [24,  9, HAIR_H],
    [23,  9, HAIR_H],
    [22,  9, HAIR_M],
    [21,  9, HAIR_M],
    [20, 10, HAIR_M],
    [19, 11, HAIR_D],
    [19, 12, HAIR_D], // clean airy curved tip with 1px breathing gap from lace!
  ];
  // Outline around ahoge (only on transparent pixels so we don't overwrite lace interior unnecessarily)
  const coreSet = new Set(ahogeCore.map(p => p[0] + ',' + p[1]));
  for (const [ax, ay] of ahogeCore) {
    for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      const nx = ax + dx, ny = ay + dy;
      if (coreSet.has(nx + ',' + ny)) continue;
      if (ny <= 12 && getPx(nx, ny)[3] === 0) {
        put(nx, ny, K);
      }
    }
  }
  // Place ahoge core on top
  for (const [ax, ay, col] of ahogeCore) {
    put(ax, ay, col);
  }

  // ------------------------------------------------------------------
  // 2. Align right eye down by 1px to match left eye symmetrically!
  // ------------------------------------------------------------------
  // Currently left eye spans x=20..24, y=29..34; right eye spans x=30..35, y=28..33 (1px higher!)
  // Copy right eye box (x=30..35, y=28..33) shifted down +1px to y=29..34, and fill y=28 with hair/skin cleanly
  const reSnap = [];
  for (let y = 28; y <= 33; y++) {
    const row = [];
    for (let x = 30; x <= 35; x++) row.push(getPx(x, y));
    reSnap.push(row);
  }
  // Fill y=28 above right eye cleanly (matching left eye forehead & bangs)
  put(30, 28, SKIN);
  put(31, 28, SKIN);
  put(32, 28, HAIR_M);
  put(33, 28, HAIR_M);
  put(34, 28, HAIR_M);
  put(35, 28, HAIR_M);
  for (let dy = 0; dy < 6; dy++) {
    for (let dx = 0; dx < 6; dx++) {
      const p = reSnap[dy][dx];
      put(30 + dx, 29 + dy, p);
    }
  }
  // Clean the 2 pink-tinted forehead pixels right above right eyelash (x=31..32, y=29)
  put(30, 29, SKIN);
  put(31, 29, SKIN);
  put(32, 29, SKIN);
  // Match right cheek blush neatly at y=34..35 (x=32..33) to mirror left cheek blush (x=21..23, y=34..35)
  put(32, 34, BLUSH); put(33, 34, BLUSH);
  put(32, 35, BLUSH); put(33, 35, SKIN);
  put(21, 34, BLUSH); put(22, 34, BLUSH);
  put(22, 35, BLUSH); put(21, 35, SKIN);

  // ------------------------------------------------------------------
  // 3. Clean face lower half & draw symmetric gentle NORMAL SMILE
  // ------------------------------------------------------------------
  // Clean skin area x=23..31, y=35..37
  for (let y = 35; y <= 37; y++) {
    for (let x = 23; x <= 31; x++) {
      put(x, y, SKIN);
    }
  }
  // Clean blush edge at x=22, 32 on y=35..36
  put(22, 36, SKIN);
  put(32, 36, SKIN);
  put(23, 37, SKIN);
  put(31, 37, SKIN);
  put(24, 38, SKIN);
  put(30, 38, SKIN);

  // Symmetric gentle normal smile centered at x=27 (spanning x=26..28, y=36..37)
  // Soft upward-curved anime smile: corners subtly higher, center crisp warm rose!
  put(25, 36, SKIN);
  put(26, 36, MOUTH_L);
  put(27, 37, MOUTH);
  put(28, 37, MOUTH);
  put(29, 36, MOUTH_L);
  // Wait: face center between left eye (20..24, center 22) and right eye (30..34, center 32) is EXACTLY x=27.0!
  // So a 3px symmetric smile centered on x=27 is: (26,36) light, (27,36) mid? Or (25,35)? Let's place centered on x=27:
  // Reset (28,37) and (29,36) and draw exact x=27 symmetric smile:
  put(26, 36, SKIN); put(27, 37, SKIN); put(28, 37, SKIN); put(29, 36, SKIN);
  put(26, 36, MOUTH_L);
  put(27, 36, MOUTH);
  put(28, 36, MOUTH_L);
  // Add tiny soft dimple curve: lower center dot at (27,37) slightly softer? Actually 3px slight U-curve:
  // (25,35) subtle? No, in 48x48 pixel art, a 4-pixel gentle U-smile:
  //   (25,36) MOUTH_L, (26,37) MOUTH, (27,37) MOUTH, (28,37) MOUTH, (29,36) MOUTH_L -> 5px wide too big.
  //   Best classic cute anime smile centered at x=27:
  //   (26,36)=MOUTH_L, (27,36)=MOUTH (or 1px lower: (26,36)=MOUTH_L, (27,37)=MOUTH, (28,36)=MOUTH_L!)
  // Let's do the classic super-cute 3px V/U gentle smile centered at x=27:
  put(26, 36, MOUTH_L);
  put(27, 36, SKIN);
  put(27, 37, MOUTH);
  put(28, 36, MOUTH_L);

  // Clean smooth symmetric chin contour at y=38..39!
  // y=38: skin across x=25..29, dark outline at sides x=23,24 and x=30,31
  put(24, 38, K); put(25, 38, SKIN_S); put(26, 38, SKIN); put(27, 38, SKIN); put(28, 38, SKIN); put(29, 38, SKIN_S); put(30, 38, K);
  // y=39: crisp chin outline across x=25..29
  put(25, 39, K); put(26, 39, K); put(27, 39, K); put(28, 39, K); put(29, 39, K);

  // Clean neck / white maid collar right under chin (y=40)
  put(25, 40, LACE); put(26, 40, WHT); put(27, 40, WHT); put(28, 40, WHT); put(29, 40, LACE);

  // ------------------------------------------------------------------
  // 4. Sparkling gold-rimmed sapphire brooch on the navy maid bow (x=26..28, y=41..44)
  // ------------------------------------------------------------------
  put(27, 41, GOLD);
  put(26, 42, GOLD); put(27, 42, GEM_C); put(28, 42, GOLD);
  put(26, 43, GOLD_D); put(27, 43, GEM_B); put(28, 43, GOLD_D);
  put(27, 44, GOLD_D);
  // Clean deep navy bow wings on both sides
  put(24, 42, NAVY); put(25, 42, NAVY); put(29, 42, NAVY); put(30, 42, NAVY);
  put(24, 43, NAVY); put(25, 43, NAVY); put(29, 43, NAVY); put(30, 43, NAVY);

  // ------------------------------------------------------------------
  // 5. Crisp sky-blue ear bows & clean fin-tip outline
  // ------------------------------------------------------------------
  // Right fin tip dark outline cleanup
  put(46, 33, K);
  // Crisp sky-blue bow on left ear (x=13..15, y=28)
  put(13, 28, BOW_L); put(14, 28, BOW_D); put(15, 28, BOW_L);
  // Crisp sky-blue bow on right ear (x=39..41, y=27)
  put(39, 27, BOW_L); put(40, 27, BOW_D); put(41, 27, BOW_L);

  // ------------------------------------------------------------------
  // 6. Clean any leftover stray semi-dark pixels near bottom hands (y=45..47)
  // ------------------------------------------------------------------
  // Ensure clean bottom edge under the two peeking hands (x=16..18 & x=36..38)
  put(15, 45, K); put(15, 46, K); put(15, 47, K);
  put(19, 45, K); put(19, 46, K); put(19, 47, K);
  put(35, 45, K); put(35, 46, K); put(35, 47, K);
  put(39, 45, K); put(39, 46, K); put(39, 47, K);

  img.putImageData(data);
})();
