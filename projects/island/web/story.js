// Continuous-world shot plan for "The Island Humans Cannot Visit" — 35.400 s, 30 fps, TOTAL 1062.
// One sea-and-island world, no cuts: a single camera path keyed to word frames travels
// boat -> shore -> island sweep -> patrol line -> forest branch -> bird strike ->
// poacher dinghy -> research landing -> back to the opening framing (visual loop-back).
// Word frames from work/words.json (94 spoken words). Script/voice/timings unchanged.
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
// loop-safe ambient phase: integer cycles over the whole short, so frame 1062 == frame 0
export const PH = (f) => (f / TOTAL) * Math.PI * 2;
export const boatY = (f) => Math.sin(PH(f) * 6) * 0.06;
export const dinghyY = (f) => Math.sin(PH(f) * 6 + 1.3) * 0.05;

export const LIGHTS = {
  day: { az: 130, el: 42, sky: '#cfe8ff', ground: '#3d6b7a', hemi: 1.15, sun: '#fff4dc', sunI: 2.4, fog: '#d8ecfa', fogNear: 55, fogFar: 900, skyTop: '#4a90d9', skyHor: '#e6f3fd', sat: 1.1, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff', vig: 0.15, shadowExt: 40 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---- single continuous camera path (arrivals land on spoken words) ----
const OPEN = { pos: [-3, 3.6, 14], look: [0, 2.6, -30], fov: 48 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 48, pos: [-1, 3.4, 11], look: [0, 2.4, -28], fov: 48 },
  { f: 104, pos: [2.5, 2.8, -12], look: [2, 1.2, -29], fov: 47 },
  { f: 132, pos: [1, 1.8, -23.5], look: [2.2, 0.9, -29.5], fov: 47 },
  { f: 149, pos: [0, 4.2, -16], look: [2, 2.6, -34], fov: 48 },
  { f: 200, pos: [-18, 8, -14], look: [0, 3, -46], fov: 48 },
  { f: 251, pos: [-6, 7, -16], look: [6, 3.5, -47], fov: 48 },
  { f: 285, pos: [12, 7, -16], look: [20, 5, -48], fov: 47 },
  { f: 312, pos: [-1.8, 3.4, 10], look: [-2.5, 1.7, -20], fov: 48 },
  { f: 366, pos: [-1, 3.4, 13], look: [-1.5, 2, -20], fov: 48 },
  { f: 399, pos: [-0.8, 3.3, 11], look: [-1.5, 2, -20], fov: 47 },
  { f: 431, pos: [3, 4.2, -22], look: [10, 4.2, -34], fov: 47 },
  { f: 469, pos: [6, 4.0, -25], look: [10, 4.3, -34], fov: 46 },
  { f: 500, pos: [4, 8, -20], look: [10, 3.5, -34], fov: 47 },
  { f: 520, pos: [6, 4.0, -25], look: [10, 4.3, -34], fov: 46 },
  { f: 539, pos: [-2, 11, -8], look: [0, 2.5, -44], fov: 48 },
  { f: 580, pos: [3.5, 4.6, -23], look: [10, 4.4, -34], fov: 47 },
  { f: 633, pos: [6.4, 4.2, -26], look: [10.2, 4.5, -34], fov: 46 },
  { f: 655, pos: [6.2, 4.2, -26], look: [10, 4.4, -34], fov: 46 },
  { f: 668, pos: [-12, 4.5, -14], look: [-30, 1.4, -26], fov: 47 },
  { f: 714, pos: [-25, 3.2, -15], look: [-33.5, 1.3, -24], fov: 47 },
  { f: 760, pos: [-22, 4.2, -10], look: [-33, 1.4, -24], fov: 47 },
  { f: 781, pos: [-25, 3.6, -15], look: [-31, 1.6, -26], fov: 47 },
  { f: 796, pos: [-18, 5.5, -14], look: [-12, 2, -28], fov: 48 },
  { f: 811, pos: [-13, 3.6, -18], look: [-5, 1.3, -29.5], fov: 47 },
  { f: 865, pos: [-4.6, 2.7, -21], look: [-4.4, 1.3, -29.5], fov: 46 },
  { f: 905, pos: [-4.0, 2.6, -21.5], look: [-4.2, 1.3, -29.5], fov: 46 },
  { f: 931, pos: [-4.2, 2.8, -20], look: [-3.4, 1.6, -28], fov: 47 },
  { f: 975, pos: [-2, 3.4, 6], look: [-2.5, 1.8, -20], fov: 48 },
  { f: 1012, pos: [-2.8, 3.5, 11], look: [-1, 2.4, -28], fov: 48 },
  { f: 1061, ...OPEN },
];
export const camAt = (f) => {
  let c;
  if (f <= KEYS[0].f) c = { pos: [...KEYS[0].pos], look: [...KEYS[0].look], fov: KEYS[0].fov, roll: 0 };
  else if (f >= KEYS[KEYS.length - 1].f) { const L = KEYS[KEYS.length - 1]; c = { pos: [...L.pos], look: [...L.look], fov: L.fov, roll: 0 }; }
  else for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
    break;
  }
  c.flash = 0; c.shadowAt = c.look; return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => { const c = camAt(f); return { focus: dist(c.pos, c.look), cinf: 0 }; };

// ---- continuous world state (everything exists for the whole short) ----
const patrolKeys = [
  { f: 0, x: 30, z: -17 }, { f: 200, x: 14, z: -19 }, { f: 312, x: -3, z: -19 },
  { f: 399, x: -9, z: -18 }, { f: 668, x: -16, z: -18 }, { f: 760, x: -30, z: -21 },
  { f: 811, x: -18, z: -18 }, { f: 931, x: 2, z: -17 }, { f: 1061, x: 30, z: -17 },
];
const track = (keys, f) => {
  if (f <= keys[0].f) return { x: keys[0].x, z: keys[0].z };
  for (let i = 0; i < keys.length - 1; i++) if (f <= keys[i + 1].f) {
    const t = smooth((f - keys[i].f) / (keys[i + 1].f - keys[i].f));
    return { x: lerp(keys[i].x, keys[i + 1].x, t), z: lerp(keys[i].z, keys[i + 1].z, t) };
  }
  const L = keys[keys.length - 1]; return { x: L.x, z: L.z };
};
export const worldAt = (f) => {
  const patrol = track(patrolKeys, f);
  const patrolNext = track(patrolKeys, Math.min(TOTAL - 1, f + 2));
  const dinghyBack = smooth(ramp(f, 745, 781)) * (1 - smooth(ramp(f, 900, 1040)));
  const birdFly = ramp(f, 575, 633);
  const birdFall = ramp(f, 633, 665);
  const birdBack = ramp(f, 880, 960);
  let bird;
  if (f < 575) bird = { x: -20, y: 7.6, z: -40, flap: 0.06, vis: 1 };
  else if (f < 633) { const t = birdFly * birdFly; bird = { x: lerp(-20, 10.1, t), y: lerp(7.6, 4.95, t) + Math.sin(t * Math.PI) * 1.6, z: lerp(-40, -33.2, t), flap: 1, vis: 1 }; }
  else if (f < 880) { const t = smooth(birdFall); bird = { x: lerp(10.1, 9.6, t), y: lerp(4.95, 3.4, t), z: lerp(-33.2, -34.4, t), flap: Math.max(0, 0.5 - t), vis: f < 690 ? 1 : 0 }; }
  else { const t = smooth(birdBack); bird = { x: lerp(9.6, -20, t), y: lerp(3.4, 7.6, t) + Math.sin(t * Math.PI) * 2.2, z: lerp(-34.4, -40, t), flap: 1, vis: 1 }; }
  return {
    boatY: boatY(f), boatRoll: Math.sin(PH(f) * 6 + 0.7) * 0.01,
    touristYaw: smooth(ramp(f, 312, 366)) * (1 - smooth(ramp(f, 975, 1040))) * 0.35,
    patrol, patrolYaw: Math.atan2(-(patrolNext.z - patrol.z), patrolNext.x - patrol.x),
    dinghy: { x: lerp(-34, -41, dinghyBack), z: lerp(-24, -20, dinghyBack), y: dinghyY(f) },
    shoreRaise: pulse(f, 118, 142),
    heroTrack: f >= 580 && f < 633 ? 1 : 0,
    heroStrike: pulse(f, 627, 648),
    heroRecoil: smooth(ramp(f, 648, 675)),
    bird,
    shield: smooth(ramp(f, 725, 745)) * (1 - smooth(ramp(f, 765, 781))),
  };
};

const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: extra.ground ?? pos[1], ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const bob = (f) => q(0.012 * Math.sin(f * 0.14), 3);

export const actorsAt = (f, T) => {
  const out = [];
  const W = worldAt(f);
  // tourist: on the boat for the whole short (never lands)
  {
    let expr, pose, look, facing, brace = 0;
    if (f < 48) { expr = 'smile'; pose = 'camera'; look = 0.5; facing = 1; }
    else if (f < 122) { expr = 'gasp'; pose = 'cameraLow'; look = 0.3; facing = 1; }
    else if (f < 286) { expr = 'worried'; pose = 'cameraLow'; look = 0.6; facing = 1; brace = 1; }
    else if (f < 399) { expr = f < 312 ? 'gasp' : 'worried'; pose = 'cameraLow'; look = -0.4; facing = 0; }
    else if (f < 932) { expr = 'worried'; pose = 'cameraLow'; look = 0.5; facing = 1; }
    else if (f < 1042) { expr = 'smile'; pose = f >= 973 ? 'pointDown' : 'hang'; look = 0; facing = 0; }
    else { expr = 'smile'; pose = 'camera'; look = 0.5; facing = 1; }
    out.push(R(T, 'tourist', { seed: 5, expr, L: 'hang', R: pose, facing, look, headTilt: brace ? 4 : 0, brace, blink: blinkAt(f, 5), bob: bob(f) }, [-2.2, 0.55 + W.boatY, 2], { s: 1.35, blob: false }));
  }
  // poacher: in the dinghy off the west shore; raises the net, then backs away
  {
    const expr = f < 668 ? 'neutral' : f < 745 ? 'gasp' : 'worried';
    out.push(R(T, 'poacher', { seed: 11, expr, L: 'hang', R: f >= 668 && f < 745 ? 'net' : 'netLow', facing: 1, look: 0.6, headTilt: f >= 668 ? 4 : 0, blink: blinkAt(f, 11), bob: bob(f) }, [q(W.dinghy.x, 2), 0.35 + W.dinghy.y, q(W.dinghy.z, 2)], { s: 1.3, blob: false }));
  }
  // researcher + Navy at the rocky landing; researcher stops while a snake crosses the path
  {
    const step = smooth(ramp(f, 800, 829)) * 0.9 + smooth(ramp(f, 885, 905)) * 0.3;
    const stopped = f >= 829 && f < 885;
    out.push(R(T, 'researcher', { seed: 17, expr: stopped ? 'worried' : 'neutral', L: stopped ? 'binocLow' : 'binoc', R: stopped ? 'binocLow' : 'binoc', facing: 1, look: 0.6, blink: blinkAt(f, 17), bob: bob(f) }, [q(-6.1 + step, 2), 0.55, -29.9], { s: 1.35 }));
    out.push(R(T, 'navy', { seed: 23, expr: f >= 832 && f < 931 ? 'stern' : 'neutral', L: 'hang', R: f >= 832 && f < 931 ? 'stop' : 'hang', facing: -1, look: -0.5, blink: blinkAt(f, 23), bob: bob(f) }, [-2.6, 0.55, -29.3], { s: 1.35 }));
  }
  return out;
};
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const out = [];
  if (f >= 366 && f < 399) { const sc = 1 - smooth(ramp(f, 388, 399)) * 0.9; if (sc > 0.05) out.push(FX('q3', (p) => T.fxQuestion(p), [-1.5, 4.4, 2], 1.1 * sc)); }
  if (f >= 469 && f < 500) out.push(FX('ring4_' + (f - 469), (p) => T.fxRing(p, (f - 469) / 31), [10, 5.4, -34], 0.9));
  const W = worldAt(f);
  if (W.shield > 0.05) out.push(FX('sh6', (p) => T.fxShield(p), [-32.5, 3.4, -25], 1.0 * W.shield));
  if (f >= 932 && f < 1061) {
    const shrink = 1 - smooth(ramp(f, 1042, 1061));
    if (shrink > 0.05) {
      if (f < 973) out.push(FX('q8', (p) => T.fxQuestion(p), [-2.4, 4.6, 2], 1.1 * shrink));
      else if (f < 1012) out.push(FX('c8', (p) => T.fxComment(p), [-2.4, 4.6, 2], 1.15 * shrink));
      else out.push(FX('sh8', (p) => T.fxShare(p), [-2.4 + ramp(f, 1012, 1042) * 1.4, 4.6, 2], 1.0 * shrink));
    }
  }
  return out;
};
