// Shot plan for "Why a Half-Full Tanker Is the Dangerous One" — ONE continuous
// road world, no cuts: intersection (loop state) -> brim/outage -> half-full
// surge shove -> depot bulkheads -> baffles -> signed curve -> dairy milk
// tanker -> return to opening framing. NO subscribe phrase/visual (user
// override 2026-12-12). Voice Warm Pebble chip 112, 69.26s, 209 words.
export const FPS = 30, TOTAL = 2078, DECK = 0;
export const SHOTS = [
  { id: 'open', a: 0, b: 244 }, { id: 'brim', a: 245, b: 514 },
  { id: 'run', a: 515, b: 632 }, { id: 'surge', a: 633, b: 904 },
  { id: 'bulk', a: 905, b: 1121 }, { id: 'baffle', a: 1122, b: 1323 },
  { id: 'curve', a: 1324, b: 1603 }, { id: 'milk', a: 1604, b: 1969 },
  { id: 'return', a: 1970, b: 2077 },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
// keyframe track: [[f, v], ...] smooth interp
const track = (keys, f) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) if (f <= keys[i + 1][0]) {
    const t = smooth((f - keys[i][0]) / (keys[i + 1][0] - keys[i][0]));
    return lerp(keys[i][1], keys[i + 1][1], t);
  }
  return keys[keys.length - 1][1];
};

const DAY = { az: 150, el: 54, sky: '#c4d6f2', ground: '#6f9a52', hemi: 1.25, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 80, fogFar: 750,
  skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, vig: 0.18, shadowExt: 42 };
export const lightFor = () => ({ ...DAY });

// ---------- camera: one continuous path, arrivals on spoken words ----------
const OPEN = { pos: [9.5, 4.4, 21.5], look: [-1.0, 1.9, 0], fov: 50 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 132, pos: [8.0, 4.2, 20.0], look: [-0.5, 1.9, 0], fov: 50 },
  { f: 187, pos: [6.5, 3.6, 14.5], look: [1.8, 2.1, 0], fov: 49 },
  { f: 256, pos: [2.5, 3.8, 16.0], look: [-2.0, 2.2, 0], fov: 49 },
  { f: 393, pos: [2.0, 4.0, 15.5], look: [-2.0, 2.4, 0], fov: 49 },
  { f: 514, pos: [2.5, 3.8, 16.0], look: [-1.5, 2.3, 0], fov: 49 },
  { f: 622, pos: [3.5, 4.0, 18.5], look: [-0.5, 1.9, 0], fov: 50 },
  { f: 700, pos: [10.5, 4.2, 19.5], look: [3.0, 1.9, 0], fov: 50 },
  { f: 812, pos: [12.5, 4.6, 20.5], look: [6.0, 1.8, 0], fov: 50 },
  { f: 904, pos: [14.5, 5.2, 21.5], look: [8.0, 1.7, 0], fov: 51 },
  { f: 996, pos: [59.0, 4.4, 19.0], look: [52.0, 2.0, 0], fov: 50 },
  { f: 1121, pos: [57.5, 4.0, 17.5], look: [52.0, 2.0, 0], fov: 49 },
  { f: 1210, pos: [56.0, 3.8, 15.5], look: [51.0, 2.1, 0], fov: 49 },
  { f: 1323, pos: [58.0, 4.2, 18.0], look: [52.0, 1.9, 0], fov: 50 },
  { f: 1408, pos: [105.0, 5.0, 22.0], look: [99.0, 1.9, 3.0], fov: 50 },
  { f: 1515, pos: [109.0, 4.6, 20.5], look: [103.0, 1.9, 4.0], fov: 50 },
  { f: 1603, pos: [113.0, 5.2, 22.5], look: [106.0, 1.8, 5.0], fov: 51 },
  { f: 1659, pos: [153.0, 4.8, 21.0], look: [146.0, 1.9, 6.0], fov: 50 },
  { f: 1801, pos: [150.0, 4.0, 17.0], look: [144.0, 2.1, 6.0], fov: 49 },
  { f: 1900, pos: [157.0, 5.0, 22.0], look: [150.0, 1.8, 6.0], fov: 50 },
  { f: 1969, pos: [159.0, 5.4, 23.0], look: [152.0, 1.8, 6.0], fov: 51 },
  { f: 2030, pos: [70.0, 10.0, 30.0], look: [30.0, 1.5, 2.0], fov: 52 },
  { f: 2077, ...OPEN },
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
  const focusPt = f < 905 ? [0, 2, 0] : f < 1324 ? [52, 2.1, 0] : f < 1604 ? [102, 2, 4] : f < 1970 ? [147, 2, 6] : [0, 2, 0];
  return { focus: dist(C.pos, focusPt), cinf: 2.6 };
};

// road centre z as function of x (S-bend at curve station)
export const roadZ = (x) => 6 * smooth(clamp((x - 88) / 34));
export const roadYaw = (x) => Math.atan2(roadZ(x + 3) - roadZ(x - 3), 6) * 180 / Math.PI;

// ---------- hero truck choreography ----------
const TRUCK_X = [[0, -2], [620, -2], [652, 1.5], [700, 5.6], [760, 6.4], [776, 6.4],
  [880, 8.8], [920, 8.8], [996, 52], [1323, 52], [1408, 99], [1515, 104], [1603, 110],
  [1969, 110], [2077, -2]];
const LEVEL = [[0, 0.5], [256, 0.5], [340, 0.97], [405, 0.97], [490, 0.86], [530, 0.86],
  [600, 0.5], [904, 0.5], [996, 0.55], [1969, 0.55], [2077, 0.5]];
export const worldAt = (f) => {
  const truckX = track(TRUCK_X, f);
  const level = track(LEVEL, f); // returns to opening half-full for loop-back
  // liquid wave behaviour per beat
  let waveAmp = 0.05, crestX = -9, crestAmp = 0, compSlosh = 0, jets = 0, lateral = 0;
  if (f < 245) waveAmp = 0.07;
  if (f >= 530 && f < 633) { waveAmp = 0.16; crestX = lerp(-3.2, 3.2, ramp(f, 560, 622)); crestAmp = 0.35 * Math.sin(ramp(f, 545, 633) * Math.PI); }
  if (f >= 633 && f < 820) { // surge crest runs to front wall, slams f776
    const t = ramp(f, 694, 776);
    crestX = lerp(-3.4, 3.45, t * t); crestAmp = 0.25 + 0.75 * t; waveAmp = 0.1;
    if (f >= 776) { crestAmp = Math.max(0, 1 - (f - 776) / 30); crestX = 3.45; }
  }
  if (f >= 820 && f < 905) { waveAmp = 0.14 * (1 - ramp(f, 820, 905)); crestX = lerp(3.2, -1, ramp(f, 820, 880)); crestAmp = 0.3 * (1 - ramp(f, 820, 905)); }
  if (f >= 1033 && f < 1134) compSlosh = ramp(f, 1033, 1063) * (1 - ramp(f, 1104, 1134));
  if (f >= 1223 && f < 1324) { // wave forced through holes, dies
    const t = ramp(f, 1223, 1282);
    crestX = lerp(-3.2, 2.6, t); crestAmp = 0.8 * (1 - ramp(f, 1248, 1323));
    jets = Math.sin(ramp(f, 1240, 1323) * Math.PI); waveAmp = 0.12 * (1 - ramp(f, 1261, 1323));
  }
  if (f >= 1338 && f < 1604) lateral = ramp(f, 1408, 1497) * (1 - ramp(f, 1529, 1603) * 0.75);
  const walls = ramp(f, 946, 1001) * (1 - ramp(f, 1970, 2040));
  const holes = ramp(f, 1146, 1192) * (1 - ramp(f, 1970, 2040));
  const spill = ramp(f, 374, 393) * (1 - ramp(f, 405, 441));
  const heat = ramp(f, 320, 360) * (1 - ramp(f, 393, 441));
  const brake = (f >= 652 && f < 905) || (f >= 1408 && f < 1604) ? 1 : 0;
  const noseDive = ramp(f, 652, 680) * (1 - ramp(f, 760, 820)) * 0.035
    + ramp(f, 776, 790) * (1 - ramp(f, 850, 904)) * 0.02;
  const roll = lateral * 0.21; // body roll on curve (rad, toward camera side)
  // cross traffic car: drives -z through intersection, brakes at shove
  const crossT = clamp((f - 700) / 260);
  const crossZ = f < 700 ? 34 : lerp(34, 7.5, smooth(crossT)) ;
  // milk tanker
  const milkX = track([[0, 138], [1603, 138], [1814, 142], [1864, 148], [1969, 156], [2077, 156]], f);
  let milkCrestX = -9, milkCrestAmp = 0, milkWave = 0.05;
  if (f >= 1814 && f < 1970) {
    const t = ramp(f, 1864, 1937);
    milkCrestX = lerp(-3.2, 3.1, t); milkCrestAmp = 0.75 * Math.sin(ramp(f, 1864, 1969) * Math.PI);
    milkWave = 0.12;
  }
  return {
    scene: 'tanker', truckX, truckZ: roadZ(truckX), truckYaw: roadYaw(truckX),
    level, waveAmp, crestX, crestAmp, compSlosh, jets, lateral, walls, holes,
    spill, heat, brake, noseDive, roll,
    lightRed: f >= 600 && f < 920 ? 1 : 0,
    crossZ, crossBrake: f >= 820 && f < 960 ? 1 : 0,
    labelOutage: ramp(f, 469, 490) * (1 - ramp(f, 545, 575)),
    labelBulk: ramp(f, 990, 1010) * (1 - ramp(f, 1087, 1121)),
    labelBaffle: ramp(f, 1180, 1200) * (1 - ramp(f, 1282, 1323)),
    labelNoBaffle: ramp(f, 1686, 1706) * (1 - ramp(f, 1788, 1827)),
    workers: ramp(f, 920, 960) * (1 - ramp(f, 1290, 1340)),
    drill: ramp(f, 1135, 1152) * (1 - ramp(f, 1192, 1223)),
    milkX, milkZ: roadZ(milkX), milkLevel: 0.55, milkCrestX, milkCrestAmp, milkWave,
    milkBrake: f >= 1864 && f < 1970 ? 1 : 0,
    ghost: ramp(f, 1741, 1768) * (1 - ramp(f, 1795, 1839)),
    rot: ramp(f, 1761, 1795),
    impact: f >= 770 && f < 806 ? 1 - (f - 770) / 36 : 0,
  };
};

// ---------- cast ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
// streetwear: black cap, black hoodie yellow lining, white tee, cargos, black/yellow sneakers
const HERO = { jacket: '#23232a', pants: '#2e3440', boots: '#e8b13a', skin: '#f5c9a0', hair: '#241a14', cap: '#14141a', hat: 'cap' };
const MILK = { jacket: '#2b5da8', pants: '#37414f', boots: '#20262e', skin: '#c99067', hair: '#1e1714', cap: '#e8e4da', hat: 'cap' };
const W1 = { jacket: '#e07a1e', pants: '#37414f', boots: '#20262e', skin: '#ffe2c2', hair: '#5a3b2a', cap: '#e8b13a', hat: 'cap' };
const W2 = { jacket: '#3f7a4a', pants: '#2e3448', boots: '#e8e4da', skin: '#f5c9a0', hair: '#241a14', cap: '#c0303a', hat: 'cap' };
const N1 = { jacket: '#c96a2c', pants: '#37414f', boots: '#20262e', skin: '#c99067', hair: '#1e1714', cap: '#3f7a4a', hat: 'cap' };
const N2 = { jacket: '#7b5ac9', pants: '#2e3448', boots: '#e8e4da', skin: '#ffe2c2', hair: '#5a3b2a', cap: '#2b5da8', hat: 'cap' };

const drawWheel = (p, cx, cy, r = 95) => {
  p.ell(cx, cy, r, r, null, 16); p.ell(cx, cy, r * 0.3, r * 0.3, '#2c2c34', 5);
  p.stroke([[cx - r * 0.92, cy + r * 0.25], [cx + r * 0.92, cy + r * 0.25]], 13, '#2c2c34');
  p.stroke([[cx, cy + r * 0.3], [cx, cy + r * 0.95]], 13, '#2c2c34');
};
const drawTee = (p) => {
  p.poly([[270, 505], [330, 505], [338, 633], [262, 633]], '#f2ede2', 4);
  p.stroke([[258, 523], [252, 655]], 9, '#e8b13a');
  p.stroke([[342, 523], [348, 655]], 9, '#e8b13a');
};
const drawDrill = (p, cx, cy, judder = 0) => {
  const j = judder * 4;
  p.poly([[cx - 70, cy - 26 + j], [cx + 30, cy - 26 - j], [cx + 30, cy + 26 + j], [cx - 70, cy + 26 - j]], '#c0303a', 5);
  p.poly([[cx + 30, cy - 10], [cx + 120, cy], [cx + 30, cy + 10]], '#c8ccd4', 4);
  p.poly([[cx - 55, cy + 26], [cx - 15, cy + 26], [cx - 22, cy + 95], [cx - 48, cy + 95]], '#2c2c34', 4);
};
const drawCan = (p, cx, cy) => {
  p.poly([[cx - 42, cy], [cx + 42, cy], [cx + 36, cy + 110], [cx - 36, cy + 110]], '#c8ccd4', 5);
  p.ell(cx, cy, 42, 13, '#e8ecf2', 4);
  p.stroke([[cx - 42, cy + 28], [cx + 42, cy + 28]], 8, '#2b5da8');
};

export const actorsAt = (f, T) => {
  const out = [];
  const S = worldAt(f);
  const tint = '#ffffff';
  // ambient pedestrians on pavements (periodic-ish, world in motion)
  out.push(...T.crowdWalk(3, { f, f0: 0, from: [-40, 6.2], to: [60, 6.2], speed: 0.8, zSpread: 0.5, head: 0.2, outfits: [N1, N2, W2], props: [null, 'bag', null], groundY: 0.05, tint }));
  out.push(...T.crowdWalk(2, { f, f0: 300, from: [80, -6.2], to: [-30, -6.2], speed: 0.7, zSpread: 0.5, head: 0.6, outfits: [N2, N1], props: [null, null], groundY: 0.05, tint }));
  const B = blinkAt(f, 7);
  // ---- hero driver in cab (card at cab side, seated, hands on wheel) ----
  let expr = 'grin', look = 0.5, L = { kind: 'grab', t: [408, 648] }, R = { kind: 'grab', t: [512, 648] }, tilt = 0, headTilt = 3, wheel = true;
  if (f >= 147 && f < 245) { expr = 'nervous'; look = 0; L = 'up'; R = f >= 218 ? 'point' : 'up'; headTilt = 7; wheel = false; }
  else if (f >= 340 && f < 441) { expr = 'shock'; look = -0.6; L = 'cheek'; headTilt = -6; }
  else if (f >= 441 && f < 530) { expr = 'grin'; look = -0.5; L = 'point'; }
  else if (f >= 530 && f < 633) { expr = 'nervous'; look = -0.45; headTilt = 6; }
  else if (f >= 633 && f < 776) { expr = 'stern'; look = 0.65; tilt = 3; }
  else if (f >= 776 && f < 905) { expr = 'shock'; look = 0.7; tilt = 6; L = 'cheek'; headTilt = -7; }
  else if (f >= 905 && f < 1134) { expr = f >= 1033 ? 'nervous' : 'grin'; look = -0.5; L = f >= 1033 ? 'up' : 'point'; R = f >= 1033 ? 'up' : R; wheel = f < 1033; }
  else if (f >= 1134 && f < 1324) { expr = f >= 1282 ? 'laugh' : 'grin'; look = -0.5; }
  else if (f >= 1324 && f < 1461) { expr = 'stern'; look = 0.6; tilt = -4; }
  else if (f >= 1461 && f < 1529) { expr = 'shock'; look = 0.6; tilt = -7; headTilt = -6; }
  else if (f >= 1529 && f < 1604) { expr = 'stern'; look = 0.55; tilt = -2; }
  else if (f >= 1604 && f < 1970) { expr = 'smile'; look = 0.4; }
  else if (f >= 1970) { expr = 'grin'; look = 0; R = 'point'; wheel = false; }
  if (f < 147 || f >= 2070) { expr = 'grin'; look = 0.5; L = { kind: 'grab', t: [408, 648] }; R = { kind: 'grab', t: [512, 648] }; tilt = 0; headTilt = 3; wheel = true; }
  const bb = (f < 147 || f >= 2070) ? blinkAt(0, 7) : B;
  out.push({ key: 'driver' + expr + (wheel ? 'w' : '') + (bb > 0 ? 'b' : '') + Math.round(tilt),
    draw: (p) => { T.poseFront(p, HERO, { expr0: expr, look, blink: bb, seed: 7, facing: 1, headTilt, tilt, sit: { seatY: 760, face: 1 }, L, R }); drawTee(p); if (wheel) drawWheel(p, 460, 640); },
    x: S.truckX + 4.35, y: 0.92, z: S.truckZ + 0.98, s: 0.82, tint, order: 3, ground: 0.02, blob: false });
  // ---- depot workers ----
  if (S.workers > 0.03) {
    const drilling = S.drill > 0.03;
    out.push({ key: 'worker1' + (drilling ? 'd' + Math.floor(f / 3) % 2 : 'p'),
      draw: (p) => { T.poseFront(p, W1, { expr0: drilling ? 'stern' : 'grin', look: 0.5, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: drilling ? 8 : 2,
        L: drilling ? { kind: 'grab', t: [430, 600] } : 'point', R: drilling ? { kind: 'grab', t: [500, 600] } : 'thumb' });
        if (drilling) drawDrill(p, 470, 585, Math.sin(f * 2.2)); },
      x: 49.2, y: 0.02, z: 4.1, s: 1.18, tint, order: 3, ground: 0.02 });
    out.push({ key: 'worker2' + (f >= 1033 && f < 1134 ? 's' : 'n'),
      draw: (p) => { T.poseFront(p, W2, { expr0: f >= 1033 && f < 1134 ? 'nervous' : 'grin', look: -0.4, blink: blinkAt(f, 5), seed: 5, facing: -1, headTilt: 4,
        L: f >= 1033 && f < 1134 ? 'up' : 'point', R: f >= 1033 && f < 1134 ? 'up' : 'hang' }); },
      x: 55.6, y: 0.02, z: 4.2, s: 1.18, tint, order: 3, ground: 0.02 });
  }
  // ---- milk driver + dairy worker ----
  if (f >= 1560) {
    const braking = S.milkBrake > 0;
    out.push({ key: 'milkdriver' + (braking ? 'b' : f >= 1740 && f < 1814 ? 'r' : 'w'),
      draw: (p) => { T.poseFront(p, MILK, { expr0: braking ? 'stern' : 'grin', look: braking ? 0.65 : 0.1, blink: blinkAt(f, 9), seed: 9, facing: 1,
        headTilt: f >= 1740 && f < 1814 ? Math.sin(f * 0.35) * 9 : 3, tilt: braking ? 3 : 0, sit: { seatY: 760, face: 1 },
        L: braking ? { kind: 'grab', t: [408, 648] } : 'wave', R: { kind: 'grab', t: [512, 648] } }); drawWheel(p, 460, 640); },
      x: S.milkX + 4.35, y: 0.92, z: S.milkZ + 0.98, s: 0.82, tint, order: 3, ground: 0.02, blob: false });
    out.push({ key: 'dairyworker',
      draw: (p) => { T.poseFront(p, W2, { expr0: 'grin', look: 0.3, blink: blinkAt(f, 11), seed: 11, facing: 1, headTilt: 3,
        L: { kind: 'grab', t: [400, 660] }, R: 'wave' }); drawCan(p, 405, 655); },
      x: 141.5, y: 0.02, z: 12.5, s: 1.0, tint, order: 3, ground: 0.02 });
  }
  return out;
};

export const fxAt = (f, T) => {
  const out = [];
  const S = worldAt(f);
  // ambient birds periodic in TOTAL (loop-back match)
  for (const [dx, dy, ph0] of [[0, 0, 0], [3, 1, 0.37], [-2.5, 1.7, 0.71]]) {
    const t = q(((f / TOTAL) + ph0) % 1, 3);
    out.push({ key: 'bird' + dx + t, draw: (p) => T.fxNote(p, 0, '#3a3f4a'),
      x: -40 + t * 230 + dx, y: 16 + dy + Math.sin(t * 6.28 * 2) * 0.9, z: -10 + dx, s: 0.07, blob: false, shadow: false, order: 5 });
  }
  // impact burst at slam f776
  if (S.impact > 0.05) {
    out.push({ key: 'slam' + Math.floor(f / 4), draw: (p) => T.fxBurst(p, 1 - S.impact, '#ffd23c', 12, 60, 260),
      x: S.truckX + 3.6, y: 2.3, z: S.truckZ + 1.5, s: 0.55, blob: false, shadow: false, order: 6 });
  }
  // heat shimmer marks above tank on hot day
  if (S.heat > 0.1 && (f % 20) < 10) {
    out.push({ key: 'heat' + Math.floor(f / 20), draw: (p) => T.fxNote(p, 1, '#e07a1e'),
      x: S.truckX - 2.5, y: 4.3, z: S.truckZ + 0.5, s: 0.16, blob: false, shadow: false, order: 5 });
  }
  // drill sparks
  if (S.drill > 0.1 && (f % 12) < 6) {
    out.push({ key: 'spark' + Math.floor(f / 12), draw: (p) => T.fxBurst(p, 0.4, '#ffb03c', 8, 30, 150),
      x: 50.6, y: 2.0, z: 1.6, s: 0.3, blob: false, shadow: false, order: 6 });
  }
  // horn note from cross car at shove
  if (f >= 830 && f < 920 && (f % 26) < 13) {
    out.push({ key: 'horn' + Math.floor(f / 26), draw: (p) => T.fxNote(p, 0, '#c0303a'),
      x: 14, y: 2.2, z: S.crossZ, s: 0.14, blob: false, shadow: false, order: 5 });
  }
  return out;
};
