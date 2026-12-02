// Hanging paradox short: ONE continuous prison block, NO cuts. 47.688 s, 30 fps, TOTAL 1431, 134 words.
// Layout per REFERENCE_RESEARCH.md: court bench x=-16, corridor, hero cell x=14, far cells to x=44.
export const FPS = 30, TOTAL = 1431, DECK = 0;
export const SHOTS = [{ id: 'block', a: 0, b: 1430, light: 'day' }];
export const shotAt = (f) => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const seg = (f, a, b, c, d) => smooth(ramp(f, a, b)) * (1 - smooth(ramp(f, c, d)));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

const DAY = { az: 125, el: 42, sky: '#d8efff', ground: '#8a8f96', hemi: 1.25, sun: '#fff3d6', sunI: 3.0, fog: '#e3f2fb', fogNear: 70, fogFar: 420, skyTop: '#4a97e6', skyHor: '#eef8ff', sat: 1.18, vig: 0.06, lift: '#161310', shadowExt: 45, lamp: 0.25, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff' };
const NIGHT = { az: 125, el: 42, sky: '#5a6ea8', ground: '#4a5058', hemi: 1.05, sun: '#a8bde8', sunI: 0.75, fog: '#7a8fc0', fogNear: 50, fogFar: 380, skyTop: '#2c3e6e', skyHor: '#8fa8d8', sat: 1.05, vig: 0.16, lift: '#100e14', shadowExt: 45, lamp: 1, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff' };
const hexL = (a, b, t) => { const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, '0')).join(''); };
const blendL = (a, b, t) => { const o = {}; for (const k in a) o[k] = typeof a[k] === 'string' && a[k][0] === '#' ? hexL(a[k], b[k], t) : lerp(a[k], b[k], t); return o; };
export const LIGHTS = { day: DAY, night: NIGHT };
export const lightFor = (S, f) => {
  // opening cell = night lamp; court = day; reasoning = night; noon reveal bright; loop-back = opening night
  let L = blendL(NIGHT, DAY, smooth(ramp(f, 185, 232)));
  L = blendL(L, NIGHT, smooth(ramp(f, 355, 410)));
  L = blendL(L, DAY, smooth(ramp(f, 1080, 1153)));
  L = blendL(L, NIGHT, smooth(ramp(f, 1360, 1421)));
  return L;
};

const CAMK = [
  { f: 0, pos: [13.8, 1.45, 1.2], look: [13.95, 1.15, -2.8], fov: 46 },
  { f: 122, pos: [13.85, 1.42, 0.8], look: [13.95, 1.12, -2.8], fov: 46 },
  { f: 169, pos: [13.9, 1.38, 0.2], look: [13.7, 1.05, -2.5], fov: 45 },
  { f: 193, pos: [6, 3.0, 5.6], look: [-6, 1.2, -2], fov: 50 },
  { f: 232, pos: [-15.3, 1.8, 1.6], look: [-16, 1.3, -2.8], fov: 46 },
  { f: 345, pos: [-15.4, 1.7, 1.1], look: [-16, 1.3, -2.9], fov: 45 },
  { f: 381, pos: [2, 2.7, 5.8], look: [12, 1.2, -2], fov: 50 },
  { f: 402, pos: [14.0, 1.5, 0.9], look: [14.35, 1.2, -3.4], fov: 46 },
  { f: 551, pos: [14.0, 1.48, 0.8], look: [14.3, 1.18, -3.2], fov: 46 },
  { f: 622, pos: [14.4, 1.45, -0.2], look: [14.6, 1.42, -3.8], fov: 44 },
  { f: 840, pos: [14.25, 1.45, -0.2], look: [14.45, 1.42, -3.8], fov: 44 },
  { f: 1046, pos: [14.1, 1.48, 0.2], look: [14.25, 1.2, -3.4], fov: 46 },
  { f: 1099, pos: [13.3, 1.25, 0.1], look: [13.5, 0.85, -3.2], fov: 45 },
  { f: 1153, pos: [13.5, 1.3, 0.3], look: [13.6, 0.95, -3.2], fov: 45 },
  { f: 1189, pos: [9.4, 1.5, 0.6], look: [11.2, 1.2, -2.2], fov: 45 },
  { f: 1215, pos: [9.4, 1.5, 0.6], look: [11.2, 1.2, -2.2], fov: 45 },
  { f: 1221, pos: [12.6, 1.5, 1.2], look: [13.2, 1.1, -2.6], fov: 46 },
  { f: 1264, pos: [13.9, 1.45, 0.6], look: [13.95, 1.1, -3.0], fov: 46 },
  { f: 1277, pos: [13.9, 1.45, 0.6], look: [13.95, 1.1, -3.0], fov: 46 },
  { f: 1299, pos: [0, 2.8, 5.8], look: [-12, 1.2, -2], fov: 50 },
  { f: 1337, pos: [-14.4, 1.75, 1.3], look: [-16, 1.3, -2.8], fov: 46 },
  { f: 1358, pos: [5, 2.6, 5.2], look: [12, 1.2, -2], fov: 50 },
  { f: 1421, pos: [13.8, 1.45, 1.2], look: [13.95, 1.15, -2.8], fov: 46 },
  { f: 1430, pos: [13.8, 1.45, 1.2], look: [13.95, 1.15, -2.8], fov: 46 },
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

// positions [frame, x, y, z]
const P_POS = [[0, 13.3, 0, -2.3], [169, 13.3, 0, -2.3], [232, -15.6, 0, -0.55], [345, -15.6, 0, -0.55], [402, 14.35, 0, -2.1], [600, 14.35, 0, -2.1], [622, 14.53, 0, -2.75], [700, 14.2, 0, -2.75], [812, 14.13, 0, -2.75], [867, 13.73, 0, -2.75], [989, 13.7, 0, -2.75], [1013, 13.33, 0, -2.75], [1033, 12.95, 0, -2.75], [1066, 13.15, 0.52, -3.05], [1247, 13.15, 0.52, -3.05], [1277, 13.0, 0, -2.5], [1337, -16, 0, -0.55], [1421, 13.3, 0, -2.3], [1430, 13.3, 0, -2.3]];
const J_POS = [[0, -16, 0.45, -3.05], [1430, -16, 0.45, -3.05]];
const E_POS = [[0, 26, 0, -0.1], [40, 10.5, 0, -2.2], [90, 10.5, 0, -2.2], [169, 24, 0, -0.1], [1150, 24, 0, -0.1], [1175, 10.5, 0, -2.2], [1299, 10.5, 0, -2.2], [1430, 26, 0, -0.1]];
const G_POS = [[0, -6, 0, 0.6], [200, -18.6, 0, -0.2], [345, -18.6, 0, -0.2], [402, 13.4, 0, -0.9], [430, 8, 0, 0.6], [1430, 8, 0, 0.6]];

export const TILE_X = [13.55, 13.95, 14.35, 14.75, 15.15]; // MON TUE WED THU FRI
export const TILE_Y = 1.55, TILE_Z = -3.82;
const X_AT = [1033, 1013, 989, 812, 622]; // contact frame per tile index
const LIGHT_AT = [353, 358, 363, 367, 370];
const tileState = (f, i) => {
  const reset = smooth(ramp(f, 1380, 1421));
  const light = (0.22 + 0.78 * smooth(ramp(f, LIGHT_AT[i], LIGHT_AT[i] + 8))) * (1 - reset) + 0.22 * reset;
  const c = X_AT[i];
  const s1 = smooth(ramp(f, c, c + 8)) * (1 - reset);
  const s2 = smooth(ramp(f, c + 8, c + 16)) * (1 - reset);
  const dim = 1 - 0.45 * s2;
  return { light, s1, s2, dim };
};
const xTip = (i, f) => {
  const cx = TILE_X[i], c = X_AT[i];
  const a = [cx - 0.11, TILE_Y + 0.11, TILE_Z + 0.03], b = [cx + 0.11, TILE_Y - 0.11, TILE_Z + 0.03];
  const d = [cx - 0.11, TILE_Y - 0.11, TILE_Z + 0.03], e = [cx + 0.11, TILE_Y + 0.11, TILE_Z + 0.03];
  if (f < c + 8) return lerp3(a, b, smooth(ramp(f, c, c + 8)));
  return lerp3(d, e, smooth(ramp(f, c + 8, c + 16)));
};
const markerTip = (f, pPos) => {
  const rest = [pPos[0] + 0.25, 0.95, pPos[2] + 0.25];
  const stool = [13.0, 0.62, -2.2];
  if (f < 583) return stool;
  if (f < 591) return lerp3(stool, rest, smooth(ramp(f, 583, 591)));
  const order = [4, 3, 2, 1, 0]; // FRI THU WED TUE MON
  let prev = rest;
  for (const i of order) {
    const c = X_AT[i];
    if (f < c - 8) return lerp3(prev, [TILE_X[i] - 0.11, TILE_Y + 0.11, TILE_Z + 0.03], smooth(ramp(f, c - 22, c - 8)));
    if (f <= c + 16) return xTip(i, f);
    prev = [TILE_X[i] + 0.11, TILE_Y + 0.11, TILE_Z + 0.03];
  }
  if (f < 1070) return lerp3(prev, stool, smooth(ramp(f, 1050, 1070)));
  return stool;
};

export const worldAt = (f) => {
  const W = {};
  const pPos = track(P_POS, f), ePos = track(E_POS, f);
  W.tiles = [0, 1, 2, 3, 4].map((i) => tileState(f, i));
  W.wedBurst = smooth(ramp(f, 1264, 1277)) * (1 - smooth(ramp(f, 1380, 1421)));
  W.wedGlow = seg(f, 1124, 1153, 1264, 1277);
  W.clockCourt = smooth(ramp(f, 260, 309)); // hands sweep to noon
  W.clockCell = smooth(ramp(f, 1066, 1148));
  W.gavel = (f >= 270 && f <= 290) ? Math.sin(clamp((f - 270) / 20) * Math.PI) : 0;
  W.paperUp = Math.max(seg(f, 225, 232, 330, 345), seg(f, 1308, 1316, 1330, 1337));
  W.doorShake = [1189, 1197, 1205].reduce((s, k) => s + (f >= k && f <= k + 6 ? Math.sin((f - k) * 2.2) * 0.012 * (1 - (f - k) / 6) : 0), 0);
  W.doorShadow = seg(f, 40, 56, 84, 100); // executioner shadow passes door window in hook
  W.lamp = lightFor(null, f).lamp;
  W.sunZ = camAt(f).look[2] - 160;
  W.marker = markerTip(f, pPos);
  W.ov = { mark: null, knock: null };
  if (f >= 583 && f <= 1070) {
    const tip = W.marker;
    const patchTile = [4, 3, 2, 1, 0].find((i) => f >= X_AT[i] && f <= X_AT[i] + 16);
    W.ov.mark = { tip, elbow: [pPos[0] + 0.5, 1.12, pPos[2] + 0.45], shoulder: [pPos[0] + 0.28, 1.25, pPos[2] + 0.25], patch: patchTile !== undefined ? tip : null, kind: 'press' };
  }
  if (f >= 1175 && f <= 1220) {
    const door = [11.3, 1.25, -2.2];
    const strikes = [1189, 1197, 1205];
    let k = 0;
    for (const s of strikes) k = Math.max(k, seg(f, s - 4, s, s, s + 4));
    const back = [11.05, 1.25, -2.2];
    const tip = lerp3(back, door, k);
    W.ov.knock = { tip, elbow: [ePos[0] + 0.1, 1.05, ePos[2] + 0.35], shoulder: [ePos[0] + 0.2, 1.32, ePos[2] + 0.1], patch: k > 0.9 ? door : null, kind: 'palm' };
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
  const pPos = track(P_POS, f), jPos = track(J_POS, f), ePos = track(E_POS, f), gPos = track(G_POS, f);
  const pWalk = moving(P_POS, f), eWalk = moving(E_POS, f), gWalk = moving(G_POS, f);
  const lying = f >= 1066 && f < 1247;
  let P = { expr: 'curious', look: 0.5, facing: 1, headTilt: 4, L: 'hang', R: 'hang' };
  if (f < 122) P = { expr: f >= 95 ? 'curious' : 'attentive', look: 0.6, facing: 1, headTilt: 4, R: f >= 90 ? 'table' : 'hang', stoop: 0.15 };
  else if (f < 193) P = { expr: 'worried', look: 0.2, facing: 1, headTilt: 5, R: 'table', stoop: 0.2 };
  else if (f < 345) P = { expr: f >= 278 ? 'surprise' : 'worried', look: -0.3, facing: -1, headTilt: 3, stoop: f >= 285 ? 0.25 : 0.05 };
  else if (f < 402) P = { expr: 'worried', look: 0.4, facing: 1, headTilt: 4 };
  else if (f < 490) P = { expr: f >= 457 ? 'squint' : 'attentive', look: 0.4, facing: 1, headTilt: 6, R: f >= 450 ? 'palmout' : 'hang', stoop: 0.2 };
  else if (f < 574) P = { expr: 'curious', look: 0, facing: 0, headTilt: 5, R: 'ask' };
  else if (f < 622) P = { expr: f >= 586 ? 'smug' : 'realization', look: 0.4, facing: 1, headTilt: 5, R: 'pinch', stoop: 0.3 };
  else if (f < 714) P = { expr: 'strain', look: 0.3, facing: 1, headTilt: 8, stoop: 0.3, L: 'hang', R: 'press' };
  else if (f < 812) P = { expr: f >= 742 ? 'delighted' : 'squint', look: 0.3, facing: 1, headTilt: 6, R: 'press', stoop: 0.2 };
  else if (f < 959) P = { expr: f >= 887 ? 'realization' : 'strain', look: 0.3, facing: 1, headTilt: 8, stoop: 0.3, R: 'press' };
  else if (f < 1066) P = { expr: 'delighted', look: 0.3, facing: 1, headTilt: 5, stoop: 0.2, R: 'press' };
  else if (f < 1247) P = { expr: 'exhausted', look: 0, facing: 0, headTilt: 10, blink: 1 };
  else if (f < 1299) P = { expr: f >= 1264 ? 'surprise' : 'worried', look: 0.3, facing: 1, headTilt: 4, R: 'table', stoop: 0.2 };
  else if (f < 1358) P = { expr: 'worried', look: -0.3, facing: -1, headTilt: 3 };
  else P = { expr: 'delighted', look: 0, facing: 0, headTilt: 4, R: 'ask' };
  if (f >= 583 && f <= 1070) P.R = 'hide';
  out.push(R(T, 'hero', { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: lying ? 1 : blinkAt(f, 5, [622, 700]), bob: lying ? q(0.006 * Math.sin(f * 0.09), 3) : bob(f), walk: pWalk, phase: f / 18, ...P }, pPos, { s: CS, roll: lying ? -1.25 : 0 }));
  // judge (bench station; visible at court beats)
  let J = { expr: 'stern', look: 0.4, facing: 1, headTilt: 2, R: 'pinch', L: 'table' };
  if (f >= 1299 && f < 1358) J = { expr: 'smug', look: 0.4, facing: 1, headTilt: 3, R: 'point' };
  if (f < 402 || (f >= 1299 && f < 1358)) out.push(R(T, 'stranger', { seed: 9, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 9), bob: bob(f + 7), phase: f / 18 + 0.4, ...J }, jPos, { s: CS }));
  // executioner (door beats + patrol)
  let E = { expr: 'stern', look: 0.5, facing: 1, headTilt: 3 };
  if (f >= 1175 && f <= 1220) E = { expr: 'strain', look: 0.5, facing: 1, headTilt: 5, R: 'hide', stoop: 0.2 };
  if (f < 200 || f >= 1100) out.push(R(T, 'neighbour', { seed: 21, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 21), bob: bob(f + 5), walk: eWalk, phase: f / 18, ...E }, ePos, { s: CS }));
  // guard escort + patrol
  out.push(R(T, 'landlord', { seed: 13, expr: 'duty', look: 0.3, facing: 1, headTilt: 4, stoop: 0.15, blink: blinkAt(f, 13), bob: bob(f + 3), walk: gWalk, phase: f / 18 }, gPos, { s: CS * 0.98 }));
  // ambient: far-cell prisoner pacing behind bars + clerk at bench desk
  const ax = 24 + Math.sin(f * 0.02) * 0.8;
  out.push(R(T, 'residentB', { seed: 17, expr: 'attentive', look: 0.3, facing: 1, headTilt: 5, blink: blinkAt(f, 17), bob: bob(f + 11), walk: 1, phase: f / 18 }, [ax, 0, -2.6], { s: CS * 0.96, tint: '#8a90a8' }));
  if (f < 402 || (f >= 1299 && f < 1358)) out.push(R(T, 'neighbour', { seed: 27, expr: 'attentive', look: 0.2, facing: 1, headTilt: 6, stoop: 0.3, R: 'pinch', blink: blinkAt(f, 27), bob: bob(f + 8), phase: f / 18 }, [-14.6, 0, -1.2], { s: CS * 0.94 }));
  return out;
};
export const fxAt = (f, T) => [];
