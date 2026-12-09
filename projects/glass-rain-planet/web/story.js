// Shot plan for "The Planet Where It Rains Glass" — @ExplainerMaan short #4.
// ONE continuous observatory-ridge world, no cuts: a single global camera key list
// travels observatory -> globe stands -> lander ramp -> sea panel -> particle
// display -> wind rail -> rain contrast -> glass storm -> opening framing.
// The deep-blue planet disc hangs in the sky above the west end; the parent star
// glows low on the eastern horizon.
// Voice: Warm Pebble avocado_v2:chip speed 112 — DONE (voice.mp3, 30.16 s).
// *** REAL TIMINGS *** — re-keyed 2026-12-09 from work/words.json (80 tokens,
// silence-align). TOTAL = 905 frames (30.16 s). Phrase spans: P1 f0-189,
// P2 f195-291, P3 f300-391, P4 f400-426, P5 f439-508, P6 f518-699, P7 f715-754,
// P8 f764-900. Loop-back return f886-904 (last ~19 f, briefcase pattern).
// Staged EXACTLY as written (user order 2026-12-09 17:55): "five-thousand" is the
// script's rounded figure (published 4,500 / 5,400 mph — research only); the
// lander ramp stands in for "stepping onto" a gas giant with no solid surface;
// "rains molten glass" is staged as written (inferred, research only).
export const FPS = 30, TOTAL = 905, DECK = 6;
export const SHOTS = [
  { id: 'found', a: 0, b: 189, light: 'night' },    // P1 find the blue planet + looks like Earth (observatory, then globe stands)
  { id: 'step', a: 195, b: 291, light: 'heat' },   // P2 stepping onto it kills you
  { id: 'oceans', a: 300, b: 426, light: 'sea' },  // P3+P4 blue = deep, peaceful oceans?
  { id: 'close', a: 439, b: 508, light: 'sea' },   // P5 "Not even close." snap
  { id: 'silicate', a: 518, b: 699, light: 'particle' }, // P6 silicate = glass + 5,000 mph winds
  { id: 'water', a: 715, b: 754, light: 'wind' },  // P7 it doesn't rain water
  { id: 'glass', a: 764, b: 904, light: 'storm' }, // P8 molten glass, razor blades + loop-back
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

// ---------- lights: deep-space night -> warm heat glow -> cool sea -> glitter -> pale wind -> storm ----------
// Far distance stays bright in every light world (starfield + horizon glow); no light cuts, blends only.
export const LIGHTS = {
  night: { az: 140, el: 46, sky: '#8a9ac8', ground: '#4a4a5a', hemi: 1.05, sun: '#ffd9a0', sunI: 2.0, fog: '#5a6a8a', fogNear: 60, fogFar: 700,
    skyTop: '#0a1a3a', skyHor: '#3a5a8a', sat: 1.05, waterDeep: '#1a4a7a', waterShal: '#3a7ab8', glint: '#d8ecff', vig: 0.2, shadowExt: 40, sunDisc: '#ffd9a0', sunSize: 0.06 },
  heat: { az: 100, el: 38, sky: '#a88878', ground: '#5a4a42', hemi: 1.0, sun: '#ff9a50', sunI: 2.2, fog: '#8a6a5a', fogNear: 50, fogFar: 600,
    skyTop: '#2a1a3a', skyHor: '#c08a5a', sat: 1.0, waterDeep: '#2a4a6a', waterShal: '#4a7a9a', glint: '#ffe8c8', vig: 0.22, shadowExt: 36, sunDisc: '#ff9a50', sunSize: 0.1 },
  sea: { az: 140, el: 46, sky: '#a8c8e8', ground: '#5a5a58', hemi: 1.1, sun: '#fff1dc', sunI: 2.2, fog: '#9ab8d8', fogNear: 60, fogFar: 700,
    skyTop: '#2a5a8a', skyHor: '#a8c8e8', sat: 1.05, waterDeep: '#1a4a7a', waterShal: '#3a7ab8', glint: '#e8f4ff', vig: 0.2, shadowExt: 40, sunDisc: '#fff1dc', sunSize: 0.05 },
  particle: { az: 140, el: 50, sky: '#b8c8e8', ground: '#55555e', hemi: 1.15, sun: '#e8f0ff', sunI: 2.4, fog: '#b8c8e0', fogNear: 60, fogFar: 700,
    skyTop: '#1a3a6a', skyHor: '#c8d8f0', sat: 1.08, waterDeep: '#2a5a8a', waterShal: '#5a8ac8', glint: '#ffffff', vig: 0.2, shadowExt: 40, sunDisc: '#e8f0ff', sunSize: 0.05 },
  wind: { az: 120, el: 42, sky: '#b0b8c8', ground: '#5a5a58', hemi: 1.05, sun: '#ffe8c0', sunI: 2.0, fog: '#b0b8c8', fogNear: 55, fogFar: 650,
    skyTop: '#3a4a6a', skyHor: '#c8c8d8', sat: 1.0, waterDeep: '#2a4a6a', waterShal: '#4a7a9a', glint: '#e8ecf0', vig: 0.22, shadowExt: 38, sunDisc: '#ffe8c0', sunSize: 0.06 },
  storm: { az: 100, el: 34, sky: '#8a7a6e', ground: '#5a4a44', hemi: 1.0, sun: '#ff8a40', sunI: 2.0, fog: '#8a6a58', fogNear: 45, fogFar: 550,
    skyTop: '#1a2038', skyHor: '#a8704a', sat: 1.0, waterDeep: '#2a3a58', waterShal: '#4a6a8a', glint: '#ffd8b8', vig: 0.22, shadowExt: 36, sunDisc: '#ff8a40', sunSize: 0.09 },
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
  if (f < 195) return { ...LIGHTS.night };
  if (f < 243) return blendL(LIGHTS.night, LIGHTS.heat, smooth(ramp(f, 195, 243)));
  if (f < 300) return { ...LIGHTS.heat };
  if (f < 350) return blendL(LIGHTS.heat, LIGHTS.sea, smooth(ramp(f, 300, 350)));
  if (f < 518) return { ...LIGHTS.sea };
  if (f < 556) return blendL(LIGHTS.sea, LIGHTS.particle, smooth(ramp(f, 518, 556)));
  if (f < 613) return { ...LIGHTS.particle };
  if (f < 645) return blendL(LIGHTS.particle, LIGHTS.wind, smooth(ramp(f, 613, 645)));
  if (f < 764) return { ...LIGHTS.wind };
  if (f < 793) return blendL(LIGHTS.wind, LIGHTS.storm, smooth(ramp(f, 764, 793)));
  if (f < 886) return { ...LIGHTS.storm };
  return blendL(LIGHTS.storm, LIGHTS.night, smooth(ramp(f, 886, 904))); // loop-back restores night
};

// ---------- one continuous camera path (hold key at each phrase end; travel only between phrases) ----------
// Stations (x along the ridge, all actors at z≈-11 on the north strip):
// -52 observatory (P1) | -40 globe stands (P2) | -28 lander (P3) | -16 sea panel (P4-P5) |
// -4 particle display (P6) | +8 wind rail (P7) | +20 rain contrast (P8) | +32 glass storm (P9) | loop-back west to OPEN.
const OPEN = { pos: [-46, 2.8, -4], look: [-54, 3.5, -16], fov: 50 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 120, ...OPEN }, // hold through P1 observatory part (found f33, blue f58)
  { f: 140, pos: [-37, 2.7, -5], look: [-40, 2.0, -11.3], fov: 50 }, // P1 globe arrival, 8 f before "Earth" (f148)
  { f: 189, pos: [-37, 2.7, -5], look: [-40, 2.0, -11.3], fov: 50 }, // hold through P1
  { f: 205, pos: [-24, 2.8, -5], look: [-28, 1.8, -11], fov: 48 }, // P2 arrival, 8 f before "stepping" (f213)
  { f: 291, pos: [-24, 2.8, -5], look: [-28, 1.8, -11], fov: 48 }, // hold through P2
  { f: 360, pos: [-12, 2.6, -5], look: [-16, 2.0, -11], fov: 46 }, // P3+P4 sea arrival, 22 f before "deep," (f382)
  { f: 426, pos: [-12, 2.6, -5], look: [-16, 2.0, -11], fov: 46 }, // hold through P4 ("oceans." f416)
  { f: 441, pos: [-13, 2.6, -6], look: [-16, 1.9, -11], fov: 42 }, // P5 snap push-in on "Not" (f440)
  { f: 508, pos: [-13, 2.6, -6], look: [-16, 1.9, -11], fov: 42 }, // hold through P5
  { f: 548, pos: [0, 2.8, -5], look: [-4, 2.2, -11], fov: 46 }, // P6 particle arrival, 8 f before "silicate" (f556)
  { f: 613, pos: [0, 2.8, -5], look: [-4, 2.2, -11], fov: 46 }, // hold particle part of P6
  { f: 645, pos: [12, 2.8, -5], look: [8, 2.2, -11], fov: 48 }, // P6 wind-rail arrival, 8 f before "winds" (f653)
  { f: 699, pos: [12, 2.8, -5], look: [8, 2.2, -11], fov: 48 }, // hold through P6
  { f: 720, pos: [24, 2.8, -5], look: [20, 2.2, -11], fov: 46 }, // P7 arrival, 8 f before "rain" (f728)
  { f: 754, pos: [24, 2.8, -5], look: [20, 2.2, -11], fov: 46 }, // hold through P7
  { f: 785, pos: [28, 3.0, -4], look: [32, 2.4, -11], fov: 52 }, // P8 arrival, 8 f before "glass," (f793)
  { f: 885, pos: [28, 3.0, -4], look: [32, 2.4, -11], fov: 52 }, // hold through P8 ("blades." f887)
  { f: 904, ...OPEN }, // loop-back return to the exact opening framing (last ~19 f)
];
export const camAt = (f) => {
  let c;
  if (f <= KEYS[0].f) c = { ...KEYS[0] };
  else if (f >= KEYS[KEYS.length - 1].f) c = { ...KEYS[KEYS.length - 1] };
  else for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  // Gentle handheld float: a slow sinusoidal bob on top of the keyed path, so the
  // camera never sits perfectly still — held shots were freezing (identical frames
  // f491-508, freezedetect spans in every hold). Amplitudes are small (12mm y,
  // 6mm x) and slow (periods 41f / 53f): a smooth float, not shake. Both sines
  // are exactly periodic over 904 frames (22 and 17 whole cycles), so f904
  // returns to the exact f0 framing and the loop-back stays byte-identical.
  c.pos = [c.pos[0] + 0.010 * Math.sin(f * Math.PI * 2 * 17 / 904 + 1.3),
           c.pos[1] + 0.020 * Math.sin(f * Math.PI * 2 * 22 / 904),
           c.pos[2]];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  if (f >= 886) return { focus: dist(C.pos, [-52, 2.4, -11]), cinf: 5 }; // loop-back: opening focus
  if (f < 140) return { focus: dist(C.pos, [-52, 2.4, -11]), cinf: 5 };
  if (f < 195) return { focus: dist(C.pos, [-40, 2.0, -11]), cinf: 5 };
  if (f < 300) return { focus: dist(C.pos, [-28, 1.8, -11]), cinf: 5 };
  if (f < 518) return { focus: dist(C.pos, [-16, 2.0, -11]), cinf: 5 };
  if (f < 613) return { focus: dist(C.pos, [-4, 2.2, -11]), cinf: 5 };
  if (f < 700) return { focus: dist(C.pos, [8, 2.2, -11]), cinf: 5 };
  if (f < 755) return { focus: dist(C.pos, [20, 2.2, -11]), cinf: 5 };
  return { focus: dist(C.pos, [32, 2.4, -11]), cinf: 5 };
};

// ---------- world state (hero animation drivers; geometry lives in main.js) ----------
export const worldAt = (f) => ({
  scene: 'glass', night: false, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
  planetK: 1, // the blue planet disc hangs in the sky from f0 (rotates slowly throughout)
  heatK: f < 213 ? 0 : f < 243 ? ramp(f, 213, 243) : f < 300 ? 1 : f < 350 ? 1 - ramp(f, 300, 350) : 0, // lander heat glow rises on the step, fades after P2
  seaK: f < 440 ? 1 : f < 491 ? 1 - ramp(f, 440, 491) : 0, // the sea panel dissolves on "Not even close."
  particleK: f < 518 ? 0 : f < 556 ? ramp(f, 518, 556) : 1, // silicate column swirls from P6
  windK: f < 613 ? 0 : f < 653 ? ramp(f, 613, 653) : f < 755 ? 1 : f < 785 ? 1 - ramp(f, 755, 785) : 0, // wind streaks race through P6-wind + P7
  dropK: f < 720 ? 0 : f < 728 ? ramp(f, 720, 728) : f < 735 ? 1 : 0, // the single water drop falls and lands in the palm
  steamK: f < 735 ? 0 : f < 755 ? 1 - ramp(f, 735, 755) : 0, // the drop evaporates in a steam wisp
  glassK: f < 764 ? 0 : f < 793 ? ramp(f, 764, 793) : f < 886 ? 1 : f < 904 ? 1 - ramp(f, 886, 904) : 0, // the glass storm builds on "rains", fades on the loop-back
});

// ---------- cast (same base, told apart by jacket colour + hair/cap only) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const HERO = { jacket: '#2a3a6a', pants: '#2a3440', boots: '#20262e', skin: '#f5c9a0', hair: '#241a14' };
const ASTRO2 = { jacket: '#2a7a6a', pants: '#3b3f52', boots: '#20262e', skin: '#ecd0b6', hair: '#3b2a20' };
const AMB = [{ jacket: '#6a6a72', pants: '#2a3440', boots: '#20262e', skin: '#c99067', hair: '#1e1714' },
  { jacket: '#8a6a3a', pants: '#3b3f52', boots: '#4a3426', skin: '#ecd0b6', hair: '#3b2a20' },
  { jacket: '#4a5a7a', pants: '#2a3440', boots: '#20262e', skin: '#e8c39a', hair: '#5a3b2a' }];

// ---------- small custom card drawings (design space 600x1000; head centre ≈(300,318), shoulders y≈460, sole y=975) ----------
const drawTube = (p) => { // the telescope tube, rising diagonally behind the hero's head (eyepiece at his eye)
  p.stroke([[140, 600], [480, 180]], 64, '#c8ccd4'); // tube body
  p.stroke([[140, 600], [480, 180]], 56, '#8a94a8'); // tube shading
  p.stroke([[430, 245], [480, 180]], 70, '#d8dce4'); // objective bell
  p.ell(470, 190, 34, 30, '#1a2a4a', 0); // objective lens (dark glass)
  p.ell(150, 590, 26, 22, '#3a3a4a', 0); // eyepiece end
  p.stroke([[120, 640], [180, 560]], 10, '#5a5a6a'); // mount strut
};
const drawRail = (p) => { // a handrail across the card at shoulder height (ramp rail P3, wind rail P7)
  p.poly([[60, 470], [540, 470], [540, 500], [60, 500]], '#8a94a8', 3); // the rail bar
  p.stroke([[60, 485], [540, 485]], 4, '#5a6478');
  p.stroke([[100, 500], [100, 700]], 12, '#6a7284'); // posts
  p.stroke([[500, 500], [500, 700]], 12, '#6a7284');
};
const drawEarthGlobe = (p) => { // the mini Earth globe cradled in the L arm (centre 175,630, r 75 — bigger: the small one read as a ball at his hip)
  p.ell(175, 630, 75, 75, '#2a6ab8', 3); // ocean blue
  p.ell(150, 605, 30, 20, '#3f7a4a', 0); // continents
  p.ell(198, 655, 26, 16, '#7a8a4a', 0);
  p.stroke([[125, 590], [175, 585], [225, 595]], 5, '#ffffff'); // cloud streak
};
const drawShard = (p) => { // the glass shard pinched in the R hand (centred 470,430, 1.4x — the small one read as a speck at phone size)
  p.poly([[428, 373], [491, 422], [470, 492], [435, 457]], '#b8d8f0', 3); // shard body
  p.poly([[428, 373], [470, 402], [491, 422]], '#e8f4ff', 0); // bright facet
  p.poly([[435, 457], [470, 492], [491, 422]], '#7aa8d8', 0); // dark facet
  p.stroke([[428, 373], [491, 422]], 3, '#ffffff'); // glint edge
};
const drawCupWater = (p) => { // water glinting at the cupped palms (P4) — the hands alone read as hanging arms
  p.ell(120, 578, 36, 14, '#5a9ad8', 2);
  p.ell(480, 578, 36, 14, '#5a9ad8', 2);
  p.ell(120, 574, 20, 7, '#d8ecff', 0);
  p.ell(480, 574, 20, 7, '#d8ecff', 0);
};
const drawDrop = (p, f) => { // the single water drop falling onto the offered palm (R 'offer' hand ≈ (522,438))
  const y = f < 720 ? 300 : f < 728 ? 300 + (f - 720) * 18 : 426; // falls f720-728, lands in the palm
  if (f < 735) { p.ell(522, y, 18, 26, '#7ab8e8', 3); p.ell(517, y - 6, 7, 10, '#d8ecff', 0); }
  else { // steam wisp rising from the palm after evaporation
    const a = 1 - (f - 735) / 20;
    p.stroke([[522, 420], [512, 390], [528, 365]], 5, '#ffffff' + Math.round(a * 160).toString(16).padStart(2, '0'));
    p.stroke([[528, 415], [536, 385]], 4, '#d8e8f0' + Math.round(a * 120).toString(16).padStart(2, '0'));
  }
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';
  // Idle sway: the hero (and ASTRO2) breathe/sway almost imperceptibly, so the
  // frame is never perfectly still — held shots were freezing (identical frames
  // f491-508, freezedetect spans in every hold; #1/briefcase pass with zero
  // spans). Amplitudes are tiny (6mm x / 3mm y, ~2px on screen), slow
  // (periods 29f / 39f), and exactly periodic over 904 frames (31 / 23 whole
  // cycles), so f904 matches f0 and the loop-back stays byte-identical.
  // Card-drawn props (tube, rail, globe, shard, drop) ride on the same card,
  // so hand contact inside the card is preserved.
  const swayX = 0.012 * Math.sin(f * Math.PI * 2 * 31 / 904 + 0.5);
  const swayY = 0.006 * Math.sin(f * Math.PI * 2 * 23 / 904 + 2.0);
  const sway2X = 0.010 * Math.sin(f * Math.PI * 2 * 29 / 904 + 2.2);
  const sway2Y = 0.005 * Math.sin(f * Math.PI * 2 * 19 / 904 + 0.7);

  // ambient astronomers walking the ridge (world always in motion) — two lanes;
  // only f<613 or f>=886: in P6-wind/P7/P8 the walkers crossed the settled shots and one
  // filled the frame corner at f605. Loop-back: frozen at the f0 spread.
  if (f < 613 || f >= 886) {
    const cf = f >= 886 ? 0 : f;
    out.push(...T.crowdWalk(4, { f: cf, f0: 0, from: [-70, -8.5], to: [60, -8.5], speed: 1.1, zSpread: 1.0, head: 0.3 + (cf % 600) / 2400,
      outfits: AMB, props: [null, 'bag', null, null], groundY: 0.18, tint }));
    out.push(...T.crowdWalk(3, { f: cf, f0: 0, from: [55, -9.2], to: [-65, -9.2], speed: 1.0, zSpread: 1.2, head: 0.2 + (cf % 600) / 2400,
      outfits: AMB, props: ['bag', null, null], groundY: 0.18, tint }));
  }

  // ---- HERO ----
  if (f < 140) { // P1 observatory part: at the telescope, eye at the eyepiece, R hand on the tube
    const found = f >= 33;
    out.push({ key: 'heroScope' + (found ? 'found' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { drawTube(p); T.poseFront(p, HERO, { expr0: found ? 'grin' : 'neutral',
        look: 0.35, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: -6,
        L: { kind: 'grab', t: [250, 470] }, // L hand on the focus knob
        R: { kind: 'grab', t: [430, 260] } }); }, // R hand wrapped on the tube
      x: -52 + swayX, y: 0.18 + swayY, z: -11, s: 0.78, tint, order: 3, ground: 0.18 });
    // ASTRO2 beside him, pointing up at the planet disc
    out.push({ key: 'astro2Scope' + (f >= 58 ? 'point' : 'idle') + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, ASTRO2, { expr0: f >= 58 ? 'grin' : 'neutral',
        look: 0.4, blink: blinkAt(f, 11), seed: 11, facing: 1, headTilt: -8,
        L: 'hang', R: f >= 47 ? 'up' : 'hang' }),
      x: -50.2 + sway2X, y: 0.18 + sway2Y, z: -11.8, s: 0.74, tint, order: 3, ground: 0.18 });
  } else if (f < 195) { // P1 globe part: cradling the Earth globe, pointing at the planet globe
    const pointing = f >= 165;
    out.push({ key: 'heroGlobes' + (pointing ? 'point' : 'cradle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { drawEarthGlobe(p); T.poseFront(p, HERO, { expr0: pointing ? 'nervous' : 'smile',
        look: pointing ? 0.35 : -0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: pointing ? 2 : 4,
        L: { kind: 'grab', t: [175, 585] }, // L hand on top of the cradled Earth globe
        R: pointing ? 'point' : 'hang' }); },
      x: -40 + swayX, y: 0.18 + swayY, z: -11, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 300) { // P2: stepping off the lander ramp, then recoiling from the heat
    const stepped = f >= 213, recoiling = f >= 243;
    out.push({ key: 'heroStep' + (recoiling ? 'recoil' : stepped ? 'step' : 'wait') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { if (!recoiling) drawRail(p); T.poseFront(p, HERO, { expr0: recoiling ? 'shock' : stepped ? 'nervous' : 'neutral',
        look: recoiling ? -0.3 : 0.2, blink: recoiling ? 0 : blinkAt(f, 7), seed: 7, facing: 1,
        headTilt: recoiling ? -4 : 2, tilt: recoiling ? -4 : 2,
        L: recoiling ? 'push' : 'hang',
        R: recoiling ? { kind: 'reach', t: [410, 330] } : { kind: 'grab', t: [440, 480] } }); }, // R on the rail, then shielding beside the head — out to the side, not hugging the cheek ('cheek' draws behind the head and never shows)
      x: -28 + swayX, y: 0.18 + swayY, z: -11, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 518) { // P3+P4+P5: cupping the calm water, then the palm-out snap
    const snap = f >= 440;
    out.push({ key: 'heroSea' + (snap ? 'snap' : 'cup') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { if (!snap) drawCupWater(p); T.poseFront(p, HERO, { expr0: snap ? 'stern' : 'smile',
        look: snap ? 0.2 : -0.2, blink: blinkAt(f, 7), seed: 7, facing: 1,
        headTilt: snap ? -3 : 8, tilt: snap ? 0 : 6,
        L: snap ? 'hang' : { kind: 'reach', t: [120, 560] },
        R: snap ? 'push' : { kind: 'reach', t: [480, 560] } }); }, // hands held OUT to the sides at chest height — targets near the torso silhouette read as arms hanging
      x: -16 + swayX, y: 0.18 + swayY, z: -11, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 613) { // P6 particle part: pinching the glass shard up to the light
    const pinching = f >= 593;
    out.push({ key: 'heroShard' + (pinching ? 'pinch' : 'wait') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { if (pinching) drawShard(p); T.poseFront(p, HERO, { expr0: pinching ? 'grin' : 'nervous',
        look: pinching ? 0.3 : 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: pinching ? 6 : 0,
        L: 'hang', // (the card-drawn column rim was dropped: it sat on the wrong side of the 3D column and read as a floating grey shelf)
        R: pinching ? { kind: 'grab', t: [470, 440] } : 'hang' }); }, // R pinches the shard, out to the side of the face
      x: -4 + swayX, y: 0.18 + swayY, z: -11, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 700) { // P6 wind part: leaning into the sideways wind, both hands on the rail
    const gust = f >= 658 && f < 672;
    out.push({ key: 'heroWind' + (gust ? 'gust' : 'lean') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { drawRail(p); T.poseFront(p, HERO, { expr0: gust ? 'shock' : 'nervous',
        look: 0.35, blink: gust ? 0 : blinkAt(f, 7), seed: 7, facing: 1, headTilt: gust ? -4 : 3, tilt: -8, // whole body leans into the wind
        L: { kind: 'grab', t: [200, 480] },
        R: gust ? { kind: 'grab', t: [370, 250] } : { kind: 'grab', t: [400, 480] } }); }, // R snatches the cap brim on the gust, then returns to the rail
      x: 8 + swayX, y: 0.18 + swayY, z: -11, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 755) { // P7: open palm under the single falling drop
    out.push({ key: 'heroDrop' + (f >= 735 ? 'steam' : 'palm') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { drawDrop(p, f); T.poseFront(p, HERO, { expr0: f >= 735 ? 'dazed' : 'nervous',
        look: -0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 8,
        L: 'hang', R: 'offer' }); }, // R palm open, offered under the drop
      x: 20 + swayX, y: 0.18 + swayY, z: -11, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 886) { // P8: shielding from the horizontal glass storm, side-on
    out.push({ key: 'heroStorm' + (f >= 872 ? 'shield' : 'watch') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: f >= 872 ? 'pained' : 'shock',
        look: -0.3, blink: 0, seed: 7, facing: 1, headTilt: -4, tilt: -4,
        L: { kind: 'reach', t: [190, 330] }, R: { kind: 'reach', t: [410, 330] } }), // shielding hands OUT beside the head — the [225,340]/[375,340] targets hug the body and vanish at phone size
      x: 32 + swayX, y: 0.18 + swayY, z: -11, s: 0.78, tint, order: 3, ground: 0.18 });
  } else { // LOOP-BACK: hero back at the telescope in his f0 pose (swap masked — the camera has turned away from the storm by f886)
    out.push({ key: 'heroLoop' + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { drawTube(p); T.poseFront(p, HERO, { expr0: 'neutral',
        look: 0.35, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: -6,
        L: { kind: 'grab', t: [250, 470] }, R: { kind: 'grab', t: [430, 260] } }); },
      x: -52 + swayX, y: 0.18 + swayY, z: -11, s: 0.78, tint, order: 3, ground: 0.18 });
    out.push({ key: 'astro2Loop' + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, ASTRO2, { expr0: 'neutral',
        look: 0.4, blink: blinkAt(f, 11), seed: 11, facing: 1, headTilt: -8, L: 'hang', R: 'hang' }),
      x: -50.2 + sway2X, y: 0.18 + sway2Y, z: -11.8, s: 0.74, tint, order: 3, ground: 0.18 });
  }
  return out;
};

// ---------- 2D effects ----------
export const fxAt = (f, T) => {
  const out = [];
  const W_ = worldAt(f);
  // wind streaks: long thin pale streaks racing HORIZONTALLY left->right (P7-P8).
  // x-range is NARROW and centred on the current look axis (x=8 in P7, x=20 in P8):
  // the wide -8..36 range put most streaks outside the portrait frame. Anchor y is
  // LOW: the card's line sits 1.575 m above the anchor, so the old y 0.8..3.4 put
  // the lines above the frame.
  if (W_.windK > 0 && f < 755) {
    for (let i = 0; i < 5; i++) {
      const sd = i * 29 + 7;
      const x = (f < 700 ? 6 : 18) + ((sd * 13 + f * 1.6) % 5);
      out.push({ key: 'wind' + i + '_' + Math.floor(f / 2), draw: (p) => { p.stroke([[80, 500], [520, 500]], 7, '#d8e0e8'); },
        x, y: -0.55 + i * 0.45, z: -9.5, s: 1.4, blob: false, shadow: false, alpha: 0.55 * W_.windK, order: 6 }); // ladder shifted -0.25 (2026-12-09 re-key stills): the old i=1 streak crossed the hero's eyes at f653/f728; the face now sits in the gap between streaks
    }
  }
  // glass storm: thin glowing shards streaking HORIZONTALLY past the hero (P9).
  // Same fix: x-range narrowed onto the P9 look axis (x=32) — the 26..42 range put
  // most shards outside the portrait frame at this depth.
  if (W_.glassK > 0) {
    for (let i = 0; i < 7; i++) {
      const sd = i * 23 + 5;
      const x = 29 + ((sd * 17 + f * 2.2) % 6);
      const y = ((sd * 7) % 16) / 10 - 0.2;
      out.push({ key: 'shard' + i + '_' + Math.floor(f / 2), draw: (p) => {
        p.poly([[180, 480], [430, 480], [445, 500], [195, 500]], '#b8d8f0', 0); // shard body, horizontal
        p.poly([[180, 480], [300, 480], [300, 500], [195, 500]], '#e8f4ff', 0); // bright facet
        p.stroke([[180, 490], [445, 490]], 3, '#ff9a50'); // hot core glint
      }, x, y, z: -9.5 - (sd % 3) * 0.7, s: 0.9, blob: false, shadow: false, alpha: 0.9 * W_.glassK, order: 6 });
    }
  }
  // sea glint: a soft bright glint travelling slowly across the sea panel (P3-P5).
  // The sea hold was the deadest shot in the video (mean frame diff 0.003); the
  // glint keeps the water alive — the audit already claims "a glint travels
  // across the surface". Panel at (-16, 1.45, -14.88), 3.4 m wide; the card's
  // centre sits 1.125*s above its anchor, so y 0.9 puts the glint mid-panel.
  // Fades with the sea as it dissolves on "Not even close."
  if (W_.seaK > 0.01 && f >= 300 && f < 508) {
    const gp = ((f - 300) % 90) / 90;
    out.push({ key: 'glint_' + Math.floor(f / 2), draw: (p) => { p.ell(300, 500, 70, 20, '#e8f4ff', 0); },
      x: -17.3 + gp * 3.4, y: 0.9, z: -14.7, s: 0.5, blob: false, shadow: false,
      alpha: 0.45 * W_.seaK * Math.sin(Math.PI * gp), order: 5 });
  }
  // heat shimmer wisps rising from the scorched ground at the lander (P2)
  if (W_.heatK > 0 && f < 300) {
    for (let i = 0; i < 3; i++) {
      const x = -30 + i * 2.2, y = 0.4 + ((f * 0.03 + i) % 1.2);
      out.push({ key: 'heat' + i + '_' + Math.floor(f / 4), draw: (p) => { p.stroke([[280, 500], [300, 420], [320, 340]], 6, '#ff9a50'); },
        x, y, z: -10.5, s: 0.8, blob: false, shadow: false, alpha: 0.5 * W_.heatK * (1 - (y - 0.4) / 1.2), order: 6 });
    }
  }
  return out;
};
