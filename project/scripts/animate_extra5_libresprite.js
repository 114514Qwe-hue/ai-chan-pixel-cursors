// LibreSprite v1.3 native 12-frame animator for the 5 extra Gemini-chan forms:
//   - PanCenter (12f @ 12fps): clasped hands, breath-holding puff blush pulse, tense ear/ahoge quiver
//   - Grab      (12f @ 12fps): playful waving left hand (smooth 3-pose arc) + Q-bounce head/ears/hair
//   - Grabbing  (12f @ 12fps): squashed flat gripping bottom tightly, trembling head/ears, darting dot eyes, falling sweat
//   - PanUp     (12f @ 15fps): true 12-frame x 30° 360° seamless turnaround (0..330°) with excited dash face & true back view
//   - PanDown   (12f @ 15fps): true 12-frame x 30° 360° seamless turnaround (0..330°) with rotating @_@ dizzy eyes & true back view
//
// Globals injected: EXTRA_NAME, FRAME_INDEX (0..11)

function renderExtraAnim(name, f) {
  const sprite = app.activeSprite;
  const col = app.pixelColor;
  const img = sprite.layer(0).cel(0).image;
  const W = img.width;
  const H = img.height;

  function hex(h, a) {
    const v = parseInt(h.slice(1), 16);
    return col.rgba((v >> 16) & 255, (v >> 8) & 255, v & 255, a === undefined ? 255 : a);
  }
  const T = col.rgba(0, 0, 0, 0);

  const C = {
    'K': hex("#120f1a"),
    'W': hex("#ffffff"),
    'L': hex("#d6daff"),
    'H': hex("#a2a6f4"),
    'h': hex("#7c78d4"),
    'd': hex("#524c9c"),
    'P': hex("#c498f6"),
    'p': hex("#d2a0ff"),
    'q': hex("#9c72d8"),
    'E': hex("#ffbace"),
    'e': hex("#f7b4c6"),
    'S': hex("#ffeadc"),
    's': hex("#f4ccba"),
    'B': hex("#ee92ae"),
    'b': hex("#f66a98"),
    'O': hex("#ea96a4"),
    'o': hex("#c85878"),
    'R': hex("#602e34"),
    'M': hex("#f6529e"),
    'm': hex("#b02466"),
    'Y': hex("#ffd048"),
    'y': hex("#ce7e22"),
    'G': hex("#f8d866"),
    'g': hex("#dda838"),
    'D': hex("#232346"),
    'N': hex("#363668"),
    'C': hex("#76d4ff"),
    'c': hex("#d8f4ff"),
  };

  function put(x, y, c) {
    if (x >= 0 && x < W && y >= 0 && y < H) img.putPixel(x, y, c);
  }
  function putList(pts, c) {
    for (let i = 0; i < pts.length; i++) put(pts[i][0], pts[i][1], c);
  }
  function clearRect(x0, y0, x1, y1) {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        put(x, y, T);
  }
  function clearAll() {
    clearRect(0, 0, W - 1, H - 1);
  }
  function drawGrid(grid, ox, oy, flipX) {
    for (let ry = 0; ry < grid.length; ry++) {
      const row = grid[ry];
      const rw = row.length;
      for (let rx = 0; rx < rw; rx++) {
        const ch = row[rx];
        if (ch === '.' || ch === ' ') continue;
        if (C[ch] !== undefined) {
          const tx = flipX ? (ox + (rw - 1 - rx)) : (ox + rx);
          put(tx, oy + ry, C[ch]);
        }
      }
    }
  }

  // Helper: copy source image data for non-destructive displacement passes
  const srcData = img.getImageData();
  function getS(x, y) {
    if (x < 0 || x >= W || y < 0 || y >= H) return [0, 0, 0, 0];
    const i = (y * W + x) * 4;
    return [srcData[i], srcData[i+1], srcData[i+2], srcData[i+3]];
  }

  // =========================================================================
  // 1. PAN CENTER (input is approved PanCenter.png)
  //    Breath-holding pulse: deeper blush on puff peak, ears tuck tight, ahoge quivers,
  //    chest star glints! (Micro-jitter & smooth scale pulse applied at 96x96 composite level!)
  // =========================================================================
  if (name === "PanCenter") {
    const puffPeak = (f === 3 || f === 4 || f === 5 || f === 9 || f === 10 || f === 11);
    const earPress = (f === 4 || f === 5 || f === 10 || f === 11) ? 1 : 0;
    const ahogeDx  = (f % 4 === 1) ? -1 : ((f % 4 === 3) ? 1 : 0);

    clearAll();
    // Pass 1: Copy whole character with subtle ear tension press & clean seamless ahoge quiver
    for (let y = 14; y < H; y++) {
      for (let x = 8; x < W; x++) {
        const p = getS(x, y);
        if (p[3] === 0) continue;
        // Ahoge tip (y=14..15, x=25..31) gently quivers while stem (y=16..18) stays seamlessly anchored
        if (y >= 14 && y <= 15 && x >= 25 && x <= 31) {
          put(x + ahogeDx, y, col.rgba(p[0], p[1], p[2], p[3]));
          continue;
        }
        // Left & right ear tips tense down slightly on breath-hold peak
        const isEarTip = (y >= 18 && y <= 21 && ((x >= 13 && x <= 19) || (x >= 37 && x <= 43)));
        const ny = isEarTip ? (y + earPress) : y;
        put(x, ny, col.rgba(p[0], p[1], p[2], p[3]));
      }
    }

    // Puff-peak rosy blush intensification + cheek bulge 1px pulse
    if (puffPeak) {
      putList([[19,38],[20,38],[21,38],[22,38],[20,39],[21,39]], C['b']);
      putList([[33,38],[34,38],[35,38],[36,38],[34,39],[35,39]], C['b']);
      // Extra tiny puff highlight pixel on cheeks
      put(19, 39, C['b']); put(36, 39, C['b']);
      // Chest cyan star glints bright white on peak!
      put(27, 43, C['W']); put(28, 43, C['W']);
      // Hands squeeze up 1px subtly in center (x=24..31, y=43..45)
      putList([[25,44],[26,44],[29,44],[30,44]], C['S']);
    }
  }

  // =========================================================================
  // 2. GRAB (input is approved Grab.png)
  //    Playful waving hand on viewer-left (3 smooth wave poses) + signature Q-bounce head/ears/hair!
  // =========================================================================
  else if (name === "Grab") {
    const headDy = (f === 2 || f === 3 || f === 7) ? 1 : 0;
    const leftEarDy = (f === 3 || f === 4 || f === 9) ? 1 : 0;
    const rightEarDy = (f === 3 || f === 4 || f === 10) ? 1 : 0;
    const rightHandDy = (f >= 7 && f <= 10) ? -1 : 0;
    const ahogeDx = (f === 3 || f === 4 || f === 5) ? 1 : ((f === 9 || f === 10) ? -1 : 0);

    clearAll();

    // Pass 1: Copy static collar & bottom desk anchor (excluding waving hand zone x=6..17, y=31..42 and right hand)
    for (let y = 43; y < H; y++) {
      for (let x = 11; x < W; x++) {
        if (x >= 35 && x <= 40 && y >= 44) continue;
        const p = getS(x, y);
        if (p[3] > 0) put(x, y, col.rgba(p[0], p[1], p[2], p[3]));
      }
    }

    // Pass 2: Main head + hair with Q-bounce (skip waving hand zone x=5..17, y=31..42 so we redraw waving hand cleanly!)
    for (let y = 14; y <= 43; y++) {
      for (let x = 8; x < W; x++) {
        if (x <= 17 && y >= 31 && y <= 42) continue;
        if (x >= 25 && x <= 32 && y >= 14 && y <= 18) continue;
        const p = getS(x, y);
        if (p[3] === 0) continue;
        let dy = headDy;
        if (x >= 13 && x <= 19 && y >= 18 && y <= 22) dy = Math.min(2, headDy + leftEarDy);
        else if (x >= 37 && x <= 43 && y >= 18 && y <= 22) dy = Math.min(2, headDy + rightEarDy);
        const ny = y + dy;
        if (ny <= 45) put(x, ny, col.rgba(p[0], p[1], p[2], p[3]));
      }
    }

    // Pass 3: Seamless ahoge sway
    for (let y = 14; y <= 18; y++) {
      for (let x = 25; x <= 32; x++) {
        const p = getS(x, y);
        if (p[3] === 0) continue;
        const nx = (y <= 16) ? (x + ahogeDx) : x;
        const ny = y + headDy;
        put(nx, ny, col.rgba(p[0], p[1], p[2], p[3]));
      }
    }

    // Pass 4: Right bottom hand subtle cute tap
    for (let y = 44; y <= 47; y++) {
      for (let x = 35; x <= 40; x++) {
        const p = getS(x, y);
        if (p[3] === 0) continue;
        const ny = Math.max(43, y + rightHandDy);
        put(x, ny, col.rgba(p[0], p[1], p[2], p[3]));
      }
    }
    if (rightHandDy < 0) {
      for (let x = 36; x <= 39; x++) put(x, 47, C['K']);
    }

    // Pass 5: Restore left cheek hair cleanly behind waving hand area (x=13..17, y=32..42)
    for (let y = 32; y <= 42; y++) {
      for (let x = 14; x <= 17; x++) {
        const p = getS(x, y);
        if (p[3] > 0) {
          // Only restore purple hair / outline pixels (not hand skin)
          if (p[2] > p[0] - 10) put(x, Math.min(44, y + headDy), col.rgba(p[0], p[1], p[2], p[3]));
        }
      }
    }

    // Pass 6: Playful 3-pose waving left hand! (f=0,1,6,7 center; f=2,3,4,5 tilted left-up; f=8,9,10,11 tilted right-in)
    const wavePhase = (f >= 2 && f <= 5) ? -1 : ((f >= 8 && f <= 11) ? 1 : 0);
    if (wavePhase === 0) {
      const handMid = [
        "..W...KK...",
        ".W...KSSK..",
        "....KSSSKK.",
        ".W.KKSSKSSK",
        "...KSSKSSSK",
        "...KSSSSSSK",
        "....KSSsSSK",
        "....KssSSK.",
        ".....KDDK..",
        "....KDWWDK.",
        "....KDDDDK.",
      ];
      drawGrid(handMid, 6, 32 + headDy, false);
    } else if (wavePhase === -1) {
      // Tilted joyfully outward-left + crisp sparkle arc!
      const handLeft = [
        ".W..KK.....",
        "W..KSSK....",
        "..KSSSKK...",
        "..KSSKSSK..",
        "W.KSSSSSK..",
        "...KSSSSSK.",
        "...KSSsSSK.",
        "....KssSK..",
        ".....KDDK..",
        "....KDWWDK.",
        "....KDDDDK.",
      ];
      drawGrid(handLeft, 5, 31 + headDy, false);
    } else {
      // Tilted playfully inward-right!
      const handRight = [
        "....W..KK..",
        "...W..KSSK.",
        ".....KSSSKK",
        "....KKSSKSS",
        "....KSSKSSS",
        "....KSSSSSK",
        ".....KSSsSK",
        ".....KssSK.",
        ".....KDDK..",
        "....KDWWDK.",
        "....KDDDDK.",
      ];
      drawGrid(handRight, 7, 32 + headDy, false);
      put(18, 35 + headDy, C['K']);
      put(18, 36 + headDy, C['K']);
    }
  }

  // =========================================================================
  // 3. GRABBING (input is approved Grabbing.png)
  //    Hands grip bottom tightly static; squashed head trembles rapidly left/right,
  //    nervous dot pupils dart subtly, cyan sweat drop slides down cleanly!
  // =========================================================================
  else if (name === "Grabbing") {
    const trembleDx = (f % 4 === 1) ? -1 : ((f % 4 === 3) ? 1 : 0);
    const squashExtra = (f === 2 || f === 3 || f === 8 || f === 9) ? 1 : 0;

    clearAll();

    // Pass 1: Keep gripping claws & bottom collar anchored rock-solid at y=43..47!
    for (let y = 43; y < H; y++) {
      for (let x = 8; x < W; x++) {
        const p = getS(x, y);
        if (p[3] > 0) put(x, y, col.rgba(p[0], p[1], p[2], p[3]));
      }
    }

    // Pass 2: Squashed head trembles rapidly (skip sweat drop zone x=7..11, y=21..28 so we animate sweat cleanly)
    for (let y = 17; y <= 42; y++) {
      for (let x = 7; x < W; x++) {
        if (x >= 7 && x <= 11 && y >= 21 && y <= 28) continue;
        const p = getS(x, y);
        if (p[3] === 0) continue;
        const nx = Math.max(6, Math.min(47, x + trembleDx));
        const ny = Math.min(43, y + squashExtra);
        put(nx, ny, col.rgba(p[0], p[1], p[2], p[3]));
      }
    }

    // Pass 3: Nervous darting heterochromia dot pupils (subtle 1px glance on f=4,6 where trembleDx==0 so eyes stay cleanly framed!)
    const eyeGlance = (f === 4 || f === 6) ? 1 : 0;
    if (eyeGlance !== 0) {
      const gx = trembleDx;
      const gy = squashExtra;
      putList([[21+gx,38+gy],[22+gx,38+gy],[21+gx,39+gy],[22+gx,39+gy]], C['W']);
      put(22+gx, 38+gy, C['M']); put(23+gx, 38+gy, C['M']);
      put(22+gx, 39+gy, C['m']); put(23+gx, 39+gy, C['M']);

      putList([[33+gx,38+gy],[34+gx,38+gy],[33+gx,39+gy],[34+gx,39+gy]], C['W']);
      put(34+gx, 38+gy, C['Y']); put(35+gx, 38+gy, C['Y']);
      put(34+gx, 39+gy, C['y']); put(35+gx, 39+gy, C['Y']);
    }

    // Pass 4: Animated falling cyan sweat drop beside left ear (clean 12-frame loop, zero overlap with hair!)
    const sweatY = 20 + Math.floor((f % 6) * 1.1);
    const sweat = [
      ".K.",
      "KWK",
      "KcK",
      "KCK",
      ".K.",
    ];
    drawGrid(sweat, 7, sweatY, false);

    // Tiny effort-grip spark ticks outside claws on peak frames
    if (f % 3 === 0) {
      put(12, 44, C['W']); put(43, 44, C['W']);
    }
  }

  // =========================================================================
  // 4 & 5. TRUE 12-FRAME x 30° SEAMLESS 360° TURNAROUND (PanUp & PanDown)
  // 7 hand-crafted half-turn angles (0°, 30°, 60°, 90°, 120°, 150°, 180°) + exact 3D mirrored
  // second half (210°, 240°, 270°, 300°, 330°) with TRUE 3D-tracked heterochromia eyes,
  // TRUE 3D-tracked gold 4-point star hair clip, and flowing bobbing tail/hair!
  // =========================================================================
  else if (name === "PanUp" || name === "PanDown") {
    const isUp = (name === "PanUp");
    const angle = (f * 30) % 360; // 0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330
    // Gentle hover bob during spin so she feels weightless & energetic!
    const bobY = isUp ? ((f % 4 === 1 || f % 4 === 2) ? -1 : 0) : ((f % 6 < 3) ? 0 : 1);
    clearAll();

    // Helper: draw rotating dizzy '@' eye (4-phase spin!) or bright dash eye
    function drawSpinEye(ox, oy, isGold, width5, spinPhase) {
      const M1 = isGold ? C['Y'] : C['M'];
      const M2 = isGold ? C['y'] : C['m'];
      if (isUp) {
        if (width5) {
          // 5-wide moe dash eye
          const g = isGold ? [
            "..KKK.",
            ".YyKKR",
            ".yYWWR",
            ".YWYYW",
            ".YBBYW",
          ] : [
            ".KKK..",
            "RKKmM.",
            "RWWMm.",
            "WMMWM.",
            "WMBBM.",
          ];
          drawGrid(g, ox, oy, false);
        } else {
          // 4-wide angled/profile moe dash eye
          const g = isGold ? [
            "RKKK",
            "WYyR",
            "WyYW",
            "WYYW",
            ".BB.",
          ] : [
            "KKKR",
            "RmMW",
            "WMmW",
            "WMMW",
            ".BB.",
          ];
          drawGrid(g, ox, oy, false);
        }
      } else {
        // Rotating spiral '@' dizzy eye (animates inner spiral smoothly every frame!)
        const ph = spinPhase % 4;
        if (width5) {
          const sp = [
            // phase 0
            [".1111.", "1WWWW1", "1W22W1", "1W2WW1", "1WWW21", ".2112."],
            // phase 1
            [".1111.", "1W2WW1", "1WW2W1", "1W22W1", "1WWWW1", ".2112."],
            // phase 2
            [".1111.", "12WWW1", "1WW2W1", "1W22W1", "1WWWW1", ".2112."],
            // phase 3
            [".1111.", "1WWWW1", "1W22W1", "1WW2W1", "1WW2W1", ".2112."],
          ][ph];
          for (let ry = 0; ry < sp.length; ry++) {
            for (let rx = 0; rx < sp[ry].length; rx++) {
              const ch = sp[ry][rx];
              if (ch === '.') continue;
              put(ox + rx, oy + ry, ch === 'W' ? C['W'] : (ch === '1' ? M1 : M2));
            }
          }
        } else {
          const sp4 = [
            ["1111", "1WW1", "12W1", "1W21", "2112"],
            ["1111", "12W1", "1W21", "1WW1", "2112"],
            ["1111", "1WW1", "1W21", "12W1", "2112"],
            ["1111", "1W21", "12W1", "1WW1", "2112"],
          ][ph];
          for (let ry = 0; ry < sp4.length; ry++) {
            for (let rx = 0; rx < sp4[ry].length; rx++) {
              const ch = sp4[ry][rx];
              put(ox + rx, oy + ry, ch === 'W' ? C['W'] : (ch === '1' ? M1 : M2));
            }
          }
        }
      }
    }

    // Helper: draw iconic 5x5 gold 4-point star hair clip at any 3D-tracked (sx, sy)
    function drawStarClip(sx, sy, narrow) {
      if (!narrow) {
        const st = [
          "..G..",
          ".YWY.",
          "GWCYG",
          ".YgY.",
          "..G..",
        ];
        drawGrid(st, sx, sy, false);
      } else {
        // Foreshortened side-edge star clip
        const stN = [
          ".G.",
          "YWY",
          "WCY",
          "YgY",
          ".G.",
        ];
        drawGrid(stN, sx, sy, false);
      }
    }

    // ---------------- ANGLE 0° (FRONT) ----------------
    if (angle === 0) {
      const frontBase = [
        ".................KKK................",
        "................KHHHK...............",
        "...............KHK..................",
        "...............KHK..................",
        ".....KK........KHK..........KKK.....",
        "....KhHKKK..KKKKhKKKKK...KKKHhHK....",
        "....KshHHHKKHHHhddhHHHKKKHHHhhsK....",
        "....KEehHHHHHHHHhhHHHHHHHHHheEEK....",
        "....KEWshHHHHdddHdHdddHHHHhsWWEK....",
        "....KEWWshHHhHhhHHHhhHhHHhsWWWEK....",
        "...KKEWWWLHHLLHLLHLLHLLHHLhWWWEKK...",
        "..KKKshLLLhLHHLHHHHHHLHHLHHhsHKKKK..",
        ".KHhhHhHHHhLLhLLLLHLLhLLHHhHGYHhhKK.",
        "KLLLHHHHHhHHHhLHLLHLHhHHHHhHYWYhLLLK",
        "KhHhhHHHHhHHddHHHHHHHddHHHhGWCYhhHHK",
        "KhHhhHHHHhPdddPPPPPPPdddHHhHYgYhHHHK",
        "KHhhhHHHdhdsSsdPPPhPPdSsdPHhGYHdhHHK",
        ".KhhhHHPddsSSShhPPPPhSSSsdhhHHHhhKK.",
        "..KdhKhPPdsSSSShPPPPhSSSSsdPPdHHdK..",
        "..KhhKhPPdsSSSSSSSSSSSSSSsdPPdHhhK..",
        "..KK.KdPPdsSSSSSSSSSSSSSSsdPPdP.KK..",
        ".....KdPPdsSSSSSSSSSSSSSSsdPPdK.....",
        ".....KddPhSSSSSSSSSSSSSSSShPddK.....",
        "....KKdhdKhSSSSSSSSSSSSSShKhhdKK....",
        "...KPPdPhhKsSSSSSSSSSSSSsKhhPdPPK...",
        "...KPPpPPhdKKsSSSSSSSSsKKdhPPpPPK...",
        "...KPPpPPdhhKKKKKKKKKKKKhhdPPpPPK...",
        "....KPPpKSSKNNGWWCWGGNNKSSKpPPK.....",
        "....KPhPKssKNNDWWWWWDNNKssKPhPK.....",
        ".....KKK.KK.KNNNNNNNNNK.KK.KKK......",
        ".............KKKKKKKKK..............",
      ];
      drawGrid(frontBase, 10, 13 + bobY, false);
      if (isUp) {
        putList([[19,30+bobY],[20,30+bobY],[21,30+bobY],[34,30+bobY],[35,30+bobY],[36,30+bobY]], C['R']);
        drawSpinEye(19, 31+bobY, false, true, f);
        drawSpinEye(31, 31+bobY, true, true, f);
        putList([[18,36+bobY],[19,36+bobY],[20,36+bobY],[21,36+bobY],[19,37+bobY],[20,37+bobY]], C['B']);
        putList([[34,36+bobY],[35,36+bobY],[36,36+bobY],[37,36+bobY],[35,37+bobY],[36,37+bobY]], C['B']);
        put(19, 36+bobY, C['b']); put(36, 36+bobY, C['b']);
        putList([[25,36+bobY],[26,36+bobY],[27,36+bobY],[28,36+bobY],[29,36+bobY],[30,36+bobY]], C['o']);
        putList([[26,37+bobY],[27,37+bobY],[28,37+bobY],[29,37+bobY],[27,38+bobY],[28,38+bobY]], C['b']);
        putList([[26,38+bobY],[29,38+bobY]], C['o']);
      } else {
        putList([[19,30+bobY],[20,30+bobY],[21,31+bobY],[36,30+bobY],[35,30+bobY],[34,31+bobY]], C['R']);
        drawSpinEye(18, 31+bobY, false, true, f);
        drawSpinEye(32, 31+bobY, true, true, f);
        putList([[18,37+bobY],[19,37+bobY],[20,37+bobY],[35,37+bobY],[36,37+bobY],[37,37+bobY]], C['B']);
        put(19, 37+bobY, C['b']); put(36, 37+bobY, C['b']);
        putList([[25,37+bobY],[26,38+bobY],[27,37+bobY],[28,38+bobY],[29,37+bobY],[30,38+bobY]], C['o']);
      }
    }

    // ---------------- ANGLE 30° & 330° (GENTLE 3/4 FRONT TURN) ----------------
    else if (angle === 30 || angle === 330) {
      const flip = (angle === 330);
      // 30° turns head right: face & eyes shift +3px right, trailing left hair begins showing!
      const turn30 = [
        // x = 9 .. 44 (w = 36), y = 13 .. 43
        "..................KKK...............", // 13
        ".................KHHHK..............", // 14
        "................KHK.................", // 15
        "................KHK.................", // 16
        "......KK........KHK.........KK......", // 17
        ".....KhHKKK..KKKKhKKKK...KKKHhK.....", // 18
        ".....KhhHHHKKHHHhddhHHKKKHHHhshK....", // 19
        ".....KEehHHHHHHHHhhHHHHHHHHhseEK....", // 20
        "....KKEWshHHHHdddHdHdddHHHHhsWWK....", // 21
        "....KKEWWshHHhHhhHHHhhHhHHhWWWEK....", // 22
        "...KKhEWWWLHHLLHLLHLLHLLHHhWWWEKK...", // 23
        "..KKhhshLLLhLHHLHHHHHHLHHLHhsHKKKK..", // 24
        ".KHHhhHhHHHhLLhLLLLHLLhLLHHhHHhhKK..", // 25
        "KLLLHHHHHhHHHhLHLLHLHhHHHHhHHHHLLK..", // 26
        "KhHhhHHHHhHHddHHHHHHHddHHHHhHHHHHK..", // 27
        "KhHhhHHHHhPdddPPPPPPPdddHHHhHHHHHK..", // 28
        "KHhhhHHHdhdsSsdPPPhPPdSsdPHhHHhHHK..", // 29
        ".KhhhHHPddsSSShhPPPPhSSSsdhHHHhKK...", // 30
        "..KhhKhPPdsSSSShPPPPhSSSSsdPPdHK....", // 31
        "..KhhKhPPdsSSSSSSSSSSSSSSsdPPdHK....", // 32
        "..KK.KdPPdsSSSSSSSSSSSSSSsdPPdK.....", // 33
        "....KdPPPdsSSSSSSSSSSSSSSsdPPK......", // 34
        "....KddPPhSSSSSSSSSSSSSSSShPdK......", // 35
        "...KKdhdPKhSSSSSSSSSSSSSShKhdK......", // 36
        "..KPPdPhhhKsSSSSSSSSSSSSsKhPdPK.....", // 37
        "..KPPpPPhhdKKsSSSSSSSSsKKdPPpPK.....", // 38
        "...KPPpPPdhhKKKKKKKKKKKKhdPPpK......", // 39
        "...KPPpKSSKNNNGWWCWGGNNKSSKpK.......", // 40
        "....KPhPKssKNNDWWWWWDNNKssKK........", // 41
        ".....KKK.KK.KNNNNNNNNNK.KK..........", // 42
        ".............KKKKKKKKK..............", // 43
      ];
      drawGrid(turn30, 9, 13 + bobY, flip);

      if (!flip) {
        // 30° (facing slightly RIGHT): star clip moves to far right edge (x=40, y=25)
        drawStarClip(39, 25 + bobY, true);
        // Left eye (magenta) shifts +3px right -> x=22; Right eye (gold) shifts +3px right -> x=33 (narrower)
        drawSpinEye(22, 31 + bobY, false, true, f);
        drawSpinEye(33, 31 + bobY, true, false, f);
        putList([[21,36+bobY],[22,36+bobY],[35,36+bobY],[36,36+bobY]], C['B']);
        put(22, 36+bobY, C['b']); put(35, 36+bobY, C['b']);
        if (isUp) {
          putList([[28,36+bobY],[29,36+bobY],[30,36+bobY],[31,36+bobY]], C['o']);
          putList([[29,37+bobY],[30,37+bobY]], C['b']);
        } else {
          putList([[28,37+bobY],[29,38+bobY],[30,37+bobY],[31,38+bobY]], C['o']);
        }
      } else {
        // 330° (facing slightly LEFT): star clip moves slightly left of right edge (x=34, y=25) — facing viewer!
        drawStarClip(35, 25 + bobY, false);
        // Right eye (gold) shifts -3px left -> x=28; Left eye (magenta) shifts -3px left -> x=17 (narrower)
        drawSpinEye(17, 31 + bobY, false, false, f);
        drawSpinEye(27, 31 + bobY, true, true, f);
        putList([[18,36+bobY],[19,36+bobY],[32,36+bobY],[33,36+bobY]], C['B']);
        put(19, 36+bobY, C['b']); put(32, 36+bobY, C['b']);
        if (isUp) {
          putList([[23,36+bobY],[24,36+bobY],[25,36+bobY],[26,36+bobY]], C['o']);
          putList([[24,37+bobY],[25,37+bobY]], C['b']);
        } else {
          putList([[23,37+bobY],[24,38+bobY],[25,37+bobY],[26,38+bobY]], C['o']);
        }
      }
    }

    // ---------------- ANGLE 60° & 300° (DEEP 3/4 FRONT-PROFILE) ----------------
    else if (angle === 60 || angle === 300) {
      const flip = (angle === 300);
      // 60°: deep right 3/4 turn — near eye (magenta) prominent, far cheek edge visible, hair & tail begin trailing left!
      const turn60 = [
        // x = 8 .. 45 (w = 38), y = 13 .. 44
        ".....................KKK..............", // 13
        "....................KHHHK.............", // 14
        "...................KHK................", // 15
        "...................KHK................", // 16
        "............KK.....KHK.....KK.........", // 17 crisp pointed ears matching 30° & 90°!
        "...........KhHKK..KKhKK..KKHhK........", // 18
        "..........KhhHHHKKHHhhHKKHHhshK.......", // 19
        ".........KhhHHHHHHHHHHHHHHhsEEK.......", // 20
        "........KhHHHHLLHLLHHHHHHhsWWEK.......", // 21
        ".......KhHHHHLLHHLLHHHHHHhWWWEK.......", // 22
        "......KhHHHHHHHLLHHHHHHHhsWWEKK.......", // 23
        ".....KhHHHhhhHHHHHHHHHHHHhshHHKK......", // 24
        "....KhHHHhhHHhHHLLHHLLHHHhhHHhKK......", // 25
        "...KLLLHHHhhHHHHHHHHHHHHHhhHHhHK......", // 26
        "..KhHHhHHHHhhHHHHHHddHHHHHhHHhHK......", // 27
        "..KhHHhHHHHHhHHHHdddPPPPPPhHHhHK......", // 28
        ".KhhHHhHHHHHhHHHdPPPPPPSSsdHHhHK......", // 29
        ".KhhHHhHHHHHhHHddPPPPSSSSSSdHHK.......", // 30
        ".KhhHHHhHHHHhHddPPPSSSSSSSSSKhK.......", // 31
        "..KdHHHHhHHHHddPPPSSSSSSSSSSSK........", // 32
        "..KdHPPHHhHHhddPPSSSSSSSSSSSSK........", // 33
        "..KdPPPHHhHPhddPPSSSSSSSSSSSSK........", // 34
        "..KPPpPPHhPPhhdPPSSSSSSSSSSSK.........", // 35
        "..KPPpPPPhPPhhdPPPSSSSSSSSSSK.........", // 36
        "...KPPpPPhPPPhdPPPSSSSSSSSSK..........", // 37
        "...KPPpPPhPPPhdPPPKSSSSSSKK...........", // 38
        "....KPPpPqPPPhdKKNNWWGGNNK............", // 39
        "....KPhPPqPPPKNNNGWWWDSSSK............", // 40
        ".....KKK.KPhPKNNNNWWWKSSK.............", // 41
        "........KKPhPKKNNNNNNNKK..............", // 42
        ".......KpPPHHHKK.KKKKKK...............", // 43
        "........KKKHHKK.......................", // 44
      ];
      drawGrid(turn60, 8, 13 + bobY, flip);

      if (!flip) {
        // 60° (facing mostly RIGHT): magenta left eye prominent + tiny hint of gold far eye at edge
        drawSpinEye(28, 31 + bobY, false, false, f);
        putList([[36,32+bobY],[36,33+bobY]], isUp ? C['Y'] : C['y']); // hint of far eye
        putList([[27,36+bobY],[28,36+bobY],[29,36+bobY]], C['B']);
        put(28, 36+bobY, C['b']);
        if (isUp) {
          putList([[33,36+bobY],[34,36+bobY],[35,36+bobY]], C['o']);
          putList([[33,37+bobY],[34,37+bobY]], C['b']);
        } else {
          putList([[32,37+bobY],[33,36+bobY],[34,37+bobY]], C['o']);
        }
      } else {
        // 300° (facing mostly LEFT): gold right eye prominent + PROMINENT gold star clip facing viewer!
        drawStarClip(26, 24 + bobY, false);
        drawSpinEye(22, 31 + bobY, true, false, f);
        putList([[17,32+bobY],[17,33+bobY]], isUp ? C['M'] : C['m']);
        putList([[24,36+bobY],[25,36+bobY],[26,36+bobY]], C['B']);
        put(25, 36+bobY, C['b']);
        if (isUp) {
          putList([[18,36+bobY],[19,36+bobY],[20,36+bobY]], C['o']);
          putList([[19,37+bobY],[20,37+bobY]], C['b']);
        } else {
          putList([[19,37+bobY],[20,36+bobY],[21,37+bobY]], C['o']);
        }
      }
    }

    // ---------------- ANGLE 90° & 270° (TRUE PROFILES) ----------------
    else if (angle === 90 || angle === 270) {
      const flip = (angle === 270);
      const prof = [
        // x = 8 .. 45 (w = 38), y = 13 .. 44
        "......................KKK.............",
        ".....................KHHHK............",
        "....................KHK...............",
        "....................KHK...............",
        "...............KK...KHK....KK.........",
        "..............KhHKKKKhKKKKHhK.........",
        ".............KhhHHHHHHHHHHhshK........",
        "............KhHHHHHHHHHHHhsEEK........",
        "...........KhHHHLLHLLHHHhsWWEK........",
        "..........KhHHHLLHHLLHHHhWWWEK........",
        ".........KhHHHHHHLLHHHHHhsWWEKK.......",
        "........KhHHhhhHHHHHHHHHHhshHHHK......",
        ".......KhHHhhHHhHHLLHHLLHHhhHHhK......",
        "......KLLLHHhhHHHHHHHHHHHHhhHHhHK.....",
        ".....KhHHhHHHhhHHHHHHddHHHHhHHhHK.....",
        ".....KhHHhHHHHhHHHHdddPPPPHhHHhHK.....",
        "....KhhHHhHHHHhHHHdPPPPPSSsdHHhHK.....",
        "....KhhHHhHHHHhHHddPPPSSSSSSdHHK......",
        "...KhhHHHhHHHHhHddPPPSSSSSSSKhK.......",
        "...KdHHHHhHHHHhddPPPSSSSSSSSK.........",
        "..KdHPPHHhHHPHhddPPSSSSSSSSSSK........",
        "..KdPPPHHhHPPHhddPPSSSSSSSSSK.........",
        "..KPPpPPHhPPPHhhdPPSSSSSSSSSK.........",
        "..KPPpPPPhPPpPhhdPPPSSSSSSSSK.........",
        "...KPPpPPhPPpPPhdPPPSSSSSSSK..........",
        "...KPPpPPhPPpPPhdPPPKSSSSKK...........",
        "....KPPpPqPPpPPhdKKNNWNNK.............",
        "....KPhPPqPPpPPKNNNGWSSSK.............",
        ".....KKK.KPhPPKNNNNWWKSSK.............",
        ".......KKKKPhPKKNNNNNNKK..............",
        ".....KKpPPPHHHKK.KKKKKK...............",
        "......KKKpHHKK........................",
      ];
      drawGrid(prof, flip ? 10 : 8, 13 + bobY, flip);

      if (!flip) {
        // 90° Right profile: magenta left eye
        drawSpinEye(31, 31 + bobY, false, false, f);
        putList([[30,35+bobY],[31,35+bobY],[32,35+bobY],[30,36+bobY],[31,36+bobY]], C['B']);
        put(31, 36+bobY, C['b']);
        if (isUp) {
          putList([[34,36+bobY],[35,36+bobY]], C['o']);
          putList([[34,37+bobY],[35,37+bobY]], C['b']);
        } else {
          putList([[33,37+bobY],[34,36+bobY],[35,37+bobY]], C['o']);
        }
      } else {
        // 270° Left profile: prominent gold star clip + gold right eye
        drawStarClip(19, 24 + bobY, false);
        drawSpinEye(21, 31 + bobY, true, false, f);
        putList([[23,35+bobY],[24,35+bobY],[25,35+bobY],[24,36+bobY],[25,36+bobY]], C['B']);
        put(24, 36+bobY, C['b']);
        if (isUp) {
          putList([[20,36+bobY],[21,36+bobY]], C['o']);
          putList([[20,37+bobY],[21,37+bobY]], C['b']);
        } else {
          putList([[20,37+bobY],[21,36+bobY],[22,37+bobY]], C['o']);
        }
      }
    }

    // ---------------- ANGLE 120° & 240° (REAR-SIDE 3/4 VIEW) ----------------
    else if (angle === 120 || angle === 240) {
      const flip = (angle === 240);
      // 120°: face turned away! Mostly lush lavender->pink back hair, dark navy headband crossing rear,
      // rear cat ears (blue-purple backs), side cheek barely peeking right, cat tail swishing left!
      const rear120 = [
        // x = 9 .. 45 (w = 37), y = 13 .. 44
        "...................KKK...............", // 13
        "..................KHHHK..............", // 14
        "...................KHK...............", // 15
        "...................KHK...............", // 16
        "..........KKK......KHK......KK.......", // 17
        ".........KhHHKKKKKKhKKKKKKKHhK.......", // 18
        "........KhhHHHHHHHHHhhHHHHHHhhK......", // 19
        ".......KLhHHHHHHHHHHhhhHHHHHHhLK.....", // 20
        "......KhhHHHHHHHHHHHHHHHHHHHHhhK.....", // 21
        ".....KhhHHHHHHLLHHLLHHLLHHHHHHhK.....", // 22
        "....KKhHHHHLLHHHHHLLHHHHHLLHHHHKK....", // 23
        "...KKhHHHDDDDDDDDDDDDDDDDDDHHHHKKK...", // 24 headband sweeps across rear!
        "..KHhhHHDDDDDHHDDDDDDHHDDDDDHHhhHK...", // 25
        ".KLLhHHHhHHHHhhHHHHHHhhHHHHHhHHLLK...", // 26
        ".KhHhHHHhHHHHhhHHHHHHhhHHHHHhHHhhK...", // 27
        ".KhHhHHHhHHHhhhHHHHHHhhhHHHHhHHhhK...", // 28
        ".KHhhHHHhHHHhhHHhHHHHhHHhhHHhHHhhK...", // 29
        "..KhhHHHhHHhhHHHHhHHhHHHHhhHhHHhhK...", // 30
        "..KhhHHHhHHhHHHHHhHHhHHHHHhHhHShK....", // 31 tiny sliver of cheek edge turning away
        "..KdhHHHhHhHHHHHhhHHhhHHHHHhHSSK.....", // 32
        "..KdHHHHhHhPPPPhhHHHHhhPPPPhHSSK.....", // 33
        "...KHPPHhHPPpPPhhHHHHhhPpPPPhSK......", // 34
        "...KPPPHhPPpPPPhhPPPPPhhPPpPPK.......", // 35
        "...KPPpPdPPpPPPhPPpPpPPhPPpPPK.......", // 36
        "...KPPpPqPPpPPdPPPppPPPdPPpPK........", // 37
        "....KPPpKPPpPKNNNGWGWNNNKPPK.........", // 38
        "....KPhPKpPPKNNWWGWCWGWNNKPK.........", // 39
        ".....KKK.KKPKNNNNKHHKNNNNKK..........", // 40
        "........KKKK.KKKHLLHHKK.KK...........", // 41
        ".......KKpPPPHHHLLPPPK...............", // 42 swishing cat tail!
        "........KKKpHHKKPPKK.................", // 43
      ];
      drawGrid(rear120, 9, 13 + bobY, flip);
      if (flip) {
        // 240° (turning from back toward left profile): gold star clip clearly visible on left side of back!
        drawStarClip(14, 24 + bobY, false);
      } else {
        // 120°: tiny gold rim of star clip just tucking behind far-left curve
        put(11, 25 + bobY, C['G']); put(11, 26 + bobY, C['Y']);
      }
    }

    // ---------------- ANGLE 150° & 210° (NEAR-BACK 3/4 VIEW) ----------------
    else if (angle === 150 || angle === 210) {
      const flip = (angle === 210);
      // Almost full back view, slightly angled 30°!
      const rear150 = [
        // x = 10 .. 45 (w = 36), y = 13 .. 44
        ".................KKK................", // 13
        "................KHHHK...............", // 14
        "..................KHK...............", // 15
        "..................KHK...............", // 16
        "......KKK.........KHK.......KK......", // 17
        ".....KhHHKKK..KKKKhKKKKK.KKKHhK.....", // 18
        ".....KhhHHHHKKHHHhddhHHHKKHHHhhK....", // 19
        "....KLhHHHHHHHHHHhhhhHHHHHHHHhLK....", // 20
        "....KhhHHHHHHHHhHHHHHHhHHHHHHhhK....", // 21
        "....KhhHHHHHHLLHHLLHHLLHHHHHHhhK....", // 22
        "...KKhHHHHLLHHHHHLLHHHHHLLHHHHhKK...", // 23
        "..KKKHHHHDDDDDDDDDDDDDDDDDDHHHHKKK..", // 24
        ".KHhHHHHDDDDDHHDDDDDDHHDDDDDHHhhHK..", // 25
        "KLLhHHHHhHHHHhhHHHHHHhhHHHHHhHHLLLK.", // 26
        "KhHhHHHHhHHHHhhHHHHHHhhHHHHHhHHhhHK.", // 27
        "KhHhHHHHhHHHhhhHHHHHHhhhHHHHhHHhhHK.", // 28
        "KHhhHHHHhHHHhhHHhHHHHhHHhhHHHhHHhhK.", // 29
        ".KhhHHHHhHHhhHHHHhHHhHHHHhhHHhHHhhK.", // 30
        "..KhhHHHhHHhHHHHHhHHhHHHHHhHHhHHhK..", // 31
        "..KdhHHHhHhHHHHHhhHHhhHHHHHhHhHHdK..", // 32
        "..KdHHHHhHhPPPPhhHHHHhhPPPPhHhHHdK..", // 33
        "...KHPPHhHPPpPPhhHHHHhhPpPPPhHPPHK..", // 34
        "...KPPPHhPPpPPPhhPPPPPhhPPpPPhPPPK..", // 35
        "...KPPpPdPPpPPPhPPpPpPPhPPpPPdPpPK..", // 36
        "...KPPpPqPPpPPdPPPppPPPdPPpPPqPpPK..", // 37
        "....KPPpKPPpPKNNNGWGWNNNKPPpKpPPK...", // 38
        "....KPhPKpPPKNNWWGWCWGWNNKPPpKPhK...", // 39
        ".....KKK.KKPKNNNNKHHKNNNNKPK.KKK....", // 40
        ".........KKK.KKKHLLHHKK.KKK.........", // 41
        ".............KHHLLPPPK..............", // 42
        "..............KKKPPKK...............", // 43
      ];
      drawGrid(rear150, 10, 13 + bobY, flip);
      if (!flip) {
        // 150°: gold star clip emerging on back-left edge (x=13, y=24)
        drawStarClip(13, 24 + bobY, true);
      } else {
        // 210°: gold star clip shifting further right across back-left toward left profile (x=17, y=24)
        drawStarClip(16, 24 + bobY, false);
      }
    }

    // ---------------- ANGLE 180° (TRUE BACK VIEW) ----------------
    else if (angle === 180) {
      const backView = [
        "................KKK.................",
        "...............KHHHK................",
        "..................KHK...............",
        "..................KHK...............",
        ".....KKK..........KHK........KK.....",
        "....KhHHKKK...KKKKhKKKKK..KKKHhK....",
        "....KhhHHHHKKKHHHhddhHHHKKHHHhhK....",
        "....KLhHHHHHHHHHHhhhhHHHHHHHHhLK....",
        "....KhhHHHHHHHHhHHHHHHhHHHHHHhhK....",
        "....KhhHHHHHHLLHHLLHHLLHHHHHHhhK....",
        "...KKhHHHHLLHHHHHLLHHHHHLLHHHHhKK...",
        "..KKKGYHHHDDDDDDDDDDDDDDDDHHHHhKKK..",
        ".KHhHYWYHDDDDDHHDDDDDDHHDDDDDHHhhHK.",
        "KLLhGWCYHhHHHHhhHHHHHHhhHHHHHhHHLLLK",
        "KhHhHYgYHhHHHHhhHHHHHHhhHHHHHhHHhhHK",
        "KhHhHGYhHhHHHhhhHHHHHHhhhHHHHhHHhhHK",
        "KHhhHHHHhHHHhhHHhHHHHhHHhhHHHhHHhhHK",
        ".KhhHHHHhHHhhHHHHhHHhHHHHhhHHhHHhhK.",
        "..KhhHHHhHHhHHHHHhHHhHHHHHhHHhHHhK..",
        "..KdhHHHhHhHHHHHhhHHhhHHHHHhHhHHdK..",
        "..KdHHHHhHhPPPPhhHHHHhhPPPPhHhHHdK..",
        "...KHPPHhHPPpPPhhHHHHhhPpPPPhHPPHK..",
        "...KPPPHhPPpPPPhhPPPPPhhPPpPPhPPPK..",
        "...KPPpPdPPpPPPhPPpPpPPhPPpPPdPpPK..",
        "...KPPpPqPPpPPdPPPppPPPdPPpPPqPpPK..",
        "....KPPpKPPpPKNNNGWGWNNNKPPpKpPPK...",
        "....KPhPKpPPKNNWWGWCWGWNNKPPpKPhK...",
        ".....KKK.KKPKNNNNKHHKNNNNKPK.KKK....",
        "..........KKK.KKKHLLHHKK.KKK........",
        "...............KHHLLPPPK............",
        "................KKKPPKK.............",
      ];
      drawGrid(backView, 10, 13 + bobY, false);
    }
  }
}

renderExtraAnim(EXTRA_NAME, FRAME_INDEX);
