// Shot plan for "Cambyses — The Ancient Story of the Cats at Pelusium".
// ONE continuous Nile Delta / Pelusium map along X, no cuts: fortress ->
// battle plain + gate -> storyteller -> legend cat screen -> Bastet -> loop-back.
// Fact fix held throughout: the cat screen is Polyaenus' later legend (~700 years
// after Pelusium), not verified fact; the ending lands on cat reverence.
// Voice: Warm Pebble avocado_v2:chip speed 112, 46.836 s, 121 words, 1405 frames.
export const FPS = 30, TOTAL = 1405, DECK = 0;
export const SHOTS = [
  { id: 'opening', a: 0, b: 198, light: 'day' },
  { id: 'battle', a: 199, b: 477, light: 'day' },
  { id: 'storyteller', a: 478, b: 839, light: 'day' },
  { id: 'legend', a: 840, b: 1008, light: 'gold' },
  { id: 'bastet', a: 1009, b: 1150, light: 'gold' },
  { id: 'verdict', a: 1151, b: 1283, light: 'day' },
  { id: 'loop', a: 1284, b: 1404, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// contact-word frames (from words.json): story 21, cats 93, Pelusium 164,
// Cambyses 253, defeated 290, gate 369, fell 442, Guess 478, comment 540,
// Polyaenus 639, later 714, Herodotus 750, without 809, story 861,
// placed 906, cats 919, before 974, ranks 993, revered 1044, Bastet 1079,
// feared 1101, harming 1115, battle 1159, shield 1217, legend 1257,
// Send 1284, story 1378, fool 1391.
export const LIGHTS = {
  day: { az: 140, el: 52, sky: '#c4d6f2', ground: '#6a7a4e', hemi: 1.3, sun: '#fff1dc', sunI: 2.45, fog: '#cadcf0', fogNear: 80, fogFar: 900,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 70 },
  gold: { az: 155, el: 34, sky: '#f2d9b8', ground: '#7a6a4c', hemi: 1.2, sun: '#ffd9a0', sunI: 2.3, fog: '#ecd9bd', fogNear: 80, fogFar: 900,
    skyTop: '#5d8fd0', skyHor: '#f2d9b8', sat: 1.1, waterDeep: '#2c6c8c', waterShal: '#63b3c4', glint: '#fff3d9', vig: 0.2, shadowExt: 70 },
};
export const lightFor = (S, f) => {
  if (f >= 1151) { const k = ramp(f, 1151, 1283); return { ...LIGHTS.gold, ...Object.fromEntries(Object.entries(LIGHTS.day).map(([kk, v]) => [kk, typeof v === 'number' ? lerp(LIGHTS.gold[kk], v, k) : (k > 0.5 ? v : LIGHTS.gold[kk])])) }; }
  return { ...(LIGHTS[S.light] || LIGHTS.day) };
};

// ---------- one continuous camera path ----------
const OPEN = { pos: [-5.8, 3.6, 8.4], look: [0.2, 2.5, 0.4], fov: 50 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 21, pos: [-5.2, 3.45, 7.8], look: [0.2, 2.5, 0.5], fov: 50 },
  { f: 93, pos: [-4.4, 3.35, 7.6], look: [0.8, 2.3, 0.7], fov: 50 },
  { f: 164, pos: [-5.2, 3.5, 8.0], look: [0.2, 2.5, 0.4], fov: 50 },
  { f: 215, pos: [20, 5.8, 13.5], look: [42, 2.8, -1], fov: 53 },
  { f: 253, pos: [36.5, 4.4, 12.0], look: [43.5, 2.6, 0.2], fov: 55 },
  { f: 290, pos: [40.0, 3.3, 7.4], look: [45.2, 2.3, 0.8], fov: 50 },
  { f: 369, pos: [40.2, 3.4, 8.0], look: [46.0, 2.5, 0.5], fov: 51 },
  { f: 442, pos: [40.8, 3.5, 9.4], look: [47.9, 2.6, 0.4], fov: 53 },
  { f: 462, pos: [66, 5.8, 13.5], look: [86, 2.8, -1], fov: 53 },
  { f: 478, pos: [84.6, 3.5, 8.6], look: [90.3, 2.4, 0.6], fov: 50 },
  { f: 639, pos: [85.0, 3.35, 7.8], look: [90.3, 2.4, 0.6], fov: 50 },
  { f: 714, pos: [85.0, 3.3, 7.5], look: [90.3, 2.4, 0.6], fov: 50 },
  { f: 809, pos: [84.8, 3.35, 7.7], look: [90.3, 2.4, 0.6], fov: 50 },
  { f: 858, pos: [112, 5.8, 13.5], look: [132, 2.8, -1], fov: 53 },
  { f: 882, pos: [138.3, 3.9, 11.8], look: [139.4, 2.2, 0.9], fov: 54 },
  { f: 974, pos: [138.6, 3.6, 10.6], look: [139.5, 2.1, 1.0], fov: 53 },
  { f: 1000, pos: [138.6, 3.6, 10.6], look: [139.5, 2.1, 1.0], fov: 53 },
  { f: 1022, pos: [156, 5.6, 13], look: [174, 2.8, -1], fov: 53 },
  { f: 1044, pos: [174.6, 3.5, 8.4], look: [180.6, 2.3, 0.7], fov: 50 },
  { f: 1101, pos: [175.0, 3.4, 7.9], look: [180.8, 2.2, 0.8], fov: 50 },
  { f: 1151, pos: [170, 5.0, 12], look: [152, 2.8, -1], fov: 52 },
  { f: 1217, pos: [60, 7.5, 18], look: [20, 3.0, -2], fov: 55 },
  { f: 1257, pos: [-5.4, 3.5, 8.0], look: [0.2, 2.5, 0.4], fov: 50 },
  { f: 1284, pos: [-5.6, 3.55, 8.2], look: [0.2, 2.5, 0.4], fov: 50 },
  { f: 1365, ...OPEN },
  { f: 1404, ...OPEN },
];
export const camAt = (f) => {
  let c;
  if (f <= KEYS[0].f) c = { ...KEYS[0] };
  else if (f >= KEYS[KEYS.length - 1].f) c = { ...KEYS[KEYS.length - 1] };
  else for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  const focusPt = f < 199 ? [0, 2.8, 0] : f < 478 ? [45, 2.8, 0] : f < 840 ? [90, 2.8, 0] : f < 1009 ? [136, 2.5, 0] : f < 1151 ? [180, 2.6, 0] : [0, 2.8, 0];
  return { focus: dist(C.pos, focusPt), cinf: 0 };
};

// scroll unroll with a re-grip overshoot, then re-roll for the loop-back
const scrollK = (f) => {
  let k = ramp(f, 14, 58);
  if (f >= 40 && f < 58) k += Math.sin((f - 40) / 18 * Math.PI) * 0.05; // re-grip overshoot
  if (f >= 1284) k = 1 - ramp(f, 1284, 1350);
  return clamp(k);
};
const gateK = (f) => { // stick-slip: fast, stick, fast
  const t = ramp(f, 369, 412);
  return t < 0.45 ? t * 0.9 : t < 0.62 ? 0.405 + (t - 0.45) * 0.25 : 0.45 + (t - 0.62) * 1.45;
};
export const worldAt = (f) => ({
  scene: 'pelusium',
  scrollK: scrollK(f),
  catPreviewK: ramp(f, 85, 130),
  pressK: ramp(f, 253, 290),
  backK: ramp(f, 290, 322),
  gateK: clamp(gateK(f)),
  stdK: ramp(f, 442, 472),
  guessK: ramp(f, 478, 500) * (1 - ramp(f, 540, 566)),
  pinchK: ramp(f, 707, 714),
  heroK: ramp(f, 750, 790),
  press2K: ramp(f, 803, 809),
  animalsK: ramp(f, 906, 974),
  bowK: ramp(f, 974, 1000),
  bowlK: ramp(f, 1037, 1044),
  fearK: ramp(f, 1101, 1115),
  legendK: ramp(f, 1250, 1257),
  loopK: ramp(f, 1284, 1404),
});

// ---------- cast ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const TELLER = { jacket: '#6a5a8a', pants: '#33333c', boots: '#191920', skin: '#e8b98a', hair: '#241a14', cap: '#4a3a5e' };
const CAMBYSES = { jacket: '#a8232e', pants: '#23232e', boots: '#191920', skin: '#ffe2c2', hair: '#1e1714', cap: '#d9a62e' };
const PERS1 = { jacket: '#2c3a6e', pants: '#23232e', boots: '#191920', skin: '#f5c9a0', hair: '#241a14', cap: '#8a6a24' };
const PERS2 = { jacket: '#b8986a', pants: '#2c2c34', boots: '#191920', skin: '#c99067', hair: '#1e1714', cap: '#2c3a6e' };
const EGY1 = { jacket: '#e8e0cc', pants: '#33333c', boots: '#191920', skin: '#c99067', hair: '#1e1714', cap: '#d9a62e' };
const EGY2 = { jacket: '#2e8a7a', pants: '#2c2c34', boots: '#191920', skin: '#8a5a3c', hair: '#1e1714', cap: '#2c5aa8' };
const EGY3 = { jacket: '#2c5aa8', pants: '#33333c', boots: '#191920', skin: '#e8b98a', hair: '#241a14', cap: '#e8e0cc' };

// ---------- card prop / animal drawing ----------
const drawScroll = (p, cx, cy, k, col = '#f4ecd8') => {
  const hw = 60 + 120 * k;
  p.poly([[cx - hw, cy - 46], [cx + hw, cy - 46], [cx + hw, cy + 46], [cx - hw, cy + 46]], col, 5);
  for (let r = 0; r < 3; r++) {
    const pts = []; for (let i = 0; i <= 8; i++) pts.push([cx - hw + 18 + (2 * hw - 36) * i / 8, cy - 22 + r * 22 + Math.sin(i * 1.7 + r) * 3]);
    p.stroke(pts, 3.5, '#8a7a5c');
  }
  p.ell(cx - hw, cy, 10, 50, '#7a4a2a', 4); p.ell(cx + hw, cy, 10, 50, '#7a4a2a', 4);
  if (k < 0.98) p.poly([[cx + hw, cy - 46], [cx + hw + 16, cy - 30], [cx + hw, cy - 14]], '#e2d4b4', 3); // edge curl
};
const drawShield = (p, x, y, col) => {
  p.ell(x, y, 52, 74, col, 6); p.ell(x, y, 36, 56, col, 0);
  p.dot(x, y, 13, '#d9a62e');
};
const drawSpear = (p, x, y, ang) => {
  const dx = Math.sin(ang), dy = -Math.cos(ang);
  p.stroke([[x - dx * 60, y - dy * 60], [x + dx * 150, y + dy * 150]], 7, '#7a4a2a');
  p.poly([[x + dx * 150 - 9, y + dy * 150], [x + dx * 150 + 9, y + dy * 150], [x + dx * 196, y + dy * 196]], '#c9ccd2', 3);
};
const drawBow = (p, gx, gy, ang, drawK) => {
  const pts = [];
  for (let i = 0; i <= 10; i++) { const a = -1.15 + 2.3 * i / 10; pts.push([gx + Math.sin(a + ang) * 105, gy - Math.cos(a + ang) * 105]); }
  p.stroke(pts, 7, '#7a4a2a');
  const top = pts[0], bot = pts[10];
  const pull = [gx - Math.sin(ang) * 10 - drawK * 46, gy + Math.cos(ang) * 10];
  p.stroke([top, pull, bot], 3, '#e8e0cc');
  p.stroke([[pull[0], pull[1]], [gx + Math.sin(ang) * 92, gy - Math.cos(ang) * 92]], 4, '#c9ccd2');
};
const drawCat = (p, x, y, s, col, ph, pose) => {
  const u = s; // y = ground line
  const tail = Math.sin(ph * 6.28) * 10 * u;
  if (pose === 'sit') {
    p.ell(x, y - 52 * u, 34 * u, 52 * u, col, 5);
    p.ell(x + 8 * u, y - 118 * u, 26 * u, 24 * u, col, 5);
    p.poly([[x - 8 * u, y - 136 * u], [x - 2 * u, y - 158 * u], [x + 6 * u, y - 138 * u]], col, 4);
    p.poly([[x + 14 * u, y - 138 * u], [x + 22 * u, y - 158 * u], [x + 26 * u, y - 134 * u]], col, 4);
    p.stroke([[x - 30 * u, y - 8 * u], [x - 52 * u, y - 30 * u], [x - 44 * u + tail, y - 62 * u]], 7 * u, col);
    p.dot(x + 16 * u, y - 120 * u, 3.4 * u, '#241726'); p.dot(x + 2 * u, y - 120 * u, 3.4 * u, '#241726');
  } else {
    const step = pose === 'walk' ? Math.sin(ph * 6.28) * 14 * u : 0;
    const step2 = pose === 'walk' ? Math.sin(ph * 6.28 + 3.14) * 14 * u : 0;
    p.ell(x, y - 62 * u, 56 * u, 30 * u, col, 5);
    p.ell(x + 52 * u, y - 88 * u, 24 * u, 22 * u, col, 5);
    p.poly([[x + 38 * u, y - 104 * u], [x + 44 * u, y - 126 * u], [x + 52 * u, y - 106 * u]], col, 4);
    p.poly([[x + 56 * u, y - 106 * u], [x + 64 * u, y - 126 * u], [x + 68 * u, y - 102 * u]], col, 4);
    p.stroke([[x - 52 * u, y - 76 * u], [x - 84 * u, y - 104 * u], [x - 80 * u + tail, y - 138 * u]], 7 * u, col);
    p.stroke([[x - 36 * u, y - 40 * u], [x - 36 * u + step, y - 2 * u]], 7 * u, col);
    p.stroke([[x - 22 * u, y - 40 * u], [x - 22 * u + step2, y - 2 * u]], 7 * u, col);
    p.stroke([[x + 30 * u, y - 40 * u], [x + 30 * u + step2, y - 2 * u]], 7 * u, col);
    p.stroke([[x + 44 * u, y - 40 * u], [x + 44 * u + step, y - 2 * u]], 7 * u, col);
    p.dot(x + 60 * u, y - 90 * u, 3.4 * u, '#241726');
  }
};
const drawDog = (p, x, y, s, col, ph) => {
  const u = s, step = Math.sin(ph * 6.28) * 13 * u, step2 = Math.sin(ph * 6.28 + 3.14) * 13 * u;
  p.ell(x, y - 66 * u, 62 * u, 32 * u, col, 5);
  p.ell(x + 60 * u, y - 92 * u, 26 * u, 22 * u, col, 5);
  p.poly([[x + 44 * u, y - 106 * u], [x + 38 * u, y - 76 * u], [x + 56 * u, y - 82 * u]], col, 4); // floppy ear
  p.ell(x + 84 * u, y - 84 * u, 12 * u, 8 * u, col, 4); // snout
  p.stroke([[x - 58 * u, y - 80 * u], [x - 86 * u, y - 116 * u + Math.sin(ph * 12.56) * 8 * u]], 8 * u, col); // wagging tail
  p.stroke([[x - 40 * u, y - 42 * u], [x - 40 * u + step, y - 2 * u]], 8 * u, col);
  p.stroke([[x - 24 * u, y - 42 * u], [x - 24 * u + step2, y - 2 * u]], 8 * u, col);
  p.stroke([[x + 34 * u, y - 42 * u], [x + 34 * u + step2, y - 2 * u]], 8 * u, col);
  p.stroke([[x + 48 * u, y - 42 * u], [x + 48 * u + step, y - 2 * u]], 8 * u, col);
  p.dot(x + 68 * u, y - 96 * u, 3.6 * u, '#241726');
};
const drawIbis = (p, x, y, s, ph, preen) => {
  const u = s, step = Math.sin(ph * 6.28) * 10 * u, step2 = Math.sin(ph * 6.28 + 3.14) * 10 * u;
  const bob = Math.sin(ph * 12.56) * 4 * u;
  p.ell(x, y - 118 * u, 52 * u, 28 * u, '#f2ede2', 5);
  p.poly([[x - 48 * u, y - 128 * u], [x - 84 * u, y - 104 * u], [x - 40 * u, y - 104 * u]], '#3a3f46', 4); // dark tail
  p.poly([[x - 20 * u, y - 132 * u], [x + 26 * u, y - 126 * u], [x + 8 * u, y - 104 * u], [x - 26 * u, y - 108 * u]], '#d8d2c2', 4); // wing
  if (preen) {
    p.stroke([[x + 40 * u, y - 128 * u], [x + 52 * u, y - 104 * u], [x + 30 * u, y - 96 * u]], 9 * u, '#f2ede2');
    p.ell(x + 28 * u, y - 96 * u, 11 * u, 9 * u, '#241726', 3);
  } else {
    p.stroke([[x + 42 * u, y - 130 * u], [x + 66 * u, y - 168 * u + bob], [x + 84 * u, y - 176 * u + bob]], 9 * u, '#f2ede2');
    p.ell(x + 88 * u, y - 178 * u + bob, 11 * u, 9 * u, '#241726', 3);
    p.stroke([[x + 96 * u, y - 176 * u + bob], [x + 140 * u, y - 160 * u + bob]], 5 * u, '#241726'); // long beak
  }
  p.stroke([[x - 14 * u, y - 96 * u], [x - 14 * u + step, y - 2 * u]], 5 * u, '#3a3f46');
  p.stroke([[x + 16 * u, y - 96 * u], [x + 16 * u + step2, y - 2 * u]], 5 * u, '#3a3f46');
};

export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';
  const GY = 1.06;
  const W = worldAt(f);

  // ---- fortress opening / verdict / loop: storyteller + scroll ----
  if (f < 205 || f >= 1151) {
    const k = W.scrollK, hw = 60 + 120 * k;
    const phase = f < 93 ? 'tell' : f < 205 ? 'cat' : f < 1257 ? 'verdict' : f < 1284 ? 'legend' : 'send';
    const look = phase === 'cat' ? 0.58 : phase === 'send' ? 0.5 : 0.34;
    out.push({ key: 'teller0' + phase + q(k, 1) + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, TELLER, { at: [-30, 0], expr0: f >= 1365 ? 'stern' : phase === 'send' ? 'smile' : phase === 'legend' ? 'neutral' : 'stern', look: f >= 1365 ? 0.34 : look, blink: blinkAt(f, 7), seed: 7, facing: 1,
        L: { kind: 'grab', t: [300 - hw, 640] }, R: { kind: 'grab', t: [300 + hw, 640] } });
      drawScroll(p, 300, 640, k);
    }, x: 0, y: GY, z: 1.7, s: 1.42, tint, order: 3, ground: GY });
    // preview cat walks in, sits, looks up on "cats"
    if (f >= 80 && f < 205) {
      const wk = ramp(f, 85, 130), cx = 1.9 - wk * 0.35;
      const pose = wk >= 1 ? 'sit' : 'walk';
      out.push({ key: 'catprev' + pose + q(wk, 1) + q((f % 60) / 60, 1), draw: (p) => drawCat(p, 300, 975, 3.0, '#d07840', (f % 60) / 60, pose),
        x: cx, y: GY, z: 2.2, s: 0.75, tint, order: 4, ground: GY });
    }
  }

  // ---- battle plain: Cambyses command + shield press ----
  if (f >= 199 && f < 369) {
    out.push({ key: 'camb' + (f >= 253 ? 'p' : '') + (blinkAt(f, 11) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, CAMBYSES, { at: [0, 0], expr0: 'stern', look: 0.42, blink: blinkAt(f, 11), seed: 11, facing: 1,
        L: 'hang', R: f >= 253 ? 'point' : 'hang' });
    }, x: 41.5, y: GY + 0.55, z: 0.4, s: 1.42, tint, order: 3, ground: GY + 0.55 });
    const adv = W.pressK * 34, back = W.backK * 44;
    out.push({ key: 'battle' + q(W.pressK, 1) + q(W.backK, 1) + (blinkAt(f, 13) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, PERS1, { at: [-150 + adv, 0], expr0: 'stern', look: 0.4, blink: blinkAt(f, 13), seed: 13, facing: 1,
        L: { kind: 'grab', t: [262, 620] }, R: { kind: 'grab', t: [330, 560] } });
      drawShield(p, 262, 620, '#2c3a6e'); drawSpear(p, 330, 560, 0.35);
      T.poseFront(p, EGY1, { at: [150 + back, 0], expr0: W.backK > 0.3 ? 'shock' : 'stern', look: 0.3, blink: blinkAt(f, 17), seed: 17, facing: 1,
        L: { kind: 'grab', t: [338, 620] }, R: { kind: 'grab', t: [272, 560] } });
      drawShield(p, 338, 620, '#b8986a'); drawSpear(p, 272, 560, -0.3 + W.backK * 0.5);
    }, x: 45, y: GY, z: 2.2, s: 1.42, tint, order: 3, ground: GY });
  }

  // ---- gate: guard lowers the bar, standard rises on "fell" ----
  if (f >= 340 && f < 500) {
    const barY = 540 + W.gateK * 110;
    out.push({ key: 'gate' + q(W.gateK, 1) + (blinkAt(f, 19) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, EGY2, { at: [-130, 0], expr0: W.gateK > 0.8 ? 'relief' : 'stern', look: 0.38, blink: blinkAt(f, 19), seed: 19, facing: 1,
        L: { kind: 'grab', t: [110, barY] }, R: { kind: 'grab', t: [235, barY] } });
      T.poseFront(p, EGY3, { at: [140, 0], expr0: 'nervous', look: 0.3, blink: blinkAt(f, 23), seed: 23, facing: 1,
        L: { kind: 'grab', t: [375, barY] }, R: { kind: 'grab', t: [495, barY] } });
      p.stroke([[40, barY], [560, barY]], 30, '#7a4a2a');
      p.stroke([[40, barY], [560, barY]], 8, '#5a3a24');
    }, x: 45, y: GY, z: 0.6, s: 1.42, tint, order: 3, ground: GY });
    const ang = 0.85 - W.stdK * 0.85, px = 300, py = 700;
    out.push({ key: 'std' + q(W.stdK, 1) + (blinkAt(f, 29) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, PERS2, { at: [0, 0], expr0: W.stdK > 0.6 ? 'grin' : 'stern', look: 0.4, blink: blinkAt(f, 29), seed: 29, facing: 1,
        L: { kind: 'grab', t: [px - Math.sin(ang) * 40, py - 60] }, R: { kind: 'grab', t: [px + Math.sin(ang) * 30, py - 130] } });
      const dx = Math.sin(ang), dy = -Math.cos(ang);
      p.stroke([[px - dx * 120, py - dy * 120], [px + dx * 330, py + dy * 330]], 9, '#7a4a2a');
      const bx = px + dx * 330, by = py + dy * 330;
      p.poly([[bx, by], [bx + 120, by + 18 + Math.sin(f * 0.2) * 4], [bx + 112, by + 74], [bx, by + 60]], '#a8232e', 5);
    }, x: 48.6, y: GY, z: 2.0, s: 1.42, tint, order: 3, ground: GY });
  }

  // ---- storyteller station: guess, Polyaenus pinch, Herodotus scroll ----
  if (f >= 455 && f < 862) {
    const hk = W.heroK, shake = f >= 809 && f < 838 ? Math.sin((f - 809) * 0.9) * 4 : 0;
    out.push({ key: 'teller90' + q(W.guessK, 1) + q(hk, 1) + q(W.press2K, 1) + (shake ? 's' : '') + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, TELLER, { at: [-60, 0], expr0: W.guessK > 0.4 ? 'grin' : f >= 809 ? 'stern' : 'neutral', look: W.guessK > 0.4 ? 0.55 : 0.34, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: shake,
        L: { kind: 'grab', t: [200, 640] },
        R: W.guessK > 0.4 ? 'up' : W.press2K > 0.4 ? { kind: 'grab', t: [380, 735] } : { kind: 'grab', t: [400, 640] } });
      drawScroll(p, 300, 640, 1);
      if (hk > 0.05) drawScroll(p, 380, 735, hk, '#e8d9b4');
      T.poseFront(p, PERS2, { at: [150, 0], expr0: 'neutral', look: 0.3, blink: blinkAt(f, 31), seed: 31, facing: 1,
        L: { kind: 'grab', t: [200, 640] }, R: 'hang' });
    }, x: 90, y: GY, z: 1.7, s: 1.42, tint, order: 3, ground: GY });
  }

  // ---- legend cat screen: soldiers guide animals, archers lower bows ----
  if (f >= 840 && f < 1030) {
    out.push({ key: 'guide' + q(W.animalsK, 1) + (blinkAt(f, 37) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, PERS1, { at: [-140, 0], expr0: 'stern', look: 0.42, blink: blinkAt(f, 37), seed: 37, facing: 1,
        L: { kind: 'grab', t: [190, 780] }, R: { kind: 'grab', t: [410, 720 - W.animalsK * 30] } });
      p.stroke([[150, 780], [300, 800], [450, 780]], 6, '#8a6a4a');
      T.poseFront(p, PERS2, { at: [140, 0], expr0: 'neutral', look: 0.36, blink: blinkAt(f, 41), seed: 41, facing: 1,
        L: { kind: 'grab', t: [190, 780] }, R: { kind: 'grab', t: [410, 780] } });
    }, x: 137.6, y: GY, z: 1.2, s: 1.42, tint, order: 3, ground: GY });
    const bowAng = 0.12 + W.bowK * 1.05, bowDraw = 1 - W.bowK;
    out.push({ key: 'archers' + q(W.bowK, 1) + (blinkAt(f, 43) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, EGY1, { at: [-140, 0], expr0: W.bowK > 0.5 ? 'relief' : 'nervous', look: 0.3, blink: blinkAt(f, 43), seed: 43, facing: 1, headTilt: W.bowK * 5,
        L: { kind: 'grab', t: [215, 520 + W.bowK * 120] }, R: { kind: 'grab', t: [300, 520 + W.bowK * 110] } });
      drawBow(p, 215, 520 + W.bowK * 120, bowAng, bowDraw);
      T.poseFront(p, EGY3, { at: [140, 0], expr0: W.bowK > 0.5 ? 'relief' : 'stern', look: 0.32, blink: blinkAt(f, 47), seed: 47, facing: 1, headTilt: W.bowK * 4,
        L: { kind: 'grab', t: [215, 520 + W.bowK * 120] }, R: { kind: 'grab', t: [300, 520 + W.bowK * 110] } });
      drawBow(p, 215 + 280, 520 + W.bowK * 120, bowAng, bowDraw);
    }, x: 141.6, y: GY, z: 1.7, s: 1.42, tint, order: 3, ground: GY });
    // individual animals, spaced, uneven advance (never a dense mass)
    const anim = (key, draw, x, z, s) => out.push({ key, draw, x, y: GY, z, s, tint, order: 4, ground: GY });
    const a1 = ramp(f, 906, 974) - (f >= 940 && f < 955 ? ramp(f, 940, 955) * 0.06 : 0); // cat A pauses, looks back
    anim('catA' + q(a1, 1) + q((f % 48) / 48, 1), (p) => drawCat(p, 300, 975, 3.0, '#d07840', (f % 48) / 48, a1 >= 0.98 ? 'stand' : 'walk'), 136.5 + a1 * 4.5, 2.4, 0.75);
    const a2 = ramp(f, 950, 1005);
    anim('catB' + q(a2, 1) + q((f % 54) / 54, 1), (p) => drawCat(p, 300, 975, 2.8, '#8a8f98', (f % 54) / 54, a2 <= 0.02 ? 'sit' : a2 >= 0.98 ? 'stand' : 'walk'), 138.5 + a2 * 3.2, 3.2, 0.72);
    const a3 = ramp(f, 920, 1000);
    anim('catC' + q(a3, 1) + q((f % 42) / 42, 1), (p) => drawCat(p, 300, 975, 2.9, '#e8e0cc', (f % 42) / 42, a3 >= 0.98 ? 'sit' : 'walk'), 135.8 + a3 * 5.6, 1.8, 0.73);
    const a4 = ramp(f, 910, 985);
    anim('dog' + q(a4, 1) + q((f % 44) / 44, 1), (p) => drawDog(p, 300, 975, 3.1, '#b8986a', (f % 44) / 44), 137.5 + a4 * 4.2, 3.8, 0.85);
    const a5 = ramp(f, 915, 990);
    anim('ibis1' + q(a5, 1) + q((f % 40) / 40, 1), (p) => drawIbis(p, 300, 975, 2.6, (f % 40) / 40, false), 139.5 + a5 * 2.6, 2.1, 0.9);
    anim('ibis2' + q((f % 90) / 90, 1), (p) => drawIbis(p, 300, 975, 2.5, (f % 40) / 40, (f % 90) > 55), 142.2, 3.0, 0.88);
  }

  // ---- Bastet station: kneeling worshipper, bowl, cared-for cat ----
  if (f >= 1009 && f < 1217) {
    out.push({ key: 'bastet' + q(W.bowlK, 1) + q(W.fearK, 1) + (blinkAt(f, 53) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, EGY2, { at: [-90, 0], expr0: W.fearK > 0.4 ? 'nervous' : 'relief', look: 0.4, blink: blinkAt(f, 53), seed: 53, facing: 1,
        sit: { seatY: 905, face: 1 },
        L: W.fearK > 0.4 ? { kind: 'grab', t: [430, 820] } : { kind: 'grab', t: [250, 880] },
        R: { kind: 'grab', t: [350, 880] } });
      p.poly([[222, 872], [378, 872], [354, 916], [246, 916]], '#b08a4a', 6);
      p.ell(300, 872, 78, 15, '#e8c878', 5);
      T.poseFront(p, EGY3, { at: [150, 0], expr0: 'neutral', look: 0.32, blink: blinkAt(f, 59), seed: 59, facing: 1,
        L: 'hang', R: { kind: 'grab', t: [415, 660] } });
    }, x: 180, y: GY, z: 1.7, s: 1.45, tint, order: 3, ground: GY });
    out.push({ key: 'catD' + q((f % 66) / 66, 1), draw: (p) => drawCat(p, 300, 975, 3.0, '#3a3f46', (f % 66) / 66, 'sit'),
      x: 182.0, y: GY, z: 2.4, s: 0.75, tint, order: 4, ground: GY });
  }

  // ambient porters on the road (whole world in motion)
  out.push(...T.crowdWalk(3, { f, f0: 0, from: [-40, -4.2], to: [240, -4.2], speed: 0.55, zSpread: 0.7, head: 0.15 + (f % 900) / 5000, outfits: [PERS2, EGY3, EGY1], groundY: GY, tint }));
  return out;
};

export const fxAt = (f, T) => {
  const out = [];
  for (const [dx, dy, ph0] of [[0, 0, 0], [3, 1, 0.4], [-2.5, 1.6, 0.8]]) {
    const t = q(((f * 0.008 + ph0) % 1), 2);
    out.push({ key: 'bird' + dx + t, draw: (p) => T.fxNote(p, 0, '#e8e4da'), x: -60 + t * 340 + dx, y: 19 + dy + Math.sin(t * 6.28) * 0.8, z: -14 + dx, s: 0.07, blob: false, shadow: false, order: 5 });
  }
  if (f >= 290 && f < 340) {
    const t = q(((f - 290) % 25) / 25, 2);
    out.push({ key: 'dust' + t, draw: (p) => T.fxPuff(p, t), x: 45.5, y: 1.4 + t * 0.4, z: 2.4, s: 0.3 + t * 0.1, blob: false, shadow: false, order: 5 });
  }
  if (f >= 369 && f < 412) {
    const t = q(((f - 369) % 20) / 20, 2);
    out.push({ key: 'dustg' + t, draw: (p) => T.fxPuff(p, t), x: 45, y: 1.3 + t * 0.3, z: 1.6, s: 0.25 + t * 0.08, blob: false, shadow: false, order: 5 });
  }
  return out;
};
