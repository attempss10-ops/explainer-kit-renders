// Shot plan for "Why You Hate the Sound of Your Own Voice" — @ExplainerMaan short #5.
// ONE continuous modern city street (the kit's city world), no cuts: a single
// global camera key list travels phone playback -> handheld mic -> cheap
// speaker -> studio "truth" mic -> two-paths fork -> air-path ear display ->
// bone-path skull display -> friends listening -> world globe -> opening framing.
// Voice: Warm Pebble avocado_v2:chip speed 112.
// *** RE-KEYED to real words.json (86 tokens, voice 31.48 s) ***
// TOTAL = 944 frames (31.48 s). 12 phrases: P1 f0-153, P2 f158-269, P3 f287-384,
// P4 f394-465, P5 f478-497, P6 f507-561, P7 f573-620, P8 f630-696, P9 f705-741,
// P10 f756-802, P11 f807-826, P12 f839-939. 9 stations (P2+P3 share the mic,
// P5+P6 the truth mic, P7+P8 the fork, P10+P11 the skull).
// Loop-back: final station holds to f924, 19-frame whip back to OPEN f925-943
// (sibling convention: #2/#3/#4 all return in the last ~19 f). The hero's
// open-arms payoff opens on "is the one" (f910, anticipation) and holds wide
// through the whip start, so the gesture reads before the camera turns away;
// "world" (f932) and "knows." (f936-940) play over the whip.
// Staged EXACTLY as written (user order 2026-12-09 17:55). Research flags in
// REFERENCE_RESEARCH.md section 0; wording unchanged.
export const FPS = 30, TOTAL = 944, DECK = 6;
export const SHOTS = [
  { id: 'phone', a: 0, b: 153, light: 'day' },     // P1 hear a recording, cringe
  { id: 'headmic', a: 154, b: 384, light: 'day' }, // P2+P3 fine in head, wrong on mic
  { id: 'speaker', a: 385, b: 465, light: 'day' }, // P4 blame cheap speakers
  { id: 'truth', a: 466, b: 561, light: 'warm' },  // P5+P6 mic is telling the truth
  { id: 'fork', a: 562, b: 696, light: 'day' },    // P7+P8 two paths
  { id: 'air', a: 697, b: 741, light: 'day' },     // P9 the air outside your ears
  { id: 'bone', a: 742, b: 826, light: 'cool' },   // P10+P11 bones in skull, deep bass
  { id: 'friends', a: 827, b: 880, light: 'day' }, // P12a everyone else hears air only
  { id: 'world', a: 881, b: 943, light: 'warm' },  // P12b the voice the whole world knows + loop-back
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

// ---------- lights: bright daylight street; warm shift at the truth mic + globe, cool shift at the skull ----------
// Far distance stays bright in every light world (bright sky + skyline); no light cuts, blends only.
export const LIGHTS = {
  day: { az: 140, el: 52, sky: '#a8c8e8', ground: '#5a5a58', hemi: 1.15, sun: '#fff1dc', sunI: 2.2, fog: '#9ab8d8', fogNear: 60, fogFar: 700,
    skyTop: '#2a5a8a', skyHor: '#b8d8f0', sat: 1.05, waterDeep: '#1a4a7a', waterShal: '#3a7ab8', glint: '#e8f4ff', vig: 0.2, shadowExt: 40, sunDisc: '#fff1dc', sunSize: 0.05 },
  warm: { az: 130, el: 48, sky: '#b8a888', ground: '#5a5248', hemi: 1.1, sun: '#ffe0a0', sunI: 2.3, fog: '#c8b898', fogNear: 60, fogFar: 700,
    skyTop: '#3a5a7a', skyHor: '#e8d8b0', sat: 1.06, waterDeep: '#1a4a7a', waterShal: '#3a7ab8', glint: '#ffeec8', vig: 0.2, shadowExt: 40, sunDisc: '#ffe0a0', sunSize: 0.06 },
  cool: { az: 150, el: 50, sky: '#98a8c8', ground: '#4a4a58', hemi: 1.1, sun: '#d8e8ff', sunI: 2.0, fog: '#8aa0b8', fogNear: 60, fogFar: 700,
    skyTop: '#1a3a6a', skyHor: '#a8c0d8', sat: 1.04, waterDeep: '#1a4a7a', waterShal: '#3a7ab8', glint: '#d8ecff', vig: 0.2, shadowExt: 40, sunDisc: '#d8e8ff', sunSize: 0.05 },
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
  if (f < 478) return { ...LIGHTS.day };
  if (f < 516) return blendL(LIGHTS.day, LIGHTS.warm, smooth(ramp(f, 478, 516)));
  if (f < 561) return { ...LIGHTS.warm };
  if (f < 600) return blendL(LIGHTS.warm, LIGHTS.day, smooth(ramp(f, 561, 600)));
  if (f < 756) return { ...LIGHTS.day };
  if (f < 790) return blendL(LIGHTS.day, LIGHTS.cool, smooth(ramp(f, 756, 790)));
  if (f < 826) return { ...LIGHTS.cool };
  if (f < 860) return blendL(LIGHTS.cool, LIGHTS.day, smooth(ramp(f, 826, 860)));
  if (f < 881) return { ...LIGHTS.day };
  if (f < 906) return blendL(LIGHTS.day, LIGHTS.warm, smooth(ramp(f, 881, 906)));
  if (f < 925) return { ...LIGHTS.warm };
  return blendL(LIGHTS.warm, LIGHTS.day, smooth(ramp(f, 925, 943))); // loop-back whip restores day
};

// ---------- one continuous camera path (hold key at each phrase end; travel only between phrases) ----------
// Stations (x along the north sidewalk, all actors at z≈-10):
// -52 phone (P1) | -40 handheld mic (P2) | -28 cheap speaker (P3) | -16 studio mic (P4) |
// -4 fork (P5) | +8 ear display (P6) | +20 skull display (P7) | +32 friends (P8) | +44 globe (P9) | loop-back west to OPEN.
const OPEN = { pos: [-49.5, 2.3, -5.5], look: [-52, 1.6, -10], fov: 48 }; // ROUND 1 (f0 still): camera was too far/high — hero 21% of frame, 40% empty road; moved closer + lower
const KEYS = [
  { f: 0, ...OPEN },
  { f: 153, ...OPEN }, // hold through P1 (phone at the ear, bench + shopfront behind)
  { f: 178, pos: [-37.5, 2.3, -5.5], look: [-40, 1.6, -10], fov: 48 }, // P2 arrival, 8 f before "voice" (f186)
  { f: 384, pos: [-37.5, 2.3, -5.5], look: [-40, 1.6, -10], fov: 48 }, // hold through P2+P3
  { f: 402, pos: [-25.5, 2.3, -5.5], look: [-28, 1.5, -10], fov: 46 }, // P4 arrival, 8 f before "blame" (f410)
  { f: 465, pos: [-25.5, 2.3, -5.5], look: [-28, 1.5, -10], fov: 46 }, // hold through P4
  { f: 486, pos: [-13.5, 2.3, -5.5], look: [-16, 1.6, -10], fov: 46 }, // P5+P6 arrival, 28 f before "microphone" (f514)
  { f: 561, pos: [-13.5, 2.3, -5.5], look: [-16, 1.6, -10], fov: 46 }, // hold through P5+P6
  { f: 585, pos: [-1.5, 2.3, -5.5], look: [-4, 1.7, -10], fov: 48 }, // P7+P8 arrival (fork gestures land f677/f687, settled)
  { f: 696, pos: [-1.5, 2.3, -5.5], look: [-4, 1.7, -10], fov: 48 }, // hold through P7+P8
  { f: 703, pos: [10.5, 2.3, -5.5], look: [8, 1.8, -10], fov: 46 }, // P9 arrival, 8 f before "air" (f711)
  { f: 741, pos: [10.5, 2.3, -5.5], look: [8, 1.8, -10], fov: 46 }, // hold through P9
  { f: 760, pos: [22.5, 2.3, -5.5], look: [20, 1.8, -10], fov: 46 }, // P10+P11 arrival, 8 f before "bones" (f768)
  { f: 826, pos: [22.5, 2.3, -5.5], look: [20, 1.8, -10], fov: 46 }, // hold through P10+P11 ("bass." f822 is done)
  { f: 832, pos: [34.5, 2.3, -5.5], look: [32, 1.6, -10], fov: 48 }, // P12a arrival, 8 f before "Everyone" (f840)
  { f: 880, pos: [34.5, 2.3, -5.5], look: [32, 1.6, -10], fov: 48 }, // hold through P12a
  { f: 906, pos: [42.5, 2.3, -5.5], look: [44, 1.8, -10], fov: 50 }, // P12b arrival (open arms land f910, settled) (ROUND 3: camera 1 m right — the old x=41.5 put FRIEND1 off-frame left)
  { f: 924, pos: [42.5, 2.3, -5.5], look: [44, 1.8, -10], fov: 50 }, // hold through P12b
  { f: 943, ...OPEN }, // loop-back return to the exact opening framing (19 f whip f925-943)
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
  if (f >= 925) return { focus: dist(C.pos, [-52, 2.2, -10]), cinf: 5 }; // loop-back: opening focus
  if (f < 158) return { focus: dist(C.pos, [-52, 2.2, -10]), cinf: 5 };
  if (f < 394) return { focus: dist(C.pos, [-40, 2.0, -10]), cinf: 5 };
  if (f < 478) return { focus: dist(C.pos, [-28, 1.9, -10]), cinf: 5 };
  if (f < 573) return { focus: dist(C.pos, [-16, 2.0, -10]), cinf: 5 };
  if (f < 705) return { focus: dist(C.pos, [-4, 2.1, -10]), cinf: 5 };
  if (f < 756) return { focus: dist(C.pos, [8, 2.2, -10]), cinf: 5 };
  if (f < 839) return { focus: dist(C.pos, [20, 2.2, -10]), cinf: 5 };
  if (f < 881) return { focus: dist(C.pos, [32, 2.0, -10]), cinf: 5 };
  return { focus: dist(C.pos, [44, 2.2, -10]), cinf: 5 };
};

// ---------- world state (hero animation drivers; geometry lives in main.js) ----------
export const worldAt = (f) => ({
  scene: 'city', night: false, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
  playK: f < 46 ? 0 : f < 139 ? 1 : 0, // the phone plays the recording f46-138, stops on the cringe
  cringeK: f < 139 ? 0 : f < 154 ? 1 : 0, // the cringe flinch (phone jerks away)
  micK: f < 158 ? 0 : 1, // the handheld mic stand exists from P2 on (it is a street prop; the hero only uses it in P2)
  shakeK: f < 415 ? 0 : f < 432 ? 1 : f < 450 ? 0.4 : 0, // the cheap speaker shakes in the hero's hands, then sits crooked on the crate
  truthK: f < 555 ? 0 : 1, // the green check board lights on "truth." and stays lit
  forkK: f < 573 ? 0 : 1, // the signpost arrows pulse when gestured to (f677 blue, f687 orange)
  airK: f < 705 ? 0 : f < 742 ? 1 : f < 839 ? 0 : f < 881 ? 0.7 : 0, // blue air rings: P9 full, P12a to the friends (0.7)
  boneK: f < 756 ? 0 : f < 827 ? 1 : 0, // orange bone rings pulse inside the skull panel (P10+P11 only — NO blue waves here)
  listenK: f < 839 ? 0 : 1, // the friends listen from P12a on
  globeK: 1, // the Earth globe spins slowly throughout (it is a street exhibit)
});

// ---------- cast (same base, told apart by jacket colour + hair/cap only) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const HERO = { jacket: '#2a3a6a', pants: '#2a3440', boots: '#20262e', skin: '#f5c9a0', hair: '#241a14', cap: '#1a1a1a' };
const FRIEND1 = { jacket: '#2a7a6a', pants: '#3b3f52', boots: '#20262e', skin: '#ecd0b6', hair: '#3b2a20' };
const FRIEND2 = { jacket: '#8a6a3a', pants: '#2a3440', boots: '#4a3426', skin: '#c99067', hair: '#1e1714', cap: '#3a3a3a' };
const FRIEND3 = { jacket: '#6a6a72', pants: '#3b3f52', boots: '#20262e', skin: '#e8c39a', hair: '#5a3b2a' };
const AMB = [{ jacket: '#6a6a72', pants: '#2a3440', boots: '#20262e', skin: '#c99067', hair: '#1e1714' },
  { jacket: '#8a6a3a', pants: '#3b3f52', boots: '#4a3426', skin: '#ecd0b6', hair: '#3b2a20' },
  { jacket: '#4a5a7a', pants: '#2a3440', boots: '#20262e', skin: '#e8c39a', hair: '#5a3b2a' }];

// ---------- small custom card drawings (design space 600x1000; head centre ≈(300,318), shoulders y≈460, sole y=975) ----------
const drawPhone = (p, playing) => { // smartphone held to the R ear (hand target ≈ [440,300]): body + screen + waveform
  p.poly([[404, 218], [486, 218], [486, 382], [404, 382]], '#1a1d24', 3); // phone body (enlarged 1.3x: f0 read as a tiny blue tag)
  p.poly([[412, 230], [478, 230], [478, 370], [412, 370]], '#9fd4ff', 0); // glowing screen
  p.stroke([[424, 335], [424, 295]], 4, '#1a3a6a'); // waveform bars (playing)
  p.stroke([[440, 340], [440, 288]], 4, '#1a3a6a');
  p.stroke([[456, 332], [456, 296]], 4, '#1a3a6a');
  if (playing) { p.ell(445, 252, 11, 5, '#ffffff', 0); } // play dot
};
const drawNote = (p, x, y, s, col) => { // a music note floating by the head (the deep note in his head, P2)
  p.ell(x, y, 9 * s, 7 * s, col, 2);
  p.stroke([[x + 8 * s, y], [x + 8 * s, y - 34 * s]], 4, col);
  p.poly([[x + 8 * s, y - 34 * s], [x + 26 * s, y - 28 * s], [x + 26 * s, y - 20 * s], [x + 8 * s, y - 26 * s]], col, 0);
};
// (drawSpeaker REMOVED in Round 2: the card-drawn speaker sat behind the torso and
// was invisible in f330 — the 3D speaker now lifts into the hands in worldState.)

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';

  // ambient pedestrians on the far north strip (z≈-13, behind the hero stations,
  // in front of the shopfronts) — two lanes, opposite directions; kept out of the
  // settled shots' centres. Loop-back: frozen at the f0 spread.
  if (f < 839 || f >= 933) {
    const cf = f >= 933 ? 0 : f;
    out.push(...T.crowdWalk(3, { f: cf, f0: 0, from: [-70, -13], to: [60, -13], speed: 1.1, zSpread: 0.8, head: 0.3 + (cf % 600) / 2400,
      outfits: AMB, props: [null, 'bag', null], groundY: 0.18, tint }));
    out.push(...T.crowdWalk(3, { f: cf, f0: 0, from: [55, -13.8], to: [-65, -13.8], speed: 1.0, zSpread: 0.8, head: 0.2 + (cf % 600) / 2400,
      outfits: AMB, props: ['bag', null, null], groundY: 0.18, tint }));
  }

  // ---- HERO ----
  if (f < 158) { // P1: phone to the ear, listening, then the cringe
    const playing = f >= 46 && f < 139, cringing = f >= 139;
    out.push({ key: 'heroPhone' + (cringing ? 'cringe' : playing ? 'play' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { if (!cringing) drawPhone(p, playing); T.poseFront(p, HERO, { expr0: cringing ? 'pained' : 'neutral',
        look: cringing ? -0.3 : 0.2, blink: cringing ? 0 : blinkAt(f, 7), seed: 7, facing: 1, headTilt: cringing ? -8 : 4,
        tilt: cringing ? -5 : 0,
        L: cringing ? { kind: 'reach', t: [340, 380] } : 'hang', // L hand flies to cover the mouth on the cringe
        R: cringing ? { kind: 'reach', t: [500, 300] } : { kind: 'grab', t: [440, 300] } }); }, // R holds the phone to the ear, then jerks it away
      x: -52, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 394) { // P2+P3: speaking into the handheld mic, temple tap, point at the mic
    const tapping = f >= 260 && f < 292, pointing = f >= 358;
    out.push({ key: 'heroMic' + (pointing ? 'point' : tapping ? 'tap' : 'speak') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { if (tapping) drawNote(p, 430, 210, 1.5, '#3a6ab8'); T.poseFront(p, HERO, { expr0: f >= 331 ? 'nervous' : 'smile',
        look: tapping ? 0.3 : 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: tapping ? 6 : 0,
        L: f >= 331 ? 'hip' : 'hang',
        R: pointing ? 'point' : tapping ? { kind: 'reach', t: [410, 290] } : { kind: 'grab', t: [433, 486] } }); }, // R on the mic stand pole, then temple, then point at the grille
      x: -40, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 478) { // P4: pointing at the cheap speaker, then shaking it with both hands
    const shaking = f >= 415 && f < 450;
    out.push({ key: 'heroSpeaker' + (shaking ? 'shake' : 'point') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: 'stern',
        look: shaking ? 0.25 : -0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: shaking ? 2 : 5, tilt: shaking ? 3 : 0,
        L: shaking ? { kind: 'grab', t: [220, 660] } : { kind: 'reach', t: [200, 880] }, // ROUND 4 (f310): [260,640] was too close to the shoulder — the arm hung vertically and never aimed at the speaker; the hand now extends down to the speaker's top edge (the speaker sits directly below the shoulder on screen)
        R: shaking ? { kind: 'grab', t: [380, 660] } : 'hip' }); },
      x: -28, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 573) { // P5+P6: leaning into the big studio mic, then presenting it as the check lights
    const presenting = f >= 555;
    out.push({ key: 'heroTruth' + (presenting ? 'present' : 'lean') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: presenting ? 'grin' : 'neutral',
        look: presenting ? 0.2 : 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: presenting ? 2 : 0,
        tilt: presenting ? 0 : 4,
        L: presenting ? 'offer' : 'hang', // ROUND 2: the mic is on the LEFT — the R 'offer' presented empty space to the right
        R: presenting ? 'hang' : { kind: 'grab', t: [430, 380] } }), // R on the boom arm, then open palm presenting the mic
      x: -16, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 705) { // P7+P8: at the fork, gesturing to both arrows
    const air = f >= 677, bone = f >= 687;
    out.push({ key: 'heroFork' + (bone ? 'both' : air ? 'air' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: bone ? 'grin' : 'neutral',
        look: bone ? 0.2 : air ? -0.25 : 0, blink: blinkAt(f, 7), seed: 7, facing: 1,
        headTilt: bone ? 4 : air ? -4 : 0,
        L: air ? 'offer' : 'hang',
        R: bone ? 'offer' : 'hang' }), // L palm to the blue AIR arrow, R palm to the orange BONE arrow
      x: -4, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 756) { // P9: pointing at the ear panel while blue rings stream to it
    out.push({ key: 'heroAir' + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: 'smile',
        look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 3,
        L: 'hang', R: 'point' }), // R index at the ear canal on the panel
      x: 8, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 839) { // P10+P11: fingertips on the temple, listening inward
    out.push({ key: 'heroBone' + (f >= 822 ? 'bass' : 'listen') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: f >= 822 ? 'relief' : 'nervous',
        look: 0.1, blink: f >= 822 ? blinkAt(f, 7) : 0.5, seed: 7, facing: 1, headTilt: 6,
        L: 'hang', R: { kind: 'reach', t: [410, 290] } }), // R fingertips pressed to the temple/jaw — beside the head, NOT 'cheek' (draws behind the head)
      x: 20, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 881) { // P12a: pointing at the friends, who cup their ears
    out.push({ key: 'heroFriends' + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: 'smile',
        look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 2,
        L: 'hang', R: 'point' }), // R index at the friends
      x: 32, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
    // the three friends, facing the hero (facing -1), distinct jackets/hair/poses
    out.push({ key: 'f1Listen' + (f >= 864 ? 'cup' : 'idle') + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, FRIEND1, { expr0: f >= 864 ? 'smile' : 'neutral',
        look: -0.3, blink: blinkAt(f, 11), seed: 11, facing: -1, headTilt: f >= 864 ? 6 : 2,
        L: 'hang', R: f >= 864 ? { kind: 'reach', t: [410, 330] } : 'hang' }), // R hand cupped behind the ear, beside the head (same side — the [190,330] target crossed the body)
      x: 30.4, y: 0.18, z: -11.2, s: 0.76, tint, order: 3, ground: 0.18 });
    out.push({ key: 'f2Listen' + (f >= 876 ? 'nod' : 'idle') + (blinkAt(f, 13) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, FRIEND2, { expr0: f >= 876 ? 'smile' : 'neutral',
        look: -0.3, blink: blinkAt(f, 13), seed: 13, facing: -1, headTilt: f >= 876 ? 8 : 2,
        L: 'hang', R: 'hang' }),
      x: 31.9, y: 0.18, z: -11.8, s: 0.76, tint, order: 3, ground: 0.18 }); // ROUND 3 (f730): was (33.6,-11.4), +2.38 m off the look ray — off-frame right
    out.push({ key: 'f3Listen' + (blinkAt(f, 17) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, FRIEND3, { expr0: 'neutral',
        look: -0.3, blink: blinkAt(f, 17), seed: 17, facing: -1, headTilt: 2,
        L: 'hang', R: 'hang' }),
      x: 29.8, y: 0.18, z: -12.4, s: 0.74, tint, order: 3, ground: 0.18 }); // ROUND 3 (f730): was (31,-12.4), still hidden behind the hero's shoulder — moved left so he peeks out beside FRIEND1
  } else if (f < 933) { // P12b: arms wide open at the globe, friends nodding
    out.push({ key: 'heroWorld' + (f >= 910 ? 'open' : 'turn') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: f >= 910 ? 'grin' : 'smile',
        look: 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 2,
        L: f >= 910 ? 'offer' : 'hang', R: f >= 910 ? 'offer' : 'hang' }), // both arms wide, palms up — open on "is the one" (f910), 22 f before "world" (f932): the loop-back whip starts f925, so the gesture must be visible BEFORE it
      x: 44, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
    out.push({ key: 'f1World' + (f >= 910 ? 'nod' : 'idle') + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, FRIEND1, { expr0: f >= 910 ? 'grin' : 'smile',
        look: -0.3, blink: blinkAt(f, 11), seed: 11, facing: -1, headTilt: f >= 910 ? 8 : 2,
        L: 'hang', R: 'hang' }),
      x: 43.2, y: 0.18, z: -11.5, s: 0.76, tint, order: 3, ground: 0.18 }); // ROUND 3 (f865): was (42.2,-11.4), off-frame left — now just left of the globe, fully visible
    out.push({ key: 'f2World' + (f >= 910 ? 'nod' : 'idle') + (blinkAt(f, 13) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, FRIEND2, { expr0: f >= 910 ? 'grin' : 'smile',
        look: -0.3, blink: blinkAt(f, 13), seed: 13, facing: -1, headTilt: f >= 910 ? 8 : 2,
        L: 'hang', R: 'hang' }),
      x: 45.3, y: 0.18, z: -11.5, s: 0.76, tint, order: 3, ground: 0.18 }); // ROUND 3 (f865): was (45.8,-11.4)
    out.push({ key: 'f3World' + (blinkAt(f, 17) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, FRIEND3, { expr0: 'smile',
        look: -0.3, blink: blinkAt(f, 17), seed: 17, facing: -1, headTilt: 2,
        L: 'hang', R: 'hang' }),
      x: 44.5, y: 0.18, z: -12.4, s: 0.74, tint, order: 3, ground: 0.18 }); // ROUND 3 (f865): was (43,-12.4), off-frame left — now peeks between the globe and the hero (partly occluded; the frame only fits globe + hero + 2 full friends)
  } else { // LOOP-BACK: hero back at the phone in his f0 pose (swap masked — the camera has turned away from the globe by f933)
    out.push({ key: 'heroLoop' + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { drawPhone(p, false); T.poseFront(p, HERO, { expr0: 'neutral',
        look: 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 4,
        L: 'hang', R: { kind: 'grab', t: [440, 300] } }); },
      x: -52, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  }
  return out;
};

// ---------- 2D effects ----------
export const fxAt = (f, T) => {
  const out = [];
  const W_ = worldAt(f);
  // air waves (P6): thin fast blue streaks racing from the hero's mouth toward
  // the ear panel — x-range NARROW and centred on the P6 look axis (x=8).
  // Anchor y is LOW: the card's line sits ~1.1 m above the anchor, so y 0.3
  // puts the streaks at mouth height (~1.4 m).
  if (W_.airK > 0 && f < 742) {
    for (let i = 0; i < 4; i++) {
      const sd = i * 29 + 7;
      const x = 6 + ((sd * 13 + f * 1.6) % 5);
      out.push({ key: 'air' + i + '_' + Math.floor(f / 2), draw: (p) => { p.stroke([[80, 500], [520, 500]], 6, '#3a7ad8'); },
        x, y: 0.1 + i * 0.4, z: -9.6, s: 1.4, blob: false, shadow: false, alpha: 0.7 * W_.airK, order: 6 });
    }
  }
  // air waves to the friends (P8): same blue streaks, drifting hero -> friends.
  if (W_.airK > 0 && f >= 839) {
    for (let i = 0; i < 3; i++) {
      const sd = i * 31 + 11;
      const x = 30 + ((sd * 11 + f * 1.2) % 5);
      out.push({ key: 'airF' + i + '_' + Math.floor(f / 2), draw: (p) => { p.stroke([[80, 500], [520, 500]], 6, '#3a7ad8'); },
        x, y: 0.1 + i * 0.4, z: -10.4, s: 1.4, blob: false, shadow: false, alpha: 0.55 * W_.airK, order: 6 });
    }
  }
  return out;
};
