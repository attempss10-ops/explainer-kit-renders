// Rebuild shot plan — 46.296 s, 30 fps, TOTAL 1389. Word frames from work/words.json (137 words).
// Loop: s1/s11 same LOOP framing + engineer loop pose.
export const FPS = 30, TOTAL = 1389, DECK = 0;
export const SHOTS = [
  { id: 's1', a: 0, b: 95, light: 'day' },
  { id: 's2', a: 96, b: 233, light: 'day' },
  { id: 's3', a: 234, b: 369, light: 'day' },
  { id: 's4', a: 370, b: 510, light: 'day' },
  { id: 's5', a: 511, b: 663, light: 'hot' },
  { id: 's6', a: 664, b: 798, light: 'hot' },
  { id: 's7', a: 799, b: 908, light: 'hot' },
  { id: 's8', a: 909, b: 1041, light: 'hot' },
  { id: 's9', a: 1042, b: 1141, light: 'hot' },
  { id: 's10', a: 1142, b: 1266, light: 'hot' },
  { id: 's11', a: 1267, b: 1388, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const pop = (f, a, d = 12) => { const t = ramp(f, a, a + d); return t <= 0 ? 0 : t < 1 ? 1 + 0.25 * Math.sin(t * Math.PI) : 1; };

export const LIGHTS = {
  day: { az: 130, el: 42, sky: '#cfe8ff', ground: '#3f6128', hemi: 0.78, sun: '#fff6e0', sunI: 3.5, fog: '#d8ecfa', fogNear: 30, fogFar: 380, skyTop: '#3d8be0', skyHor: '#eaf6ff', sat: 1.38, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.16, shadowExt: 18 },
  hot: { az: 95, el: 62, sky: '#ffe9c4', ground: '#5f5226', hemi: 0.82, sun: '#ffe9b0', sunI: 3.9, fog: '#f7e3ba', fogNear: 30, fogFar: 370, skyTop: '#4a97e6', skyHor: '#fff3d6', sat: 1.42, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.16, shadowExt: 18 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });
const LOOP = { pos: [0, 2.2, 8.8], look: [0, 1.25, -4], fov: 48 };
const CAMS = {
  s1: [{ f: 0, ...LOOP }, { f: 50, pos: [-0.5, 2.05, 7.4], look: [-1.2, 1.05, -2.5], fov: 46 }, { f: 95, pos: [-0.85, 1.9, 6.5], look: [-1.6, 1.0, -2], fov: 45 }],
  s2: [{ f: 96, pos: [0.6, 2.3, 9.2], look: [0, 1.3, -3], fov: 48 }, { f: 170, pos: [0.2, 2.0, 7.2], look: [-1.2, 1.1, -2.2], fov: 46 }, { f: 233, pos: [-0.3, 1.9, 6.6], look: [-1.6, 1.0, -2], fov: 45 }],
  s3: [{ f: 234, pos: [2.6, 2.2, 8.8], look: [1.4, 1.25, -3], fov: 47 }, { f: 300, pos: [1.4, 2.05, 7.6], look: [0.4, 1.2, -2.4], fov: 46 }, { f: 369, pos: [0.7, 2.0, 6.9], look: [-0.2, 1.15, -2], fov: 45 }],
  s4: [{ f: 370, pos: [-0.3, 2.9, 11.8], look: [-0.7, 1.2, -8], fov: 50 }, { f: 440, pos: [-0.3, 2.6, 10.6], look: [-0.2, 1.2, -8], fov: 48 }, { f: 510, pos: [-0.3, 2.4, 9.6], look: [0.3, 1.15, -8], fov: 47 }],
  s5: [{ f: 511, pos: [-0.5, 1.75, 5.6], look: [-1.7, 0.75, -2], fov: 45 }, { f: 590, pos: [-0.8, 1.55, 4.7], look: [-1.7, 0.65, -2], fov: 44 }, { f: 663, pos: [-1.0, 1.45, 4.1], look: [-1.7, 0.6, -2], fov: 43 }],
  s6: [{ f: 664, pos: [-0.6, 1.8, 6.2], look: [-1.6, 0.8, -2.5], fov: 45 }, { f: 730, pos: [-0.2, 1.95, 7.4], look: [-1.2, 0.95, -3], fov: 46 }, { f: 798, pos: [0.3, 2.05, 8.4], look: [-0.8, 1.05, -4], fov: 46 }],
  s7: [{ f: 799, pos: [-4.6, 2.25, 4.6], look: [-1.7, 1.05, -7], fov: 47 }, { f: 855, pos: [-4.6, 2.2, 3.0], look: [-1.7, 1.0, -3.5], fov: 46 }, { f: 908, pos: [-4.5, 2.15, 1.6], look: [-1.7, 1.0, -2], fov: 46 }],
  s8: [{ f: 909, pos: [-0.9, 1.85, 6.4], look: [-1.8, 0.85, -2], fov: 45 }, { f: 980, pos: [-1.25, 1.6, 5.2], look: [-1.8, 0.7, -2], fov: 44 }, { f: 1041, pos: [-1.45, 1.5, 4.5], look: [-1.8, 0.65, -2], fov: 43 }],
  s9: [{ f: 1042, pos: [0.4, 2.2, 8.6], look: [0.6, 1.05, -7], fov: 47 }, { f: 1090, pos: [1.0, 2.05, 7.6], look: [1.5, 0.95, -11], fov: 46 }, { f: 1141, pos: [1.3, 1.95, 6.9], look: [1.7, 0.9, -13], fov: 45 }],
  s10: [{ f: 1142, pos: [0.6, 2.4, 9.8], look: [1.2, 1.1, -11], fov: 47 }, { f: 1200, pos: [0.35, 2.25, 8.9], look: [1.2, 1.05, -11], fov: 46 }, { f: 1266, pos: [0.15, 2.2, 8.4], look: [1.1, 1.05, -10], fov: 46 }],
  s11: [{ f: 1267, pos: [-0.85, 1.9, 6.5], look: [-1.6, 1.0, -2], fov: 45 }, { f: 1330, pos: [-0.4, 2.05, 7.6], look: [-0.7, 1.15, -3], fov: 47 }, { f: 1388, ...LOOP }],
};
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id]; let c;
  if (f <= K[0].f) c = { pos: [...K[0].pos], look: [...K[0].look], fov: K[0].fov, roll: 0 };
  else if (f >= K[K.length - 1].f) { const L = K[K.length - 1]; c = { pos: [...L.pos], look: [...L.look], fov: L.fov, roll: 0 }; }
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  const env = ramp(f, 8, 38) * (1 - ramp(f, 1345, 1388));
  c.pos[0] += env * (0.035 * Math.sin(f * 0.11) + 0.018 * Math.sin(f * 0.041));
  c.pos[1] += env * 0.022 * Math.sin(f * 0.093 + 1.7);
  c.look[0] += env * 0.03 * Math.sin(f * 0.07 + 0.6);
  c.roll = env * 0.35 * Math.sin(f * 0.05);
  c.flash = 0; c.shadowAt = [0, 1.2, -4]; return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => ({ focus: dist(camAt(f).pos, [0, 1.2, -3]), cinf: 0 });
export const PHASE = (f) => f / 30;

export const worldAt = (f) => {
  const S = shotAt(f);
  const W = { gapClose: 0, buckle: 0, heat: 0, sunY: 0, gapRing: 0, push: 0, kink: 0, trainZ: -80, trainTrack: -1, trainSpd: 0, click: 0 };
  switch (S.id) {
    case 's1':
      W.gapRing = pop(f, 14, 14);
      W.trainZ = lerp(-52, 4, smooth(ramp(f, 8, 92))); W.trainSpd = 1; W.click = ramp(f, 20, 60);
      break;
    case 's2':
      W.gapRing = 0.85;
      W.sunY = ramp(f, 185, 233); W.heat = 0.3 * ramp(f, 185, 233);
      W.trainZ = lerp(4, 16, smooth(ramp(f, 96, 150))); W.trainSpd = f < 150 ? 1 : 0; W.click = f < 130 ? 0.6 : 0;
      break;
    case 's3':
      W.gapRing = 0.5; W.sunY = 0.35; W.heat = 0.3;
      break;
    case 's4':
      W.sunY = 0.45 + 0.15 * ramp(f, 370, 510); W.heat = 0.35 + 0.3 * ramp(f, 454, 510);
      break;
    case 's5':
      W.sunY = 0.75; W.heat = 0.85;
      W.push = ramp(f, 585, 612);
      W.gapClose = 0.4 * ramp(f, 610, 663);
      W.gapRing = 0.85;
      break;
    case 's6':
      W.sunY = 0.85; W.heat = 0.9;
      W.gapClose = 0.4 + 0.6 * ramp(f, 720, 782);
      W.push = 1 - ramp(f, 750, 790);
      W.gapRing = 0.7;
      break;
    case 's7':
      W.sunY = 0.9; W.heat = 0.92; W.gapClose = 1;
      W.trainZ = lerp(-48, 10, smooth(ramp(f, 800, 905))); W.trainSpd = 1; W.click = 0;
      break;
    case 's8':
      W.sunY = 1; W.heat = 0.95; W.gapClose = 1; W.gapRing = 0.8;
      break;
    case 's9':
      W.sunY = 1; W.heat = 1; W.gapClose = 1;
      W.push = ramp(f, 1085, 1115);
      break;
    case 's10':
      W.sunY = 1; W.heat = 1; W.gapClose = 1;
      W.buckle = smooth(ramp(f, 1160, 1185));
      W.kink = pop(f, 1216, 14);
      W.trainTrack = 1;
      W.trainZ = f < 1234 ? lerp(-55, -34, smooth(ramp(f, 1145, 1234))) : -34;
      W.trainSpd = f < 1234 ? 1 : 0;
      break;
    case 's11':
      W.sunY = 0.4 * (1 - ramp(f, 1267, 1388)); W.heat = 0.35 * (1 - ramp(f, 1267, 1360));
      W.gapClose = 1 - ramp(f, 1310, 1388);
      W.gapRing = pop(f, 1366, 12) * 0.9;
      W.trainZ = lerp(-52, -16, smooth(ramp(f, 1330, 1388))); W.trainSpd = ramp(f, 1330, 1388);
      break;
  }
  return W;
};
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: 0, blob: true, shadow: true, ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const bob = (f) => q(0.012 * Math.sin(f * 0.14), 3);
const EX = -2.3, IX = 2.35, CZ = -1.2, CS = 1.32;
const walkPhase = (f, speed = 1) => q(((f >> 1) * 0.09 * speed) % 1, 3);
const walkBob = (f) => q(0.035 * Math.abs(Math.sin((f >> 1) * 0.56)), 3);

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const eng = (o, pos = [EX, 0, CZ], extra = {}) => out.push(R(T, 'engineer', { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5), bob: bob(f), ...o }, pos, { s: CS, ...extra }));
  const ins = (o, pos = [IX, 0, -2.6], extra = {}) => out.push(R(T, 'inspector', { seed: 7, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 7), bob: bob(f + 9), ...o }, pos, { s: CS, ...extra }));
  switch (S.id) {
    case 's1': {
      const wk = ramp(f, 5, 62), walking = f >= 5 && f < 62;
      const z = lerp(0.9, CZ, smooth(wk));
      eng({ expr: f >= 63 ? 'duty' : 'neutral', look: f >= 14 ? 0.5 : 0.15, facing: f >= 63 ? 1 : 0, headTilt: q(f >= 63 ? 6 : 2, 1),
        R: f >= 63 ? 'point' : 'hang', walk: walking ? 1 : 0, phase: walkPhase(f), bob: walking ? walkBob(f) : bob(f), tilt: q(walking ? 2.2 * Math.sin((f >> 1) * 0.56) : 0, 1) }, [EX, 0, q(z, 3)]);
      break; }
    case 's2': {
      eng({ expr: f >= 196 ? 'smile' : 'duty', look: 0.55, facing: 1, headTilt: 4, R: f >= 136 ? 'point' : 'hang', L: f >= 196 ? 'up' : 'hang' });
      break; }
    case 's3': {
      const wk = ramp(f, 240, 302), walking = f >= 240 && f < 302;
      const x = lerp(5.4, IX, smooth(wk));
      ins({ expr: f >= 285 ? 'stern' : 'puzzled', look: -0.6, facing: -1, headTilt: 3, L: f >= 285 ? 'point' : 'hang',
        walk: walking ? 1 : 0, phase: walkPhase(f + 4), bob: walking ? walkBob(f) : bob(f + 9), tilt: q(walking ? -2.2 * Math.sin((f >> 1) * 0.56) : 0, 1) }, [q(x, 3), 0, -2.6]);
      eng({ expr: f >= 336 ? 'worried' : 'neutral', look: 0.6, facing: 1, headTilt: 2, L: f >= 319 ? 'shrug' : 'hang', R: f >= 319 ? 'shrug' : 'hang' });
      break; }
    case 's4': {
      eng({ expr: 'puzzled', look: 0.3, headTilt: 3, R: f >= 454 ? 'point' : 'hang', facing: f >= 454 ? 1 : 0 });
      ins({ expr: 'puzzled', look: -0.2, headTilt: 3, L: f >= 454 ? 'point' : 'hang', facing: f >= 454 ? -1 : 0 });
      break; }
    case 's5': {
      eng({ expr: f >= 610 ? 'duty' : 'neutral', look: 0.55, facing: 1, headTilt: q(4 + 3 * ramp(f, 610, 663), 1), R: f >= 565 ? 'point' : 'hang' }, [EX + 0.35, 0, CZ]);
      ins({ expr: 'worried', look: -0.5, facing: -1, headTilt: 4 });
      break; }
    case 's6': {
      eng({ expr: f >= 778 ? 'smile' : 'duty', look: 0.55, facing: 1, headTilt: 3, R: f >= 778 ? 'up' : 'point' }, [EX + 0.35, 0, CZ]);
      ins({ expr: f >= 778 ? 'gasp' : 'worried', look: -0.5, facing: -1, headTilt: 3, blink: f >= 778 && f < 792 ? 1 : blinkAt(f, 7) });
      break; }
    case 's7': {
      const wk = ramp(f, 800, 845), walking = f >= 800 && f < 845;
      const x = lerp(-3.7, -3.4, smooth(wk));
      eng({ expr: f >= 830 ? 'smile' : 'duty', look: 0.3, facing: 1, headTilt: 3, R: f >= 846 ? 'up' : 'hang',
        walk: walking ? 1 : 0, phase: walkPhase(f), bob: walking ? walkBob(f) : bob(f) }, [q(x, 3), 0, -2.8]);
      ins({ expr: f >= 830 ? 'relief' : 'worried', look: -0.4, facing: -1, headTilt: 3 });
      break; }
    case 's8': {
      eng({ expr: f >= 1011 ? 'smile' : 'duty', look: 0.55, facing: 1, headTilt: q(5 + 3 * ramp(f, 927, 1000), 1), stoop: q(ramp(f, 920, 980), 2), R: 'point' }, [EX + 0.35, 0, CZ]);
      ins({ expr: f >= 1011 ? 'relief' : 'worried', look: -0.5, facing: -1, headTilt: 4 });
      break; }
    case 's9': {
      ins({ expr: f >= 1106 ? 'gasp' : 'worried', look: 0.4, facing: 1, headTilt: q(f >= 1106 ? 7 : 3, 1), R: f >= 1106 ? 'cover' : 'hang', blink: f >= 1106 && f < 1122 ? 1 : blinkAt(f, 7) }, [IX, 0, -6]);
      eng({ expr: f >= 1106 ? 'worried' : 'neutral', look: 0.6, facing: 1, headTilt: 4, R: f >= 1068 ? 'point' : 'hang' }, [EX + 0.6, 0, -4]);
      break; }
    case 's10': {
      eng({ expr: f >= 1234 ? 'duty' : 'worried', look: 0.5, facing: 1, headTilt: 4, R: f >= 1216 ? 'point' : 'up', L: f >= 1234 ? 'hang' : 'up' }, [EX + 0.6, 0, -5]);
      ins({ expr: f >= 1234 ? 'relief' : 'gasp', look: 0.4, facing: 1, headTilt: 5, R: 'cover' }, [IX, 0, -6]);
      break; }
    case 's11': {
      const wk = ramp(f, 1325, 1382), walking = f >= 1325 && f < 1382;
      const z = lerp(CZ, 0.9, smooth(wk));
      const pointBridge = f >= 1344 && f < 1372;
      eng({ expr: f >= 1372 ? 'neutral' : 'smile', look: pointBridge ? 0.2 : 0.1, facing: pointBridge ? 1 : 0, headTilt: q(pointBridge ? 5 : 2, 1),
        R: pointBridge ? 'point' : 'hang', walk: walking && !pointBridge ? 1 : 0, phase: walkPhase(f), bob: walking && !pointBridge ? walkBob(f) : bob(f) }, [EX, 0, q(z, 3)]);
      const exit = ramp(f, 1335, 1385), exWalking = f >= 1335 && f < 1385;
      ins({ expr: 'smile', look: -0.3, facing: -1, headTilt: 2, L: f >= 1280 && f < 1335 ? 'wave' : 'hang', wv: f * 0.3,
        walk: exWalking ? 1 : 0, phase: walkPhase(f + 7), bob: exWalking ? walkBob(f) : bob(f + 9) }, [q(lerp(IX, 5.6, smooth(exit)), 3), 0, -2.6]);
      break; }
  }
  return out;
};
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 's4' && f >= 402) out.push(FX('comment', (p) => T.fxComment(p), [0, 2.6, -6], 1.1 * pop(f, 402, 14)));
  if (S.id === 's4' && f >= 454) out.push(FX('q', (p) => T.fxQuestion(p), [1.7, 2.2, -8], 0.9 * pop(f, 454, 12)));
  if (S.id === 's7' && f >= 846) out.push(FX('check', (p) => T.fxCheck(p), [-1.7, 2.0, -4], 0.85 * pop(f, 846, 12)));
  if (S.id === 's11' && f >= 1280 && f < 1344) out.push(FX('share', (p) => T.fxShare(p), [0, 2.5, -5], 1.0 * pop(f, 1280, 14)));
  return out;
};
