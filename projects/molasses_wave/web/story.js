// Shot plan for "The Day a 35-MPH Wave of Syrup Destroyed a City".
// ONE continuous 1919 Boston street, no cuts: a single global camera key list
// travels tank -> burst -> wave wall -> elevated railway -> houses -> trapping
// pool -> breakfast table -> opening framing (visual loop-back).
// Voice: Warm Pebble avocado_v2:chip speed 112, 52.68 s, 132 words (work/words.json, vosk-mapped).
// Script built exactly as written (Vishesh, 2026-12-04).
export const FPS = 30, TOTAL = 1580, DECK = 6;
export const SHOTS = [
  { id: 'hook', a: 0, b: 281, light: 'day' },
  { id: 'setup', a: 282, b: 607, light: 'day' },
  { id: 'wall', a: 608, b: 882, light: 'day' },
  { id: 'tracks', a: 883, b: 982, light: 'day' },
  { id: 'trap', a: 983, b: 1286, light: 'day' },
  { id: 'payoff', a: 1287, b: 1579, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
// piecewise value through [frame, value] keys with smooth easing
const track = (f, keys) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) if (f <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], smooth((f - keys[i][0]) / (keys[i + 1][0] - keys[i][0])));
  return keys[keys.length - 1][1];
};

// ---------- light: one sunny January midday world, far distance bright ----------
export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 55, fogFar: 720,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 42 },
};
export const lightFor = () => ({ ...LIGHTS.day });

// ---------- one continuous camera path (arrivals on spoken words) ----------
const OPEN = { pos: [-24, 8, 15], look: [-66, 6, -16], fov: 54 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 63, pos: [-26, 7, 14], look: [-56, 5, -12], fov: 53 },
  { f: 150, pos: [-20, 5.5, 13], look: [-34, 4, -8], fov: 51 },
  { f: 246, pos: [-10, 5, 12], look: [-19, 3.5, -13], fov: 50 },
  { f: 282, pos: [-18, 5.5, 13], look: [-44, 5, -13], fov: 51 },
  { f: 371, pos: [-36, 3.4, 12], look: [-64, 4.2, -15], fov: 51 },
  { f: 490, pos: [-28, 3.4, 13], look: [-62, 4.2, -15], fov: 50 },
  { f: 575, pos: [-30, 4, 12], look: [-56, 5, -13], fov: 50 },
  { f: 632, pos: [-10, 3.6, 13], look: [-24, 2.8, 2], fov: 48 },
  { f: 716, pos: [-8, 4.5, 13], look: [-16, 3.5, -4], fov: 49 },
  { f: 783, pos: [6, 4.5, 13], look: [1, 4.5, -10], fov: 49 },
  { f: 843, pos: [-6, 6, 16], look: [3, 5, -11], fov: 52 },
  { f: 890, pos: [44, 7, -4], look: [33, 3, 13.5], fov: 54 },
  { f: 934, pos: [46, 6.5, -2], look: [33, 3, 13.5], fov: 53 },
  { f: 1060, pos: [39, 5.6, 15], look: [51, 1.4, 6.5], fov: 50 },
  { f: 1164, pos: [40, 5.4, 15], look: [51, 1.4, 6.5], fov: 49 },
  { f: 1235, pos: [41, 5.6, 15.5], look: [52, 1.5, 6.5], fov: 49 },
  { f: 1317, pos: [39, 6, 16], look: [51, 1.8, 5.5], fov: 50 },
  { f: 1431, pos: [70, 2.6, 1], look: [82, 1.5, -12], fov: 47 },
  { f: 1476, pos: [72, 2.6, 0], look: [83, 1.6, -12], fov: 46 },
  { f: 1509, pos: [68, 3.4, 2], look: [88, 3, -10], fov: 48 },
  { f: 1545, pos: [68, 3.4, 2], look: [88, 3, -10], fov: 48 },
  { f: 1579, ...OPEN },
];
const tremor = (f, at) => { const d = f - at; return d >= 0 && d < 4 ? Math.sin(d * 2.4) * 0.05 * (1 - d / 4) : 0; };
export const camAt = (f) => {
  let c;
  if (f <= KEYS[0].f) c = { ...KEYS[0] };
  else if (f >= KEYS[KEYS.length - 1].f) c = { ...KEYS[KEYS.length - 1] };
  else for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  const tr = tremor(f, 507) + tremor(f, 783) + tremor(f, 843);
  if (tr) c = { ...c, pos: [c.pos[0], c.pos[1] + tr, c.pos[2]], roll: tr * 8 };
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  if (f < 282) return { focus: dist(C.pos, [-40, 4, -10]), cinf: 4 };
  if (f < 608) return { focus: dist(C.pos, [-66, 6, -16]), cinf: 4 };
  if (f < 883) return { focus: dist(C.pos, [-20, 3, -6]), cinf: 4 };
  if (f < 983) return { focus: dist(C.pos, [30, 3, 16]), cinf: 4 };
  if (f < 1287) return { focus: dist(C.pos, [55, 1.8, 2]), cinf: 5 };
  if (f < 1509) return { focus: dist(C.pos, [82, 1.5, -12]), cinf: 5 };
  return { focus: dist(C.pos, [-40, 4, -10]), cinf: 4 };
};

// ---------- world state (hero animation drivers) ----------
export const worldAt = (f) => ({
  scene: 'city', night: false, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
  period: true,
  waveX: track(f, [[0, -46], [63, -44], [150, -26], [213, -12], [282, -7], [360, -58], [507, -58], [575, -40], [716, -24], [783, -3], [843, 8], [890, 26], [934, 34], [1060, 46], [1164, 52], [1235, 55], [1579, 56]]),
  waveH: track(f, [[0, 5.5], [63, 6.5], [150, 7.6], [282, 6.5], [330, 0], [507, 0], [545, 7.6], [890, 7.2], [1060, 5.5], [1164, 2.4], [1235, 1.7], [1579, 1.6]]),
  burst: ramp(f, 507, 545),
  crush: ramp(f, 213, 240),
  slam: ramp(f, 783, 800) * (1 - ramp(f, 830, 890) * 0.6),
  snap: ramp(f, 843, 866),
  lift: ramp(f, 890, 926),
  thick: ramp(f, 1060, 1101),
  trap: ramp(f, 1235, 1262),
  scaleWave: ramp(f, 1509, 1550),
});

// ---------- cast (same base, told apart by clothes colour + hair/cap only) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const HERO = { jacket: '#2b5da8', pants: '#37414f', boots: '#e8e4da', skin: '#f5c9a0', hair: '#241a14', cap: '#e8b13a' };
const LAUGH1 = { jacket: '#5d8a3a', pants: '#3b3f52', boots: '#4a3426', skin: '#ffe2c2', hair: '#3b2a20' };
const LAUGH2 = { jacket: '#8c3b4a', pants: '#3b3f52', boots: '#3a3126', skin: '#c99067', hair: '#1e1714', cap: '#c2733a' };
const LAUGH3 = { jacket: '#b5653f', pants: '#3b3f52', boots: '#3a3126', skin: '#f5c9a0', hair: '#5a3b2a' };
const WORKER = { jacket: '#33546e', pants: '#2a3440', boots: '#20262e', skin: '#ecd0b6', hair: '#11151f', cap: '#33546e' };
const VIC1 = { jacket: '#7b5ac9', pants: '#2e3448', boots: '#e8e4da', skin: '#f5c9a0', hair: '#241a14' };
const VIC2 = { jacket: '#3f7a7a', pants: '#3b3f52', boots: '#3a3126', skin: '#ffe2c2', hair: '#5a3b2a', cap: '#7a4a3a' };
const VIC3 = { jacket: '#c96a2c', pants: '#2a3440', boots: '#20262e', skin: '#c99067', hair: '#1e1714' };
const SITTER = { jacket: '#3f6fb5', pants: '#37414f', boots: '#4a3426', skin: '#ecd0b6', hair: '#3b2a20', cap: '#3f7a4a' };
const TOWNS = [HERO, LAUGH1, LAUGH2, LAUGH3, WORKER, VIC1];

// custom card drawings (design space 600x1000)
const drawSyrupBottle = (p, x, y, tilt) => { // y = base on table
  p.g.save(); p.g.translate(x, y); p.g.rotate(tilt);
  p.poly([[-16, 0], [16, 0], [16, -58], [7, -72], [7, -92], [-7, -92], [-7, -72], [-16, -58]], '#6b4423', 5);
  p.poly([[-16, -34], [16, -34], [16, -12], [-16, -12]], '#e8dcc0', 0);
  p.poly([[-8, -102], [8, -102], [8, -92], [-8, -92]], '#c0303a', 4);
  p.g.restore();
};
const drawPancakes = (p, x, y) => {
  p.ell(x, y, 52, 14, '#f2ede2', 5);
  p.ell(x, y - 8, 40, 11, '#e8b13a', 4);
  p.ell(x, y - 17, 34, 10, '#f0c25a', 4);
  p.ell(x, y - 24, 22, 7, '#6b4423', 0);
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';
  const SEAT = T.seatFor('adult', 3), TABLE = T.tableFor('adult', 3);

  // ambient period crowd on both sidewalks (per-character phase/speed offsets in crowdWalk)
  out.push(...T.crowdWalk(11, { f, f0: 0, from: [-95, 8.8], to: [95, 8.8], speed: f >= 790 ? 2.4 : 1.3, zSpread: 1.1, head: 0.2 + (f % 600) / 2400,
    outfits: TOWNS, props: [null, 'bag', null, 'box', null, 'sack', null], groundY: 0.18, tint, run: f >= 790 && f < 1060 }));
  out.push(...T.crowdWalk(9, { f, f0: 0, from: [95, -14.8], to: [-95, -14.8], speed: 1.2, zSpread: 1.0, head: 0.35 + (f % 600) / 2400,
    outfits: TOWNS, props: ['bag', null, null, 'box', null], groundY: 0.18, tint }));

  // hero walker: walks the sunny street, flinches at the burst (startle +5f)
  if (f < 507) {
    const ph = q(((f - 282) * 0.045) % 1, 2);
    const wx = f < 282 ? -48 + f / 40 : -46 + (f - 282) / 26;
    out.push({ key: 'hero' + ph + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => T.poseSide(p, HERO, { mode: 'walk', phase: ph, seed: 7, expr: f >= 330 ? 'whistle' : 'neutral', blink: blinkAt(f, 7), L: { kind: 'carry', prop: 'bag' }, R: 'swing' }),
      x: wx, y: 0.18, z: 4.2, s: 1.05, tint, order: 3, ground: 0.18 });
  } else {
    const expr0 = f < 575 ? 'shock' : 'nervous';
    out.push({ key: 'heroS' + expr0 + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, HERO, {
      expr0, look: -0.45, blink: blinkAt(f, 7), seed: 7, facing: -1,
      L: f < 575 ? 'cover' : 'hang', R: f < 575 ? 'cover' : 'point', tilt: f < 575 ? -3 : 0 }),
      x: -37.5, y: 0.18, z: 4.2, s: 1.05, tint, order: 3, ground: 0.18 });
  }

  // tank workers with sacks (flee east after the burst)
  for (const [seed, x0] of [[31, -53], [32, -50.5]]) {
    const flee = f >= 514;
    const ph = q(((f - 514) * 0.06) % 1, 2);
    out.push({ key: 'wk' + seed + (flee ? ph : 's') + (blinkAt(f, seed) > 0 ? 'b' : ''),
      draw: (p) => flee
        ? T.poseSide(p, WORKER, { mode: 'run', phase: ph, seed, expr: 'shock', blink: blinkAt(f, seed), L: 'swing', R: 'swing' })
        : T.poseFront(p, WORKER, { expr0: 'neutral', look: -0.3, blink: blinkAt(f, seed), seed, facing: -1, L: { kind: 'hold', prop: 'sack', s: 1.4 }, R: 'hang' }),
      x: flee ? Math.min(x0 + (f - 514) / 14, -30) : x0, y: 0.18, z: -6.4, s: 1.0, tint, order: 3, ground: 0.18 });
  }

  // the laughers: laugh + point at the wall, double-take at the slam (+7f)
  const laughers = [[LAUGH1, 21, -21, 7.5], [LAUGH2, 22, -19, 6.8], [LAUGH3, 23, -17, 6.1]];
  for (const [outfit, seed, x0, z0] of laughers) {
    const laughing = f >= 632 && f < 783, shocked = f >= 790 && f < 900;
    const back = shocked ? 1.2 : 0;
    out.push({ key: 'laugh' + seed + (laughing ? 'L' : shocked ? 'S' : 'n') + (blinkAt(f, seed) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, outfit, {
      expr0: laughing ? (seed === 22 ? 'laugh' : 'grin') : shocked ? 'shock' : (f >= 900 ? 'nervous' : 'neutral'),
      look: -0.4, blink: blinkAt(f, seed), seed, facing: -1, headTilt: laughing ? -6 : 0,
      L: laughing ? 'point' : shocked ? 'up' : 'hang', R: laughing ? 'hip' : shocked ? 'up' : 'hang', tilt: laughing ? 2 : 0 }),
      x: x0 + back, y: 0.18, z: z0, s: 1.02, tint, order: 3, ground: 0.18 });
  }

  // track watcher: points at the snapped rails
  out.push({ key: 'trackW' + (f >= 790 ? 'S' : 'n') + (blinkAt(f, 41) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, WORKER, {
    expr0: f >= 790 ? 'shock' : 'neutral', look: 0.35, blink: blinkAt(f, 41), seed: 41, facing: 1,
    L: 'hang', R: f >= 783 ? 'point' : 'hang', tilt: 2 }),
    x: 3.5, y: 0.18, z: 1.5, s: 1.0, tint, order: 3, ground: 0.18 });

  // victims: run east, then struggle in the goo, strokes shrink as it traps them
  const victims = [[VIC1, 33, 49], [VIC2, 34, 51], [VIC3, 35, 53]];
  for (const [outfit, seed, x0] of victims) {
    if (f < 1060) {
      const ph = q(((f - 900) * 0.06) % 1, 2);
      const vx = f < 900 ? x0 - 9 : x0 - 9 + Math.min(9, (f - 900) / 18);
      out.push({ key: 'vic' + seed + 'r' + ph, draw: (p) => T.poseSide(p, outfit, { mode: 'run', phase: ph, seed, expr: 'nervous', blink: blinkAt(f, seed), L: 'swing', R: 'swing' }),
        x: vx, y: 0.18, z: 8.6 + (seed - 33) * 1.2, s: 1.0, tint, order: 3, ground: 0.18 });
    } else {
      const trapped = f >= 1235;
      const amp = trapped ? Math.max(0.15, 1 - (f - 1235) / 90) : 1;
      const sw = Math.sin((f + seed * 9) * 0.32) * 46 * amp;
      const sink = trapped ? -0.14 : -0.05;
      out.push({ key: 'vic' + seed + (trapped ? 't' : 's') + q(sw, 0) + (blinkAt(f, seed) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, outfit, {
        expr0: f >= 1317 ? 'nervous' : 'stern', look: 0.3, blink: f >= 1317 ? blinkAt(f, seed) : blinkAt(f, seed), seed, facing: 1,
        headTilt: f >= 1317 ? 10 : 3,
        L: { kind: 'reach', t: [212 + sw, 210 - Math.abs(sw) * 0.5] }, R: { kind: 'reach', t: [388 - sw, 210 - Math.abs(sw) * 0.5] }, tilt: sw * 0.05 }),
        x: x0, y: 0.18 + sink, z: 8.6 + (seed - 33) * 1.2, s: 1.0, tint, order: 3, ground: 0.18 });
    }
  }

  // breakfast sitter: seated facing the table, pours syrup, shocks at the scale-up (+7f)
  {
    const pouring = f >= 1400 && f < 1476;
    const pourTilt = pouring ? -0.85 * smooth(ramp(f, 1400, 1431)) : 0;
    const expr0 = f >= 1483 ? 'shock' : 'grin';
    const card = (layers) => (p) => {
      T.chairBack(p, { x: 165, seatY: SEAT, side: 1, col: '#a05a2c' });
      T.poseFront(p, SITTER, { at: [-135, 0], expr0, look: f >= 1483 ? 0.4 : 0.25, blink: blinkAt(f, 47), seed: 47, facing: 1,
        sit: { seatY: SEAT, face: 1 }, layers, headTilt: f >= 1483 ? -4 : 5,
        L: 'rest', R: { kind: 'grab', t: [322, TABLE - 66 + pourTilt * 18], prop: null } });
      T.tableFront(p, { x: 320, topY: TABLE, hw: 150, ry: 26, col: '#c06a28' });
      drawPancakes(p, 330, TABLE);
      drawSyrupBottle(p, 322, TABLE - 6 + pourTilt * 26, pourTilt);
      T.poseFront(p, SITTER, { at: [-135, 0], expr0, look: f >= 1483 ? 0.4 : 0.25, blink: blinkAt(f, 47), seed: 47, facing: 1,
        sit: { seatY: SEAT, face: 1 }, layers: 'front', headTilt: f >= 1483 ? -4 : 5,
        L: 'rest', R: { kind: 'grab', t: [322, TABLE - 66 + pourTilt * 18], prop: null } });
    };
    out.push({ key: 'breakfast' + expr0 + q(pourTilt, 2) + (blinkAt(f, 47) > 0 ? 'b' : ''), draw: card('all'),
      x: 82, y: 0.02, z: -12.6, s: 1.3, tint, order: 3, ground: 0.02 });
  }
  return out;
};

// ---------- 2D effects ----------
export const fxAt = (f, T) => {
  const out = [];
  // molasses droplets at the wave front while it rolls
  const W = worldAt(f);
  if (W.waveH > 1 && f > 507) {
    for (let i = 0; i < 4; i++) {
      const ph = ((f * 2 + i * 7) % 14) / 14;
      out.push({ key: 'drop' + i + q(ph, 2), draw: (p) => { p.dot(300, 500, 22 * (1 - ph * 0.5), '#6b4423'); },
        x: W.waveX + 2 + ph * 2.5, y: 5.5 - ph * 4, z: -6 + i * 3.4, s: 0.08, blob: false, shadow: false, alpha: 0.9, order: 5 });
    }
  }
  // dust puffs at crush / slam / snap impacts
  for (const [at, x, z] of [[213, -18, -13], [783, 0, -9], [843, 2, -9], [890, 30, 13]]) {
    const d = f - at;
    if (d >= 0 && d < 22) {
      const ph = d / 22;
      out.push({ key: 'dust' + at + q(ph, 2), draw: (p) => { p.dot(300, 500, 60 * (0.4 + ph), '#d8cbb2'); },
        x, y: 1.5 + ph * 1.5, z, s: 0.16 + ph * 0.12, blob: false, shadow: false, alpha: 0.55 * (1 - ph), order: 5 });
    }
  }
  // gulls over the street (ambient life)
  for (const [dx, dy, ph0] of [[0, 0, 0], [3, 1, 0.4], [-2.5, 1.6, 0.8]]) {
    const t = q(((f * 0.012 + ph0) % 1), 2);
    out.push({ key: 'gull' + dx + t, draw: (p) => T.fxNote(p, 0, '#e8e4da'), x: -60 + t * 150 + dx, y: 16 + dy + Math.sin(t * 6.28) * 0.8, z: -4 + dx, s: 0.07, blob: false, shadow: false, order: 5 });
  }
  return out;
};
