// LibreSprite v1.3 native script: build layered Gemini-chan Normal v2 (.ase)
// Fixes character design fidelity while preserving clean 1px pixel-art aesthetics.

const sprite = app.activeSprite;
const col = app.pixelColor;
const W = sprite.width;
const H = sprite.height;

// Helper: parse hex "#RRGGBB" to LibreSprite RGBA int
function hex(h, a) {
  const v = parseInt(h.slice(1), 16);
  return col.rgba((v >> 16) & 255, (v >> 8) & 255, v & 255, a === undefined ? 255 : a);
}

// Helper: create a clean transparent 48x48 layer above current active layer
// Falls back to drawing directly on active image if batch mode doesn't create a new cel.
function createEmptyLayer(name) {
  const prevCount = sprite.layerCount;
  try {
    app.command.NewLayer();
    if (!app.activeImage) {
      app.command.NewCel();
    }
  } catch (e) {}
  if (sprite.layerCount > prevCount && app.activeImage) {
    try { sprite.layer(app.activeLayerNumber).name = name; } catch (e) {}
    return app.activeImage;
  }
  return sprite.layer(0).cel(0).image;
}

function putList(img, pts, colorHex) {
  const c = hex(colorHex);
  for (let i = 0; i < pts.length; i++) {
    img.putPixel(pts[i][0], pts[i][1], c);
  }
}

try { sprite.layer(0).name = "Base_Refined"; } catch (e) {}

// Layers created from bottom to top:
//   1. Hair_Headband_Gradient
//   2. Outfit_Collar
//   3. Ears_Buns_Face
//   4. Star_Hairpin (topmost)

// ------------------------------------------------------------
// 1. Hair_Headband_Gradient: Dark headband embedded in hair, segmented highlights, pink-purple tips
// ------------------------------------------------------------
const imgHair = createEmptyLayer("Hair_Headband_Gradient");

// Dark navy headband embedded 1px below top outline (y=22, curving to y=23 at sides)
putList(imgHair, [[23, 22], [24, 22], [25, 22], [29, 22], [30, 22], [31, 22], [32, 22]], "#25264A");
putList(imgHair, [[26, 22], [28, 22], [22, 23], [33, 23]], "#383B70");
// Subtle hair-strand highlight band below headband (segmented for natural hair texture)
putList(imgHair, [[21, 25], [22, 24], [23, 24], [25, 24], [26, 24], [29, 24], [30, 24], [32, 24], [33, 24], [34, 25]], "#C8D6FF");
putList(imgHair, [[22, 25], [26, 25], [30, 25], [33, 25]], "#EBF0FF");

// Pink-purple gradient on front bang tips
putList(imgHair, [[25, 31], [26, 32], [27, 32], [28, 32], [29, 32], [30, 31]], "#D2A0FF");
putList(imgHair, [[27, 33], [28, 33], [28, 34], [29, 33]], "#B47AF0");

// Pink-purple gradient on left flowing curls (x=12..17, y=40..46)
putList(imgHair, [[13, 42], [13, 43], [13, 44], [14, 41], [14, 42], [14, 43], [15, 41]], "#D2A0FF");
putList(imgHair, [[12, 44], [12, 45], [13, 45], [14, 44], [14, 45], [15, 42], [15, 43]], "#B47AF0");
putList(imgHair, [[15, 44], [16, 42], [16, 43]], "#8C56CC");

// Pink-purple gradient on right flowing curls (x=38..44, y=40..46)
putList(imgHair, [[41, 41], [41, 42], [42, 42], [42, 43], [42, 44], [43, 43]], "#D2A0FF");
putList(imgHair, [[40, 41], [40, 42], [41, 43], [41, 44], [42, 45], [43, 44], [43, 45], [44, 45]], "#B47AF0");
putList(imgHair, [[39, 42], [39, 43], [40, 43], [40, 44]], "#8C56CC");

// ------------------------------------------------------------
// 2. Outfit_Collar: Dark navy gold-trimmed high collar + white chest + blue-purple star (clean black bottom edge)
// ------------------------------------------------------------
const imgOutfit = createEmptyLayer("Outfit_Collar");
// High collar (y=43)
putList(imgOutfit, [[22, 43], [23, 43], [24, 43], [25, 43], [26, 43], [29, 43], [30, 43], [31, 43], [32, 43], [33, 43]], "#232346");
putList(imgOutfit, [[24, 43], [31, 43]], "#343663");
// Collar center gold micro-star
putList(imgOutfit, [[27, 43], [28, 43]], "#F8D866");

// White chest & gold trim (y=44..45), keeping y=46 black outline intact
putList(imgOutfit, [[22, 44], [23, 44], [32, 44], [33, 44], [22, 45], [23, 45], [32, 45], [33, 45]], "#232346");
putList(imgOutfit, [[24, 44], [31, 44]], "#DDA838");
putList(imgOutfit, [[24, 45], [31, 45]], "#D4DCF0");
putList(imgOutfit, [[25, 44], [26, 44], [29, 44], [30, 44], [25, 45], [26, 45], [29, 45], [30, 45]], "#F4F6FF");
// Chest mini Gemini star (blue-purple glowing crystal)
putList(imgOutfit, [[27, 44]], "#76BCFF");
putList(imgOutfit, [[28, 44]], "#D48CFF");
putList(imgOutfit, [[27, 45]], "#9E84FF");
putList(imgOutfit, [[28, 45]], "#A8C8FF");
// Clean 1px black bottom outline at y=46
putList(imgOutfit, [[21, 46], [22, 46], [23, 46], [24, 46], [25, 46], [26, 46], [27, 46], [28, 46], [29, 46], [30, 46], [31, 46], [32, 46], [33, 46], [34, 46]], "#000000");

// ------------------------------------------------------------
// 3. Ears_Buns_Face: Ear inner fluff order, bun roundness, softer smile
// ------------------------------------------------------------
const imgEars = createEmptyLayer("Ears_Buns_Face");
// Left cat ear (outer pink rim, inner lower fluffy white)
putList(imgEars, [[15, 21]], "#E58EA6");
putList(imgEars, [[15, 22], [15, 23], [15, 24], [15, 25], [16, 21]], "#F7B4C6");
putList(imgEars, [[16, 22], [17, 23]], "#FCE4EC");
putList(imgEars, [[16, 23], [16, 24], [16, 25], [17, 24], [17, 25], [18, 24]], "#FFFFFF");

// Right cat ear (mirror: outer right pink rim, inner lower fluffy white)
putList(imgEars, [[42, 21]], "#E58EA6");
putList(imgEars, [[42, 22], [42, 23], [42, 24], [42, 25], [41, 21]], "#F7B4C6");
putList(imgEars, [[41, 22], [40, 23]], "#FCE4EC");
putList(imgEars, [[41, 23], [41, 24], [41, 25], [40, 24], [40, 25], [39, 24]], "#FFFFFF");

// Side hair buns: add subtle top highlight & bottom shade for roundness
putList(imgEars, [[12, 28], [13, 28], [43, 28], [44, 28]], "#C8D6FF");
putList(imgEars, [[12, 31], [13, 31], [14, 31], [43, 31], [44, 31]], "#6268B8");

// Refine mouth into a gentler, cuter chibi smile
putList(imgEars, [[25, 39], [30, 39]], "#FDE4D4");
putList(imgEars, [[26, 39], [29, 39]], "#F4B8BE");
putList(imgEars, [[27, 40], [28, 40]], "#EA96A4");

// ------------------------------------------------------------
// 4. Star_Hairpin: Blue-purple glowing Gemini crystal core + gold rim + mini star
// ------------------------------------------------------------
const imgStar = createEmptyLayer("Star_Hairpin");
// White glowing core
putList(imgStar, [[39, 29]], "#FFFFFF");
// Crystal facets (cyan-blue on left/top, pink-purple on right/bottom)
putList(imgStar, [[38, 29]], "#76BCFF");
putList(imgStar, [[39, 28]], "#A8C8FF");
putList(imgStar, [[40, 29]], "#D48CFF");
putList(imgStar, [[39, 30]], "#9E84FF");
// Gold 4-point tips
putList(imgStar, [[39, 27], [37, 29]], "#F8D866");
putList(imgStar, [[41, 29], [39, 31]], "#DDA838");
// Inner gold rim diagonals
putList(imgStar, [[38, 28]], "#F8D866");
putList(imgStar, [[40, 28], [38, 30]], "#DDA838");
putList(imgStar, [[40, 30]], "#B57C24");
// Clean crisp star hairpin without stray lower-left smudge
putList(imgStar, [[36, 31]], "#C8D6FF");
