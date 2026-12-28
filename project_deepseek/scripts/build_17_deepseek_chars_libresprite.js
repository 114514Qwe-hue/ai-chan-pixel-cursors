// LibreSprite v1.3 script: Generate all 17 ULTRA-MOE chibi expressions for DeepSeek-chan (B-version 48x48)
// Preserves the huge glossy 5x4 sapphire-ice round eyes, chubby rosy cheeks & soft mochi chin!
// Injected global: CHAR_NAME

(function() {
  const sprite = app.activeSprite;
  const img = sprite.layer(0).cel(0).image;
  const W = img.width, H = img.height;
  const data = new Uint8Array(img.getImageData());

  const Y_OFF = 1; // Head shifted +1px down for compact 3-row maid chest!
  function setPx(x, y, c) {
    const yy = y + Y_OFF;
    if (x < 0 || x >= W || yy < 0 || yy >= H) return;
    const i = (yy * W + x) * 4;
    data[i] = c[0]; data[i+1] = c[1]; data[i+2] = c[2]; data[i+3] = c[3];
  }
  function hex(h) {
    const v = parseInt(h.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255, 255];
  }

  const K       = hex('#121424');
  const LASH    = hex('#4e2a2d');
  const WHT     = hex('#ffffff');
  const SKIN    = hex('#ffeae0');
  const SKIN_S  = hex('#f6cfc4');
  const BLUSH   = hex('#f89cb0');
  const BLUSH_D = hex('#f27a96');
  const MOUTH   = hex('#e88a9a'); // Soft pastel cute pink (NOT dark harsh brown!)
  const MOUTH_L = hex('#f4b4be');
  const MOUTH_D = hex('#c9687a');
  const TONGUE  = hex('#ff92ac');
  const EYE_D   = hex('#1a388e');
  const EYE_M   = hex('#2b6be0');
  const EYE_C   = hex('#56d2ff');
  const EYE_L   = hex('#b8f2ff');
  const GOLD    = hex('#ffe066');
  const TEAR_C  = hex('#82e4ff');
  const TEAR_B  = hex('#3a96ee');

  // B-version exact face coordinates (center axis x=27.5):
  //   Left eye:  x=19..24, y=33..37 (lash at y=33, corner x=18..19 y=35)
  //   Right eye: x=31..36, y=33..37 (lash at y=33, corner x=36..37 y=35)
  //   Blush:     left x=19..22 y=38..39; right x=33..36 y=38..39
  //   Mouth:     x=25..30, y=38..40 (base normal smile at (26,39),(29,39) light, (27,40),(28,40) mid)

  function clearMouth() {
    for (let y = 38; y <= 40; y++) {
      for (let x = 24; x <= 31; x++) setPx(x, y, SKIN);
    }
  }

  function clearEye(side) {
    const x0 = (side === 'L') ? 19 : 31;
    for (let y = 33; y <= 37; y++) {
      for (let x = x0; x <= x0 + 5; x++) setPx(x, y, SKIN);
    }
    if (side === 'L') setPx(18, 35, SKIN);
    else setPx(37, 35, SKIN);
  }

  function drawHappyClosedEye(side) {
    // Super cute soft '^' happy smiling eye
    clearEye(side);
    const x0 = (side === 'L') ? 20 : 31;
    setPx(x0,     36, LASH);
    setPx(x0 + 1, 35, K);
    setPx(x0 + 2, 35, K);
    setPx(x0 + 3, 35, K);
    setPx(x0 + 4, 36, LASH);
  }

  function drawWinkEye(side) {
    // Adorable playful '>' or '<' wink
    clearEye(side);
    if (side === 'R') {
      setPx(32, 34, LASH);
      setPx(31, 35, K); setPx(32, 35, K);
      setPx(33, 36, K); setPx(34, 36, LASH);
    } else {
      setPx(23, 34, LASH);
      setPx(24, 35, K); setPx(23, 35, K);
      setPx(22, 36, K); setPx(21, 36, LASH);
    }
  }

  function drawHalfLiddedMoeEye(side) {
    // Focused cool-cute half-lidded eye (still keeps big glossy ice-blue lower iris!)
    const x0 = (side === 'L') ? 20 : 31;
    for (let x = x0; x <= x0 + 4; x++) {
      setPx(x, 33, SKIN);
      setPx(x, 34, K);
    }
    setPx(x0,     35, WHT);   setPx(x0 + 1, 35, EYE_D); setPx(x0 + 2, 35, EYE_D); setPx(x0 + 3, 35, EYE_M); setPx(x0 + 4, 35, WHT);
    setPx(x0,     36, WHT);   setPx(x0 + 1, 36, WHT);   setPx(x0 + 2, 36, EYE_M); setPx(x0 + 3, 36, EYE_C); setPx(x0 + 4, 36, WHT);
    setPx(x0 + 1, 37, EYE_C); setPx(x0 + 2, 37, EYE_L); setPx(x0 + 3, 37, EYE_C);
  }

  function drawBigSparkleEye(side) {
    // Extra-wide sparkling moe eye with big starry shine!
    clearEye(side);
    const x0 = (side === 'L') ? 20 : 31;
    setPx(x0 + 1, 33, K); setPx(x0 + 2, 33, K); setPx(x0 + 3, 33, K);
    setPx(x0,     34, K); setPx(x0 + 1, 34, EYE_D); setPx(x0 + 2, 34, EYE_D); setPx(x0 + 3, 34, EYE_D); setPx(x0 + 4, 34, K);
    setPx(x0,     35, WHT); setPx(x0 + 1, 35, WHT);   setPx(x0 + 2, 35, EYE_D); setPx(x0 + 3, 35, EYE_M); setPx(x0 + 4, 35, WHT);
    setPx(x0,     36, WHT); setPx(x0 + 1, 36, EYE_M); setPx(x0 + 2, 36, EYE_C); setPx(x0 + 3, 36, EYE_C); setPx(x0 + 4, 36, WHT);
    setPx(x0 + 1, 37, EYE_C); setPx(x0 + 2, 37, EYE_L); setPx(x0 + 3, 37, EYE_C);
  }

  function drawStarEye(side) {
    drawBigSparkleEye(side);
    const x0 = (side === 'L') ? 20 : 31;
    setPx(x0 + 2, 34, GOLD);
    setPx(x0 + 1, 35, GOLD); setPx(x0 + 2, 35, WHT); setPx(x0 + 3, 35, GOLD);
    setPx(x0 + 2, 36, GOLD);
  }

  function drawDizzyEye(side) {
    // Cute sparkling dizzy swirl in big round eyes!
    clearEye(side);
    const x0 = (side === 'L') ? 20 : 31;
    setPx(x0 + 1, 33, K); setPx(x0 + 2, 33, K); setPx(x0 + 3, 33, K);
    setPx(x0,     34, EYE_M); setPx(x0 + 1, 34, EYE_C); setPx(x0 + 2, 34, WHT);   setPx(x0 + 3, 34, EYE_D); setPx(x0 + 4, 34, EYE_M);
    setPx(x0,     35, EYE_C); setPx(x0 + 1, 35, WHT);   setPx(x0 + 2, 35, EYE_D); setPx(x0 + 3, 35, EYE_C); setPx(x0 + 4, 35, EYE_M);
    setPx(x0 + 1, 36, EYE_D); setPx(x0 + 2, 36, EYE_C); setPx(x0 + 3, 36, WHT);   setPx(x0 + 4, 36, EYE_C);
    setPx(x0 + 1, 37, EYE_M); setPx(x0 + 2, 37, EYE_L); setPx(x0 + 3, 37, EYE_M);
  }

  function drawGlanceEyes(dir) {
    // Cute big round eyes glancing left (dir=-1) or right (dir=+1)
    for (const side of ['L', 'R']) {
      clearEye(side);
      const x0 = (side === 'L') ? 20 : 31;
      setPx(x0 + 1, 33, K); setPx(x0 + 2, 33, K); setPx(x0 + 3, 33, K);
      setPx(x0, 34, K); setPx(x0 + 4, 34, K);
      for (let y = 34; y <= 37; y++) {
        for (let x = x0; x <= x0 + 4; x++) {
          if (y === 34 && (x === x0 || x === x0 + 4)) continue;
          setPx(x, y, WHT);
        }
      }
      const px0 = (dir < 0) ? x0 : x0 + 2;
      setPx(px0,     34, EYE_D); setPx(px0 + 1, 34, EYE_D); setPx(px0 + 2, 34, EYE_D);
      setPx(px0,     35, WHT);   setPx(px0 + 1, 35, EYE_D); setPx(px0 + 2, 35, EYE_M);
      setPx(px0,     36, EYE_M); setPx(px0 + 1, 36, EYE_C); setPx(px0 + 2, 36, EYE_C);
      setPx(px0 + 1, 37, EYE_L);
    }
  }

  // ------------------------------------------------------------------
  // 17 Super-Moe Expressions
  // ------------------------------------------------------------------
  if (CHAR_NAME === 'Normal') {
    // Keep B-version ultra-cute base!
  }
  else if (CHAR_NAME === 'Link') {
    // Playful right wink + sweet happy smile
    drawWinkEye('R');
    clearMouth();
    setPx(25, 39, MOUTH_L); setPx(26, 40, MOUTH); setPx(27, 40, MOUTH); setPx(28, 40, MOUTH); setPx(29, 39, MOUTH_L);
  }
  else if (CHAR_NAME === 'Working') {
    // DeepSeek R1 serious-cute thinking: tiny focused brows + determined cute mini mouth
    setPx(23, 32, K); setPx(24, 33, K);
    setPx(32, 32, K); setPx(31, 33, K);
    clearMouth();
    setPx(26, 39, MOUTH); setPx(27, 39, MOUTH); setPx(28, 39, MOUTH);
  }
  else if (CHAR_NAME === 'Help') {
    // Curious wide sparkling eyes + cute tilted brow + tiny quizzical 'o' smile
    drawHalfLiddedMoeEye('L');
    drawBigSparkleEye('R');
    setPx(32, 32, LASH); setPx(33, 32, LASH);
    clearMouth();
    setPx(26, 39, MOUTH_L); setPx(27, 39, MOUTH); setPx(28, 40, MOUTH);
  }
  else if (CHAR_NAME === 'Unavailable') {
    // Super-moe teary-eyed pout ("委屈"): shimmering tears on lower eye rims + quivering pout
    setPx(20, 32, LASH); setPx(21, 32, LASH);
    setPx(34, 32, LASH); setPx(35, 32, LASH);
    setPx(20, 37, WHT); setPx(21, 37, TEAR_C); setPx(20, 38, TEAR_C);
    setPx(35, 37, WHT); setPx(34, 37, TEAR_C); setPx(35, 38, TEAR_C);
    clearMouth();
    setPx(26, 40, MOUTH); setPx(27, 39, MOUTH); setPx(28, 39, MOUTH); setPx(29, 40, MOUTH);
  }
  else if (CHAR_NAME === 'Person') {
    // Shy extra-rosy happy closed eyes ("害羞")
    drawHappyClosedEye('L');
    drawHappyClosedEye('R');
    setPx(19, 38, BLUSH_D); setPx(20, 38, BLUSH_D); setPx(21, 38, BLUSH_D); setPx(22, 38, BLUSH);
    setPx(33, 38, BLUSH);   setPx(34, 38, BLUSH_D); setPx(35, 38, BLUSH_D); setPx(36, 38, BLUSH_D);
  }
  else if (CHAR_NAME === 'Busy') {
    // Overthinking dizzy sparkle eyes + cute wavy mouth + slender sweat drop (x=10..12, y=22..26)
    drawDizzyEye('L');
    drawDizzyEye('R');
    clearMouth();
    setPx(25, 40, MOUTH); setPx(26, 39, MOUTH); setPx(27, 40, MOUTH); setPx(28, 39, MOUTH); setPx(29, 40, MOUTH);
    setPx(11, 22, K);
    setPx(10, 23, K); setPx(11, 23, TEAR_C); setPx(12, 23, K);
    setPx(10, 24, K); setPx(11, 24, WHT);    setPx(12, 24, K);
    setPx(9,  25, K); setPx(10, 25, TEAR_C); setPx(11, 25, TEAR_B); setPx(12, 25, K);
    setPx(10, 26, K); setPx(11, 26, K);
  }
  else if (CHAR_NAME === 'Precision') {
    // Cool-cute aiming half-lidded eyes + confident tiny smirk
    drawHalfLiddedMoeEye('L');
    drawHalfLiddedMoeEye('R');
    clearMouth();
    setPx(26, 39, MOUTH); setPx(27, 39, MOUTH); setPx(28, 39, MOUTH); setPx(29, 38, MOUTH_L);
  }
  else if (CHAR_NAME === 'Text') {
    // Official "平静" attentive cute face: bright glossy eyes + tiny sweet dot mouth
    clearMouth();
    setPx(27, 39, MOUTH); setPx(28, 39, MOUTH_L);
    setPx(21, 34, WHT); setPx(32, 34, WHT);
  }
  else if (CHAR_NAME === 'Handwriting') {
    // Playful creative doodling: left eye happy closed + tiny cute pink tongue sticking out!
    drawHappyClosedEye('L');
    clearMouth();
    setPx(25, 39, MOUTH); setPx(26, 39, MOUTH); setPx(27, 39, MOUTH); setPx(28, 39, MOUTH); setPx(29, 39, MOUTH);
    setPx(27, 40, TONGUE); setPx(28, 40, TONGUE);
  }
  else if (CHAR_NAME === 'Alternate') {
    // Giant starry-eyed awe + bright happy open 'D' smile!
    drawStarEye('L');
    drawStarEye('R');
    clearMouth();
    setPx(25, 38, MOUTH); setPx(26, 38, MOUTH); setPx(27, 38, MOUTH); setPx(28, 38, MOUTH); setPx(29, 38, MOUTH);
    setPx(26, 39, MOUTH_D); setPx(27, 39, TONGUE); setPx(28, 39, MOUTH_D);
    setPx(27, 40, MOUTH);
  }
  else if (CHAR_NAME === 'Pin') {
    // Official "闭眼轻笑" ultra-moe ':3' cat/whale mouth!
    drawHappyClosedEye('L');
    drawHappyClosedEye('R');
    clearMouth();
    setPx(25, 39, MOUTH); setPx(26, 40, MOUTH); setPx(27, 39, MOUTH); setPx(28, 40, MOUTH); setPx(29, 39, MOUTH);
  }
  else if (CHAR_NAME === 'Move') {
    // Official "鼓腮" puffed rosy cheeks + adorable tight tiny pout!
    setPx(19, 38, BLUSH_D); setPx(20, 38, BLUSH_D); setPx(21, 38, BLUSH_D); setPx(22, 38, BLUSH_D);
    setPx(20, 39, BLUSH_D); setPx(21, 39, BLUSH_D); setPx(22, 39, BLUSH);
    setPx(33, 38, BLUSH_D); setPx(34, 38, BLUSH_D); setPx(35, 38, BLUSH_D); setPx(36, 38, BLUSH_D);
    setPx(33, 39, BLUSH);   setPx(34, 39, BLUSH_D); setPx(35, 39, BLUSH_D);
    clearMouth();
    setPx(26, 39, SKIN_S); setPx(27, 39, MOUTH_D); setPx(28, 39, MOUTH_D); setPx(29, 39, SKIN_S);
  }
  else if (CHAR_NAME === 'Horizontal') {
    // Cute glancing big eyes + wide happy smile
    drawGlanceEyes(-1);
    clearMouth();
    setPx(25, 39, MOUTH_L); setPx(26, 40, MOUTH); setPx(27, 40, MOUTH); setPx(28, 40, MOUTH); setPx(29, 40, MOUTH); setPx(30, 39, MOUTH_L);
  }
  else if (CHAR_NAME === 'Vertical') {
    // Official "惊讶": huge sparkling wide eyes + adorable round 'o' mouth!
    drawBigSparkleEye('L');
    drawBigSparkleEye('R');
    clearMouth();
    setPx(27, 38, MOUTH); setPx(28, 38, MOUTH);
    setPx(26, 39, MOUTH); setPx(27, 39, TONGUE); setPx(28, 39, TONGUE); setPx(29, 39, MOUTH);
    setPx(27, 40, MOUTH); setPx(28, 40, MOUTH);
  }
  else if (CHAR_NAME === 'Diagonal1') {
    // Playful tiny fang grin!
    clearMouth();
    setPx(25, 39, MOUTH); setPx(26, 39, WHT); setPx(27, 39, MOUTH_D); setPx(28, 39, MOUTH); setPx(29, 38, MOUTH_L);
    setPx(26, 40, MOUTH); setPx(27, 40, TONGUE); setPx(28, 40, MOUTH);
  }
  else if (CHAR_NAME === 'Diagonal2') {
    // Mirrored left wink + sweet smile
    drawWinkEye('L');
    clearMouth();
    setPx(25, 39, MOUTH_L); setPx(26, 40, MOUTH); setPx(27, 40, MOUTH); setPx(28, 40, MOUTH); setPx(29, 39, MOUTH_L);
  }

  img.putImageData(data);
})();
