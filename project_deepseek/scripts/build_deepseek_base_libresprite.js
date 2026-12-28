// LibreSprite v1.3 script: Build 48x48 crisp pixel-art base bust of DeepSeek-chan (03 Whale Maid) v2
// Strictly aligned to Gemini-chan's adorable wide chibi face, big 4x4 sparkling eyes, fluffy wave curls & peeking hands!

(function() {
  const W = 48, H = 48;
  const sprite = app.activeSprite;
  const img = sprite.layer(0).cel(0).image;
  const buf = new Uint8Array(W * H * 4);

  const PAL = {
    '.': [0, 0, 0, 0],
    'K': [18, 20, 36, 255],     // Crisp 1px deep navy-black outline
    'W': [255, 255, 255, 255],  // Pure white (lace / sclera / eye specular / fin belly)
    'w': [214, 226, 246, 255],  // Cool white shadow (lace folds / fin feather shadow)
    'u': [172, 192, 228, 255],  // Lace crease accent

    // Hair: rich cobalt royal blue -> bright sky-blue highlight -> icy cyan inner locks & tips
    'H': [108, 166, 246, 255],  // Hair bright angel-ring highlight
    'h': [64, 112, 198, 255],   // Hair rich cobalt mid
    'd': [38, 66, 134, 255],    // Hair deep ocean shadow
    'C': [178, 242, 255, 255],  // Hair icy cyan bright highlight
    'c': [108, 206, 248, 255],  // Hair icy cyan mid

    // Whale fin ears & sky-blue bows
    'F': [40, 58, 114, 255],    // Fin upper deep navy
    'f': [80, 114, 180, 255],   // Fin upper sheen
    'Q': [106, 212, 248, 255],  // Ear bow bright sky-blue
    'q': [48, 132, 198, 255],   // Ear bow shadow blue

    // Face & skin (warm cute anime tone matching Gemini-chan)
    'S': [255, 236, 224, 255],  // Skin base
    's': [242, 206, 192, 255],  // Skin shadow / eyelid blush
    'B': [255, 178, 194, 255],  // Cheek rosy blush
    'b': [255, 152, 176, 255],  // Deeper blush accent
    'r': [216, 126, 138, 255],  // Gentle soft smile

    // Big sparkling ocean-sapphire eyes (both eyes blue, deep top -> sapphire mid -> glowing ice bottom)
    'E': [22, 46, 116, 255],    // Deep indigo upper iris / pupil
    'e': [50, 122, 232, 255],   // Vibrant sapphire mid iris
    'I': [132, 232, 255, 255],  // Luminous icy-cyan lower iris glow
    'L': [46, 40, 74, 255],     // Soft lash corner accent

    // Maid outfit: white ruffled blouse + deep navy bow + gold sapphire gem
    'N': [30, 38, 76, 255],     // Deep navy ribbon dark
    'n': [58, 76, 136, 255],    // Deep navy ribbon highlight
    'G': [248, 214, 118, 255],  // Gold trim bright
    'g': [198, 146, 58, 255],   // Gold trim shadow
  };

  function setP(x, y, ch) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const c = PAL[ch];
    if (!c) return;
    const i = (y * W + x) * 4;
    buf[i] = c[0]; buf[i+1] = c[1]; buf[i+2] = c[2]; buf[i+3] = c[3];
  }

  // 40x36 grid placed at x0=8, y0=12 -> occupies x=8..47, y=12..47 (center axis x=27.5)
  // Carefully mirrored around idx 19|20 (x=27|28) except asymmetrical ahoge!
  const GRID = [
    //0123456789012345678901234567890123456789  (x = idx + 8)
    "................KKKK....................", // y=12  Graceful curving single ahoge
    "...............KhHHhK...................", // y=13
    "..............KhK..KhK..................", // y=14
    "..............KhK...K...................", // y=15
    "...............KhK.KK.KKK...............", // y=16  Ruffled maid lace crown (scalloped wave!)
    "............KKKhhKKWWKWWWKK.............", // y=17
    "..........KKWWwWKhKWwWWwWWwKK...........", // y=18
    ".........KWwwWWwWKhKWWwWWwWwWK..........", // y=19
    "........KWWuKKKKKhhKKKKKKKuWWWK.........", // y=20  Hair crown beneath white lace headband
    ".......KWWKKddhhhhhhhhhhddKKWWK.........", // y=21
    "......KWWKdhhhhHHHHHHHHhhhhdKWWK........", // y=22  Bright blue angel-ring sheen
    "......KWwKdhhHHhhHHhhHHhhHHhdKwWK.......", // y=23
    ".....KWWwKdhhHhhhHHhhHHhhhHhdKwWWK......", // y=24
    "....KQKKuKdhhhhhHhhhhhhHhhhhdKuKKQK.....", // y=25  Twin sky-blue bows at fin-ear roots
    "...KQqqQKKddhhhhdhhhhhhdhhhhddKKQqqQK...", // y=26
    ".KKFFffFqKdhhhhhdhhddhhdhhhhhdKqFffFFKK.", // y=27  Whale fin ears sweeping outward & down
    "KFFffFFfKKddhhhhddhddhddhhhhddKKfFFffFFK", // y=28
    "KFFfFFwwKKdhhdhhddhddhddhhdhhdKKwwFFfFFK", // y=29  White feathered whale-fin lower edge
    "KWWwwWWKKKdhddhhdShhdhhSdhddhdKKKWWwwWWK", // y=30
    ".KKKKKKdhdhdddhhdShhdhhSdhddhdhdhKKKKKK.", // y=31  Hair flows outward beneath fin ears
    "....KKddhhddhhdShhShhShhSdhddhhddKK.....", // y=32  Soft bangs parting over forehead
    "...KddhhhchdKKKSSShhhSSSKKKdhchhhddK....", // y=33  Top curved lash arches (wide chibi eyes!)
    "..KddhhcCchKLLKKKSShSSKKKLLKhcCchhddK...", // y=34  Eyes row 1: lash + upper iris
    "..KdhhcCchdKWEEWKSShSSKWEEWKdhcCchhdK...", // y=35  Eyes row 2: bright specular W + deep sapphire E
    ".KddhhcCchdKWeEeKSSSSSKeEeWKdhcCchhddK..", // y=36  Eyes row 3: vibrant sapphire e + pupil E
    ".KdhhhccchdKWIIeKSSSSSKeIIWKdhccchhhdK..", // y=37  Eyes row 4: glowing ice-cyan bottom I!
    "..KddhhcchdKBBBsSSSSSSSSsBBBKdhcchhddK..", // y=38  Rosy cheeks + wide cute face
    "...KdhccchdKSSbSSSsrrsSSSbSSKdhccchdK...", // y=39  Soft gentle smile (clean 2px curve!)
    "..KdhcCchhddKSSSSSSSSSSSSSSKddhhcCchdK..", // y=40  Fluffy lower curls curving outward
    ".KddhcCchhhddKKSSSSSSSSSSKKddhhhcCchddK.", // y=41  Chin curve
    ".KdhhcCchhhdddKKKKKKKKKKKKdddhhhcCchhdK.", // y=42  White collar + navy ribbon bow
    ".KdhhcCchhhdKWWKnnNGGNnnKWWKdhhhcCchhdK.", // y=43  Gold-rimmed sapphire gem in ribbon center!
    ".KdhcCchKKKWWwWKNGCIICGNKWwWWKKKhcCchdK.", // y=44  Peeking chibi hands (x=15..19, 35..39)
    ".KdhcCchKSSSSKKnnnGGGGnnnKKSSSSKhcCchdK.", // y=45
    "..KdhcchKSssSKwKNnKWWKnNKwKSssSKhcchdK..", // y=46  White apron front + bow tails
    "...KKKKKKKKKKK..KKKKKKKK..KKKKKKKKKKK...", // y=47  Bottom edge aligned to y=47!
  ];

  const x0 = 8, y0 = 12;
  for (let ry = 0; ry < GRID.length; ry++) {
    const row = GRID[ry];
    for (let rx = 0; rx < row.length; rx++) {
      setP(x0 + rx, y0 + ry, row[rx]);
    }
  }

  img.putImageData(buf);
})();
