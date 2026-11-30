// Shot plan for "The Town Burning Underground" — 33.192 s, 30 fps, TOTAL 996.
// Word frames from scripts/words_captions.json (93/93). Loop: S1/S8 same smoking-street framing.
export const FPS = 30, TOTAL = 996, DECK = 0;
export const SHOTS = [
  { id: 's1', a: 0, b: 125, light: 'day' },
  { id: 's2', a: 126, b: 264, light: 'day' },
  { id: 's3', a: 265, b: 368, light: 'day' },
  { id: 's4', a: 369, b: 499, light: 'day' },
  { id: 's5', a: 500, b: 630, light: 'warm' },
  { id: 's6', a: 631, b: 743, light: 'warm' },
  { id: 's7', a: 744, b: 875, light: 'day' },
  { id: 's8', a: 876, b: 995, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));

export const LIGHTS = {
  day: { az: 130, el: 42, sky: '#cfe8ff', ground: '#5a6b4a', hemi: 1.15, sun: '#fff4dc', sunI: 2.4, fog: '#cfe4f2', fogNear: 45, fogFar: 650, skyTop: '#4a90d9', skyHor: '#dcebf8', sat: 1.1, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.18, shadowExt: 16 },
  warm: { az: 140, el: 38, sky: '#ffe3c2', ground: '#6b4a3a', hemi: 1.05, sun: '#ffd9a8', sunI: 2.2, fog: '#f2dcc4', fogNear: 45, fogFar: 650, skyTop: '#5a8fc9', skyHor: '#f7e3c8', sat: 1.12, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.2, shadowExt: 16 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });
const STREET = { pos: [0, 2.6, 7.6], look: [0, 1.5, -0.5], fov: 48 };
const CAMS = {
  s1: [{ f: 0, ...STREET }, { f: 62, pos: [-0.25, 2.5, 6.9], look: [-0.2, 1.45, -0.3], fov: 47 }, { f: 125, pos: [-0.4, 2.45, 6.5], look: [-0.3, 1.4, -0.3], fov: 46 }],
  s2: [{ f: 126, pos: [0, 2.9, 8.2], look: [0, 1.9, -1], fov: 48 }, { f: 195, pos: [-0.5, 2.8, 7.4], look: [-0.4, 1.8, -1], fov: 47 }, { f: 264, pos: [0.6, 2.7, 7.0], look: [0.5, 1.7, -1], fov: 46 }],
  s3: [{ f: 265, pos: [0.2, 2.6, 7.4], look: [0.1, 1.6, -0.4], fov: 48 }, { f: 368, pos: [-0.2, 2.5, 6.6], look: [-0.15, 1.5, -0.4], fov: 46 }],
  s4: [{ f: 369, pos: [0.1, 2.5, 7.2], look: [0.05, 1.3, -0.8], fov: 48 }, { f: 447, pos: [0.15, 2.4, 6.6], look: [0.15, 1.25, -0.8], fov: 47 }, { f: 499, pos: [0.1, 2.4, 6.3], look: [0.15, 1.2, -0.8], fov: 46 }],
  s5: [{ f: 500, pos: [-0.4, 3.35, 8.4], look: [-0.3, 2.05, -1.2], fov: 48 }, { f: 630, pos: [0.3, 3.25, 7.5], look: [0.3, 2.0, -1.2], fov: 46 }],
  s6: [{ f: 631, pos: [0, 2.6, 7.6], look: [0, 1.3, -0.8], fov: 48 }, { f: 743, pos: [-0.2, 2.5, 6.7], look: [-0.15, 1.25, -0.8], fov: 46 }],
  s7: [{ f: 744, pos: [0, 2.6, 7.4], look: [0, 1.55, -0.4], fov: 48 }, { f: 875, pos: [-0.25, 2.5, 6.6], look: [-0.2, 1.45, -0.4], fov: 46 }],
  s8: [{ f: 876, pos: [-0.4, 2.45, 6.5], look: [-0.3, 1.4, -0.3], fov: 46 }, { f: 995, ...STREET }],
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
  const W = { set: 'street', smoke: 0.35, dark: 2, door: 0, van: 0, vanX: 1.95, board: 0, settle: 1, sign62: 0, lean: 0, ignite: 0, fireFront: 0, thermo: 0.08, sink: 0, flood: 0, stream: 0, fireDim: 0, fireSlip: 0, seal: 0, dig: 0, firePulse: 0 };
  switch (S.id) {
    case 's1': W.set = 'street'; W.dark = 2;
      W.smoke = 0.35 + smooth(ramp(f, 25, 60)) * 0.65; break;
    case 's2': W.set = 'cross';
      W.board = smooth(ramp(f, 126, 142));
      W.settle = smooth(ramp(f, 168, 192)); break;
    case 's3': W.set = 'street'; W.dark = 1; W.smoke = 0.8; W.van = 1;
      W.door = 1 - smooth(ramp(f, 292, 310));
      W.vanX = f < 323 ? 1.95 : 1.95 + smooth(ramp(f, 323, 362)) * 7.5; break;
    case 's4': W.set = 'land';
      W.sign62 = smooth(ramp(f, 374, 388));
      W.lean = smooth(ramp(f, 435, 447));
      W.ignite = smooth(ramp(f, 447, 462)); break;
    case 's5': W.set = 'base';
      W.fireFront = smooth(ramp(f, 513, 562));
      W.thermo = 0.08 + smooth(ramp(f, 553, 590)) * 0.85;
      W.sink = smooth(ramp(f, 581, 608)); break;
    case 's6': W.set = 'att';
      W.stream = f >= 645 && f < 688 ? 1 : 0;
      W.flood = smooth(ramp(f, 645, 662));
      W.fireDim = f < 665 ? smooth(ramp(f, 650, 665)) * 0.7 : 0.7 - smooth(ramp(f, 665, 690)) * 0.5;
      W.fireSlip = smooth(ramp(f, 665, 690));
      W.seal = smooth(ramp(f, 657, 676));
      W.dig = smooth(ramp(f, 673, 690));
      W.firePulse = f >= 698 ? 1 : 0; break;
    case 's7': W.set = 'street'; W.smoke = 0.85; W.van = 1; W.vanX = 1.95;
      W.dark = f < 775 ? 0 : f < 790 ? 1 : 2; break;
    case 's8': W.set = 'street'; W.dark = 2;
      W.smoke = 1 - smooth(ramp(f, 965, 995)) * 0.65; break;
  }
  return W;
};
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: pos[1], ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const bob = (f, seed = 0) => q(0.012 * Math.sin(f * 0.14 + seed), 3);

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  switch (S.id) {
    case 's1': {
      const pointing = f >= 41 && f < 80;
      const glance = f >= 80;
      out.push(R(T, 'resident', { seed: 5, expr: pointing ? 'gasp' : 'worried', L: 'hang', R: pointing ? 'pointDown' : 'hang', facing: glance ? -1 : 1, look: glance ? -0.6 : 0.5, headTilt: glance ? 2 : 7, brace: pointing ? 1 : 0, blink: blinkAt(f, 5), bob: bob(f) }, [-0.55, 0, 0.9], { s: 1.45 }));
      break; }
    case 's2': {
      const walk = smooth(ramp(f, 126, 250));
      const x = lerp(-1.6, 1.2, walk);
      const atSeam = f >= 220;
      out.push(R(T, 'miner', { seed: 11, expr: atSeam ? 'worried' : 'neutral', L: 'hang', R: 'lamp', facing: 1, look: atSeam ? 0.3 : 0.6, headTilt: atSeam ? 9 : 2, blink: blinkAt(f, 11), bob: bob(f, 2) }, [q(x, 2), 0, -0.5], { s: 0.88 }));
      break; }
    case 's3': {
      out.push(R(T, 'resident', { seed: 5, expr: 'worried', L: 'shrug', R: 'shrug', facing: 0, look: 0.1, headTilt: -5, blink: blinkAt(f, 5), bob: bob(f) }, [-0.95, 0, 0.9], { s: 1.45 }));
      const walk = smooth(ramp(f, 292, 323));
      const nx = lerp(-0.2, 1.25, walk);
      out.push(R(T, 'neighbour', { seed: 17, expr: 'sad', L: 'box', R: 'box', facing: 1, look: 0.4, headTilt: 3, blink: blinkAt(f, 17), bob: bob(f, 4) }, [q(nx, 2), 0, 0.35], { s: 1.3 }));
      break; }
    case 's4': {
      const recoil = smooth(ramp(f, 447, 458));
      const wx = lerp(-0.55, -0.85, recoil);
      out.push(R(T, 'worker', { seed: 23, expr: f >= 447 ? 'gasp' : 'neutral', L: 'shovel', R: 'shovel', facing: 1, look: 0.6, headTilt: f >= 447 ? 0 : 6, brace: f >= 447 ? 1 : 0, shovelAng: q(0.65 + Math.sin(f * 0.18) * 0.22, 2), blink: blinkAt(f, 23), bob: bob(f, 1) }, [q(wx, 2), 0, 0.35], { s: 1.4 }));
      break; }
    case 's5': {
      const gauge = f >= 553;
      out.push(R(T, 'resident', { seed: 5, expr: f >= 581 ? 'gasp' : 'worried', L: gauge ? 'point' : 'hang', R: gauge ? 'touch' : 'hang', facing: gauge ? -1 : -1, look: gauge ? -0.5 : -0.6, headTilt: gauge ? 3 : 5, brace: f >= 581 ? 1 : 0, blink: blinkAt(f, 5), bob: bob(f) }, [1.95, 2.42, -1.05], { s: 1.15 }));
      break; }
    case 's6': {
      const failed = f >= 688;
      out.push(R(T, 'worker', { seed: 23, expr: failed ? 'sad' : 'worried', L: failed ? 'hang' : 'hose', R: failed ? 'hang' : 'hose', facing: 1, look: failed ? 0.2 : 0.6, headTilt: failed ? 14 : 4, tilt: failed ? 4 : 0, blink: blinkAt(f, 23), bob: bob(f, 1) }, [-1.25, 0, 0.3], { s: 1.4 }));
      out.push(R(T, 'worker2', { seed: 29, expr: failed ? 'sad' : 'neutral', L: 'hang', R: failed ? 'hang' : 'gesture', facing: -1, look: -0.4, headTilt: failed ? 14 : 3, tilt: failed ? -4 : 0, blink: blinkAt(f, 29), bob: bob(f, 3) }, [1.1, 0, 0.35], { s: 1.35 }));
      break; }
    case 's7': {
      const penX = f < 758 ? -14 : q(-14 + smooth(ramp(f, 758, 802)) * 28, 1);
      out.push(R(T, 'resident', { seed: 5, expr: 'sad', L: 'paper', R: 'pen', facing: 1, look: 0.25, headTilt: 8, penX, blink: blinkAt(f, 5), bob: bob(f) }, [-0.95, 0, 0.9], { s: 1.45 }));
      out.push(R(T, 'official', { seed: 31, expr: 'stern', L: 'hang', R: 'gesture', facing: -1, look: -0.5, headTilt: 4, blink: blinkAt(f, 31), bob: bob(f, 5) }, [0.35, 0, 0.9], { s: 1.45 }));
      const walk = smooth(ramp(f, 770, 835));
      const nx = lerp(1.05, 1.55, walk);
      out.push(R(T, 'neighbour', { seed: 17, expr: 'sad', L: 'box', R: 'box', facing: 1, look: 0.4, headTilt: 3, blink: blinkAt(f, 17), bob: bob(f, 4) }, [q(nx, 2), 0, 0.15], { s: 1.3 }));
      break; }
    case 's8': {
      const settle = smooth(ramp(f, 970, 995));
      const toViewer = f >= 885 && f < 970;
      const pointing = f >= 912 && f < 970;
      out.push(R(T, 'resident', { seed: 5, expr: toViewer ? 'worried' : 'worried', L: 'hang', R: pointing ? 'pointUp' : 'hang', facing: toViewer ? 0 : 1, look: toViewer ? 0 : 0.5, headTilt: toViewer ? 0 : 7, blink: blinkAt(f, 5), bob: bob(f) }, [-0.55, 0, 0.9], { s: 1.45 }));
      break; }
  }
  return out;
};
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  switch (S.id) {
    case 's3': {
      const pop = smooth(ramp(f, 265, 278));
      if (pop > 0.05) out.push(FX('q3', (p) => T.fxQuestion(p), [-0.95, 2.5, 1.0], 1.05 * pop));
      break; }
    case 's8': {
      const shrink = 1 - smooth(ramp(f, 965, 995));
      if (shrink > 0.05) {
        if (f >= 912 && f < 940) out.push(FX('c8', (p) => T.fxComment(p), [0.35, 2.45, 1.0], 1.1 * shrink));
        else if (f >= 940) out.push(FX('sh8', (p) => T.fxShare(p), [0.35 + ramp(f, 940, 965) * 1.1, 2.45, 1.0], 1.0 * shrink));
      }
      break; }
  }
  return out;
};
