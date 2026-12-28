// LibreSprite v1.3 script: Surgically refine B-version 48x48 DeepSeek-chan to 100% match official 03 Whale Maid!
// Preserves the ultra-moe wide mochi face, giant 5x4 sapphire-ice eyes, rosy cheeks, sweet smile & peeking hands.
// Fixes all 6 model-sheet accuracy gaps:
//   1. Scalloped ruffled white Victorian maid lace headband + twin hanging white ribbons under whale fin ears
//   2. Airy, graceful, open-curve signature ahoge (replacing closed teapot-handle loop)
//   3. Higher, sleeker sweeping whale fin ears (y=29..35) + crisp distinct sky-blue twin-wing bows at ear roots
//   4. Deep navy maid bow tie + sapphire-dominant oval gem with delicate gold accents + crisp white maid blouse/frills
//   5. Signature icy-cyan gradient inner side locks framing both cheeks
//   6. Clean cool deep-navy outer eyelash corners (removing warm reddish-brown residue)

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
  function setPx(x, y, c) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const i = (y * W + x) * 4;
    data[i] = c[0]; data[i+1] = c[1]; data[i+2] = c[2]; data[i+3] = c[3];
  }
  function clr(x, y) { setPx(x, y, [0, 0, 0, 0]); }
  function hex(h) {
    const v = parseInt(h.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255, 255];
  }

  const K      = hex('#121424'); // Crisp 1px deep navy outline
  const LASH_C = hex('#1d274c'); // Cool deep ocean lash corner
  const WHT    = hex('#ffffff'); // Pure white lace / ribbon / fin feather
  const LACE_S = hex('#d2dff2'); // Soft cool lace shadow
  const LACE_D = hex('#a6bce0'); // Lace pleat crease
  const HAIR_H = hex('#68aef5'); // Bright cobalt highlight
  const HAIR_M = hex('#3f70cc'); // Rich cobalt mid
  const HAIR_D = hex('#274890'); // Deep ocean hair shadow
  const CYAN_L = hex('#b6f4ff'); // Signature icy-cyan inner lock highlight
  const CYAN_M = hex('#64d4ff'); // Signature icy-cyan inner lock mid
  const CYAN_D = hex('#3a9ce4'); // Cyan-to-cobalt transition
  const BOW_H  = hex('#7ce0ff'); // Ear bow bright sky-blue
  const BOW_M  = hex('#42aee8'); // Ear bow mid sky-blue
  const BOW_D  = hex('#236cb2'); // Ear bow knot dark
  const FIN_H  = hex('#4e6cb0'); // Whale fin upper glossy sheen
  const FIN_M  = hex('#2c3e76'); // Whale fin upper deep navy
  const FIN_D  = hex('#1e2a54'); // Whale fin shadow
  const NAVY_D = hex('#1e264d'); // Collar bow dark navy
  const NAVY_M = hex('#3c4f8c'); // Collar bow satin highlight
  const GEM_H  = hex('#9ceeff'); // Sapphire gem specular
  const GEM_M  = hex('#3a8cf2'); // Sapphire gem rich blue
  const GEM_D  = hex('#1c4db8'); // Sapphire gem deep core
  const GOLD   = hex('#f6d272'); // Delicate gold trim accent
  const GOLD_D = hex('#c49038');

  // ------------------------------------------------------------------
  // 1. Fix #6: Clean cool deep-navy outer eye corners (remove reddish-brown!)
  // ------------------------------------------------------------------
  setPx(18, 35, LASH_C); setPx(19, 35, K);
  setPx(36, 35, K);      setPx(37, 35, LASH_C);

  // ------------------------------------------------------------------
  // 2. Fix #1 & #2: Scalloped white Victorian maid lace headband + airy graceful open ahoge
  // ------------------------------------------------------------------
  // Clear old ahoge & top lace outer ring (y=10..27 above hair crown)
  for (let y = 10; y <= 17; y++) {
    for (let x = 14; x <= 41; x++) clr(x, y);
  }
  // Clear outer edge of old smooth headband at y=18..27 so we can sculpt fluffy scalloped frills!
  for (let y = 18; y <= 27; y++) {
    for (let x = 11; x <= 44; x++) {
      const p = getPx(x, y);
      // Remove white/pale-gray/outline pixels of old headband outside inner hair
      const isWhiteish = (p[0] > 175 && p[1] > 180 && p[2] > 195);
      const isDark = (p[0] < 40 && p[1] < 42 && p[2] < 58);
      if (isWhiteish || (isDark && (y <= 21 || x <= 17 || x >= 38))) {
        clr(x, y);
      }
    }
  }

  // Sculpt symmetric fluffy scalloped lace headband (7 ruffled puffs hugging head crown!)
  // Mirror helper around x=27.5 (mx = 55 - x)
  function putSym(x, y, c) {
    setPx(x, y, c);
    setPx(55 - x, y, c);
  }

  // Lace puff fill (left half x=14..27 mirrored to right half x=28..41)
  const laceFill = [
    // Center crown puff (x=25..30, y=16..19)
    [27,16,WHT], [26,16,WHT], [25,17,WHT], [26,17,WHT], [27,17,LACE_S],
    [25,18,LACE_S], [26,18,WHT], [27,18,WHT],
    // Upper-mid puff (x=21..24, y=17..20)
    [23,17,WHT], [22,17,WHT], [24,18,LACE_D], [23,18,WHT], [22,18,WHT], [21,18,WHT],
    [24,19,LACE_S], [23,19,WHT], [22,19,LACE_S], [21,19,WHT],
    // Side-upper puff (x=18..20, y=19..22)
    [19,19,WHT], [20,19,LACE_D], [18,20,WHT], [19,20,WHT], [20,20,LACE_S],
    [18,21,WHT], [19,21,LACE_S], [20,21,LACE_D],
    // Temple puff (x=16..18, y=22..25)
    [16,22,WHT], [17,22,WHT], [18,22,LACE_S],
    [16,23,WHT], [17,23,LACE_S], [18,23,LACE_D],
    [15,24,WHT], [16,24,WHT], [17,24,LACE_S],
    [15,25,WHT], [16,25,LACE_S], [17,25,LACE_D],
    // Lower ear-root puff tucked right into the sky-blue bow (x=15..16, y=26..27)
    [15,26,WHT], [16,26,LACE_S],
    [15,27,LACE_S],
  ];
  // Fill subtle blue hair crown continuity beneath lace so zero gaps exist!
  for (let x = 21; x <= 27; x++) putSym(x, 19, HAIR_D);
  for (let x = 19; x <= 27; x++) putSym(x, 20, HAIR_M);
  for (let x = 18; x <= 20; x++) putSym(x, 21, HAIR_M);
  putSym(18, 22, HAIR_D); putSym(17, 23, HAIR_D); putSym(17, 24, HAIR_M); putSym(16, 25, HAIR_D);

  // Place scalloped lace puffs
  for (const [x, y, c] of laceFill) putSym(x, y, c);

  // Crisp scalloped outer dark outline around the lace puffs (gives unmistakable ruffled frill silhouette!)
  const laceOutline = [
    [27,15],[26,15],[25,16],[24,17],[23,16],[22,16],[21,17],[20,18],
    [19,18],[18,19],[17,20],[17,21],[16,21],[15,22],[15,23],[14,24],
    [14,25],[14,26],
  ];
  for (const [x, y] of laceOutline) putSym(x, y, K);
  // Subtle lace inner crease dots along the hair boundary
  putSym(24, 18, LACE_D); putSym(20, 20, LACE_D); putSym(17, 23, LACE_D);

  // Draw AIRY, GRACEFUL, OPEN-CURVE signature ahoge sprouting cleanly from crown center (x=27, y=15)
  // Curves up and gracefully sweeps left with open tapered tip (like official 02_expressions.jpg!)
  const ahogeCore = [
    [27, 15, HAIR_D],
    [27, 14, HAIR_M],
    [26, 13, HAIR_M],
    [25, 12, HAIR_H],
    [24, 12, HAIR_H],
    [23, 12, HAIR_H],
    [22, 12, HAIR_M],
    [21, 12, HAIR_M],
    [20, 13, HAIR_M],
    [19, 14, HAIR_D],
    [18, 15, HAIR_D], // Airy open sweeping tip (no teapot handle closed loop!)
  ];
  const ahogeSet = new Set(ahogeCore.map(p => p[0] + ',' + p[1]));
  for (const [ax, ay] of ahogeCore) {
    for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      const nx = ax + dx, ny = ay + dy;
      if (ahogeSet.has(nx + ',' + ny)) continue;
      if (ny <= 15 && getPx(nx, ny)[3] === 0) setPx(nx, ny, K);
    }
  }
  for (const [ax, ay, c] of ahogeCore) setPx(ax, ay, c);

  // ------------------------------------------------------------------
  // 3. Fix #3: Raise & sculpt sleek sweeping Whale Fin Ears (y=29..35) + CRISP Sky-Blue Ear Bows (y=26..29)!
  // ------------------------------------------------------------------
  // First clear old low-drooping whale fin ears & fuzzy bows on both sides
  // Left old fin/bow zone: x=7..14, y=26..37; Right mirror: x=41..48, y=26..37
  for (let y = 26; y <= 37; y++) {
    for (let x = 7; x <= 14; x++) {
      // Preserve inner blue hair column at x=13..14 for y>=33
      if (x >= 13 && y >= 33) continue;
      clr(x, y);
      clr(55 - x, y);
    }
  }
  // Smooth outer hair edge beneath raised fin (x=13..14, y=35..38)
  putSym(14, 34, HAIR_D); putSym(14, 35, HAIR_M); putSym(14, 36, HAIR_M);
  putSym(13, 35, K);      putSym(13, 36, HAIR_D); putSym(12, 36, K);
  putSym(13, 37, HAIR_M); putSym(12, 37, K);

  // Sculpt graceful raised whale fin ears (sweeping outward & down from root x=14,y=29 to tip x=9,y=34; outline x=8/47 stays 100% inside 48x48!)
  const finPixels = [
    // Upper glossy navy whale-fin blade
    [14, 29, FIN_H], [13, 29, FIN_H], [12, 30, FIN_H], [11, 30, FIN_M],
    [14, 30, FIN_M], [13, 30, FIN_M], [12, 31, FIN_M], [11, 31, FIN_M], [10, 31, FIN_H],
    [13, 31, FIN_D], [10, 32, FIN_M], [9,  32, FIN_M], [11, 32, FIN_D], [12, 32, FIN_D],
    [9,  33, FIN_D],
    // Crisp white feathered whale-fin lower belly edge
    [13, 32, LACE_S],[14, 32, WHT],
    [13, 33, WHT],   [12, 33, WHT],   [11, 33, LACE_S], [10, 33, WHT],
    [12, 34, LACE_S],[11, 34, WHT],   [10, 34, WHT],    [9,  34, LACE_S],
  ];
  const finSet = new Set(finPixels.map(p => p[0] + ',' + p[1]));
  for (const [fx, fy, c] of finPixels) putSym(fx, fy, c);
  // Crisp 1px dark outline around whale fin ears
  for (const [fx, fy] of finPixels) {
    for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      const nx = fx + dx, ny = fy + dy;
      if (finSet.has(nx + ',' + ny)) continue;
      if (nx <= 14 && getPx(nx, ny)[3] === 0) putSym(nx, ny, K);
    }
  }
  // Ensure clean symmetric closed tip outline at x=8 (mirror x=47!)
  putSym(8, 32, K); putSym(8, 33, K); putSym(8, 34, K);
  putSym(9, 35, K); putSym(10, 35, K); putSym(11, 35, K); putSym(12, 35, K); putSym(13, 35, K);

  // Sculpt CRISP, unmistakable sky-blue twin-wing ear bows pinned right at the lace-to-fin junction (x=12..16, y=26..29)!
  const earBow = [
    [12, 27, BOW_H], [13, 27, BOW_M], [14, 28, BOW_D], [15, 27, BOW_H], [16, 27, BOW_M],
    [12, 28, BOW_M], [13, 28, BOW_H],                  [15, 28, BOW_M], [16, 28, BOW_H],
  ];
  const bowSet = new Set(earBow.map(p => p[0] + ',' + p[1]));
  for (const [bx, by] of earBow) {
    for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      const nx = bx + dx, ny = by + dy;
      if (bowSet.has(nx + ',' + ny)) continue;
      if (nx <= 16 && by <= 28 && (getPx(nx, ny)[3] === 0 || ny === 26)) putSym(nx, ny, K);
    }
  }
  for (const [bx, by, c] of earBow) putSym(bx, by, c);
  putSym(13, 29, K); putSym(14, 29, K);

  // Delicate 1px white maid headband ribbon tail dangling gracefully beneath fin ear (clean 1px dark separation at y=35!)
  putSym(14, 35, K);
  putSym(15, 35, LACE_S);
  putSym(15, 36, WHT);    putSym(14, 36, K);
  putSym(15, 37, WHT);    putSym(14, 37, K);
  putSym(15, 38, LACE_S); putSym(14, 38, K);
  putSym(15, 39, WHT);    putSym(14, 39, K);

  // ------------------------------------------------------------------
  // 4. Fix #5: Signature icy-cyan gradient inner side locks framing BOTH cheeks (x=16..18, y=35..43)!
  // ------------------------------------------------------------------
  const sideLock = [
    [17, 34, CYAN_D],
    [17, 35, CYAN_D], [18, 35, CYAN_D],
    [17, 36, CYAN_M], [18, 36, CYAN_M],
    [17, 37, CYAN_M], [18, 37, CYAN_L],
    [17, 38, CYAN_L], [18, 38, CYAN_M],
    [17, 39, CYAN_L], [18, 39, CYAN_L],
    [18, 40, CYAN_L], [19, 40, CYAN_M],
    [18, 41, CYAN_M], [19, 41, CYAN_L],
    [19, 42, CYAN_L],
  ];
  for (const [lx, ly, c] of sideLock) {
    // Only paint over hair/outline pixels, never overwrite face skin/blush/eyes!
    const p = getPx(lx, ly);
    const isSkinOrBlush = (p[0] > 220 && p[1] > 140 && p[0] > p[2]);
    if (!isSkinOrBlush) putSym(lx, ly, c);
  }

  // ------------------------------------------------------------------
  // 5. Shift entire head/hair/ears/ahoge down +1px so chest between chin & desk is 1px more compact (3 rows: y=44..46)!
  //    Peeking hands stay anchored cleanly on bottom desk edge (y=44..47).
  // ------------------------------------------------------------------
  const snap = new Uint8Array(data);
  // Clear rows 0..46 (preserve y=47 desk/hand bottom) and shift head/hair (y=0..42) down +1px to y=1..43!
  // Also preserve peeking hands (x=15..20 and x=35..40 on y=44..47) and lower side hair cleanly.
  const shifted = new Uint8Array(data.length);
  function getS(buf, x, y) {
    if (x < 0 || x >= W || y < 0 || y >= H) return [0, 0, 0, 0];
    const i = (y * W + x) * 4;
    return [buf[i], buf[i+1], buf[i+2], buf[i+3]];
  }
  function setS(buf, x, y, c) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const i = (y * W + x) * 4;
    buf[i] = c[0]; buf[i+1] = c[1]; buf[i+2] = c[2]; buf[i+3] = c[3];
  }
  // Shift everything y=0..46 down by +1px into y=1..47 (so head, eyes, cheeks, chin y=42->43, outer curls sit 1px lower!)
  for (let y = 0; y <= 46; y++) {
    for (let x = 0; x < W; x++) {
      const p = getS(snap, x, y);
      if (p[3] > 0) setS(shifted, x, y + 1, p);
    }
  }
  // Restore anchored peeking hands (x=15..20 and x=35..40, y=44..47) cleanly on top
  for (let y = 44; y <= 47; y++) {
    for (let x = 15; x <= 20; x++) {
      const p = getS(snap, x, y);
      setS(shifted, x, y, p);
    }
    for (let x = 35; x <= 40; x++) {
      const p = getS(snap, x, y);
      setS(shifted, x, y, p);
    }
  }
  // Copy shifted back to data
  for (let i = 0; i < data.length; i++) data[i] = shifted[i];

  // Now sculpt the compact 3-row Authentic DeepSeek-chan White Maid Chest (y=44..46, chin at y=43, desk edge at y=47)!
  const NAVY_L = hex('#4a62a8');
  const SHIRT_S= hex('#dce6f6');

  // Clean unbroken dark chin outline at y=43
  for (let x = 23; x <= 32; x++) setPx(x, 43, K);
  putSym(22, 43, LACE_S); putSym(21, 43, WHT);

  // Fill 3-row chest interior (x=21..34, y=44..46) with CRISP WHITE maid blouse!
  for (let y = 44; y <= 46; y++) {
    for (let x = 21; x <= 34; x++) setPx(x, y, WHT);
  }

  // Outer white ruffled apron frill (x=21 & x=34) + slim dark-navy pinafore straps (x=22 & x=33)!
  putSym(21, 44, WHT);    putSym(22, 44, NAVY_D);
  putSym(21, 45, LACE_S); putSym(22, 45, NAVY_M);
  putSym(21, 46, WHT);    putSym(22, 46, NAVY_D);

  // Soft vertical pleat shadow on white blouse chest
  putSym(23, 45, SHIRT_S); putSym(26, 46, SHIRT_S);

  // Crisp classic deep-navy maid bow floating over the 3-row white blouse!
  // Row y=44: upper bow wings + icy sapphire gem top
  putSym(24, 44, NAVY_L); putSym(25, 44, NAVY_M); putSym(26, 44, NAVY_D);
  putSym(27, 44, GEM_H);
  // Row y=45: lower bow wings + rich sapphire center + 1px gold clasp sides
  putSym(24, 45, NAVY_D); putSym(25, 45, NAVY_M); putSym(26, 45, GOLD);
  putSym(27, 45, GEM_M);
  // Row y=46: splayed navy bow tails (x=24/31) + crisp white shirt + tiny center dark button (x=27/28)!
  putSym(24, 46, NAVY_D); putSym(25, 46, WHT); putSym(26, 46, SHIRT_S);
  putSym(27, 46, NAVY_M);

  // Clean bottom desk-edge dark line across y=47 between hands
  for (let x = 20; x <= 35; x++) setPx(x, 47, K);

  img.putImageData(data);
})();
