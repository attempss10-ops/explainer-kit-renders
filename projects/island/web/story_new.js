// Shot plan for "The Island Humans Cannot Visit" — 35.400 s, 30 fps, TOTAL 1062.
// Word frames from scripts/words_captions.json (94/94). Loop: S1/S8 same boat/island framing.
export const FPS = 30, TOTAL = 1062, DECK = 0;
export const SHOTS = [
  { id: 's1', a: 0, b: 148, light: 'day' },
  { id: 's2', a: 149, b: 285, light: 'day' },
  { id: 's3', a: 286, b: 399, light: 'day' },
  { id: 's4', a: 400, b: 520, light: 'day' },
  { id: 's5', a: 521, b: 655, light: 'day' },
  { id: 's6', a: 656, b: 781, light: 'day' },
  { id: 's7', a: 782, b: 931, light: 'day' },
  { id: 's8', a: 932, b: 1061, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const pulse = (f, a, b) => Math.sin(ramp(f, a, b) * Math.PI);

export const LIGHTS = {
  day: { az: 130, el: 42, sky: '#cfe8ff', ground: '#3d6b7a', hemi: 1.15, sun: '#fff4dc', sunI: 2.4, fog: '#cfe4f2', fogNear: 45, fogFar: 650, skyTop: '#4a90d9', skyHor: '#dcebf8', sat: 1.1, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.18, shadowExt: 16 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });
const BOAT = { pos: [0, 3.05, 10.4], look: [0, 1.8, 0], fov: 48 };
const CAMS = {
  s1: [{ f: 0, ...BOAT }, { f: 49, pos: [-0.3, 2.95, 8.6], look: [-0.3, 1.78, 0], fov: 47 }, { f: 148, pos: [-0.4, 2.9, 8.0], look: [-0.35, 1.75, 0], fov: 46 }],
  s2: [{ f: 149, pos: [-1.6, 3.1, 9.2], look: [-1.2, 1.9, -2], fov: 48 }, { f: 242, pos: [-0.6, 3.0, 8.6], look: [-0.5, 1.85, -2], fov: 47 }, { f: 285, pos: [1.4, 2.95, 8.4], look: [1.1, 1.8, -2], fov: 46 }],
  s3: [{ f: 286, pos: [0.2, 3.0, 9.0], look: [0.1, 1.85, 0], fov: 48 }, { f: 399, pos: [-0.2, 2.85, 7.9], look: [-0.15, 1.75, 0], fov: 46 }],
  s4: [{ f: 400, pos: [0.3, 2.9, 8.8], look: [0.2, 1.8, 0], fov: 48 }, { f: 520, pos: [-0.1, 2.75, 7.7], look: [-0.05, 1.72, 0], fov: 46 }],
  s5: [{ f: 521, pos: [-0.3, 3.0, 9.2], look: [-0.2, 1.85, 0], fov: 48 }, { f: 655, pos: [0.2, 2.8, 7.9], look: [0.1, 1.75, 0], fov: 46 }],
  s6: [{ f: 656, pos: [0.25, 3.0, 9.0], look: [0.15, 1.9, 0], fov: 48 }, { f: 781, pos: [-0.1, 2.8, 7.8], look: [-0.05, 1.8, 0], fov: 46 }],
  s7: [{ f: 782, pos: [0, 2.95, 9.0], look: [0, 1.85, 0], fov: 48 }, { f: 931, pos: [-0.2, 2.8, 7.8], look: [-0.1, 1.75, 0], fov: 46 }],
  s8: [{ f: 932, pos: [-0.4, 2.9, 8.0], look: [-0.35, 1.75, 0], fov: 46 }, { f: 1061, ...BOAT }],
};
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id]; let c;
  if (f <= K[0].f) c = { pos: [...K[0].pos], look: [...K[0].look], fov: K[0].fov, roll: 0 };
  else if (f >= K[K.length - 1].f) { const L = K[K.length - 1]; c = { pos: [...L.pos], look: [...L.look], fov: L.fov, roll: 0 }; }
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  c.flash = 0; c.shadowAt = [0, 1.5, 0]; return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => ({ focus: dist(camAt(f).pos, [0, 1.8, 0]), cinf: 0 });

export const worldAt = (f) => {
  const S = shotAt(f);
  const W = { set: 'boat', sign: 0, patrol: 0, snake: 0, snakeTrack: 0, nameScale: 0, barrier: 0, umbrella: 1, ring: 0, bridge: 1, timeline: 0, bird: 0, lunge: 0, shield: 0, cones: 0 };
  switch (S.id) {
    case 's1': W.set = 'boat';
      W.sign = smooth(ramp(f, 49, 60)); W.patrol = f >= 49 ? 1 : 0;
      W.snake = smooth(ramp(f, 110, 126)); W.snakeTrack = f >= 122 ? 1 : 0; break;
    case 's2': W.set = 'island';
      W.nameScale = f < 190 ? smooth(ramp(f, 149, 160)) : Math.max(0.6, 1 - 0.4 * smooth(ramp(f, 190, 210))); break;
    case 's3': W.set = 'boat';
      W.sign = 1; W.patrol = 1; W.barrier = smooth(ramp(f, 309, 330)); W.snake = 0.35; break;
    case 's4': W.set = 'beach';
      W.umbrella = 1 - smooth(ramp(f, 400, 414));
      W.snake = smooth(ramp(f, 400, 420)); W.snakeTrack = f >= 420 ? 1 : 0; W.bird = 1;
      W.ring = pulse(f, 468, 500); break;
    case 's5': W.set = 'evo';
      W.bridge = 1 - smooth(ramp(f, 521, 555));
      W.timeline = smooth(ramp(f, 535, 599));
      W.snake = 1; W.bird = f >= 580 ? 1 : 0; W.lunge = pulse(f, 615, 640); W.snakeTrack = 1; break;
    case 's6': W.set = 'beach';
      W.umbrella = 0; W.snake = f < 668 ? 0.6 : f < 739 ? 1 : 0.55;
      W.snakeTrack = f >= 668 && f < 739 ? 1 : 0;
      W.shield = smooth(ramp(f, 725, 740)); break;
    case 's7': W.set = 'research';
      W.cones = 1; W.snake = 0.7; W.snakeTrack = f >= 829 ? 1 : 0; break;
    case 's8': W.set = 'boat';
      W.sign = 1 - smooth(ramp(f, 1042, 1061)); W.patrol = f < 1042 ? 1 : 0;
      W.snake = 1 - smooth(ramp(f, 1042, 1061)); W.snakeTrack = f < 1042 ? 1 : 0; break;
  }
  return W;
};
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: 0, ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const bob = (f) => q(0.012 * Math.sin(f * 0.14), 3);

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  switch (S.id) {
    case 's1': {
      const expr = f < 49 ? 'smile' : f < 122 ? 'gasp' : 'worried';
      const pose = f < 49 ? 'camera' : 'cameraLow';
      const look = f < 49 ? 0.5 : f < 122 ? 0.3 : 0.6;
      out.push(R(T, 'tourist', { seed: 5, expr, L: 'hang', R: pose, facing: 1, look, headTilt: f >= 122 ? 4 : 0, brace: f >= 122 ? 1 : 0, blink: blinkAt(f, 5), bob: bob(f) }, [-1.1, 0, 0.6], { s: 1.45 }));
      break; }
    case 's3': {
      const expr = f < 309 ? 'gasp' : 'worried';
      const look = f < 330 ? -0.4 : 0.5;
      out.push(R(T, 'tourist', { seed: 5, expr, L: 'hang', R: 'cameraLow', facing: 0, look, headTilt: 3, blink: blinkAt(f, 5), bob: bob(f) }, [-1.1, 0, 0.6], { s: 1.45 }));
      break; }
    case 's6': {
      const walk = f < 668 ? smooth(ramp(f, 656, 668)) : 1;
      const away = smooth(ramp(f, 745, 781));
      const x = lerp(-2.6, -1.3, walk) - away * 1.6;
      const expr = f < 668 ? 'neutral' : f < 739 ? 'gasp' : 'worried';
      out.push(R(T, 'poacher', { seed: 11, expr, L: 'hang', R: f < 739 ? 'net' : 'netLow', facing: 1, look: 0.6, headTilt: f >= 668 ? 4 : 0, blink: blinkAt(f, 11), bob: bob(f) }, [q(x, 2), 0, 0.6], { s: 1.45 }));
      break; }
    case 's7': {
      const back = smooth(ramp(f, 905, 925));
      const x = lerp(-1.2, -1.7, back);
      out.push(R(T, 'researcher', { seed: 17, expr: f >= 905 ? 'worried' : 'neutral', L: f < 905 ? 'binoc' : 'binocLow', R: f < 905 ? 'binoc' : 'binocLow', facing: 1, look: 0.6, blink: blinkAt(f, 17), bob: bob(f) }, [q(x, 2), 0, 0.6], { s: 1.45 }));
      out.push(R(T, 'navy', { seed: 23, expr: f >= 829 ? 'stern' : 'neutral', L: 'hang', R: f >= 829 ? 'stop' : 'hang', facing: -1, look: -0.5, blink: blinkAt(f, 23), bob: bob(f) }, [1.5, 0, 0.6], { s: 1.45 }));
      break; }
    case 's8': {
      const settle = smooth(ramp(f, 1042, 1061));
      const pose = f >= 973 && f < 1042 ? 'pointDown' : settle > 0.5 ? 'camera' : f >= 932 ? 'hang' : 'camera';
      const expr = settle > 0.5 ? 'smile' : 'smile';
      const look = f >= 932 && f < 1042 ? 0 : 0.5;
      out.push(R(T, 'tourist', { seed: 5, expr, L: 'hang', R: pose, facing: f >= 932 && f < 1042 ? 0 : 1, look, blink: blinkAt(f, 5), bob: bob(f) }, [-1.1, 0, 0.6], { s: 1.45 }));
      break; }
  }
  return out;
};
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  switch (S.id) {
    case 's3': {
      const sc = 1 - smooth(ramp(f, 380, 399)) * 0.9;
      if (sc > 0.05) out.push(FX('q3', (p) => T.fxQuestion(p), [0.4, 3.2, 1.0], 1.15 * sc));
      break; }
    case 's4': {
      if (f >= 468 && f < 500) out.push(FX('ring4_' + (f - 468), (p) => T.fxRing(p, (f - 468) / 32), [0.6, 1.4, 0.8], 0.9));
      break; }
    case 's6': {
      const sc = smooth(ramp(f, 725, 740)) * (1 - smooth(ramp(f, 765, 781)));
      if (sc > 0.05) out.push(FX('sh6', (p) => T.fxShield(p), [0.7, 2.6, 1.0], 1.0 * sc));
      break; }
    case 's8': {
      const shrink = 1 - smooth(ramp(f, 1042, 1061));
      if (shrink > 0.05) {
        if (f < 973) out.push(FX('q8', (p) => T.fxQuestion(p), [0.6, 3.1, 1.0], 1.1 * shrink));
        else if (f < 1012) out.push(FX('c8', (p) => T.fxComment(p), [0.6, 3.1, 1.0], 1.15 * shrink));
        else out.push(FX('sh8', (p) => T.fxShare(p), [0.6 + ramp(f, 1012, 1042) * 1.2, 3.1, 1.0], 1.0 * shrink));
      }
      break; }
  }
  return out;
};
