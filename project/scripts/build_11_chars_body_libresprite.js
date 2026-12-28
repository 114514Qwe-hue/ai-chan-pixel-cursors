// LibreSprite v1.3 native script: build the 11 new Gemini-chan Q-chibi character bodies (48x48)
// Top-left icon area (0..16, 0..16) is cleared cleanly so the crisp native-grid redesigned symbols
// composite cleanly onto the 96x96 canvas with zero overlap!
// Global injected: CHAR_NAME in:
//   ["Busy", "Precision", "Text", "Handwriting", "Alternate", "Pin",
//    "Move", "Horizontal", "Vertical", "Diagonal1", "Diagonal2"]

function buildCharBody(name) {
  const sprite = app.activeSprite;
  const col = app.pixelColor;
  const img = sprite.layer(0).cel(0).image;

  function hex(h, a) {
    const v = parseInt(h.slice(1), 16);
    return col.rgba((v >> 16) & 255, (v >> 8) & 255, v & 255, a === undefined ? 255 : a);
  }
  const T = col.rgba(0, 0, 0, 0);

  function put(x, y, c) {
    if (x >= 0 && x < img.width && y >= 0 && y < img.height) img.putPixel(x, y, c);
  }
  function putList(pts, c) {
    for (let i = 0; i < pts.length; i++) put(pts[i][0], pts[i][1], c);
  }
  function clearRect(x0, y0, x1, y1) {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        put(x, y, T);
  }
  function resetMouthArea() {
    for (let y = 38; y <= 41; y++)
      for (let x = 25; x <= 30; x++)
        put(x, y, SK);
  }

  // Always clear top-left default arrow cleanly (0..16, 0..16)
  clearRect(0, 0, 16, 16);

  const K  = hex("#120f1a");
  const W  = hex("#ffffff");
  const SK = hex("#ffeadc");
  const SS = hex("#f4ccba");
  const BL = hex("#ee92ae");
  const B2 = hex("#f66a98");
  const B3 = hex("#ffadc9");
  const MO = hex("#ea96a4");
  const MD = hex("#c85878");
  const LB = hex("#602e34");
  const M1 = hex("#f6529e");
  const M2 = hex("#b02466");
  const Y1 = hex("#ffd048");
  const Y2 = hex("#ce7e22");
  const TR = hex("#76d4ff");
  const T2 = hex("#d8f4ff");

  if (name === "Busy") {
    // Dizzy sparkling star-pupils + wavy '~' mouth + clean sweat drop beside left ear
    putList([[21,35],[23,35],[22,34],[22,36]], M1);
    putList([[22,35]], W);
    putList([[21,36],[23,36]], M2);
    putList([[23,34]], T2);

    putList([[31,35],[33,35],[32,34],[32,36]], Y1);
    putList([[32,35]], W);
    putList([[31,36],[33,36]], Y2);
    putList([[33,34]], T2);

    putList([[20,32],[21,32],[22,31]], LB);
    putList([[35,32],[34,32],[33,31]], LB);

    resetMouthArea();
    putList([[25,39],[26,40],[27,39],[28,40],[29,39],[30,40]], MD);

    // Clean sweat drop floating beside left ear (x=8..10, y=21..25)
    putList([[9,21],[8,22],[10,22],[8,23],[10,23],[8,24],[10,24],[9,25]], K);
    putList([[9,22]], W);
    putList([[9,23]], T2);
    putList([[9,24]], TR);
  }
  else if (name === "Precision") {
    // Focused half-lidded sharp aim eyes + confident smirk
    putList([[20,33],[21,33],[22,33],[23,33],[24,33]], SK);
    putList([[20,34],[21,34],[22,34],[23,34],[24,34]], K);
    putList([[31,33],[32,33],[33,33],[34,33],[35,33]], SK);
    putList([[31,34],[32,34],[33,34],[34,34],[35,34]], K);
    putList([[22,35]], W);
    putList([[21,35],[23,35],[22,36]], M1);
    putList([[33,35]], W);
    putList([[32,35],[34,35],[33,36]], Y1);
    putList([[21,32],[22,32],[23,32]], LB);
    putList([[32,32],[33,32],[34,32]], LB);
    resetMouthArea();
    putList([[26,40],[27,40],[28,40]], MD);
    putList([[29,39]], MO);
  }
  else if (name === "Text") {
    // Cute attentive gaze up-left at cursor + neat small round dot-smile
    putList([[21,35]], W);
    putList([[22,35],[21,36],[22,36],[23,36]], M1);
    putList([[24,36],[24,37]], W);
    putList([[31,35]], W);
    putList([[32,35],[31,36],[32,36],[33,36]], Y1);
    putList([[35,36],[35,37]], W);
    resetMouthArea();
    putList([[27,39],[28,39]], MO);
    putList([[27,40],[28,40]], MD);
  }
  else if (name === "Handwriting") {
    // Playful cute rounded pink tongue-out doodle face + sparkling eyes
    putList([[22,35],[23,36]], W);
    putList([[32,35],[33,36]], W);
    putList([[21,32],[22,32]], LB);
    putList([[33,32],[34,32]], LB);
    resetMouthArea();
    putList([[25,39],[30,39]], MO);
    putList([[26,39],[27,39],[28,39],[29,39]], MD);
    putList([[28,40]], B3);
    putList([[29,40]], B2);
    putList([[28,41]], MO);
    putList([[29,41]], MD);
  }
  else if (name === "Alternate") {
    // Cheerful starry-eyed upward look + happy open 'D' smile
    putList([[22,34]], W);
    putList([[21,35],[22,35],[23,35]], M1);
    putList([[23,36]], T2);
    putList([[32,34]], W);
    putList([[31,35],[32,35],[33,35]], Y1);
    putList([[33,36]], T2);
    putList([[21,31],[22,31]], LB);
    putList([[33,31],[34,31]], LB);
    resetMouthArea();
    putList([[26,39],[27,39],[28,39],[29,39]], MD);
    putList([[26,40],[29,40]], MD);
    putList([[27,40],[28,40]], B2);
    putList([[27,41],[28,41]], MO);
  }
  else if (name === "Pin") {
    // "Found it!" happy crescent smile eyes + proud cat ':3' mouth + rosy blush
    putList([[21,37],[22,37],[23,37]], BL);
    putList([[20,37],[24,37]], SK);
    putList([[32,37],[33,37],[34,37]], BL);
    putList([[31,37],[35,37]], SK);
    putList([[22,35]], W);
    putList([[32,35]], W);
    putList([[20,38],[21,38],[34,38],[35,38]], B2);
    resetMouthArea();
    putList([[25,39],[27,39],[28,39],[30,39]], MO);
    putList([[26,40],[29,40]], MD);
  }
  else if (name === "Move") {
    // Puffed rosy cheeks pushing hard + determined pinched mouth
    putList([[22,32],[23,33]], K);
    putList([[33,32],[32,33]], K);
    putList([[19,38],[20,38],[21,38],[22,38],[19,39],[20,39],[21,39],[22,39]], BL);
    putList([[20,38],[21,38],[20,39],[21,39]], B2);
    putList([[33,38],[34,38],[35,38],[36,38],[33,39],[34,39],[35,39],[36,39]], BL);
    putList([[34,38],[35,38],[34,39],[35,39]], B2);
    resetMouthArea();
    putList([[26,39],[27,39],[28,39],[29,39]], MD);
    putList([[26,40],[29,40]], SS);
  }
  else if (name === "Horizontal") {
    // Curious side-glancing eyes + cute wide smile
    putList([[20,35],[21,35]], M1);
    putList([[21,35]], W);
    putList([[20,36],[21,36],[22,36]], M1);
    putList([[23,36],[24,36],[24,37]], W);
    putList([[31,35],[32,35]], Y1);
    putList([[32,35]], W);
    putList([[31,36],[32,36],[33,36]], Y1);
    putList([[34,36],[35,36],[35,37]], W);
    resetMouthArea();
    putList([[25,39],[30,39]], MO);
    putList([[26,40],[27,40],[28,40],[29,40]], MD);
  }
  else if (name === "Vertical") {
    // Wide round surprised upward eyes + tall 'o' mouth
    putList([[21,31],[22,31],[23,31]], LB);
    putList([[32,31],[33,31],[34,31]], LB);
    putList([[22,34],[22,35]], W);
    putList([[32,34],[32,35]], W);
    resetMouthArea();
    putList([[27,38],[28,38]], MO);
    putList([[26,39],[29,39],[26,40],[29,40]], MD);
    putList([[27,39],[28,39],[27,40],[28,40]], B2);
    putList([[27,41],[28,41]], MD);
  }
  else if (name === "Diagonal1") {
    // Cheeky raised-brow smirk + tiny white cat fang!
    putList([[21,31],[22,31],[23,32]], K);
    putList([[32,32],[33,32],[34,32]], LB);
    putList([[31,37],[32,37],[33,37],[34,37]], BL);
    putList([[22,35]], W);
    putList([[32,35]], W);
    resetMouthArea();
    putList([[26,39],[27,39],[28,39],[29,39]], MD);
    putList([[27,40],[28,40]], B2);
    putList([[29,40]], W);
  }
  else if (name === "Diagonal2") {
    // Sweet tilted shy-dazed smile (mirrored counterpart!)
    putList([[21,32],[22,32],[23,32]], LB);
    putList([[32,32],[33,31],[34,31]], K);
    putList([[21,37],[22,37],[23,37],[24,37]], BL);
    putList([[22,35]], W);
    putList([[33,35]], W);
    putList([[20,38],[21,38],[34,38],[35,38]], B2);
    resetMouthArea();
    putList([[26,40],[27,40],[28,39],[29,39]], MD);
    putList([[27,39]], MO);
  }
}

buildCharBody(CHAR_NAME);
