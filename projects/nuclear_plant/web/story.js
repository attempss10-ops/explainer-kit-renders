// Nuclear plant REBUILD: clustered real PWR site, ONE world, NO cuts. 39.288 s, 30 fps, TOTAL 1179, 101 words.
// Layout per REFERENCE_RESEARCH.md: containment center (0,0,0), turbine hall east, fuel building west,
// cooling tower apart NW, diesel yard south, switchyard beyond hall, river west edge. Camera travels the site.
export const FPS = 30, TOTAL = 1179, DECK = 0;
export const SHOTS = [{ id: 'site', a: 0, b: 1178, light: 'day' }];
export const shotAt = (f) => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));

export const LIGHTS = {
  day: { az: 130, el: 44, sky: '#d8efff', ground: '#9cc873', hemi: 1.25, sun: '#fff6e0', sunI: 3.4, fog: '#e3f2fb', fogNear: 130, fogFar: 950, skyTop: '#4a97e6', skyHor: '#eef8ff', sat: 1.28, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.05, lift: '#161310', shadowExt: 80 },
};
export const lightFor = (S, f) => ({ ...LIGHTS.day });

// Continuous camera path around/through the clustered site, keyed to word frames. No shake, no roll.
const CAMK = [
  { f: 0, pos: [38, 24, 52], look: [0, 9, -6], fov: 54 },
  { f: 43, pos: [14, 7.5, 19], look: [0, 4.2, 0], fov: 47 },
  { f: 98, pos: [8, 4.4, 11], look: [0, 3.4, 0], fov: 45 },
  { f: 128, pos: [10.5, 6, 14.5], look: [1, 4.5, -1], fov: 47 },
  { f: 185, pos: [16, 8, 17], look: [5, 6.5, 1], fov: 48 },
  { f: 292, pos: [16, 8, 17], look: [5, 6.5, 1], fov: 48 },
  { f: 322, pos: [8.5, 5.2, 9.5], look: [1.5, 4.2, -1], fov: 45 },
  { f: 388, pos: [8, 5, 10], look: [2.5, 4.5, -1.5], fov: 45 },
  { f: 454, pos: [16, 8.5, 11], look: [23, 3, -6], fov: 48 },
  { f: 505, pos: [9.5, 6.8, 8], look: [20, 3, -6], fov: 50 },
  { f: 549, pos: [16, 7, 10], look: [33, 3.2, -1], fov: 49 },
  { f: 582, pos: [4, 15, -6], look: [-28, 16, -34], fov: 49 },
  { f: 640, pos: [18, 18, 4], look: [-28, 16, -34], fov: 47 },
  { f: 693, pos: [14, 9, 17], look: [0, 7, 0], fov: 47 },
  { f: 740, pos: [7.5, 6.2, 9.5], look: [0, 5.2, 0], fov: 44 },
  { f: 793, pos: [8.5, 6, 10.5], look: [0, 5, 0], fov: 45 },
  { f: 813, pos: [18, 5.4, 33.5], look: [8.5, 2, 17], fov: 47 },
  { f: 888, pos: [21, 8.5, 34], look: [2, 7, 4], fov: 49 },
  { f: 944, pos: [-7, 7.5, 21], look: [-16, 3, 6], fov: 46 },
  { f: 1021, pos: [-9, 5.2, 15], look: [-16, 2.6, 6], fov: 44 },
  { f: 1079, pos: [-6, 5.2, 25], look: [-16, 2.2, 18], fov: 46 },
  { f: 1131, pos: [-5, 5, 29], look: [-16, 2.8, 18], fov: 47 },
  { f: 1154, pos: [-5, 5, 29], look: [-16, 2.8, 18], fov: 47 },
  { f: 1166, pos: [10, 19, 32], look: [0, 7, 0], fov: 52 },
  { f: 1178, pos: [38, 24, 52], look: [0, 9, -6], fov: 54 },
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

export const worldAt = (f) => {
  const W = {};
  W.heat = ramp(f, 43, 98);
  W.iconFire = ramp(f, 217, 230) * (1 - ramp(f, 300, 322));
  W.iconSteam = ramp(f, 243, 256) * (1 - ramp(f, 300, 322));
  W.iconMagnet = ramp(f, 278, 291) * (1 - ramp(f, 300, 322));
  W.primaryFlow = ramp(f, 322, 427);
  W.steam = ramp(f, 474, 505);
  W.turbineA = Math.max(0, f - 505) * 0.42;
  W.powerOn = ramp(f, 537, 560);
  W.cool = ramp(f, 582, 659);
  W.rodDrop = smooth(ramp(f, 740, 780));
  W.pumpA = Math.max(0, f - 813) * 0.62;
  W.fanA = Math.max(0, f - 820) * 0.85;
  W.backupOn = ramp(f, 813, 845);
  W.backupFlow = ramp(f, 824, 860);
  W.poolGlow = ramp(f, 944, 1021) * (0.75 + 0.25 * Math.sin(f * 0.12));
  W.scaleTilt = -0.3 * (1 - smooth(ramp(f, 1126, 1146)));
  W.pelletGlow = ramp(f, 1126, 1146);
  W.sunZ = camAt(f).look[2] - 160;
  return W;
};
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: 0, blob: true, shadow: true, ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const bob = (f) => q(0.012 * Math.sin(f * 0.14), 3);
const CS = 1.05;

export const actorsAt = (f, T) => {
  const out = [];
  const eng = (o, pos) => out.push(R(T, 'engineer', { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5), bob: bob(f), ...o }, pos, { s: CS }));
  const ins = (o, pos) => out.push(R(T, 'inspector', { seed: 7, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 7), bob: bob(f + 9), ...o }, pos, { s: CS }));
  const amb = (seed, o, pos) => out.push(R(T, 'inspector', { seed, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, seed), bob: bob(f + seed), ...o }, pos, { s: CS * 0.92 }));
  if (f < 128) {
    eng({ expr: f >= 98 ? 'smile' : 'duty', look: -0.5, facing: -1, headTilt: 5, R: 'point' },  [3.8, 0, 4.9]);
    ins({ expr: 'duty', look: 0.5, facing: 1, headTilt: 3 }, [-3.9, 0, 4.7]);
  } else if (f < 454) {
    eng({ expr: f >= 427 ? 'smile' : 'puzzled', look: -0.45, facing: -1, headTilt: 4, R: 'point' }, [5.4, 0, 3.4]);
    ins({ expr: f >= 427 ? 'relief' : 'puzzled', look: 0.4, facing: 1, headTilt: 4, L: f >= 217 ? 'point' : 'hang' }, [-4.6, 0, 3.2]);
  } else if (f < 582) {
    eng({ expr: f >= 549 ? 'smile' : 'duty', look: 0.5, facing: 1, headTilt: 3, R: 'point' }, [14.8, 0, 1.8]);
    ins({ expr: f >= 549 ? 'relief' : 'duty', look: -0.4, facing: -1, headTilt: 3 }, [30.5, 0, 2.6]);
  } else if (f < 693) {
    eng({ expr: 'duty', look: -0.3, facing: -1, headTilt: 9, R: 'point' }, [-18, 0, -19]);
    ins({ expr: 'duty', look: 0.3, facing: 1, headTilt: 9 }, [-36, 0, -21]);
  } else if (f < 813) {
    eng({ expr: f >= 780 ? 'relief' : 'worried', look: -0.5, facing: -1, headTilt: 5, R: f >= 780 ? 'up' : 'point' }, [4.2, 0, 5.2]);
    ins({ expr: f >= 780 ? 'relief' : 'gasp', look: 0.4, facing: 1, headTilt: 5 }, [-4.4, 0, 5.0]);
  } else if (f < 944) {
    eng({ expr: 'smile', look: -0.45, facing: -1, headTilt: 3, R: 'point' }, [11, 0, 24.8]);
    ins({ expr: 'duty', look: 0.4, facing: 1, headTilt: 3, L: 'point' }, [14.5, 0, 22.9]);
  } else if (f < 1079) {
    eng({ expr: f >= 1021 ? 'smile' : 'duty', look: 0.4, facing: 1, headTilt: 7, stoop: 0.3, R: 'point' }, [-11, 0, 11.8]);
    ins({ expr: f >= 1021 ? 'relief' : 'duty', look: -0.4, facing: -1, headTilt: 7, stoop: 0.3 }, [-21, 0, 11.6]);
  } else {
    eng({ expr: 'smile', look: -0.5, facing: -1, headTilt: 3, R: 'point' }, [-12.3, 0, 20.6]);
    ins({ expr: f >= 1146 ? 'smile' : 'puzzled', look: 0.4, facing: 1, headTilt: 4, L: 'point' }, [-19.7, 0, 20.4]);
  }
  // ambient site staff (always present in the world, working)
  amb(11, { expr: 'duty', look: 0.3, facing: 1, headTilt: 3, R: 'point' }, [34, 0, -12]);
  amb(13, { expr: 'duty', look: -0.3, facing: -1, headTilt: 6, stoop: 0.2 }, [-16, 0, 13.5]);
  return out;
};
export const fxAt = (f, T) => [];
