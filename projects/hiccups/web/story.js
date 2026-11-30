// Shot plan for "Hiccups for 68 Years" (Charles Osborne) — 36.36 s, 30 fps, TOTAL 1091.
// Word frames from scripts/words_captions.json (95/95). Loop: S1/S8 same farm framing.
export const FPS = 30, TOTAL = 1091, DECK = 0;
export const SHOTS = [
  { id: 's1', a: 0, b: 132, light: 'day' },
  { id: 's2', a: 133, b: 301, light: 'home' },
  { id: 's3', a: 302, b: 434, light: 'home' },
  { id: 's4', a: 435, b: 555, light: 'clinic' },
  { id: 's5', a: 556, b: 677, light: 'home' },
  { id: 's6', a: 678, b: 815, light: 'home' },
  { id: 's7', a: 816, b: 953, light: 'home' },
  { id: 's8', a: 954, b: 1090, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const pulse = (f, a, b) => Math.sin(ramp(f, a, b) * Math.PI);
// hiccup bump: 12-frame gentle chest jump centred on a spoken hiccup word frame
const hic = (f, c, amp = 1) => { const d = (f - c) / 6; return Math.abs(d) < 1 ? Math.cos(d * Math.PI / 2) ** 2 * amp : 0; };
const hicAll = (f, centers) => Math.max(0, ...centers.map(([c, a]) => hic(f, c, a ?? 1)));

export const LIGHTS = {
  day: { az: 130, el: 42, sky: '#cfe8ff', ground: '#5a7a3d', hemi: 1.15, sun: '#fff4dc', sunI: 2.4, fog: '#cfe4f2', fogNear: 45, fogFar: 650, skyTop: '#4a90d9', skyHor: '#dcebf8', sat: 1.1, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.18, shadowExt: 16 },
  home: { az: 150, el: 36, sky: '#ffe9c9', ground: '#6b4a2f', hemi: 1.05, sun: '#ffeed6', sunI: 1.9, fog: '#e8d5b5', fogNear: 40, fogFar: 550, skyTop: '#7aa8c9', skyHor: '#f2e2c8', sat: 1.05, waterDeep: '#275d73', waterShal: '#558fa3', glint: '#e9f6ff', vig: 0.2, shadowExt: 16 },
  clinic: { az: 140, el: 38, sky: '#dff5ee', ground: '#4a6b62', hemi: 1.1, sun: '#f2fff8', sunI: 2.0, fog: '#d5ece4', fogNear: 40, fogFar: 550, skyTop: '#6fb3a4', skyHor: '#e6f5ee', sat: 1.05, waterDeep: '#275d73', waterShal: '#558fa3', glint: '#e9f6ff', vig: 0.2, shadowExt: 16 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });
const FARM = { pos: [0, 3.05, 10.4], look: [0, 1.8, 0], fov: 48 };
const CAMS = {
  s1: [{ f: 0, ...FARM }, { f: 54, pos: [-0.4, 2.9, 8.2], look: [-0.4, 1.75, 0], fov: 47 }, { f: 132, pos: [-0.5, 2.85, 7.8], look: [-0.45, 1.72, 0], fov: 46 }],
  s2: [{ f: 133, pos: [0.3, 2.9, 8.6], look: [0.15, 1.75, 0], fov: 48 }, { f: 301, pos: [0.1, 2.7, 7.4], look: [0, 1.7, 0], fov: 46 }],
  s3: [{ f: 302, pos: [0, 2.9, 8.6], look: [0, 1.85, 0], fov: 48 }, { f: 434, pos: [-0.25, 2.7, 7.6], look: [-0.15, 1.75, 0], fov: 46 }],
  s4: [{ f: 435, pos: [0, 2.9, 9.0], look: [0, 1.85, 0], fov: 48 }, { f: 555, pos: [0.15, 2.7, 7.8], look: [0.05, 1.75, 0], fov: 46 }],
  s5: [{ f: 556, pos: [-0.25, 2.9, 8.6], look: [-0.15, 1.75, 0], fov: 48 }, { f: 677, pos: [0, 2.7, 7.6], look: [0, 1.7, 0], fov: 46 }],
  s6: [{ f: 678, pos: [0.25, 3.0, 9.0], look: [0.15, 1.9, 0], fov: 48 }, { f: 815, pos: [0, 2.8, 7.8], look: [0, 1.8, 0], fov: 46 }],
  s7: [{ f: 816, pos: [0, 2.9, 8.6], look: [0, 1.75, 0], fov: 48 }, { f: 953, pos: [-0.15, 2.7, 7.6], look: [-0.05, 1.7, 0], fov: 46 }],
  s8: [{ f: 954, pos: [-0.5, 2.85, 7.8], look: [-0.45, 1.72, 0], fov: 46 }, { f: 1090, ...FARM }],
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
  const W = { set: 'farm', hogBack: 0, nameScale: 0, calYear: 1922, calFlip: 0, hogPhoto: 0, night: 0, dial: 0, brainPulse: 0, counter: -1, est: 0, clockFast: 0, lightBright: 0, theory: 0 };
  switch (S.id) {
    case 's1': W.set = 'farm'; W.hogBack = smooth(ramp(f, 16, 34)); break;
    case 's2': W.set = 'home'; W.nameScale = f < 162 ? smooth(ramp(f, 133, 145)) : Math.max(0.55, 1 - 0.45 * smooth(ramp(f, 162, 180))); W.calYear = 1922; W.calFlip = pulse(f, 194, 230); W.hogPhoto = smooth(ramp(f, 248, 262)); break;
    case 's3': W.set = 'home'; W.calYear = 1922; W.night = smooth(ramp(f, 398, 418)); break;
    case 's4': W.set = 'clinic'; W.theory = f >= 448 ? 1 : 0; W.brainPulse = Math.max(pulse(f, 468, 490), pulse(f, 479, 500)); W.dial = f >= 495 ? Math.sin(f * 0.9) * ramp(f, 495, 520) : 0; break;
    case 's5': W.set = 'home'; W.calYear = 1922; break;
    case 's6': W.set = 'home'; W.calYear = 1922; W.clockFast = 1; W.est = f >= 701 ? 1 : 0;
      W.counter = f < 688 ? -1 : f < 717 ? 0 : f < 738 ? 1 : f < 749 ? 2 : 3; break;
    case 's7': W.set = 'home'; W.calYear = 1990; W.calFlip = pulse(f, 834, 860); W.lightBright = smooth(ramp(f, 908, 935)); break;
    case 's8': W.set = 'farm'; W.hogBack = 1 - smooth(ramp(f, 1072, 1090)); break;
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
      const fall = pulse(f, 16, 44), h = hicAll(f, [[54], [68, 0.7], [85], [101, 0.8]]);
      const tilt = q(-14 * fall + 2 * h, 1);
      const expr = f < 16 ? 'neutral' : f < 85 ? 'gasp' : 'worried';
      const look = f >= 54 ? -0.2 : 0.4;
      out.push(R(T, 'young', { seed: 5, expr, L: fall > 0.3 ? 'shrug' : 'hang', R: fall > 0.3 ? 'shrug' : 'hang', facing: 1, look, headTilt: q(6 * h, 1), tilt, blink: blinkAt(f, 5), bob: bob(f) }, [-1.2, q(0.07 * h, 3), 0.6], { s: 1.45 }));
      break; }
    case 's2': {
      const h = hicAll(f, [[172], [273]]);
      const lift = f >= 248 && f < 287;
      const expr = f >= 248 ? 'gasp' : 'neutral';
      const look = f >= 194 && f < 238 ? 0.5 : f >= 248 ? 0.3 : -0.3;
      out.push(R(T, 'young', { seed: 5, expr, L: lift ? 'up' : 'hang', R: lift ? 'up' : 'cup', facing: lift ? -1 : 0, look, headTilt: q(5 * h, 1), blink: blinkAt(f, 5), bob: bob(f) }, [-1.0, q(0.07 * h, 3), 0.6], { s: 1.45 }));
      break; }
    case 's3': {
      const h = hicAll(f, [[340], [352, 0.8], [369], [405, 0.8]]);
      const drink = f >= 324 && f < 346 ? q(smooth(ramp(f, 324, 334)), 2) : 0;
      const expr = f >= 334 ? 'worried' : 'neutral';
      const look = f >= 384 ? 0.5 : f >= 334 ? 0.4 : -0.2;
      out.push(R(T, 'young', { seed: 5, expr, L: 'hang', R: f >= 310 ? (f < 346 ? 'glass' : 'glassLow') : 'hang', facing: 0, look, headTilt: q(5 * h, 1), blink: blinkAt(f, 5), bob: bob(f), drink }, [-1.0, q(0.07 * h, 3), 0.6], { s: 1.45 }));
      break; }
    case 's4': {
      const h = hicAll(f, [[519]]);
      const shake = f >= 448 && f < 475 ? q(Math.sin(f * 0.8) * 6, 1) : 4;
      out.push(R(T, 'doctor', { seed: 9, expr: f >= 448 ? 'worried' : 'neutral', L: f >= 468 ? 'point' : 'belly', R: 'hang', facing: -1, look: f >= 468 ? -0.6 : 0.3, headTilt: shake, blink: blinkAt(f, 9), bob: bob(f) }, [1.5, 0, 0.6], { s: 1.45 }));
      out.push(R(T, 'young', { seed: 5, expr: f >= 513 ? 'worried' : 'neutral', L: 'hang', R: 'belly', facing: 1, look: f >= 468 && f < 513 ? 0.6 : -0.3, headTilt: q(5 * h, 1), blink: blinkAt(f, 5), bob: bob(f) }, [-1.6, q(0.07 * h, 3), 0.6], { s: 1.45 }));
      break; }
    case 's5': {
      const h = hicAll(f, [[578], [650, 0.45]]);
      const breathe = f >= 608 ? q(0.03 * Math.sin((f - 608) * 0.12), 3) : 0;
      const expr = f >= 634 ? 'smile' : f >= 572 ? 'worried' : 'neutral';
      out.push(R(T, 'young', { seed: 5, expr, L: 'hang', R: f >= 608 ? 'chest' : 'hang', facing: 1, look: f >= 608 && f < 634 ? -0.3 : 0.4, headTilt: q(4 * h, 1), blink: blinkAt(f, 5), bob: q(bob(f) + breathe, 3) }, [-1.2, q(0.07 * h, 3), 0.6], { s: 1.45 }));
      out.push(R(T, 'family', { seed: 21, expr: f >= 634 ? 'smile' : f >= 572 ? 'worried' : 'neutral', L: f >= 634 ? 'wave' : 'belly', R: 'hang', facing: -1, look: -0.5, headTilt: 3, blink: blinkAt(f, 21), bob: bob(f), wv: q(f * 0.3, 1) }, [1.4, 0, 0.6], { s: 1.45 }));
      break; }
    case 's6': {
      const h = hicAll(f, [[766]]);
      const old = f >= 788;
      out.push(R(T, old ? 'old' : 'young', { seed: 5, expr: old ? 'smile' : 'neutral', L: 'hang', R: 'point', facing: 0, look: 0.4, headTilt: q(4 * h, 1), stoop: old ? 1 : 0, blink: blinkAt(f, 5), bob: bob(f) }, [-1.4, q(0.07 * h, 3), 0.6], { s: 1.45 }));
      break; }
    case 's7': {
      const expr = f >= 908 ? 'relief' : f >= 878 ? 'gasp' : 'neutral';
      const look = f >= 878 && f < 908 ? -0.3 : f >= 816 && f < 878 ? 0.5 : 0.2;
      out.push(R(T, 'old', { seed: 5, expr, L: 'hang', R: f >= 908 ? 'shrug' : 'belly', facing: 0, look, headTilt: 2, stoop: 1, blink: blinkAt(f, 5), bob: bob(f) }, [-0.8, 0, 0.6], { s: 1.45 }));
      break; }
    case 's8': {
      const look = f >= 977 ? 0.3 : 0.4;
      out.push(R(T, 'old', { seed: 5, expr: 'smile', L: 'hang', R: f >= 1041 && f < 1072 ? 'point' : 'hang', facing: 1, look, headTilt: 2, stoop: 1, blink: blinkAt(f, 5), bob: bob(f) }, [-1.2, 0, 0.6], { s: 1.45 }));
      break; }
  }
  return out;
};
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
const ringAt = (f, centers, pos) => {
  for (const c of centers) { const d = f - c; if (d >= 0 && d < 16) return FX('ring' + c + '_' + d, (p) => T_RING(p, d / 16), pos, 0.72); }
  return null;
};
let T_RING = null;
export const fxAt = (f, T) => {
  T_RING = T.fxRing;
  const S = shotAt(f), out = [];
  // hens on the farm (ambient life, S1/S8)
  if (S.id === 's1' || S.id === 's8') {
    for (let i = 0; i < 3; i++) {
      const hx = [-2.6, -0.2, 2.6][i] + Math.sin(f * 0.02 + i * 2) * 0.3;
      const peck = Math.max(0, Math.sin(f * 0.18 + i * 2.1)) > 0.7 ? 1 : 0;
      out.push(FX('hen' + i + peck, (p) => T.fxHen(p, peck), [hx, -0.35, 1.7 + (i % 2) * 0.5], 1.05));
    }
  }
  const addRing = (centers, pos) => { const r = ringAt(f, centers, pos); if (r) out.push(r); };
  switch (S.id) {
    case 's1': addRing([54, 85, 101], [-1.2, 0.5, 0.7]); break;
    case 's2': addRing([172, 273], [-1.0, 0.5, 0.7]); break;
    case 's3': {
      out.push(FX('q3', (p) => T.fxQuestion(p), [0, 3.25, 1.0], 1.15));
      if (f >= 310) {
        const sc = f >= 572 ? 1 : 1;
        out.push(FX('cg', (p) => T.fxCureGlass(p), [-1.9, 1.55, 1.0], 0.85));
        out.push(FX('cb', (p) => T.fxCureBreath(p), [1.9, 1.55, 1.0], 0.85));
        out.push(FX('cc', (p) => T.fxCureCross(p), [0, 2.3, 1.0], 0.8));
      }
      addRing([340, 369, 405], [-1.0, 0.5, 0.7]);
      break; }
    case 's4': {
      if (f < 448) out.push(FX('chk', (p) => T.fxCheck(p), [0.2, 3.05, 1.0], 0.85));
      else out.push(FX('thy', (p) => T.fxTheoryQ(p), [0.2, 3.05, 1.0], 1.0));
      addRing([519], [-1.6, 0.5, 0.7]);
      break; }
    case 's5': {
      if (f < 572) {
        out.push(FX('cg5', (p) => T.fxCureGlass(p), [-1.9, 1.6, 1.0], 0.85));
        out.push(FX('cc5', (p) => T.fxCureCross(p), [0.2, 3.2, 1.0], 0.8));
      } else {
        const sc = Math.max(0.25, 1 - ramp(f, 572, 590) * 0.75);
        out.push(FX('cg5s' + q(sc, 2), (p) => T.fxCureGlass(p), [-1.9, 1.6, 1.0], 0.85 * sc));
        out.push(FX('rx', (p) => T.fxRedX(p), [0.2, 3.2, 1.0], 0.85));
      }
      if (f >= 608 && f < 677) out.push(FX('br' + q((f % 30) / 30, 2), (p) => T.fxBreathRing(p, (f % 30) / 30), [-1.2, 0.6, 0.75], 0.85));
      addRing([578, 650], [-1.2, 0.5, 0.7]);
      break; }
    case 's6': addRing([766], [-1.4, 0.5, 0.7]); break;
    case 's7': {
      // ring starts on "hiccups" (867) and vanishes on "stopped" (878): only 867-877
      if (f >= 867 && f < 878) out.push(FX('ring7_' + (f - 867), (p) => T.fxRing(p, (f - 867) / 16), [-0.8, 0.5, 0.7], 0.55));
      if (f >= 908) out.push(FX('q7', (p) => T.fxQuestion(p, '#e74c3c'), [0.8, 3.0, 1.0], 0.85));
      break; }
    case 's8': {
      const shrink = f > 1072 ? Math.max(0, 1 - ramp(f, 1072, 1090)) : 1;
      if (shrink > 0.02) {
        if (f < 1005) out.push(FX('q8', (p) => T.fxQuestion(p), [0.6, 3.1, 1.0], 1.1 * shrink));
        else if (f < 1041) out.push(FX('c8', (p) => T.fxComment(p), [0.6, 3.1, 1.0], 1.15 * shrink));
        else out.push(FX('sh8', (p) => T.fxShare(p), [0.6 + ramp(f, 1041, 1072) * 1.2, 3.1, 1.0], 1.0 * shrink));
      }
      break; }
  }
  return out;
};
