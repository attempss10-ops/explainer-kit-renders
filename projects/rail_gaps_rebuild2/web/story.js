// Pass-2 shot plan (fixtestvideo.md) — original 41.112 s narration, 30 fps, TOTAL 1233, 113 words.
// No unspoken labels/arrows, no subscribe pill, clean bridge-question finish (no loop-back).
export const FPS = 30, TOTAL = 1233, DECK = 0;
export const SHOTS = [
  { id: 'b1', a: 0, b: 140, light: 'day' },
  { id: 'b2', a: 141, b: 295, light: 'day' },
  { id: 'b3', a: 296, b: 460, light: 'day' },
  { id: 'b4', a: 461, b: 630, light: 'hot' },
  { id: 'b5', a: 631, b: 785, light: 'hot' },
  { id: 'b6', a: 786, b: 1085, light: 'hot' },
  { id: 'b7', a: 1086, b: 1232, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const pop = (f, a, d = 12) => { const t = ramp(f, a, a + d); return t <= 0 ? 0 : t < 1 ? 1 + 0.25 * Math.sin(t * Math.PI) : 1; };

export const LIGHTS = {
  day: { az: 130, el: 42, sky: '#cfe8ff', ground: '#84b25c', hemi: 1.15, sun: '#fff6e0', sunI: 3.5, fog: '#d8ecfa', fogNear: 30, fogFar: 380, skyTop: '#3d8be0', skyHor: '#eaf6ff', sat: 1.3, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.08, lift: '#161310', shadowExt: 18 },
  hot: { az: 95, el: 62, sky: '#ffe9c4', ground: '#b89f58', hemi: 1.2, sun: '#ffe9b0', sunI: 3.9, fog: '#f7e3ba', fogNear: 30, fogFar: 370, skyTop: '#4a97e6', skyHor: '#fff3d6', sat: 1.34, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.08, lift: '#161310', shadowExt: 18 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });
const CAMS = {
  b1: [{ f: 0, pos: [-1.7, 0.8, 7.2], look: [-1.7, 0.5, -6], fov: 50 }, { f: 80, pos: [-2.1, 0.72, 3.2], look: [-1.7, 0.48, -3], fov: 47 }, { f: 140, pos: [-2.7, 0.7, 0.9], look: [-1.7, 0.46, -2], fov: 45 }],
  b2: [{ f: 141, pos: [-4.4, 0.72, 0.7], look: [-1.8, 0.52, -2.0], fov: 46 }, { f: 230, pos: [-4.3, 0.74, 0.3], look: [-1.8, 0.52, -2.1], fov: 45 }, { f: 295, pos: [0, 2.2, 8.8], look: [0, 1.25, -4], fov: 48 }],
  b3: [{ f: 296, pos: [-0.9, 1.9, 3.6], look: [-2.6, 1.65, -2.0], fov: 46 }, { f: 380, pos: [-1.7, 1.8, 1.1], look: [-2.75, 1.65, -2.1], fov: 44 }, { f: 460, pos: [-2.0, 1.3, 0.5], look: [-1.75, 0.48, -2.0], fov: 44 }],
  b4: [{ f: 461, pos: [-3.2, 0.74, -0.45], look: [-1.7, 0.46, -2.0], fov: 43 }, { f: 560, pos: [-3.15, 0.72, -0.6], look: [-1.7, 0.46, -2.0], fov: 42 }, { f: 630, pos: [-3.1, 0.7, -0.7], look: [-1.7, 0.46, -2.0], fov: 41 }],
  b5: [{ f: 631, pos: [-1.5, 1.1, 1.6], look: [-1.7, 0.5, -2.5], fov: 44 }, { f: 720, pos: [-0.6, 1.8, 5.4], look: [-1.2, 0.9, -3], fov: 46 }, { f: 785, pos: [0.2, 2.2, 8.6], look: [-0.4, 1.1, -4], fov: 47 }],
  b6: [{ f: 786, pos: [4.2, 3.2, 3.5], look: [1.7, 0.4, -13], fov: 47 }, { f: 940, pos: [3.9, 2.9, 1.8], look: [1.7, 0.4, -15], fov: 46 }, { f: 1085, pos: [3.4, 2.6, 0.6], look: [1.7, 0.5, -16], fov: 45 }],
  b7: [{ f: 1086, pos: [0.8, 10.7, -79], look: [0, 9.7, -86], fov: 45 }, { f: 1155, pos: [2.4, 11.0, -75], look: [0, 9.6, -86], fov: 46 }, { f: 1232, pos: [7.5, 12.5, -63], look: [0, 8.6, -86], fov: 48 }],
};
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id]; let c;
  if (f <= K[0].f) c = { pos: [...K[0].pos], look: [...K[0].look], fov: K[0].fov, roll: 0 };
  else if (f >= K[K.length - 1].f) { const L = K[K.length - 1]; c = { pos: [...L.pos], look: [...L.look], fov: L.fov, roll: 0 }; }
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  const env = ramp(f, 8, 38);
  c.pos[0] += env * (0.03 * Math.sin(f * 0.11) + 0.015 * Math.sin(f * 0.041));
  c.pos[1] += env * 0.018 * Math.sin(f * 0.093 + 1.7);
  c.roll = env * 0.3 * Math.sin(f * 0.05);
  c.flash = 0; c.shadowAt = [0, 1.2, -4]; return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => ({ focus: dist(camAt(f).pos, [0, 1.2, -3]), cinf: 0 });
export const PHASE = (f) => f / 30;

export const worldAt = (f) => {
  const S = shotAt(f);
  const W = { gapClose: 0, buckle: 0, heat: 0, sunY: 0, gapRing: 0, push: 0, kink: 0, trainZ: -80, trainTrack: -1, trainSpd: 0, click: 0, bridgeShift: 0 };
  switch (S.id) {
    case 'b1':
      W.trainZ = lerp(-62, -20, smooth(ramp(f, 10, 140))); W.trainSpd = 1;
      break;
    case 'b2':
      W.trainZ = lerp(-20, 7, smooth(ramp(f, 141, 262))); W.trainSpd = f < 262 ? 1 : 0; W.click = ramp(f, 205, 214) * (1 - ramp(f, 220, 240)); // front wheel reaches the joint near f211
      W.sunY = 0.25 * ramp(f, 221, 295); W.heat = 0.2 * ramp(f, 221, 295);
      break;
    case 'b3':
      W.sunY = 0.35; W.heat = 0.3;
      W.trainZ = 16; W.trainSpd = 0;
      break;
    case 'b4':
      W.sunY = 0.75; W.heat = 0.35 + 0.55 * ramp(f, 504, 580);
      W.gapClose = 0.45 * ramp(f, 568, 630);
      break;
    case 'b5':
      W.sunY = 0.88; W.heat = 0.92;
      W.gapClose = 0.45 + 0.55 * ramp(f, 684, 714);
      W.trainZ = lerp(-34, 9, smooth(ramp(f, 700, 782))); W.trainSpd = 1;
      break;
    case 'b6':
      W.sunY = 1; W.heat = 1; W.gapClose = 1;
      W.buckle = smooth(ramp(f, 845, 955));
      W.trainTrack = 1; W.trainZ = -36; W.trainSpd = 0;
      break;
    case 'b7':
      W.sunY = 0.5; W.heat = 0.4;
      W.bridgeShift = ramp(f, 1189, 1225);
      break;
  }
  return W;
};
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: 0, blob: true, shadow: true, ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const bob = (f) => q(0.012 * Math.sin(f * 0.14), 3);
const EX = -2.3, IX = 2.35, CZ = -1.2, CS = 1.32;
const walkPhase = (f) => q(((f >> 1) * 0.09) % 1, 3);
const walkBob = (f) => q(0.035 * Math.abs(Math.sin((f >> 1) * 0.56)), 3);

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const eng = (o, pos = [EX, 0, CZ], extra = {}) => out.push(R(T, 'engineer', { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5), bob: bob(f), ...o }, pos, { s: CS, ...extra }));
  const ins = (o, pos = [IX, 0, -2.6], extra = {}) => out.push(R(T, 'inspector', { seed: 7, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 7), bob: bob(f + 9), ...o }, pos, { s: CS, ...extra }));
  switch (S.id) {
    case 'b1':
      break; // rail-level glide stays clean: train + joint carry the opening
    case 'b2': {
      // wheel insert stays clean: no character in b2
      break; }
    case 'b3': {
      eng({ expr: f >= 391 ? 'puzzled' : 'duty', look: f >= 391 ? 0.2 : 0.5, facing: f >= 391 ? 0 : 1, headTilt: q(f >= 391 ? 3 : 6, 1), stoop: q(0.5 * (1 - ramp(f, 370, 420)), 2), R: f >= 326 ? 'point' : 'hang' }, [-2.85, 0, -2.3]);
      ins({ expr: f >= 391 ? 'puzzled' : 'stern', look: -0.5, facing: -1, headTilt: 3, L: f >= 326 ? 'point' : 'hang' });
      break; }
    case 'b4': {
      // macro joint insert stays clean: no character in b4
      break; }
    case 'b5': {
      eng({ expr: f >= 741 ? 'smile' : 'duty', look: 0.45, facing: 1, headTilt: 3, stoop: q(0.55 * (1 - ramp(f, 690, 730)), 2), R: f >= 755 ? 'up' : 'point' }, [EX + 0.3, 0, CZ]);
      ins({ expr: f >= 755 ? 'relief' : 'worried', look: -0.4, facing: -1, headTilt: 3 });
      break; }
    case 'b6': {
      const back = ramp(f, 879, 935), walking = f >= 879 && f < 935;
      eng({ expr: f >= 913 ? 'gasp' : 'worried', look: 0.55, facing: 1, headTilt: q(f >= 913 ? 7 : 4, 1), R: f >= 1019 ? 'point' : 'hang',
        walk: walking ? 1 : 0, phase: walkPhase(f), bob: walking ? walkBob(f) : bob(f), blink: f >= 913 && f < 928 ? 1 : blinkAt(f, 5) },
        [q(lerp(EX + 0.6, EX - 0.2, smooth(back)), 3), 0, q(lerp(-4, -3.2, smooth(back)), 3)]);
      ins({ expr: f >= 1052 ? 'relief' : 'gasp', look: 0.4, facing: 1, headTilt: 5, R: 'cover' }, [IX, 0, -6]);
      break; }
    case 'b7':
      break;
  }
  return out;
};
export const fxAt = (f, T) => [];
