// Shot plan for "The Deadliest Mistake at Pompeii" — @ExplainerMaan short #3.
// ONE continuous Roman street world, no cuts: a single global camera key list
// travels west street -> domus A (roof shield) -> domus B (collapse) -> forum
// (surge) -> frozen casts -> opening framing. Vesuvius cone far north-west,
// the open sea a bright band at the far west end.
// Voice: Warm Pebble avocado_v2:chip speed 112, 33.66 s, 92 words.
// *** REAL TIMINGS *** — re-keyed 2026-12-09 from work/words.json
// (silence-align; voice.mp3 33.657 s). TOTAL = 1010 frames (33.67 s).
// Word-onset frame = round(word start s * 30). Phrase spans (sentences):
// P1 f0-88 | P2 f97-237 | P3 f253-363 | P4 f383-497 | P5 f512-531 |
// P6 f546-718 | P7 f722-881 | P8 f899-932 | P9 f940-1003.
// STAGING NOTE: P6's sentence runs to f718 but its staging splits — the
// collapse plays at domus B (f546-649) and the "stayed outside / hit"
// beat moves to the forum at f650, 8 f before "stayed" (f658), because
// "stayed" (f658) and "hit" (f678) fall inside sentence 6's span.
// Loop-back: camera returns to the exact opening framing in the last
// ~19 frames (f991-1009); f1009 must be byte-identical to f0.
// Staged EXACTLY as written (user order 2026-12-09 17:55): the surge line
// ("people who stayed outside were hit by...") is staged as written; the
// research flag (surge killed people inside too) is in REFERENCE_RESEARCH.md
// §0 and changes NO wording.
export const FPS = 30, TOTAL = 1010, DECK = 6;
export const SHOTS = [
  { id: 'erupt', a: 0, b: 96, light: 'day' },      // P1 eruption + crowd runs
  { id: 'houses', a: 97, b: 252, light: 'day' },   // P2 houses vs open sea
  { id: 'question', a: 253, b: 382, light: 'day' }, // P3 why trap themselves?
  { id: 'roofs', a: 383, b: 511, light: 'day' },    // P4 roofs shield from ash/rocks
  { id: 'mistake', a: 512, b: 545, light: 'day' },  // P5 "Big mistake." snap
  { id: 'collapse', a: 546, b: 649, light: 'ash' }, // P6 ash piles, roofs collapse (domus B)
  { id: 'outside', a: 650, b: 721, light: 'ash' },  // P6 tail: people outside brace (forum)
  { id: 'surge', a: 722, b: 939, light: 'surge' },  // P7 wall of superheated gas
  { id: 'frozen', a: 940, b: 1009, light: 'still' }, // P8 "In less than a second," + P9 frozen + loop-back
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const hexLerp = (c1, c2, t) => {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const A = p(c1), B = p(c2);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('');
};

// ---------- lights: day -> ash-grey -> surge-orange -> ash-still -> day (blends only) ----------
export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 55, fogFar: 720,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 40 },
  ash: { az: 140, el: 38, sky: '#9a94a0', ground: '#6e6a66', hemi: 0.95, sun: '#e8c8a0', sunI: 1.6, fog: '#a8a4ac', fogNear: 45, fogFar: 480,
    skyTop: '#5a5a68', skyHor: '#b0a8a0', sat: 0.95, waterDeep: '#3a5a6c', waterShal: '#5a7a8c', glint: '#d8e0e8', vig: 0.26, shadowExt: 36 },
  surge: { az: 300, el: 30, sky: '#8a7a6a', ground: '#6a6058', hemi: 0.95, sun: '#ff9a50', sunI: 1.8, fog: '#9a8474', fogNear: 30, fogFar: 300,
    skyTop: '#4a3a34', skyHor: '#a8845e', sat: 0.95, waterDeep: '#3a4a58', waterShal: '#5a6a74', glint: '#e8c8a0', vig: 0.22, shadowExt: 34 },
  still: { az: 140, el: 42, sky: '#a8a8ac', ground: '#7a7672', hemi: 1.0, sun: '#e8e0d0', sunI: 1.5, fog: '#b4b0ae', fogNear: 50, fogFar: 520,
    skyTop: '#6a6e78', skyHor: '#c0bcb8', sat: 0.9, waterDeep: '#3a5a6c', waterShal: '#6a8a9c', glint: '#e8ecf0', vig: 0.24, shadowExt: 36 },
};
const blendL = (A, B, t) => {
  const L = {};
  for (const k of Object.keys(A)) {
    if (typeof A[k] === 'string' && A[k].startsWith('#')) L[k] = hexLerp(A[k], B[k] || A[k], t);
    else if (typeof A[k] === 'number') L[k] = lerp(A[k], B[k] ?? A[k], t);
    else L[k] = A[k];
  }
  return L;
};
export const lightFor = (S, f) => {
  if (f < 512) return { ...LIGHTS.day };
  if (f < 590) return blendL(LIGHTS.day, LIGHTS.ash, smooth(ramp(f, 512, 590)));
  if (f < 722) return { ...LIGHTS.ash };
  if (f < 800) return blendL(LIGHTS.ash, LIGHTS.surge, smooth(ramp(f, 722, 800)));
  if (f < 940) return { ...LIGHTS.surge };
  if (f < 980) return blendL(LIGHTS.surge, LIGHTS.still, smooth(ramp(f, 940, 980)));
  if (f < 991) return { ...LIGHTS.still };
  return blendL(LIGHTS.still, LIGHTS.day, smooth(ramp(f, 991, 1009))); // loop-back restores day
};

// ---------- one continuous camera path (hold key at each phrase end; travel only between phrases) ----------
// Stations (x along the street, all cards at z=-12.5 on the north strip):
// -58 west street (P1-P3) | -40 domus A (P4-P5) | -18 domus B collapse (P6) |
// +8 forum street (P7) | +30 forum/surge (P8-P9) | loop-back west to OPEN.
const OPEN = { pos: [-46, 2.8, -4], look: [-57, 2.6, -11.5], fov: 50 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 88, pos: [-45.5, 2.8, -4.2], look: [-57, 2.6, -11.5], fov: 50 }, // hold through P1
  { f: 168, pos: [-48, 2.8, -5], look: [-53, 2.2, -10.5], fov: 48 }, // P2 arrival (houses f175, sea f231)
  { f: 237, pos: [-48, 2.8, -5], look: [-53, 2.2, -10.5], fov: 48 }, // hold through P2
  { f: 262, pos: [-47, 2.6, -4], look: [-58, 3.2, -11.5], fov: 50 }, // P3 arrival: look WEST down the street (the column shows above the vanishing point) with a raised look so the column is in frame; the hero stays on the look axis (trap f276 lands as the camera settles; "exploding" f347 in the settled framing)
  { f: 363, pos: [-47, 2.6, -4], look: [-58, 3.2, -11.5], fov: 50 }, // hold through P3
  { f: 408, pos: [-36, 2.8, -6], look: [-40, 2.4, -11.8], fov: 46 }, // P4 arrival (roofs f414)
  { f: 497, pos: [-36, 2.8, -6], look: [-40, 2.4, -11.8], fov: 46 }, // hold through P4
  { f: 516, pos: [-37, 2.6, -7], look: [-40, 2.2, -11.5], fov: 42 }, // P5 snap push-in on "Big" (f513)
  { f: 531, pos: [-37, 2.6, -7], look: [-40, 2.2, -11.5], fov: 42 }, // hold through P5
  { f: 551, pos: [-12, 3.0, -4.5], look: [-18, 2.2, -12.5], fov: 48 }, // P6 arrival, 6 f before "piled" (f557)
  { f: 630, pos: [-12, 3.0, -4.5], look: [-18, 2.2, -12.5], fov: 48 }, // hold through the collapse (f597) + dust
  { f: 650, pos: [13, 3.2, -4], look: [8.5, 2.4, -11], fov: 50 }, // forum arrival, 8 f before "stayed" (f658)
  { f: 721, pos: [13, 3.2, -4], look: [8.5, 2.4, -11], fov: 50 }, // hold through the P6 tail ("even worse:" f718)
  { f: 728, pos: [24, 3.2, -4], look: [30, 2.5, -12], fov: 52 }, // surge whip arrival, 4 f before "wall" (f732)
  { f: 932, pos: [24, 3.2, -4], look: [30, 2.5, -12], fov: 52 }, // hold through P8
  { f: 960, pos: [23, 3.0, -5], look: [30, 1.0, -11.5], fov: 50 }, // P9 drift down to the casts (closer, so the casts read)
  { f: 991, pos: [23, 3.0, -5], look: [30, 1.0, -11.5], fov: 50 }, // hold on the casts ("froze" f980)
  { f: 1009, ...OPEN }, // loop-back return to the exact opening framing (last 18 f)
];
export const camAt = (f) => {
  let c;
  if (f <= KEYS[0].f) c = { ...KEYS[0] };
  else if (f >= KEYS[KEYS.length - 1].f) c = { ...KEYS[KEYS.length - 1] };
  else for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  // Hold drift + idle sway (QC fix 2026-12-09): the four static holds
  // (P2 tail, P3, P4, surge wash) rendered pixel-identical frames for 15+
  // frames — 9 ffmpeg freeze spans, 188 zero-diff frames in the first full
  // render, while #1 space had 0 spans and 0 zero-diff frames. A slow
  // 3.5 cm camera float (plus a small head/torso sway on the actors, see
  // swayAt in actorsAt) keeps the frame alive without reading as shake.
  // Gated to the holds only: the envelope is exactly 0 elsewhere, so
  // already-rendered frames outside the windows are pixel-identical to
  // before and the f1009 loop-back frame stays byte-identical to f0.
  const d = driftAt(f);
  c.pos = [c.pos[0] + d[0], c.pos[1] + d[1], c.pos[2] + d[2]];
  return c;
};

// ---- hold windows shared by the camera drift and the actor sway ----
const HOLD_W = [[185, 245], [255, 370], [400, 505], [850, 925]];
const holdAmp = (f) => {
  let a = 0;
  for (const [x, y] of HOLD_W) if (f >= x && f <= y) a = Math.max(a, smooth(Math.min((f - x) / 15, (y - f) / 15, 1)));
  return a;
};
const driftAt = (f) => {
  // The wash window gets a 1.8x boost: the engulfed frame is a near-uniform
  // brown field, so the base 5 cm float only lifts its frame-to-frame mean
  // diff to ~0.22, under ffmpeg's freeze threshold. A 9 cm slow float
  // there has no fixed reference to read as shake against.
  const wash = (f >= 850 && f < 925) ? 1.8 : 1;
  const a = holdAmp(f) * 0.05 * wash; // metres, ~5 cm max (~9 cm in the wash)
  return [a * Math.sin(f * 0.13), a * 0.6 * Math.sin(f * 0.17 + 1.3), a * Math.cos(f * 0.11 + 0.6)];
};
const swayAt = (f, seed) => holdAmp(f) * (Math.sin(f * 0.11 + seed * 1.7) + 0.5 * Math.sin(f * 0.29 + seed * 2.3));

// ---------- lens ----------
// NOTE: the loop-back (f>=991) returns to the OPEN framing, so it MUST use the
// opening focus — the forum focus at f1009 blurred the whole loop-back frame.
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  if (f >= 991) return { focus: dist(C.pos, [-57, 2.6, -11.5]), cinf: 5 };
  if (f >= 940) return { focus: dist(C.pos, [30, 0.8, -11.5]), cinf: 4 }; // casts (sharper: the still light is low-contrast, so a wide blur circle washes everything out)
  if (f < 253) return { focus: dist(C.pos, [-57, 2.6, -11.5]), cinf: 5 };
  if (f < 383) return { focus: dist(C.pos, [-54, 2.2, -10.2]), cinf: 5 };
  if (f < 546) return { focus: dist(C.pos, [-40, 2.2, -11.5]), cinf: 5 };
  if (f < 650) return { focus: dist(C.pos, [-18, 2.2, -11]), cinf: 5 };
  if (f < 722) return { focus: dist(C.pos, [8.5, 2.4, -11]), cinf: 5 };
  return { focus: dist(C.pos, [30, 1.8, -12]), cinf: 5 };
};

// ---------- world state (hero animation drivers; geometry lives in main.js) ----------
export const worldAt = (f) => ({
  scene: 'pompeii', night: false, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
  eruptK: f < 40 ? 0 : f < 70 ? ramp(f, 40, 70) : f < 991 ? 1 : 1 - ramp(f, 991, 1005), // column grows on "erupted" (f40), shrinks away on the loop-back return (masked by the westward travel)
  ashK: f < 546 ? 0 : f < 620 ? ramp(f, 546, 620) : 1,          // grey drift grows on the roofs
  collapseK: f < 590 ? 0 : f < 605 ? ramp(f, 590, 605) : 1,    // domus B roof caves on "collapsed" (f597)
  surgeK: f < 728 ? 0 : f < 850 ? ramp(f, 728, 850) : f < 940 ? 1 : f < 1005 ? 1 - ramp(f, 940, 1005) : 0, // surge wall advances on "wall" (f732), engulfs by "hurricane" (f854), then recedes as the surge passes so P9 shows the ash-grey still street (casts) — back to 0 by f1005 so the f1009 loop-back frame stays byte-identical to f0
  freezeK: f < 968 ? 0 : f < 986 ? ramp(f, 968, 986) : 1,      // plaster casts revealed on "froze" (f980)
  ashFall: f < 70 ? 0 : f < 210 ? ramp(f, 70, 210) : f < 899 ? 1 : f < 940 ? 1.4 : 0.15, // pumice rain, heaviest in the surge, then still
});

// ---------- cast (same base, told apart by tunic colour + hair/cap only) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const HERO = { jacket: '#a83226', pants: '#e8dcc0', boots: '#5a3a24', skin: '#f5c9a0', hair: '#241a14' };
const WIFE = { jacket: '#3f6fb5', pants: '#d8cbb0', boots: '#5a3a24', skin: '#ecd0b6', hair: '#3b2a20' };
const ELDER = { jacket: '#7a6a4a', pants: '#c9b896', boots: '#4a3426', skin: '#e8c39a', hair: '#8a8a8a' };
const CHILD = { jacket: '#3f7a4a', pants: '#d8cbb0', boots: '#5a3a24', skin: '#ffe2c2', hair: '#5a3b2a', build: 'kid' };
const TOWNS = [HERO, WIFE, ELDER, CHILD, { jacket: '#c96a2c', pants: '#2a3440', boots: '#20262e', skin: '#c99067', hair: '#1e1714' },
  { jacket: '#8c3b4a', pants: '#3b3f52', boots: '#4a3426', skin: '#ecd0b6', hair: '#3b2a20' }];

// ---------- small custom card drawings (design space 600x1000) ----------
const drawCast = (p, kind) => { // a plaster cast: matte white reclining figure, pose reads the last gesture
  const W = '#e8e4da', G = '#6a6458'; // dark grey pose lines (the pale grey washed out to nothing at 11 m in the flat still light)
  p.ell(300, 930, 240, 22, '#00000040', 0); // contact shadow on the ash
  if (kind === 'curl') { // curled on its side, one arm over the face, knees drawn up
    p.ell(300, 830, 200, 62, W, 4); // torso, curled
    p.ell(160, 800, 52, 46, W, 4); // head
    p.stroke([[120, 790], [150, 760], [185, 770]], 6, G); // arm across the face
    p.ell(430, 860, 90, 48, W, 4); // drawn-up knees
    p.stroke([[240, 870], [320, 885], [420, 875]], 5, G); // drapery fold
    p.stroke([[200, 800], [280, 810], [360, 800]], 4, G); // tunic fold
  } else if (kind === 'reach') { // face-down, one arm reaching forward
    p.ell(300, 840, 210, 55, W, 4); // torso, prone
    p.ell(140, 830, 48, 42, W, 4); // head, turned aside
    p.stroke([[140, 830], [90, 850], [60, 830]], 6, G); // reaching arm, hand on the ash
    p.ell(60, 830, 22, 14, W, 3); // open palm on the ash
    p.ell(440, 865, 80, 44, W, 4); // legs trailing
    p.stroke([[220, 865], [300, 880], [390, 870]], 5, G); // drapery fold
  } else { // 'child': small, curled tight
    p.ell(300, 850, 130, 48, W, 4); // small curled body
    p.ell(200, 825, 42, 38, W, 4); // head tucked in
    p.stroke([[190, 820], [220, 795], [250, 805]], 5, G); // tiny arm over the face
    p.ell(395, 870, 55, 36, W, 4); // knees tucked to the chest
  }
};
const drawPumice = (p, x, y, s = 1) => { // a pale pumice lump
  p.ell(x, y, 14 * s, 11 * s, '#cfc8b8', 3);
  p.ell(x - 3 * s, y - 3 * s, 6 * s, 5 * s, '#e8e2d2', 0);
};
const drawBeam = (p) => { // the domus eave beam the hero braces under (card-drawn so the
  // grab targets land ON wood instead of in mid-air; tiles above it)
  p.poly([[20, 380], [580, 380], [580, 470], [20, 470]], '#8a5a34', 3); // tile courses
  p.stroke([[20, 410], [580, 410]], 4, '#6a4526');
  p.stroke([[20, 440], [580, 440]], 4, '#6a4526');
  p.poly([[20, 470], [580, 470], [580, 510], [20, 510]], '#6a4526', 3); // the beam itself
  p.stroke([[20, 490], [580, 490]], 3, '#54341c');
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';

  // ambient townspeople on the street (world always in motion) — two lanes with
  // different head offsets so they spread along the street instead of clumping
  if (f < 722 || f >= 991) {
    const cf = f >= 991 ? 0 : f; // loop-back: crowd FROZEN at its f0 spread (the camera whip masks the freeze, and the loop then matches f0 exactly)
    out.push(...T.crowdWalk(5, { f: cf, f0: 0, from: [-70, -8.5], to: [60, -8.5], speed: 1.15, zSpread: 1.0, head: 0.35 + (cf % 600) / 2400,
      outfits: TOWNS, props: [null, 'bag', null, 'sack', null], groundY: 0.18, tint }));
    out.push(...T.crowdWalk(4, { f: cf, f0: 0, from: [55, -9], to: [-65, -9], speed: 1.05, zSpread: 1.2, head: 0.25 + (cf % 600) / 2400,
      outfits: TOWNS, props: ['bag', null, null, 'box'], groundY: 0.18, tint }));
  }

  // ---- fleeing crowd (P1): townspeople RUN east into the town, away from the sea ----
  // Three pairs with different head offsets so the runners spread along the street
  // instead of clumping at the west end. Lane z=-12.5 (tight to the north wall) so
  // they never cross the hero's lane at z=-10.2.
  if (f < 253 || f >= 991) {
    const cf = f >= 991 ? 0 : f;
    for (const [head, n] of [[0.05, 2], [0.3, 2], [0.55, 2]]) {
      out.push(...T.crowdWalk(n, { f: cf, f0: 0, from: [-68, -12.5], to: [-32, -12.5], speed: 2.3, zSpread: 1.4, run: true,
        head, outfits: TOWNS, props: [null, 'sack'],
        exprs: ['stern', 'nervous', 'shock', 'nervous', 'stern', 'shock'], groundY: 0.18, tint }));
    }
  }

  // ---- HERO ----
  if (f < 253) { // P1-P2: at the kerb, watching the eruption and the two directions
    const erupted = f >= 40, pointingSea = f >= 231;
    out.push({ key: 'heroWest' + (pointingSea ? 'sea' : erupted ? 'watch' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : '') + 's' + f,
      draw: (p) => T.poseFront(p, HERO, { expr0: erupted ? (pointingSea ? 'shock' : 'nervous') : 'neutral',
        look: pointingSea ? -0.35 : 0.3, blink: blinkAt(f, 7), seed: 7, facing: pointingSea ? -1 : 1,
        headTilt: (erupted ? -4 : 0) + swayAt(f, 7) * 2, tilt: swayAt(f, 7),
        L: 'hang',
        R: pointingSea ? 'point' : (erupted ? 'up' : 'hang') }), // R 'up' = hand shading the eyes (the rig's 'cheek' draws behind the head and never shows)
      x: -52, y: 0.18, z: -10.2, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 383) { // P3: the question — palms-up shrug at the kerb
    const shrug = f >= 276, pointing = f >= 347;
    out.push({ key: 'heroAsk' + (pointing ? 'point' : shrug ? 'shrug' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : '') + 's' + f,
      draw: (p) => T.poseFront(p, HERO, { expr0: pointing ? 'shock' : (shrug ? 'nervous' : 'neutral'),
        look: pointing ? 0.3 : 0, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: (shrug ? 8 : 0) + swayAt(f, 7) * 2, tilt: swayAt(f, 7),
        L: pointing ? 'hang' : (shrug ? 'up' : 'hang'),
        R: pointing ? 'point' : (shrug ? 'up' : 'hang') }),
      x: -54, y: 0.18, z: -10.2, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 546) { // P4-P5: under domus A's eave — points at the roof, then the snap
    const snap = f >= 513, shielding = f >= 429 && !snap, pointing = f >= 414 && !shielding;
    out.push({ key: 'heroRoof' + (snap ? 'snap' : shielding ? 'roof' : pointing ? 'point' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : '') + 's' + f,
      draw: (p) => T.poseFront(p, HERO, { expr0: snap ? 'stern' : shielding ? 'nervous' : 'smile',
        look: snap ? 0.2 : 0.35, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: (snap ? -3 : 2) + swayAt(f, 7) * 2, tilt: swayAt(f, 7),
        L: snap ? 'hang' : (shielding ? 'holdUp' : 'hang'),
        R: snap ? 'push' : shielding ? 'holdUp' : (pointing ? 'point' : 'hang') }),
      x: -40, y: 0.18, z: -11.5, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 650) { // P6: bracing under domus B's sagging beam, then shielding from the fall
    const collapsed = f >= 597, bracing = f >= 551 && !collapsed;
    out.push({ key: 'heroBrace' + (collapsed ? 'fall' : bracing ? 'brace' : 'watch') + (blinkAt(f, 7) > 0 ? 'b' : '') + 's' + f,
      draw: (p) => {
        if (bracing || collapsed) drawBeam(p); // the beam the hands land on
        T.poseFront(p, HERO, { expr0: collapsed ? 'shock' : 'nervous',
          look: collapsed ? -0.3 : 0.35, blink: collapsed ? 0 : blinkAt(f, 7), seed: 7, facing: 1,
          headTilt: (collapsed ? -4 : 3) + swayAt(f, 7) * 2, tilt: (collapsed ? -3 : 0) + swayAt(f, 7),
          L: collapsed ? { kind: 'reach', t: [225, 340] } : (bracing ? { kind: 'grab', t: [160, 480] } : 'hang'),
          R: collapsed ? { kind: 'reach', t: [375, 340] } : (bracing ? { kind: 'grab', t: [440, 480] } : 'hang') });
      },
      x: -18, y: 0.18, z: -11, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 722) { // P6 tail: hero watches the people outside from the forum edge
    out.push({ key: 'heroOut' + (f >= 678 ? 'flinch' : 'watch') + (blinkAt(f, 7) > 0 ? 'b' : '') + 's' + f,
      draw: (p) => T.poseFront(p, HERO, { expr0: f >= 678 ? 'shock' : 'nervous', look: -0.35, blink: blinkAt(f, 7), seed: 7,
        facing: -1, headTilt: (f >= 678 ? -3 : 0) + swayAt(f, 7) * 2, tilt: swayAt(f, 7), L: 'hang',
        R: f >= 678 ? { kind: 'reach', t: [375, 340] } : 'hang' }), // reach = hand beside the head ('cheek' draws behind the head and never shows)
      x: 7, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 940) { // P7-P8: hero shields his face as the wall engulfs the forum (moved east with the f721-728 whip)
    const gone = f >= 917; // the wall wash hides the living from here on
    out.push({ key: 'heroSurge' + (gone ? 'gone' : 'shield') + (blinkAt(f, 7) > 0 ? 'b' : '') + 's' + f,
      draw: (p) => T.poseFront(p, HERO, { expr0: 'pained', look: -0.3, blink: 0, seed: 7, facing: 1,
        headTilt: -4 + swayAt(f, 7) * 2, tilt: -3 + swayAt(f, 7),
        L: { kind: 'reach', t: [225, 340] }, R: { kind: 'reach', t: [375, 340] } }),
      x: 28, y: 0.18, z: -11, s: 0.78, tint, order: 3, ground: 0.18,
      alpha: gone ? Math.max(0, 1 - (f - 917) / 15) : 1 });
  } else if (f >= 991) { // LOOP-BACK: hero back at the west kerb in his f0 pose (swap masked — the camera has turned away from the forum by f991)
    out.push({ key: 'heroLoop' + (blinkAt(f, 7) > 0 ? 'b' : '') + 's' + f,
      draw: (p) => T.poseFront(p, HERO, { expr0: 'neutral', look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1,
        headTilt: 0 + swayAt(f, 7) * 2, tilt: swayAt(f, 7), L: 'hang', R: 'hang' }),
      x: -52, y: 0.18, z: -10.2, s: 0.78, tint, order: 3, ground: 0.18 });
  }
  // P9 (f940-990): no living hero — his place is taken by a cast (see below).

  // ---- WIFE + ELDER + CHILD (P6 tail: standing in the open street; P7-P8: fled east to the forum, shielding) ----
  // The child stands half a step BEHIND the wife (same x, 0.4 m back) so his
  // hands read at her tunic — a cross-card grip cannot be literal.
  if (f >= 650 && f < 722) {
    out.push({ key: 'wifeOut' + (f >= 678 ? 'flinch' : 'watch') + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, WIFE, { expr0: f >= 678 ? 'shock' : 'nervous', look: -0.35, blink: blinkAt(f, 11), seed: 11,
        facing: -1, headTilt: f >= 678 ? -3 : 0,
        L: 'hang', R: f >= 658 ? { kind: 'reach', t: [375, 340] } : 'hang' }),
      x: 8, y: 0.18, z: -11.5, s: 0.78, tint, order: 3, ground: 0.18 });
    out.push({ key: 'elderOut' + (f >= 678 ? 'flinch' : 'watch') + (blinkAt(f, 13) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, ELDER, { expr0: f >= 678 ? 'shock' : 'stern', look: -0.3, blink: blinkAt(f, 13), seed: 13,
        facing: -1, headTilt: 0, L: f >= 678 ? 'up' : 'hang', R: f >= 678 ? 'up' : 'hang' }),
      x: 9.8, y: 0.18, z: -10.5, s: 0.78, tint, order: 3, ground: 0.18 });
    out.push({ key: 'childOut' + (f >= 678 ? 'flinch' : 'watch') + (blinkAt(f, 17) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, CHILD, { expr0: f >= 678 ? 'shock' : 'nervous', look: -0.3, blink: blinkAt(f, 17), seed: 17,
        facing: -1, headTilt: 0, L: { kind: 'grab', t: [340, 700] }, R: { kind: 'grab', t: [380, 700] } }),
      x: 8, y: 0.18, z: -11.9, s: 0.6, tint, order: 3, ground: 0.18 });
  } else if (f >= 722 && f < 940) {
    // they ran east with the camera whip (f721-728) to the forum; shielding as the wall arrives
    const gone = f >= 917;
    const a = gone ? Math.max(0, 1 - (f - 917) / 15) : 1;
    out.push({ key: 'wifeSurge' + (gone ? 'gone' : 'shield') + (blinkAt(f, 11) > 0 ? 'b' : '') + 's' + f,
      draw: (p) => T.poseFront(p, WIFE, { expr0: 'pained', look: -0.3, blink: 0, seed: 11, facing: 1,
        headTilt: -4 + swayAt(f, 11) * 2, tilt: -3 + swayAt(f, 11),
        L: { kind: 'reach', t: [225, 340] }, R: { kind: 'reach', t: [375, 340] } }),
      x: 31, y: 0.18, z: -11.5, s: 0.78, tint, order: 3, ground: 0.18, alpha: a });
    out.push({ key: 'elderSurge' + (gone ? 'gone' : 'shield') + (blinkAt(f, 13) > 0 ? 'b' : '') + 's' + f,
      draw: (p) => T.poseFront(p, ELDER, { expr0: 'pained', look: -0.3, blink: 0, seed: 13, facing: 1,
        headTilt: -4 + swayAt(f, 13) * 2, tilt: -2 + swayAt(f, 13),
        L: 'push', R: { kind: 'reach', t: [375, 340] } }),
      x: 29.5, y: 0.18, z: -10.5, s: 0.78, tint, order: 3, ground: 0.18, alpha: a });
    // the child fled east with the family — still gripping the wife's tunic from half a step behind her
    out.push({ key: 'childSurge' + (gone ? 'gone' : 'shield') + (blinkAt(f, 17) > 0 ? 'b' : '') + 's' + f,
      draw: (p) => T.poseFront(p, CHILD, { expr0: 'pained', look: -0.3, blink: 0, seed: 17, facing: 1,
        headTilt: -4 + swayAt(f, 17) * 2, tilt: -3 + swayAt(f, 17),
        L: { kind: 'grab', t: [340, 700] }, R: { kind: 'grab', t: [380, 700] } }),
      x: 31, y: 0.18, z: -11.9, s: 0.6, tint, order: 3, ground: 0.18, alpha: a });
  }

  // ---- plaster casts (P9): three white figures lying in the ash where people stood ----
  if (f >= 968) {
    const W_ = worldAt(f), a = W_.freezeK;
    const casts = [['curl', 28, -11.0, 1.1], ['reach', 30, -11.8, 1.1], ['child', 32, -10.8, 0.8]]; // clustered within ~4 m: the portrait frame is only ~4 m wide at the casts' distance, so a 10 m spread put two casts out of frame
    for (const [kind, x, z, s] of casts) {
      out.push({ key: 'cast' + kind, draw: (p) => drawCast(p, kind),
        x, y: 0.18, z, s, tint, order: 3, ground: 0.18, alpha: a });
    }
  }
  return out;
};

// ---------- 2D effects ----------
export const fxAt = (f, T) => {
  const out = [];
  const W_ = worldAt(f);
  // pumice rain: pale lumps falling across the street (from f70, heaviest in the surge)
  if (W_.ashFall > 0 && f < 940) {
    const n = Math.round(6 * W_.ashFall);
    for (let i = 0; i < n; i++) {
      const sd = i * 37 + 11;
      const x = -70 + ((sd * 53 + f * 0.4) % 140);
      const y = 3.2 - (((f * 0.22 + sd * 1.3) % 3.4));
      out.push({ key: 'pum' + i + '_' + Math.floor(f / 3), draw: (p) => drawPumice(p, 300, 500, 1.6),
        x, y, z: -11 + ((sd % 5) - 2) * 0.5, s: 0.5, blob: false, shadow: false, alpha: 0.9, order: 6 });
    }
  }
  // collapse dust: grey puffs bursting from domus B's doorway on "collapsed" (f597-630)
  // Card sits AT the doorway (z=-12.8, behind the hero at z=-11) with the puff drawn
  // low in the card so it hugs the ground — at z=-11 it read as a halo over the hero's head.
  if (f >= 597 && f < 630) {
    const ph = (f - 597) / 33;
    out.push({ key: 'dust' + q(ph, 2), draw: (p) => { p.ell(300, 880, 170 * (0.5 + ph), 75 * (0.5 + ph), '#b8b2a4', 0); },
      x: -18, y: 0.6, z: -12.8, s: 1.3, blob: false, shadow: false, alpha: 0.75 * (1 - ph), order: 6 });
  }
  // surge streaks: horizontal ash streaks racing past during the wall's arrival (f732-939)
  if (f >= 732 && f < 940) {
    for (let i = 0; i < 3; i++) {
      const x = 45 - ((f - 732) * 0.9 + i * 14) % 40;
      out.push({ key: 'streak' + i + '_' + Math.floor(f / 2), draw: (p) => { p.stroke([[100, 500], [500, 500]], 8, '#8a8078'); },
        x, y: 1.0 + i * 0.7, z: -9.5, s: 1.2, blob: false, shadow: false, alpha: 0.5, order: 6 });
    }
  }
  // a single ash flake drifting down in the stillness (P9)
  if (f >= 970) {
    const y = 2.6 - ((f - 970) * 0.02);
    out.push({ key: 'flake' + Math.floor(f / 6), draw: (p) => drawPumice(p, 300, 500, 1.2),
      x: 29, y: Math.max(0.3, y), z: -10.5, s: 0.4, blob: false, shadow: false, alpha: 0.8, order: 6 });
  }
  return out;
};
