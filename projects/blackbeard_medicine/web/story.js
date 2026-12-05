// Shot plan for "Blackbeard — Why He Held Charleston Hostage for Medicine".
// ONE continuous Charleston harbour map along X, no cuts: blockade -> capture ->
// hostage deck -> governor town -> medicine boat -> release -> opening framing.
// Voice: Warm Pebble avocado_v2:chip speed 112, 48.764 s, 127 words, 1463 frames.
export const FPS = 30, TOTAL = 1463, DECK = 0;
export const SHOTS = [
  { id: 'blockade', a: 0, b: 200, light: 'day' },
  { id: 'capture', a: 201, b: 370, light: 'day' },
  { id: 'hostage', a: 371, b: 818, light: 'day' },
  { id: 'town', a: 819, b: 1079, light: 'day' },
  { id: 'medicine', a: 1080, b: 1199, light: 'day' },
  { id: 'release', a: 1200, b: 1462, light: 'gold' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// contact-word frames (from words.json): blockaded 13, captured 148, hostages 252,
// medicine 341, Guess 449, fuses 656, smoke 715, gold 902, chest 1038,
// released 1144, robbed 1206, sailed 1277, Send 1319.
export const LIGHTS = {
  day: { az: 140, el: 50, sky: '#c4d6f2', ground: '#5d7a52', hemi: 1.25, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 70, fogFar: 800,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 60 },
  gold: { az: 155, el: 30, sky: '#f2d9b8', ground: '#7a6a4c', hemi: 1.15, sun: '#ffd9a0', sunI: 2.2, fog: '#ecd9bd', fogNear: 70, fogFar: 800,
    skyTop: '#5d8fd0', skyHor: '#f2d9b8', sat: 1.1, waterDeep: '#2c6c8c', waterShal: '#63b3c4', glint: '#fff3d9', vig: 0.2, shadowExt: 60 },
};
export const lightFor = (S, f) => {
  if (f >= 1319) { const k = ramp(f, 1319, 1462); return { ...LIGHTS.gold, ...Object.fromEntries(Object.entries(LIGHTS.day).map(([kk, v]) => [kk, typeof v === 'number' ? lerp(LIGHTS.gold[kk], v, k) : (k > 0.5 ? v : LIGHTS.gold[kk])])) }; }
  return { ...(LIGHTS[S.light] || LIGHTS.day) };
};

// ---------- one continuous camera path ----------
const OPEN = { pos: [-9, 4.4, 11.5], look: [0.5, 3.1, 0], fov: 52 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 13, pos: [-7.5, 4.2, 10.2], look: [0.5, 3.1, 0.4], fov: 51 },
  { f: 97, pos: [-5, 5.2, 13.5], look: [2, 3.2, -3], fov: 53 },
  { f: 140, pos: [30, 6.2, 14.5], look: [45, 3.2, -2], fov: 52 },
  { f: 148, pos: [37.5, 4.3, 10.3], look: [45.5, 3.1, 0.4], fov: 51 },
  { f: 252, pos: [38, 4.1, 9.8], look: [45.5, 3.1, 0.6], fov: 50 },
  { f: 330, pos: [62, 6.5, 15], look: [86, 3.3, -2], fov: 52 },
  { f: 341, pos: [82.5, 4.2, 10.6], look: [90, 3.1, 0.4], fov: 51 },
  { f: 449, pos: [85.8, 3.9, 7.6], look: [90.5, 3.3, 0.8], fov: 50 },
  { f: 656, pos: [85.6, 3.8, 7.4], look: [90.5, 3.3, 0.8], fov: 50 },
  { f: 715, pos: [85.6, 3.9, 7.6], look: [90.5, 3.3, 0.8], fov: 50 },
  { f: 800, pos: [84.5, 4.1, 10.2], look: [90, 3.2, 0.4], fov: 50 },
  { f: 845, pos: [112, 6.5, 15], look: [132, 3, -1], fov: 52 },
  { f: 902, pos: [128.5, 3.8, 8.8], look: [135, 2.6, 0.6], fov: 50 },
  { f: 1000, pos: [128, 4, 9.4], look: [135.5, 2.6, 0.4], fov: 50 },
  { f: 1060, pos: [150, 6, 14], look: [172, 3, -1], fov: 52 },
  { f: 1038, pos: [177.8, 4.1, 8.2], look: [185, 3.1, 0.4], fov: 51 },
  { f: 1100, pos: [178.2, 3.9, 7.8], look: [185.5, 3.1, 0.6], fov: 50 },
  { f: 1144, pos: [177.8, 4.1, 8.4], look: [185, 3.1, 0.4], fov: 50 },
  { f: 1195, pos: [200, 6, 14], look: [220, 3.2, -1], fov: 52 },
  { f: 1206, pos: [217.5, 4.2, 10.4], look: [225, 3.1, 0.4], fov: 51 },
  { f: 1277, pos: [216, 5, 13], look: [228, 3.2, -1], fov: 52 },
  { f: 1319, pos: [214, 5.4, 13.5], look: [226, 3.2, -1], fov: 52 },
  { f: 1380, pos: [150, 11, 24], look: [60, 3.4, -4], fov: 55 },
  { f: 1462, ...OPEN },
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
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  const focusPt = f < 201 ? [0, 3.2, 0] : f < 371 ? [45, 3.2, 0] : f < 819 ? [90, 3.2, 0] : f < 1080 ? [135, 2.6, 0] : f < 1200 ? [185, 3.1, 0] : f < 1319 ? [225, 3.2, 0] : [0, 3.2, 0];
  return { focus: dist(C.pos, focusPt), cinf: 0 };
};

export const worldAt = (f) => ({
  scene: 'sea',
  plankK: ramp(f, 140, 150),
  paperK: ramp(f, 890, 902),
  boatK: ramp(f, 960, 1038),
  chestOpen: ramp(f, 1050, 1070),
  relK: ramp(f, 1144, 1206),
  sackK: ramp(f, 1206, 1230),
  sailK: ramp(f, 1277, 1340),
});

// ---------- cast ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const BEARD = { jacket: '#23232e', pants: '#191920', boots: '#191920', skin: '#f5c9a0', hair: '#14100c', cap: '#14141c' };
const CREW1 = { jacket: '#6b543a', pants: '#33333c', boots: '#191920', skin: '#c99067', hair: '#241a14', cap: '#8a6a4a' };
const CREW2 = { jacket: '#2c3e70', pants: '#2c2c34', boots: '#191920', skin: '#ffe2c2', hair: '#3b2a20', cap: '#b8482e' };
const SICK = { jacket: '#5d7a3a', pants: '#33333c', boots: '#191920', skin: '#e8b98a', hair: '#241a14', cap: '#6b543a' };
const HOST1 = { jacket: '#e8e0cc', pants: '#3a4356', boots: '#23232e', skin: '#f5c9a0', hair: '#3b2a20', cap: '#8a6a24' };
const HOST2 = { jacket: '#7b2e3a', pants: '#2c2c34', boots: '#191920', skin: '#c99067', hair: '#1e1714', cap: '#33546e' };
const MERCH = { jacket: '#33546e', pants: '#33333c', boots: '#191920', skin: '#e8b98a', hair: '#241a14', cap: '#d9d9e2' };
const GOV = { jacket: '#1f3a5c', pants: '#2c2c34', boots: '#191920', skin: '#ffe2c2', hair: '#3b2a20', cap: '#d9a62e' };
const MSG = { jacket: '#8a6a24', pants: '#33333c', boots: '#191920', skin: '#c99067', hair: '#1e1714', cap: '#5d7a3a' };

// beard overlay + fuse cords drawn on the Blackbeard card (design 600x1000)
const drawBeard = (p, fuses) => {
  p.ell(300, 372, 40, 26, '#14100c', 3);
  if (fuses) {
    p.stroke([[258, 218], [246, 258], [252, 292]], 5, '#8a6a3c');
    p.stroke([[342, 218], [354, 258], [348, 292]], 5, '#8a6a3c');
    p.dot(252, 296, 5, '#e86a2e'); p.dot(348, 296, 5, '#e86a2e');
  }
};
const drawMedChest = (p, x, y, lid) => {
  p.poly([[x - 95, y], [x + 95, y], [x + 85, y + 78], [x - 85, y + 78]], '#7a5434', 5);
  p.stroke([[x - 95, y + 26], [x + 95, y + 26]], 7, '#3a3f46');
  p.stroke([[x - 95, y + 56], [x + 95, y + 56]], 7, '#3a3f46');
  if (lid > 0.3) { p.poly([[x - 52, y - 6], [x - 38, y - 6], [x - 40, y - 34], [x - 50, y - 34]], '#3f7a4a', 3); p.poly([[x - 8, y - 6], [x + 6, y - 6], [x + 4, y - 30], [x - 6, y - 30]], '#7a4a6b', 3); p.poly([[x + 34, y - 6], [x + 48, y - 6], [x + 46, y - 36], [x + 36, y - 36]], '#b08a4a', 3); }
  const ly = y - 8 - lid * 52;
  p.poly([[x - 98, y - 4], [x + 98, y - 4], [x + 92, ly], [x - 92, ly]], '#8a643c', 5);
  p.stroke([[x - 92, ly + 10], [x + 92, ly + 10]], 6, '#3a3f46');
};
const drawPaper = (p, x, y) => {
  p.poly([[x - 42, y - 56], [x + 42, y - 56], [x + 42, y + 56], [x - 42, y + 56]], '#f4ecd8', 4);
  p.stroke([[x - 28, y - 30], [x + 28, y - 30]], 4, '#8a7a5c');
  p.stroke([[x - 28, y - 8], [x + 20, y - 8]], 4, '#8a7a5c');
  p.dot(x + 16, y + 26, 13, '#a8232e');
};

export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';
  const DECKY = 2.35;

  if (f < 205) { // blockade: Blackbeard at rail, crew braces cannon line
    out.push({ key: 'bbB' + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => { T.poseFront(p, BEARD, {
      expr0: 'stern', look: 0.45, blink: blinkAt(f, 7), seed: 7, facing: 1, tilt: 2,
      L: { kind: 'grab', t: [185, 620] }, R: f >= 13 ? 'point' : { kind: 'grab', t: [430, 640] } }); drawBeard(p, false); },
      x: 0, y: DECKY, z: 1.6, s: 1.05, tint, order: 3, ground: DECKY });
    out.push({ key: 'crewB' + (blinkAt(f, 21) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, CREW1, {
      expr0: 'neutral', look: 0.35, blink: blinkAt(f, 21), seed: 21, facing: 1,
      L: { kind: 'grab', t: [185, 650] }, R: { kind: 'grab', t: [420, 650] } }),
      x: -3.4, y: DECKY, z: 0.2, s: 1.0, tint, order: 3, ground: DECKY });
  }
  if (f >= 205 && f < 375) { // capture + hostages held
    out.push({ key: 'bbC' + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => { T.poseFront(p, BEARD, {
      expr0: 'stern', look: 0.4, blink: blinkAt(f, 7), seed: 7, facing: 1,
      L: { kind: 'grab', t: [185, 620] }, R: 'point' }); drawBeard(p, false); },
      x: 45, y: DECKY, z: 1.6, s: 1.05, tint, order: 3, ground: DECKY });
    out.push({ key: 'merch' + (blinkAt(f, 31) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, MERCH, {
      expr0: f >= 252 ? 'nervous' : 'shock', look: 0.35, blink: blinkAt(f, 31), seed: 31, facing: 1,
      tilt: -3, L: 'hang', R: { kind: 'grab', t: [420, 640] } }),
      x: 48.6, y: DECKY, z: 0.6, s: 1.0, tint, order: 3, ground: DECKY });
    out.push({ key: 'hostC' + (blinkAt(f, 41) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, HOST1, {
      expr0: 'nervous', look: 0.35, blink: blinkAt(f, 41), seed: 41, facing: 1, L: 'hang', R: 'hang' }),
      x: 42.2, y: DECKY, z: -0.8, s: 1.0, tint, order: 3, ground: DECKY });
  }
  if (f >= 375 && f < 825) { // hostage deck: sick corner, guess, fuses, smoke
    const fuses = f >= 656, guess = f >= 449 && f < 656;
    out.push({ key: 'bbH' + (fuses ? 'f' : guess ? 'g' : 'n') + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => { T.poseFront(p, BEARD, {
      expr0: fuses ? 'stern' : guess ? 'grin' : 'neutral', look: guess ? 0.55 : 0.4, blink: blinkAt(f, 7), seed: 7, facing: 1,
      tilt: fuses ? 3 : 0, L: 'hang', R: fuses ? { kind: 'grab', t: [415, 330] } : guess ? 'up' : { kind: 'grab', t: [430, 640] } }); drawBeard(p, fuses); },
      x: 90, y: DECKY, z: 1.6, s: 1.05, tint, order: 3, ground: DECKY });
    out.push({ key: 'sick' + (blinkAt(f, 51) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, SICK, {
      expr0: 'nervous', look: 0.3, blink: blinkAt(f, 51), seed: 51, facing: 1, tilt: -4,
      L: { kind: 'grab', t: [200, 640] }, R: { kind: 'grab', t: [400, 640], prop: 'cup' } }),
      x: 86.4, y: DECKY, z: -0.4, s: 1.0, tint, order: 3, ground: DECKY });
    out.push({ key: 'hostH' + (fuses ? 'r' : 'n') + (blinkAt(f, 41) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, HOST1, {
      expr0: fuses ? 'shock' : 'nervous', look: 0.35, blink: blinkAt(f, 41), seed: 41, facing: 1,
      tilt: fuses ? -5 : 0, L: 'hang', R: 'hang' }),
      x: 93.8, y: DECKY, z: -0.6, s: 1.0, tint, order: 3, ground: DECKY });
    out.push({ key: 'hostH2' + (blinkAt(f, 42) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, HOST2, {
      expr0: fuses ? 'shock' : 'nervous', look: 0.3, blink: blinkAt(f, 42), seed: 42, facing: 1, L: 'hang', R: 'hang' }),
      x: 95.6, y: DECKY, z: -2.4, s: 0.97, tint, order: 3, ground: DECKY });
  }
  if (f >= 825 && f < 1085) { // governor station: ransom paper, no gold
    const paper = f >= 902;
    out.push({ key: 'gov' + (paper ? 'p' : 'n') + (blinkAt(f, 61) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, MSG, { at: [-150, 0], expr0: paper ? 'neutral' : 'stern', look: 0.35, blink: blinkAt(f, 62), seed: 62, facing: 1,
        L: 'hang', R: { kind: 'grab', t: [415, 620] } });
      if (paper) drawPaper(p, 300, 600);
      T.poseFront(p, GOV, { at: [150, 0], expr0: paper ? 'shock' : 'neutral', look: 0.3, blink: blinkAt(f, 61), seed: 61, facing: 1,
        tilt: paper ? -3 : 0, L: { kind: 'grab', t: [185, 620] }, R: 'hang' });
    }, x: 135, y: 1.25, z: 1.6, s: 1.12, tint, order: 3, ground: 1.25 });
  }
  if (f >= 1000 && f < 1205) { // medicine chest carried aboard, lid opens
    const lid = f < 1050 ? 0 : Math.min(1, (f - 1050) / 20);
    const lift = f >= 1038 && f < 1100;
    out.push({ key: 'med' + q(lid, 1) + (lift ? 'l' : 's') + (blinkAt(f, 21) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, CREW1, { at: [-150, 0], expr0: lift ? 'stern' : 'grin', look: 0.35, blink: blinkAt(f, 21), seed: 21, facing: 1,
        tilt: lift ? 4 : 0, L: 'hang', R: { kind: 'grab', t: [415, 700] } });
      drawMedChest(p, 300, 690, lid);
      T.poseFront(p, CREW2, { at: [150, 0], expr0: lift ? 'stern' : 'grin', look: 0.3, blink: blinkAt(f, 22), seed: 22, facing: 1,
        tilt: lift ? -4 : 0, L: { kind: 'grab', t: [185, 700] }, R: 'hang' });
    }, x: 185, y: DECKY, z: 1.6, s: 1.12, tint, order: 3, ground: DECKY });
    out.push({ key: 'bbM' + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => { T.poseFront(p, BEARD, {
      expr0: 'grin', look: 0.4, blink: blinkAt(f, 7), seed: 7, facing: 1, L: 'hang', R: { kind: 'grab', t: [430, 640] } }); drawBeard(p, false); },
      x: 189.4, y: DECKY, z: -0.6, s: 1.0, tint, order: 3, ground: DECKY });
  }
  if (f >= 1205 && f < 1325) { // release: hostages ashore, sack of valuables, sail away
    const rel = ramp(f, 1144, 1206);
    out.push({ key: 'rel' + q(rel, 1) + (blinkAt(f, 41) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, HOST1, {
      expr0: 'grin', look: 0.4, blink: blinkAt(f, 41), seed: 41, facing: 1, L: 'hang', R: 'hang' }),
      x: 223 + rel * 8, y: 1.15, z: 2.4 - rel * 1.5, s: 0.95, tint, order: 3, ground: 1.05 });
    out.push({ key: 'sack' + (blinkAt(f, 21) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, CREW1, {
      expr0: 'grin', look: 0.35, blink: blinkAt(f, 21), seed: 21, facing: 1,
      L: { kind: 'grab', t: [185, 640] }, R: { kind: 'hold', prop: 'sack' } }),
      x: 222.5, y: DECKY, z: 0.8, s: 1.0, tint, order: 3, ground: DECKY });
    out.push({ key: 'bbR' + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => { T.poseFront(p, BEARD, {
      expr0: f >= 1277 ? 'grin' : 'stern', look: 0.45, blink: blinkAt(f, 7), seed: 7, facing: 1,
      L: { kind: 'grab', t: [185, 620] }, R: { kind: 'grab', t: [420, 600] } }); drawBeard(p, false); },
      x: 226.5, y: DECKY, z: 1.6, s: 1.05, tint, order: 3, ground: DECKY });
  }
  if (f >= 1325) { // loop-back: identical opening blockade state
    out.push({ key: 'bbL' + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => { T.poseFront(p, BEARD, {
      expr0: 'stern', look: 0.45, blink: blinkAt(f, 7), seed: 7, facing: 1, tilt: 2,
      L: { kind: 'grab', t: [185, 620] }, R: { kind: 'grab', t: [430, 640] } }); drawBeard(p, false); },
      x: 0, y: DECKY, z: 1.6, s: 1.05, tint, order: 3, ground: DECKY });
    out.push({ key: 'crewL' + (blinkAt(f, 21) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, CREW1, {
      expr0: 'neutral', look: 0.35, blink: blinkAt(f, 21), seed: 21, facing: 1,
      L: { kind: 'grab', t: [185, 650] }, R: { kind: 'grab', t: [420, 650] } }),
      x: -3.4, y: DECKY, z: 0.2, s: 1.0, tint, order: 3, ground: DECKY });
  }

  // ambient harbour crew on distant decks (whole world in motion)
  out.push(...T.crowdWalk(3, { f, f0: 0, from: [-30, -8], to: [320, -8], speed: 0.7, zSpread: 0.6, head: 0.2 + (f % 900) / 4000, outfits: [CREW1, CREW2, MERCH], groundY: 1.25, tint }));
  return out;
};

export const fxAt = (f, T) => {
  const out = [];
  for (const [dx, dy, ph0] of [[0, 0, 0], [3, 1, 0.4], [-2.5, 1.6, 0.8]]) {
    const t = q(((f * 0.008 + ph0) % 1), 2);
    out.push({ key: 'bird' + dx + t, draw: (p) => T.fxNote(p, 0, '#e8e4da'), x: -60 + t * 400 + dx, y: 19 + dy + Math.sin(t * 6.28) * 0.8, z: -14 + dx, s: 0.07, blob: false, shadow: false, order: 5 });
  }
  // fuse smoke curls around Blackbeard's face
  if (f >= 656 && f < 825) {
    const t = q(((f - 656) % 60) / 60, 2);
    out.push({ key: 'smoke' + t, draw: (p) => T.fxPuff(p, t), x: 90, y: 4.5 + t * 1.1, z: 2.5, s: 0.45 + t * 0.15, blob: false, shadow: false, order: 5 });
  }
  return out;
};
