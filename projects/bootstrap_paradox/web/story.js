// Bootstrap paradox short: ONE continuous garage/lab, NO cuts. 44.112 s, 30 fps, TOTAL 1324, 131 words.
// Layout per REFERENCE_RESEARCH.md: desk x=-14, portal ring x=-8, workbench x=2, time machine x=12.
export const FPS = 30, TOTAL = 1324, DECK = 0;
export const SHOTS = [{ id: 'garage', a: 0, b: 1323, light: 'day' }];
export const shotAt = (f) => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const seg = (f, a, b, c, d) => smooth(ramp(f, a, b)) * (1 - smooth(ramp(f, c, d)));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

const DAY = { az: 125, el: 42, sky: '#ffe9c8', ground: '#8a7a66', hemi: 1.3, sun: '#fff3d6', sunI: 2.6, fog: '#f2e4c8', fogNear: 70, fogFar: 420, skyTop: '#5a9ad8', skyHor: '#fdeed3', sat: 1.15, vig: 0.08, lift: '#161310', shadowExt: 45, lamp: 0.35, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff' };
const NIGHT = { az: 125, el: 42, sky: '#5a6ea8', ground: '#4a4438', hemi: 1.1, sun: '#a8bde8', sunI: 0.7, fog: '#7a8fc0', fogNear: 50, fogFar: 380, skyTop: '#2c3e6e', skyHor: '#8fa8d8', sat: 1.05, vig: 0.16, lift: '#100e14', shadowExt: 45, lamp: 1, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff' };
const hexL = (a, b, t) => { const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, '0')).join(''); };
const blendL = (a, b, t) => { const o = {}; for (const k in a) o[k] = typeof a[k] === 'string' && a[k][0] === '#' ? hexL(a[k], b[k], t) : lerp(a[k], b[k], t); return o; };
export const LIGHTS = { day: DAY, night: NIGHT };
export const lightFor = (S, f) => {
  let L = blendL(DAY, NIGHT, smooth(ramp(f, 260, 305)));
  L = blendL(L, DAY, smooth(ramp(f, 660, 705)));
  return L;
};

const CAMK = [
  { f: 0, pos: [-14.2, 1.5, 0.6], look: [-14.2, 1.05, -2.7], fov: 46 },
  { f: 145, pos: [-14.15, 1.46, 0.3], look: [-14.2, 1.02, -2.7], fov: 46 },
  { f: 253, pos: [-14.0, 1.4, 0.0], look: [-14.1, 1.0, -2.7], fov: 45 },
  { f: 300, pos: [-11, 2.2, 2.2], look: [-9, 1.3, -3], fov: 50 },
  { f: 365, pos: [-8.2, 1.5, 0.4], look: [-8.2, 1.3, -3.2], fov: 46 },
  { f: 420, pos: [-8.2, 1.5, 0.4], look: [-8.2, 1.3, -3.2], fov: 46 },
  { f: 445, pos: [-11.8, 1.5, 1.6], look: [-13.4, 1.0, -2.6], fov: 46 },
  { f: 566, pos: [-12.2, 1.5, 1.4], look: [-13.5, 1.0, -2.65], fov: 46 },
  { f: 654, pos: [-13.8, 1.45, 0.2], look: [-14.0, 1.0, -2.7], fov: 45 },
  { f: 700, pos: [-4, 2.6, 3.4], look: [0, 1.1, -2.6], fov: 50 },
  { f: 760, pos: [1.8, 1.5, 0.2], look: [1.8, 1.0, -2.8], fov: 46 },
  { f: 798, pos: [10.6, 1.6, 1.4], look: [11.4, 1.2, -2.6], fov: 46 },
  { f: 830, pos: [11.6, 1.55, 0.6], look: [11.8, 1.3, -2.8], fov: 46 },
  { f: 906, pos: [12, 1.6, -0.4], look: [12, 1.5, -3.0], fov: 45 },
  { f: 940, pos: [-2, 2.6, 3.6], look: [-10, 1.2, -2.8], fov: 50 },
  { f: 955, pos: [-13.2, 1.55, 1.6], look: [-13.8, 1.0, -2.7], fov: 46 },
  { f: 1009, pos: [-13.2, 1.55, 1.6], look: [-13.8, 1.0, -2.7], fov: 46 },
  { f: 1127, pos: [-13.6, 1.5, 0.9], look: [-14.0, 1.0, -2.7], fov: 46 },
  { f: 1253, pos: [-11, 1.8, 1.6], look: [-13.5, 1.05, -2.7], fov: 46 },
  { f: 1323, pos: [-14.2, 1.5, 0.6], look: [-14.2, 1.05, -2.7], fov: 46 },
];
export const camAt = (f) => {
  let c;
  if (f <= CAMK[0].f) c = { pos: [...CAMK[0].pos], look: [...CAMK[0].look], fov: CAMK[0].fov };
  else if (f >= CAMK[CAMK.length - 1].f) { const L = CAMK[CAMK.length - 1]; c = { pos: [...L.pos], look: [...L.look], fov: L.fov }; }
  else for (let i = 0; i < CAMK.length - 1; i++) if (f >= CAMK[i].f && f <= CAMK[i + 1].f) {
    const t = smooth((f - CAMK[i].f) / (CAMK[i + 1].f - CAMK[i].f)), a = CAMK[i], b = CAMK[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t) };
  }
  c.roll = 0; c.flash = 0; c.shadowAt = [...c.look];
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => { const c = camAt(f); return { focus: dist(c.pos, c.look), cinf: 0 }; };
export const PHASE = (f) => f / 30;

const track = (keys, f) => {
  if (f <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length - 1; i++) if (f >= keys[i][0] && f <= keys[i + 1][0]) {
    const t = smooth((f - keys[i][0]) / Math.max(1, keys[i + 1][0] - keys[i][0]));
    return keys[i].slice(1).map((v, j) => lerp(v, keys[i + 1][j + 1], t));
  }
  return keys[keys.length - 1].slice(1);
};
const moving = (keys, f) => { const a = track(keys, f), b = track(keys, f + 3); return Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.02 ? 1 : 0; };

const H_POS = [[0, -14.3, 0, -2.75], [660, -14.3, 0, -2.75], [720, 1.5, 0, -2.75], [765, 1.5, 0, -2.75], [790, 11.0, 0, -2.0], [880, 11.4, 0, -2.4], [906, 12, 0, -3.1], [920, 12, 0, -3.8], [935, -8, 0, -3.4], [960, -13.6, 0, -2.6], [1010, -13.6, 0, -2.6], [1080, -6, 0, -1.2], [1150, 30, 0, -1], [1323, 30, 0, -1]];
const O_POS = [[0, -8, 0, -3.6], [404, -8.0, 0, -3.15], [420, -9.2, 0, -2.7], [445, -12.6, 0, -2.5], [600, -12.6, 0, -2.5], [640, -9.5, 0, -2.8], [665, -8, 0, -3.5], [690, -8, 0, -3.9], [1323, -8, 0, -3.9]];
const Y_POS = [[0, 40, 0, -3], [900, 40, 0, -3], [930, -14.6, 0, -2.75], [1323, -14.6, 0, -2.75]];
const A_POS = [[0, 23.5, 0, -2.6], [1323, 23.5, 0, -2.6]];

const NB_DESK = [-13.55, 0.845, -2.35], NB_BENCH = [2.05, 0.965, -2.5], NB_FINAL = [-13.5, 0.845, -2.3];
const nbAt = (f, hPos, oPos) => {
  const hand = (p) => [p[0] + 0.3, 0.95, p[2] + 0.3];
  if (f < 434) return { pos: hand(oPos), ry: 0.3, open: 0, vis: f >= 400 };
  if (f < 445) return { pos: lerp3(hand(oPos), [NB_DESK[0], 1.05, NB_DESK[2]], smooth(ramp(f, 434, 445))), ry: 0.3, open: 0, vis: true };
  if (f < 452) { const t = ramp(f, 445, 452); return { pos: [NB_DESK[0], 1.05 - 0.205 * t + Math.sin(t * Math.PI) * 0.012, NB_DESK[2]], ry: 0.3, open: 0, vis: true }; }
  if (f < 566) return { pos: NB_DESK, ry: 0.3, open: 0, vis: true };
  if (f < 640) return { pos: lerp3(NB_DESK, hand(hPos), smooth(ramp(f, 566, 580))), ry: 0.3, open: 0, vis: true };
  if (f < 700) return { pos: lerp3(hand(hPos), [-14.05, 0.845, -2.4], smooth(ramp(f, 640, 655))), ry: 0.2, open: smooth(ramp(f, 650, 672)), vis: true };
  if (f < 840) return { pos: NB_BENCH, ry: 0.15, open: 1, vis: true };
  if (f < 906) return { pos: lerp3(NB_BENCH, hand(hPos), smooth(ramp(f, 840, 855))), ry: 0.15, open: 0, vis: true };
  if (f < 935) return { pos: hand(hPos), ry: 0.15, open: 0, vis: f < 918 };
  if (f < 956) return { pos: hand(hPos), ry: 0.15, open: 0, vis: true };
  if (f < 990) return { pos: lerp3(hand(hPos), [-13.95, 0.9, -2.5], smooth(ramp(f, 956, 976))), ry: 0.2, open: 0, vis: true };
  return { pos: lerp3([-13.95, 0.9, -2.5], NB_FINAL, smooth(ramp(f, 990, 1005))), ry: 0.2, open: 0, vis: true };
};

export const worldAt = (f) => {
  const W = {};
  const hPos = track(H_POS, f), oPos = track(O_POS, f);
  W.nb = nbAt(f, hPos, oPos);
  W.nbPage = f >= 700 && f < 840 ? (f - 700) / 140 : 0;
  W.portal = Math.max(seg(f, 309, 340, 640, 680), seg(f, 935, 960, 1010, 1040));
  W.portalSpin = f * 0.05;
  W.ringAngle = f * 0.02 + Math.max(0, f - 793) * 0.09;
  W.lever = smooth(ramp(f, 793, 812));
  W.machineOn = smooth(ramp(f, 798, 820));
  W.rollLift = seg(f, 73, 84, 110, 124);
  W.ball = f < 192 ? null : f < 200 ? [-14.05, 0.86, -2.4] : f < 226 ? (() => { const t = ramp(f, 200, 226); return [lerp(-14.05, -15.3, t), 0.86 + Math.sin(t * Math.PI) * 0.35 - t * 0.5, lerp(-2.4, -2.9, t)]; })() : [-15.3, 0.36, -2.9];
  W.calFlip = (f >= 190 && f < 253 ? (f - 190) / 63 : f >= 690 && f < 790 ? (f - 690) / 100 : 0);
  W.parts = smooth(ramp(f, 700, 790));
  W.lamp = lightFor(null, f).lamp;
  W.sunZ = camAt(f).look[2] - 160;
  W.ov = { a: null, b: null };
  const ov = (tip, sh, kind, patch) => ({ tip, elbow: [(sh[0] + tip[0]) / 2 + 0.12, (sh[1] + tip[1]) / 2 - 0.05, (sh[2] + tip[2]) / 2 + 0.15], shoulder: sh, patch: patch ? tip : null, kind });
  if (f >= 434 && f <= 460) { const nb = W.nb.pos; W.ov.a = ov([nb[0], nb[1] + 0.05, nb[2]], [oPos[0] + 0.25, 1.3, oPos[2] + 0.1], 'palm', f >= 445 && f <= 452); }
  if (f >= 560 && f <= 596) { const nb = W.nb.pos; W.ov.a = ov([nb[0], nb[1] + 0.04, nb[2]], [hPos[0] + 0.25, 1.3, hPos[2] + 0.1], 'press', f >= 566 && f <= 580); }
  if (f >= 720 && f <= 765) { const wx = NB_BENCH[0] - 0.05 + Math.sin(f * 0.55) * 0.045, wz = NB_BENCH[2] + 0.02 + Math.cos(f * 0.55) * 0.015; W.ov.a = ov([wx, NB_BENCH[1] + 0.03, wz], [hPos[0] + 0.25, 1.3, hPos[2] + 0.1], 'press', true); }
  if (f >= 785 && f <= 820) { const t = smooth(ramp(f, 793, 812)); W.ov.a = ov([11.05, 1.18 - t * 0.16, -1.85], [hPos[0] + 0.25, 1.3, hPos[2] + 0.1], 'palm', f >= 793); }
  if (f >= 950 && f <= 994) {
    const nb = W.nb.pos;
    W.ov.a = ov([nb[0] - 0.05, nb[1] - 0.01, nb[2]], [hPos[0] + 0.25, 1.3, hPos[2] + 0.1], 'palm', f >= 956 && f <= 986);
    if (f >= 962) W.ov.b = ov([nb[0] + 0.06, nb[1] + 0.04, nb[2]], [-14.35, 1.3, -2.65], 'press', f <= 990);
  }
  return W;
};

const blinkAt = (f, seed, suppress = null) => {
  if (suppress && f >= suppress[0] && f <= suppress[1]) return 0;
  const per = 84 + (seed * 17) % 51, ph = (f + seed * 13) % per;
  return ph < 2 ? 0.5 : ph < 4 ? 1 : 0;
};
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1] ?? 0, z: pos[2], ground: 0, blob: true, shadow: true, ...extra });
const bob = (f, a = 0.012) => q(a * Math.sin(f * 0.14), 3);
const CS = 1.0;

export const actorsAt = (f, T) => {
  const out = [];
  const hPos = track(H_POS, f), oPos = track(O_POS, f), yPos = track(Y_POS, f), aPos = track(A_POS, f);
  const hWalk = moving(H_POS, f), oWalk = moving(O_POS, f);
  let H = { expr: 'curious', look: 0.4, facing: 1, headTilt: 5, R: 'table', stoop: 0.2 };
  if (f < 73) H = { expr: 'attentive', look: 0.4, facing: 1, headTilt: 6, R: 'table', stoop: 0.3 };
  else if (f < 145) H = { expr: 'smug', look: 0.3, facing: 1, headTilt: 4, R: 'pinch', stoop: 0.2 };
  else if (f < 253) H = { expr: f >= 218 ? 'exhausted' : 'strain', look: 0.2, facing: 1, headTilt: 9, R: f >= 218 ? 'cover' : 'pinch', stoop: 0.4 };
  else if (f < 365) H = { expr: f >= 320 ? 'shock' : 'attentive', look: -0.5, facing: -1, headTilt: 3, R: 'palmout', stoop: 0.1 };
  else if (f < 500) H = { expr: f >= 445 ? 'realization' : 'shock', look: -0.4, facing: -1, headTilt: 4, R: 'table', stoop: 0.25 };
  else if (f < 600) H = { expr: 'curious', look: -0.3, facing: -1, headTilt: 5, R: 'hide', stoop: 0.3 };
  else if (f < 677) H = { expr: 'puzzled', look: 0, facing: 0, headTilt: 5, R: 'pinch', stoop: 0.25 };
  else if (f < 798) H = { expr: f >= 760 ? 'delighted' : 'strain', look: 0.3, facing: 1, headTilt: 8, R: 'hide', stoop: 0.35 };
  else if (f < 906) H = { expr: f >= 830 ? 'duty' : 'relief', look: 0.3, facing: 1, headTilt: 4, R: 'hide', L: 'carry', stoop: 0.15 };
  else if (f < 1010) H = { expr: 'stern', look: -0.3, facing: -1, headTilt: 3, R: 'hide', stoop: 0.1 };
  else H = { expr: 'duty', look: 0.3, facing: 1, headTilt: 3 };
  if (f >= 560 && f <= 596) H.R = 'hide';
  if (f >= 785 && f <= 820) H.R = 'hide';
  const heroOutfit = f >= 760 ? 'heroOld' : 'hero';
  if (f < 1150) out.push(R(T, heroOutfit, { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5, [309, 340]), bob: bob(f), walk: hWalk, phase: f / 18, ...H }, hPos, { s: CS }));
  if (f >= 400 && f < 690) {
    let O = { expr: 'stern', look: -0.4, facing: -1, headTilt: 3, L: 'carry' };
    if (f >= 434 && f <= 460) O = { expr: 'stern', look: -0.3, facing: -1, headTilt: 4, R: 'hide', stoop: 0.2 };
    else if (f >= 516 && f < 560) O = { expr: 'duty', look: -0.4, facing: -1, headTilt: 3, R: 'point' };
    else if (f >= 560 && f < 600) O = { expr: 'stern', look: -0.4, facing: -1, headTilt: 3, R: 'palmout' };
    out.push(R(T, 'older', { seed: 9, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 9), bob: bob(f + 7), walk: oWalk, phase: f / 18 + 0.4, ...O }, oPos, { s: CS }));
  }
  if (f >= 930) {
    let Y = { expr: 'shock', look: 0.4, facing: 1, headTilt: 4, R: 'table', stoop: 0.2 };
    if (f >= 962 && f < 1010) Y = { expr: 'curious', look: 0.3, facing: 1, headTilt: 5, R: 'hide', stoop: 0.3 };
    else if (f >= 1010 && f < 1200) Y = { expr: 'puzzled', look: 0.3, facing: 1, headTilt: 6, R: 'pinch', stoop: 0.3 };
    else if (f >= 1200 && f < 1253) Y = { expr: 'realization', look: 0, facing: 0, headTilt: 4, R: 'shrug', L: 'shrug' };
    else if (f >= 1253) Y = { expr: 'smile', look: 0.3, facing: 1, headTilt: 4, R: 'table', stoop: 0.2 };
    out.push(R(T, 'hero', { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5), bob: bob(f + 2), phase: f / 18, ...Y }, yPos, { s: CS }));
  }
  out.push(R(T, 'neighbour', { seed: 13, expr: 'duty', look: 0.3, facing: 1, headTilt: 6, stoop: 0.3, R: 'pinch', blink: blinkAt(f, 13), bob: bob(f + 3), phase: f / 18 }, aPos, { s: CS * 0.98 }));
  return out;
};
export const fxAt = (f, T) => [];
