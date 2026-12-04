// Shot plan for "The College Student Who Saved a Skyscraper From Collapsing".
// ONE continuous NYC street world, no cuts: a single global camera key list
// travels tower plaza -> student desk -> engineer desk -> steel joint station
// -> hurricane approach -> night welding on the tower -> opening framing.
// Voice: Warm Pebble avocado_v2:chip speed 112, 51.62 s, 143 words (work/words.json).
export const FPS = 30, TOTAL = 1575, DECK = 6;
export const SHOTS = [
  { id: 'hook', a: 0, b: 252, light: 'day' },
  { id: 'setup', a: 253, b: 560, light: 'day' },
  { id: 'homework', a: 561, b: 892, light: 'day' },
  { id: 'engineer', a: 893, b: 1082, light: 'day' },
  { id: 'hurricane', a: 1083, b: 1221, light: 'storm' },
  { id: 'welding', a: 1222, b: 1454, light: 'night' },
  { id: 'loopback', a: 1455, b: 1574, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const hexLerp = (c1, c2, t) => {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const A = p(c1), B = p(c2);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('');
};

// ---------- lights: day -> storm -> night -> dawn, blended (no light cuts) ----------
export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 55, fogFar: 720,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 40 },
  storm: { az: 120, el: 30, sky: '#8d9bb2', ground: '#5c5c58', hemi: 0.85, sun: '#cfd6e2', sunI: 1.15, fog: '#9aa7ba', fogNear: 40, fogFar: 520,
    skyTop: '#46536a', skyHor: '#93a2b8', sat: 0.92, waterDeep: '#2c4c5c', waterShal: '#5a8a9a', glint: '#dfeaf2', vig: 0.3, shadowExt: 40 },
  night: { az: 30, el: 38, sky: '#2a3550', ground: '#20242e', hemi: 0.66, sun: '#9fb4d8', sunI: 0.8, fog: '#1d2637', fogNear: 40, fogFar: 420,
    skyTop: '#0e1526', skyHor: '#2c3a58', sat: 0.95, waterDeep: '#14243a', waterShal: '#1c3050', glint: '#3a5a80', vig: 0.32, shadowExt: 34, gain: '#c8d4ee', lift: '#0a0e18' },
};
const blendL = (A, B, t) => {
  const L = {};
  for (const k of Object.keys(A)) {
    if (typeof A[k] === 'string' && A[k].startsWith('#')) L[k] = hexLerp(A[k], B[k] || A[k], t);
    else if (typeof A[k] === 'number') L[k] = lerp(A[k], B[k] ?? A[k], t);
    else L[k] = A[k];
  }
  if (t > 0.5) { if (B.gain) L.gain = B.gain; if (B.lift) L.lift = B.lift; }
  return L;
};
export const lightFor = (S, f) => {
  if (f < 1065) return { ...LIGHTS.day };
  if (f < 1145) return blendL(LIGHTS.day, LIGHTS.storm, smooth(ramp(f, 1065, 1145)));
  if (f < 1185) return { ...LIGHTS.storm };
  if (f < 1245) return blendL(LIGHTS.storm, LIGHTS.night, smooth(ramp(f, 1185, 1245)));
  if (f < 1410) return { ...LIGHTS.night };
  return blendL(LIGHTS.night, LIGHTS.day, smooth(ramp(f, 1410, 1485)));
};

// ---------- one continuous camera path (arrivals on spoken words) ----------
const OPEN = { pos: [-28, 6.5, 15], look: [-51, 20, -33], fov: 56 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 150, pos: [-30, 6.2, 13], look: [-51, 19, -33], fov: 55 },
  { f: 245, pos: [-34, 6, 8], look: [-51, 18, -33], fov: 54 },
  { f: 330, pos: [-38, 6.5, 2], look: [-51, 17, -33], fov: 53 },
  { f: 475, pos: [-44, 4.5, -2], look: [-58, 6, -26], fov: 50 },
  { f: 545, pos: [-42, 4.2, 1], look: [-57, 5.5, -25.5], fov: 49 },
  { f: 620, pos: [-18, 1.9, -8], look: [-20, 1.2, -13.5], fov: 44 },
  { f: 730, pos: [-18.2, 1.85, -8.4], look: [-20, 1.2, -13.5], fov: 43 },
  { f: 820, pos: [-18, 1.9, -8.2], look: [-20, 1.25, -13.5], fov: 43 },
  { f: 895, pos: [3.8, 1.9, -8], look: [6, 1.2, -13.5], fov: 44 },
  { f: 960, pos: [4, 1.85, -8.4], look: [6, 1.2, -13.5], fov: 43 },
  { f: 1000, pos: [26.5, 3.2, -1.5], look: [34, 2.2, -13], fov: 48 },
  { f: 1070, pos: [27, 3.2, -2], look: [34, 2.2, -13], fov: 47 },
  { f: 1145, pos: [42, 10, 14], look: [-32, 15, -30], fov: 52 },
  { f: 1205, pos: [36, 10.5, 15], look: [-36, 15, -30], fov: 52 },
  { f: 1240, pos: [2, 8, 6], look: [-44, 8, -26], fov: 50 },
  { f: 1265, pos: [-44, 3.4, -10], look: [-50, 4.4, -21], fov: 44 },
  { f: 1360, pos: [-45, 3.2, -11], look: [-50, 4.6, -21], fov: 43 },
  { f: 1420, pos: [-44.5, 3.5, -10.5], look: [-50, 5, -21], fov: 44 },
  { f: 1470, ...OPEN },
  { f: 1574, ...OPEN },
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

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  if (f < 561) return { focus: dist(C.pos, [-50, 12, -30]), cinf: 4 };
  if (f < 893) return { focus: dist(C.pos, [-20, 1.2, -13.5]), cinf: 5 };
  if (f < 1000) return { focus: dist(C.pos, [6, 1.2, -13.5]), cinf: 5 };
  if (f < 1083) return { focus: dist(C.pos, [34, 2.4, -13]), cinf: 5 };
  if (f < 1222) return { focus: dist(C.pos, [-40, 14, -30]), cinf: 3 };
  if (f < 1455) return { focus: dist(C.pos, [-50, 4.5, -21]), cinf: 5 };
  return { focus: dist(C.pos, [-50, 12, -30]), cinf: 4 };
};

// ---------- world state (hero animation drivers) ----------
export const worldAt = (f) => {
  const sway = (f >= 204 && f < 260 ? 0.5 : 0) + (f >= 686 && f < 804 ? 0.35 : 0)
    + (f >= 1083 && f < 1222 ? 1.0 : 0) + (f >= 1334 && f < 1455 ? 0.7 * (1 - ramp(f, 1423, 1455)) : 0) + 0.06;
  const weld = f >= 1222 && f < 1423 ? ramp(f, 1222, 1255) : (f >= 1423 ? 0.35 : 0);
  return {
    scene: 'city', night: f >= 1245 && f < 1470, traffic: 1, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
    towerSway: sway,
    stiltGlow: f >= 389 && f < 561 ? ramp(f, 389, 410) : 0,
    weld,
    bolt: f >= 1000 && f < 1083 ? ramp(f, 1000, 1020) : 0,
    storm: f >= 1083 ? (f < 1423 ? ramp(f, 1083, 1160) : 1 - ramp(f, 1423, 1500)) : 0,
  };
};

// ---------- cast (same base, told apart by clothes colour + hair/cap only) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const STUDENT = { jacket: '#7b5ac9', pants: '#2e3448', boots: '#e8e4da', skin: '#f5c9a0', hair: '#241a14', cap: '#e8b13a' };
const ENGINEER = { jacket: '#3f6fb5', pants: '#37414f', boots: '#4a3426', skin: '#ecd0b6', hair: '#3b2a20' };
const LEAD_ENGINEER = { jacket: '#232a3d', pants: '#232a3d', boots: '#191f2c', skin: '#f5c9a0', hair: '#8a8a8a' };
const LEAD_PALE = { ...LEAD_ENGINEER, skin: '#eef3ea' };
const STEELWORKER = { jacket: '#5d8a3a', pants: '#3b3f52', boots: '#4a3426', skin: '#c99067', hair: '#1e1714', cap: '#c2733a' };
const WELDER = { jacket: '#c96a2c', pants: '#2a3440', boots: '#20262e', skin: '#f5c9a0', hair: '#241a14', cap: '#33546e' };
const WELDER2 = { ...WELDER, jacket: '#b5653f', cap: '#7a4a3a' };
const WORKER = { jacket: '#3f7a7a', pants: '#3b3f52', boots: '#3a3126', skin: '#ffe2c2', hair: '#5a3b2a' };
const WORKER2 = { jacket: '#8c3b4a', pants: '#3b3f52', boots: '#e8e4da', skin: '#ecd0b6', hair: '#2b211c' };
const TOWNS = [STUDENT, ENGINEER, WORKER, WORKER2, STEELWORKER, LEAD_ENGINEER];

// small custom card drawings (design space 600x1000)
const drawMiniTower = (p, x, y, snap, crack) => { // y = table top (base), ~1.8x scale
  const S = 1.8, P = (dx, dy) => [x + dx * S, y + dy * S];
  p.poly([P(-26, 0), P(-20, 0), P(-20, -26), P(-26, -26)], '#aab6c0', 4);
  p.poly([P(20, 0), P(26, 0), P(26, -26), P(20, -26)], '#aab6c0', 4);
  if (!snap) {
    p.poly([P(-34, -26), P(34, -26), P(34, -120), P(-34, -120)], '#b9cfdd', 5);
    p.poly([P(-34, -120), P(34, -120), P(-34, -148)], '#b9cfdd', 5);
    p.stroke([P(-30, -40), P(0, -70), P(30, -40)], 6, '#7e8b96');
    p.stroke([P(-30, -80), P(0, -110), P(30, -80)], 6, '#7e8b96');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) p.poly([P(-24 + i * 18, -38 - j * 20), P(-12 + i * 18, -38 - j * 20), P(-12 + i * 18, -48 - j * 20), P(-24 + i * 18, -48 - j * 20)], '#2c3a48', 0);
  } else {
    p.poly([P(-40, -26), P(-6, -26), P(-12, -105), P(-46, -100)], '#b9cfdd', 5);
    p.poly([P(8, -30), P(44, -22), P(52, -96), P(16, -108)], '#b9cfdd', 5);
    p.poly([P(16, -108), P(52, -96), P(20, -132)], '#b9cfdd', 5);
  }
  if (crack) p.stroke([P(-4, -120), P(4, -95), P(-3, -70), P(5, -45)], 7, '#ff4030');
};
const drawArrow = (p, x, y, len, ang, col = '#e8321e') => {
  const c = Math.cos(ang), s = Math.sin(ang), ux = c, uy = s, vx = -s, vy = c;
  const tip = [x + ux * len, y + uy * len];
  p.poly([[x + vx * 7, y + vy * 7], [tip[0] - ux * 18 + vx * 7, tip[1] - uy * 18 + vy * 7], [tip[0] - ux * 18 + vx * 16, tip[1] - uy * 18 + vy * 16],
    tip, [tip[0] - ux * 18 - vx * 16, tip[1] - uy * 18 - vy * 16], [tip[0] - ux * 18 - vx * 7, tip[1] - uy * 18 - vy * 7], [x - vx * 7, y - vy * 7]], col, 3);
};
const drawCalculator = (p, x, y) => {
  p.poly([[x - 38, y], [x + 38, y], [x + 38, y - 56], [x - 38, y - 56]], '#2f333b', 4);
  p.poly([[x - 28, y - 44], [x + 28, y - 44], [x + 28, y - 31], [x - 28, y - 31]], '#9fd4ff', 0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) p.dot(x - 19 + i * 19, y - 19 + j * 10, 3.8, '#e8e4da');
};
const drawPapers = (p, x, y, n = 3) => {
  for (let i = 0; i < n; i++) {
    const ox = (i - 1) * 16, oy = -i * 4;
    p.poly([[x + ox - 30, y + oy], [x + ox + 30, y + oy], [x + ox + 30, y + oy - 44], [x + ox - 30, y + oy - 44]], '#f4efe6', 3);
    p.stroke([[x + ox - 20, y + oy - 34], [x + ox + 18, y + oy - 34]], 3, '#7e8b96');
    p.stroke([[x + ox - 20, y + oy - 24], [x + ox + 10, y + oy - 24]], 3, '#7e8b96');
  }
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const tint = f >= 1245 && f < 1470 ? '#c8d8f2' : '#ffffff';
  const SEAT = T.seatFor('adult', 3), TABLE = T.tableFor('adult', 3);

  // ambient pedestrians on both sidewalks (world always in motion);
  // north row runs on the road edge so desk cameras (north of it) stay clear
  out.push(...T.crowdWalk(11, { f, f0: 0, from: [-95, -7.4], to: [95, -7.4], speed: f >= 1083 && f < 1222 ? 2.2 : 1.35, zSpread: 1.0, head: 0.2 + (f % 600) / 2400,
    outfits: TOWNS, props: [null, 'bag', null, 'box', null, 'sack', null], groundY: 0.18, tint }));
  out.push(...T.crowdWalk(9, { f, f0: 0, from: [90, 8.8], to: [-90, 8.8], speed: 1.25, zSpread: 1.2, head: 0.35 + (f % 600) / 2400,
    outfits: TOWNS, props: ['bag', null, null, 'box', null], groundY: 0.18, tint }));

  // student foreground (hook + loop-back framing; phone call, then relief)
  {
    const calling = f < 545, relief = f >= 1423;
    const expr0 = relief ? 'relief' : (f >= 204 && f < 260 ? 'shock' : 'nervous');
    out.push({ key: 'fgstudent' + expr0 + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, STUDENT, {
      expr0, look: -0.35, blink: blinkAt(f, 7), seed: 7, facing: -1, headTilt: relief ? 0 : -4,
      L: 'hang', R: calling ? { kind: 'grab', t: [428, 352], prop: 'phone', s: 2.8 } : { kind: 'hold', prop: 'phone', s: 2.8 } }),
      x: -42, y: 0.18, z: -8.6, s: 1.55, tint, order: 3, ground: 0.18 });
  }

  // 1977 engineers at the plaza pointing at the tower
  {
    const pointK = smooth(ramp(f, 300, 320));
    out.push({ key: 'engA' + q(pointK, 2) + (blinkAt(f, 11) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, ENGINEER, {
      expr0: f < 470 ? 'smile' : 'neutral', look: -0.4, blink: blinkAt(f, 11), seed: 11, facing: -1,
      L: { kind: 'hold', prop: 'book', s: 1.6 }, R: pointK > 0.4 ? 'point' : 'hang', tilt: -3 * pointK }),
      x: -45.5, y: 0.18, z: -13.5, s: 1.05, tint, order: 3, ground: 0.18 });
    out.push({ key: 'engB' + (blinkAt(f, 12) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, WORKER, {
      expr0: 'smile', look: -0.4, blink: blinkAt(f, 12), seed: 12, facing: -1,
      L: 'point', R: 'hip', tilt: 2 }),
      x: -54.5, y: 0.18, z: -14.5, s: 1.0, tint, order: 3, ground: 0.18 });
  }

  // student homework desk (seated staging, chairs face the table)
  {
    const phone = f >= 804 && f < 893;
    const snap = f >= 756;
    const writing = f >= 630 && f < 804;
    const tap = writing ? Math.sin(f * 0.9) * 6 : 0;
    const expr0 = snap && f < 804 ? 'shock' : (f >= 715 ? 'nervous' : 'neutral');
    const desk = (layers) => (p) => {
      T.chairBack(p, { x: 160, seatY: SEAT, side: 1, col: '#a05a2c' });
      const arms = phone
        ? { L: { kind: 'reach', t: [330, TABLE - 20] }, R: { kind: 'grab', t: [288, 352], prop: 'phone', s: 2.8 } }
        : { L: { kind: 'reach', t: [330, TABLE - 24 + tap] }, R: { kind: 'grab', t: [262, TABLE - 34 - tap], prop: 'book', s: 2.0 } };
      T.poseFront(p, STUDENT, { at: [-140, 0], expr0, look: phone ? 0.4 : 0.25, blink: blinkAt(f, 7), seed: 7, facing: 1,
        sit: { seatY: SEAT, face: 1 }, layers, headTilt: phone ? -3 : 6, ...arms });
      T.tableFront(p, { x: 320, topY: TABLE, hw: 150, ry: 26, col: '#c06a28' });
      drawPapers(p, 250, TABLE, 2);
      drawCalculator(p, 330, TABLE);
      drawMiniTower(p, 425, TABLE, snap, f >= 715 && !snap);
      if (f >= 686 && f < 804) {
        const ph = (f % 26) / 26;
        drawArrow(p, 560 - ph * 80, TABLE - 200 + ph * 30, 60, Math.PI * 0.82);
        drawArrow(p, 545 - ph * 70, TABLE - 90 - ph * 14, 52, Math.PI * 1.12);
      }
      T.poseFront(p, STUDENT, { at: [-140, 0], expr0, look: phone ? 0.4 : 0.25, blink: blinkAt(f, 7), seed: 7, facing: 1,
        sit: { seatY: SEAT, face: 1 }, layers: 'front', headTilt: phone ? -3 : 6, ...arms });
    };
    out.push({ key: 'desk' + expr0 + (phone ? 'ph' : '') + (snap ? 'sn' : '') + q(tap, 0) + (f >= 686 && f < 804 ? 'ar' + (f % 26) : '') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: desk('all'), x: -20, y: 0.18, z: -13.5, s: 1.45, tint, order: 3, ground: 0.18 });
  }

  // lead engineer desk (checks numbers, turns pale, points east)
  {
    const pale = f >= 943;
    const pointK = smooth(ramp(f, 970, 995));
    const tap = f >= 893 && f < 966 ? Math.sin(f * 0.8) * 5 : 0;
    const desk = (layers) => (p) => {
      T.chairBack(p, { x: 160, seatY: SEAT, side: 1, col: '#7a4a3a' });
      const arms = pale
        ? { L: 'temple', R: pointK > 0.4 ? 'point' : { kind: 'reach', t: [330, TABLE - 24] } }
        : { L: { kind: 'reach', t: [300, TABLE - 26] }, R: { kind: 'reach', t: [345, TABLE - 22 + tap] } };
      T.poseFront(p, pale ? LEAD_PALE : LEAD_ENGINEER, { at: [-140, 0], expr0: pale ? 'shock' : 'neutral', look: pale ? 0.3 : 0.2, blink: blinkAt(f, 21), seed: 21, facing: 1,
        sit: { seatY: SEAT, face: 1 }, layers, headTilt: pale ? -5 : 6, tilt: pale ? -3 : 0, ...arms });
      T.tableFront(p, { x: 320, topY: TABLE, hw: 150, ry: 26, col: '#8a5a34' });
      drawPapers(p, 290, TABLE, 3);
      drawCalculator(p, 355, TABLE);
      T.drawProp(p, 'phone', 215, TABLE, 2.36, 0, 1.8);
      drawMiniTower(p, 440, TABLE, false, pale);
      T.poseFront(p, pale ? LEAD_PALE : LEAD_ENGINEER, { at: [-140, 0], expr0: pale ? 'shock' : 'neutral', look: pale ? 0.3 : 0.2, blink: blinkAt(f, 21), seed: 21, facing: 1,
        sit: { seatY: SEAT, face: 1 }, layers: 'front', headTilt: pale ? -5 : 6, tilt: pale ? -3 : 0, ...arms });
    };
    out.push({ key: 'leadEng' + (pale ? 'pale' : '') + q(pointK, 1) + q(tap, 0) + (blinkAt(f, 21) > 0 ? 'b' : ''),
      draw: desk('all'), x: 6, y: 0.18, z: -13.5, s: 1.45, tint: pale ? '#eef3ea' : tint, order: 3, ground: 0.18 });
  }

  // steel joint station: engineer points at the swapped joints; steelworker inspects a bolt
  {
    out.push({ key: 'jointEng' + (blinkAt(f, 31) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, ENGINEER, {
      expr0: f >= 1000 ? 'stern' : 'neutral', look: 0.4, blink: blinkAt(f, 31), seed: 31, facing: 1,
      L: 'hang', R: 'point', tilt: 3 }),
      x: 31.4, y: 0.18, z: -11.3, s: 1.05, tint, order: 3, ground: 0.18 });
    const inspect = f >= 1024 && f < 1083;
    out.push({ key: 'steelworker' + (inspect ? 'in' : '') + (blinkAt(f, 32) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, STEELWORKER, {
      expr0: inspect ? 'nervous' : 'neutral', look: -0.3, blink: blinkAt(f, 32), seed: 32, facing: -1,
      L: inspect ? 'up' : 'hang', R: inspect ? 'up' : 'hip', tilt: inspect ? -2 : 0 }),
      x: 36.6, y: 0.18, z: -11.3, s: 1.02, tint, order: 3, ground: 0.18 });
  }

  // night welders on the scaffold (torches on the joint)
  {
    const welding = f >= 1222 && f < 1423;
    const mkWelder = (outfit, seed, tx, ty) => (p) => {
      T.poseFront(p, outfit, { expr0: welding ? 'stern' : 'relief', look: 0.3, blink: blinkAt(f, seed), seed, facing: 1,
        L: { kind: 'reach', t: [tx - 60, ty + 40] }, R: { kind: 'reach', t: [tx, ty] }, tilt: 4, headTilt: 5 });
      p.poly([[tx - 34, ty + 16], [tx - 6, ty + 2], [tx - 2, ty - 6], [tx - 28, ty + 6]], '#2f333b', 3);
      if (welding) p.poly([[tx - 4, ty - 8], [tx + 10, ty - 2], [tx - 2, ty + 4]], '#ffd23c', 0);
    };
    out.push({ key: 'weldA' + (welding ? 'w' + (f % 3) : 'r') + (blinkAt(f, 41) > 0 ? 'b' : ''), draw: mkWelder(WELDER, 41, 430, 430),
      x: -52.6, y: 3.25, z: -20.4, s: 0.98, tint, order: 4, ground: 0.18 });
    out.push({ key: 'weldB' + (welding ? 'w' + ((f + 1) % 3) : 'r') + (blinkAt(f, 42) > 0 ? 'b' : ''), draw: mkWelder(WELDER2, 42, 425, 445),
      x: -47.4, y: 3.25, z: -20.4, s: 0.95, flip: true, tint, order: 4, ground: 0.18 });
  }

  // office workers asleep at a desk while the crews weld
  {
    const asleep = f >= 1222;
    const desk = (layers) => (p) => {
      T.chairBack(p, { x: 145, seatY: SEAT, side: 1, col: '#a05a2c' });
      T.chairBack(p, { x: 455, seatY: SEAT, side: -1, col: '#7a4a3a' });
      const o1 = { at: [-155, 0], expr0: asleep ? 'dazed' : 'neutral', look: 0.2, blink: asleep ? 1 : blinkAt(f, 51), seed: 51, facing: 1, sit: { seatY: SEAT, face: 1 }, headTilt: asleep ? 16 : 4, L: 'rest', R: 'lap' };
      const o2 = { at: [155, 0], expr0: asleep ? 'dazed' : 'neutral', look: -0.2, blink: asleep ? 1 : blinkAt(f, 52), seed: 52, facing: -1, sit: { seatY: SEAT, face: -1 }, headTilt: asleep ? 18 : 4, L: 'lap', R: 'rest' };
      T.poseFront(p, WORKER, { ...o1, layers });
      T.poseFront(p, WORKER2, { ...o2, layers });
      T.tableFront(p, { x: 300, topY: TABLE, hw: 132, ry: 26, col: '#8a5a34' });
      drawPapers(p, 300, TABLE, 2);
      T.poseFront(p, WORKER2, { ...o2, layers: 'front' });
      T.poseFront(p, WORKER, { ...o1, layers: 'front' });
    };
    out.push({ key: 'sleepers' + (asleep ? 'z' : ''), draw: desk('all'), x: -46.5, y: 0.18, z: -17.5, s: 1.0, tint, order: 2, ground: 0.18 });
  }
  return out;
};

// ---------- 2D effects ----------
export const fxAt = (f, T) => {
  const out = [];
  if (f >= 204 && f < 330) {
    const a = f < 260 ? 0.95 : 0.5;
    out.push({ key: 'crack' + f, draw: (p) => { p.stroke([[300, 120], [330, 320], [285, 520], [325, 720], [295, 900]], 14, '#ff4030'); },
      x: -50, y: 9, z: -22.2, s: 1.15, blob: false, shadow: false, alpha: a, order: 5 });
  }
  if (f >= 1083 && f < 1455) {
    for (let i = 0; i < 3; i++) {
      const ph = ((f + i * 9) % 27) / 27;
      out.push({ key: 'wind' + i + q(ph, 2), draw: (p) => drawArrow(p, 90, 500, 300, 0.12, '#e8321e'),
        x: -38 - ph * 16, y: 26 - i * 7, z: -20 + i * 2, s: 0.55, blob: false, shadow: false, alpha: 0.95, order: 5 });
    }
  }
  if (f >= 1110 && f < 1455) {
    for (let i = 0; i < 7; i++) {
      const ph = ((f * 2 + i * 13) % 30) / 30;
      const bx = [-58, -44, -30, 28, 40, 52, -50][i], bz = [-14, -10, -18, -8, -12, -16, -6][i];
      out.push({ key: 'rain' + i + q(ph, 2), draw: (p) => { p.stroke([[300, 300], [330, 520]], 9, '#bcd8f0'); },
        x: bx, y: 7 - ph * 5.5, z: bz, s: 0.32, blob: false, shadow: false, alpha: 0.75, order: 5 });
    }
  }
  if (f >= 1222 && f < 1423) {
    for (let i = 0; i < 6; i++) {
      const ph = ((f * 3 + i * 7) % 12) / 12;
      const ang = i * 1.05 + f * 0.7;
      out.push({ key: 'spark' + i + q(ph, 2), draw: (p) => { p.dot(300, 500, 26 * (1 - ph * 0.6), i % 2 ? '#ffd23c' : '#fff3c8'); },
        x: -50.6 + Math.cos(ang) * ph * 1.6, y: 4.7 - ph * 1.3, z: -21.6, s: 0.09, blob: false, shadow: false, alpha: 1 - ph * 0.5, order: 6 });
    }
  }
  if (f >= 1245 && f < 1455) {
    for (let i = 0; i < 2; i++) {
      const ph = ((f + i * 30) % 60) / 60;
      out.push({ key: 'zzz' + i + q(ph, 2), draw: (p) => { p.stroke([[260, 420], [340, 420], [260, 500], [340, 500]], 16, '#cfe4ff'); },
        x: -44.5 + i * 2.2, y: 2.1 + ph * 0.9, z: -15, s: 0.07 + ph * 0.03, blob: false, shadow: false, alpha: 0.9 - ph * 0.4, order: 6 });
    }
  }
  return out;
};
