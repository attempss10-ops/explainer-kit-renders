// Shot plan for "Operation Mincemeat — The Fake Officer Who Misled an Army".
// ONE continuous Mediterranean sea map along X, no cuts: planning table ->
// identity table -> submarine -> Huelva -> intelligence map -> Sicily -> loop-back.
// Voice: Warm Pebble avocado_v2:chip speed 112, 47.729 s, 124 words, 1432 frames.
export const FPS = 30, TOTAL = 1432, DECK = 0;
export const SHOTS = [
  { id: 'planning', a: 0, b: 611, light: 'day' },
  { id: 'identity', a: 612, b: 881, light: 'day' },
  { id: 'release', a: 882, b: 1052, light: 'dawn' },
  { id: 'intelligence', a: 1053, b: 1200, light: 'day' },
  { id: 'sicily', a: 1201, b: 1308, light: 'gold' },
  { id: 'loop', a: 1309, b: 1431, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// contact-word frames (from words.json): body 101, identity 146, chained 185,
// briefcase 195, Sicily 275/352, Guess 498, dressed 620, clues 773,
// chained 794, released 906, papers 984, Greece 1092, Sardinia 1105,
// misdirected 1211, Sicily 1249, surprise 1281, Send 1310, believed 1401.
export const LIGHTS = {
  day: { az: 140, el: 52, sky: '#c4d6f2', ground: '#5d7a52', hemi: 1.28, sun: '#fff1dc', sunI: 2.45, fog: '#cadcf0', fogNear: 80, fogFar: 900,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 70 },
  dawn: { az: 125, el: 34, sky: '#d8e4f2', ground: '#667a5e', hemi: 1.22, sun: '#ffe3b8', sunI: 2.25, fog: '#d9e6f2', fogNear: 80, fogFar: 900,
    skyTop: '#5d8fd0', skyHor: '#e8dfc8', sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#63b3c4', glint: '#fff3d9', vig: 0.2, shadowExt: 70 },
  gold: { az: 155, el: 32, sky: '#f2d9b8', ground: '#7a6a4c', hemi: 1.18, sun: '#ffd9a0', sunI: 2.25, fog: '#ecd9bd', fogNear: 80, fogFar: 900,
    skyTop: '#5d8fd0', skyHor: '#f2d9b8', sat: 1.1, waterDeep: '#2c6c8c', waterShal: '#63b3c4', glint: '#fff3d9', vig: 0.2, shadowExt: 70 },
};
export const lightFor = (S, f) => {
  if (f >= 1309) { const k = ramp(f, 1309, 1431); return { ...LIGHTS.gold, ...Object.fromEntries(Object.entries(LIGHTS.day).map(([kk, v]) => [kk, typeof v === 'number' ? lerp(LIGHTS.gold[kk], v, k) : (k > 0.5 ? v : LIGHTS.gold[kk])])) }; }
  return { ...(LIGHTS[S.light] || LIGHTS.day) };
};

// ---------- one continuous camera path ----------
const OPEN = { pos: [-8.5, 4.3, 11.2], look: [0.4, 2.9, 0], fov: 52 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 101, pos: [-7.2, 4.0, 9.8], look: [0.4, 2.9, 0.4], fov: 51 },
  { f: 195, pos: [-6.4, 3.8, 8.8], look: [0.6, 2.8, 0.6], fov: 50 },
  { f: 275, pos: [-5.2, 5.0, 13.0], look: [1.5, 2.7, -2], fov: 53 },
  { f: 352, pos: [-6.8, 3.9, 9.4], look: [0.2, 2.8, 0.2], fov: 51 },
  { f: 498, pos: [-6.0, 3.8, 8.6], look: [0.6, 3.0, 0.6], fov: 50 },
  { f: 575, pos: [22, 6.4, 15], look: [42, 3.0, -2], fov: 53 },
  { f: 620, pos: [37.5, 4.1, 10.2], look: [45.4, 2.8, 0.4], fov: 51 },
  { f: 773, pos: [38.2, 3.8, 8.4], look: [45.4, 2.8, 0.6], fov: 50 },
  { f: 794, pos: [38.0, 3.7, 8.0], look: [45.5, 2.8, 0.7], fov: 50 },
  { f: 850, pos: [38.0, 3.7, 8.0], look: [45.5, 2.8, 0.7], fov: 50 },
  { f: 882, pos: [66, 6.0, 14], look: [88, 2.8, -2], fov: 52 },
  { f: 906, pos: [82.5, 4.0, 10.4], look: [90.4, 2.8, 0.4], fov: 51 },
  { f: 950, pos: [82.5, 4.0, 10.4], look: [90.4, 2.8, 0.4], fov: 51 },
  { f: 968, pos: [110, 5.8, 14], look: [132, 2.7, -1], fov: 52 },
  { f: 984, pos: [127.5, 3.9, 9.2], look: [135.4, 2.7, 0.5], fov: 51 },
  { f: 1045, pos: [152, 6.2, 14.5], look: [176, 2.8, -2], fov: 52 },
  { f: 1092, pos: [172.5, 3.9, 9.0], look: [180.4, 2.8, 0.5], fov: 50 },
  { f: 1150, pos: [174, 4.2, 10.5], look: [180, 2.8, 0], fov: 51 },
  { f: 1211, pos: [202, 5.8, 14], look: [222, 2.9, -2], fov: 52 },
  { f: 1281, pos: [224.5, 3.9, 3.5], look: [232.4, 2.9, -7.5], fov: 50 },
  { f: 1310, pos: [214, 5.2, 13.5], look: [224, 3.0, -1], fov: 52 },
  { f: 1355, pos: [130, 11, 25], look: [45, 3.2, -4], fov: 55 },
  { f: 1401, ...OPEN },
  { f: 1431, ...OPEN },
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
  const focusPt = f < 612 ? [0, 2.9, 0] : f < 882 ? [45, 2.8, 0] : f < 973 ? [90, 2.8, 0] : f < 1053 ? [135, 2.7, 0] : f < 1201 ? [180, 2.8, 0] : f < 1309 ? [225, 3.0, 0] : [0, 2.9, 0];
  return { focus: dist(C.pos, focusPt), cinf: 0 };
};

export const worldAt = (f) => ({
  scene: 'mediterranean',
  sicilyPress: ramp(f, 345, 352) * (1 - ramp(f, 380, 410)),
  clueK: ramp(f, 720, 773),
  chainK: ramp(f, 787, 794),
  lidK: ramp(f, 890, 906),
  lowerK: ramp(f, 906, 950),
  handoffK: ramp(f, 973, 984),
  markerK: ramp(f, 1053, 1092),
  sardiniaK: ramp(f, 1092, 1105),
  shipK: ramp(f, 1211, 1281),
  loopK: ramp(f, 1310, 1431),
});

// ---------- cast ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const BRIT = { jacket: '#5d6b3a', pants: '#33333c', boots: '#191920', skin: '#f5c9a0', hair: '#241a14', cap: '#24365e' };
const BRIT2 = { jacket: '#8a6a4a', pants: '#2c2c34', boots: '#191920', skin: '#c99067', hair: '#1e1714', cap: '#7b2e2e' };
const CREW = { jacket: '#24365e', pants: '#23232e', boots: '#191920', skin: '#ffe2c2', hair: '#3b2a20', cap: '#5c5a57' };
const CREW2 = { jacket: '#3a4356', pants: '#23232e', boots: '#191920', skin: '#e8b98a', hair: '#241a14', cap: '#8a6a24' };
const FISH = { jacket: '#b8482e', pants: '#33333c', boots: '#191920', skin: '#c99067', hair: '#1e1714', cap: '#e8e0cc' };
const GER = { jacket: '#3a3f46', pants: '#23232e', boots: '#191920', skin: '#ffe2c2', hair: '#3b2a20', cap: '#14141c' };
const GER2 = { jacket: '#5c5a57', pants: '#2c2c34', boots: '#191920', skin: '#f5c9a0', hair: '#241a14', cap: '#33546e' };
const SAIL = { jacket: '#24365e', pants: '#23232e', boots: '#191920', skin: '#f5c9a0', hair: '#241a14', cap: '#e8e0cc' };
const SAIL2 = { jacket: '#5d7a3a', pants: '#33333c', boots: '#191920', skin: '#c99067', hair: '#1e1714', cap: '#b8482e' };

const drawBriefcase = (p, x, y, chain = 0) => {
  p.poly([[x - 120, y], [x + 120, y], [x + 110, y + 96], [x - 110, y + 96]], '#7a4a2a', 6);
  p.stroke([[x - 120, y + 30], [x + 120, y + 30]], 9, '#3a3f46');
  p.stroke([[x - 44, y], [x - 44, y - 30], [x + 44, y - 30], [x + 44, y]], 10, '#3a3f46');
  p.dot(x, y + 24, 10, '#d9a62e');
  if (chain > 0) {
    for (let i = 0; i < 5; i++) p.ell(x + 96 + i * 16, y + 18 - i * 4, 8, 5, '#b8bcc4', 2);
  }
};
const drawLetter = (p, x, y) => {
  p.poly([[x - 62, y - 78], [x + 62, y - 78], [x + 62, y + 78], [x - 62, y + 78]], '#f4ecd8', 5);
  p.stroke([[x - 30, y - 30], [x + 30, y - 30]], 4, '#8a7a5c');
  p.stroke([[x - 30, y - 8], [x + 22, y - 8]], 4, '#8a7a5c');
  p.dot(x + 18, y + 28, 13, '#a8232e');
};
const drawPhoto = (p, x, y) => {
  p.poly([[x - 34, y - 44], [x + 34, y - 44], [x + 34, y + 44], [x - 34, y + 44]], '#e8e0cc', 4);
  p.ell(x, y - 8, 16, 20, '#c99067', 3);
  p.poly([[x - 22, y + 34], [x + 22, y + 34], [x + 12, y + 8], [x - 12, y + 8]], '#5d6b3a', 3);
};
const drawUniform = (p, x, y) => {
  p.poly([[x - 150, y - 50], [x - 50, y - 90], [x + 50, y - 90], [x + 150, y - 50], [x + 115, y + 120], [x - 115, y + 120]], '#5d6b3a', 6);
  p.stroke([[x, y - 66], [x, y + 92]], 5, '#3f4a28');
  p.poly([[x - 58, y + 8], [x - 18, y + 8], [x - 18, y + 42], [x - 58, y + 42]], '#4a5730', 3);
  p.poly([[x + 18, y + 8], [x + 58, y + 8], [x + 58, y + 42], [x + 18, y + 42]], '#4a5730', 3);
  p.ell(x, y - 92, 52, 18, '#24365e', 4);
};
const drawBinoculars = (p, x, y) => {
  p.ell(x - 24, y, 20, 24, '#23232e', 4); p.ell(x + 24, y, 20, 24, '#23232e', 4);
  p.stroke([[x - 24, y - 18], [x + 24, y - 18]], 7, '#23232e');
};

export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';
  const GY = 1.25;

  if (f < 615) { // planning table: briefcase, Sicily press, guess invite
    const phase = f < 195 ? 'brief' : f < 352 ? 'sicily' : f < 498 ? 'plan' : 'guess';
    out.push({ key: 'plan' + phase + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, BRIT, { at: [-150, 0], expr0: phase === 'guess' ? 'grin' : 'stern', look: phase === 'guess' ? 0.55 : 0.4, blink: blinkAt(f, 7), seed: 7, facing: 1,
        L: { kind: 'grab', t: [185, 650] }, R: phase === 'guess' ? 'up' : phase === 'sicily' ? 'point' : { kind: 'grab', t: [430, 650] } });
      drawBriefcase(p, 300, 650, f >= 185 ? 1 : 0);
      T.poseFront(p, BRIT2, { at: [150, 0], expr0: phase === 'sicily' ? 'nervous' : 'neutral', look: 0.32, blink: blinkAt(f, 21), seed: 21, facing: 1,
        L: { kind: 'grab', t: [185, 650] }, R: phase === 'sicily' ? { kind: 'grab', t: [415, 640] } : 'hang' });
    }, x: 0, y: GY, z: 1.7, s: 1.3, tint, order: 3, ground: GY });
  }
  if (f >= 600 && f < 890) { // identity table: uniform, clues, chain
    const clue = ramp(f, 720, 773), chain = ramp(f, 787, 794);
    const hx = 250 + clue * 55, hy = 610 - clue * 20;
    out.push({ key: 'ident' + q(clue, 1) + q(chain, 1) + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, BRIT, { at: [-150, 0], expr0: 'stern', look: 0.35, blink: blinkAt(f, 7), seed: 7, facing: 1,
        L: { kind: 'grab', t: [185, 650] }, R: { kind: 'grab', t: [415, 650] } });
      drawUniform(p, 300, 650);
      if (clue > 0.15) drawPhoto(p, hx, hy);
      if (clue > 0.55) drawLetter(p, 355, 640);
      drawBriefcase(p, 300, 725, chain);
      T.poseFront(p, BRIT2, { at: [150, 0], expr0: 'neutral', look: 0.3, blink: blinkAt(f, 21), seed: 21, facing: 1,
        L: { kind: 'grab', t: [185, 700] }, R: chain > 0.4 ? { kind: 'grab', t: [415, 725] } : { kind: 'grab', t: [415, 640] } });
    }, x: 45, y: GY, z: 1.7, s: 1.3, tint, order: 3, ground: GY });
  }
  if (f >= 875 && f < 990) { // submarine deck: canister lid, gentle lower
    const lid = ramp(f, 890, 906), lower = ramp(f, 906, 950);
    out.push({ key: 'sub' + q(lid, 1) + q(lower, 1) + (blinkAt(f, 31) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, CREW, { at: [-150, 0], expr0: 'stern', look: 0.35, blink: blinkAt(f, 31), seed: 31, facing: 1, tilt: lower * 3,
        L: 'hang', R: { kind: 'grab', t: [415, 650] } });
      p.poly([[170, 660], [430, 660], [430, 690], [170, 690]], '#5c5a57', 5);
      p.poly([[170, 660 - lid * 36], [430, 660 - lid * 36], [430, 672 - lid * 36], [170, 672 - lid * 36]], '#8a8f98', 4);
      T.poseFront(p, CREW2, { at: [150, 0], expr0: 'stern', look: 0.3, blink: blinkAt(f, 32), seed: 32, facing: 1, tilt: -lower * 3,
        L: { kind: 'grab', t: [185, 650] }, R: 'hang' });
    }, x: 90, y: 2.12, z: 2.3, s: 1.22, tint, order: 3, ground: 2.12 });
  }
  if (f >= 955 && f < 1060) { // Huelva: fisherman finds briefcase, handoff begins
    const hand = ramp(f, 973, 984);
    out.push({ key: 'huelva' + q(hand, 1) + (blinkAt(f, 41) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, FISH, { at: [-150, 0], expr0: hand > 0.5 ? 'grin' : 'shock', look: 0.35, blink: blinkAt(f, 41), seed: 41, facing: 1,
        L: 'hang', R: { kind: 'grab', t: [415, 650] } });
      drawBriefcase(p, 300, 650, 1);
      T.poseFront(p, BRIT2, { at: [150, 0], expr0: 'neutral', look: 0.3, blink: blinkAt(f, 21), seed: 21, facing: 1,
        L: { kind: 'grab', t: [185, 650] }, R: 'hang' });
    }, x: 135, y: GY, z: 1.7, s: 1.3, tint, order: 3, ground: GY });
  }
  if (f >= 1045 && f < 1215) { // intelligence: letter read, markers move
    const mk = ramp(f, 1053, 1092), sk = ramp(f, 1092, 1105);
    out.push({ key: 'intel' + q(mk, 1) + q(sk, 1) + (blinkAt(f, 51) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, GER, { at: [-150, 0], expr0: mk > 0.5 ? 'grin' : 'stern', look: 0.38, blink: blinkAt(f, 51), seed: 51, facing: 1,
        L: { kind: 'grab', t: [185, 620] }, R: { kind: 'grab', t: [415, 640] } });
      drawLetter(p, 255, 610);
      T.poseFront(p, GER2, { at: [150, 0], expr0: 'neutral', look: 0.3, blink: blinkAt(f, 52), seed: 52, facing: 1,
        L: { kind: 'grab', t: [185, 650] }, R: sk > 0.4 ? 'point' : 'hang' });
    }, x: 180, y: GY, z: 1.7, s: 1.3, tint, order: 3, ground: GY });
  }
  if (f >= 1200 && f < 1320) { // Sicily approach: rail, binoculars, relief
    out.push({ key: 'sicily' + (blinkAt(f, 61) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, SAIL, { at: [-150, 0], expr0: 'grin', look: 0.45, blink: blinkAt(f, 61), seed: 61, facing: 1,
        L: { kind: 'grab', t: [185, 640] }, R: { kind: 'grab', t: [415, 640] } });
      drawBinoculars(p, 150, 300);
      T.poseFront(p, SAIL2, { at: [150, 0], expr0: 'neutral', look: 0.35, blink: blinkAt(f, 62), seed: 62, facing: 1,
        L: { kind: 'grab', t: [185, 640] }, R: { kind: 'grab', t: [415, 640] } });
    }, x: 226 + ramp(f, 1211, 1281) * 7, y: 2.06, z: -8, s: 1.25, tint, order: 3, ground: 2.06 });
  }
  if (f >= 1309) { // loop-back: identical opening planning state
    out.push({ key: 'loop' + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, BRIT, { at: [-150, 0], expr0: 'stern', look: 0.4, blink: blinkAt(f, 7), seed: 7, facing: 1,
        L: { kind: 'grab', t: [185, 650] }, R: { kind: 'grab', t: [430, 650] } });
      drawBriefcase(p, 300, 650, 1);
      T.poseFront(p, BRIT2, { at: [150, 0], expr0: 'neutral', look: 0.32, blink: blinkAt(f, 21), seed: 21, facing: 1,
        L: { kind: 'grab', t: [185, 650] }, R: 'hang' });
    }, x: 0, y: GY, z: 1.7, s: 1.3, tint, order: 3, ground: GY });
  }

  // ambient harbour hands on the quays (whole world in motion)
  out.push(...T.crowdWalk(3, { f, f0: 0, from: [-30, -8], to: [330, -8], speed: 0.65, zSpread: 0.6, head: 0.2 + (f % 900) / 4000, outfits: [CREW, FISH, BRIT2], groundY: GY, tint }));
  return out;
};

export const fxAt = (f, T) => {
  const out = [];
  for (const [dx, dy, ph0] of [[0, 0, 0], [3, 1, 0.4], [-2.5, 1.6, 0.8]]) {
    const t = q(((f * 0.008 + ph0) % 1), 2);
    out.push({ key: 'bird' + dx + t, draw: (p) => T.fxNote(p, 0, '#e8e4da'), x: -60 + t * 420 + dx, y: 19 + dy + Math.sin(t * 6.28) * 0.8, z: -14 + dx, s: 0.07, blob: false, shadow: false, order: 5 });
  }
  if (f >= 906 && f < 990) {
    const t = q(((f - 906) % 45) / 45, 2);
    out.push({ key: 'splash' + t, draw: (p) => T.fxPuff(p, t), x: 93, y: 1.2 + t * 0.5, z: 3.2, s: 0.35 + t * 0.12, blob: false, shadow: false, order: 5 });
  }
  return out;
};
