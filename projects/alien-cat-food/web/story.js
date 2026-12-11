// Shot plan "Never Feed Your Alien Cat Food" — ONE continuous backyard/house/street
// map, no cuts: glass tank (loop) -> crash -> bubble -> splat/food -> night phone
// -> porch pizzas -> kitchen raid -> hatch -> shed skin/giant -> suits/SUV ->
// comment -> UFO beam -> glass tank (loop-back). Voice 80.37s, 2411 frames.
export const FPS = 30, TOTAL = 2411, DECK = 0;
export const SHOTS = [
  { id: 'tank', a: 0, b: 68 }, { id: 'crash', a: 69, b: 243 },
  { id: 'bubble', a: 244, b: 436 }, { id: 'splatfood', a: 437, b: 768 },
  { id: 'phone', a: 769, b: 999 }, { id: 'raid', a: 1000, b: 1244 },
  { id: 'giant', a: 1245, b: 1578 }, { id: 'suits', a: 1579, b: 1929 },
  { id: 'comment', a: 1930, b: 2091 }, { id: 'beam', a: 2092, b: 2276 },
  { id: 'return', a: 2277, b: 2410 },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// ---------- light palettes ----------
const DAY = { az: 150, el: 54, sky: '#c4d6f2', ground: '#6f9a52', hemi: 1.25, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 70, fogFar: 700,
  skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, vig: 0.18, shadowExt: 55 };
const DAWN = { ...DAY, az: 95, el: 24, sky: '#f2d9b8', sun: '#ffd9a0', sunI: 2.15, fog: '#e8dcc4', skyTop: '#5a90d8', skyHor: '#f4dcb4' };
const NIGHT = { ...DAY, az: 40, el: 38, sky: '#8aa4cc', ground: '#4a6a4c', hemi: 0.92, sun: '#bcd2f2', sunI: 1.15, fog: '#93a9c8',
  skyTop: '#2c4c8c', skyHor: '#8aa6cc', sat: 1.02, vig: 0.22 };
const mixCol = (a, b, t) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, '0')).join('');
};
const mixLight = (A, B, t) => { const o = { ...A };
  for (const k of Object.keys(B)) o[k] = typeof B[k] === 'string' && B[k][0] === '#' ? mixCol(A[k], B[k], t) : lerp(A[k] ?? B[k], B[k], t);
  return o; };
export const lightFor = (S, f) => {
  let L = { ...DAY };
  const n1 = ramp(f, 760, 830) * (1 - ramp(f, 880, 950));            // 3am night -> dawn
  if (n1 > 0) L = mixLight(L, NIGHT, n1);
  const dw = ramp(f, 880, 950) * (1 - ramp(f, 1010, 1080));          // morning pizzas dawn
  if (dw > 0) L = mixLight(L, DAWN, dw);
  const n2 = ramp(f, 1000, 1070) * (1 - ramp(f, 1245, 1330));        // raid night -> Friday
  if (n2 > 0) L = mixLight(L, NIGHT, n2);
  const n3 = ramp(f, 2092, 2180);                                     // finale night (tank lit)
  if (n3 > 0) L = mixLight(L, NIGHT, n3 * 0.92);
  // opening tank is night-lit like finale so loop-back matches
  if (f < 70) L = mixLight(L, NIGHT, 0.92 * (1 - ramp(f, 35, 70)));
  return L;
};

// ---------- camera ----------
const OPEN = { pos: [-15.4, 2.8, 11.8], look: [-19.7, 1.85, 2.3], fov: 50 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 34, ...OPEN },
  { f: 78, pos: [-9.5, 3.4, 10.5], look: [-6, 1.0, 1.8], fov: 51 },
  { f: 130, pos: [-1.2, 2.5, 9.2], look: [-4.9, 0.8, 2.4], fov: 50 },
  { f: 240, pos: [-0.8, 2.3, 8.8], look: [-4.2, 0.8, 2.6], fov: 50 },
  { f: 330, pos: [4.5, 2.6, 8.8], look: [0, 1.1, 2], fov: 50 },
  { f: 436, pos: [4.3, 2.5, 8.6], look: [0, 1.0, 2.2], fov: 50 },
  { f: 560, pos: [4.1, 2.4, 8.4], look: [0, 0.9, 2.4], fov: 49 },
  { f: 700, pos: [3.8, 2.2, 8.1], look: [0, 0.9, 2.8], fov: 49 },
  { f: 768, pos: [4.1, 2.4, 8.4], look: [0, 1.0, 2.4], fov: 50 },
  { f: 850, pos: [3.4, 2.1, 7.6], look: [0, 0.9, 2.2], fov: 49 },
  { f: 930, pos: [5.6, 2.6, 4.6], look: [3.2, 1.2, -4.2], fov: 50 },
  { f: 1000, pos: [4.2, 2.4, 7.6], look: [0.4, 1.0, 2.2], fov: 50 },
  { f: 1080, pos: [8.3, 2.3, 2.2], look: [8.3, 1.15, -6.0], fov: 50 },
  { f: 1180, pos: [8.1, 2.2, 1.9], look: [8.4, 1.2, -6.0], fov: 49 },
  { f: 1244, pos: [4.0, 2.5, 8.4], look: [0, 1.1, 2.2], fov: 50 },
  { f: 1340, pos: [3.8, 2.2, 8.6], look: [0.6, 0.5, 3.6], fov: 50 },
  { f: 1460, pos: [7.6, 3.5, 13.2], look: [2.2, 2.1, 4.4], fov: 51 },
  { f: 1540, pos: [6.6, 3.3, 12.8], look: [11.2, 0.8, 2.8], fov: 52 },
  { f: 1630, pos: [9.4, 3.5, 14.6], look: [3.4, 1.9, 5.2], fov: 51 },
  { f: 1760, pos: [8.4, 3.2, 13.8], look: [2.6, 1.8, 5.0], fov: 50 },
  { f: 1860, pos: [9.2, 3.6, 15.2], look: [4.2, 1.8, 6.4], fov: 51 },
  { f: 1930, pos: [7.4, 3.3, 13.6], look: [1.6, 1.9, 4.4], fov: 50 },
  { f: 2080, pos: [7.4, 3.3, 13.6], look: [1.6, 1.9, 4.4], fov: 50 },
  { f: 2160, pos: [7.5, 4.6, 15.5], look: [0, 4.5, 0], fov: 52 },
  { f: 2264, pos: [4.5, 5.2, 14.5], look: [-2, 5.0, 1], fov: 52 },
  { f: 2330, pos: [-10.5, 4.2, 13.5], look: [-18, 2.2, 2], fov: 51 },
  { f: 2380, ...OPEN },
  { f: 2410, ...OPEN },
];
export const camAt = (f) => {
  if (f <= KEYS[0].f) return { ...KEYS[0], roll: 0 };
  if (f >= KEYS[KEYS.length - 1].f) return { ...KEYS[KEYS.length - 1], roll: 0 };
  for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    return { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  const pt = f < 70 ? [-20, 1.9, 2] : f < 330 ? [-5.4, 0.9, 2] : f < 930 ? [0, 1.0, 2.3]
    : f < 1000 ? [3.2, 1.2, -4] : f < 1245 ? [8.2, 1.3, -5.8] : f < 1930 ? [2.2, 1.8, 4.4]
    : f < 2277 ? [0, 3.5, 1] : [-20, 1.9, 2];
  return { focus: dist(C.pos, pt), cinf: 3.0 };
};

// ---------- alien choreography ----------
// key: [f, x, y, z, yawDeg, scale, splat, blue, mouth, armPose]
// armPose: 0 hang 1 throat 2 belly 3 reach 4 wave 5 lift 6 tap
const AK = [
  [0, -17.3, 0, 5.5, 205, 1.12, 0, 0, 0.15, 4],          // outside tank, waving (loop state)
  [60, -17.3, 0, 5.5, 205, 1.12, 0, 0, 0.15, 4],
  [78, -5.0, 0.5, 3.1, 35, 0.85, 0, 0, 0.3, 3],         // climbing out of ship
  [110, -3.9, 0, 3.6, 55, 0.85, 0, 0.05, 0.2, 0],
  [150, -3.7, 0, 3.7, 70, 0.85, 0, 0.45, 0.7, 1],        // wheeze blue
  [220, -3.7, 0, 3.7, 70, 0.85, 0.12, 1, 0.85, 1],
  [275, -1.8, 0.25, 2.6, 95, 0.85, 0, 0.7, 0.5, 1],       // carried to bubble spot
  [330, 0, 0.12, 2.0, 25, 0.85, 0, 0, 0.2, 0],            // inside dome, green again
  [420, 0, 0.12, 2.0, 10, 0.85, 0, 0, 0.1, 0],
  [470, 0, 1.05, 2.0, 10, 0.85, -0.25, 0, 0.5, 5],        // jump up (stretch)
  [500, 0, 0.12, 2.0, 10, 0.85, 1, 0, 0.8, 0],            // SPLAT
  [545, 0, 0.12, 2.0, 10, 0.85, 0.35, 0, 0.4, 0],         // reform wobble
  [590, 0, 0.12, 2.3, 15, 0.85, 0, 0, 0.25, 2],           // stomach growl
  [655, 0, 0.12, 2.9, 20, 0.85, 0, 0, 0.1, 3],            // cat food refuse (push)
  [700, 0, 0.12, 2.9, 15, 0.85, 0, 0, 0.9, 3],            // pizza!
  [745, 0, 0.12, 2.9, 15, 0.88, 0, 0, 1, 5],              // eats box
  [800, 0, 0.12, 2.4, 30, 0.88, 0, 0, 0.2, 6],            // monitor tap
  [880, 0, 0.12, 2.4, 30, 0.88, 0, 0, 0.3, 6],
  [965, 0, 0.12, 2.6, 20, 0.88, 0, 0, 0.4, 3],            // phone taken, reach
  [1035, 0, 0.12, 2.6, 15, 0.88, 0, 0, 0.3, 3],           // fishbowl + unzip
  [1085, 4.6, 0, 0.6, 100, 0.88, 0, 0, 0.5, 3],           // waddle to kitchen
  [1120, 7.6, 0, -5.2, 175, 0.9, 0, 0, 1, 5],            // fridge raid
  [1175, 7.6, 0, -5.2, 175, 0.95, 0, 0, 1, 5],             // eats fridge
  [1215, 0, 0.12, 2.4, 20, 0.98, 0, 0, 0.9, 3],           // back in bubble, hatch
  [1244, 0, 0.12, 2.4, 20, 1.0, 0, 0, 0.4, 2],
  [1340, -3.6, 0, -2.2, 25, 1.0, 0, 0, 0.1, 0],            // hidden/behind (skin in front)
  [1400, 2.0, 0, 4.0, 30, 1.7, 0, 0, 0.3, 5],             // growing
  [1470, 2.4, 0, 4.4, 28, 2.5, 0, 0, 0.25, 0],           // GIANT, car size
  [1566, 2.4, 0, 4.4, 35, 2.5, 0, 0, 0.5, 2],            // belly rub, car gone
  [1660, 2.4, 0, 4.4, 30, 2.5, 0, 0, 0.15, 0],           // party hat still
  [1780, 2.4, 0, 4.4, 30, 2.5, 0, 0, 0.2, 0],            // does not move
  [1810, 2.4, 0, 4.4, 30, 2.5, 0, 0, 0.7, 2],            // growl
  [1880, 2.6, 0, 4.8, 55, 2.5, 0, 0, 1, 5],              // lifts SUV
  [1929, 2.4, 0, 4.4, 30, 2.5, 0, 0, 0.3, 2],
  [2050, 2.4, 0, 4.4, 25, 2.5, 0, 0, 0.2, 4],            // wave at camera
  [2140, 1.2, 0, 3.4, 20, 2.2, 0, 0, 0.3, 3],             // shrink-ish, beam spot
  [2210, 0.6, 1.2, 2.8, 15, 1.4, 0, 0, 0.5, 5],           // rising in beam
  [2264, 0.2, 6.5, 2.2, 10, 1.1, 0, 0, 0.4, 5],           // taken up
  [2320, -17.3, 0, 5.5, 205, 1.12, 0, 0, 0.15, 4],        // back outside tank (loop)
  [2410, -17.3, 0, 5.5, 205, 1.12, 0, 0, 0.15, 4],
];
export const alienAt = (f) => {
  let a = AK[0], b = AK[AK.length - 1];
  for (let i = 0; i < AK.length - 1; i++) if (f >= AK[i][0] && f <= AK[i + 1][0]) { a = AK[i]; b = AK[i + 1]; break; }
  const t = b[0] === a[0] ? 0 : smooth((f - a[0]) / (b[0] - a[0]));
  const yawB = a[4] + ((b[4] - a[4] + 540) % 360 - 180);
  const out = { x: lerp(a[1], b[1], t), y: lerp(a[2], b[2], t), z: lerp(a[3], b[3], t),
    yaw: lerp(a[4], yawB, t), scale: lerp(a[5], b[5], t), splat: lerp(a[6], b[6], t),
    blue: lerp(a[7], b[7], t), mouth: lerp(a[8], b[8], t), arm: t < 0.5 ? a[9] : b[9] };
  // wheeze pulse
  if (f >= 138 && f < 275) out.wheeze = Math.sin((f - 138) * 0.55) * 0.5 + 0.5;
  // reform wobble
  if (f >= 500 && f < 600) out.splat += Math.sin((f - 500) * 0.5) * 0.12 * (1 - (f - 500) / 100);
  // growl belly pulse
  out.growl = (f >= 593 && f < 640) || (f >= 1795 && f < 1860) ? Math.sin((f % 30) * 0.9) * 0.5 + 0.5 : 0;
  out.hat = f >= 1625 && f < 2092;
  out.fishbowl = f >= 1010 && f < 1245;
  out.visible = !(f >= 2270 && f < 2310);
  return out;
};

// ---------- world state ----------
export const worldAt = (f) => ({
  scene: 'alien',
  dome: ramp(f, 255, 325),                       // dome lowers
  hose: ramp(f, 300, 350),
  zipOpen: ramp(f, 1040, 1080) * (1 - ramp(f, 1190, 1225)),
  hatch: ramp(f, 1178, 1205) * (1 - ramp(f, 1218, 1240)),   // fitted then eaten
  catBowl: f < 655 ? ramp(f, 620, 645) : f >= 655 ? 1 - ramp(f, 655, 690) * 0.7 : 0,
  pizzaSlice: ramp(f, 695, 715) * (1 - ramp(f, 722, 745)),
  pizzaBox: ramp(f, 712, 732) * (1 - ramp(f, 745, 768)),
  monitor: ramp(f, 775, 800) * (1 - ramp(f, 960, 985)),
  monitorGlow: f >= 790 && f < 960 ? 0.6 + 0.4 * Math.sin(f * 0.7) : 0,
  pizzaStack: ramp(f, 882, 935),
  fridgeFood: ramp(f, 1100, 1130) * (1 - ramp(f, 1135, 1175)),
  fridge: 1 - ramp(f, 1175, 1200),
  shedSkin: ramp(f, 1245, 1300),
  car: 1 - ramp(f, 1490, 1545),
  sign: ramp(f, 1635, 1665) * (1 - ramp(f, 2092, 2140)),
  shoesOff: ramp(f, 1705, 1745),
  suv: 1 - ramp(f, 1885, 1918),
  suvLift: ramp(f, 1862, 1890),
  beam: ramp(f, 2145, 2205) * (1 - ramp(f, 2264, 2310)),
  ufoY: f < 2092 ? 60 : lerp(60, 13.5, ramp(f, 2092, 2190)) + ramp(f, 2264, 2340) * 40,
  heroRise: ramp(f, 2205, 2264),
  smoke: f < 500 ? 1 - ramp(f, 300, 500) : 0,
  nightWin: ramp(f, 790, 850) * (1 - ramp(f, 900, 960)) + ramp(f, 2092, 2180) * 0.8,
});

// ---------- cast ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const HERO = { jacket: '#23232a', pants: '#2e3440', boots: '#e8b13a', skin: '#f5c9a0', hair: '#241a14', cap: '#14141a', hat: 'cap' };
const AGENT = { jacket: '#1c1e26', pants: '#23252e', boots: '#14141a', skin: '#e8b58c', hair: '#1e1714' };
const AGENT2 = { jacket: '#24262f', pants: '#1c1e26', boots: '#14141a', skin: '#c99067', hair: '#14100c' };
const N1 = { jacket: '#c96a2c', pants: '#37414f', boots: '#20262e', skin: '#c99067', hair: '#1e1714', cap: '#3f7a4a', hat: 'cap' };
const N2 = { jacket: '#3f7a4a', pants: '#e8e4da', boots: '#20262e', skin: '#ffe2c2', hair: '#5a3b2a', cap: '#2b5da8', hat: 'cap' };
const N3 = { jacket: '#7b5ac9', pants: '#2e3448', boots: '#e8e4da', skin: '#f5c9a0', hair: '#241a14' };

const drawTee = (p) => {
  p.poly([[270, 505], [330, 505], [338, 633], [262, 633]], '#f2ede2', 4);
  p.stroke([[258, 523], [252, 655]], 9, '#e8b13a');
  p.stroke([[342, 523], [348, 655]], 9, '#e8b13a');
  p.poly([[282, 262], [282, 238], [294, 252], [300, 232], [306, 252], [318, 238], [318, 262]], '#e8b13a', 3);
};
const drawSuit = (p) => {
  p.poly([[272, 500], [328, 500], [334, 640], [266, 640]], '#f2f2f2', 4);
  p.poly([[292, 505], [308, 505], [304, 600], [296, 600]], '#7a1f2b', 3);
  // sunglasses
  p.ell(248, 356, 44, 32, '#101014', 4); p.ell(352, 356, 44, 32, '#101014', 4);
  p.stroke([[288, 348], [312, 348]], 9, '#101014');
};
const drawTin = (p, cx, cy) => {
  p.poly([[cx - 42, cy - 55], [cx + 42, cy - 55], [cx + 42, cy + 55], [cx - 42, cy + 55]], '#c8ccd4', 5);
  p.poly([[cx - 42, cy - 18], [cx + 42, cy - 18], [cx + 42, cy + 30], [cx - 42, cy + 30]], '#c96a2c', 3);
  p.ell(cx, cy + 6, 17, 13, '#f2ede2', 3); // cat face blob
  p.dot(cx - 6, cy + 3, 3, '#241726'); p.dot(cx + 6, cy + 3, 3, '#241726');
};
const drawSlice = (p, cx, cy) => {
  p.poly([[cx - 70, cy - 40], [cx + 70, cy - 40], [cx, cy + 85]], '#f2c14e', 5);
  p.stroke([[cx - 70, cy - 40], [cx + 70, cy - 40]], 20, '#d99a4e');
  for (const [dx, dy] of [[-30, -8], [25, 2], [0, 38]]) p.ell(cx + dx, cy + dy, 15, 15, '#b03030', 3);
};
const drawMonitor = (p, cx, cy) => {
  p.poly([[cx - 55, cy - 70], [cx + 55, cy - 70], [cx + 55, cy + 70], [cx - 55, cy + 70]], '#f2ede2', 5);
  p.poly([[cx - 40, cy - 55], [cx + 40, cy - 55], [cx + 40, cy + 35], [cx - 40, cy + 35]], '#7fd4e8', 3);
  p.stroke([[cx + 30, cy - 70], [cx + 62, cy - 130]], 7, '#3a3f4a');
  p.dot(cx, cy + 52, 8, '#c0303a');
};
const drawPhone = (p, cx, cy) => {
  p.poly([[cx - 26, cy - 48], [cx + 26, cy - 48], [cx + 26, cy + 48], [cx - 26, cy + 48]], '#1c1e26', 4);
  p.poly([[cx - 19, cy - 38], [cx + 19, cy - 38], [cx + 19, cy + 34], [cx - 19, cy + 34]], '#9fd4e8', 2);
  p.dot(cx, cy - 6, 9, '#c0303a');
};

export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';
  out.push(...T.crowdWalk(3, { f, f0: 0, from: [-34, 11.6], to: [42, 11.6], speed: 0.8, zSpread: 0.5, head: 0.2 + (f % 1200) / 4800, outfits: [N1, N2, N3], props: [null, 'bag', null], groundY: 0.05, tint }));
  const B = blinkAt(f, 7);
  const heroAt = (x, z, s, draw, key, y = 0.02) => out.push({ key, draw, x, y, z, s, tint, order: 3, ground: y });

  if (f < 70 || f >= 2320) {
    // inside glass tank (loop state, identical first/last)
    const bb = blinkAt(0, 7);
    heroAt(-20, 2.7, 0.98, (p) => {
      T.poseFront(p, HERO, { expr0: 'nervous', look: 0.55, blink: bb, seed: 7, facing: 1, headTilt: 6,
        L: 'hang', R: 'cheek' });
      drawTee(p);
    }, 'heroTank' + (bb > 0 ? 'b' : ''), 0.62);
  } else if (f < 244) {
    const shock = f >= 150;
    heroAt(-2.4, 4.5, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: shock ? 'shock' : 'grin', look: -0.6, blink: B, seed: 7, facing: -1, headTilt: shock ? -5 : 4,
        L: shock ? 'cheek' : 'point', R: shock ? 'cheek' : 'hang' });
      drawTee(p);
    }, 'heroCrash' + (shock ? 's' : 'g') + (B > 0 ? 'b' : ''));
  } else if (f < 437) {
    heroAt(2.35, 4.7, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: 'grin', look: -0.55, blink: B, seed: 7, facing: -1, headTilt: 3,
        L: { kind: 'grab', t: [150, 560] }, R: { kind: 'grab', t: [215, 560] } });
      drawTee(p);
    }, 'heroBubble' + (B > 0 ? 'b' : ''));
  } else if (f < 593) {
    const splat = f >= 495 && f < 560;
    heroAt(2.35, 4.7, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: splat ? 'shock' : 'nervous', look: -0.55, blink: B, seed: 7, facing: -1, headTilt: splat ? -6 : 7,
        L: splat ? 'cheek' : 'temple', R: splat ? 'cheek' : 'hang' });
      drawTee(p);
    }, 'heroSplat' + (splat ? 's' : 'n') + (B > 0 ? 'b' : ''));
  } else if (f < 769) {
    const pizza = f >= 695;
    heroAt(2.35, 4.7, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: pizza ? 'shock' : 'grin', look: -0.55, blink: B, seed: 7, facing: -1, headTilt: 4,
        L: { kind: 'grab', t: [150, 600] }, R: 'point' });
      drawTee(p); if (!pizza) drawTin(p, 140, 590); else drawSlice(p, 140, 580);
    }, 'heroFood' + (pizza ? 'p' : 'c') + (B > 0 ? 'b' : ''));
  } else if (f < 882) {
    // asleep inside house window area (dazed, by porch door)
    heroAt(3.2, -3.4, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: 'dazed', look: 0, blink: 1, seed: 7, facing: 1, headTilt: 10,
        L: 'hang', R: 'hang' });
      drawTee(p);
    }, 'heroSleep');
  } else if (f < 1000) {
    const take = f >= 960;
    heroAt(4.4, -2.6, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: take ? 'stern' : 'dazed', look: -0.4, blink: take ? B : Math.max(B, 0.5), seed: 7, facing: -1, headTilt: take ? 2 : 8,
        L: take ? { kind: 'grab', t: [140, 420] } : 'temple', R: 'hang' });
      drawTee(p); if (take) drawMonitor(p, 128, 400);
    }, 'heroPorch' + (take ? 't' : 'd') + (B > 0 ? 'b' : ''));
  } else if (f < 1245) {
    heroAt(3.2, -3.4, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: 'dazed', look: 0, blink: 1, seed: 7, facing: 1, headTilt: 10, L: 'hang', R: 'hang' });
      drawTee(p);
    }, 'heroSleep2');
  } else if (f < 1400) {
    heroAt(3.1, 5.2, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: 'nervous', look: -0.5, blink: B, seed: 7, facing: -1, headTilt: 8, tilt: 4,
        L: 'point', R: 'cheek' });
      drawTee(p);
    }, 'heroSkin' + (B > 0 ? 'b' : ''));
  } else if (f < 1579) {
    const shock = f < 1500;
    heroAt(5.6, 5.6, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: shock ? 'shock' : 'nervous', look: -0.65, blink: B, seed: 7, facing: -1, headTilt: shock ? -9 : 5,
        L: shock ? 'cheek' : 'temple', R: shock ? 'cheek' : 'hang' });
      drawTee(p);
    }, 'heroGiant' + (shock ? 's' : 'n') + (B > 0 ? 'b' : ''));
  } else if (f < 1930) {
    const flee = f >= 1849;
    heroAt(flee ? 6.8 : 5.6, 5.6, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: flee ? 'shock' : 'nervous', look: -0.5, blink: B, seed: 7, facing: -1, headTilt: 6,
        L: 'up', R: 'up' });
      drawTee(p);
    }, 'heroSuits' + (flee ? 'f' : 'n') + (B > 0 ? 'b' : ''));
    // agents
    const walkIn = clamp((f - 1579) / 90);
    const ax = flee ? lerp(5.2, 13, clamp((f - 1849) / 60)) : lerp(9.5, 5.2, walkIn);
    const az = flee ? lerp(7.2, 11.5, clamp((f - 1849) / 60)) : lerp(12.5, 7.2, walkIn);
    const shoes = f >= 1700 && f < 1849;
    out.push({ key: 'agent1' + (shoes ? 's' : flee ? 'f' : 'n') + (B > 0 ? 'b' : ''), x: ax, y: 0.02, z: az, s: 1.04, tint, order: 3, ground: 0.02,
      draw: (p) => { T.poseFront(p, AGENT, { expr0: flee ? 'shock' : 'stern', look: -0.5, blink: B, seed: 11, facing: flee ? 1 : -1, headTilt: shoes ? 12 : 0,
        tilt: shoes ? 6 : 0, L: flee ? 'up' : 'point', R: flee ? 'up' : 'hang' }); drawSuit(p); } });
    const bx = flee ? lerp(6.6, 15, clamp((f - 1855) / 60)) : lerp(11, 6.6, walkIn);
    const bz = flee ? lerp(8.2, 12, clamp((f - 1855) / 60)) : lerp(13, 8.2, walkIn);
    out.push({ key: 'agent2' + (flee ? 'f' : 'n') + (B > 0 ? 'b' : ''), x: bx, y: 0.02, z: bz, s: 1.04, tint, order: 3, ground: 0.02,
      draw: (p) => { T.poseFront(p, AGENT2, { expr0: flee ? 'shock' : 'stern', look: -0.5, blink: blinkAt(f, 13), seed: 13, facing: flee ? 1 : -1,
        L: flee ? 'up' : { kind: 'grab', t: [150, 600] }, R: flee ? 'up' : 'hang' }); drawSuit(p); } });
    // neighbour filming over fence
    out.push({ key: 'neighbour' + (B > 0 ? 'b' : ''), x: -9.5, y: 0.02, z: 8.6, s: 1.0, tint, order: 3, ground: 0.02,
      draw: (p) => { T.poseFront(p, N1, { expr0: 'shock', look: 0.6, blink: B, seed: 5, facing: 1,
        L: { kind: 'grab', t: [455, 470] }, R: { kind: 'grab', t: [500, 470] } }); drawPhone(p, 478, 455); } });
  } else if (f < 2092) {
    heroAt(5.2, 5.8, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: 'grin', look: 0, blink: B, seed: 7, facing: 1, headTilt: 5,
        L: 'up', R: 'point' });
      drawTee(p);
    }, 'heroComment' + (B > 0 ? 'b' : ''));
  } else if (f < 2320) {
    const rise = clamp((f - 2205) / 59);
    heroAt(lerp(5.2, 1.6, clamp((f - 2092) / 110)), lerp(5.8, 3.6, clamp((f - 2092) / 110)), 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: 'shock', look: 0, blink: B, seed: 7, facing: 1, headTilt: -8,
        L: 'up', R: 'up' });
      drawTee(p);
    }, 'heroBeam' + (B > 0 ? 'b' : ''), 0.02 + rise * 5.5);
  }
  return out;
};

export const fxAt = (f, T) => {
  const out = [];
  for (const [dx, dy, ph0] of [[0, 0, 0], [3, 1, 0.37], [-2.5, 1.7, 0.71]]) {
    const t = q(((f / 2410) + ph0) % 1, 3);
    out.push({ key: 'bird' + dx + t, draw: (p) => T.fxNote(p, 0, '#3a3f4a'),
      x: -60 + t * 130 + dx, y: 15 + dy + Math.sin(t * 6.28 * 2) * 0.9, z: -8 + dx, s: 0.07, blob: false, shadow: false, order: 5 });
  }
  // growl rings at belly
  const growl = (f >= 593 && f < 640) || (f >= 1795 && f < 1860);
  if (growl && (f % 18) < 9) {
    const big = f > 1000;
    out.push({ key: 'growl' + q(f / 18, 0), draw: (p) => T.fxRing(p, 0.5),
      x: big ? 2.4 : 0, y: big ? 1.7 : 0.55, z: big ? 5.6 : 3.3, s: big ? 0.5 : 0.16, blob: false, shadow: false, order: 5 });
  }
  // sparkles at beam
  if (f >= 2145 && f < 2270 && (f % 20) < 9) {
    out.push({ key: 'beamfx' + q(f / 20, 0), draw: (p) => T.fxNote(p, 0, '#c8f2ff'),
      x: 0.8, y: 3.5, z: 3.2, s: 0.14, blob: false, shadow: false, order: 5 });
  }
  return out;
};
