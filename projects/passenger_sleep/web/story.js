// Shot plan for "Why the Front Passenger Always Falls Asleep" — 40.272 s, 30 fps, TOTAL 1209.
// Word frames from scripts/words_captions.json (114/114). Loop: S1/S8 same car-interior framing.
export const FPS = 30, TOTAL = 1209, DECK = 0;
export const SHOTS = [
  { id: 's1', a: 0, b: 108, light: 'day' },
  { id: 's2', a: 109, b: 227, light: 'day' },
  { id: 's3', a: 228, b: 324, light: 'day' },
  { id: 's4', a: 325, b: 550, light: 'daySoft' },
  { id: 's5', a: 551, b: 760, light: 'day' },
  { id: 's6', a: 761, b: 910, light: 'daySoft' },
  { id: 's7', a: 911, b: 1066, light: 'dusk' },
  { id: 's8', a: 1067, b: 1208, light: 'day' },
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
  daySoft: { az: 150, el: 36, sky: '#b8cfe0', ground: '#5a7a3d', hemi: 1.05, sun: '#ffeed6', sunI: 2.0, fog: '#c3d5e2', fogNear: 40, fogFar: 550, skyTop: '#5a84ad', skyHor: '#d5e2ec', sat: 1.05, waterDeep: '#275d73', waterShal: '#558fa3', glint: '#e9f6ff', vig: 0.2, shadowExt: 16 },
  dusk: { az: 15, el: 14, sky: '#9a90c8', ground: '#4a3a2c', hemi: 0.95, sun: '#ffb46c', sunI: 2.1, fog: '#c9a184', fogNear: 40, fogFar: 500, skyTop: '#5a5f9e', skyHor: '#ffb98a', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.1, gain: '#fff2e2', waterDeep: '#2c4a6b', waterShal: '#c98a5e', glint: '#ffe2a8', vig: 0.24, shadowExt: 16 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });
const LOOP = { pos: [0, 2.35, 8.4], look: [0, 2.0, 0], fov: 48 };
const CAMS = {
  s1: [{ f: 0, ...LOOP }, { f: 108, pos: [0.75, 2.15, 6.4], look: [0.85, 1.95, 0], fov: 46 }],
  s2: [{ f: 109, pos: [-0.2, 2.25, 7.6], look: [-0.3, 2.0, 0], fov: 47 }, { f: 227, pos: [-0.95, 2.1, 6.2], look: [-0.95, 1.95, 0], fov: 46 }],
  s3: [{ f: 228, pos: [0, 2.6, 11.6], look: [0, 1.85, 0], fov: 48 }, { f: 324, pos: [0, 2.4, 9.6], look: [0, 1.9, 0], fov: 47 }],
  s4: [{ f: 325, pos: [0.6, 2.2, 6.8], look: [0.7, 1.95, 0], fov: 47 }, { f: 550, pos: [1.05, 2.05, 5.6], look: [1.05, 1.95, 0], fov: 46 }],
  s5: [{ f: 551, pos: [-0.95, 2.15, 6.4], look: [-0.9, 1.95, 0], fov: 46 }, { f: 760, pos: [0.95, 2.1, 6.2], look: [0.95, 1.95, 0], fov: 46 }],
  s6: [{ f: 761, pos: [0, 2.3, 7.8], look: [0, 2.0, 0], fov: 48 }, { f: 910, pos: [0, 2.1, 6.4], look: [0, 1.95, 0], fov: 46 }],
  s7: [{ f: 911, pos: [0.2, 2.25, 9.8], look: [0.2, 1.95, 0], fov: 47 }, { f: 1066, pos: [0.2, 2.2, 9.2], look: [0.2, 1.92, 0], fov: 47 }],
  s8: [{ f: 1067, pos: [0.75, 2.15, 6.4], look: [0.85, 1.95, 0], fov: 46 }, { f: 1208, ...LOOP }],
};
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id]; let c;
  if (f <= K[0].f) c = { pos: [...K[0].pos], look: [...K[0].look], fov: K[0].fov, roll: 0 };
  else if (f >= K[K.length - 1].f) { const L = K[K.length - 1]; c = { pos: [...L.pos], look: [...L.look], fov: L.fov, roll: 0 }; }
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  if (S.id === 's7') { const sh = f >= 911 && f < 1047 ? 1 : 0; c.roll = sh * Math.sin(f * 0.7) * 0.5; c.pos = [c.pos[0] + sh * Math.sin(f * 0.9) * 0.015, c.pos[1] + sh * Math.cos(f * 1.1) * 0.012, c.pos[2]]; }
  c.flash = 0; c.shadowAt = [0, 1.8, 0]; return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => ({ focus: dist(camAt(f).pos, [0, 1.85, 0]), cinf: 0 });

export const PHASE = (f) => (f * 54) / 1209;
export const seatRock = (f) => Math.sin((2 * Math.PI * 13 * f) / 1209 + 1.2);

export const worldAt = (f) => {
  const S = shotAt(f);
  const W = { rock: 0.012, vib: 0, wheel: 0, pillow: 0, pillowX: 0, n4: 0, n7: 0, study: 0, clockT: 0, meter: 0, ac: 0, arc: 0, timer: -1, markers: 0, drift: 0, cradle: 0, waves: 0 };
  W.wheel = 0.35 * Math.sin((2 * Math.PI * 17 * f) / 1209);
  switch (S.id) {
    case 's1': W.rock = 0.012 + 0.01 * ramp(f, 46, 98); break;
    case 's2': W.rock = 0.02; break;
    case 's3': W.pillow = pop(f, 233, 14); W.pillowX = smooth(ramp(f, 245, 259)); W.rock = 0.02 + 0.045 * ramp(f, 262, 291); break;
    case 's4':
      W.vib = ramp(f, 337, 352); W.waves = ramp(f, 337, 360);
      W.n4 = pop(f, 352, 12); W.n7 = pop(f, 364, 12);
      W.study = pop(f, 443, 14); W.clockT = ramp(f, 455, 540); W.meter = ramp(f, 477, 540);
      W.rock = 0.03; break;
    case 's5':
      W.wheel += 0.55 * Math.sin((f - 551) * 0.055) * ramp(f, 565, 600);
      W.cradle = ramp(f, 637, 671); W.ac = ramp(f, 703, 719); W.rock = 0.03; break;
    case 's6': W.arc = ramp(f, 797, 856); W.rock = 0.025; break;
    case 's7': {
      const micro = f >= 919 && f < 1047;
      W.timer = micro ? Math.max(0, 4 - (f - 919) / 30) : -1;
      W.markers = ramp(f, 972, 1047);
      W.drift = micro ? 0.55 * smooth(ramp(f, 958, 1030)) * (1 - smooth(ramp(f, 1047, 1062))) : 0;
      W.wheel = micro ? 0.12 * Math.sin(f * 0.05) : W.wheel;
      W.rock = 0.02; break; }
    case 's8': W.rock = 0.012; break;
  }
  return W;
};
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: 0, blob: false, shadow: false, ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const bob = (f) => q(0.012 * Math.sin(f * 0.14), 3);
const DX = -1.05, PX = 1.05, BY = 0.48, CZ = 0.15, CS = 1.25;

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const vibY = S.id === 's4' ? q(0.012 * Math.sin(f * 2.2) * ramp(f, 337, 352), 3) : 0;
  const cradleX = S.id === 's5' ? q(0.05 * seatRock(f) * ramp(f, 637, 671), 3) : 0;
  const driver = (o, extra = {}) => out.push(R(T, 'driver', { seed: 5, L: 'wheel', R: 'wheel', facing: 0, blink: blinkAt(f, 5), bob: bob(f), ...o }, [DX, BY, CZ], { s: CS, ...extra }));
  const passenger = (o, pos = [PX + cradleX, BY + vibY, CZ], extra = {}) => out.push(R(T, 'passenger', { seed: 7, capBack: true, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 7), bob: bob(f + 9), ...o }, pos, { s: CS, ...extra }));
  switch (S.id) {
    case 's1': {
      const settle = q(0.06 * (1 - smooth(ramp(f, 0, 37))), 3);
      const droop = f >= 83 ? 1 : f >= 66 ? 0.5 : blinkAt(f, 7);
      const yawn = f >= 63 && f < 83;
      passenger({ expr: yawn ? 'yawn' : f >= 83 ? 'sleepy' : 'neutral', look: 0.1, headTilt: q(2 + 7 * ramp(f, 59, 98), 1), tilt: q(4 * ramp(f, 59, 98), 1), blink: droop, L: 'belly', R: 'belly' }, [PX + settle, BY - q(0.02 * smooth(ramp(f, 0, 37)), 3), CZ]);
      driver({ expr: 'neutral', look: f >= 46 ? 0.6 : 0.1, facing: f >= 46 ? 1 : 0, headTilt: 2 });
      break; }
    case 's2': {
      const yawn = f >= 139 && f < 172;
      driver({ expr: yawn ? 'yawn' : f >= 175 ? 'puzzled' : 'neutral', look: 0.7, facing: 1, headTilt: q(yawn ? 6 : 3, 1), blink: yawn ? 1 : blinkAt(f, 5) });
      passenger({ expr: 'sleepy', look: 0, headTilt: 9, tilt: 4, blink: 1, L: 'belly', R: 'belly' });
      break; }
    case 's3': {
      driver({ expr: 'neutral', look: 0.2, headTilt: 2 });
      passenger({ expr: 'sleepy', look: 0, headTilt: 9, tilt: 4, blink: 1, L: 'belly', R: 'belly' });
      break; }
    case 's4': {
      const droop = f >= 510 ? 1 : f >= 413 ? 0.5 : 0;
      passenger({ expr: f >= 477 ? 'sleepy' : 'neutral', look: f >= 352 && f < 400 ? -0.3 : 0.1, headTilt: q(3 + 6 * ramp(f, 477, 540), 1), blink: droop === 0 ? blinkAt(f, 7) : droop, L: 'belly', R: 'belly' });
      driver({ expr: 'neutral', look: 0.15, headTilt: 2 });
      break; }
    case 's5': {
      driver({ expr: f >= 584 ? 'duty' : 'neutral', look: -0.1, headTilt: q(3 * Math.sin((f - 551) * 0.055), 1) });
      const shiver = f >= 703 ? q(Math.sin(f * 1.7) * 2.5, 1) : 0;
      passenger({ expr: f >= 719 ? 'sleepy' : 'neutral', look: 0.1, headTilt: q(5 + shiver, 1), tilt: q(3 * ramp(f, 637, 671) + shiver * 0.5, 1), blink: f >= 719 ? 0.5 : blinkAt(f, 7), L: 'belly', R: 'belly' });
      break; }
    case 's6': {
      const pYawn = f >= 772 && f < 832;
      passenger({ expr: pYawn ? 'yawn' : 'sleepy', look: pYawn ? -0.4 : 0, facing: pYawn ? -1 : 0, headTilt: q(pYawn ? 4 : 8, 1), blink: 1, L: pYawn ? 'cover' : 'belly', R: 'belly' });
      const dYawn = f >= 845 && f < 893;
      driver({ expr: dYawn ? 'yawn' : f >= 870 ? 'sleepy' : 'neutral', look: f >= 797 ? 0.7 : 0.2, facing: f >= 797 ? 1 : 0, headTilt: q(dYawn ? 6 : 3 + 5 * ramp(f, 870, 910), 1), blink: dYawn ? 1 : f >= 870 ? 0.5 : blinkAt(f, 5) });
      break; }
    case 's7': {
      const micro = f >= 919 && f < 1047, snap = f >= 1047;
      driver({ expr: snap ? 'gasp' : 'sleepy', look: snap ? 0 : 0.1, headTilt: q(micro ? 4 + 11 * ramp(f, 919, 957) : snap ? -2 : 5, 1), tilt: q(micro ? 3 * ramp(f, 919, 957) : 0, 1), blink: micro ? 1 : blinkAt(f, 5) });
      passenger({ expr: 'sleepy', look: 0, headTilt: 9, tilt: 4, blink: 1, L: 'belly', R: 'belly' });
      break; }
    case 's8': {
      const wake = ramp(f, 1067, 1094), point = f >= 1147 && f < 1184, settle = ramp(f, 1184, 1208);
      passenger({
        expr: point ? 'duty' : settle > 0.6 ? 'neutral' : wake >= 1 ? 'smile' : 'sleepy', look: point ? 0 : 0.1,
        headTilt: q(9 * (1 - wake) + 2 * wake, 1), tilt: q(4 * (1 - wake), 1),
        blink: wake < 0.5 ? 1 : blinkAt(f, 7),
        L: f >= 1094 && settle < 1 ? 'cup' : 'belly', R: point ? 'point' : 'belly',
      });
      driver({ expr: point ? 'smile' : 'neutral', look: point ? 0.3 : 0.1, headTilt: 2 });
      break; }
  }
  return out;
};
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  const zzz = (a, b) => { if (f >= a && f < b) { const t = ((f - a) % 45) / 45; out.push(FX('zzz' + q(t, 2), (p) => T.fxZzz(p, t), [PX + 0.5, 2.25, 0.55], 0.8 + t * 0.25, { alpha: q(1 - t * 0.4, 2) })); } };
  if (S.id === 's1') zzz(83, 109);
  if (S.id === 's2') { zzz(109, 175); if (f >= 175) out.push(FX('q2', (p) => T.fxQuestion(p), [DX, 2.35, 0.5], 0.85)); }
  if (S.id === 's3') zzz(228, 325);
  if (S.id === 's4') { if (f >= 337 && f < 413) out.push(FX('ring4_' + (f % 30), (p) => T.fxRing(p, (f % 30) / 30), [PX, 1.15, 0.6], 0.55)); zzz(510, 551); }
  if (S.id === 's5') zzz(719, 761);
  if (S.id === 's6') zzz(893, 911);
  if (S.id === 's7') zzz(911, 1067);
  return out;
};
