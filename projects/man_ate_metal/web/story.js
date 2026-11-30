// Shot plan for "The Man Who Ate Metal" (Michel Lotito) — 36.408 s, 30 fps, TOTAL 1093.
// Word frames from scripts/words_captions.json (93/93). Loop: S1/S8 same stage framing.
export const FPS = 30, TOTAL = 1093, DECK = 0;
export const SHOTS = [
  { id: 's1', a: 0, b: 144, light: 'stage' },
  { id: 's2', a: 145, b: 328, light: 'stage' },
  { id: 's3', a: 329, b: 445, light: 'lab' },
  { id: 's4', a: 446, b: 566, light: 'stage' },
  { id: 's5', a: 567, b: 695, light: 'stage' },
  { id: 's6', a: 696, b: 817, light: 'lab' },
  { id: 's7', a: 818, b: 949, light: 'stage' },
  { id: 's8', a: 950, b: 1092, light: 'stage' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const pop = (f, a, d = 12) => { const t = ramp(f, a, a + d); return t <= 0 ? 0 : t < 1 ? 1 + 0.25 * Math.sin(t * Math.PI) : 1; };

export const LIGHTS = {
  stage: { az: 140, el: 40, sky: '#ffe9c9', ground: '#4a2f3a', hemi: 1.1, sun: '#ffeed6', sunI: 2.1, fog: '#3a2a3a', fogNear: 45, fogFar: 650, skyTop: '#2c2438', skyHor: '#6b4a5a', sat: 1.08, waterDeep: '#275d73', waterShal: '#558fa3', glint: '#e9f6ff', vig: 0.22, shadowExt: 16 },
  lab: { az: 140, el: 38, sky: '#dff5ee', ground: '#4a6b62', hemi: 1.1, sun: '#f2fff8', sunI: 2.0, fog: '#d5ece4', fogNear: 40, fogFar: 550, skyTop: '#6fb3a4', skyHor: '#e6f5ee', sat: 1.05, waterDeep: '#275d73', waterShal: '#558fa3', glint: '#e9f6ff', vig: 0.2, shadowExt: 16 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });
const STAGE = { pos: [0, 2.55, 8.2], look: [0, 1.65, 0], fov: 48 };
const CAMS = {
  s1: [{ f: 0, ...STAGE }, { f: 144, pos: [-0.3, 2.45, 6.9], look: [-0.25, 1.6, 0], fov: 46 }],
  s2: [{ f: 145, pos: [0.1, 2.5, 7.4], look: [0.1, 1.6, 0], fov: 48 }, { f: 328, pos: [0.3, 2.35, 6.4], look: [0.3, 1.5, 0], fov: 46 }],
  s3: [{ f: 329, pos: [0, 2.5, 7.4], look: [0, 1.7, 0], fov: 48 }, { f: 445, pos: [0.05, 2.4, 6.6], look: [0.05, 1.65, 0], fov: 46 }],
  s4: [{ f: 446, pos: [-0.2, 2.5, 7.4], look: [-0.1, 1.7, 0], fov: 48 }, { f: 566, pos: [0.25, 2.45, 6.8], look: [0.3, 1.75, 0], fov: 46 }],
  s5: [{ f: 567, pos: [0.25, 2.45, 7.0], look: [0.3, 1.75, 0], fov: 46 }, { f: 610, pos: [0.3, 2.4, 6.3], look: [0.35, 1.75, 0], fov: 46 }, { f: 695, pos: [0.25, 2.4, 6.6], look: [0.3, 1.7, 0], fov: 46 }],
  s6: [{ f: 696, pos: [0, 2.5, 7.4], look: [0, 1.7, 0], fov: 48 }, { f: 817, pos: [0.3, 2.4, 6.5], look: [0.3, 1.65, 0], fov: 46 }],
  s7: [{ f: 818, pos: [-0.2, 2.5, 7.4], look: [-0.3, 1.7, 0], fov: 48 }, { f: 910, pos: [0.25, 2.45, 6.8], look: [0.4, 1.75, 0], fov: 46 }, { f: 949, pos: [0.15, 2.45, 6.9], look: [0.25, 1.7, 0], fov: 46 }],
  s8: [{ f: 950, pos: [-0.3, 2.45, 6.9], look: [-0.25, 1.6, 0], fov: 46 }, { f: 1092, ...STAGE }],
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

// word frames: ate28 metal34 glass50 claimed96 plane119 | michel145 lotito163 mister202 eat-all238 cut238 tiny266 pieces300
// stomach352 metal376 tearing395 | guinness446 strangest472 cessna523 slowly538 | not590 confirm595 entire622 part669
// never710 clear734 | documented849 while878 disputed909 | comment1004 send1042
export const worldAt = (f) => {
  const S = shotAt(f);
  const W = { set: 'stage', claimPanel: 0, claimPlane: 0, nameScale: 0, nickScale: 0, trayPieces: 0, bigObj: 1,
    stomachPop: 0, piecesShift: 0, stomachWob: 0, plaque: 0, claimSign: 0, planeSolid: 0, planeGhost: 0, planeScale: 1,
    planeBob: 0, stamp: 0, docSign: 0, bike: 0, docPanel: 0, dispPanel: 0 };
  switch (S.id) {
    case 's1':
      W.claimPanel = pop(f, 96); W.claimPlane = pop(f, 119); break;
    case 's2':
      W.nameScale = pop(f, 145); W.nickScale = pop(f, 202);
      W.bigObj = 1 - smooth(ramp(f, 266, 292));
      W.trayPieces = smooth(ramp(f, 266, 296)); break;
    case 's3':
      W.set = 'lab'; W.stomachPop = pop(f, 352);
      W.piecesShift = smooth(ramp(f, 376, 400));
      W.stomachWob = f >= 395 ? Math.exp(-(f - 395) / 22) * Math.sin((f - 395) * 0.55) : 0; break;
    case 's4':
      W.plaque = pop(f, 446); W.claimSign = pop(f, 472);
      W.planeSolid = pop(f, 523); W.planeBob = f >= 538 ? Math.sin((f - 538) * 0.16) * 0.08 * ramp(f, 538, 556) : 0; break;
    case 's5':
      W.plaque = 1; W.claimSign = 1;
      W.planeSolid = f < 590 ? 1 : 0; W.planeGhost = f >= 590 ? 1 : 0;
      W.stamp = pop(f, 595, 8);
      W.planeScale = 1 - 0.45 * smooth(ramp(f, 622, 680)); break;
    case 's6':
      W.set = 'lab'; W.stomachPop = 1; W.docSign = pop(f, 734); break;
    case 's7':
      W.bike = pop(f, 849); W.docPanel = pop(f, 849);
      W.planeGhost = pop(f, 887); W.planeScale = 0.62; W.dispPanel = pop(f, 909); break;
    case 's8': break;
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
      // metal raised to mouth on ate/metal (28-50), glass pops other hand on glass (50), gaze to claim panel on claimed (96)
      const expr = f < 28 ? 'neutral' : f < 96 ? 'gasp' : 'smile';
      const Rpose = f >= 28 ? 'metal' : 'hang';
      const Lpose = f >= 50 && f < 96 ? 'glassUp' : f >= 96 ? 'point' : 'hang';
      const look = f >= 96 ? 0.55 : f >= 28 ? -0.25 : 0.2;
      const facing = f >= 96 ? 1 : 0;
      out.push(R(T, 'lotito', { seed: 5, expr, L: Lpose, R: Rpose, facing, look, headTilt: f >= 28 && f < 96 ? 5 : 0, blink: blinkAt(f, 5), bob: bob(f) }, [-1.0, 0, 0.6], { s: 1.45 }));
      break; }
    case 's2': {
      // saw strokes on cut (238-266), pick piece on pieces (300), gaze tray
      const sawing = f >= 238 && f < 292;
      const sawA = sawing ? q(Math.sin(f * 0.9) * 0.22, 3) : 0;
      const Rpose = sawing ? 'saw' : f >= 300 ? 'pick' : f >= 292 ? 'tray' : 'hang';
      const expr = f >= 266 ? 'gasp' : 'neutral';
      const look = f >= 238 ? 0.45 : 0.2;
      const facing = f >= 238 ? 1 : 0;
      out.push(R(T, 'lotito', { seed: 5, expr, L: f >= 238 ? 'tray' : 'hang', R: Rpose, facing, look, headTilt: f >= 238 ? 6 : 0, blink: blinkAt(f, 5), bob: bob(f), sawA }, [-0.7, 0, 0.6], { s: 1.45 }));
      break; }
    case 's3': {
      // Lotito gestures at stomach diagram; worried on tearing (395)
      const expr = f >= 395 ? 'worried' : f >= 352 ? 'gasp' : 'neutral';
      const look = f >= 352 ? 0.55 : 0.2;
      out.push(R(T, 'lotito', { seed: 5, expr, L: 'hang', R: f >= 352 ? 'point' : 'hang', facing: f >= 352 ? 1 : 0, look, headTilt: f >= 395 ? 4 : 0, blink: blinkAt(f, 5), bob: bob(f) }, [-1.5, 0, 0.6], { s: 1.45 }));
      break; }
    case 's4': {
      // gaze plaque on guinness (446), to plane on cessna (523)
      const look = f >= 523 ? 0.6 : f >= 446 ? -0.4 : 0.2;
      const facing = f >= 523 ? 1 : f >= 446 ? -1 : 0;
      const expr = f >= 472 ? 'gasp' : 'neutral';
      out.push(R(T, 'lotito', { seed: 5, expr, L: f >= 523 ? 'point' : 'hang', R: f >= 446 && f < 523 ? 'point' : 'hang', facing, look, blink: blinkAt(f, 5), bob: bob(f) }, [-0.6, 0, 0.6], { s: 1.45 }));
      break; }
    case 's5': {
      // snap reaction on not/confirm (590): gasp + shrug; gaze stays on ghost plane
      const expr = f >= 590 ? 'gasp' : 'neutral';
      const shrug = f >= 590 && f < 640;
      out.push(R(T, 'lotito', { seed: 5, expr, L: shrug ? 'shrug' : 'point', R: shrug ? 'shrug' : 'hang', facing: 1, look: 0.6, headTilt: shrug ? 5 : 0, blink: blinkAt(f, 5), bob: bob(f) }, [-0.5, 0, 0.6], { s: 1.45 }));
      break; }
    case 's6': {
      // doctor studies chart, shrugs on never (710), sign on clear (734); Lotito waits left
      const shrug = f >= 710 && f < 760;
      out.push(R(T, 'doctor', { seed: 9, expr: f >= 734 ? 'worried' : 'neutral', L: shrug ? 'shrug' : 'chart', R: shrug ? 'shrug' : 'point', facing: -1, look: shrug ? 0.2 : -0.5, headTilt: shrug ? 5 : 2, blink: blinkAt(f, 9), bob: bob(f) }, [1.3, 0, 0.6], { s: 1.45 }));
      out.push(R(T, 'lotito', { seed: 5, expr: f >= 734 ? 'worried' : 'neutral', L: 'hang', R: 'belly', facing: 1, look: 0.5, blink: blinkAt(f, 5), bob: bob(f) }, [-1.5, 0, 0.6], { s: 1.45 }));
      break; }
    case 's7': {
      // point bike/documented (849), swing gaze+arm to ghost plane on while (878)
      const swing = f >= 878;
      out.push(R(T, 'lotito', { seed: 5, expr: swing ? 'worried' : 'smile', L: swing ? 'hang' : 'point', R: swing ? 'point' : 'hang', facing: swing ? 1 : -1, look: swing ? 0.6 : -0.55, headTilt: swing ? 3 : 0, blink: blinkAt(f, 5), bob: bob(f) }, [-0.2, 0, 0.6], { s: 1.45 }));
      break; }
    case 's8': {
      // loop framing: point down on comment (1004), wave/send on send (1042), settle to opening pose
      const settle = f >= 1072;
      const expr = settle ? 'neutral' : f >= 1004 ? 'smile' : 'neutral';
      out.push(R(T, 'lotito', { seed: 5, expr, L: 'hang', R: f >= 1042 && !settle ? 'wave' : f >= 1004 && !settle ? 'point' : 'hang', facing: 0, look: settle ? 0.2 : 0.3, blink: blinkAt(f, 5), bob: settle ? 0 : bob(f), wv: q(f * 0.3, 1) }, [-1.0, 0, 0.6], { s: 1.45 }));
      break; }
  }
  return out;
};
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  switch (S.id) {
    case 's3': {
      // big ? pulses, held with no answer (from stomach 352 to shot end)
      if (f >= 352) { const sc = 1 + 0.1 * Math.sin(f * 0.25); out.push(FX('q3' + q(sc, 2), (p) => T.fxQuestion(p), [0.6, 2.85, 1.0], 1.0 * sc)); }
      break; }
    case 's8': {
      const shrink = f > 1072 ? Math.max(0, 1 - ramp(f, 1072, 1092)) : 1;
      if (shrink > 0.02) {
        if (f >= 1004 && f < 1042) out.push(FX('c8', (p) => T.fxComment(p), [0.6, 3.1, 1.0], 1.15 * shrink));
        else if (f >= 1042) out.push(FX('sh8', (p) => T.fxShare(p), [0.6 + ramp(f, 1042, 1072) * 1.4, 3.1, 1.0], 1.0 * shrink));
      }
      break; }
  }
  return out;
};
