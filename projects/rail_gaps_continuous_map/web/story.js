// Continuous-map test: ONE world, NO cuts. Original 41.112 s narration, 30 fps, TOTAL 1233, 113 words.
// Places on one long route (z): start joint -20 -> heat joint -220 -> buckle -390 -> bridge -560.
// Phrase changes are camera arrivals/actions along the route, never jumps.
export const FPS = 30, TOTAL = 1233, DECK = 0;
export const SHOTS = [{ id: 'map', a: 0, b: 1232, light: 'day' }];
export const shotAt = (f) => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const keys = (K, f) => {
  if (f <= K[0][0]) return K[0][1];
  for (let i = 0; i < K.length - 1; i++) if (f <= K[i + 1][0]) return lerp(K[i][1], K[i + 1][1], smooth((f - K[i][0]) / (K[i + 1][0] - K[i][0])));
  return K[K.length - 1][1];
};

export const LIGHTS = {
  day: { az: 130, el: 42, sky: '#cfe8ff', ground: '#84b25c', hemi: 1.15, sun: '#fff6e0', sunI: 3.5, fog: '#d8ecfa', fogNear: 55, fogFar: 950, skyTop: '#3d8be0', skyHor: '#eaf6ff', sat: 1.3, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.08, lift: '#161310', shadowExt: 30 },
  hot: { az: 95, el: 62, sky: '#ffe9c4', ground: '#b89f58', hemi: 1.2, sun: '#ffe9b0', sunI: 3.9, fog: '#f7e3ba', fogNear: 55, fogFar: 950, skyTop: '#4a97e6', skyHor: '#fff3d6', sat: 1.34, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.08, lift: '#161310', shadowExt: 30 },
};
const hexLerp = (a, b, t) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, '0')).join('');
};
export const lightFor = (S, f) => {
  const hot = smooth(ramp(f, 430, 580)) * (1 - 0.8 * smooth(ramp(f, 1090, 1200)));
  const out = {};
  for (const k of Object.keys(LIGHTS.day)) {
    const a = LIGHTS.day[k], b = LIGHTS.hot[k];
    out[k] = typeof a === 'number' ? lerp(a, b, hot) : hexLerp(a, b, hot);
  }
  return out;
};

// One continuous camera path. Travel legs: 460-560 (to heat joint), 785-880 (to buckle), 1085-1150 (to bridge).
const CAMK = [
  { f: 0, pos: [-6.2, 2.6, 20], look: [-1.7, 0.6, -20], fov: 50 },
  { f: 120, pos: [-5.0, 1.5, -2], look: [-1.7, 0.5, -20], fov: 47 },
  { f: 211, pos: [-4.2, 0.95, -10], look: [-1.7, 0.45, -20], fov: 45 },
  { f: 300, pos: [-6.4, 2.6, -36], look: [-1.2, 0.7, -21], fov: 47 },
  { f: 400, pos: [-1.5, 6.5, -52], look: [0, 0.5, -30], fov: 49 },
  { f: 460, pos: [0, 10, -72], look: [0, 0.5, -130], fov: 50 },
  { f: 560, pos: [-3.6, 2.2, -212], look: [-1.7, 0.4, -220], fov: 44 },
  { f: 630, pos: [-3.2, 1.8, -214], look: [-1.7, 0.4, -220], fov: 43 },
  { f: 740, pos: [-5.0, 1.7, -210], look: [-1.7, 0.6, -224], fov: 45 },
  { f: 785, pos: [-2, 4.2, -252], look: [0.5, 0.5, -305], fov: 48 },
  { f: 880, pos: [5.2, 2.8, -340], look: [1.7, 0.5, -390], fov: 40 },
  { f: 960, pos: [4.8, 2.4, -344], look: [1.7, 0.5, -392], fov: 40 },
  { f: 1085, pos: [4.6, 2.8, -342], look: [1.7, 0.6, -392], fov: 41 },
  { f: 1150, pos: [0, 17, -468], look: [0, 6, -560], fov: 50 },
  { f: 1232, pos: [2.4, 12.0, -546], look: [0, 10.0, -561], fov: 47 },
];
const travelPulse = (f) => {
  for (const [a, b] of [[460, 560], [785, 880], [1085, 1150]]) if (f >= a && f <= b) return Math.sin(Math.PI * (f - a) / (b - a));
  return 0;
};
export const camAt = (f) => {
  let c;
  if (f <= CAMK[0].f) c = { pos: [...CAMK[0].pos], look: [...CAMK[0].look], fov: CAMK[0].fov };
  else if (f >= CAMK[CAMK.length - 1].f) { const L = CAMK[CAMK.length - 1]; c = { pos: [...L.pos], look: [...L.look], fov: L.fov }; }
  else for (let i = 0; i < CAMK.length - 1; i++) if (f >= CAMK[i].f && f <= CAMK[i + 1].f) {
    const t = smooth((f - CAMK[i].f) / (CAMK[i + 1].f - CAMK[i].f)), a = CAMK[i], b = CAMK[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t) };
  }
  const env = ramp(f, 8, 38);
  c.pos[0] += env * 0.02 * Math.sin(f * 0.09);
  c.pos[1] += env * 0.012 * Math.sin(f * 0.07 + 1.7);
  c.roll = env * (0.2 * Math.sin(f * 0.05) - 2.0 * travelPulse(f));
  c.flash = 0; c.shadowAt = [...c.look];
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => { const c = camAt(f); return { focus: dist(c.pos, c.look), cinf: 0 }; };
export const PHASE = (f) => f / 30;

const TRAIN_Z = [[0, 25], [211, -18.8], [300, -70], [460, -140], [620, -180], [705, -205], [740, -218.8], [820, -270], [900, -300], [1232, -300]];
export const worldAt = (f) => {
  const W = { gapClose: 0, buckle: 0, heat: 0, sunY: 0, gapRing: 0, push: 0, kink: 0, trainZ: -80, trainTrack: -1, trainSpd: 0, click: 0, bridgeShift: 0, train2Z: -358.8, sunZ: -160 };
  W.heat = (0.2 * ramp(f, 300, 460) + 0.8 * ramp(f, 460, 700)) * (1 - 0.55 * smooth(ramp(f, 1090, 1200)));
  W.sunY = keys([[0, 0], [300, 0.3], [560, 0.75], [900, 1], [1232, 0.55]], f);
  W.gapClose = 0.45 * ramp(f, 560, 630) + 0.55 * ramp(f, 684, 714);
  W.buckle = smooth(ramp(f, 860, 970));
  W.trainZ = keys(TRAIN_Z, f);
  W.trainSpd = f < 880 ? 1 : 0;
  W.click = Math.max(ramp(f, 205, 214) * (1 - ramp(f, 220, 240)), ramp(f, 735, 744) * (1 - ramp(f, 750, 770)));
  W.bridgeShift = ramp(f, 1189, 1225);
  W.sunZ = camAt(f).look[2] - 140;
  return W;
};
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: 0, blob: true, shadow: true, ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const bob = (f) => q(0.012 * Math.sin(f * 0.14), 3);
const CS = 1.32;
const walkPhase = (f) => q(((f >> 1) * 0.09) % 1, 3);
const walkBob = (f) => q(0.035 * Math.abs(Math.sin((f >> 1) * 0.56)), 3);

export const actorsAt = (f, T) => {
  const out = [];
  const eng = (o, pos) => out.push(R(T, 'engineer', { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5), bob: bob(f), ...o }, pos, { s: CS }));
  const ins = (o, pos) => out.push(R(T, 'inspector', { seed: 7, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 7), bob: bob(f + 9), ...o }, pos, { s: CS }));
  if (f < 470) {
    // start-joint crew: watch the wheel click, then puzzle over the "mistake"
    eng({ expr: f >= 326 ? 'puzzled' : 'duty', look: 0.5, facing: 1, headTilt: q(f >= 326 ? 3 : 6, 1), stoop: q(0.5 * (1 - ramp(f, 300, 380)), 2), R: f >= 180 ? 'point' : 'hang' }, [-3.4, 0, -25]);
    ins({ expr: f >= 326 ? 'puzzled' : 'stern', look: -0.5, facing: -1, headTilt: 3, L: f >= 326 ? 'point' : 'hang' }, [3.0, 0, -13]);
  } else if (f < 800) {
    // heat-joint crew: inspect the closing gap, relief as the train rolls safely
    eng({ expr: f >= 741 ? 'smile' : 'duty', look: 0.45, facing: 1, headTilt: 3, stoop: q(0.55 * (1 - ramp(f, 690, 730)), 2), R: f >= 755 ? 'up' : 'point' }, [-3.8, 0, -224]);
    ins({ expr: f >= 755 ? 'relief' : 'worried', look: -0.4, facing: -1, headTilt: 3 }, [0.4, 0, -228]);
  } else if (f < 1090) {
    // buckle crew: step back as the track bends, stopped train holds its distance
    const back = ramp(f, 880, 950), walking = f >= 880 && f < 950;
    eng({ expr: f >= 913 ? 'gasp' : 'worried', look: 0.55, facing: 1, headTilt: q(f >= 913 ? 7 : 4, 1), R: f >= 1019 ? 'point' : 'hang',
      walk: walking ? 1 : 0, phase: walkPhase(f), bob: walking ? walkBob(f) : bob(f), blink: f >= 913 && f < 928 ? 1 : blinkAt(f, 5) },
      [q(lerp(-3.2, -3.8, smooth(back)), 3), 0, q(lerp(-378, -370, smooth(back)), 3)]);
    ins({ expr: f >= 1052 ? 'relief' : 'gasp', look: 0.4, facing: 1, headTilt: 5, R: 'cover' }, [4.6, 0, -386]);
  }
  return out;
};
export const fxAt = (f, T) => [];
