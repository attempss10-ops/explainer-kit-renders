// The Poisoned Chalice: ONE continuous game-room map, NO cuts. 60.12 s, 30 fps, TOTAL 1804, 170 words.
// Layout per REFERENCE_RESEARCH.md: doorway x=-3.2, game table x=0.2 z=-2.4, chess side-table x=-1.7, shelf x=2.4.
export const FPS = 30, TOTAL = 1804, DECK = 0;
export const SHOTS = [{ id: 'gameroom', a: 0, b: 1803, light: 'day' }];
export const shotAt = (f) => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const seg = (f, a, b, c, d) => smooth(ramp(f, a, b)) * (1 - smooth(ramp(f, c, d)));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

const DAY = { az: 130, el: 44, sky: '#ffe9c8', ground: '#8a7a66', hemi: 1.35, sun: '#fff3d6', sunI: 2.6, fog: '#f2e4c8', fogNear: 70, fogFar: 420, skyTop: '#5a9ad8', skyHor: '#fdeed3', sat: 1.12, vig: 0.08, lift: '#161310', shadowExt: 40, lamp: 0.4, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff' };
export const LIGHTS = { day: DAY };
export const lightFor = (S, f) => DAY;

const CAMK = [
  { f: 0, pos: [-1.05, 1.85, 6.2], look: [-1.05, 1.05, -2.4], fov: 54 },
  { f: 179, pos: [-1.0, 1.8, 5.0], look: [-0.9, 1.05, -2.4], fov: 54 },
  { f: 260, pos: [0.2, 1.9, 3.2], look: [0.2, 1.0, -2.4], fov: 52 },
  { f: 340, pos: [0.2, 1.55, 2.4], look: [0.2, 0.98, -2.4], fov: 50 },
  { f: 448, pos: [0.85, 1.35, 0.1], look: [0.55, 0.95, -2.4], fov: 46 },
  { f: 560, pos: [0.2, 1.55, 2.3], look: [0.2, 0.98, -2.4], fov: 50 },
  { f: 724, pos: [0.1, 1.5, 1.7], look: [0.1, 1.0, -2.4], fov: 48 },
  { f: 1000, pos: [-0.45, 1.45, 0.7], look: [-0.45, 1.05, -2.4], fov: 46 },
  { f: 1233, pos: [-0.4, 1.45, 0.5], look: [-0.35, 1.0, -2.4], fov: 46 },
  { f: 1361, pos: [0.0, 1.4, 0.7], look: [-0.1, 1.0, -2.4], fov: 46 },
  { f: 1439, pos: [-0.2, 1.45, 0.9], look: [-0.3, 1.0, -2.4], fov: 47 },
  { f: 1499, pos: [-0.7, 1.6, 2.3], look: [-1.2, 0.75, -2.5], fov: 50 },
  { f: 1612, pos: [1.15, 1.55, 1.5], look: [1.15, 1.0, -2.6], fov: 48 },
  { f: 1721, pos: [0.2, 1.7, 2.6], look: [-0.8, 1.05, -2.4], fov: 52 },
  { f: 1803, pos: [-1.05, 1.85, 6.2], look: [-1.05, 1.05, -2.4], fov: 54 },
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

const HERO_POS = [[0, -3.2, 0, -2.45], [100, -3.2, 0, -2.45], [198, -0.7, 0, -2.62], [1490, -0.7, 0, -2.62], [1527, -0.6, 0, -2.55], [1721, -0.6, 0, -2.55], [1803, -3.2, 0, -2.45]];
const STR_POS = [[0, 1.1, 0, -2.62], [1803, 1.1, 0, -2.62]];
const PAT_POS = [[0, 2.75, 0, -2.95], [700, 2.75, 0, -2.95], [760, 3.9, 0, -2.1], [1400, 3.9, 0, -2.1], [1460, 2.75, 0, -2.95], [1803, 2.75, 0, -2.95]];

const TY = 0.75; // table top
const GA0 = [0.48, TY, -2.35]; // glass A: stranger side, visibly poisoned
const GB0 = [0.12, TY, -2.35]; // glass B: slid to hero
const GB1 = [-0.14, TY, -2.35];
export const worldAt = (f) => {
  const W = {};
  const hPos = track(HERO_POS, f), sPos = track(STR_POS, f);
  W.heroPos = hPos; W.strPos = sPos;
  const placeA = smooth(ramp(f, 300, 355)), placeB = smooth(ramp(f, 306, 355));
  let ga = lerp3([0.95, 0.55, -2.15], GA0, placeA);
  let gb = lerp3([0.8, 0.55, -2.12], GB0, placeB);
  gb = lerp3(gb, GB1, smooth(ramp(f, 563, 629))); // slide to hero
  const swap = smooth(ramp(f, 1336, 1361));
  if (f >= 1336) {
    ga = lerp3(GA0, GB1, swap); ga[2] += Math.sin(swap * Math.PI) * 0.14;
    gb = lerp3(GB1, GA0, swap); gb[2] -= Math.sin(swap * Math.PI) * 0.14;
  }
  // after swap: hero drinks glass A (now hero side), stranger drinks glass B
  const drinkH = seg(f, 1398, 1412, 1445, 1460), drinkS = seg(f, 1404, 1418, 1445, 1460);
  if (drinkH > 0) ga = lerp3(ga, [-0.5, 1.15, -2.28], drinkH);
  if (drinkS > 0) gb = lerp3(gb, [1.0, 1.22, -2.28], drinkS);
  const wineA = 1 - 0.85 * smooth(ramp(f, 1412, 1439)), wineB = 1 - 0.85 * smooth(ramp(f, 1418, 1439));
  const tipA = smooth(ramp(f, 1505, 1520));
  W.glassA = f < 300 ? null : { pos: ga, tilt: drinkH * 0.9 + tipA * 1.45, wine: wineA };
  W.glassB = f < 306 ? null : { pos: gb, tilt: drinkS * 0.9, wine: wineB };
  W.vial = (f >= 420 && f <= 545) ? { pos: lerp3([0.72, 0.92, -2.2], [0.48, 1.04, -2.35], smooth(ramp(f, 430, 448))), tilt: seg(f, 448, 460, 520, 535) * 0.8, vis: true } : null;
  W.drops = [0, 1, 2].map((i) => { const a = 462 + i * 18; return (f >= a && f <= a + 24) ? ramp(f, a, a + 16) : null; });
  W.ripple = seg(f, 478, 490, 530, 560);
  W.think = smooth(ramp(f, 779, 1000)) * (1 - smooth(ramp(f, 1400, 1480)));
  W.thinkSpeed = 0.5 + smooth(ramp(f, 1000, 1217)) * 1.6;
  W.burst = smooth(ramp(f, 1336, 1390));
  W.bothGlow = smooth(ramp(f, 1599, 1630));
  if (f < 1600) W.antidote = null;
  else if (f < 1678) W.antidote = { pos: [0.72, 0.95, -2.3], rot: 0, vis: true };
  else {
    const t = ramp(f, 1678, 1760);
    const x = lerp(0.78, 2.65, smooth(t)), z = lerp(-2.3, -3.45, smooth(t));
    const y = t < 0.55 ? lerp(1.0, 0.07, smooth(t / 0.55)) + Math.sin(t / 0.55 * Math.PI) * 0.5 : 0.07 + Math.sin((t - 0.55) / 0.45 * Math.PI) * 0.06;
    W.antidote = { pos: [x, Math.max(y, 0.07), z], rot: t * 9, vis: true };
  }
  W.lamp = 0.4;
  W.sunZ = camAt(f).look[2] - 160;
  W.ov = { a: null, b: null };
  const ov = (tip, sh, kind, patch) => ({ tip, elbow: [sh[0] + (tip[0] - sh[0]) * 0.35, tip[1] + 0.04, sh[2] + (tip[2] - sh[2]) * 0.5 + 0.15], shoulder: sh, patch: patch ? tip : null, kind });
  const sSh = [sPos[0] - 0.18, 1.02, sPos[2] + 0.12], sShR = [sPos[0] + 0.18, 1.02, sPos[2] + 0.12];
  const hSh = [hPos[0] + 0.12, 1.02, hPos[2] + 0.12], hShL = [hPos[0] - 0.12, 1.02, hPos[2] + 0.12];
  if (f >= 298 && f <= 365) {
    if (W.glassA) W.ov.a = ov([W.glassA.pos[0], W.glassA.pos[1] + 0.1, W.glassA.pos[2]], sSh, 'press', f >= 340);
    if (W.glassB) W.ov.b = ov([W.glassB.pos[0], W.glassB.pos[1] + 0.1, W.glassB.pos[2]], sShR, 'press', f >= 346);
  }
  if (W.vial) W.ov.a = ov([W.vial.pos[0], W.vial.pos[1] + 0.04, W.vial.pos[2]], sSh, 'press', f >= 448);
  if (f >= 555 && f <= 645 && W.glassB) W.ov.a = ov([W.glassB.pos[0] + 0.05, TY + 0.02, W.glassB.pos[2]], sSh, 'palm', f >= 563);
  if (f >= 1320 && f <= 1375) {
    W.ov.a = ov([gb[0], TY + 0.1, gb[2]], hSh, 'press', f >= 1336);
    W.ov.b = ov([ga[0], TY + 0.1, ga[2]], hShL, 'press', f >= 1340);
  }
  if (f >= 1390 && f <= 1465 && W.glassA) W.ov.a = ov([W.glassA.pos[0], W.glassA.pos[1] + 0.06, W.glassA.pos[2]], hSh, 'press', f >= 1398);
  if (f >= 1600 && f <= 1695 && W.antidote) W.ov.a = ov([W.antidote.pos[0], W.antidote.pos[1] + 0.05, W.antidote.pos[2]], sSh, 'press', f >= 1678 && f <= 1686);
  return W;
};

const blinkAt = (f, seed, suppress = null) => {
  if (suppress && f >= suppress[0] && f <= suppress[1]) return 0;
  const per = 84 + (seed * 17) % 51, ph = (f + seed * 13) % per;
  return ph < 2 ? 0.5 : ph < 4 ? 1 : 0;
};
const HERO_OUT = { top: "#2c7a8c", pants: "#23232e", shoes: "#f1c40f", skin: "#f5c9a0", cap: "#1c1c26", hair: "#1e1714" };
const STR_OUT = { top: "#5b2a6e", pants: "#26262f", shoes: "#3a3a44", skin: "#eec39b", cap: null, hair: "#241a2e" };
const PAT_OUT = { top: "#7a8c4a", pants: "#2e2a22", shoes: "#7a4a2a", skin: "#d99e6a", cap: "#7c2c3e", hair: "#14100c" };
const R = (T, who, o, pos, extra = {}) => ({ key: JSON.stringify([who, o]), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1] ?? 0, z: pos[2], ground: 0, blob: true, shadow: true, ...extra });
const bob = (f, a = 0.012) => q(a * Math.sin(f * 0.14), 3);
const CS = 1.0;
const seatY = (f, a, b) => -0.38 * smooth(ramp(f, a, b));

// stranger back view (f379-536): back of head + hair + shoulders, arm raised with vial
const backDraw = (p, T, f) => {
  const H = T.headBlob(11, 118, 0), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const sole = 975, torsoBot = sole - 1.38 * HH, chin = torsoBot - 1.08 * HH, hc = chin - H.b, cx = 300;
  const Tb = { a: 0.4 * W / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0, rot: 0, noise: 0.006, seed: 18 };
  const tp = T.blobPts(cx, torsoBot - Tb.b, Tb);
  p.gradFill(tp, "#5b2a6e", T.mul("#5b2a6e", [0.64, 0.66, 0.74]), -2.1);
  p.inkRing(tp, 5 * u, T.thickAngle(-2.1));
  const hp = T.blobPts(cx, hc, H);
  p.shadedFill(hp, "#241a2e", T.mul("#241a2e", [0.8, 0.8, 0.85]), -2.1, H.a);
  p.inkRing(hp, 5 * u, T.thickAngle(-2.1));
  const dome = []; for (let i = 0; i <= 16; i++) { const a = Math.PI + i / 16 * Math.PI; dome.push([cx + Math.cos(a) * H.a * 1.02, hc - 0.3 * H.b + Math.sin(a) * H.b * 0.72]); }
  p.poly(dome, "#3a2347", 4 * u);
  p.poly([[cx - 0.4 * W, chin + 0.28 * HH], [cx + 0.4 * W, chin + 0.28 * HH], [cx + 0.4 * W, chin + 0.36 * HH], [cx - 0.4 * W, chin + 0.36 * HH]], "#3a2347", 2 * u);
  const raise = Math.min(1, Math.max(0, (f - 430) / 18));
  const sh = [cx - 0.85 * Tb.a, chin + 0.12 * HH];
  const hand = [sh[0] - 12 * u, sh[1] + 0.55 * HH - raise * 0.1 * HH];
  p.stroke([sh, [(sh[0] + hand[0]) / 2 - 8 * u, (sh[1] + hand[1]) / 2], hand], 5.6 * u, "#3a2347");
  p.dot(hand[0], hand[1], 5.5 * u);
};

export const actorsAt = (f, T) => {
  const out = [];
  const hPos = track(HERO_POS, f), sPos = track(STR_POS, f), pPos = track(PAT_POS, f);
  const hWalk = moving(HERO_POS, f), pWalk = moving(PAT_POS, f);
  let H;
  if (f < 198) H = { expr: 'smug', look: 0.3, facing: 1, headTilt: 4, R: f < 100 ? 'point' : 'hang', stoop: 0.1 };
  else if (f < 379) H = { expr: 'attentive', look: 0.3, facing: 1, headTilt: 5, R: 'table', stoop: 0.25 };
  else if (f < 649) H = { expr: 'squint', look: 0.3, facing: 1, headTilt: 6, R: 'table', stoop: 0.3 };
  else if (f < 779) H = { expr: 'curious', look: 0.2, facing: 1, headTilt: 6, R: 'hover', stoop: 0.25 };
  else if (f < 928) H = { expr: 'puzzled', look: -0.2, facing: 0, headTilt: 8, R: 'hover', stoop: 0.3 };
  else if (f < 962) H = { expr: 'realization', look: 0.4, facing: 1, headTilt: 5, R: 'press', stoop: 0.25 };
  else if (f < 1000) H = { expr: 'shock', look: 0.3, facing: 1, headTilt: 3, R: 'table', stoop: 0.2 };
  else if (f < 1233) H = { expr: 'worried', look: -0.3, facing: 0, headTilt: 8, R: 'hover', stoop: 0.35 };
  else if (f < 1336) H = { expr: 'puzzled', look: 0, facing: 0, headTilt: 6, R: 'hover', stoop: 0.3 };
  else if (f < 1460) H = { expr: 'smug', look: 0.3, facing: 1, headTilt: 4, R: 'hide', stoop: 0.2 };
  else if (f < 1499) H = { expr: 'worried', look: 0.1, facing: 1, headTilt: 7, R: 'table', stoop: 0.35 };
  else if (f < 1721) H = { expr: 'dazed', look: 0, facing: 0, headTilt: 9, R: 'hang', stoop: 0.5 };
  else H = { expr: 'smug', look: 0.3, facing: 1, headTilt: 4, R: 'point', stoop: 0.1 };
  const fallT = smooth(ramp(f, 1499, 1527)) * (1 - smooth(ramp(f, 1721, 1760)));
  const hY = seatY(f, 150, 198) * (1 - smooth(ramp(f, 1721, 1760))) * (1 - fallT) - fallT * 0.02;
  out.push(R(T, HERO_OUT, { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5, [955, 975]), bob: bob(f), walk: hWalk, phase: f / 18, ...H }, hPos, { s: CS, roll: fallT * 1.25, y: hY }));
  if (f >= 379 && f <= 536) {
    out.push({ key: 'strback' + Math.floor(f / 6), draw: (p) => backDraw(p, T, f), x: sPos[0], y: -0.38, z: sPos[2], ground: 0, blob: true, shadow: true, s: CS });
  } else {
    let S = { expr: 'attentive', look: -0.3, facing: -1, headTilt: 4, R: 'table', stoop: 0.15 };
    if (f >= 300 && f < 379) S = { expr: 'attentive', look: -0.3, facing: -1, headTilt: 4, R: 'hide', stoop: 0.2 };
    else if (f >= 649 && f < 724) S = { expr: 'smug', look: -0.3, facing: -1, headTilt: 3, R: 'ask', stoop: 0.1 };
    else if (f >= 1398 && f < 1460) S = { expr: 'attentive', look: -0.2, facing: -1, headTilt: 3, R: 'hide', stoop: 0.15 };
    else if (f >= 1599) S = { expr: 'smug', look: -0.3, facing: -1, headTilt: 4, R: 'hide', stoop: 0.1 };
    out.push(R(T, STR_OUT, { seed: 11, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 11), bob: bob(f + 4), walk: 0, phase: f / 18, mask: '#241726', ...S }, sPos, { s: CS, y: -0.38 }));
  }
  out.push(R(T, PAT_OUT, { seed: 17, expr: 'attentive', look: 0.2, facing: 1, headTilt: 4, stoop: 0.15, R: (f % 300) < 60 ? 'cup' : 'table', blink: blinkAt(f, 17), bob: bob(f + 6), walk: pWalk, phase: f / 18 }, pPos, { s: CS * 0.97, y: -0.38 }));
  return out;
};
export const fxAt = (f, T) => {
  const out = [];
  if (f >= 1505 && f < 1600) out.push({ key: 'stars', draw: (p) => T.fxStars(p, (f - 1505) / 30), x: -2.1, y: 0.4, z: -2.45, blob: false, shadow: false, s: 0.5 });
  return out;
};
