// LibreSprite v1.3 native script: build the remaining 5 character expression cursors
// Anchored 100% to approved Normal_Gemini_v2_48x48.png for rock-solid silhouette & persona fidelity.
// Global injected: CHAR_NAME in ["Link", "Working", "Help", "Unavailable", "Person"]

function buildCharacterSprite(name) {
  const sprite = app.activeSprite;
  const col = app.pixelColor;
  const img = sprite.layer(0).cel(0).image;

  function hex(h, a) {
    const v = parseInt(h.slice(1), 16);
    return col.rgba((v >> 16) & 255, (v >> 8) & 255, v & 255, a === undefined ? 255 : a);
  }
  const T = col.rgba(0, 0, 0, 0);

  function putList(pts, c) {
    for (let i = 0; i < pts.length; i++) img.putPixel(pts[i][0], pts[i][1], c);
  }
  function clearRect(x0, y0, x1, y1) {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        img.putPixel(x, y, T);
  }
  function drawGrid(grid, ox, oy, cmap) {
    for (let ry = 0; ry < grid.length; ry++) {
      const row = grid[ry];
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        if (ch === '.' || ch === ' ') continue;
        img.putPixel(ox + rx, oy + ry, cmap[ch]);
      }
    }
  }

  // Exact colors from Normal_Gemini_v2_48x48.png
  const K  = hex("#120f1a"); // outline black
  const W  = hex("#ffffff"); // pure white
  const A1 = hex("#d6daff"); // arrow light blue
  const A2 = hex("#a2a6f4"); // arrow mid periwinkle
  const A3 = hex("#7c78d4"); // arrow shade
  const SK = hex("#ffeadc"); // skin light
  const SS = hex("#f4ccba"); // skin shade
  const BL = hex("#ee92ae"); // cheek blush
  const B2 = hex("#f66a98"); // deeper shy blush
  const MO = hex("#ea96a4"); // soft mouth pink
  const MD = hex("#c85878"); // open/accent mouth
  const LB = hex("#602e34"); // warm lash brown
  const M1 = hex("#f6529e"); // left eye bright magenta
  const M2 = hex("#b02466"); // left eye deep magenta
  const Y1 = hex("#ffd048"); // right eye bright gold
  const Y2 = hex("#ce7e22"); // right eye deep amber
  const TR = hex("#76d4ff"); // tear cyan
  const T2 = hex("#d8f4ff"); // tear highlight
  const G1 = hex("#f8d866"); // gold bright
  const G2 = hex("#dda838"); // gold mid
  const C1 = hex("#76bcff"); // crystal cyan
  const P1 = hex("#d48cff"); // crystal pink-purple
  const R1 = hex("#ff4d6d"); // unavailable bright red
  const R2 = hex("#c9224a"); // unavailable dark red
  const H1 = hex("#ff6b9e"); // heart bright pink
  const H2 = hex("#ffadc9"); // heart highlight

  const iconMap = {
    'K': K, 'W': W, '1': A1, '2': A2, '3': A3,
    'G': G1, 'g': G2, 'C': C1, 'P': P1,
    'R': R1, 'r': R2, 'H': H1, 'h': H2, 'S': SK, 's': SS
  };

  // =========================================================================
  // 1. LINK: Wink (left eye open magenta, right eye happy closed arc) + Pointer Hand
  // =========================================================================
  if (name === "Link") {
    // Replace top-left arrow (0..11, 0..15) with crisp pixel pointing hand (hotspot 5, 0)
    clearRect(0, 0, 12, 16);
    const handGrid = [
      "....KK........",
      "...KWWK.......",
      "...KWWK.......",
      "...KWWK.......",
      "...KWWKKK.....",
      "...KWWKWWKK...",
      ".KKKWWKWWKWKK.",
      "KWWKWWKWWKWWK.",
      "KWWKWW1WW1WWK.",
      ".KW1WW1WW1W1K.",
      ".KW111111111K.",
      "..KW11111112K.",
      "..K11111112K..",
      "...K1111122K..",
      "...K222222K...",
      "....KKKKKK...."
    ];
    drawGrid(handGrid, 0, 0, iconMap);

    // Right eye (viewer's right, x=31..35, y=33..37) -> cheerful wink arc (^)
    for (let y = 33; y <= 37; y++) {
      for (let x = 31; x <= 35; x++) img.putPixel(x, y, SK);
    }
    putList([[32,35],[33,35],[34,35]], K);
    putList([[31,36],[35,36]], LB);
    putList([[32,37],[33,37],[34,37]], BL);

    // Extra cheerful smile mouth
    putList([[26,39],[29,39]], MO);
    putList([[27,40],[28,40]], MD);
  }

  // =========================================================================
  // 2. WORKING: Focused/serious expression + Arrow with spinning Gemini Mini-Star
  // =========================================================================
  else if (name === "Working") {
    // Keep top-left arrow (hotspot 0,0) and add crisp Gemini mini-star at (11..17, 6..12)
    const starGrid = [
      "...K...",
      "..KGK..",
      ".KGCGK.",
      "KGCWPKK",
      ".KgPgK.",
      "..KgK..",
      "...K..."
    ];
    drawGrid(starGrid, 11, 6, iconMap);

    // Serious/determined brows (slight inward slant above eyes)
    putList([[23,32],[24,33]], K);
    putList([[32,32],[31,33]], K);
    // Flatten top lid slightly for focused look (keep heterochromia crisp!)
    putList([[21,34],[22,34],[23,34]], K);
    putList([[32,34],[33,34],[34,34]], K);
    // Determined flat small mouth
    putList([[26,39],[29,39],[27,40],[28,40]], SK);
    putList([[27,39],[28,39]], MD);
  }

  // =========================================================================
  // 3. HELP: Surprised expression (wide eyes + small 'o' mouth) + Arrow with '?'
  // =========================================================================
  else if (name === "Help") {
    // Keep top-left arrow (hotspot 0,0) and add crisp rounded gold+crystal '?' at (11..18, 4..15)
    const qGrid = [
      "..KKKK..",
      ".KGGGGK.",
      "KGWKKCGK",
      "KKK..KCK",
      "....KCK.",
      "...KPK..",
      "...KPK..",
      "...KKK..",
      "........",
      "...KGK..",
      "...KKK.."
    ];
    const qMap = { 'K': K, 'G': G1, 'W': W, 'C': C1, 'P': P1 };
    drawGrid(qGrid, 11, 4, qMap);

    // Surprised raised eyebrows (y=32)
    putList([[21,32],[22,32]], LB);
    putList([[33,32],[34,32]], LB);
    // Brighter wider eye sparkle
    putList([[22,35],[23,35]], W);
    putList([[32,35],[33,35]], W);
    // Cute small surprised 'o' mouth
    putList([[26,39],[29,39],[27,40],[28,40]], SK);
    putList([[27,39],[28,39]], MD);
    putList([[27,40],[28,40]], MO);
  }

  // =========================================================================
  // 4. UNAVAILABLE: Teary/pouting sad expression + Perfectly Symmetrical 15x15 Forbidden Sign (⊘)
  // =========================================================================
  else if (name === "Unavailable") {
    // Replace top-left arrow with mathematically symmetrical 15x15 pixel prohibition sign (center 8, 8)
    clearRect(0, 0, 14, 16);
    const cx = 8, cy = 8;
    function isRed(x, y) {
      const dx = x - cx, dy = y - cy;
      const d2 = dx * dx + dy * dy;
      const inRing = (d2 >= 18 && d2 <= 37);
      const inSlash = (d2 <= 37 && Math.abs(dx - dy) <= 1);
      return inRing || inSlash;
    }
    for (let y = 0; y <= 16; y++) {
      for (let x = 0; x <= 16; x++) {
        if (isRed(x, y)) {
          const dx = x - cx, dy = y - cy;
          if (dy >= 5 || (dx >= 4 && dy >= 3)) img.putPixel(x, y, R2);
          else if (dx + dy <= -6 && dx < 0 && dy < 0) img.putPixel(x, y, H2);
          else img.putPixel(x, y, R1);
        } else {
          // 4-neighbor crisp 1px black outline around ring & inner slash
          if (isRed(x - 1, y) || isRed(x + 1, y) || isRed(x, y - 1) || isRed(x, y + 1)) {
            img.putPixel(x, y, K);
          }
        }
      }
    }

    // Sad worried eyebrows (outer corners drooped)
    putList([[20,33],[21,32]], LB);
    putList([[35,33],[34,32]], LB);
    // Sparkling watery cyan tears pooling at lower eyes (keeping heterochromia clear!)
    putList([[21,37],[22,37]], TR);
    putList([[21,36]], T2);
    putList([[33,37],[34,37]], TR);
    putList([[34,36]], T2);
    // Tiny teardrop under left & right eye
    putList([[20,38],[35,38]], TR);
    // Sad inverted tiny pout mouth
    putList([[26,39],[29,39],[27,40],[28,40]], SK);
    putList([[27,39],[28,39]], MO);
    putList([[26,40],[29,40]], MD);
  }

  // =========================================================================
  // 5. PERSON: Shy blushing expression + Arrow with Cute Pixel Heart
  // =========================================================================
  else if (name === "Person") {
    // Keep top-left arrow (hotspot 0,0) and add crisp pink pixel heart at (10..18, 6..13)
    const heartGrid = [
      ".KK...KK.",
      "KHHK.KHHK",
      "KHhHKHHHK",
      "KHHHHHHHK",
      ".KHHHHHK.",
      "..KHHHK..",
      "...KHK...",
      "....K...."
    ];
    drawGrid(heartGrid, 10, 6, iconMap);

    // Extra rosy shy blush + diagonal blush marks on both cheeks
    putList([[19,38],[20,38],[21,38],[22,38],[20,39],[21,39],[22,39]], BL);
    putList([[20,38],[21,39],[22,38]], B2);
    putList([[33,38],[34,38],[35,38],[36,38],[33,39],[34,39],[35,39]], BL);
    putList([[35,38],[34,39],[33,38]], B2);

    // Tiny shy closed-mouth smile
    putList([[26,39],[29,39]], SK);
    putList([[27,39],[28,39]], MO);
    putList([[27,40],[28,40]], SK);
  }
}

buildCharacterSprite(CHAR_NAME);
