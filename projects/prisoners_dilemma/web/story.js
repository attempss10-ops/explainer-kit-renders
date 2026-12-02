// Prisoners dilemma short: ONE continuous police-station map, NO cuts. 42.264 s, 30 fps, TOTAL 1268, 138 words.
// Layout per REFERENCE_RESEARCH.md: vault street x=-16, Room A x=-2, Room B x=5, office x=11, cells x=17/21.5.
export const FPS = 30, TOTAL = 1268, DECK = 0;
export const SHOTS = [{ id: 'station', a: 0, b: 1267, light: 'day' }];
export const shotAt = (f) => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const seg = (f, a, b, c, d) => smooth(ramp(f, a, b)) * (1 - smooth(ramp(f, c, d)));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

const DAY = { az: 125, el: 42, sky: '#ffe9c8', ground: '#8a7a66', hemi: 1.3, sun: '#fff3d6', sunI: 2.6, fog: '#f2e4c8', fogNear: 70, fogFar: 420, skyTop: '#5a9ad8', skyHor: '#fdeed3', sat: 1.12, vig: 0.08, lift: '#161310', shadowExt: 45, lamp: 0.35, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff' };
export const LIGHTS = { day: DAY };
export const lightFor = (S, f) => DAY;

const CAMK = [
  { f: 0, pos: [-16, 1.5, 0.8], look: [-16, 1.05, -2.6], fov: 46 },
  { f: 145, pos: [-16, 1.46, 0.6], look: [-16, 1.02, -2.6], fov: 46 },
  { f: 200, pos: [-6, 2.2, 2.2], look: [-2, 1.1, -2.6], fov: 50 },
  { f: 260, pos: [-2, 1.5, 0.7], look: [-2, 1.0, -2.6], fov: 46 },
  { f: 440, pos: [-2, 1.45, -0.4], look: [-2, 0.95, -2.5], fov: 46 },
  { f: 560, pos: [-2, 1.5, 0.7], look: [-2, 1.0, -2.6], fov: 46 },
  { f: 680, pos: [-2, 1.5, 0.6], look: [-2, 1.05, -2.6], fov: 45 },
  { f: 810, pos: [-2, 1.4, -0.5], look: [-2, 0.9, -2.5], fov: 46 },
  { f: 977, pos: [-2, 1.42, -0.3], look: [-1.9, 0.92, -2.5], fov: 46 },
  { f: 1003, pos: [1.5, 2.4, 2.8], look: [5, 1.1, -2.6], fov: 50 },
  { f: 1025, pos: [5, 1.5, 0.7], look: [5, 1.0, -2.6], fov: 46 },
  { f: 1065, pos: [1.5, 3.0, 11], look: [1.5, 0.9, -2.6], fov: 58 },
  { f: 1098, pos: [1.5, 3.0, 11], look: [1.5, 0.9, -2.6], fov: 58 },
  { f: 1103, pos: [12, 2.4, 2.8], look: [19, 1.1, -2.4], fov: 50 },
  { f: 1154, pos: [17, 1.5, 2.8], look: [17, 1.0, -2.6], fov: 46 },
  { f: 1195, pos: [21.5, 1.5, 2.8], look: [21.5, 1.0, -2.6], fov: 46 },
  { f: 1211, pos: [0, 2.6, 3.6], look: [-10, 1.2, -2.6], fov: 50 },
  { f: 1267, pos: [-16, 1.5, 0.8], look: [-16, 1.05, -2.6], fov: 46 },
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

const A_POS = [[0, -16.6, 0, -2.2], [100, -16.6, 0, -2.2], [200, -2, 0, -3.0], [1103, -2, 0, -3.0], [1154, 17, 0, -2.6], [1211, 17, 0, -2.6], [1267, -16.6, 0, -2.2]];
const B_POS = [[0, -15.2, 0, -2.2], [100, -15.2, 0, -2.2], [200, 5, 0, -3.0], [1103, 5, 0, -3.0], [1154, 21.5, 0, -2.6], [1211, 21.5, 0, -2.6], [1267, -15.2, 0, -2.2]];
const D_POS = [[0, -8, 0, -1.6], [200, -0.6, 0, -2.0], [260, -0.55, 0, -2.25], [1000, -0.55, 0, -2.25], [1065, 11, 0, -2.4], [1267, 11, 0, -2.4]];
const O_POS = [[0, -14.4, 0, -2.0], [145, -14.4, 0, -2.0], [200, -6, 0, -1.4], [600, 8, 0, -1.4], [1000, -6, 0, -1.4], [1211, -14.4, 0, -2.0], [1267, -14.4, 0, -2.0]];

const TY = 0.83; // table top
export const worldAt = (f) => {
  const W = {};
  const aPos = track(A_POS, f), bPos = track(B_POS, f), dPos = track(D_POS, f);
  W.bagDrop = smooth(ramp(f, 39, 52));
  W.doorA = seg(f, 90, 110, 190, 215); // closes on "trick", reopens for entry travel
  W.doorB = seg(f, 95, 115, 190, 215);
  W.card1 = f < 355 ? null : { pos: lerp3([-2.1, 1.05, -2.1], [-2.28, TY, -2.38], smooth(ramp(f, 355, 369))), vis: true };
  W.deal = f < 420 ? null : { pos: lerp3([-2, TY, -2.02], [-2, TY, -2.32], smooth(ramp(f, 425, 440))), vis: true };
  W.cardFree = f < 480 ? null : { pos: f < 796 ? lerp3([-1.9, 1.05, -2.1], [-1.72, TY, -2.38], smooth(ramp(f, 480, 494))) : lerp3([-1.72, TY, -2.38], [-1.72, TY, -2.18], smooth(ramp(f, 796, 810))), vis: true };
  W.card10 = f < 524 ? null : f < 895 ? { pos: f < 564 ? lerp3([-2.1, 1.05, -2.1], [-2.28, TY, -2.18], smooth(ramp(f, 524, 538))) : lerp3([-2.28, TY, -2.18], [-2.28, TY, -2.52], smooth(ramp(f, 564, 580))), vis: true } : { pos: lerp3([-2.28, TY, -2.52], [-2.62, TY, -2.6], smooth(ramp(f, 895, 910))), vis: true };
  W.card5 = f < 895 ? null : { pos: lerp3([-2.1, 1.05, -2.1], [-2.28, TY, -2.38], smooth(ramp(f, 895, 910))), vis: true };
  W.card1B = f < 1003 ? null : { pos: [4.72, TY, -2.38], vis: true };
  W.cardFreeB = f < 1010 ? null : { pos: lerp3([5.28, TY, -2.38], [5.28, TY, -2.18], smooth(ramp(f, 1010, 1025))), vis: true };
  W.btnA = f >= 1079 && f < 1095 ? 1 : 0;
  W.btnB = f >= 1079 && f < 1095 ? 1 : 0;
  W.cellA = smooth(ramp(f, 1140, 1154));
  W.cellB = smooth(ramp(f, 1144, 1158));
  W.card5cell = f < 1178 ? null : { pos: lerp3([17, 1.2, -1.6], [17, 0.5, -2.5], smooth(ramp(f, 1178, 1184))), vis: true };
  W.card5cellB = f < 1180 ? null : { pos: lerp3([21.5, 1.2, -1.6], [21.5, 0.5, -2.5], smooth(ramp(f, 1180, 1186))), vis: true };
  W.lamp = 0.35;
  W.sunZ = camAt(f).look[2] - 160;
  W.ov = { a: null, b: null };
  const ov = (tip, sh, kind, patch) => ({ tip, elbow: [(sh[0] + tip[0]) / 2 + 0.12, (sh[1] + tip[1]) / 2 - 0.05, (sh[2] + tip[2]) / 2 + 0.15], shoulder: sh, patch: patch ? tip : null, kind });
  const dSh = [dPos[0] + 0.25, 1.3, dPos[2] + 0.1], aSh = [aPos[0] + 0.25, 1.3, aPos[2] + 0.1], bSh = [bPos[0] - 0.25, 1.3, bPos[2] + 0.1];
  if (f >= 352 && f <= 382 && W.card1) W.ov.a = ov([W.card1.pos[0], W.card1.pos[1] + 0.03, W.card1.pos[2]], dSh, 'press', f >= 369);
  if (f >= 420 && f <= 455 && W.deal) W.ov.a = ov([W.deal.pos[0], W.deal.pos[1] + 0.02, W.deal.pos[2]], dSh, 'palm', f >= 440);
  if (f >= 477 && f <= 508 && W.cardFree) W.ov.a = ov([W.cardFree.pos[0], W.cardFree.pos[1] + 0.03, W.cardFree.pos[2]], dSh, 'press', f >= 494);
  if (f >= 793 && f <= 828 && W.cardFree) W.ov.a = ov([W.cardFree.pos[0], W.cardFree.pos[1] + 0.03, W.cardFree.pos[2]], aSh, 'press', f >= 810);
  if (f >= 892 && f <= 925 && W.card5) W.ov.a = ov([W.card5.pos[0], W.card5.pos[1] + 0.03, W.card5.pos[2]], aSh, 'press', f >= 910);
  if (f >= 1007 && f <= 1040 && W.cardFreeB) W.ov.b = ov([W.cardFreeB.pos[0], W.cardFreeB.pos[1] + 0.03, W.cardFreeB.pos[2]], bSh, 'press', f >= 1025);
  if (f >= 1062 && f <= 1098) {
    W.ov.a = ov([-1.55, 0.9 - (f >= 1079 ? 0.03 : 0), -2.55], aSh, 'press', f >= 1079 && f <= 1095);
    W.ov.b = ov([5.55, 0.9 - (f >= 1079 ? 0.03 : 0), -2.55], bSh, 'press', f >= 1079 && f <= 1095);
  }
  if (f >= 1137 && f <= 1168) W.ov.a = ov([16.4, 1.1, -1.45], [17.25, 1.3, -2.5], 'palm', f >= 1154);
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
  const aPos = track(A_POS, f), bPos = track(B_POS, f), dPos = track(D_POS, f), oPos = track(O_POS, f);
  const aWalk = moving(A_POS, f), bWalk = moving(B_POS, f), dWalk = moving(D_POS, f), oWalk = moving(O_POS, f);
  let A = { expr: 'attentive', look: 0.4, facing: 1, headTilt: 5, R: 'carry', stoop: 0.15 };
  if (f < 39) A = { expr: 'smug', look: 0.3, facing: 1, headTilt: 4, R: 'carry', L: 'carry', stoop: 0.1 };
  else if (f < 145) A = { expr: 'shock', look: 0.5, facing: 1, headTilt: 3, R: 'palmout', stoop: 0.2 };
  else if (f < 260) A = { expr: 'worried', look: 0.3, facing: 1, headTilt: 7, R: 'table', stoop: 0.3 };
  else if (f < 440) A = { expr: f >= 366 ? 'relief' : 'worried', look: 0.3, facing: 1, headTilt: 6, R: 'table', stoop: 0.3 };
  else if (f < 564) A = { expr: f >= 491 ? 'delighted' : 'curious', look: 0.3, facing: 1, headTilt: 5, R: 'table', stoop: 0.25 };
  else if (f < 660) A = { expr: 'worried', look: 0.2, facing: 1, headTilt: 8, R: 'table', stoop: 0.35 };
  else if (f < 731) A = { expr: 'puzzled', look: 0, facing: 0, headTilt: 5, R: 'press', stoop: 0.2 };
  else if (f < 934) A = { expr: f >= 907 ? 'realization' : 'puzzled', look: 0.3, facing: 1, headTilt: 7, R: 'hide', stoop: 0.3 };
  else if (f < 1062) A = { expr: 'duty', look: 0.3, facing: 1, headTilt: 5, R: 'press', stoop: 0.25 };
  else if (f < 1154) A = { expr: f >= 1079 ? 'shock' : 'duty', look: 0.3, facing: 1, headTilt: 5, R: 'hide', stoop: 0.25 };
  else if (f < 1211) A = { expr: 'exhausted', look: 0.2, facing: 1, headTilt: 9, R: 'table', stoop: 0.45 };
  else A = { expr: 'smug', look: 0.3, facing: 1, headTilt: 4, R: 'carry', L: 'carry', stoop: 0.1 };
  out.push(R(T, 'hero', { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5, [1070, 1090]), bob: bob(f), walk: aWalk, phase: f / 18, ...A }, aPos, { s: CS }));
  let B = { expr: 'attentive', look: -0.3, facing: -1, headTilt: 5, R: 'carry', stoop: 0.15 };
  if (f < 39) B = { expr: 'smug', look: -0.3, facing: -1, headTilt: 4, R: 'carry', L: 'carry', stoop: 0.1 };
  else if (f < 260) B = { expr: 'shock', look: -0.4, facing: -1, headTilt: 4, R: 'table', stoop: 0.3 };
  else if (f < 1003) B = { expr: f >= 600 ? 'puzzled' : 'worried', look: -0.3, facing: -1, headTilt: 7, R: 'table', stoop: 0.3 };
  else if (f < 1062) B = { expr: 'realization', look: -0.3, facing: -1, headTilt: 6, R: 'hide', stoop: 0.3 };
  else if (f < 1154) B = { expr: f >= 1079 ? 'shock' : 'duty', look: -0.3, facing: -1, headTilt: 5, R: 'hide', stoop: 0.25 };
  else if (f < 1211) B = { expr: 'exhausted', look: -0.2, facing: -1, headTilt: 9, R: 'table', stoop: 0.45 };
  else B = { expr: 'smug', look: -0.3, facing: -1, headTilt: 4, R: 'carry', L: 'carry', stoop: 0.1 };
  out.push(R(T, 'neighbour', { seed: 9, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 9, [1070, 1090]), bob: bob(f + 7), walk: bWalk, phase: f / 18 + 0.4, ...B }, bPos, { s: CS }));
  let D = { expr: 'stern', look: 0.3, facing: 1, headTilt: 3, R: 'table', stoop: 0.1 };
  if (f >= 420 && f <= 455) D = { expr: 'stern', look: 0.3, facing: 1, headTilt: 4, R: 'hide', stoop: 0.2 };
  else if (f >= 480 && f < 564) D = { expr: 'smug', look: 0.3, facing: 1, headTilt: 3, R: 'point' };
  else if (f >= 660 && f < 731) D = { expr: 'attentive', look: 0.2, facing: 1, headTilt: 4, R: 'table' };
  out.push(R(T, 'older', { seed: 13, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 13), bob: bob(f + 3), walk: dWalk, phase: f / 18, ...D }, dPos, { s: CS }));
  out.push(R(T, 'heroOld', { seed: 17, expr: 'duty', look: -0.3, facing: -1, headTilt: 4, stoop: 0.15, R: f < 145 ? 'point' : 'hang', blink: blinkAt(f, 17), bob: bob(f + 5), walk: oWalk, phase: f / 18 }, oPos, { s: CS * 0.98 }));
  return out;
};
export const fxAt = (f, T) => [];
