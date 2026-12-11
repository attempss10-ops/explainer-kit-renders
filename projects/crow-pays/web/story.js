// Shot plan for "Train a Crow, Get Paid?" — ONE continuous garden/street map,
// no cuts: opening box deposit (loop state) -> machine -> learning -> street
// coin hunt -> window routine -> paper notes -> flock/deckchair -> tree
// paper-tearing -> return to opening framing (visual loop-back).
// Voice Warm Pebble chip speed 112, 67.05 s, 200 words, 2012 frames.
export const FPS = 30, TOTAL = 2012, DECK = 0;
export const SHOTS = [
  { id: 'open', a: 0, b: 113 }, { id: 'machine', a: 114, b: 442 },
  { id: 'question', a: 443, b: 525 }, { id: 'learning', a: 526, b: 733 },
  { id: 'find', a: 734, b: 895 }, { id: 'window', a: 896, b: 1109 },
  { id: 'notes', a: 1110, b: 1304 }, { id: 'army', a: 1305, b: 1630 },
  { id: 'tear', a: 1631, b: 1857 }, { id: 'return', a: 1858, b: 2011 },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// ---------- light palettes (day / morning / dusk, far distance stays bright) ----------
const DAY = { az: 158, el: 56, sky: '#c4d6f2', ground: '#6f9a52', hemi: 1.25, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 70, fogFar: 700,
  skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, vig: 0.18, shadowExt: 55 };
const MORN = { ...DAY, az: 95, el: 26, sky: '#f2d9b8', sun: '#ffd9a0', sunI: 2.2, fog: '#e8dcc4', skyTop: '#5a90d8', skyHor: '#f4dcb4' };
const DUSK = { ...DAY, az: 70, el: 22, sky: '#ecd2b4', ground: '#6f8a52', hemi: 1.15, sun: '#ffc088', sunI: 2.15, fog: '#ecd4b4',
  skyTop: '#5a7cbc', skyHor: '#f4c496', sat: 1.1 };
const mixCol = (a, b, t) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, '0')).join('');
};
const mixLight = (A, B, t) => {
  const o = { ...A };
  for (const k of Object.keys(B)) o[k] = typeof B[k] === 'string' && B[k][0] === '#' ? mixCol(A[k], B[k], t) : lerp(A[k] ?? B[k], B[k], t);
  return o;
};
export const lightFor = (S, f) => {
  let L = { ...DAY };
  const m = ramp(f, 880, 930) * (1 - ramp(f, 995, 1030));       // morning window
  if (m > 0) L = mixLight(L, MORN, m);
  const d = ramp(f, 1000, 1045) * (1 - ramp(f, 1095, 1140));    // before bed dusk
  if (d > 0) L = mixLight(L, DUSK, d);
  return L;
};

// ---------- one continuous camera path (arrivals on spoken words) ----------
const OPEN = { pos: [2.85, 2.55, 6.3], look: [0.35, 1.85, 0], fov: 50 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 100, pos: [2.6, 2.5, 5.8], look: [0.2, 1.9, 0], fov: 49 },
  { f: 160, pos: [2.6, 2.5, 5.4], look: [0, 1.95, 0], fov: 49 },
  { f: 240, pos: [1.9, 2.45, 4.3], look: [0, 1.95, 0.1], fov: 48 },
  { f: 350, pos: [1.9, 2.45, 4.3], look: [0, 1.95, 0.1], fov: 48 },
  { f: 430, pos: [2.3, 2.55, 5.0], look: [0.1, 1.9, 0.1], fov: 49 },
  { f: 480, pos: [-2.8, 2.6, 5.6], look: [0.3, 1.9, 0.3], fov: 50 },
  { f: 557, pos: [-3.2, 2.5, 5.1], look: [0, 1.9, 0], fov: 49 },
  { f: 660, pos: [-3.0, 2.5, 5.3], look: [0.1, 1.9, 0.1], fov: 49 },
  { f: 710, pos: [-2.4, 2.6, 5.9], look: [0.4, 1.8, 0.4], fov: 50 },
  { f: 755, pos: [4.5, 3.4, 9.5], look: [12, 2.6, 6], fov: 52 },
  { f: 792, pos: [20.6, 2.3, 15.4], look: [24, 0.6, 11.5], fov: 50 },
  { f: 825, pos: [11, 3.6, 10.5], look: [2, 2.1, 1], fov: 52 },
  { f: 865, pos: [2.9, 2.65, 6.3], look: [0.2, 1.9, 0], fov: 50 },
  { f: 935, pos: [-2.5, 2.85, 2.6], look: [-0.5, 2.3, -3.6], fov: 50 },
  { f: 1040, pos: [-3.2, 2.9, 4.8], look: [-0.3, 2.2, -2.8], fov: 50 },
  { f: 1085, pos: [2.4, 2.5, 5.3], look: [0, 1.95, 0], fov: 49 },
  { f: 1160, pos: [2.7, 2.55, 5.5], look: [0.3, 1.95, 0.2], fov: 49 },
  { f: 1240, pos: [2.7, 2.55, 5.5], look: [0.3, 1.95, 0.2], fov: 49 },
  { f: 1290, pos: [-3.6, 4.0, 10.5], look: [2, 3.0, 2], fov: 52 },
  { f: 1360, pos: [-5.5, 4.6, 13.5], look: [0, 2.6, 0], fov: 53 },
  { f: 1440, pos: [-4.4, 2.5, 8.8], look: [-7.2, 1.3, 3.4], fov: 50 },
  { f: 1505, pos: [-4.2, 2.4, 8.8], look: [-7.2, 1.3, 3.5], fov: 50 },
  { f: 1600, pos: [-9.5, 3.6, 9.5], look: [-14.5, 1.8, 0.5], fov: 52 },
  { f: 1685, pos: [-11.4, 2.6, 6.5], look: [-15, 1.5, 0.8], fov: 50 },
  { f: 1790, pos: [-11.2, 2.4, 6.2], look: [-14.2, 1.1, 1.3], fov: 50 },
  { f: 1865, pos: [-7, 4.4, 11.5], look: [-2, 2.2, 0], fov: 53 },
  { f: 1925, ...OPEN },
  { f: 2011, ...OPEN },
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
  const focusPt = f < 734 ? [0, 1.95, 0.2] : f < 848 ? [14, 2, 6] : f < 1110 ? [-0.4, 2.2, -2]
    : f < 1305 ? [0.2, 1.95, 0.2] : f < 1631 ? [-6, 1.8, 3] : f < 1858 ? [-14.8, 1.2, 1.2] : [0.2, 1.9, 0];
  return { focus: dist(C.pos, focusPt), cinf: 3.2 };
};

// ---------- deposit cycle (opening = final, loop state) ----------
// t 0 head-up note in beak -> .18 note into slot -> .26 lid pops -> .45 grab
// peanut -> .68 eat -> .86 pick next note -> 1 head-up note (== t0 pose)
const cycState = (t) => {
  const seg = (a, b) => smooth(ramp(t, a, b));
  return {
    pitch: lerp(0, 0.85, seg(0.02, 0.18)) - lerp(0, 0.85, seg(0.26, 0.4))
      + lerp(0, 0.7, seg(0.42, 0.52)) - lerp(0, 0.7, seg(0.6, 0.72))
      + lerp(0, 0.8, seg(0.78, 0.88)) - lerp(0, 0.8, seg(0.9, 1.0)),
    carry: t < 0.2 ? 'note' : t < 0.5 ? null : t < 0.72 ? 'peanut' : t < 0.88 ? null : 'note',
    hop: Math.sin(clamp((t - 0.24) / 0.14) * Math.PI) * 0.07,
  };
};
const LID_EVENTS = [30, 409, 568, 594, 618, 648, 838, 968, 1032, 1092, 1202, 1342, 1382, 1422, 1952];
const lidAt = (f) => {
  let a = 0;
  for (const e of LID_EVENTS) {
    const d = f - e;
    if (d >= 0 && d < 62) a = Math.max(a, smooth(ramp(d, 0, 9)) * (1 - smooth(ramp(d, 38, 62))));
  }
  // opening cycle lid is driven by the same event list (f30) and final (f1952)
  return a;
};

// ---------- hero crow choreography ----------
// key: [f, x, y(feet), z, yawDeg, pitch, flap, peck, carry]
const PERCH = [0, 1.78, 0.82], TRAY = [0, 2.08, 0.18], SILL = [-0.6, 1.98, -4.5];
const CK = [
  [0, ...PERCH, -18, 0, 0, 0, 'note'],
  [114, ...PERCH, -18, 0, 0, 0, 'note'],
  [150, ...PERCH, 25, 0.25, 0, 0.4, null],
  [210, ...TRAY, 160, 0.5, 0.25, 0.8, null],
  [300, ...TRAY, 175, 0.45, 0, 0.9, null],
  [344, ...TRAY, 180, 0.8, 0, 0, null],          // beak sweep knocks coin
  [380, ...PERCH, -10, 0.1, 0.5, 0, null],        // startle hop back
  [430, ...PERCH, -15, 0.55, 0, 0, 'peanut'],
  [470, ...PERCH, 55, -0.1, 0, 0, 'coin'],        // question: coin in beak, tilt
  [526, ...PERCH, 20, 0.2, 0, 0, 'coin'],
  [560, ...PERCH, -15, 0.8, 0, 0, null],          // deposit 1
  [578, ...PERCH, -15, 0.5, 0, 0, 'peanut'],
  [592, ...PERCH, -15, 0.8, 0, 0, null],
  [610, ...PERCH, -15, 0.5, 0, 0, 'peanut'],
  [624, ...PERCH, -15, 0.8, 0, 0, null],
  [640, ...PERCH, -15, 0.55, 0, 0, 'peanut'],
  [656, ...PERCH, -15, 0.8, 0, 0, null],
  [685, ...PERCH, 40, 0.15, 0, 0.3, null],        // empty tray stare
  [725, ...PERCH, 95, -0.05, 0.2, 0, null],
  [748, 6, 4.6, 5, 95, 0, 1, 0, null],            // flight to street
  [772, 16, 4.2, 9.5, 100, 0.1, 1, 0, null],
  [792, 24, 0.06, 11.5, 150, 0.55, 0.15, 0.7, null], // lands, spots coin
  [812, 24, 0.06, 11.5, 205, 0.3, 0, 0, 'coin'],  // picks coin
  [830, 13, 4.8, 7.5, 245, 0, 1, 0, 'coin'],      // carries back
  [848, ...PERCH, -15, 0.8, 0.3, 0, null],        // drops in
  [880, ...PERCH, -15, 0.55, 0, 0, 'peanut'],
  [905, -2.5, 4.4, -1, 250, 0, 1, 0, 'coin'],     // morning flight in
  [940, ...SILL, 8, 0.05, 0.2, 0, 'coin'],        // waiting at window
  [972, ...PERCH, -15, 0.8, 0.3, 0, null],        // deposit
  [1000, ...PERCH, -15, 0.55, 0, 0, 'peanut'],
  [1018, ...SILL, 8, 0.05, 0.2, 0, 'coin'],       // before bed again
  [1040, ...PERCH, -15, 0.8, 0.3, 0, null],
  [1065, ...PERCH, 30, 0.4, 0, 0, 'peanut'],
  [1088, ...PERCH, -15, 0.75, 0, 0, null],        // slow coin
  [1125, ...PERCH, 45, 0.1, 0, 0.2, null],        // watches hero's note
  [1165, ...TRAY, 165, 0.5, 0.25, 0.4, null],     // hops to note
  [1188, ...TRAY, 180, 0.25, 0, 0, 'note'],       // picks note up
  [1208, ...PERCH, -15, 0.8, 0.3, 0, null],       // deposits note
  [1245, ...PERCH, -15, 0.5, 0, 0, 'peanut'],
  [1272, ...PERCH, 120, -0.35, 0.15, 0, null],    // caws to friends (head up)
  [1305, ...PERCH, 95, -0.2, 0.3, 0, null],
  [1360, 2.2, 3.4, 3.2, 200, 0, 1, 0, 'note'],    // joins flock circuit
  [1420, ...PERCH, -15, 0.8, 0.3, 0, null],
  [1460, -6.15, 1.02, 4.7, 35, 0.1, 0.4, 0, null], // deckchair arm
  [1620, -6.15, 1.02, 4.7, 55, 0.05, 0, 0.25, null],
  [1660, -11, 3.8, 3, 255, 0, 1, 0, null],        // flies to tree
  [1700, -14.8, 0.06, 1.35, 190, 0.5, 0.2, 0.5, null], // lands by sheet
  [1760, -14.8, 0.06, 1.35, 175, 0.85, 0, 0, 'paper'], // tearing pull
  [1825, -14.8, 0.06, 1.35, 150, 0.35, 0, 0, 'torn'],  // torn piece = note size
  [1870, -10, 4.4, 4, 105, 0, 1, 0, 'torn'],      // carries torn note back
  [1912, -2.5, 3.2, 2.2, 160, 0.05, 1, 0, 'torn'],
  [1930, ...PERCH, -18, 0, 0.25, 0, 'note'],
  [2011, ...PERCH, -18, 0, 0, 0, 'note'],
];
export const crowAt = (f) => {
  // opening + final deposit cycles override pitch/carry/hop
  let cyc = null;
  if (f <= 113) cyc = cycState(f / 113);
  else if (f >= 1930) cyc = cycState((f - 1930) / 81);
  let a = CK[0], b = CK[CK.length - 1];
  for (let i = 0; i < CK.length - 1; i++) if (f >= CK[i][0] && f <= CK[i + 1][0]) { a = CK[i]; b = CK[i + 1]; break; }
  const t = b[0] === a[0] ? 0 : smooth((f - a[0]) / (b[0] - a[0]));
  const yawA = a[4], yawB = a[4] + ((b[4] - a[4] + 540) % 360 - 180);
  const out = {
    x: lerp(a[1], b[1], t), y: lerp(a[2], b[2], t), z: lerp(a[3], b[3], t),
    yaw: lerp(yawA, yawB, t), pitch: lerp(a[5], b[5], t),
    flap: lerp(a[6], b[6], t), peck: lerp(a[7], b[7], t),
    carry: t < 0.55 ? a[8] : b[8], hop: 0,
  };
  if (cyc) { out.pitch = cyc.pitch; out.carry = cyc.carry; out.hop = cyc.hop; out.y += cyc.hop; }
  // caw head-bob while telling friends
  if (f >= 1262 && f < 1305) out.pitch += Math.sin((f - 1262) * 0.55) * 0.22 - 0.1;
  // tearing pull-back rhythm
  if (f >= 1709 && f < 1825) out.pitch += Math.sin((f - 1709) * 0.32) * 0.18;
  return out;
};

// ---------- world state ----------
export const worldAt = (f) => ({
  scene: 'crow',
  lid: lidAt(f),
  trayCoins: f < 526 ? 1 : f < 670 ? lerp(1, 0.12, ramp(f, 526, 660)) : f < 734 ? 0 : f < 1110 ? 0.35 : 0.15,
  peanutPile: f < 409 ? 0.35 : f < 670 ? lerp(0.5, 1, ramp(f, 526, 660)) : 0.8,
  bigReward: ramp(f, 1202, 1245),
  flock: ramp(f, 1290, 1360),
  notesFall: ramp(f, 1330, 1400) * (1 - ramp(f, 1560, 1640)),
  cashPile: ramp(f, 1340, 1460),
  tear: ramp(f, 1717, 1825),
  tornInTree: ramp(f, 1760, 1850),
  streetCoin: f < 812 ? 1 : 0,
  knockCoin: f >= 338 && f < 362 ? ramp(f, 338, 356) : f >= 362 ? 2 : 0, // 2 = gone into slot
  depositCoin: LID_EVENTS.some((e) => f >= e - 6 && f < e + 10) ? 1 : 0,
  morning: ramp(f, 880, 930) * (1 - ramp(f, 995, 1030)),
  dusk: ramp(f, 1000, 1045) * (1 - ramp(f, 1095, 1140)),
  windowGlow: ramp(f, 1010, 1050) * (1 - ramp(f, 1120, 1180)),
});

// ---------- cast ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
// streetwear hero: black cap, black hoodie, white tee, black cargos, black/yellow sneakers
const HERO = { jacket: '#23232a', pants: '#2e3440', boots: '#e8b13a', skin: '#f5c9a0', hair: '#241a14', cap: '#14141a', hat: 'cap' };
const N1 = { jacket: '#c96a2c', pants: '#37414f', boots: '#20262e', skin: '#c99067', hair: '#1e1714', cap: '#3f7a4a', hat: 'cap' };
const N2 = { jacket: '#3f7a4a', pants: '#e8e4da', boots: '#20262e', skin: '#ffe2c2', hair: '#5a3b2a', cap: '#2b5da8', hat: 'cap' };
const N3 = { jacket: '#7b5ac9', pants: '#2e3448', boots: '#e8e4da', skin: '#f5c9a0', hair: '#241a14' };

// in-card props (design space 600x1000)
const drawBowl = (p, cx, cy, full = 1) => {
  p.poly([[cx - 78, cy], [cx + 78, cy], [cx + 52, cy + 52], [cx - 52, cy + 52]], '#3f7a8c', 5);
  p.ell(cx, cy, 78, 16, '#5d9db0', 5);
  if (full > 0) for (let i = 0; i < 7; i++) {
    const px = cx - 48 + i * 16, py = cy - 8 - (i % 2) * 9;
    p.ell(px, py, 11, 15, '#d9a860', 3); p.ell(px, py + 13, 9, 11, '#c9974e', 3);
  }
};
const drawNote = (p, cx, cy, w = 150, rot = -0.12) => {
  const c = Math.cos(rot), s = Math.sin(rot), h = w * 0.43;
  const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
    .map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
  p.poly(pts, '#7fae5a', 5);
  p.ell(cx, cy, w * 0.16, h * 0.3, '#a8c98a', 3);
  p.dot(cx - w * 0.36, cy, 7, '#5d8a42'); p.dot(cx + w * 0.36, cy, 7, '#5d8a42');
};
const drawCoin = (p, cx, cy, r = 30) => { p.ell(cx, cy, r, r, '#e8b13a', 5); p.ell(cx, cy, r * 0.68, r * 0.68, '#f4cd6a', 3); };
const drawTray = (p, cx, cy, coins = 0) => {
  p.poly([[cx - 95, cy], [cx + 95, cy], [cx + 72, cy + 34], [cx - 72, cy + 34]], '#8a5a34', 5);
  for (let i = 0; i < coins; i++) drawCoin(p, cx - 55 + i * 34, cy - 8 - (i % 2) * 8, 17);
};
const drawDeckchair = (p) => {
  // striped sling + wooden X frame, behind the seated hero
  for (let i = 0; i < 6; i++) {
    const t0 = i / 6, t1 = (i + 1) / 6;
    const P = (t) => [150 + t * 300, 430 + Math.sin(t * Math.PI * 0.62) * 330];
    const [x0, y0] = P(t0), [x1, y1] = P(t1);
    p.poly([[x0, y0], [x1, y1], [x1, y1 + 120], [x0, y0 + 120]], i % 2 ? '#e8e4da' : '#c0303a', 4);
  }
  p.stroke([[150, 430], [470, 950]], 17, '#8a5a34');
  p.stroke([[455, 720], [175, 960]], 17, '#6a4526');
  p.stroke([[150, 430], [455, 720]], 13, '#8a5a34');
};
const drawSunglasses = (p, cx, cy) => {
  p.ell(cx - 52, cy, 46, 34, '#14141a', 4); p.ell(cx + 52, cy, 46, 34, '#14141a', 4);
  p.stroke([[cx - 14, cy - 8], [cx + 14, cy - 8]], 9, '#14141a');
  p.stroke([[cx - 96, cy - 6], [cx - 128, cy - 20]], 8, '#14141a');
  p.stroke([[cx + 96, cy - 6], [cx + 128, cy - 20]], 8, '#14141a');
};
const drawDrink = (p, cx, cy) => {
  p.poly([[cx - 30, cy], [cx + 30, cy], [cx + 22, cy + 74], [cx - 22, cy + 74]], '#f2a03c', 4);
  p.stroke([[cx + 8, cy], [cx + 34, cy - 58]], 8, '#c0303a');
  p.ell(cx, cy, 30, 8, '#ffd9a0', 3);
};

const drawTee = (p, sit = false) => {
  const y0 = sit ? 545 : 505;
  p.poly([[270, y0], [330, y0], [338, y0 + 128], [262, y0 + 128]], '#f2ede2', 4);
  p.stroke([[258, y0 + 18], [252, y0 + 150]], 9, '#e8b13a');
  p.stroke([[342, y0 + 18], [348, y0 + 150]], 9, '#e8b13a');
  if (!sit) p.poly([[282, 262], [282, 238], [294, 252], [300, 232], [306, 252], [318, 238], [318, 262]], '#e8b13a', 3);
};
export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';
  // ambient neighbours on the pavement (world in motion)
  out.push(...T.crowdWalk(3, { f, f0: 0, from: [-34, 11.6], to: [42, 11.6], speed: 0.85, zSpread: 0.5, head: 0.2 + (f % 900) / 3600, outfits: [N1, N2, N3], props: [null, 'bag', null], groundY: 0.05, tint }));
  out.push(...T.crowdWalk(2, { f, f0: 400, from: [42, 10.6], to: [-34, 10.6], speed: 0.75, zSpread: 0.5, head: 0.6 + (f % 900) / 3600, outfits: [N2, N3], props: [null, null], groundY: 0.05, tint }));

  const heroAt = (x, z, s, draw, key) => out.push({ key, draw, x, y: 0.02, z, s, tint, order: 3, ground: 0.02 });
  const B = blinkAt(f, 7);

  if (f < 114 || f >= 1900) {
    // opening / loop-back: identical hero state (grin, peanut bowl in both hands)
    const bb = f < 114 ? B : blinkAt(0, 7);
    heroAt(1.75, 0.95, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: 'grin', look: -0.55, blink: bb, seed: 7, facing: -1, headTilt: 5,
        L: { kind: 'grab', t: [408, 648] }, R: { kind: 'grab', t: [512, 648] } });
      drawTee(p); drawBowl(p, 460, 640, 1);
    }, 'heroOpen' + (bb > 0 ? 'b' : ''));
  } else if (f < 443) {
    const pointing = f < 240, shock = f >= 392 && f < 430;
    heroAt(2.55, 1.35, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: shock ? 'shock' : pointing ? 'grin' : 'smile', look: -0.55, blink: B, seed: 7, facing: -1,
        headTilt: shock ? -5 : 4, tilt: shock ? -4 : 0,
        L: pointing ? 'point' : { kind: 'grab', t: [408, 648] },
        R: shock ? 'cheek' : { kind: 'grab', t: [512, 648] } });
      if (!pointing) drawTee(p); drawBowl(p, 460, 640, 1);
    }, 'heroMach' + (pointing ? 'p' : shock ? 's' : 'n') + (B > 0 ? 'b' : ''));
  } else if (f < 526) {
    heroAt(2.35, 1.25, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: 'nervous', look: -0.4, blink: B, seed: 7, facing: -1, headTilt: 7,
        L: 'temple', R: { kind: 'grab', t: [512, 648] } });
      drawTee(p); drawBowl(p, 500, 640, 1);
    }, 'heroQ' + (B > 0 ? 'b' : ''));
  } else if (f < 670) {
    const counting = f >= 607;
    heroAt(1.75, 0.95, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: 'laugh', look: -0.55, blink: B, seed: 7, facing: -1, headTilt: -3,
        L: counting ? 'point' : { kind: 'grab', t: [408, 648] },
        R: { kind: 'grab', t: [512, 648] } });
      drawTee(p); drawBowl(p, 460, 640, 1);
    }, 'heroLearn' + (counting ? 'c' : 'n') + (B > 0 ? 'b' : ''));
  } else if (f < 734) {
    heroAt(1.75, 0.95, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: 'stern', look: -0.5, blink: B, seed: 7, facing: -1, headTilt: 3,
        L: { kind: 'grab', t: [330, 620] }, R: { kind: 'grab', t: [545, 620] } });
      drawTee(p); drawTray(p, 438, 612, 0); // empty tray: no more coins
    }, 'heroStop' + (B > 0 ? 'b' : ''));
  } else if (f < 896) {
    const back = f >= 823;
    heroAt(1.75, 0.95, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: back ? 'laugh' : 'shock', look: back ? -0.5 : 0.75, blink: B, seed: 7, facing: back ? -1 : 1,
        headTilt: back ? -4 : -7, tilt: back ? 0 : 3,
        L: back ? { kind: 'grab', t: [408, 648] } : 'point',
        R: { kind: 'grab', t: [512, 648] } });
      drawTee(p); drawBowl(p, 460, 640, 1);
    }, 'heroFind' + (back ? 'b' : 'w') + (B > 0 ? 'b' : ''));
  } else if (f < 1110) {
    const bed = f >= 1010, slow = f >= 1059;
    heroAt(1.05, -2.7, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: slow ? 'stern' : bed ? 'dazed' : 'grin', look: -0.45, blink: bed ? Math.max(B, 0.5) : B, seed: 7, facing: -1,
        headTilt: bed ? 9 : 4,
        L: slow ? 'point' : { kind: 'grab', t: [408, 648] },
        R: { kind: 'grab', t: [512, 648] } });
      drawTee(p); drawBowl(p, 460, 640, 1);
    }, 'heroWin' + (slow ? 's' : bed ? 'd' : 'm') + (B > 0 ? 'b' : ''));
  } else if (f < 1305) {
    const teaching = f < 1188, reward = f >= 1202;
    heroAt(1.75, 0.95, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: reward ? 'laugh' : 'grin', look: -0.55, blink: B, seed: 7, facing: -1, headTilt: teaching ? -4 : 3,
        L: teaching ? { kind: 'grab', t: [150, 470] } : { kind: 'grab', t: [408, 648] },
        R: teaching ? 'point' : { kind: 'grab', t: [512, 648] } });
      drawTee(p); if (teaching) drawNote(p, 168, 452, 190);
      else drawTee(p); drawBowl(p, 460, 640, 1);
    }, 'heroNote' + (teaching ? 't' : reward ? 'r' : 'n') + (B > 0 ? 'b' : ''));
  } else if (f < 1468) {
    // deckchair, sunglasses, drink — never work again
    heroAt(-7.5, 3.55, 1.05, (p) => {
      drawDeckchair(p);
      T.poseFront(p, HERO, { expr0: 'laugh', look: 0.2, blink: 0, seed: 7, facing: 1, headTilt: -6,
        sit: { seatY: 760, face: 1 },
        L: 'lap', R: { kind: 'grab', t: [512, 600] } });
      drawTee(p, true); drawSunglasses(p, 300, 356);
      drawDrink(p, 518, 596);
    }, 'heroDeck');
  } else if (f < 1631) {
    const shrug = f >= 1504 && f < 1564;
    heroAt(-7.5, 3.55, 1.05, (p) => {
      drawDeckchair(p);
      T.poseFront(p, HERO, { expr0: shrug ? 'nervous' : 'grin', look: 0, blink: B, seed: 7, facing: 1, headTilt: shrug ? 8 : 0,
        sit: { seatY: 760, face: 1 },
        L: shrug ? 'up' : 'point', R: shrug ? 'up' : { kind: 'grab', t: [512, 600] } });
      drawTee(p, true); if (!shrug) drawDrink(p, 518, 596);
    }, 'heroComment' + (shrug ? 's' : 'p') + (B > 0 ? 'b' : ''));
  } else if (f < 1900) {
    const shock = f >= 1741;
    heroAt(-13.05, 3.05, 1.02, (p) => {
      T.poseFront(p, HERO, { expr0: shock ? 'shock' : 'nervous', look: -0.6, blink: B, seed: 7, facing: -1,
        headTilt: shock ? -6 : 6, tilt: shock ? -4 : 2,
        L: shock ? 'cheek' : 'point', R: shock ? 'cheek' : 'hang' }); drawTee(p);
    }, 'heroTear' + (shock ? 's' : 'n') + (B > 0 ? 'b' : ''));
  }
  return out;
};

export const fxAt = (f, T) => {
  const out = [];
  // ambient birds (periodic in 2011 so loop-back matches)
  for (const [dx, dy, ph0] of [[0, 0, 0], [3, 1, 0.37], [-2.5, 1.7, 0.71]]) {
    const t = q(((f / 2011) + ph0) % 1, 3);
    out.push({ key: 'bird' + dx + t, draw: (p) => T.fxNote(p, 0, '#3a3f4a'),
      x: -60 + t * 130 + dx, y: 15 + dy + Math.sin(t * 6.28 * 2) * 0.9, z: -8 + dx, s: 0.07, blob: false, shadow: false, order: 5 });
  }
  // sparkle on the street coin before it is picked up
  if (f >= 734 && f < 812 && (f % 24) < 9) {
    out.push({ key: 'spark' + q(f / 24, 0), draw: (p) => T.fxNote(p, 0, '#fff6c8'),
      x: 24, y: 0.55, z: 11.5, s: 0.1, blob: false, shadow: false, order: 5 });
  }
  // cash sparkles around the deckchair during the army beat
  if (f >= 1340 && f < 1468 && (f % 30) < 9) {
    out.push({ key: 'cash' + q(f / 30, 0), draw: (p) => T.fxNote(p, 0, '#c8e8a8'),
      x: -6.2, y: 1.6, z: 4.6, s: 0.1, blob: false, shadow: false, order: 5 });
  }
  return out;
};
