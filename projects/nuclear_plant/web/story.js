// Nuclear plant continuous-map short: ONE world, NO cuts. 39.288 s narration, 30 fps, TOTAL 1179, 101 words.
// Places on one long route (z): reactor -20 -> steam generator -120 -> turbine -220 -> cooling -320
// -> containment/rods -420 -> backup -520 -> spent-fuel pool -620 -> pellet-vs-coal -720.
// Phrase changes are camera arrivals/actions along the route, never jumps.
export const FPS = 30, TOTAL = 1179, DECK = 0;
export const SHOTS = [{ id: 'map', a: 0, b: 1178, light: 'day' }];
export const shotAt = (f) => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));

export const LIGHTS = {
  day: { az: 130, el: 42, sky: '#cfe8ff', ground: '#84b25c', hemi: 1.15, sun: '#fff6e0', sunI: 3.5, fog: '#d8ecfa', fogNear: 55, fogFar: 1100, skyTop: '#3d8be0', skyHor: '#eaf6ff', sat: 1.3, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.08, lift: '#161310', shadowExt: 34 },
};
export const lightFor = (S, f) => ({ ...LIGHTS.day });

// One continuous camera path keyed to word frames. Travel legs between stations; final leg returns to opening framing.
const CAMK = [
  { f: 0, pos: [-7.5, 3.4, 16], look: [0, 1.3, -20], fov: 50 },
  { f: 43, pos: [-5.5, 2.0, -2], look: [0, 1.0, -20], fov: 47 },
  { f: 98, pos: [-4.2, 1.5, -8], look: [0, 0.9, -20], fov: 45 },
  { f: 128, pos: [-3, 3.5, -30], look: [0, 1, -80], fov: 49 },
  { f: 185, pos: [-4.5, 2.2, -104], look: [0, 1.4, -120], fov: 46 },
  { f: 292, pos: [-5, 2.4, -108], look: [0, 1.4, -120], fov: 46 },
  { f: 362, pos: [-4.4, 2.0, -106], look: [0, 1.4, -120], fov: 45 },
  { f: 454, pos: [-2, 4.5, -160], look: [0, 1, -220], fov: 49 },
  { f: 505, pos: [-5.2, 2.3, -204], look: [1.0, 1.3, -220], fov: 46 },
  { f: 560, pos: [-5.2, 2.3, -204], look: [1.0, 1.3, -220], fov: 46 },
  { f: 582, pos: [-2, 5, -270], look: [0, 2, -320], fov: 49 },
  { f: 640, pos: [-6, 3, -300], look: [0, 3, -320], fov: 46 },
  { f: 693, pos: [-2, 5, -370], look: [0, 2, -420], fov: 49 },
  { f: 740, pos: [-6.5, 3.2, -396], look: [0, 2.4, -420], fov: 45 },
  { f: 813, pos: [-2, 5, -470], look: [0, 1.5, -520], fov: 49 },
  { f: 888, pos: [-6, 3, -545], look: [0, 2.2, -480], fov: 46 },
  { f: 944, pos: [-2, 5, -570], look: [0, 1, -620], fov: 49 },
  { f: 1021, pos: [-4.5, 2.4, -606], look: [0, 0.8, -620], fov: 44 },
  { f: 1079, pos: [-2, 5, -670], look: [0, 1.2, -720], fov: 49 },
  { f: 1131, pos: [-5.5, 2.4, -702], look: [0, 1.4, -720], fov: 47 },
  { f: 1154, pos: [-5.5, 2.4, -702], look: [0, 1.4, -720], fov: 47 },
  { f: 1166, pos: [0, 26, -360], look: [0, 2, -300], fov: 55 },
  { f: 1178, pos: [-7.5, 3.4, 16], look: [0, 1.3, -20], fov: 50 },
];
const TRAVEL = [[128, 185], [454, 505], [582, 640], [693, 740], [813, 888], [944, 1021], [1079, 1131], [1154, 1178]];
const travelPulse = (f) => {
  for (const [a, b] of TRAVEL) if (f >= a && f <= b) return Math.sin(Math.PI * (f - a) / (b - a));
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
  c.pos[0] += env * 0.015 * Math.sin(f * 0.09);
  c.pos[1] += env * 0.01 * Math.sin(f * 0.07 + 1.7);
  c.roll = env * (0.15 * Math.sin(f * 0.05) - 1.6 * travelPulse(f));
  c.flash = 0; c.shadowAt = [...c.look];
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => { const c = camAt(f); return { focus: dist(c.pos, c.look), cinf: 0 }; };
export const PHASE = (f) => f / 30;

export const worldAt = (f) => {
  const W = {};
  W.heat = ramp(f, 43, 98);                                  // reactor water heats
  W.iconFire = ramp(f, 217, 230) * (1 - ramp(f, 300, 322));
  W.iconSteam = ramp(f, 243, 256) * (1 - ramp(f, 300, 322));
  W.iconMagnet = ramp(f, 278, 291) * (1 - ramp(f, 300, 322));
  W.primaryFlow = ramp(f, 322, 427);                         // sealed primary loop hands heat over
  W.steam = ramp(f, 474, 505);                               // secondary steam forms
  W.turbineA = Math.max(0, f - 505) * 0.85;                  // turbine spin angle
  W.powerOn = ramp(f, 537, 560);                             // generator sends out power
  W.cool = ramp(f, 582, 659);                                // cooling tower plume
  W.rodDrop = smooth(ramp(f, 740, 780));                     // control rods drop in
  W.pumpA = Math.max(0, f - 824) * 0.5;                      // backup pumps spin
  W.poolGlow = ramp(f, 944, 1021) * (0.75 + 0.25 * Math.sin(f * 0.12));
  W.scaleTilt = -0.32 * (1 - smooth(ramp(f, 1131, 1165)));   // balance settles level
  W.pelletGlow = ramp(f, 1126, 1154);
  W.sunZ = camAt(f).look[2] - 160;
  return W;
};
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: 0, blob: true, shadow: true, ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const bob = (f) => q(0.012 * Math.sin(f * 0.14), 3);
const CS = 1.32;

export const actorsAt = (f, T) => {
  const out = [];
  const eng = (o, pos) => out.push(R(T, 'engineer', { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5), bob: bob(f), ...o }, pos, { s: CS }));
  const ins = (o, pos) => out.push(R(T, 'inspector', { seed: 7, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 7), bob: bob(f + 9), ...o }, pos, { s: CS }));
  if (f < 128) { // reactor crew watches the water heat
    eng({ expr: f >= 98 ? 'smile' : 'duty', look: 0.5, facing: 1, headTilt: 5, R: 'point' }, [-2.7, 0, -15]);
    ins({ expr: 'duty', look: -0.5, facing: -1, headTilt: 3 }, [2.4, 0, -25]);
  } else if (f < 454) { // steam-generator crew: question, then sealed loop
    eng({ expr: f >= 427 ? 'smile' : 'puzzled', look: 0.45, facing: 1, headTilt: 4, R: 'point' }, [-3.4, 0, -112]);
    ins({ expr: f >= 427 ? 'relief' : 'puzzled', look: -0.4, facing: -1, headTilt: 4, L: f >= 217 ? 'point' : 'hang' }, [2.6, 0, -128]);
  } else if (f < 582) { // turbine crew: spin + power
    eng({ expr: f >= 549 ? 'smile' : 'duty', look: 0.5, facing: 1, headTilt: 3, R: 'point' }, [-3.8, 0, -214]);
    ins({ expr: f >= 549 ? 'relief' : 'duty', look: -0.4, facing: -1, headTilt: 3 }, [2.9, 0, -226]);
  } else if (f < 693) { // cooling crew looks up at the tower
    eng({ expr: 'duty', look: 0.3, facing: 1, headTilt: 8, R: 'point' }, [-4.2, 0, -314]);
    ins({ expr: 'duty', look: -0.3, facing: -1, headTilt: 8 }, [3.6, 0, -326]);
  } else if (f < 813) { // containment crew: trouble, rods drop, relief
    eng({ expr: f >= 780 ? 'relief' : 'worried', look: 0.5, facing: 1, headTilt: 5, R: f >= 780 ? 'up' : 'point' }, [-4.8, 0, -430]);
    ins({ expr: f >= 780 ? 'relief' : 'gasp', look: -0.4, facing: -1, headTilt: 5 }, [4.8, 0, -410]);
  } else if (f < 944) { // backup crew by pumps and dome
    eng({ expr: 'smile', look: 0.45, facing: 1, headTilt: 3, R: 'point' }, [-3.8, 0, -514]);
    ins({ expr: 'duty', look: -0.4, facing: -1, headTilt: 3 }, [3.4, 0, -526]);
  } else if (f < 1079) { // pool crew looks down at the blue glow
    eng({ expr: f >= 1021 ? 'smile' : 'duty', look: 0.4, facing: 1, headTilt: 7, stoop: 0.3, R: 'point' }, [-3.2, 0, -612]);
    ins({ expr: f >= 1021 ? 'relief' : 'duty', look: -0.4, facing: -1, headTilt: 7, stoop: 0.3 }, [3.0, 0, -628]);
  } else { // pellet-vs-coal crew
    eng({ expr: 'smile', look: 0.5, facing: 1, headTilt: 3, R: 'point' }, [-3.8, 0, -714]);
    ins({ expr: f >= 1154 ? 'smile' : 'puzzled', look: -0.4, facing: -1, headTilt: 4, L: 'point' }, [3.6, 0, -726]);
  }
  return out;
};
export const fxAt = (f, T) => [];
