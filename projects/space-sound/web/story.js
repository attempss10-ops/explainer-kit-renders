// Shot plan for "Why You Can't Hear Space" — @ExplainerMaan short #1.
// ONE continuous station-truss world (ISS-style truss along X, z = -12), no cuts:
// a single global camera key list travels airlock -> listener -> supernova wide
// -> "too big" -> sound-tube -> vacuum gap -> ship + bomb -> opening framing.
// Voice: Warm Pebble avocado_v2:chip speed 112 — DONE (voice.mp3, 31.94 s).
// *** REAL TIMINGS from work/words.json *** — 94 tokens, first word f4, last
// word ends f954; TOTAL = 958 frames (31.94 s). Loop-back camera return is
// folded into P10 (f939-957), ending on the exact opening framing.
export const FPS = 30, TOTAL = 958, DECK = 6;
export const SHOTS = [
  { id: 'scream', a: 0, b: 97, light: 'space' },       // P1 scream at airlock
  { id: 'hear', a: 98, b: 184, light: 'space' },       // P2 nobody hears, 3 ft away
  { id: 'question', a: 185, b: 306, light: 'space' },  // P3 loudest explosion, zero sound
  { id: 'wrongidea', a: 307, b: 471, light: 'space' }, // P4+P5 "too big, fades out"
  { id: 'wrong', a: 472, b: 507, light: 'space' },     // P6 "Wrong." head-fake snap
  { id: 'travels', a: 508, b: 585, light: 'space' },   // P7a sound doesn't travel alone
  { id: 'atoms', a: 586, b: 659, light: 'space' },     // P7b wave needs atoms to bump
  { id: 'vacuum', a: 660, b: 769, light: 'space' },    // P8+P9 vacuum: nothing to bump
  { id: 'bomb', a: 770, b: 925, light: 'space' },      // P10a detonate a nuclear bomb
  { id: 'flash', a: 926, b: 957, light: 'space' },     // P10b only the flash + loop-back
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// ---------- lights: one space light world (dark sky, hard sun, bright distance) ----------
export const LIGHTS = {
  space: { az: 140, el: 46, sky: '#8fa8d8', ground: '#3a3f52', hemi: 1.0, sun: '#fff4e0', sunI: 2.6, fog: '#0a1226', fogNear: 180, fogFar: 1400,
    skyTop: '#04081a', skyHor: '#1c3058', sat: 1.05, waterDeep: '#0a1226', waterShal: '#1c3058', glint: '#eaf2ff', vig: 0.18, shadowExt: 30,
    sunDisc: '#fff8e8', sunSize: 0.004 },
};
export const lightFor = (S, f) => ({ ...LIGHTS.space });

// ---------- one continuous camera path (arrivals 6-10 f before the key word) ----------
// Stations: A airlock x=-42 | B listener x=-30 | C supernova wide x=-14 |
// D "too big" x=+2 | E sound-tube x=+16 | F vacuum gap x=+28 | G ship+bomb x=+42.
// Camera stays south of the truss (z -7..+2), looking north at z=-12.
const OPEN = { pos: [-45.0, 2.4, -6.5], look: [-42, 1.7, -10.2], fov: 46 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 45, pos: [-44.5, 2.3, -7.0], look: [-42, 1.7, -10.2], fov: 44 },
  { f: 98, pos: [-39.0, 2.3, -6.8], look: [-41.5, 1.7, -10.2], fov: 46 },
  { f: 165, pos: [-39.5, 2.2, -7.2], look: [-41.5, 1.7, -10.2], fov: 44 },
  { f: 185, pos: [-30.0, 4.0, -2.0], look: [-24, 8, -60], fov: 55 },
  { f: 233, pos: [-32.0, 3.5, -4.0], look: [-24, 8, -90], fov: 52 },
  { f: 280, pos: [-31.0, 3.5, -4.5], look: [-24, 8, -90], fov: 51 },
  { f: 307, pos: [-8.0, 3.0, -3.0], look: [1.3, 1.7, -10.2], fov: 52 },
  { f: 386, pos: [-2.5, 2.3, -6.8], look: [1.3, 1.7, -10.2], fov: 44 },
  { f: 484, pos: [-1.5, 2.3, -7.2], look: [1.3, 1.7, -10.2], fov: 42 },
  { f: 500, pos: [-1.5, 2.3, -7.2], look: [1.3, 1.7, -10.2], fov: 42 }, // HOLD the Wrong snap; whip to the tube only in the f500-508 gap
  { f: 508, pos: [8.0, 2.6, -4.0], look: [14, 1.5, -12], fov: 50 },
  { f: 544, pos: [11.0, 2.4, -6.0], look: [15.5, 1.6, -12], fov: 50 },
  { f: 605, pos: [10.5, 2.3, -6.0], look: [15, 1.6, -11.8], fov: 50 },
  { f: 660, pos: [20.0, 2.4, -4.0], look: [26, 1.7, -11.5], fov: 50 },
  { f: 745, pos: [22.5, 2.4, -5.5], look: [28, 1.7, -10.5], fov: 48 },
  { f: 770, pos: [30.0, 3.0, -2.0], look: [41, 1.8, -11.5], fov: 56 },
  { f: 800, pos: [35.5, 2.6, -4.5], look: [41, 1.8, -11.5], fov: 50 }, // arrive at the bomb framing BEFORE the press (f798-820), hold through the shield
  { f: 919, pos: [35.0, 2.5, -4.0], look: [41, 1.8, -11.5], fov: 50 },
  { f: 939, pos: [20.0, 6.0, 2.0], look: [41, 2.0, -11], fov: 56 },
  { f: 947, pos: [12.0, 5.0, 1.0], look: [30, 2.0, -11.5], fov: 56 },
  { f: 957, ...OPEN },
];
export const camAt = (f) => {
  let c;
  if (f <= KEYS[0].f) c = { ...KEYS[0] };
  else if (f >= KEYS[KEYS.length - 1].f) c = { ...KEYS[KEYS.length - 1] };
  else for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  if (f < 98) return { focus: dist(C.pos, [-42, 1.7, -10.2]), cinf: 5 };
  if (f < 185) return { focus: dist(C.pos, [-41.5, 1.7, -10.2]), cinf: 5 };
  if (f < 307) return { focus: dist(C.pos, [-20, 30, -160]), cinf: 3 };
  if (f < 508) return { focus: dist(C.pos, [2, 1.7, -10.2]), cinf: 5 };
  if (f < 660) return { focus: dist(C.pos, [15, 1.6, -11.5]), cinf: 6 };
  if (f < 770) return { focus: dist(C.pos, [28, 1.7, -10.5]), cinf: 5 };
  if (f < 950) return { focus: dist(C.pos, [41, 1.8, -11.0]), cinf: 5 };
  return { focus: dist(C.pos, [-42, 1.7, -10.2]), cinf: 4 };
};

// ---------- world state (hero animation drivers; geometry lives in main.js) ----------
export const worldAt = (f) => {
  const novaK = f < 220 ? 0 : f < 251 ? ramp(f, 220, 251) : f < 300 ? 1 : f < 360 ? 1 - ramp(f, 300, 360) * 0.9 : 0.1;
  const flashK = f < 947 ? 0 : f < 952 ? ramp(f, 947, 952) : 1 - ramp(f, 952, 957);
  const waveK = f < 544 ? 0 : f < 660 ? ramp(f, 544, 660) : f < 690 ? 1 - ramp(f, 660, 690) : 0;
  return {
    scene: 'space', night: false, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
    novaK, flashK, waveK,
    flash: flashK * 0.55, // lens flash (applied in renderFrame)
    bombArmed: f >= 798 ? 1 : 0,
    debrisK: f < 947 ? 0 : Math.min(1, (f - 947) / 10),
  };
};

// ---------- cast (same base, told apart by suit accent stripe + position only) ----------
// White EMU suits; A = orange-red stripe, B = blue stripe. No caps (bubble helmets).
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const ASTRO_A = { jacket: '#f2f2ee', pants: '#e6e6e0', boots: '#cfcfc8', skin: '#f5c9a0', hair: '#241a14' };
const ASTRO_B = { jacket: '#f2f2ee', pants: '#e6e6e0', boots: '#cfcfc8', skin: '#e8b88a', hair: '#3b2a20' };
const STRIPE_A = '#e8622c', STRIPE_B = '#2c6fd0';
// Card design coords (600x1000, sole 975): head centre ~ (300, 326) — from
// rigHeadTop + headBlob geometry (RIG_LEGS 1.38, RIG_TORSO 1.08, HH ~220).
// Bubble radius 135 encloses the ~118-wide head. Chest ~y 520, waist ~y 660.
const HEAD = { x: 300, y: 326, r: 135 };
const drawHelmet = (p) => {
  p.ell(HEAD.x, HEAD.y, HEAD.r, HEAD.r, '#ffffff00', 5); // clear bubble rim (stroke only)
  p.stroke([[HEAD.x - 88, HEAD.y - 92], [HEAD.x - 40, HEAD.y - 118], [HEAD.x + 20, HEAD.y - 122]], 7, '#ffffffcc'); // glint arc
  p.ell(HEAD.x, HEAD.y + 108, 62, 16, '#d8d8d2', 4); // neck ring
};
const drawSuit = (p, stripe) => {
  p.poly([[232, 512], [368, 512], [368, 530], [232, 530]], stripe, 0); // accent stripe
  p.poly([[266, 548], [334, 548], [334, 592], [266, 592]], '#3a3f46', 4); // chest DCM box
  p.dot(282, 566, 4, '#7de3a8'); p.dot(300, 566, 4, '#ffd23c'); p.dot(318, 566, 4, '#ff5a3c');
  p.stroke([[306, 668], [318, 800], [300, 975]], 6, '#c8a03a'); // tether to the truss
  p.dot(300, 975, 7, '#c8a03a'); // tether carabiner at truss level
};
// One astronaut card: poseFront + helmet bubble + stripe/DCM/tether overlays.
// opts: { expr0, look, blink, seed, facing, headTilt, tilt, L, R, wv }
const astro = (p, T, outfit, stripe, o) => {
  T.poseFront(p, outfit, { expr0: o.expr0, look: o.look ?? 0, blink: o.blink ?? 0, seed: o.seed, facing: o.facing ?? 0,
    headTilt: o.headTilt ?? 0, tilt: o.tilt ?? 0, wv: o.wv ?? 0, L: o.L ?? 'hang', R: o.R ?? 'hang' });
  drawSuit(p, stripe);
  drawHelmet(p);
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';
  const bobA = 0.05 * Math.sin(f * 0.05), bobB = 0.05 * Math.sin(f * 0.05 + 2.1);

  // ---- astronaut A ----
  if (f < 185) { // P1-P2: screaming at the airlock, B 0.9 m away
    const screaming = f >= 12 && f < 80;
    out.push({ key: 'astroA' + (screaming ? 'scream' : f >= 80 ? 'nervous' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_A, STRIPE_A, { expr0: screaming ? 'shock' : (f >= 80 ? 'nervous' : 'neutral'),
        look: -0.3, blink: blinkAt(f, 7), seed: 7, facing: -1, headTilt: screaming ? -6 : 0,
        L: screaming ? 'up' : 'hang', R: screaming ? 'up' : 'hang' }),
      x: -42, y: 0.9 + bobA, z: -10.2, s: 0.9, tint, order: 3, ground: 0.1, blob: false });
  } else if (f < 307) { // P3: epic — A small, staring at the supernova
    out.push({ key: 'astroAepic' + (f >= 233 ? 'shock' : f >= 220 ? 'point' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_A, STRIPE_A, { expr0: f >= 233 ? 'shock' : 'nervous', look: -0.4, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: -8,
        L: f >= 220 ? 'point' : 'hang', R: 'hang' }),
      x: -30, y: 0.9 + bobA, z: -10.2, s: 0.9, tint, order: 3, ground: 0.1, blob: false });
  } else if (f < 508) { // P4-P6: "too big" then "Wrong." — A cuts in palm-out
    const wrong = f >= 484;
    out.push({ key: 'astroA' + (wrong ? 'wrong' : 'watch') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_A, STRIPE_A, { expr0: wrong ? 'stern' : 'smile', look: wrong ? 0.2 : -0.3, blink: blinkAt(f, 7), seed: 7, facing: 1,
        headTilt: wrong ? -3 : 0, L: 'hang', R: wrong ? 'push' : 'hang' }),
      x: 0.6, y: 0.9 + bobA, z: -10.2, s: 0.9, tint, order: 3, ground: 0.1, blob: false });
  } else if (f < 660) { // P7: at the sound-tube, pointing then tapping the glass
    const tapping = f >= 597;
    out.push({ key: 'astroAtube' + (tapping ? 'tap' : 'point') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_A, STRIPE_A, { expr0: tapping ? 'grin' : 'smile', look: 0.35, blink: blinkAt(f, 7), seed: 7, facing: 1,
        headTilt: 4, L: 'hang', R: tapping ? { kind: 'grab', t: [520, 480] } : 'point' }),
      x: 13.8, y: 0.9 + bobA, z: -10.4, s: 0.9, tint, order: 3, ground: 0.1, blob: false });
  } else if (f < 770) { // P8-P9: vacuum gap — reaching at a lone atom, closing on nothing
    const closing = f >= 745;
    out.push({ key: 'astroAvac' + (closing ? 'close' : 'reach') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_A, STRIPE_A, { expr0: closing ? 'pained' : 'smile', look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1,
        headTilt: 3, L: 'hang', R: closing ? { kind: 'grab', t: [520, 460] } : { kind: 'reach', t: [520, 460] } }),
      x: 26.5, y: 0.9 + bobA, z: -10.2, s: 0.9, tint, order: 3, ground: 0.1, blob: false });
  } else if (f < 949) { // P10: at the ship — shielding visor at the flash
    const shield = f >= 919;
    out.push({ key: 'astroAship' + (shield ? 'shield' : f >= 798 ? 'pained' : 'watch') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_A, STRIPE_A, { expr0: shield ? 'shock' : (f >= 798 ? 'pained' : 'nervous'), look: shield ? -0.3 : 0.3,
        blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: shield ? -4 : 0,
        L: shield ? 'cheek' : 'hang', R: shield ? 'cheek' : 'hang' }),
      x: 38.8, y: 0.9 + bobA, z: -11.2, s: 0.85, tint, order: 3, ground: 0.1, blob: false });
  } else { // loop-back hold: A back at the airlock (swap masked — camera turned away from the ship by f949, wash covers f947-952)
    out.push({ key: 'astroAloop' + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_A, STRIPE_A, { expr0: 'neutral', look: -0.3, blink: blinkAt(f, 7), seed: 7, facing: -1,
        headTilt: 0, L: 'hang', R: 'hang' }),
      x: -42, y: 0.9 + bobA, z: -10.2, s: 0.9, tint, order: 3, ground: 0.1, blob: false });
  }

  // ---- astronaut B ----
  if (f >= 98 && f < 185) { // P2: floats in, cups hand to helmet ear on "hear"
    const listening = f >= 156;
    out.push({ key: 'astroB' + (listening ? 'listen' : 'drift') + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_B, STRIPE_B, { expr0: listening ? 'smile' : 'neutral', look: listening ? -0.3 : 0.2, blink: blinkAt(f, 11), seed: 11, facing: -1,
        headTilt: listening ? 6 : 0, L: 'hang', R: listening ? 'cheek' : 'hang' }),
      x: -41.0, y: 0.9 + bobB, z: -10.0, s: 0.9, tint, order: 3, ground: 0.1, blob: false });
  } else if (f >= 185 && f < 307) { // P3: epic — B stares at the supernova
    out.push({ key: 'astroBepic' + (f >= 233 ? 'shock' : 'idle') + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_B, STRIPE_B, { expr0: f >= 233 ? 'shock' : 'nervous', look: -0.4, blink: blinkAt(f, 11), seed: 11, facing: 1, headTilt: -8,
        L: 'hang', R: 'hang' }),
      x: -28.5, y: 0.9 + bobB, z: -10.4, s: 0.85, tint, order: 3, ground: 0.1, blob: false });
  } else if (f >= 307 && f < 508) { // P4-P6: arms wide for "too big"
    const wide = f >= 380;
    out.push({ key: 'astroBbig' + (f >= 484 ? 'wrong' : wide ? 'wide' : 'idle') + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_B, STRIPE_B, { expr0: f >= 484 ? 'nervous' : (wide ? 'smile' : 'neutral'), look: -0.2, blink: blinkAt(f, 11), seed: 11, facing: 1,
        L: f >= 484 ? 'hang' : (wide ? 'holdUp' : 'hang'), R: f >= 484 ? 'hang' : (wide ? 'holdUp' : 'hang'), wv: f * 0.3 }),
      x: 2, y: 0.9 + bobB, z: -10.2, s: 0.9, tint, order: 3, ground: 0.1, blob: false });
  } else if (f >= 660 && f < 770) { // P8-P9: B watches from the gap's edge
    out.push({ key: 'astroBvac' + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_B, STRIPE_B, { expr0: 'nervous', look: -0.3, blink: blinkAt(f, 11), seed: 11, facing: -1, L: 'hang', R: 'hang' }),
      x: 29.5, y: 0.9 + bobB, z: -10.6, s: 0.85, tint, order: 3, ground: 0.1, blob: false });
  } else if (f >= 770) { // P10: B holds the detonator, presses on "detonate", shields at flash
    const pressing = f >= 790 && f < 820, shield = f >= 919;
    out.push({ key: 'astroBbomb' + (shield ? 'shield' : pressing ? 'press' : 'hold') + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: (p) => astro(p, T, ASTRO_B, STRIPE_B, { expr0: shield ? 'shock' : pressing ? 'pained' : 'stern', look: shield ? -0.3 : 0.3,
        blink: blinkAt(f, 11), seed: 11, facing: 1, headTilt: shield ? -4 : 2,
        L: shield ? 'cheek' : { kind: 'hold', prop: 'phone', s: 1.4 },
        R: shield ? 'cheek' : pressing ? { kind: 'grab', t: [228, 618] } : { kind: 'reach', t: [250, 640] } }),
      x: 41.5, y: 0.9 + bobB, z: -10.6, s: 0.9, tint, order: 3, ground: 0.1, blob: false });
  }
  return out;
};

// ---------- 2D effects: sound rings that die, never travel ----------
// Rings are camera-facing cards; a ring that fades without reaching the other
// astronaut IS the explanation. No rings at all during the supernova (P3).
const ringPts = (cx, cy, r, n = 28) => {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return pts;
};
export const fxAt = (f, T) => {
  const out = [];
  // P1: scream rings leave A's helmet and die within ~1 m (f16-88)
  if (f >= 16 && f < 88) {
    for (let i = 0; i < 2; i++) {
      const ph = clamp((f - 16 - i * 20) / 40, 0, 1);
      if (ph <= 0 || ph >= 1) continue;
      const r = 40 + ph * 220, a = 0.95 * (1 - ph);
      out.push({ key: 'ring1_' + i + q(ph, 2), draw: (p) => { p.stroke(ringPts(300, 679, r), 10, '#9fd4ff'); },
        x: -42, y: 1.0, z: -10.2, s: 1.8, blob: false, shadow: false, alpha: a, order: 5 });
    }
  }
  // P4: the WRONG idea — rings shrink and fade between the astronauts (f386-484)
  if (f >= 386 && f < 484) {
    const ph = (f - 386) / 98;
    const r = 150 * (1 - ph * 0.8), a = 0.7 * (1 - ph);
    out.push({ key: 'ringWrong' + q(ph, 2), draw: (p) => { p.stroke(ringPts(300, 500, r), 12, '#e8321e'); },
      x: 0.7, y: 1.0, z: -10.2, s: 1.0, blob: false, shadow: false, alpha: a, order: 2 });
  }
  // P5: rings vanish on "Wrong." — nothing drawn; the snap is the point.
  // P8: the last ring dies mid-gap (f720-769)
  if (f >= 720 && f < 769) {
    const ph = (f - 720) / 49;
    const r = 60 + ph * 160, a = 0.85 * (1 - ph);
    out.push({ key: 'ringDie' + q(ph, 2), draw: (p) => { p.stroke(ringPts(300, 500, r), 10, '#9fd4ff'); },
      x: 24, y: 1.0, z: -10.5, s: 1.4, blob: false, shadow: false, alpha: a, order: 5 });
  }
  return out;
};
