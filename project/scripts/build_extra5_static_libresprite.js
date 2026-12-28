// LibreSprite v1.3 native pixel-art builder for the 5 extra Gemini-chan forms (Phase 1 Static Keyframes)
// Strictly anchored to Normal_Gemini_v2_48x48.png palette & proportions + official 10_Gemini turnaround sheet.
// Globals injected: TARGET_FORM in:
//   "PanCenter", "Grab", "Grabbing",
//   "PanUp_0", "PanUp_90", "PanUp_180", "PanUp_270",
//   "PanDown_0", "PanDown_90", "PanDown_180", "PanDown_270"

function buildExtraForm(form) {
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

  // Exact official Gemini-chan 48x48 palette extracted from Normal_Gemini_v2_48x48.png
  const C = {
    'K': hex("#120f1a"), // outline black
    'W': hex("#ffffff"), // pure white
    'L': hex("#d6daff"), // hair highlight ice-lavender
    'H': hex("#a2a6f4"), // hair main periwinkle
    'h': hex("#7c78d4"), // hair mid-shade
    'd': hex("#524c9c"), // hair deep shadow
    'P': hex("#c498f6"), // inner/lower pink-violet hair
    'p': hex("#d2a0ff"), // bright pink-violet hair highlight
    'q': hex("#9c72d8"), // pink-violet shade
    'E': hex("#ffbace"), // inner ear pink
    'e': hex("#f7b4c6"), // inner ear soft pink
    'S': hex("#ffeadc"), // skin light
    's': hex("#f4ccba"), // skin shade
    'B': hex("#ee92ae"), // blush pink
    'b': hex("#f66a98"), // deep blush / open mouth pink
    'O': hex("#ea96a4"), // soft mouth pink
    'o': hex("#c85878"), // mouth dark accent
    'R': hex("#602e34"), // warm eyelash brown
    'M': hex("#f6529e"), // left eye magenta bright
    'm': hex("#b02466"), // left eye magenta deep
    'Y': hex("#ffd048"), // right eye gold / star gold bright
    'y': hex("#ce7e22"), // right eye amber / star gold shade
    'G': hex("#f8d866"), // star gold highlight
    'g': hex("#dda838"), // star gold mid
    'D': hex("#232346"), // dark navy outfit / headband
    'N': hex("#363668"), // navy mid highlight
    'C': hex("#76d4ff"), // crystal cyan / sweat
    'c': hex("#d8f4ff"), // pale cyan highlight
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
  function drawGrid(grid, ox, oy) {
    for (let ry = 0; ry < grid.length; ry++) {
      const row = grid[ry];
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        if (ch === '.' || ch === ' ') continue;
        if (C[ch] !== undefined) put(ox + rx, oy + ry, C[ch]);
      }
    }
  }

  // Always clear top-left default arrow cleanly on Normal-based forms
  if (form === "PanCenter" || form === "Grab" || form === "Grabbing") {
    clearRect(0, 0, 16, 16);
  }

  // =========================================================================
  // 1. PAN CENTER: Hands gathered together in the middle + puffed breath-holding face!
  //    Clean sleek hair silhouette matching Normal/Grab + colorful bright navy/gold/white sleeves around clasped hands!
  // =========================================================================
  if (form === "PanCenter") {
    // 1) Keep Normal's clean sleek outer hair silhouette on y=42..47 (no bulky outward hair blobs!)
    //    Fill chest & sides around gathered hands with vivid Gemini outfit colors:
    //    bright white cuffs (W/L), warm gold trim (G/g), vivid indigo-blue shoulders (N/d) — NO muddy black block!
    const lowerGrid = [
      // x = 11 .. 44 (width 34)
      ".KPPpPPdhhKKKKKKKKKKKKhhdPPpPPPPK.", // y=42
      "KPPPPpPdKWGNddWWCWWddNGWKdPdpPPPPK", // y=43 white-cyan-gold collar + vivid indigo shoulders
      "KPPPppPKWWGKNKSSsKSSKNKGWWKppPPPPK", // y=44 bright white cuffs + gold trim flanking BOTH clasped paws!
      "KPPpPPKLLWGdKSSSsSSSKdGWLLKPPPppPK", // y=45 soft ice-white cuffs + cozy clasped pink hands (soft 's' crease!)
      ".KPhhPKddNNKKssSSsSSKKNNddKPPPhhK.", // y=46 vivid blue-violet sleeve hem + continuous bottom
      "..KKKKKKKKKKKKKKKKKKKKKKKKKKKKKK..", // y=47 crisp unbroken rounded bottom edge
    ];
    clearRect(10, 42, 46, 47);
    drawGrid(lowerGrid, 11, 42);

    // 2) Breath-holding puffed cheeks (bulge outer cheek by 1px + rich rosy puff blush)
    // Reset face lower zone cleanly (x=18..37, y=38..41)
    for (let y = 38; y <= 41; y++)
      for (let x = 19; x <= 36; x++)
        put(x, y, C['S']);

    // Slight puffed cheek outline expansion & rosy puff pads
    putList([[18,38],[18,39],[18,40]], C['B']);
    putList([[37,38],[37,39],[37,40]], C['B']);
    putList([[19,38],[20,38],[21,38],[22,38],[19,39],[20,39],[21,39],[22,39],[20,40],[21,40]], C['B']);
    putList([[20,38],[21,38],[20,39],[21,39]], C['b']); // deep breath-hold rosy puff left
    putList([[33,38],[34,38],[35,38],[36,38],[33,39],[34,39],[35,39],[36,39],[34,40],[35,40]], C['B']);
    putList([[34,38],[35,38],[34,39],[35,39]], C['b']); // deep breath-hold rosy puff right
    // Soft chin shadow above gathered hands
    putList([[21,41],[22,41],[33,41],[34,41]], C['s']);

    // 3) Determined breath-holding furrowed brows (angled slightly inward)
    putList([[20,32],[21,32],[22,32]], C['R']);
    putList([[23,33]], C['K']);
    putList([[35,32],[34,32],[33,32]], C['R']);
    putList([[32,33]], C['K']);

    // 4) Eyes slightly squeezed up at bottom by puffed cheeks (y=37 blush/lid lifts)
    putList([[21,37],[22,37],[23,37]], C['B']);
    putList([[32,37],[33,37],[34,37]], C['B']);
    // Bright focused highlights in eyes
    putList([[22,35]], C['W']);
    putList([[32,35]], C['W']);

    // 5) Tightly pinched breath-holding mouth ("—") with tiny cheek-puff dimples
    putList([[26,39],[27,39],[28,39],[29,39]], C['o']);
    putList([[25,38],[25,40],[30,38],[30,40]], C['O']);
  }

  // =========================================================================
  // 2. GRAB: Playful waving right hand raised on viewer-left + curious bright smile!
  // =========================================================================
  else if (form === "Grab") {
    // 1) Replace viewer-left bottom hand (x=14..20, y=44..47) with clean navy sleeve/hair edge
    const leftBottomFix = [
      "KPPPppPKDD", // y=44 (x=11..20)
      "KPPpPPPKDD", // y=45
      ".KPhhPPKKK", // y=46
      "..KKKKKK..", // y=47
    ];
    clearRect(11, 44, 20, 47);
    drawGrid(leftBottomFix, 11, 44);

    // 2) Draw cute raised waving little hand on viewer-left beside cheek (x=6..16, y=32..42)
    //    Includes 2 tiny playful motion arcs outside the hand!
    const waveHand = [
      // x = 6 .. 16 (w=11), y = 32 .. 42 (h=11)
      "..W...KK...", // y=32
      ".W...KSSK..", // y=33
      "....KSSSKK.", // y=34
      ".W.KKSSKSSK", // y=35
      "...KSSKSSSK", // y=36
      "...KSSSSSSK", // y=37
      "....KSSsSSK", // y=38
      "....KssSSK.", // y=39
      ".....KDDK..", // y=40
      "....KDWWDK.", // y=41
      "....KDDDDK.", // y=42
    ];
    drawGrid(waveHand, 6, 32);

    // 3) Curious playful smiling expression looking slightly up-left toward open grab hand
    // Raised playful left brow, soft right brow
    putList([[20,31],[21,31],[22,31]], C['R']);
    putList([[32,32],[33,32],[34,32]], C['R']);

    // Eyes sparkling upward-left
    putList([[21,35]], C['W']);
    putList([[22,35],[21,36],[22,36],[23,36]], C['M']);
    putList([[23,35]], C['m']);
    putList([[31,35]], C['W']);
    putList([[32,35],[31,36],[32,36],[33,36]], C['Y']);
    putList([[33,35]], C['y']);

    // Sweet playful cat smile ':3'
    for (let y = 38; y <= 41; y++)
      for (let x = 24; x <= 31; x++)
        put(x, y, C['S']);
    putList([[25,39],[27,39],[28,39],[30,39]], C['O']);
    putList([[26,40],[29,40]], C['o']);
    // Rosy cheerful blush
    putList([[19,38],[20,38],[21,38],[34,38],[35,38],[36,38]], C['B']);
    putList([[20,39],[35,39]], C['b']);
  }

  // =========================================================================
  // 3. GRABBING: Squashed flat gripping bottom edge tightly + nervous tiny dot eyes!
  // =========================================================================
  else if (form === "Grabbing") {
    // Capture source Normal character first so we can cleanly lower & flatten without ANY seam!
    const src = img.getImageData();
    function getS(x, y) {
      if (x < 0 || x >= W || y < 0 || y >= H) return [0, 0, 0, 0];
      const i = (y * W + x) * 4;
      return [src[i], src[i+1], src[i+2], src[i+3]];
    }
    clearAll();

    // Clean, artifact-free vertical squash:
    // Map destination row dy=17..44 directly by sampling source row sy (no gaps, no stray horizontal lines!)
    const rowMap = [
      // [dy, sy]
      [17, 14], [18, 15], [19, 16], [20, 17],
      [21, 18], [22, 19], [23, 20], [24, 22], [25, 23], // cat ears slightly squashed flat
      [26, 24], [27, 25], [28, 26], [29, 27], [30, 28],
      [31, 29], [32, 30], [33, 31], [34, 32],           // bangs & forehead seamless
      [35, 33], [36, 34], [37, 35], [38, 36], [39, 37],
      [40, 38], [41, 39], [42, 40], [43, 41], [44, 42],
    ];
    for (let idx = 0; idx < rowMap.length; idx++) {
      const dy = rowMap[idx][0];
      const sy = rowMap[idx][1];
      for (let sx = 8; sx <= 47; sx++) {
        const p = getS(sx, sy);
        if (p[3] === 0) continue;
        // Gentle horizontal pancake widen (+1px outward on cheek/hair rows dy>=32)
        let dx = sx;
        if (dy >= 32 && dy <= 43) {
          if (sx <= 18) dx = Math.max(7, sx - 1);
          else if (sx >= 37) dx = Math.min(47, sx + 1);
        }
        put(dx, dy, col.rgba(p[0], p[1], p[2], p[3]));
        if (dx !== sx) put(sx, dy, col.rgba(p[0], p[1], p[2], p[3]));
      }
    }

    // Re-draw crisp squashed bottom edge + two little hands CLAWING/CLENCHING bottom edge tightly!
    const gripBottom = [
      // x = 10 .. 45 (w=36), y = 43 .. 47
      ".KPPPpKKKKKKKDDDDYYDDDDKKKKKKKpPPPK.", // y=43
      "KPPPKKSSKSSKSDDWWhPWWDDKSSKSSKKPPPK.", // y=44
      "KPPKKSsSKsSSKDDHWWhWWDDKSSsKSsKKPPK.", // y=45
      ".KPKKssSKssSKKKKKKKKKKKKssSKssKKPK..", // y=46
      "..KK.KKKKKKKK..........KKKKKKKK.KK..", // y=47
    ];
    clearRect(9, 43, 46, 47);
    drawGrid(gripBottom, 10, 43);

    // Clear inner cheek/eye zone cleanly (x=19..36, y=35..42) while keeping cute center bangs tips!
    for (let y = 36; y <= 42; y++)
      for (let x = 19; x <= 36; x++)
        put(x, y, C['S']);
    // Restore cute purple center bangs triangle dipping slightly between eyes (x=25..30, y=35..36)
    putList([[25,35],[26,35],[27,35],[28,35],[29,35],[30,35]], C['P']);
    putList([[26,36],[27,36],[28,36],[29,36]], C['P']);
    putList([[27,37],[28,37]], C['h']);

    // Worried tiny angled brows (warm lash brown, soft & cute!)
    putList([[20,35],[21,35],[22,34]], C['R']);
    putList([[35,35],[34,35],[33,34]], C['R']);

    // Soft rounded cute scared dot eyes (top lash dark, lower lid soft skin/blush - NO heavy square black box!)
    // Left eye (viewer-left x=19..24, y=36..40): bright white scared eye + tiny magenta dot pupil!
    const leftDotEye = [
      ".KKKK.", // y=36 upper lash
      "RWWWWR", // y=37
      "WWMWWW", // y=38 tiny magenta dot!
      "WWmMWW", // y=39
      ".BBBB.", // y=40 soft rosy lower lid
    ];
    drawGrid(leftDotEye, 19, 36);

    // Right eye (viewer-right x=31..36, y=36..40): bright white scared eye + tiny gold dot pupil!
    const rightDotEye = [
      ".KKKK.", // y=36
      "RWWWWR", // y=37
      "WWWYW.", // y=38
      "WWYyWW", // y=39
      ".BBBB.", // y=40
    ];
    drawGrid(rightDotEye, 31, 36);
    put(36, 38, C['W']);

    // Nervous rosy panic blush & cute wavy tense mouth
    putList([[18,40],[19,40],[20,40],[35,40],[36,40],[37,40]], C['B']);
    putList([[19,40],[36,40]], C['b']);
    putList([[25,41],[26,40],[27,41],[28,40],[29,41],[30,40]], C['o']);

    // Crisp cyan sweat drop floating cleanly beside LEFT ear (x=8..10, y=21..25, zero overlap with gold star clip!)
    const sweat = [
      ".K.",
      "KWK",
      "KcK",
      "KCK",
      ".K.",
    ];
    drawGrid(sweat, 8, 22);
  }

  // =========================================================================
  // 4 & 5. FLOATING CHIBI 360-DEGREE TURNAROUND (PanUp & PanDown)
  // Full floating cute round chibi silhouette (not cut flat at bottom!)
  // 4 Canonical Angles for Phase 1 QC: 0° Front, 90° Right Profile, 180° True Back, 270° Left Profile
  // 100% faithful to official 10_Gemini turnaround sheet (headband, star clip on her left,
  // purple->pink-violet wave hair, dual side buns, fluffy cat tail!).
  // =========================================================================
  else if (form.startsWith("PanUp_") || form.startsWith("PanDown_")) {
    const isUp = form.startsWith("PanUp_");
    const angle = parseInt(form.split("_")[1], 10);
    clearAll();

    if (angle === 0) {
      // 0° FRONT: Compact, clean floating chibi Gemini-chan (trimmed lower body by 2 rows + sleek Normal/Grab-style hair!)
      // Crisp, light & uncluttered lower silhouette (y=13..43, ends cleanly at y=43!)
      const frontBase = [
        // x = 10 .. 45 (w = 36), y = 13 .. 44
        ".................KKK................", // 13 ahoge
        "................KHHHK...............", // 14
        "...............KHK..................", // 15
        "...............KHK..................", // 16
        ".....KK........KHK..........KKK.....", // 17 ears tip
        "....KhHKKK..KKKKhKKKKK...KKKHhHK....", // 18
        "....KshHHHKKHHHhddhHHHKKKHHHhhsK....", // 19
        "....KEehHHHHHHHHhhHHHHHHHHHheEEK....", // 20
        "....KEWshHHHHdddHdHdddHHHHhsWWEK....", // 21
        "....KEWWshHHhHhhHHHhhHhHHhsWWWEK....", // 22
        "...KKEWWWLHHLLHLLHLLHLLHHLhWWWEKK...", // 23
        "..KKKshLLLhLHHLHHHHHHLHHLHHhsHKKKK..", // 24
        ".KHhhHhHHHhLLhLLLLHLLhLLHHhHGYHhhKK.", // 25 side buns + gold star clip
        "KLLLHHHHHhHHHhLHLLHLHhHHHHhHYWYhLLLK", // 26
        "KhHhhHHHHhHHddHHHHHHHddHHHhGWCYhhHHK", // 27
        "KhHhhHHHHhPdddPPPPPPPdddHHhHYgYhHHHK", // 28
        "KHhhhHHHdhdsSsdPPPhPPdSsdPHhGYHdhHHK", // 29
        ".KhhhHHPddsSSShhPPPPhSSSsdhhHHHhhKK.", // 30
        "..KdhKhPPdsSSSShPPPPhSSSSsdPPdHHdK..", // 31 face
        "..KhhKhPPdsSSSSSSSSSSSSSSsdPPdHhhK..", // 32
        "..KK.KdPPdsSSSSSSSSSSSSSSsdPPdP.KK..", // 33
        ".....KdPPdsSSSSSSSSSSSSSSsdPPdK.....", // 34
        ".....KddPhSSSSSSSSSSSSSSSShPddK.....", // 35
        "....KKdhdKhSSSSSSSSSSSSSShKhhdKK....", // 36
        "...KPPdPhhKsSSSSSSSSSSSSsKhhPdPPK...", // 37 sleek Normal-like lower hair (no bulky blobs!)
        "...KPPpPPhdKKsSSSSSSSSsKKdhPPpPPK...", // 38
        "...KPPpPPdhhKKKKKKKKKKKKhhdPPpPPK...", // 39 clean chin line
        "....KPPpKSSKNNGWWCWGGNNKSSKpPPK.....", // 40 compact crisp floating torso (only 3 clean rows!)
        "....KPhPKssKNNDWWWWWDNNKssKPhPK.....", // 41 bright white-gold starry chest + clean little hands
        ".....KKK.KK.KNNNNNNNNNK.KK.KKK......", // 42 neat rounded chibi bottom!
        ".............KKKKKKKKK..............", // 43
      ];
      drawGrid(frontBase, 10, 13);

      if (isUp) {
        // PanUp 0°: EXCITED / FULL-SPEED DASH EXPRESSION!
        // Soft moe Normal-style lash (NO heavy dark bottom box!) + sparkling starry heterochromia eyes + happy open dash grin!
        putList([[19,30],[20,30],[21,30]], C['R']);
        putList([[34,30],[35,30],[36,30]], C['R']);

        // Left eye (x=19..24, y=31..35): soft moe magenta star eye matching Normal's exact tenderness!
        const eyeL = [
          ".KKK..",
          "RKKmM.",
          "RWWMm.",
          "WMMWM.",
          "WMBBM.",
        ];
        drawGrid(eyeL, 19, 31);

        // Right eye (x=31..36, y=31..35): soft moe gold star eye matching Normal!
        const eyeR = [
          "..KKK.",
          ".YyKKR",
          ".yYWWR",
          ".YWYYW",
          ".YBBYW",
        ];
        drawGrid(eyeR, 31, 31);

        // Rosy thrilled cheeks
        putList([[18,36],[19,36],[20,36],[21,36],[19,37],[20,37]], C['B']);
        putList([[34,36],[35,36],[36,36],[37,36],[35,37],[36,37]], C['B']);
        putList([[19,36],[36,36]], C['b']);

        // Big energetic open dash mouth ('▽' cheering!)
        putList([[25,36],[26,36],[27,36],[28,36],[29,36],[30,36]], C['o']);
        putList([[26,37],[27,37],[28,37],[29,37]], C['b']);
        putList([[27,38],[28,38]], C['b']);
        putList([[26,38],[29,38]], C['o']);
      } else {
        // PanDown 0°: DIZZY SPIRAL EYES (@_@) + WAVY DIZZY MOUTH!
        // Worried dizzy brows
        putList([[19,30],[20,30],[21,31]], C['R']);
        putList([[36,30],[35,30],[34,31]], C['R']);

        // Left spiral '@' eye (x=18..23, y=31..36) in bright/deep magenta on white
        const spiralL = [
          ".MMMM.",
          "MWWWWM",
          "MWmmWM",
          "MWmWWM",
          "MWWWmM",
          ".mMMm.",
        ];
        drawGrid(spiralL, 18, 31);

        // Right spiral '@' eye (x=32..37, y=31..36) in bright/deep gold on white
        const spiralR = [
          ".YYYY.",
          "YWWWWY",
          "YWyyWY",
          "YWWyWY",
          "YyWWWY",
          ".yYYy.",
        ];
        drawGrid(spiralR, 32, 31);

        // Dizzy flushed cheeks
        putList([[18,37],[19,37],[20,37],[35,37],[36,37],[37,37]], C['B']);
        putList([[19,37],[36,37]], C['b']);

        // Cute dizzy wavy mouth ('~')
        putList([[25,37],[26,38],[27,37],[28,38],[29,37],[30,38]], C['o']);
      }
    }

    else if (angle === 180) {
      // 180° TRUE BACK VIEW! Sleek trimmed lower silhouette (matching 0° height y=13..43!)
      // Faithful to official 10_Gemini turnaround sheet: headband, star clip on back-left, clean lavender->pink hair, cute cat tail!
      const backView = [
        // x = 10 .. 45 (w = 36), y = 13 .. 44
        "................KKK.................", // 13 mirrored ahoge
        "...............KHHHK................", // 14
        "..................KHK...............", // 15
        "..................KHK...............", // 16
        ".....KKK..........KHK........KK.....", // 17 cat ear backs
        "....KhHHKKK...KKKKhKKKKK..KKKHhK....", // 18
        "....KhhHHHHKKKHHHhddhHHHKKHHHhhK....", // 19
        "....KLhHHHHHHHHHHhhhhHHHHHHHHhLK....", // 20
        "....KhhHHHHHHHHhHHHHHHhHHHHHHhhK....", // 21
        "....KhhHHHHHHLLHHLLHHLLHHHHHHhhK....", // 22 angel-halo highlight
        "...KKhHHHHLLHHHHHLLHHHHHLLHHHHhKK...", // 23
        "..KKKGYHHHDDDDDDDDDDDDDDDDHHHHhKKK..", // 24 NAVY HEADBAND + GOLD STAR CLIP ON BACK-LEFT
        ".KHhHYWYHDDDDDHHDDDDDDHHDDDDDHHhhHK.", // 25
        "KLLhGWCYHhHHHHhhHHHHHHhhHHHHHhHHLLLK", // 26 side buns + star clip
        "KhHhHYgYHhHHHHhhHHHHHHhhHHHHHhHHhhHK", // 27
        "KhHhHGYhHhHHHhhhHHHHHHhhhHHHHhHHhhHK", // 28
        "KHhhHHHHhHHHhhHHhHHHHhHHhhHHHhHHhhHK", // 29
        ".KhhHHHHhHHhhHHHHhHHhHHHHhhHHhHHhhK.", // 30
        "..KhhHHHhHHhHHHHHhHHhHHHHHhHHhHHhK..", // 31
        "..KdhHHHhHhHHHHHhhHHhhHHHHHhHhHHdK..", // 32
        "..KdHHHHhHhPPPPhhHHHHhhPPPPhHhHHdK..", // 33 pink-violet gradient begins
        "...KHPPHhHPPpPPhhHHHHhhPpPPPhHPPHK..", // 34 sleek tapered silhouette!
        "...KPPPHhPPpPPPhhPPPPPhhPPpPPhPPPK..", // 35
        "...KPPpPdPPpPPPhPPpPpPPhPPpPPdPpPK..", // 36
        "...KPPpPqPPpPPdPPPppPPPdPPpPPqPpPK..", // 37
        "....KPPpKPPpPKNNNGWGWNNNKPPpKpPPK...", // 38 crisp starry back + sleek hair
        "....KPhPKpPPKNNWWGWCWGWNNKPPpKPhK...", // 39
        ".....KKK.KKPKNNNNKHHKNNNNKPK.KKK....", // 40 compact lower back + fluffy cat tail
        "..........KKK.KKKHLLHHKK.KKK........", // 41
        "...............KHHLLPPPK............", // 42 neat fluffy lavender->pink cat tail!
        "................KKKPPKK.............", // 43
      ];
      drawGrid(backView, 10, 13);
    }

    else if (angle === 90) {
      // 90° RIGHT PROFILE (facing RIGHT): sleeker flowing hair + trimmed compact lower body (y=13..43!)
      const rightProfile = [
        // x = 8 .. 45 (w = 38), y = 13 .. 44
        "......................KKK.............", // 13 ahoge
        ".....................KHHHK............", // 14
        "....................KHK...............", // 15
        "....................KHK...............", // 16
        "...............KK...KHK....KK.........", // 17 ears
        "..............KhHKKKKhKKKKHhK.........", // 18
        ".............KhhHHHHHHHHHHhshK........", // 19
        "............KhHHHHHHHHHHHhsEEK........", // 20
        "...........KhHHHLLHLLHHHhsWWEK........", // 21
        "..........KhHHHLLHHLLHHHhWWWEK........", // 22
        ".........KhHHHHHHLLHHHHHhsWWEKK.......", // 23
        "........KhHHhhhHHHHHHHHHHhshHHHK......", // 24
        ".......KhHHhhHHhHHLLHHLLHHhhHHhK......", // 25
        "......KLLLHHhhHHHHHHHHHHHHhhHHhHK.....", // 26
        ".....KhHHhHHHhhHHHHHHddHHHHhHHhHK.....", // 27
        ".....KhHHhHHHHhHHHHdddPPPPHhHHhHK.....", // 28
        "....KhhHHhHHHHhHHHdPPPPPSSsdHHhHK.....", // 29
        "....KhhHHhHHHHhHHddPPPSSSSSSdHHK......", // 30
        "...KhhHHHhHHHHhHddPPPSSSSSSSKhK.......", // 31
        "...KdHHHHhHHHHhddPPPSSSSSSSSK.........", // 32
        "..KdHPPHHhHHPHhddPPSSSSSSSSSSK........", // 33 cute nose bump
        "..KdPPPHHhHPPHhddPPSSSSSSSSSK.........", // 34
        "..KPPpPPHhPPPHhhdPPSSSSSSSSSK.........", // 35 sleeker tapering hair!
        "..KPPpPPPhPPpPhhdPPPSSSSSSSSK.........", // 36
        "...KPPpPPhPPpPPhdPPPSSSSSSSK..........", // 37
        "...KPPpPPhPPpPPhdPPPKSSSSKK...........", // 38
        "....KPPpPqPPpPPhdKKNNWNNK.............", // 39 trimmed compact mini torso + bright white cuff + paw!
        "....KPhPPqPPpPPKNNNGWSSSK.............", // 40
        ".....KKK.KPhPPKNNNNWWKSSK.............", // 41
        ".......KKKKPhPKKNNNNNNKK..............", // 42 neat fluffy cat tail curling left!
        ".....KKpPPPHHHKK.KKKKKK...............", // 43
        "......KKKpHHKK........................", // 44
      ];
      drawGrid(rightProfile, 8, 13);

      // Draw side-profile LEFT eye (magenta!) at x=31..35, y=31..35 — soft moe lash, NO dark bottom box!
      if (isUp) {
        putList([[31,30],[32,30],[33,30]], C['R']);
        const pEye = [
          "KKKR",
          "RmMW",
          "WMmW",
          "WMMW",
          ".BB.",
        ];
        drawGrid(pEye, 31, 31);
        putList([[30,35],[31,35],[32,35],[30,36],[31,36]], C['B']);
        put(31, 36, C['b']);
        // Excited open profile grin
        putList([[34,36],[35,36]], C['o']);
        putList([[34,37],[35,37]], C['b']);
      } else {
        // Dizzy '@' magenta profile eye + wavy mouth
        putList([[31,30],[32,30]], C['R']);
        const pSpiral = [
          "MMMM",
          "MWWM",
          "MmWM",
          "MWmM",
          "mMMm",
        ];
        drawGrid(pSpiral, 31, 31);
        putList([[30,36],[31,36]], C['b']);
        putList([[33,37],[34,36],[35,37]], C['o']);
      }
    }

    else if (angle === 270) {
      // 270° LEFT PROFILE (facing LEFT): mirrors sleek 90° silhouette + prominent GOLD 4-POINT STAR CLIP!
      const leftProfile = [
        // x = 10 .. 47 (w = 38), y = 13 .. 44
        ".............KKK......................", // 13
        "............KHHHK.....................", // 14
        "...............KHK....................", // 15
        "...............KHK....................", // 16
        ".........KK....KHK...KK...............", // 17
        ".........KhHKKKKhKKKKHhK..............", // 18
        "........KhshHHHHHHHHHHhhK.............", // 19
        "........KEEsHHHHHHHHHHHhK.............", // 20
        "........KEWWshHHLLHLLHHHhK............", // 21
        "........KEWWWhHHLLHHLLHHHhK...........", // 22
        ".......KKEWWshHHHHLLHHHHHHhK..........", // 23
        "......KHHHsGYHHHHHHHHhhhHHhK..........", // 24 GOLD STAR CLIP ON HER LEFT SIDE
        "......KhHHYWYHHLLHHLLHHhhHHhK.........", // 25
        ".....KHhHGWCYHHHHHHHHHHhhHHLLLK.......", // 26
        ".....KHhHHYgYHHddHHHHHHhhHHhHHhK......", // 27
        ".....KHhHHHGYPPPdddHHHHhHHHHhHHhK.....", // 28
        ".....KHhHHdsSSPPPPPdHHHhHHHHhHHhhK....", // 29
        "......KHHdSSSSSSPPPddHHhHHHHhHHhhK....", // 30
        ".......KhKSSSSSSSPPPddHhHHHHhHHHhhK...", // 31
        ".........KSSSSSSSSPPPddhHHHHhHHHHdK...", // 32
        "........KSSSSSSSSSSPPddhHPHHhHHPHdK...", // 33 cute nose bump
        ".........KSSSSSSSSSPPddhHPPHhHHPPdK...", // 34
        ".........KSSSSSSSSSPPdhHPPPhHPpPPK....", // 35 sleeker tapering hair!
        ".........KSSSSSSSSPPPdhHpPPhHPpPPK....", // 36
        "..........KSSSSSSSPPPdhHpPPhHPpPK.....", // 37
        "...........KKSSSSKPPPdhhPpPPhPpPK.....", // 38
        ".............KNNWNNKKdhhPpPPqPpPK.....", // 39 trimmed compact mini torso + bright white cuff + paw!
        ".............KSSSWGNNNKPPpPPqPhPK.....", // 40
        ".............KSSKWWNNNNKPPPhK.KKK.....", // 41
        "..............KKNNNNNNKKPhPKKKK.......", // 42 neat fluffy cat tail curling right!
        "...............KKKKKK.KKHHHPPpKK......", // 43
        "........................KKHHpKKK......", // 44
      ];
      drawGrid(leftProfile, 10, 13);

      // Draw side-profile RIGHT eye (GOLD!) at x=21..24, y=31..35 — soft moe lash, NO dark bottom box!
      if (isUp) {
        putList([[22,30],[23,30],[24,30]], C['R']);
        const pEyeR = [
          "RKKK",
          "WYyR",
          "WyYW",
          "WYYW",
          ".BB.",
        ];
        drawGrid(pEyeR, 21, 31);
        putList([[23,35],[24,35],[25,35],[24,36],[25,36]], C['B']);
        put(24, 36, C['b']);
        putList([[20,36],[21,36]], C['o']);
        putList([[20,37],[21,37]], C['b']);
      } else {
        putList([[23,30],[24,30]], C['R']);
        const pSpiralR = [
          "YYYY",
          "YWWY",
          "YWyy",
          "YyWY",
          "yYYy",
        ];
        drawGrid(pSpiralR, 21, 31);
        putList([[24,36],[25,36]], C['b']);
        putList([[20,37],[21,36],[22,37]], C['o']);
      }
    }
  }
}

buildExtraForm(TARGET_FORM);
