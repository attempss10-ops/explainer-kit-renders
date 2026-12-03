// Why the Rich Get Richer (One Chicken): ONE continuous farm-valley map, NO cuts. 53.52s, 30fps, TOTAL 1606, 159 words.
// Layout per REFERENCE_RESEARCH.md: G1 plot x=-8, G2 plot x=-3, G3 plot x=2, farm ground x=6..24, subject plane z=-2.
export const FPS = 30, TOTAL = 1606, DECK = 0;
export const SHOTS = [{ id: 'valley', a: 0, b: 1605, light: 'day' }];
export const shotAt = (f) => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const seg = (f, a, b, c, d) => smooth(ramp(f, a, b)) * (1 - smooth(ramp(f, c, d)));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

const DAY = { az: 125, el: 48, sky: '#dff2ff', ground: '#7fae56', hemi: 1.5, sun: '#fff3d6', sunI: 2.7, fog: '#e8f4ff', fogNear: 80, fogFar: 520, skyTop: '#4f9be0', skyHor: '#eaf7ff', sat: 1.14, vig: 0.07, lift: '#101408', shadowExt: 55, lamp: 0, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', sunDisc: '#fff7cc', sunSize: 0.012 };
export const LIGHTS = { day: DAY };
export const lightFor = (S, f) => DAY;

const CAMK = [
  { f: 0, pos: [-3, 3.4, 15], look: [-3, 1.0, -2], fov: 55 },
  { f: 150, pos: [-3, 3.0, 12], look: [-3, 1.0, -2], fov: 54 },
  { f: 238, pos: [-3, 2.6, 10], look: [-3, 1.0, -2], fov: 53 },
  { f: 288, pos: [-8, 2.0, 6.5], look: [-8, 0.9, -2], fov: 50 },
  { f: 366, pos: [-8, 1.7, 4.4], look: [-8, 0.8, -2], fov: 48 },
  { f: 453, pos: [-8, 1.9, 5.6], look: [-8, 0.9, -2], fov: 50 },
  { f: 570, pos: [-3, 1.9, 5.6], look: [-3, 0.9, -2], fov: 50 },
  { f: 729, pos: [-3.1, 1.6, 3.9], look: [-3.2, 0.7, -2.2], fov: 47 },
  { f: 844, pos: [-3, 2.0, 6.2], look: [-3, 0.9, -2], fov: 50 },
  { f: 909, pos: [2, 2.0, 6.2], look: [2, 0.9, -2], fov: 50 },
  { f: 991, pos: [-0.5, 1.9, 5.2], look: [-0.5, 0.9, -2], fov: 49 },
  { f: 1086, pos: [6, 2.4, 8.2], look: [6, 1.0, -2], fov: 52 },
  { f: 1176, pos: [8, 2.6, 9.5], look: [8, 1.0, -2], fov: 52 },
  { f: 1273, pos: [14, 4.6, 16], look: [14, 1.2, -3], fov: 55 },
  { f: 1402, pos: [12, 2.2, 7.2], look: [12, 0.9, -2], fov: 50 },
  { f: 1458, pos: [14, 1.8, 5.2], look: [14, 0.8, -2.2], fov: 48 },
  { f: 1518, pos: [13, 1.8, 4.8], look: [13, 0.9, -2], fov: 48 },
  { f: 1605, pos: [-3, 3.4, 15], look: [-3, 1.0, -2], fov: 55 },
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

const G1A_POS = [[0, -8.7, 0, -1.6], [1360, -8.7, 0, -1.6], [1402, 12.6, 0, -1.7], [1605, 12.6, 0, -1.7]];
const G1B_POS = [[0, -7.3, 0, -2.5], [1360, -7.3, 0, -2.5], [1402, 14.9, 0, -2.4], [1605, 14.9, 0, -2.4]];
const G2A_POS = [[0, -3.7, 0, -1.7], [930, -3.7, 0, -1.7], [991, -1.9, 0, -1.8], [1100, -1.9, 0, -1.8], [1180, -3.7, 0, -1.7], [1605, -3.7, 0, -1.7]];
const G2B_POS = [[0, -2.3, 0, -2.5], [1605, -2.3, 0, -2.5]];
const G3A_POS = [[0, 1.3, 0, -1.7], [930, 1.3, 0, -1.7], [991, -0.7, 0, -1.8], [1030, -0.7, 0, -1.8], [1086, 7.4, 0, -1.8], [1273, 11.4, 0, -1.6], [1473, 11.9, 0, -1.7], [1605, 11.9, 0, -1.7]];
const G3B_POS = [[0, 2.7, 0, -2.5], [930, 2.7, 0, -2.5], [991, 0.3, 0, -2.5], [1086, 9.0, 0, -2.5], [1273, 16.2, 0, -2.6], [1605, 16.2, 0, -2.6]];

export const worldAt = (f) => {
  const W = {};
  W.g1a = track(G1A_POS, f); W.g1b = track(G1B_POS, f);
  W.g2a = track(G2A_POS, f); W.g2b = track(G2B_POS, f);
  W.g3a = track(G3A_POS, f); W.g3b = track(G3B_POS, f);
  W.moneyScale = 1 - smooth(ramp(f, 90, 132));
  W.moneyVis = f < 140;
  W.resetGlow = seg(f, 18, 34, 120, 170);
  W.sunRise = seg(f, 431, 453, 500, 540);
  const drop = (a, b, x, z) => { const t = smooth(ramp(f, a, b)); return [x, lerp(3.2, 0, t), z]; };
  // chicken 1 (G1): drops in, flops at kill, gone into pan
  W.c1 = f < 180 ? null : f < 220 ? { pos: drop(180, 220, -8, -2), flop: 0, peck: 0 } :
    f < 348 ? { pos: [-8, 0, -2], flop: smooth(ramp(f, 330, 344)), peck: f < 330 ? (Math.sin(f * 0.22) > 0.6 ? 1 : 0) : 0 } : null;
  W.feather = seg(f, 330, 338, 360, 385);
  W.drumPan = f >= 348 && f < 380;
  W.drumEat = f >= 374 && f < 432 ? { t: seg(f, 374, 386, 420, 432) } : null;
  W.plateDrum = f >= 380 && f < 432;
  W.zeroSign = f >= 458;
  // chicken 2 (hen): drops, coop run, carried to farm pen at combine
  let c2 = [-3, 0, -2];
  if (f >= 634) c2 = [-3.5, 0, -2.7];
  if (f >= 1030) c2 = lerp3([-3.5, 0.55, -2.7], [6.3, 0, -2.5], smooth(ramp(f, 1030, 1086)));
  W.c2 = f < 185 ? null : f < 222 ? { pos: drop(185, 222, -3, -2), flop: 0, peck: 0 } : { pos: c2, flop: 0, peck: (Math.sin(f * 0.19 + 2) > 0.55 ? 1 : 0) };
  // chicken 3 (rooster)
  let c3 = [2, 0, -2];
  if (f >= 1030) c3 = lerp3([2, 0.55, -2], [5.6, 0, -2.2], smooth(ramp(f, 1030, 1086)));
  W.c3 = f < 190 ? null : f < 224 ? { pos: drop(190, 224, 2, -2), flop: 0, peck: 0 } : { pos: c3, flop: 0, peck: (Math.sin(f * 0.17 + 4) > 0.6 ? 1 : 0) };
  // egg collection + counter
  W.eggNest = f >= 729 && f < 762 ? { pos: lerp3([-3.55, 0.42, -3.05], [-2.55, 0.55, -1.95], smooth(ramp(f, 738, 762))) } : null;
  W.counter = f < 729 ? 0 : Math.min(8, 1 + Math.floor((f - 729) / 16));
  W.basketEggs = W.counter;
  W.weeklyCrate = f >= 1121;
  // farm growth
  W.farmGrow = smooth(ramp(f, 1030, 1223));
  W.flockCount = Math.floor(240 * smooth(ramp(f, 1086, 1273)));
  W.chicks = f >= 1086;
  W.workPile = smooth(ramp(f, 1273, 1402));
  W.broom = f >= 1425 ? { ang: Math.sin(f * 0.16) * 0.4, sweep: seg(f, 1437, 1450, 1540, 1560) } : null;
  W.dust = f >= 1437 && f < 1540 ? (f % 24) / 24 : null;
  W.payEgg = f >= 1473 ? { pos: lerp3([11.75, 1.05, -1.7], [12.45, 0.95, -1.7], smooth(ramp(f, 1473, 1498))) } : null;
  W.handshake = f >= 960 && f <= 1015 ? { pos: [-1.3, 1.0, -1.8], pump: Math.sin((f - 991) * 0.5) * 0.03 } : null;
  W.lamp = 0; W.sunZ = camAt(f).look[2] - 160;
  W.ov = { a: null, b: null };
  const ov = (tip, sh, kind, patch) => ({ tip, elbow: [sh[0] + (tip[0] - sh[0]) * 0.35, tip[1] + 0.04, sh[2] + (tip[2] - sh[2]) * 0.5 + 0.15], shoulder: sh, patch: patch ? tip : null, kind });
  if (W.handshake) {
    W.ov.a = ov([W.handshake.pos[0], W.handshake.pos[1] + W.handshake.pump, W.handshake.pos[2]], [W.g3a[0] - 0.18, 1.05, W.g3a[2] + 0.1], 'palm', f >= 991);
    W.ov.b = ov([W.handshake.pos[0], W.handshake.pos[1] + W.handshake.pump, W.handshake.pos[2]], [W.g2a[0] + 0.18, 1.05, W.g2a[2] + 0.1], 'palm', f >= 991);
  }
  if (W.payEgg && f <= 1510) W.ov.a = ov([W.payEgg.pos[0], W.payEgg.pos[1] + 0.03, W.payEgg.pos[2]], [W.g3a[0] + 0.15, 1.05, W.g3a[2] + 0.1], 'palm', f >= 1498);
  if (W.eggNest) W.ov.a = ov([W.eggNest.pos[0], W.eggNest.pos[1] + 0.03, W.eggNest.pos[2]], [W.g2a[0] + 0.15, 0.95, W.g2a[2] + 0.1], 'palm', f >= 745);
  return W;
};

const blinkAt = (f, seed) => { const per = 84 + (seed * 17) % 51, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const OUT1 = { top: "#c94a3a", pants: "#23232e", shoes: "#f1c40f", skin: "#f5c9a0", cap: "#7c2c3e", hair: "#1e1714" };
const OUT2 = { top: "#2c8c7a", pants: "#23232e", shoes: "#e8e8e8", skin: "#d99e6a", cap: null, hair: "#14100c" };
const OUT3 = { top: "#5b2a6e", pants: "#26262f", shoes: "#f1c40f", skin: "#eec39b", cap: "#1c1c26", hair: "#241a2e" };
const R = (T, who, o, pos, extra = {}) => ({ key: JSON.stringify([who, o]), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1] ?? 0, z: pos[2], ground: 0, blob: true, shadow: true, ...extra });
const bob = (f, a = 0.012) => q(a * Math.sin(f * 0.14), 3);
const CS = 1.0;

export const actorsAt = (f, T) => {
  const out = [];
  const g1a = track(G1A_POS, f), g1b = track(G1B_POS, f), g2a = track(G2A_POS, f), g2b = track(G2B_POS, f), g3a = track(G3A_POS, f), g3b = track(G3B_POS, f);
  let A, B, C;
  if (f < 132) A = { expr: 'shock', look: 0, facing: 0, headTilt: 6, R: 'up', stoop: 0.05 };
  else if (f < 220) A = { expr: 'curious', look: 0.2, facing: 1, headTilt: 5, R: 'hover', stoop: 0.15 };
  else if (f < 279) A = { expr: 'delighted', look: 0.2, facing: 1, headTilt: 4, R: 'carry', stoop: 0.1 };
  else if (f < 330) A = { expr: 'strain', look: 0.3, facing: 1, headTilt: 7, R: 'belly', L: 'belly', stoop: 0.3 };
  else if (f < 352) A = { expr: 'duty', look: 0.3, facing: 1, headTilt: 6, R: 'press', stoop: 0.25 };
  else if (f < 378) A = { expr: 'attentive', look: 0.3, facing: 1, headTilt: 6, R: 'table', stoop: 0.2 };
  else if (f < 432) A = { expr: 'delighted', look: 0.1, facing: 1, headTilt: 3, R: 'cover', stoop: 0.08 };
  else if (f < 502) A = { expr: 'exhausted', look: 0.1, facing: 1, headTilt: 8, R: 'wipe', stoop: 0.2 };
  else if (f < 1402) A = { expr: 'worried', look: 0.2, facing: 1, headTilt: 7, R: 'shrug', stoop: 0.25 };
  else if (f < 1498) A = { expr: 'strain', look: 0.2, facing: 1, headTilt: 8, R: 'press', L: 'press', stoop: 0.45 };
  else A = { expr: 'exhausted', look: 0.1, facing: 1, headTilt: 7, R: 'carry', stoop: 0.3 };
  out.push(R(T, OUT1, { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5), bob: bob(f), walk: moving(G1A_POS, f), phase: f / 18, ...A }, g1a, { s: CS }));
  out.push(R(T, OUT1, { seed: 6, expr: f < 378 ? 'attentive' : f < 432 ? 'grin' : f < 1402 ? 'worried' : 'duty', look: 0.2, facing: 1, headTilt: 5, R: f >= 1425 ? 'press' : 'table', L: f >= 1425 ? 'press' : 'hang', stoop: f >= 1425 ? 0.45 : 0.15, blink: blinkAt(f, 6), bob: bob(f + 3), walk: moving(G1B_POS, f), phase: f / 18 }, g1b, { s: CS * 0.97 }));
  if (f < 132) B = { expr: 'shock', look: 0, facing: 0, headTilt: 6, R: 'up', stoop: 0.05 };
  else if (f < 570) B = { expr: 'curious', look: 0.2, facing: 1, headTilt: 5, R: 'hover', stoop: 0.15 };
  else if (f < 634) B = { expr: 'strain', look: -0.2, facing: 0, headTilt: 7, R: 'palmout', stoop: 0.2 };
  else if (f < 729) B = { expr: 'smile', look: 0.2, facing: 1, headTilt: 5, R: 'carry', stoop: 0.15 };
  else if (f < 844) B = { expr: 'attentive', look: 0.3, facing: 1, headTilt: 6, R: 'press', stoop: 0.4 };
  else if (f < 991) B = { expr: 'curious', look: 0.3, facing: 1, headTilt: 5, R: 'hover', stoop: 0.15 };
  else if (f < 1121) B = { expr: 'attentive', look: 0.3, facing: 1, headTilt: 5, R: 'ask', stoop: 0.1 };
  else B = { expr: 'relief', look: 0.2, facing: 1, headTilt: 4, R: 'carry', stoop: 0.1 };
  out.push(R(T, OUT2, { seed: 11, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 11), bob: bob(f + 4), walk: moving(G2A_POS, f), phase: f / 18, ...B }, g2a, { s: CS }));
  out.push(R(T, OUT2, { seed: 12, expr: f < 634 ? 'attentive' : 'smile', look: 0.2, facing: 1, headTilt: 4, R: 'table', stoop: 0.12, blink: blinkAt(f, 12), bob: bob(f + 5), walk: 0, phase: f / 18 }, g2b, { s: CS * 0.97 }));
  if (f < 132) C = { expr: 'shock', look: 0, facing: 0, headTilt: 6, R: 'up', stoop: 0.05 };
  else if (f < 909) C = { expr: 'attentive', look: 0.2, facing: 1, headTilt: 4, R: 'table', stoop: 0.1 };
  else if (f < 991) C = { expr: 'smug', look: -0.3, facing: -1, headTilt: 4, R: 'point', stoop: 0.08 };
  else if (f < 1086) C = { expr: 'smile', look: 0.2, facing: 1, headTilt: 4, R: 'carry', L: 'carry', stoop: 0.15 };
  else if (f < 1273) C = { expr: 'delighted', look: 0.2, facing: 1, headTilt: 3, R: 'palmout', L: 'palmout', stoop: 0.05 };
  else if (f < 1402) C = { expr: 'strain', look: 0.1, facing: 1, headTilt: 7, R: 'wipe', stoop: 0.25 };
  else if (f < 1498) C = { expr: 'duty', look: 0.2, facing: 1, headTilt: 5, R: 'ask', stoop: 0.1 };
  else C = { expr: 'smug', look: 0.1, facing: 0, headTilt: 3, R: 'palmout', L: 'palmout', stoop: 0.05 };
  out.push(R(T, OUT3, { seed: 17, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 17), bob: bob(f + 6), walk: moving(G3A_POS, f), phase: f / 18, ...C }, g3a, { s: CS }));
  out.push(R(T, OUT3, { seed: 18, expr: f < 1086 ? 'attentive' : 'smug', look: 0.2, facing: 1, headTilt: 4, R: 'table', stoop: 0.1, blink: blinkAt(f, 18), bob: bob(f + 7), walk: moving(G3B_POS, f), phase: f / 18 }, g3b, { s: CS * 0.97 }));
  return out;
};
export const fxAt = (f, T) => {
  const out = [];
  if (f >= 330 && f < 385) out.push({ key: 'feather' + Math.floor(f / 6), draw: (p) => T.fxPuff(p, (f - 330) / 55), x: -8, y: 0.35, z: -2, blob: false, shadow: false, s: 0.45 });
  return out;
};
