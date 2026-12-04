// Shot plan for "Why a Smooth Golf Ball Only Flies Half as Far".
// ONE continuous fairway along X, no cuts: camera travels tee -> history ->
// common-sense -> comparison -> aero smooth -> aero dimpled -> final drive ->
// opening framing (visual loop-back, scene state reset).
// Voice: Warm Pebble avocado_v2:chip speed 112, 52.08 s, 142 words.
export const FPS = 30, TOTAL = 1562, DECK = 0;
export const SHOTS = [
  { id: 'hook', a: 0, b: 225, light: 'day' },
  { id: 'history', a: 226, b: 454, light: 'day' },
  { id: 'sense', a: 455, b: 578, light: 'day' },
  { id: 'bizarre', a: 579, b: 786, light: 'day' },
  { id: 'wake', a: 787, b: 1129, light: 'day' },
  { id: 'dimples', a: 1130, b: 1250, light: 'day' },
  { id: 'twice', a: 1251, b: 1436, light: 'day' },
  { id: 'payoff', a: 1437, b: 1561, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const track = (f, keys) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) if (f <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], smooth((f - keys[i][0]) / (keys[i + 1][0] - keys[i][0])));
  return keys[keys.length - 1][1];
};
const track2 = (f, keys) => [track(f, keys.map((k) => [k[0], k[1][0]])), track(f, keys.map((k) => [k[0], k[1][1]]))];

export const LIGHTS = {
  day: { az: 140, el: 48, sky: '#c4d6f2', ground: '#6f9a52', hemi: 1.25, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 60, fogFar: 700,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 70 },
};
export const lightFor = () => ({ ...LIGHTS.day });

// ---------- one continuous camera path (arrivals on spoken words) ----------
const OPEN = { pos: [-76.5, 3.4, 10], look: [-67, 1.6, 1], fov: 52 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 60, pos: [-75.5, 3.2, 9.5], look: [-68, 1.6, 1], fov: 51 },
  { f: 99, pos: [-74.5, 3.0, 9.5], look: [-67, 1.8, 1], fov: 50 },
  { f: 150, pos: [-60, 4.2, 10.5], look: [-50, 2.6, 0], fov: 51 },
  { f: 199, pos: [-52, 3.6, 10], look: [-45, 0.8, 0], fov: 50 },
  { f: 226, pos: [-37, 4, 10.5], look: [-30, 1.6, 0], fov: 51 },
  { f: 286, pos: [-35.5, 3.2, 9.5], look: [-30, 1.5, 1], fov: 50 },
  { f: 360, pos: [-35, 3.1, 9.5], look: [-29.5, 1.4, 1], fov: 50 },
  { f: 431, pos: [-34, 3.4, 10], look: [-29, 1.4, 1], fov: 50 },
  { f: 455, pos: [-12, 4, 10.5], look: [-5, 1.6, 0], fov: 51 },
  { f: 520, pos: [-10, 3.1, 9.5], look: [-5, 1.5, 1], fov: 50 },
  { f: 579, pos: [12, 4, 10.5], look: [20, 1.6, 0], fov: 51 },
  { f: 652, pos: [15.5, 3.2, 9.5], look: [21, 1.5, 1], fov: 50 },
  { f: 731, pos: [27, 3.8, 10.5], look: [37, 2.2, 0], fov: 51 },
  { f: 784, pos: [40, 3.6, 10], look: [47, 1.0, 0], fov: 50 },
  { f: 787, pos: [50, 4.2, 10.5], look: [60, 3.2, 0], fov: 51 },
  { f: 900, pos: [54.5, 3.6, 10], look: [60, 3.2, 0], fov: 50 },
  { f: 1000, pos: [54, 3.8, 10], look: [59.5, 3.2, 0], fov: 50 },
  { f: 1110, pos: [54.5, 4, 10.5], look: [57.5, 3.2, 0], fov: 50 },
  { f: 1130, pos: [75, 4.2, 10.5], look: [85, 3.2, 0], fov: 51 },
  { f: 1207, pos: [79.5, 3.6, 10], look: [85, 3.2, 0], fov: 50 },
  { f: 1252, pos: [79.5, 3.8, 10], look: [84.5, 3.2, 0], fov: 50 },
  { f: 1330, pos: [79.5, 3.8, 10], look: [84.5, 3.2, 0], fov: 50 },
  { f: 1362, pos: [98.5, 4, 10.5], look: [105, 1.8, 0], fov: 51 },
  { f: 1377, pos: [100.5, 3.2, 9.5], look: [106, 1.9, 1], fov: 50 },
  { f: 1416, pos: [124, 5, 11], look: [148, 1.3, 0], fov: 51 },
  { f: 1437, pos: [136, 3.8, 10], look: [149, 1.1, 0], fov: 50 },
  { f: 1500, pos: [20, 10, 22], look: [-40, 2, 0], fov: 54 },
  { f: 1561, ...OPEN },
];
const tremor = (f, at) => { const d = f - at; return d >= 0 && d < 4 ? Math.sin(d * 2.4) * 0.04 * (1 - d / 4) : 0; };
export const camAt = (f) => {
  let c;
  if (f <= KEYS[0].f) c = { ...KEYS[0] };
  else if (f >= KEYS[KEYS.length - 1].f) c = { ...KEYS[KEYS.length - 1] };
  else for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  const tr = tremor(f, 99) + tremor(f, 700) + tremor(f, 731) + tremor(f, 1377);
  if (tr) c = { ...c, pos: [c.pos[0], c.pos[1] + tr, c.pos[2]], roll: tr * 8 };
  return c;
};

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  const focusPt = f < 226 ? [-66, 2, 0] : f < 455 ? [-30, 1.6, 0] : f < 579 ? [-5, 1.6, 0] : f < 787 ? [24, 1.8, 0] : f < 1130 ? [60, 3.2, 0] : f < 1345 ? [85, 3.2, 0] : f < 1500 ? [140, 1.5, 0] : [-66, 2, 0];
  return { focus: dist(C.pos, focusPt), cinf: 4 };
};

// ---------- ball flights ----------
const flight = (f, c, x0, y0, z0, x1, z1, h, dur, steep = 0, hideAfter = 1480) => {
  if (f < c) return [0, -5, 0, 0];
  const t = clamp((f - c) / dur);
  const xe = steep ? 1 - (1 - t) ** 1.7 : t;
  const x = lerp(x0, x1, xe), z = lerp(z0, z1, t);
  let y = y0 + h * 4 * t * (1 - t);
  if (t >= 1) { const d = f - (c + dur); y = 0.11 + (d < 10 ? Math.sin(d / 10 * Math.PI) * 0.12 : 0); }
  return [x, Math.max(0.11, y), z, f >= hideAfter ? 0 : 1];
};

export const worldAt = (f) => ({
  scene: 'golf', night: false, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null, period: false,
  b1: flight(f, 99, -69.6, 0.24, 2, -45, 1.2, 6.5, 100, 1, 240),
  bShiny: flight(f, 700, 19.4, 0.24, 2, 32, 1.4, 5, 60, 0, 800),
  bScuff: flight(f, 731, 21.9, 0.24, 3.4, 48, 1.8, 7, 59, 0, 800),
  bFinal: flight(f, 1377, 105.4, 0.24, 2, 148.6, 0.6, 9, 48),
  featherDown: ramp(f, 310, 325),
  teeHist: ramp(f, 415, 431),
  wake: ramp(f, 909, 998),
  chute: ramp(f, 1093, 1110),
  dimples: ramp(f, 1162, 1182),
  hug: ramp(f, 1207, 1230),
  wake2: 1 - 0.78 * ramp(f, 1252, 1330),
});

// ---------- cast ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const HERO = { jacket: '#2b5da8', pants: '#e8e4da', boots: '#20262e', skin: '#f5c9a0', hair: '#241a14', cap: '#e8b13a' };
const OLD1 = { jacket: '#6b543a', pants: '#4a4038', boots: '#3a2c20', skin: '#ecd0b6', hair: '#5a4a3a', cap: '#8a6a4a' };
const OLD2 = { jacket: '#54604a', pants: '#3f4438', boots: '#3a2c20', skin: '#ffe2c2', hair: '#3b2a20', cap: '#6a5a48' };
const P1 = { jacket: '#3f7a4a', pants: '#e8e4da', boots: '#20262e', skin: '#c99067', hair: '#1e1714', cap: '#2b5da8' };
const P2 = { jacket: '#c96a2c', pants: '#37414f', boots: '#e8e4da', skin: '#f5c9a0', hair: '#5a3b2a', cap: '#3f7a4a' };
const WATCH = { jacket: '#7b5ac9', pants: '#2e3448', boots: '#e8e4da', skin: '#ffe2c2', hair: '#241a14' };
const WALKERS = [HERO, P1, P2, WATCH, OLD1];

// card ball drawing (design space 600x1000)
const drawBall = (p, x, y, r, kind) => {
  const fill = kind === 'featherie' ? '#c9a15e' : '#f7f5ee';
  p.dot(x, y, r, fill);
  p.g.strokeStyle = '#3a3f46'; p.g.lineWidth = 3; p.g.beginPath(); p.g.arc(x, y, r, 0, 7); p.g.stroke();
  if (kind === 'featherie') {
    p.g.strokeStyle = '#7a5434'; p.g.lineWidth = 2.4;
    for (const dx of [-r * 0.45, 0, r * 0.45]) { p.g.beginPath(); p.g.moveTo(x + dx, y - r * 0.9); p.g.lineTo(x + dx, y + r * 0.9); p.g.stroke(); }
  } else if (kind === 'scuffed') {
    p.g.strokeStyle = '#8a7a5c'; p.g.lineWidth = 2.2;
    p.g.beginPath(); p.g.moveTo(x - r * 0.6, y - r * 0.3); p.g.lineTo(x + r * 0.3, y - r * 0.1); p.g.stroke();
    p.g.beginPath(); p.g.moveTo(x - r * 0.3, y + r * 0.35); p.g.lineTo(x + r * 0.55, y + r * 0.2); p.g.stroke();
    p.dot(x + r * 0.35, y - r * 0.45, r * 0.16, '#a08a64'); p.dot(x - r * 0.4, y + r * 0.5, r * 0.13, '#a08a64');
  } else if (kind === 'dimpled') {
    for (const [dx, dy] of [[-0.4, -0.35], [0.1, -0.5], [0.45, -0.2], [-0.55, 0.1], [-0.05, 0.05], [0.4, 0.3], [-0.3, 0.45], [0.15, 0.5]]) p.dot(x + dx * r, y + dy * r, r * 0.13, '#cfd4d8');
  } else {
    p.dot(x - r * 0.35, y - r * 0.35, r * 0.2, '#ffffff');
  }
};
const drawClub = (p, grip, head) => {
  p.stroke([grip, head], 12, '#8a94a0');
  const gx = grip[0] + (head[0] - grip[0]) * 0.16, gy = grip[1] + (head[1] - grip[1]) * 0.16;
  p.stroke([grip, [gx, gy]], 17, '#2f333b');
  p.ell(head[0], head[1], 32, 19, '#3a3f46', 4);
};
// swing kinematics around contact frame c
const swingAt = (f, c) => ({
  grip: track2(f, [[c - 70, [348, 718]], [c - 20, [452, 452]], [c, [352, 714]], [c + 22, [238, 438]], [c + 60, [252, 470]]]),
  head: track2(f, [[c - 70, [442, 952]], [c - 20, [575, 285]], [c, [446, 950]], [c + 22, [118, 300]], [c + 60, [140, 340]]]),
});
const swingCard = (T, outfit, seed, f, c, ballKind, exprAfter) => (p) => {
  const sw = swingAt(f, c);
  drawClub(p, sw.grip, sw.head);
  if (f < c) { // ball on tee until contact
    p.poly([[444, 975], [460, 975], [452, 958]], '#c0303a', 3);
    drawBall(p, 452, 948, 14, ballKind);
  }
  const swinging = f >= c - 70 && f < c + 22;
  T.poseFront(p, outfit, {
    expr0: swinging ? 'stern' : exprAfter, look: f < c + 4 ? 0.35 : 0.5, blink: blinkAt(f, seed), seed, facing: 1,
    headTilt: f < c ? 6 : -3, tilt: swinging ? 3 : 0,
    L: { kind: 'grab', t: sw.grip }, R: { kind: 'grab', t: [sw.grip[0] + 10, sw.grip[1] + 16] },
  });
};

export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';
  // ambient golfers strolling the fairway
  out.push(...T.crowdWalk(5, { f, f0: 0, from: [-95, -3.2], to: [165, -3.2], speed: 0.9, zSpread: 0.8, head: 0.3 + (f % 600) / 2400, outfits: WALKERS, props: [null, 'bag', null, null, 'bag'], groundY: 0.05, tint }));
  out.push(...T.crowdWalk(4, { f, f0: 0, from: [165, -6.5], to: [-95, -6.5], speed: 0.8, zSpread: 0.8, head: 0.45 + (f % 600) / 2400, outfits: WALKERS, props: ['bag', null, null, null], groundY: 0.05, tint }));

  // hero: opening drive, watch the drop
  if (f < 226) {
    const exprAfter = f >= 180 ? 'nervous' : 'neutral';
    out.push({ key: 'hero' + q(f / 3, 0) + exprAfter + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: swingCard(T, HERO, 7, f, 99, 'smooth', exprAfter),
      x: -70, y: 0.05, z: 2, s: 1.05, tint, order: 3, ground: 0.05 });
  }
  // hero: final drive + celebration + payoff point
  if (f >= 1251 && f < 1500) {
    const exprAfter = f >= 1425 ? 'laugh' : 'grin';
    out.push({ key: 'heroF' + q(f / 3, 0) + exprAfter + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: swingCard(T, HERO, 7, f, 1377, 'dimpled', exprAfter),
      x: 105, y: 0.05, z: 2, s: 1.05, tint, order: 3, ground: 0.05 });
  }
  // hero at the green pointing at the dimpled ball (payoff)
  if (f >= 1437 && f < 1500) {
    out.push({ key: 'heroG' + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, HERO, {
      expr0: 'grin', look: 0.4, blink: blinkAt(f, 7), seed: 7, facing: 1, L: 'hang', R: 'point', tilt: 2 }),
      x: 145.5, y: 0.05, z: 3.2, s: 1.05, tint, order: 3, ground: 0.05 });
  }
  // hero back at opening address for loop-back (identical to f0 state)
  if (f >= 1500) {
    out.push({ key: 'heroL' + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: swingCard(T, HERO, 7, 0, 99, 'smooth', 'neutral'),
      x: -70, y: 0.05, z: 2, s: 1.05, tint, order: 3, ground: 0.05 });
  }

  // history station: old golfer presents featherie, then gutty, places gutty on tee
  if (f >= 200 && f < 470) {
    const phase = f < 310 ? 'feather' : f < 400 ? 'gutty' : 'place';
    out.push({ key: 'old1' + phase + (blinkAt(f, 31) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, OLD1, {
        expr0: phase === 'feather' ? 'grin' : f < 340 ? 'shock' : 'grin', look: 0.35, blink: blinkAt(f, 31), seed: 31, facing: 1,
        headTilt: phase === 'place' ? 8 : 2,
        L: 'hang', R: phase === 'place' ? { kind: 'grab', t: [452, 930] } : { kind: 'grab', t: [415, 600] },
      });
      if (phase === 'feather') drawBall(p, 425, 575, 40, 'featherie');
      else if (phase === 'gutty') drawBall(p, 425, 575, 40, 'smooth');
      else { p.poly([[444, 975], [460, 975], [452, 958]], '#c0303a', 3); drawBall(p, 452, 948, 14, 'smooth'); }
    }, x: -30, y: 0.05, z: 2, s: 1.02, tint, order: 3, ground: 0.05 });
    out.push({ key: 'old2' + (f >= 325 ? 's' : 'n') + (blinkAt(f, 32) > 0 ? 'b' : ''), draw: (p) => {
      drawClub(p, [372, 660], [430, 950]);
      T.poseFront(p, OLD2, {
        expr0: f >= 325 && f < 360 ? 'shock' : 'neutral', look: 0.3, blink: blinkAt(f, 32), seed: 32, facing: 1,
        L: 'hang', R: { kind: 'grab', t: [372, 660] },
      });
    }, x: -33, y: 0.05, z: 3.6, s: 1.0, tint, order: 3, ground: 0.05 });
  }

  // common-sense station: golfer cradles shiny ball, rubs it, points down fairway
  if (f >= 440 && f < 600) {
    const pointing = f >= 543;
    out.push({ key: 'sense' + (pointing ? 'p' : 'r') + q(Math.sin(f * 0.4), 1) + (blinkAt(f, 41) > 0 ? 'b' : ''), draw: (p) => {
      const rub = Math.sin(f * 0.4) * 6;
      T.poseFront(p, P1, {
        expr0: 'grin', look: pointing ? 0.55 : 0.3, blink: blinkAt(f, 41), seed: 41, facing: 1, headTilt: pointing ? -3 : 6,
        L: pointing ? 'point' : { kind: 'grab', t: [392, 612] }, R: { kind: 'grab', t: [410 + rub, 606] },
      });
      drawBall(p, 405 + rub * 0.3, 590, 40, 'smooth');
    }, x: -5, y: 0.05, z: 2, s: 1.02, tint, order: 3, ground: 0.05 });
  }

  // comparison station: two players, shiny vs scuffed
  if (f >= 560 && f < 800) {
    const noticed = f >= 593;
    out.push({ key: 'p1' + q(f / 3, 0) + (blinkAt(f, 51) > 0 ? 'b' : ''), draw: swingCard(T, P1, 51, f, 700, 'smooth', f >= 742 ? 'shock' : 'neutral'),
      x: 19, y: 0.05, z: 2, s: 1.02, tint, order: 3, ground: 0.05 });
    out.push({ key: 'p2' + q(f / 3, 0) + (blinkAt(f, 52) > 0 ? 'b' : ''), draw: f < 652
      ? (p) => { T.poseFront(p, P2, { expr0: noticed ? 'shock' : 'neutral', look: 0.35, blink: blinkAt(f, 52), seed: 52, facing: 1, L: 'hang', R: { kind: 'grab', t: [415, 600] } }); drawBall(p, 425, 575, 40, 'scuffed'); }
      : swingCard(T, P2, 52, f, 731, 'scuffed', f >= 742 ? 'laugh' : 'neutral'),
      x: 21.8, y: 0.05, z: 3.6, s: 1.02, tint, order: 3, ground: 0.05 });
  }

  // aerodynamics watchers
  if (f >= 760 && f < 1150) {
    const chute = f >= 1093;
    out.push({ key: 'watchS' + (chute ? 'c' : f >= 909 ? 's' : 'n') + (blinkAt(f, 61) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, WATCH, {
      expr0: chute ? 'shock' : f >= 909 ? 'nervous' : 'neutral', look: 0.45, blink: blinkAt(f, 61), seed: 61, facing: 1,
      tilt: chute ? -4 : 0, L: f >= 909 ? 'point' : 'hang', R: chute ? 'up' : 'hang' }),
      x: 57, y: 0.05, z: 4.2, s: 1.02, tint, order: 3, ground: 0.05 });
  }
  if (f >= 1110 && f < 1360) {
    out.push({ key: 'watchD' + (f >= 1207 ? 'h' : f >= 1162 ? 'd' : 'n') + (blinkAt(f, 61) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, WATCH, {
      expr0: f >= 1207 ? 'grin' : f >= 1162 ? 'shock' : 'neutral', look: 0.45, blink: blinkAt(f, 61), seed: 61, facing: 1,
      tilt: f >= 1207 ? 3 : 0, L: 'hang', R: f >= 1162 ? 'point' : 'hang' }),
      x: 82, y: 0.05, z: 4.2, s: 1.02, tint, order: 3, ground: 0.05 });
  }
  return out;
};

export const fxAt = (f, T) => {
  const out = [];
  const W = worldAt(f);
  // landing dust puffs
  for (const [at, x, z] of [[199, -45, 1.2], [760, 32, 1.4], [790, 48, 1.8], [1425, 148.6, 0.6]]) {
    const d = f - at;
    if (d >= 0 && d < 20) {
      const ph = d / 20;
      out.push({ key: 'dust' + at + q(ph, 2), draw: (p) => { p.dot(300, 500, 55 * (0.4 + ph), '#d8cbb2'); },
        x, y: 0.5 + ph, z, s: 0.14 + ph * 0.1, blob: false, shadow: false, alpha: 0.5 * (1 - ph), order: 5 });
    }
  }
  // sparkle on the polished shiny ball
  if (f >= 470 && f < 560 && (f % 24) < 8) {
    out.push({ key: 'spark' + q(f / 24, 0), draw: (p) => T.fxNote(p, 0, '#fff6c8'), x: -4.6, y: 1.7, z: 2.4, s: 0.1, blob: false, shadow: false, order: 5 });
  }
  // birds over the fairway (ambient life)
  for (const [dx, dy, ph0] of [[0, 0, 0], [3, 1, 0.4], [-2.5, 1.6, 0.8]]) {
    const t = q(((f * 0.01 + ph0) % 1), 2);
    out.push({ key: 'bird' + dx + t, draw: (p) => T.fxNote(p, 0, '#e8e4da'), x: -90 + t * 260 + dx, y: 17 + dy + Math.sin(t * 6.28) * 0.8, z: -6 + dx, s: 0.07, blob: false, shadow: false, order: 5 });
  }
  return out;
};
