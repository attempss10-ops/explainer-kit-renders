// Shot plan for "Why Airplane Windows Are Round" — @ExplainerMaan short #9.
// ONE continuous airport apron along X (modern jet x=-52 to payoff jet x=+32),
// no cuts: a single global camera key list travels the apron — jet windows ->
// house/car contrast -> sleek nose -> "not even close" -> 1950s Comet ->
// two jets tearing apart in the sky -> square-window demo rig (pressure traps,
// metal cracks) -> rounded-window demo rig (stress spreads evenly, jet climbs
// away safe) -> opening framing.
// Voice: Warm Pebble avocado_v2:chip speed 112 — voiced 32.59 s.
// RE-KEYED 2026-12-10 to real words.json timings (85 tokens, TOTAL 978).
// 9 phrases: P1 f0-52, P2 f56-188, P3 f202-299, P4 f313-394, P5 f405-434,
// P6 f446-475, P7 f479-635, P8 f649-803, P9 f818-977; loop-back f959-977
// (19f return to the exact opening framing, briefcase pattern).
// Staged EXACTLY as written (user order 2026-12-09 17:55). Research flags in
// REFERENCE_RESEARCH.md §0; wording unchanged.
// CAMERA ARRIVAL NOTES (disclosed, re-keyed): P3 arrives f215, 26f before the
// acting word "square" f241 (the "Why" offer f203 happens during the travel
// leg); P5 arrives f404, 1f before "Not" f405; P6 arrives f456, 10f before
// "1950s," f466; P7b crane arrives f572, 16f before "tore" f588; P9's rim
// trace starts on "corners" f840 (not "Rounding" f818 — the camera is still
// travelling from the square rig to the rounded rig on "Rounding", which is
// the visual transition from square to round; the trace begins the moment it
// settles). Loop-back returns f959-977 (19f) to the exact opening framing.
export const FPS = 30, TOTAL = 978, DECK = 0;
export const SHOTS = [
  { id: 'jetwin', a: 0, b: 188, light: 'apron' },   // P1+P2 rounded windows on the parked jet (f0-188)
  { id: 'contrast', a: 189, b: 299, light: 'apron' }, // P3 house/car square windows (f202-299)
  { id: 'sleek', a: 300, b: 394, light: 'apron' },   // P4 sleek modern nose (f313-394)
  { id: 'notclose', a: 395, b: 434, light: 'apron' }, // P5 "Not even close." (f405-434)
  { id: 'comet', a: 435, b: 555, light: 'apron' },   // P6+P7a 1950s Comet, square windows (f446-555)
  { id: 'breakup', a: 556, b: 635, light: 'sky' },   // P7b two jets tear apart in the sky (f556-635)
  { id: 'square', a: 636, b: 803, light: 'apron' },  // P8 square-window demo rig: pressure traps, metal cracks (f649-803)
  { id: 'round', a: 804, b: 958, light: 'warm' },    // P9 rounded-window rig: stress spreads evenly; jet climbs away (f818-958)
  { id: 'loop', a: 959, b: 977, light: 'apron' },    // loop-back return to S1 (19f, inside the final phrase)
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const hexLerp = (c1, c2, t) => {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const A = p(c1), B = p(c2);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('');
};

// ---------- lights: bright midday apron; warm late-light lift on the payoff ----------
// Far distance stays naturally lit in every light world (never a dark band).
export const LIGHTS = {
  apron: { az: 140, el: 55, sky: '#a8c8e8', ground: '#8a8a8a', hemi: 1.2, sun: '#fff2d8', sunI: 2.0, fog: '#a8c8e8', fogNear: 60, fogFar: 400,
    skyTop: '#3a7ad8', skyHor: '#bfe0f8', sat: 1.05, waterDeep: '#2a5a8a', waterShal: '#5a9ac8', glint: '#e8f4ff', vig: 0.2, shadowExt: 40 },
  sky: { az: 140, el: 55, sky: '#a8c8e8', ground: '#8a8a8a', hemi: 1.2, sun: '#fff2d8', sunI: 2.0, fog: '#a8c8e8', fogNear: 60, fogFar: 400,
    skyTop: '#2a6ac8', skyHor: '#a8d0f0', sat: 1.05, waterDeep: '#2a5a8a', waterShal: '#5a9ac8', glint: '#e8f4ff', vig: 0.2, shadowExt: 40 },
  warm: { az: 200, el: 35, sky: '#c8b8a8', ground: '#9a8a7a', hemi: 1.1, sun: '#ffe0b0', sunI: 1.8, fog: '#e8c8a8', fogNear: 60, fogFar: 400,
    skyTop: '#4a6ad8', skyHor: '#ffd8a8', sat: 1.08, waterDeep: '#2a5a8a', waterShal: '#5a9ac8', glint: '#ffe8c8', vig: 0.22, shadowExt: 40 },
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
  if (f < 556) return { ...LIGHTS.apron };
  if (f < 636) return { ...LIGHTS.sky };
  if (f < 804) return { ...LIGHTS.apron };
  if (f < 870) return blendL(LIGHTS.apron, LIGHTS.warm, smooth(ramp(f, 818, 870))); // the payoff warms as the rounded window saves the day
  if (f < 959) return { ...LIGHTS.warm };
  return blendL(LIGHTS.warm, LIGHTS.apron, smooth(ramp(f, 959, 977))); // loop-back restores apron light, exact at f977
};

// ---------- one continuous camera path (hold key at each phrase end; travel only between phrases) ----------
// Stations (x along the apron, actors at z≈-10):
// -52 modern jet windows (P1) | -41 house/car (P2) | -28 jet nose (P3) |
// -22 open apron (P4) | -2 Comet square windows (P5a) | sky breakup (P5b) |
// +8 square rig (P6) | +20 rounded rig + departing jet (P7) | loop-back west to OPEN.
// The portrait frame is only ~0.5 m wide per metre of distance (horizontal fov
// ~28°), so the camera sits at z=-4.0..-4.5 (the hero stands at z=-10, so the
// camera-to-hero distance is 10-|z| — going more negative CLOSES IN, round 2)
// and the look target splits the hero
// and the hero object. Round 1 fix: the first framing (z=-4.5, look y=2.4) put
// the hero tiny at the bottom and buried the windows' bottom halves in the
// fuselage — pulled back, lowered the look so the feet AND the 3.3 m window
// row fit, and tilted the window panes to the fuselage surface normal.
const OPEN = { pos: [-52, 1.9, -4.5], look: [-52, 1.9, -11], fov: 48 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 188, ...OPEN }, // hold through P1+P2 (the window row)
  { f: 215, pos: [-40.5, 1.6, -2.0], look: [-40.5, 1.5, -10.5], fov: 48 }, // P3 arrival (travel f188-215; before "square" f241)
  { f: 299, pos: [-40.5, 1.6, -2.0], look: [-40.5, 1.5, -10.5], fov: 48 }, // hold through P3
  { f: 324, pos: [-28, 1.7, -4.5], look: [-28, 1.7, -12], fov: 48 }, // P4 arrival (travel f299-324; before "sleek" f370)
  { f: 394, pos: [-28, 1.7, -4.5], look: [-28, 1.7, -12], fov: 48 }, // hold through P4
  { f: 404, pos: [-22, 1.6, -4.0], look: [-22, 1.5, -10], fov: 48 }, // P5 arrival — travel f394-404, 1f before "Not" f405
  { f: 434, pos: [-22, 1.6, -4.0], look: [-22, 1.5, -10], fov: 48 }, // hold through P5
  { f: 456, pos: [-2, 1.6, -4.0], look: [-2, 1.6, -11], fov: 48 }, // P6 arrival (travel f434-456; 10f before "1950s," f466)
  { f: 556, pos: [-2, 1.6, -4.0], look: [-2, 1.6, -11], fov: 48 }, // hold through P6+P7a (Comet trace on "square" f534)
  { f: 572, pos: [-2, 2.2, -4.0], look: [-2, 42, -110], fov: 50 }, // P7b crane up (f556-572; before "tore" f588) — look AT the sky jets (y 38-42, z -110)
  { f: 635, pos: [-2, 2.2, -4.0], look: [-2, 42, -110], fov: 50 }, // hold through P7b
  { f: 658, pos: [8, 1.5, -4.0], look: [8, 1.5, -11], fov: 48 }, // P8 arrival (travel f635-658; before "trap" f698)
  { f: 803, pos: [8, 1.5, -4.0], look: [8, 1.5, -11], fov: 48 }, // hold through P8
  { f: 826, pos: [20, 1.5, -4.0], look: [20, 1.5, -11], fov: 48 }, // P9 arrival (travel f803-826; the rim trace starts on "corners" f840 as it settles)
  { f: 958, pos: [20, 1.5, -4.0], look: [20, 1.5, -11], fov: 48 }, // hold through P9
  { f: 977, ...OPEN }, // loop-back return to the exact opening framing (19 f leg)
];
export const camAt = (f) => {
  let c;
  if (f <= KEYS[0].f) c = { ...KEYS[0] };
  else if (f >= KEYS[KEYS.length - 1].f) c = { ...KEYS[KEYS.length - 1] };
  else for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  // Hold drift (QC fix 2026-12-10): the settled holds rendered near-identical
  // frames — 9 ffmpeg freeze spans, 5.8 s (P1 opening f0-84, P3 tail f273-300,
  // P7a trace f480-534, P8 early f668-685). A slow 5 cm camera float plus a
  // small head/torso sway on the hero (swayAt in actorsAt) keeps the frame
  // alive without reading as shake. Gated to the holds only: the envelope is
  // exactly 0 elsewhere, so already-rendered frames outside the windows are
  // pixel-identical and the f977 loop-back frame stays byte-identical to f0.
  const d = driftAt(f);
  c.pos = [c.pos[0] + d[0], c.pos[1] + d[1], c.pos[2] + d[2]];
  return c;
};

// ---- hold windows shared by the camera drift and the actor sway ----
const HOLD_W = [[0, 188], [215, 299], [456, 556], [658, 803]];
const holdAmp = (f) => {
  let a = 0;
  for (const [x, y] of HOLD_W) if (f >= x && f <= y) a = Math.max(a, smooth(Math.min((f - x) / 15, (y - f) / 15, 1)));
  return a;
};
const driftAt = (f) => {
  const a = holdAmp(f) * 0.05; // metres, ~5 cm max
  return [a * Math.sin(f * 0.13), a * 0.6 * Math.sin(f * 0.17 + 1.3), a * Math.cos(f * 0.11 + 0.6)];
};
const swayAt = (f, seed) => holdAmp(f) * (Math.sin(f * 0.11 + seed * 1.7) + 0.5 * Math.sin(f * 0.29 + seed * 2.3));

// ---------- the hero's path (he walks east along the apron during the travel legs) ----------
// heroX: the walk is hidden inside the camera travel (the camera and the hero
// move together, so the hero never teleports). P4 walk: -28.5 -> -28 f335-368
// (the 3-step glide along the nose). P9 walk: +8 -> +20 f803-826 (the travel
// from the square rig to the rounded rig — the visual transition on "Rounding").
const heroAt = (f) => {
  if (f < 188) return { x: -52, y: 0, z: -10 };
  if (f < 215) return { x: lerp(-52, -41, smooth(ramp(f, 188, 215))), y: 0, z: -10 };
  if (f < 299) return { x: -41, y: 0, z: -10 };
  if (f < 324) return { x: lerp(-41, -28.5, smooth(ramp(f, 299, 324))), y: 0, z: -10 };
  if (f < 335) return { x: -28.5, y: 0, z: -10 };
  if (f < 368) return { x: lerp(-28.5, -28, smooth(ramp(f, 335, 368))), y: 0, z: -10 };
  if (f < 394) return { x: -28, y: 0, z: -10 };
  if (f < 404) return { x: lerp(-28, -22, smooth(ramp(f, 394, 404))), y: 0, z: -10 }; // walks during the f394-404 travel
  if (f < 434) return { x: -22, y: 0, z: -10 };
  if (f < 456) return { x: lerp(-22, -2, smooth(ramp(f, 434, 456))), y: 0, z: -10 };
  if (f < 635) return { x: -2, y: 0, z: -10 };
  if (f < 658) return { x: lerp(-2, 7.2, smooth(ramp(f, 635, 658))), y: 0, z: -10 }; // hero stops 0.8 m LEFT of the rig centre so he never occludes the window
  if (f < 803) return { x: 7.2, y: 0, z: -10 };
  if (f < 826) return { x: lerp(7.2, 19.2, smooth(ramp(f, 803, 826))), y: 0, z: -10 };
  if (f < 959) return { x: 19.2, y: 0, z: -10 };
  if (f < 977) return { x: lerp(19.2, -52, smooth(ramp(f, 959, 977))), y: 0, z: -10 }; // walks back west during the loop-back (masked by the long camera return)
  return { x: -52, y: 0, z: -10 };
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  if (f >= 959) return { focus: dist(C.pos, [-52, 1.9, -11]), cinf: 5 }; // loop-back: opening focus (EXACT — f0 uses [-52, 1.9, -11]; 2.4 here broke the pixel-match)
  if (f < 189) return { focus: dist(C.pos, [-52, 1.9, -11]), cinf: 5 };
  if (f < 300) return { focus: dist(C.pos, [-40.5, 1.5, -10.5]), cinf: 5 };
  if (f < 395) return { focus: dist(C.pos, [-28, 1.7, -12]), cinf: 5 };
  if (f < 435) return { focus: dist(C.pos, [-22, 1.5, -10]), cinf: 5 };
  if (f < 556) return { focus: dist(C.pos, [-2, 1.6, -11]), cinf: 5 };
  if (f < 636) return { focus: dist(C.pos, [-2, 30, -110]), cinf: 5 }; // P7b: focus on the breaking jet
  if (f < 804) return { focus: dist(C.pos, [8, 1.5, -11]), cinf: 5 };
  return { focus: dist(C.pos, [20, 1.6, -11]), cinf: 5 };
};

// ---------- world state (mechanism drivers; geometry lives in main.js) ----------
// crackK: the crack creeps across the square rig f684-775, then the panel
// splits (splitK f775-787). breakK: the sky jet breaks up f588-635 (crack
// opens f588, tail separates f596, debris falls f606-635). departK: the
// modern jet climbs away f818-958. arrowK: red arrows bunch at the square
// corners (P8), blue/green arrows flow around the rounded rim (P9).
export const worldAt = (f) => ({
  scene: 'airfield', night: false, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
  crackK: ramp(f, 684, 775),
  splitK: ramp(f, 775, 787),
  breakK: ramp(f, 588, 635),
  departK: ramp(f, 818, 958),
  squareK: (f >= 649 && f < 804) ? 1 : 0,
  roundK: (f >= 804 && f < 959) ? 1 : 0,
});

// ---------- cast (same base, told apart by jacket colour + hair/cap only) ----------
// One hero only. Outfit per the standing character-sheet rule: black cap with
// yellow crown logo, black hoodie with yellow lining/stripes + crown logo,
// white tee, black cargo pants, black/yellow sneakers.
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const HERO = { jacket: '#1a1d24', pants: '#22242c', boots: '#e8b13a', skin: '#f5c9a0', hair: '#241a14', cap: '#111318', hood: true };
// Yellow kit details the rig doesn't draw: chest stripe on the black hoodie
// + tiny crown logo on the cap front (design space 600x1000).
const drawHeroKit = (p) => {
  const g = p.g;
  g.save(); g.fillStyle = '#e8b13a'; g.fillRect(238, 548, 124, 14); g.restore(); // chest stripe
  g.save(); g.fillStyle = '#e8b13a';
  g.beginPath(); g.moveTo(282, 252); g.lineTo(282, 236); g.lineTo(291, 244); g.lineTo(300, 232); g.lineTo(309, 244); g.lineTo(318, 236); g.lineTo(318, 252); g.closePath(); g.fill(); g.restore(); // crown logo
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const H = heroAt(f);
  const bob = Math.sin(f * 0.11) * 0.01; // breathing bob (never frozen — static holds freeze on the final MP4)

  if (f < 189) { // P1+P2: pointing UP at the window row — calm, establishing
    out.push({ key: 'heroP1' + (f >= 123 ? 'cur' : 'neu') + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: f >= 123 ? 'smile' : 'neutral',
        look: f >= 113 ? 0.2 : 0.35, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: -8 + swayAt(f, 3) * 2,
        tilt: 2 + swayAt(f, 3), bob, L: 'hang', R: { kind: 'reach', t: [500, 230] } }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else if (f < 300) { // P3: L offers on "Why", R points house then car
    const pointing = f >= 273 ? (f >= 293 ? 'car' : 'house') : 'ask';
    out.push({ key: 'heroP3' + pointing + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: f >= 241 && f < 273 ? 'squint' : 'smile',
        look: 0.25, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: (f >= 273 ? 4 : 2) + swayAt(f, 3) * 2,
        tilt: (f >= 273 ? 4 : 2) + swayAt(f, 3), bob, L: f < 273 ? 'offer' : 'hang',
        R: f < 273 ? 'offer' : { kind: 'reach', t: f < 293 ? [180, 420] : [440, 420] } }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else if (f < 395) { // P4: both hands glide along the cheatline; smug on "sleek"
    const smug = f >= 370;
    out.push({ key: 'heroP4' + (smug ? 'smug' : 'glide') + Math.floor(f / 8) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: 'smile',
        look: 0.3, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: 3 + swayAt(f, 3) * 2,
        tilt: 3 + swayAt(f, 3), bob, L: { kind: 'reach', t: [200, 480] }, R: { kind: 'reach', t: [430, 420] } }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else if (f < 435) { // P5: "Not even close." — palm-out stop + head shake
    const shake = (f % 8 < 4) ? -4 : 4; // head shakes "no" across the phrase
    out.push({ key: 'heroP5' + Math.floor(f / 4) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: f >= 427 ? 'grin' : 'stern',
        look: 0.2, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: shake + swayAt(f, 3) * 2,
        tilt: -4 + swayAt(f, 3), bob, L: f >= 427 ? 'offer' : 'hang', R: { kind: 'push', t: [440, 320] } }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else if (f < 476) { // P6: "In the 1950s," — hero looks up at the Comet's square window row
    out.push({ key: 'heroP6' + (f >= 466 ? 'smile' : 'neu') + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: f >= 466 ? 'smile' : 'neutral',
        look: 0.3, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: 5 + swayAt(f, 3) * 2,
        tilt: 4 + swayAt(f, 3), bob, L: 'hang', R: { kind: 'reach', t: [440, 380] } }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else if (f < 556) { // P7a: tracing the square window's top edge, stopping on the corner
    const stern = f >= 534;
    out.push({ key: 'heroP7a' + (stern ? 'stern' : 'trace') + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: stern ? 'stern' : f >= 479 ? 'smile' : 'neutral',
        look: 0.3, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: 5 + swayAt(f, 3) * 2,
        tilt: 4 + swayAt(f, 3), bob, L: 'hang', R: { kind: 'reach', t: [440, 430] } }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else if (f < 636) { // P7b: hands shade the eyes, then R points up at the breaking jet
    const pointing = f >= 588;
    out.push({ key: 'heroP7b' + (pointing ? 'point' : 'shade') + Math.floor(f / 6) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: pointing ? (f >= 620 ? 'nervous' : 'shock') : 'stern',
        look: 0.3, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: -12 + swayAt(f, 3) * 2,
        tilt: 2 + swayAt(f, 3), bob, L: pointing ? 'hang' : { kind: 'reach', t: [240, 300] },
        R: pointing ? { kind: 'reach', t: [430, 260] } : { kind: 'reach', t: [360, 300] } }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else if (f < 804) { // P8: R palm flat on the demo panel, L wraps the rig edge; recoil on "cracks"
    const recoil = f >= 775;
    out.push({ key: 'heroP8' + (recoil ? 'recoil' : f >= 726 ? 'strain' : 'press') + Math.floor(f / 6) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: recoil ? 'shock' : f >= 726 ? 'pained' : 'stern',
        look: 0.3, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: (recoil ? 6 : 3) + swayAt(f, 3) * 2,
        tilt: (recoil ? -6 : 4) + swayAt(f, 3), bob, L: { kind: 'reach', t: [480, 520] },
        R: recoil ? { kind: 'reach', t: [440, 380] } : { kind: 'reach', t: [420, 480] } }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else if (f < 959) { // P9: R index traces the rounded rim; both palms open on "evenly"; arms wide on "millions"; wave on "every"
    const phase = f >= 949 ? 'wave' : f >= 912 ? 'wide' : f >= 876 ? 'open' : 'trace';
    out.push({ key: 'heroP9' + phase + Math.floor(f / 6) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { const ty = 430 + Math.sin((f - 826) * 0.06) * 30; // the finger travels the rim's arc
        T.poseFront(p, HERO, { expr0: phase === 'wave' ? 'smile' : phase === 'wide' ? 'grin' : phase === 'open' ? 'relief' : f >= 840 ? 'relief' : 'stern',
          look: 0.3, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: 3 + swayAt(f, 3) * 2,
          tilt: (phase === 'wide' ? -2 : 3) + swayAt(f, 3), bob,
          L: phase === 'trace' ? 'hang' : phase === 'wave' ? 'wave' : 'offer',
          R: phase === 'trace' ? { kind: 'reach', t: [440, ty] } : phase === 'wave' ? 'wave' : 'offer' }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else { // LOOP-BACK: hero back at the jet in his f0 pose (swap masked — the camera has turned away from the rigs by f959)
    out.push({ key: 'heroLoop' + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: 'neutral',
        look: 0.35, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: -8,
        tilt: 2, bob: Math.sin(0 * 0.11) * 0.01, L: 'hang', R: { kind: 'reach', t: [500, 230] } }); drawHeroKit(p); },
      x: -52, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  }
  return out;
};

// ---------- 2D effects ----------
export const fxAt = (f, T) => {
  const out = [];
  // No 2D weather on the apron. The world stays in motion via the windsock,
  // the drifting clouds, the ground-crew cart, the taxiing jet far behind,
  // the pressure arrows and the departing jet's contrail (all in main.js).
  return out;
};
