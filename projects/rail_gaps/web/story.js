// Shot plan for "Why Train Tracks Have Gaps" (rail-gaps training short) — 41.112 s, 30 fps, TOTAL 1233.
// Word frames from work/words.json (113/113). Loop: S1/S8 same track framing.
export const FPS = 30, TOTAL = 1233, DECK = 0;
export const SHOTS = [
  { id: 's1', a: 0, b: 145, light: 'day' },
  { id: 's2', a: 146, b: 298, light: 'day' },
  { id: 's3', a: 299, b: 465, light: 'day' },
  { id: 's4', a: 466, b: 635, light: 'hot' },
  { id: 's5', a: 636, b: 790, light: 'hot' },
  { id: 's6', a: 791, b: 951, light: 'hot' },
  { id: 's7', a: 952, b: 1089, light: 'hot' },
  { id: 's8', a: 1090, b: 1232, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const pop = (f, a, d = 12) => { const t = ramp(f, a, a + d); return t <= 0 ? 0 : t < 1 ? 1 + 0.25 * Math.sin(t * Math.PI) : 1; };

export const LIGHTS = {
  day: { az: 130, el: 42, sky: '#cfe8ff', ground: '#5a7a3d', hemi: 1.15, sun: '#fff4dc', sunI: 2.4, fog: '#cfe4f2', fogNear: 45, fogFar: 650, skyTop: '#4a90d9', skyHor: '#dcebf8', sat: 1.1, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.18, shadowExt: 16 },
  hot: { az: 95, el: 62, sky: '#ffe9c4', ground: '#7a6a3d', hemi: 1.2, sun: '#ffe3a8', sunI: 2.7, fog: '#f2dfbc', fogNear: 45, fogFar: 600, skyTop: '#5a9bd9', skyHor: '#ffe9c4', sat: 1.14, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.18, shadowExt: 16 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });
const LOOP = { pos: [0, 2.2, 8.8], look: [0, 1.25, -4], fov: 48 };
const CAMS = {
  s1: [{ f: 0, ...LOOP }, { f: 145, pos: [-0.7, 2.0, 7.2], look: [-1.4, 1.1, -2], fov: 46 }],
  s2: [{ f: 146, pos: [0.4, 2.2, 8.6], look: [0.2, 1.3, -3], fov: 47 }, { f: 298, pos: [1.1, 2.0, 6.8], look: [0.4, 1.2, -2.5], fov: 46 }],
  s3: [{ f: 299, pos: [0, 2.7, 10.6], look: [0, 1.2, -8], fov: 49 }, { f: 465, pos: [0, 2.4, 9.0], look: [0, 1.2, -8], fov: 47 }],
  s4: [{ f: 466, pos: [-0.6, 1.7, 5.4], look: [-1.7, 0.7, -2], fov: 45 }, { f: 635, pos: [-0.9, 1.5, 4.4], look: [-1.7, 0.6, -2], fov: 44 }],
  s5: [{ f: 636, pos: [-0.4, 2.0, 7.6], look: [-1.2, 1.0, -3], fov: 46 }, { f: 790, pos: [0.3, 2.1, 8.4], look: [-0.6, 1.1, -4], fov: 46 }],
  s6: [{ f: 791, pos: [0.6, 2.2, 8.2], look: [1.2, 1.0, -8], fov: 47 }, { f: 951, pos: [0.9, 2.0, 7.0], look: [1.7, 0.9, -12], fov: 46 }],
  s7: [{ f: 952, pos: [0.4, 2.4, 9.6], look: [1.2, 1.1, -10], fov: 47 }, { f: 1089, pos: [0.2, 2.3, 9.0], look: [1.0, 1.1, -10], fov: 47 }],
  s8: [{ f: 1090, pos: [-0.7, 2.0, 7.2], look: [-1.4, 1.1, -2], fov: 46 }, { f: 1232, ...LOOP }],
};
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id]; let c;
  if (f <= K[0].f) c = { pos: [...K[0].pos], look: [...K[0].look], fov: K[0].fov, roll: 0 };
  else if (f >= K[K.length - 1].f) { const L = K[K.length - 1]; c = { pos: [...L.pos], look: [...L.look], fov: L.fov, roll: 0 }; }
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  c.flash = 0; c.shadowAt = [0, 1.2, -4]; return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => ({ focus: dist(camAt(f).pos, [0, 1.2, -3]), cinf: 0 });
export const PHASE = (f) => f / 30;

export const worldAt = (f) => {
  const S = shotAt(f);
  const W = { gapClose: 0, buckle: 0, heat: 0, sunY: 0, gapRing: 0, push: 0, kink: 0, trainZ: -70, trainTrack: -1, trainSpd: 0, click: 0 };
  switch (S.id) {
    case 's1':
      W.gapRing = pop(f, 81, 14);
      W.trainZ = lerp(-46, -12, smooth(ramp(f, 20, 140))); W.trainSpd = 1; W.click = ramp(f, 110, 140);
      break;
    case 's2':
      W.gapRing = 0.6;
      W.sunY = ramp(f, 221, 290); W.heat = 0.35 * ramp(f, 221, 290);
      W.trainZ = lerp(-12, 2, smooth(ramp(f, 146, 240))); W.trainSpd = f < 240 ? 1 : 0; W.click = f < 200 ? 1 : 0;
      break;
    case 's3':
      W.sunY = 0.5 + 0.2 * ramp(f, 299, 465); W.heat = 0.35 + 0.45 * ramp(f, 446, 465);
      W.trainZ = -70; W.trainSpd = 0;
      break;
    case 's4':
      W.sunY = 0.75; W.heat = 0.85;
      W.push = ramp(f, 580, 600);
      W.gapClose = 0.45 * ramp(f, 580, 635);
      W.gapRing = 0.8;
      break;
    case 's5':
      W.sunY = 0.85; W.heat = 0.9;
      W.gapClose = 0.45 + 0.55 * ramp(f, 691, 730);
      W.push = 1 - ramp(f, 700, 740);
      W.trainZ = lerp(-40, -2, smooth(ramp(f, 660, 785))); W.trainSpd = 1; W.click = 0;
      break;
    case 's6':
      W.sunY = 1; W.heat = 1; W.gapClose = 1;
      W.push = ramp(f, 829, 860);
      W.buckle = smooth(ramp(f, 913, 951));
      W.trainZ = -70;
      break;
    case 's7':
      W.sunY = 1; W.heat = 1; W.gapClose = 1; W.buckle = 1;
      W.kink = pop(f, 1019, 14);
      W.trainTrack = 1;
      W.trainZ = f < 1052 ? lerp(-52, -30, smooth(ramp(f, 960, 1052))) : -30;
      W.trainSpd = f < 1052 ? 1 : 0;
      break;
    case 's8':
      W.sunY = 0.3 * (1 - ramp(f, 1090, 1232)); W.heat = 0.3 * (1 - ramp(f, 1090, 1200));
      W.gapClose = 1 - ramp(f, 1150, 1232);
      W.gapRing = pop(f, 1209, 12) * 0.9;
      W.trainZ = lerp(-46, -14, smooth(ramp(f, 1180, 1232))); W.trainSpd = ramp(f, 1180, 1232);
      break;
  }
  return W;
};
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: 0, blob: false, shadow: false, ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const bob = (f) => q(0.012 * Math.sin(f * 0.14), 3);
const EX = -2.3, IX = 2.35, CZ = -1.2, CS = 1.32;

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const eng = (o, pos = [EX, 0, CZ], extra = {}) => out.push(R(T, 'engineer', { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5), bob: bob(f), ...o }, pos, { s: CS, ...extra }));
  const ins = (o, pos = [IX, 0, -2.6], extra = {}) => out.push(R(T, 'inspector', { seed: 7, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 7), bob: bob(f + 9), ...o }, pos, { s: CS, ...extra }));
  switch (S.id) {
    case 's1': {
      const point = f >= 81;
      eng({ expr: point ? 'duty' : 'neutral', look: point ? 0.5 : 0.2, facing: point ? 1 : 0, headTilt: q(point ? 6 : 2, 1), R: point ? 'point' : 'hang' });
      break; }
    case 's2': {
      const enter = q(-1.2 * (1 - smooth(ramp(f, 146, 185))), 3);
      ins({ expr: f >= 185 ? 'stern' : 'puzzled', look: -0.6, facing: -1, headTilt: 3, L: f >= 185 ? 'point' : 'hang' }, [IX + enter, 0, -2.6]);
      eng({ expr: f >= 221 ? 'smile' : 'neutral', look: 0.6, facing: 1, headTilt: 2, L: f >= 185 && f < 221 ? 'shrug' : 'hang', R: f >= 185 && f < 221 ? 'shrug' : 'hang' });
      break; }
    case 's3': {
      eng({ expr: 'puzzled', look: 0.2, headTilt: 3, R: f >= 391 ? 'point' : 'hang', facing: f >= 391 ? 1 : 0 });
      ins({ expr: 'puzzled', look: -0.2, headTilt: 3, L: f >= 391 ? 'point' : 'hang', facing: f >= 391 ? -1 : 0 });
      break; }
    case 's4': {
      eng({ expr: f >= 580 ? 'duty' : 'neutral', look: 0.5, facing: 1, headTilt: q(4 + 3 * ramp(f, 580, 635), 1), R: f >= 580 ? 'point' : 'hang' }, [EX + 0.4, 0, CZ]);
      ins({ expr: 'worried', look: -0.5, facing: -1, headTilt: 4 });
      break; }
    case 's5': {
      eng({ expr: f >= 755 ? 'smile' : 'duty', look: f >= 734 ? 0.3 : 0.5, facing: 1, headTilt: 3, R: f >= 755 ? 'up' : 'point' }, [-3.05, 0, -3.6]);
      ins({ expr: f >= 755 ? 'gasp' : 'worried', look: -0.5, facing: -1, headTilt: 3, blink: f >= 755 && f < 770 ? 1 : blinkAt(f, 7) });
      break; }
    case 's6': {
      ins({ expr: f >= 913 ? 'gasp' : 'worried', look: 0.4, facing: 1, headTilt: q(f >= 913 ? 7 : 3, 1), R: f >= 913 ? 'cover' : 'hang', blink: f >= 913 && f < 930 ? 1 : blinkAt(f, 7) }, [IX, 0, -6]);
      eng({ expr: f >= 913 ? 'worried' : 'neutral', look: 0.6, facing: 1, headTilt: 4, R: f >= 846 ? 'point' : 'hang' }, [EX + 0.6, 0, -4]);
      break; }
    case 's7': {
      eng({ expr: f >= 1052 ? 'duty' : 'worried', look: 0.5, facing: 1, headTilt: 4, R: f >= 1019 ? 'point' : 'up', L: f >= 1052 ? 'hang' : 'up' }, [EX + 0.6, 0, -5]);
      ins({ expr: f >= 1052 ? 'relief' : 'gasp', look: 0.4, facing: 1, headTilt: 5, R: 'cover' }, [IX, 0, -6]);
      break; }
    case 's8': {
      const pointBridge = f >= 1189, settle = ramp(f, 1210, 1232);
      eng({ expr: settle > 0.5 ? 'neutral' : 'smile', look: pointBridge ? 0.2 : 0.1, facing: pointBridge ? 1 : 0, headTilt: q(2 + 4 * (1 - settle), 1), R: pointBridge && settle < 0.8 ? 'point' : 'hang' });
      ins({ expr: 'smile', look: -0.3, facing: -1, headTilt: 2, L: f >= 1096 && f < 1150 ? 'wave' : 'hang', wv: f * 0.3 });
      break; }
  }
  return out;
};
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 's3' && f >= 326) out.push(FX('comment', (p) => T.fxComment(p), [0, 2.6, -6], 1.1 * pop(f, 326, 14)));
  if (S.id === 's3' && f >= 391) out.push(FX('q', (p) => T.fxQuestion(p), [1.7, 2.2, -8], 0.9 * pop(f, 391, 12)));
  if (S.id === 's5' && f >= 755) out.push(FX('check', (p) => T.fxCheck(p), [-1.7, 2.0, -4], 0.85 * pop(f, 755, 12)));
  if (S.id === 's8' && f >= 1096 && f < 1180) out.push(FX('share', (p) => T.fxShare(p), [0, 2.5, -5], 1.0 * pop(f, 1096, 14)));
  return out;
};
