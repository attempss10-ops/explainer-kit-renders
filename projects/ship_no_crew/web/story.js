// Shot plan for "The Ship With No Crew" (Mary Celeste) — 36.264 s, 30 fps, TOTAL 1088.
export const FPS = 30, TOTAL = 1088, DECK = 2;
export const SHOTS = [
  { id: 's1', a: 0, b: 128, light: 'day' },
  { id: 's2', a: 129, b: 302, light: 'day' },
  { id: 's3', a: 303, b: 436, light: 'daySoft' },
  { id: 's4', a: 437, b: 604, light: 'daySoft' },
  { id: 's5', a: 605, b: 722, light: 'day' },
  { id: 's6', a: 723, b: 838, light: 'dusk' },
  { id: 's7', a: 839, b: 957, light: 'dawn' },
  { id: 's8', a: 958, b: 1087, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const pulse = (f, a, b) => Math.sin(ramp(f, a, b) * Math.PI);
export const LIGHTS = {
  day: { az: 130, el: 42, sky: '#cfe8ff', ground: '#3d5a6b', hemi: 1.15, sun: '#fff4dc', sunI: 2.4, fog: '#cfe4f2', fogNear: 45, fogFar: 650, skyTop: '#4a90d9', skyHor: '#dcebf8', sat: 1.1, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.18, shadowExt: 16 },
  daySoft: { az: 150, el: 36, sky: '#b8cfe0', ground: '#3d5a6b', hemi: 1.0, sun: '#ffeed6', sunI: 1.9, fog: '#c3d5e2', fogNear: 40, fogFar: 550, skyTop: '#5a84ad', skyHor: '#d5e2ec', sat: 1.05, waterDeep: '#275d73', waterShal: '#558fa3', glint: '#e9f6ff', vig: 0.22, shadowExt: 16 },
  dusk: { az: 15, el: 14, sky: '#9a90c8', ground: '#4a3a2c', hemi: 0.95, sun: '#ffb46c', sunI: 2.1, fog: '#c9a184', fogNear: 40, fogFar: 500, skyTop: '#5a5f9e', skyHor: '#ffb98a', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.1, gain: '#fff2e2', waterDeep: '#2c4a6b', waterShal: '#c98a5e', glint: '#ffe2a8', vig: 0.24, shadowExt: 16 },
  dawn: { az: 110, el: 24, sky: '#c4d6f2', ground: '#5a6b5a', hemi: 1.15, sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', fogNear: 45, fogFar: 650, skyTop: '#5f97d9', skyHor: '#f2e2c8', sat: 1.12, waterDeep: '#2c6c8c', waterShal: '#6fb3c4', glint: '#effaff', vig: 0.18, shadowExt: 18 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });
const HOME = { pos: [0, 5.2, 18], look: [0, 3.2, 0], fov: 48 };
const CAMS = {
  s1: [{ f: 0, ...HOME }, { f: 128, pos: [-1.6, 4.6, 13], look: [-1.8, 3.2, 0], fov: 46 }],
  s2: [{ f: 129, pos: [2.2, 4.8, 15], look: [1.2, 2.9, 0], fov: 47 }, { f: 302, pos: [1.4, 4.3, 11.5], look: [1.0, 2.8, 0], fov: 45 }],
  s3: [{ f: 303, pos: [0.6, 5.0, 16], look: [0.4, 3.4, 0], fov: 48 }, { f: 436, pos: [0.2, 4.7, 13.5], look: [0.2, 3.3, 0], fov: 46 }],
  s4: [{ f: 437, pos: [-1.8, 4.7, 14.5], look: [-0.6, 3.1, 0], fov: 47 }, { f: 604, pos: [-0.4, 4.4, 11.5], look: [-0.4, 3.0, 0], fov: 45 }],
  s5: [{ f: 605, pos: [3.4, 4.8, 14.5], look: [2.6, 3.2, 0], fov: 47 }, { f: 722, pos: [-0.6, 4.5, 12], look: [-0.8, 3.0, 0], fov: 45 }],
  s6: [{ f: 723, pos: [2.4, 4.7, 14.5], look: [1.6, 3.1, 0], fov: 47 }, { f: 838, pos: [1.7, 4.4, 11.5], look: [1.5, 3.0, 0], fov: 45 }],
  s7: [{ f: 839, pos: [-1, 5.2, 17], look: [0, 3.3, 0], fov: 48 }, { f: 957, pos: [2.6, 5.0, 16.5], look: [3.6, 3.3, 0], fov: 47 }],
  s8: [{ f: 958, pos: [-1.6, 4.6, 13], look: [-1.8, 3.2, 0], fov: 46 }, { f: 1087, ...HOME }],
};
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id]; let c;
  if (f <= K[0].f) c = { pos: [...K[0].pos], look: [...K[0].look], fov: K[0].fov, roll: 0 };
  else if (f >= K[K.length - 1].f) { const L = K[K.length - 1]; c = { pos: [...L.pos], look: [...L.look], fov: L.fov, roll: 0 }; }
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  c.flash = 0; c.shadowAt = [0, 2.5, 0]; return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => ({ focus: dist(camAt(f).pos, [0, 2.8, 0]), cinf: 0 });
export const worldAt = (f) => {
  const S = shotAt(f);
  const W = { hatch: 0, gAlc: 0, gFood: 0, gWater: 0, gBel: 0, seal: 0, lockDrop: 0, boat: 1, pumpApart: 0, needle: 0, gib: 0, shipX: 0, wheelFast: 0 };
  switch (S.id) {
    case 's1': W.wheelFast = 1; break;
    case 's2': W.hatch = smooth(ramp(f, 162, 195)); W.gAlc = pulse(f, 173, 210); W.gFood = pulse(f, 209, 240); W.gWater = pulse(f, 232, 262); W.gBel = pulse(f, 257, 295); break;
    case 's3': W.hatch = 1; W.seal = pulse(f, 408, 436); W.gAlc = 0.3; W.gBel = 0.3; break;
    case 's4': W.hatch = 1; W.lockDrop = smooth(ramp(f, 467, 485)); W.seal = Math.max(pulse(f, 491, 530), pulse(f, 569, 604) * 0.8); W.gAlc = pulse(f, 569, 604) * 0.6; break;
    case 's5': W.hatch = 1; W.boat = 1 - smooth(ramp(f, 638, 660)); W.pumpApart = smooth(ramp(f, 686, 715)); break;
    case 's6': W.hatch = 1; W.pumpApart = 1; W.needle = f < 746 ? 0.2 : 0.9 + 0.5 * Math.sin(f * 0.9) * ramp(f, 746, 770); W.gWater = pulse(f, 736, 770); break;
    case 's7': W.hatch = 0.4; W.boat = 0; W.pumpApart = 1; W.gib = smooth(ramp(f, 897, 930)); W.shipX = 1.6 * smooth(ramp(f, 897, 950)); break;
    case 's8': W.wheelFast = 1; break;
  }
  return W;
};
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: 2, ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
export const actorsAt = (f, T) => {
  const S = shotAt(f), out = []; const bob = q(0.012 * Math.sin(f * 0.14), 3);
  switch (S.id) {
    case 's2': {
      const expr = f >= 173 && f < 210 ? 'surprise' : f >= 257 ? 'puzzled' : 'neutral';
      out.push(R(T, 'sailor', { seed: 5, expr, L: f >= 257 ? 'point' : 'belly', R: f < 232 ? 'hatch' : 'point', facing: -1, look: -0.4, headTilt: 7, blink: blinkAt(f, 5), bob }, [2.35, 2, 1.45], { s: 1.25 }));
      break; }
    case 's4': {
      const shake = f >= 467 && f < 495 ? q(Math.sin(f * 0.8) * 6, 1) : 5;
      out.push(R(T, 'investigator', { seed: 9, expr: f >= 467 && f < 495 ? 'stern' : 'puzzled', L: f >= 535 ? 'point' : 'belly', R: 'mag', facing: 1, look: 0.5, headTilt: shake, blink: blinkAt(f, 9), bob }, [-0.7, 2, 1.45], { s: 1.28 }));
      break; }
    case 's5': {
      const toPump = f >= 669;
      out.push(R(T, 'investigator', { seed: 9, expr: 'puzzled', L: toPump ? 'pump' : 'belly', R: toPump ? 'belly' : 'point', facing: toPump ? -1 : 1, look: toPump ? -0.5 : 0.6, headTilt: 6, blink: blinkAt(f, 9), bob }, [0.9, 2, 1.45], { s: 1.28 }));
      break; }
    case 's6': {
      const dip = q(smooth(ramp(f, 736, 758)), 2);
      out.push(R(T, 'captain', { seed: 13, expr: f >= 795 ? 'scared' : f >= 746 ? 'puzzled' : 'neutral', L: 'belly', R: 'rod', dip, facing: -1, look: -0.3, headTilt: 9, tilt: f >= 795 ? -3 : 0, blink: blinkAt(f, 13), bob }, [2.0, 2, 1.45], { s: 1.28 }));
      break; }
    case 's7': {
      const alpha = q(1 - smooth(ramp(f, 862, 900)), 2);
      if (alpha > 0.02) {
        const spots = [[-3, 0.5], [-2.2, 1.05], [-1.4, 0.5], [-0.6, 1.05], [0.2, 0.5], [1.0, 1.05], [1.8, 0.5], [2.6, 1.05], [3.4, 0.5], [0.6, 0.2]];
        spots.forEach(([x, z], i) => out.push(R(T, 'ghost', { seed: 20 + i, expr: 'tired', L: 'hang', R: 'hang', blink: 0, bob: 0 }, [x, 2, z], { s: 0.58, alpha, tint: '#aebfd0' })));
      }
      if (f >= 897) {
        out.push(R(T, 'crewA', { seed: 31, expr: 'neutral', L: 'wheel', R: 'wheel', facing: 0, look: 0.3, headTilt: 3, blink: blinkAt(f, 31), bob }, [-2.6, 2, 1.45], { s: 1.22 }));
        out.push(R(T, 'crewB', { seed: 33, expr: 'hope', L: 'belly', R: 'point', facing: 1, look: 0.6, headTilt: 2, blink: blinkAt(f, 33), bob }, [2.9, 2, 1.45], { s: 1.22 }));
      }
      break; }
  }
  return out;
};
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  for (let i = 0; i < 3; i++) {
    const t = ((f * 0.004) + i / 3) % 1;
    out.push(FX('gull' + i + q(t, 2), (p) => T.fxGull(p, (f * 0.06 + i * 0.4) % 1), [-7 + t * 14, 6.8 + Math.sin(f * 0.05 + i * 2) * 0.3, 2], 0.5));
  }
  if (S.id === 's1' && f >= 80) out.push(FX('ring' + q((f % 30) / 30, 2), (p) => T.fxRing(p, (f % 30) / 30), [-2.6, 3.0, 0.6], 0.8));
  if (S.id === 's3') {
    if (f < 369) out.push(FX('hypo' + q(ramp(f, 340, 369), 2), (p) => T.fxHypo(p, ramp(f, 340, 369)), [0.3, 5.4, 1.2], 1.8));
    if (f >= 361) out.push(FX('q3', (p) => T.fxQuestion(p), [0.3, 5.6, 1.2], 1.4));
  }
  if (S.id === 's6' && f >= 756) out.push(FX('theory6', (p) => T.fxTheory(p), [0.9, 5.0, 1.6], 1.5));
  if (S.id === 's8') {
    if (f >= 973 && f < 1005) out.push(FX('q8', (p) => T.fxQuestion(p), [-1.8, 5.4, 1.2], 1.4));
    if (f >= 1005 && f < 1040) out.push(FX('c8', (p) => T.fxComment(p), [-1.8, 5.4, 1.2], 1.45));
    if (f >= 1040) out.push(FX('sh8' + q(ramp(f, 1040, 1075), 2), (p) => T.fxShare(p), [-1.8 + ramp(f, 1040, 1075) * 2.2, 5.4, 1.2], 1.3));
  }
  return out;
};
