// ======================================================================================
// "Why Escalator Brushes Aren't for Cleaning Your Shoes" — @ExplainerMaan short.
// ONE continuous world: modern city street (world_city) + freestanding mall escalator
// on the north sidewalk (world_escalator). No cuts, no inserts: one camera path keyed
// to the real voiceover timings, loop-back = final key equals the opening key.
// Voice: Warm Pebble avocado_v2:chip speed 112 — DONE (voice.mp3, 60.478667 s).
// *** REAL TIMINGS from work/words.json *** — 178 words, TOTAL = 1815 frames (60.5 s).
// Script built VERBATIM (user: "Build as written", 2026-12-10 18:02 IST).
// Beats: Stakes f0-255 | Big Question f267-512 | Head Fake f521-1014 | Turn f1029-1281
//        | Re-hook f1292-1525 | Payoff + loop-back f1537-1814.
// ======================================================================================
import { M, CAM, ramp, clamp, lerp, lerp3, camFromKeys, blinkAt } from './motion.js';
import { ESC, loopPos, heroDist, heroPos } from './world_escalator.js';

export const FPS = 30, TOTAL = 1815;
export const WORLD = ['city', 'escalator'];
export const WORLD_OPTS = { city: { seed: 7, length: 220, traffic: 14, walkers: 24 }, escalator: {} };
export const shotAt = (f) => ({ id: f >= 600 && f < 1015 ? 'truss' : 'street', light: f >= 600 && f < 1015 ? 'truss' : 'day' });
export const smooth = M.smooth;

let KIT = null; export const init = (K) => { KIT = K; };

// ---------------------------------------------------------------- lights: day street <-> dark truss interior
const DAY = { az: 120, el: 52, sky: '#cfe0f5', ground: '#9a9588', hemi: 1.25, sun: '#fff3df', sunI: 2.6, fog: '#d6e4f4', fogNear: 90, fogFar: 540, skyTop: '#4b8bd8', skyHor: '#cfe3f6', sat: 1.12, vig: 0.2, shadowExt: 38 };
const TRUSS = { az: 120, el: 25, sky: '#5a6a7a', ground: '#3a3d42', hemi: 0.95, sun: '#cfe0f0', sunI: 1.6, fog: '#7a8894', fogNear: 6, fogFar: 55, skyTop: '#2e3e4e', skyHor: '#7a8894', sat: 1.0, vig: 0.3, shadowExt: 12 };
const hexLerp = (a, b, t) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, t)), g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, t)), bl = Math.round(lerp(pa & 255, pb & 255, t)); return '#' + ((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0'); };
export const lightFor = (S, f) => {
  const u = clamp(ramp(f, 560, 620) - ramp(f, 1000, 1060), 0, 1), out = {};
  for (const k of Object.keys(DAY)) out[k] = typeof DAY[k] === 'string' && DAY[k].startsWith('#') ? hexLerp(DAY[k], TRUSS[k], u) : lerp(DAY[k], TRUSS[k], u);
  return out;
};
export const worldAt = (f) => ({ traffic: 1, pedestrians: 1 });

// ---------------------------------------------------------------- one continuous camera path (arrivals 6-10 f before the key word)
const OPEN = { pos: [-25, 18, 2], look: [8, 3, -8.3], fov: 54 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 120, pos: [-8, 6, -3], look: [2.6, 1.0, -7.6], fov: 46, arc: 6, lift: 2 },
  { f: 260, pos: [0.5, 2.4, -4.5], look: [2.6, 1.0, -7.6], fov: 44, arc: 1.5, lift: 0.3 },
  { f: 420, pos: [2.5, 2.2, -4.2], look: [2.5, 1.0, -7.9], fov: 44 },
  { f: 512, pos: [4.5, 2.6, -4.0], look: [2.2, 1.0, -8.0], fov: 42, arc: 1, lift: 0.4 },
  // macro: frame the CHAIN run on the incline + the step edge + the gap — the return
  // sprocket sits below floor level inside the truss pit and is not visible from outside
  // (realistic), so the chain and the top drive gear carry the mechanism; the work light
  // follows the hero's step and keeps the chain lit
  { f: 600, pos: [3.6, 1.0, -5.6], look: [3.6, 0.6, -7.8], fov: 32, arc: -1.5, lift: 0.2 },
  { f: 716, pos: [4.6, 1.5, -5.6], look: [4.6, 1.1, -7.8], fov: 32 },
  // tracking: look = hero chest (tread + 1.0) — f900 tread (7.04,2.68), f1014 (8.69,3.63), f1171 (10.95,4.94), f1317 (13.06,6.16), f1469 top flat (15.25,7.35)
  { f: 900, pos: [5.6, 3.6, -4.8], look: [7.2, 3.7, -8.1], fov: 40, arc: 1.5, lift: 0.8 },
  { f: 1014, pos: [7.0, 4.4, -5.0], look: [8.9, 4.6, -8.1], fov: 40 },
  { f: 1171, pos: [9.4, 5.8, -4.8], look: [11.2, 5.9, -8.1], fov: 36, arc: 1, lift: 0.5 },
  { f: 1317, pos: [11.6, 7.0, -5.0], look: [13.3, 7.1, -8.1], fov: 34 },
  { f: 1469, pos: [15.5, 8.8, -3.5], look: [15.4, 8.3, -8.3], fov: 40, arc: 1, lift: 0.4 }, // camera FAR south (z -3.5, ~5 m) and above the deck glass — 9:16 horizontal fov is only ~23 deg, so the look must track the hero's x exactly
  { f: 1500, pos: [17.6, 8.8, -3.5], look: [17.6, 8.2, -8.3], fov: 40 },
  { f: 1567, pos: [19.5, 8.8, -3.8], look: [17.6, 8.2, -8.3], fov: 42 },
  { f: 1659, pos: [8, 10, -2], look: [15, 7.5, -8.3], fov: 48, arc: -4, lift: 3 },
  { f: 1814, ...OPEN, arc: -6, lift: 4 },
];
export const camAt = (f) => camFromKeys(KEYS, f, { creep: 0 });
export const dofAt = (f) => { const C = camAt(f); return { focus: Math.hypot(C.pos[0] - C.look[0], C.pos[1] - C.look[1], C.pos[2] - C.look[2]), cinf: f >= 600 && f < 1015 ? 3 : 5 }; };

// ---------------------------------------------------------------- hero
const CH = {}; const mk = (T, k, o, seed, over) => CH[k] || (CH[k] = T.makeChar(o, seed, 'adult', over || {}));
const HERO_OVER = { jacket: '#222831', cap: '#222831', pants: '#2d3340', boots: '#f0f0f0', hair: '#1c1c1c' }; // black hoodie + cap, white sneakers (stylish streetwear)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
// char-local [r, y, f] -> world, for a root at `root` with heading `h`
const wldFrom = (root, h, loc) => { const F = [Math.sin(h), 0, Math.cos(h)], Rt = [-Math.cos(h), 0, Math.sin(h)]; return [root[0] + Rt[0] * loc[0] + F[0] * loc[2], root[1] + loc[1], root[2] + Rt[2] * loc[0] + F[2] * loc[2]]; };

// baseline states (performance.json §7.7 rows): [fromFrame, situation, intensity]
const BASE = [
  [0, 'smug', 1], [127, 'doubt', 1], [267, 'curiosity', 1], [380, 'smug', 1],
  [537, 'concentration', 1], [706, 'fear', 2], [912, 'fear', 2], [1001, 'surprise', 3],
  [1050, 'doubt', 1], [1169, 'curiosity', 1], [1238, 'realisation', 2], [1329, 'surprise', 3],
  [1469, 'relief', 2], [1567, 'authority', 1], [1772, 'smug', 1],
];
const moodAt = (T, f) => {
  let i = 0; while (i < BASE.length - 1 && f >= BASE[i + 1][0]) i++;
  const m0 = T.bodyMood(BASE[i][1], BASE[i][2]);
  const nb = BASE[i + 1];
  if (!nb) return m0;
  const u = smooth(ramp(f, nb[0] - 6, nb[0] + 6)); // 12 f blend across the boundary
  if (u <= 0) return m0;
  const m1 = T.bodyMood(nb[1], nb[2]);
  const bl = (a, b) => ({ pitch: lerp(a.pitch || 0, b.pitch || 0, u), roll: lerp(a.roll || 0, b.roll || 0, u) });
  return { expr: u < 0.5 ? m0.expr : m1.expr, trunk: bl(m0.trunk, m1.trunk), headRel: bl(m0.headRel, m1.headRel) };
};

// hero root position / heading by phase
const heroRoot = (f) => {
  const t = f / 30;
  if (f < 300) { // at the bottom landing, pressed against the near skirt, rubbing his shoe
    // faces the camera (south-west): smug direct address for the hook, RIGHT foot on the
    // bristles (right foot lands at z -7.75, on the strip); head turns to the shoe f120+
    const rub = f >= 30 && f <= 260 ? 0.05 * Math.sin(t * 9) : 0;
    return { pos: [2.6 + rub, 0.15, -7.68], heading: -0.63, lean: 0, gen: { kind: 'stand' } };
  }
  if (f < 470) { // walks to the comb
    const u = smooth(ramp(f, 300, 470)), p = lerp3([2.6, 0.15, -7.68], [2.3, 0.15, -8.0], u);
    return { pos: p, heading: lerp(-0.63, Math.PI / 2, u), lean: 0, gen: { kind: 'gait', gait: 'walk', phase: (0.9 * u) / (2 * 0.58) } };
  }
  if (f < 560) { // steps onto the first step
    const u = smooth(ramp(f, 470, 560)), p = lerp3([2.3, 0.15, -8.0], [2.0, 0.35, -7.95], u);
    return { pos: p, heading: Math.PI / 2, lean: 0.06, gen: { kind: 'stand' } };
  }
  if (f < 1460) { // riding: feet exactly on his step; foot pulls to centre on "pull" f1469
    const hp = heroPos(f);
    const z = -7.95 + (-8.3 - -7.95) * smooth(ramp(f, 1469, 1511));
    const rub = f >= 560 && f <= 700 ? 0.04 * Math.sin(t * 9) : 0; // shoe still rubbing on the bristles
    return { pos: [hp.x + rub, hp.y, z], heading: Math.PI / 2, lean: 0.04, gen: { kind: 'stand' } };
  }
  if (f < 1500) { // steps off onto the deck
    const u = smooth(ramp(f, 1460, 1500)), p = lerp3([16.1, 7.35, -8.3], [17.6, 7.15, -8.3], u);
    return { pos: p, heading: Math.PI / 2, lean: 0, gen: { kind: 'gait', gait: 'walk', phase: (1.5 * u) / (2 * 0.58) } };
  }
  return { pos: [17.6, 7.15, -8.3], heading: -0.8, lean: 0, gen: { kind: 'stand' } }; // on the deck, facing the escalator + camera
};

const lookAt = (f, root, hp) => {
  const shoe = [root.pos[0] - 0.09, root.pos[1] + 0.05, -7.75]; // his right foot on the bristles
  if (f < 120) return null;                                   // smug direct address to camera
  if (f < 267) return shoe;                                  // watches his shoe while rubbing
  if (f < 420) return [6, 2.5, -8.3];                     // the riders ahead
  if (f < 531) return shoe;
  if (f < 700) return [hp.x, hp.y, -7.8];                 // the step edge
  if (f < 900) return [hp.x, hp.y - 0.1, -7.78];          // the gap
  if (f < 1001) return [hp.x + 0.05, hp.y - 0.05, -7.9];  // the lace
  if (f < 1169) return [hp.x, hp.y + 0.05, -7.78];        // the bristles
  if (f < 1329) return [hp.x, hp.y + 0.1, -7.78];
  if (f < 1360) return [hp.x, hp.y + 0.1, -7.85];         // the ankle (flinch)
  if (f < 1463) return [hp.x, hp.y + 0.05, -7.78];
  if (f < 1537) return [hp.x, hp.y, -8.3];                // centre of the step
  if (f < 1684) return [15, 7, -8.3];                     // the escalator
  if (f < 1770) return [16.1, 6.85, -8.3];                // the drive gear
  if (f < 1782) return null;                              // look at the camera (12 f, brow flash)
  return [15, 7, -8.3];
};

export const actorsAt = (f, T, ctx) => {
  const H = mk(T, 'hero', 'hoodie', 3, HERO_OVER), t = f / 30, root = heroRoot(f), hp = heroPos(f);
  const mood = moodAt(T, f), lk = lookAt(f, root, hp);
  const cam = ctx.cam;
  // arms: right hand on the south handrail while riding; left hand free for gestures
  let arms = { R: 'rest', L: 'rest' };
  if (f < 300) arms = { R: 'hips', L: 'rest' }; // smug, hand on hip while rubbing
  else if (f >= 470 && f < 1500) {
    // handrail height follows the rail: newel (0.95) at the bottom, then nose line + 1.06
    const railY = root.pos[0] < 3.0 ? 0.95 + (root.pos[0] - 2.0) * 0.46 : root.pos[1] + 1.06;
    arms = { R: { wld: [root.pos[0] + 0.05, railY, -7.78], grip: 'wrap', palm: 'in' }, L: 'rest' };
  }
  if (f >= 1001 && f < 1020) arms = { ...arms, L: 'mouth' };              // startled hand to mouth
  if (f >= 1490 && f < 1510) arms = { ...arms, L: 'forehead' };           // relief: wipe brow
  if (f >= 1567 && f < 1684) arms = { R: 'point', L: 'rest' };            // present the escalator
  if (f >= 1684 && f < 1712) arms = { R: 'point', L: 'rest' };            // point at the gears
  if (f >= 1712 && f < 1770) arms = { R: { wld: wldFrom(root.pos, root.heading, [0.3, 1.25, 0.35]), grip: 'open', palm: 'front' }, L: 'rest' }; // palm-out "step away"
  if (f >= 1780) arms = { R: 'shrug', L: 'shrug' };                      // "Did you think they were for cleaning?"
  // point direction: toward the escalator / gears (char-local)
  let pointDir = null;
  if (f >= 1567 && f < 1770) {
    const tgt = f < 1684 ? [15, 7, -8.3] : [16.1, 6.85, -8.3];
    const d = sub(tgt, root.pos), F = [Math.sin(root.heading), 0, Math.cos(root.heading)], Rt = [-Math.cos(root.heading), 0, Math.sin(root.heading)];
    const loc = [d[0] * Rt[0] + d[2] * Rt[2], d[1], d[0] * F[0] + d[2] * F[2]], L = Math.hypot(loc[0], loc[1], loc[2]) || 1;
    pointDir = [loc[0] / L, loc[1] / L, loc[2] / L];
  }
  const look = lk === null ? cam : lk;
  const a = T.actorOf(H, {
    pos: root.pos, heading: root.heading, t, gen: root.gen, expr: mood.expr,
    trunk: mood.trunk, headRel: mood.headRel, arms, look, lookAmt: 0.75,
    blink: blinkAt(f, 3), tilt: 0, pointDir,
  }, ctx);
  return [a];
};

// ---------------------------------------------------------------- crowd: a stream of riders boarding the escalator
const RIDERS = [
  { tb: 0, outfit: 'casual', seed: 11, z: -7.95, expr: 'smug' },
  { tb: 7, outfit: 'suit', seed: 17, z: -8.3, expr: 'neutral' },
  { tb: 14, outfit: 'dress', seed: 23, z: -8.65, expr: 'neutral' },
  { tb: 21, outfit: 'worker', seed: 29, z: -7.95, expr: 'smug' },
  { tb: 28, outfit: 'hoodie', seed: 31, z: -8.3, expr: 'neutral' },
  { tb: 35, outfit: 'elder', seed: 37, z: -8.65, expr: 'neutral' },
];
export const crowdAt = (f, ctx) => {
  const t = f / 30, out = [];
  for (const r of RIDERS) {
    const s = 0.5 * (t - r.tb);
    if (s < 0) continue;
    if (s < 16) { // riding: standing on a step, leaning toward the bristles if smug
      const p = loopPos(s);
      out.push({ pos: [p.x, p.y, r.z], heading: Math.PI / 2 + (r.expr === 'smug' ? 0.18 : 0), gait: 'stand', outfit: r.outfit, seed: r.seed, expr: r.expr, look: r.expr === 'smug' ? [p.x, p.y + 0.1, -7.78] : undefined, lookAmt: 0.6 });
    } else { // stepped off: walks along the deck and out
      const wt = (t - r.tb) - 32, x = 16.1 + 1.3 * wt;
      if (x > 27 || wt < 0) continue;
      out.push({ pos: [x, 7.15, r.z], heading: Math.PI / 2, gait: 'walk', dist: 1.3 * wt, outfit: r.outfit, seed: r.seed, expr: 'neutral' });
    }
  }
  return out;
};
