// Shot plan for "Why Supermarkets Put Milk at the Back" — @ExplainerMaan short #7.
// ONE continuous supermarket interior (the store's power aisle, entrance to dairy
// wall), no cuts: a single global camera key list travels entrance -> mid-aisle
// -> fridge run -> "Wrong." -> footstep trail -> snack gauntlet -> dairy wall
// (milk grab) -> full basket -> milk held high over the billions -> opening framing.
// Voice: Warm Pebble avocado_v2:chip speed 112 — VOICED, 31.59 s.
// *** REAL TIMINGS *** — re-keyed 2026-12-10 from work/words.json (83 tokens).
// 10 phrases: P1 f0-105, P2 f110-180, P3 f196-320, P4 f334-413, P5 f429-439,
// P6 f454-538, P7 f552-700, P8 f706-736, P9 f751-879, P10 f888-943.
// TOTAL = 948 frames (31.6 s). Loop-back return folded into the final phrase:
// camera returns f929-947 (19f, briefcase pattern) ending on the exact OPEN
// framing — f947 is pixel-identical to f0 (no fades, no repeated spoken line).
// Staged EXACTLY as written (user order 2026-12-09 17:55). Research flags in
// REFERENCE_RESEARCH.md §0; wording unchanged.
export const FPS = 30, TOTAL = 948, DECK = 6;
export const SHOTS = [
  { id: 'enter', a: 0, b: 180, light: 'store' },    // P1 walk in (f0-105) + P2 milk & bread far away (f110-180), same entrance station
  { id: 'aisle', a: 196, b: 320, light: 'store' },  // P3 walk across the whole building
  { id: 'fridge', a: 334, b: 413, light: 'store' }, // P4 "just where the big refrigerators fit best"
  { id: 'wrong', a: 429, b: 439, light: 'store' },  // P5 "Wrong."
  { id: 'steps', a: 454, b: 538, light: 'store' },  // P6 millions studying your footsteps
  { id: 'gauntlet', a: 552, b: 879, light: 'store' }, // P7 past sixty shelves (f552-700) + P8 "deals," (f706-736) + P9 bright packaging… grab milk (f751-879)
  { id: 'basket', a: 888, b: 913, light: 'store' }, // P10a never leave with only one thing
  { id: 'billions', a: 914, b: 928, light: 'warm' }, // P10b single layout trick makes billions
  { id: 'loop', a: 929, b: 947, light: 'store' },   // loop-back return to S1 (19f, inside the final phrase)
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

// ---------- lights: bright fluorescent store throughout; warm lift for the billions reveal ----------
// Far distance stays bright in every light world (lit back wall + ceiling troffers); no light cuts, blends only.
export const LIGHTS = {
  store: { az: 140, el: 52, sky: '#c8d8e8', ground: '#8a8578', hemi: 1.25, sun: '#fff4e0', sunI: 2.0, fog: '#c8d8e8', fogNear: 60, fogFar: 700,
    skyTop: '#7aa8d8', skyHor: '#d8e8f8', sat: 1.05, waterDeep: '#1a4a7a', waterShal: '#3a7ab8', glint: '#e8f4ff', vig: 0.2, shadowExt: 40, sunDisc: '#fff4e0', sunSize: 0.05 },
  warm: { az: 130, el: 48, sky: '#c8b898', ground: '#8a7a68', hemi: 1.2, sun: '#ffe0a0', sunI: 2.3, fog: '#d8c8a8', fogNear: 60, fogFar: 700,
    skyTop: '#7a8ab8', skyHor: '#ffe8c0', sat: 1.06, waterDeep: '#1a4a7a', waterShal: '#3a7ab8', glint: '#ffeec8', vig: 0.2, shadowExt: 40, sunDisc: '#ffe0a0', sunSize: 0.06 },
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
  if (f < 900) return { ...LIGHTS.store };
  if (f < 914) return blendL(LIGHTS.store, LIGHTS.warm, smooth(ramp(f, 900, 914)));
  if (f < 929) return { ...LIGHTS.warm };
  return blendL(LIGHTS.warm, LIGHTS.store, smooth(ramp(f, 929, 947))); // loop-back restores store light, exact at f947
};

// ---------- one continuous camera path (hold key at each phrase end; travel only between phrases) ----------
// Stations (x along the power aisle, all actors at z≈-10):
// -52 entrance (P1) | -40 mid-aisle (P2/P3) | -28 fridge run (P4) | -16 "Wrong." (P5) |
// -4 footstep trail (P6) | +10 snack gauntlet (P7/P8) -> +26 dairy wall (milk grab f851) |
// +22 full basket (P10a) | +28 billions (P10b) | loop-back west to OPEN.
const OPEN = { pos: [-49.5, 2.0, -6.2], look: [-52, 1.6, -10], fov: 48 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 180, ...OPEN }, // hold through P2 (stepping in, empty basket, dairy wall far ahead)
  { f: 221, pos: [-37.5, 2.0, -6.2], look: [-40, 1.6, -10], fov: 48 }, // P3 arrival, 8 f before "walk" (f229)
  { f: 320, pos: [-37.5, 2.0, -6.2], look: [-40, 1.6, -10], fov: 48 }, // hold through P3
  { f: 360, pos: [-25.5, 2.0, -6.2], look: [-28, 1.7, -10], fov: 46 }, // P4 arrival, 8 f before "big" (f368)
  { f: 413, pos: [-25.5, 2.0, -6.2], look: [-28, 1.7, -10], fov: 46 }, // hold through P4
  { f: 430, pos: [-13.5, 2.0, -6.2], look: [-16, 1.6, -10], fov: 46 }, // P5 arrival, ON "Wrong" (f430) — the 1-word phrase leaves no room for an early arrival
  { f: 439, pos: [-13.5, 2.0, -6.2], look: [-16, 1.6, -10], fov: 46 }, // hold through P5
  { f: 472, pos: [-1.5, 2.0, -6.2], look: [-4, 1.7, -10], fov: 48 }, // P6 arrival, 8 f before "millions" (f480)
  { f: 538, pos: [-1.5, 2.0, -6.2], look: [-4, 1.7, -10], fov: 48 }, // hold through P6
  { f: 624, pos: [12.5, 2.0, -6.2], look: [10, 1.7, -10], fov: 48 }, // P7 arrival, 8 f before "sixty" (f632); the long leg walks the aisle with the shopper
  { f: 810, pos: [12.5, 2.0, -6.2], look: [10, 1.7, -10], fov: 48 }, // hold the gauntlet; travel to the dairy wall starts on the last shelves
  { f: 843, pos: [28.5, 2.0, -6.2], look: [26, 1.8, -10], fov: 46 }, // dairy arrival, 8 f before "grab" (f851)
  { f: 879, pos: [28.5, 2.0, -6.2], look: [26, 1.8, -10], fov: 46 }, // hold through the grab
  { f: 887, pos: [24.5, 2.0, -6.2], look: [22, 1.7, -10], fov: 48 }, // P10a arrival, 8 f before "never" (f895)
  { f: 900, pos: [24.5, 2.0, -6.2], look: [22, 1.7, -10], fov: 48 }, // hold through "never" (travel starts on "leave")
  { f: 914, pos: [30.5, 2.0, -6.2], look: [28, 1.8, -10], fov: 48 }, // P10b arrival, ON "that" (f914)
  { f: 928, pos: [30.5, 2.0, -6.2], look: [28, 1.8, -10], fov: 48 }, // hold through "trick… makes"
  { f: 947, ...OPEN }, // loop-back return to the exact opening framing (19 f leg)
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
  if (f >= 929) return { focus: dist(C.pos, [-52, 2.2, -10]), cinf: 5 }; // loop-back: opening focus
  if (f < 110) return { focus: dist(C.pos, [-52, 2.2, -10]), cinf: 5 };
  if (f < 196) return { focus: dist(C.pos, [-40, 2.0, -10]), cinf: 5 };
  if (f < 334) return { focus: dist(C.pos, [-28, 2.1, -10]), cinf: 5 };
  if (f < 454) return { focus: dist(C.pos, [-16, 2.0, -10]), cinf: 5 };
  if (f < 552) return { focus: dist(C.pos, [-4, 2.1, -10]), cinf: 5 };
  if (f < 888) return { focus: dist(C.pos, f < 810 ? [10, 2.1, -10] : [26, 2.2, -10]), cinf: 5 };
  if (f < 914) return { focus: dist(C.pos, [22, 2.0, -10]), cinf: 5 };
  return { focus: dist(C.pos, [28, 2.2, -10]), cinf: 5 };
};

// ---------- world state (hero animation drivers; geometry lives in main.js) ----------
// footK: footstep trail fade-in f454-497, stays lit after. doorK: fridge case door angle
// (0 shut -> 1 open f830-850). packK: snack pack lands in the basket on "snacks" f689.
// milkK: milk carton in the R hand from the grab f851. coinK: gold coins glint f920-940.
const footKAt = (f) => (f < 454 ? 0 : f < 497 ? (f - 454) / 43 : 1);
const doorKAt = (f) => (f < 830 ? 0 : f < 850 ? (f - 830) / 20 : 1);
const packKAt = (f) => (f < 689 ? 0 : 1);
const milkKAt = (f) => (f < 851 ? 0 : 1);
const coinKAt = (f) => (f < 920 ? 0 : f < 940 ? (f - 920) / 20 : 1);
export const worldAt = (f) => ({
  scene: 'market', night: false, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
  voiceProps: false, // hide #5's voice props — this short builds its own market layer
  footK: footKAt(f),
  doorK: doorKAt(f),
  packK: packKAt(f),
  milkK: milkKAt(f),
  coinK: coinKAt(f),
  globeK: 1,
});

// ---------- cast (same base, told apart by jacket colour + hair/cap only) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const HERO = { jacket: '#2a7a6a', pants: '#2a3440', boots: '#1a1a1a', skin: '#f5c9a0', hair: '#241a14', cap: '#1a1a1a' };
const AMB = [{ jacket: '#6a6a72', pants: '#2a3440', boots: '#20262e', skin: '#c99067', hair: '#1e1714' },
  { jacket: '#8a6a3a', pants: '#3b3f52', boots: '#4a3426', skin: '#ecd0b6', hair: '#3b2a20' },
  { jacket: '#4a5a7a', pants: '#2a3440', boots: '#20262e', skin: '#e8c39a', hair: '#5a3b2a' }];

// ---------- small custom card drawings (design space 600x1000; head centre ≈(300,318), shoulders y≈460, sole y=975) ----------
// The basket is drawn AFTER poseFront so it sits in front of the torso (hands grab
// the handle/rim at the matching targets, exactly as a real carried basket reads).
const drawBasket = (p, f, full) => {
  const swing = Math.sin(f * 0.35) * 3; // the basket swings gently with the step
  const g = p.g;
  // handle: two straight runs from the basket top corners to the L hand point
  // [235,640] — the hand grips the handle apex, so hand and handle always meet
  g.save(); g.strokeStyle = '#8a1a1a'; g.lineWidth = 10; g.lineCap = 'round';
  g.beginPath(); g.moveTo(160, 700); g.lineTo(235, 640 + swing * 0.3); g.lineTo(300, 700); g.stroke(); g.restore();
  // basket body: red trapezoid, wider at the top
  p.poly([[150, 700], [310, 700], [292, 830], [168, 830]], '#c03030', 3);
  p.poly([[162, 712], [298, 712], [290, 818], [170, 818]], '#a02828', 0);
  // horizontal ribs
  for (const y of [742, 774]) p.stroke([[156 + (y - 700) * 0.14, y], [304 - (y - 700) * 0.14, y]], 4, '#8a1a1a');
  if (full >= 1) { // P7: one red snack pack pokes out (lands on "snacks" f689)
    p.poly([[252, 660], [296, 660], [292, 706], [256, 706]], '#e83030', 3);
    p.poly([[258, 668], [290, 668], [288, 700], [260, 700]], '#ffd23a', 0);
  }
  if (full >= 2) { // P7: overflowing — milk carton + bread loaf + snack packs above the rim
    p.poly([[168, 640], [210, 640], [206, 706], [172, 706]], '#e83030', 3); // snack pack left
    p.poly([[172, 648], [206, 648], [204, 700], [174, 700]], '#ffd23a', 0);
    p.poly([[214, 622], [258, 622], [258, 706], [214, 706]], '#f5f5f5', 3); // milk carton, blue band
    p.poly([[214, 622], [258, 622], [258, 652], [214, 652]], '#2a6ab8', 0);
    const gg = p.g; gg.save(); gg.fillStyle = '#2a6ab8'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
    gg.font = '900 20px Arial'; gg.fillText('MILK', 236, 682); gg.restore();
    p.poly([[262, 648], [308, 648], [304, 706], [266, 706]], '#d8a860', 3); // bread loaf, golden
    p.poly([[266, 656], [304, 656], [302, 700], [268, 700]], '#b8873a', 0);
  }
};
// The milk carton, held up in the R hand (P8) or gripped at the chest (P6 grab):
// gable-top 1 L, 70x70x235 mm — drawn ~64x130 px so "MILK" stays legible.
const drawMilk = (p, f, x, y) => {
  const g = p.g;
  p.poly([[x - 32, y - 60], [x + 32, y - 60], [x + 32, y + 70], [x - 32, y + 70]], '#f5f5f5', 3); // carton body
  p.poly([[x - 32, y - 60], [x + 32, y - 60], [x + 18, y - 88], [x - 18, y - 88]], '#e8e8e8', 3); // gable roof
  p.poly([[x - 18, y - 88], [x + 18, y - 88], [x + 18, y - 96], [x - 18, y - 96]], '#d8d8d8', 2); // roof fin
  p.poly([[x - 32, y - 60], [x + 32, y - 60], [x + 32, y - 18], [x - 32, y - 18]], '#2a6ab8', 0); // blue band
  g.save(); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 30px Arial'; g.fillText('MILK', x, y - 38); g.restore();
  g.save(); g.fillStyle = '#2a6ab8'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 26px Arial'; g.fillText('MILK', x, y + 28); g.restore();
  p.ell(x + 24, y + 52, 5, 8, '#f5c9a0', 2); // R thumb on the carton edge
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';

  // ambient shoppers on the far aisle strip (z≈-12.2, behind the hero stations,
  // in front of the gondolas) — two lanes, opposite directions; kept out of the
  // settled shots' centres. Loop-back: frozen at the f0 spread.
  // STILLS FIX 2026-12-10: lane head bases re-phased (0.3->0.51, 0.2->0.02) —
  // at f626 both clusters sat on the P7 camera->hero ray (x≈8.6) and their heads
  // stacked on the hero's cap; at f792 lane 1 did the same. Verified numerically
  // (crowdWalk positions): every walker stays >=6.6 units off every hold's ray
  // point, and both clusters stay visible in the P6/P7 framings.
  if (f < 888 || f >= 929) {
    const cf = f >= 929 ? 0 : f;
    out.push(...T.crowdWalk(3, { f: cf, f0: 0, from: [-70, -12.2], to: [60, -12.2], speed: 1.1, zSpread: 0.4, head: 0.51 + (cf % 600) / 2400,
      outfits: AMB, props: [null, 'bag', null], groundY: 0, tint }));
    out.push(...T.crowdWalk(3, { f: cf, f0: 0, from: [55, -12.2], to: [-65, -12.2], speed: 1.0, zSpread: 0.4, head: 0.02 + (cf % 600) / 2400,
      outfits: AMB, props: ['bag', null, null], groundY: 0, tint }));
  }

  // ---- HERO ----
  // Re-keyed 2026-12-10 to real words.json. Phrase spans: P1 f0-105, P2 f110-180,
  // P3 f196-320, P4 f334-413, P5 f429-439, P6 f454-538, P7 f552-700, P8 f706-736,
  // P9 f751-879, P10 f888-943 (P10a basket display f888-913, P10b billions f914-928).
  if (f < 110) { // P1: stepping in through the doors, empty basket in L hand
    out.push({ key: 'heroIn' + 'idle' + Math.floor(f / 6) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: 'neutral',
        look: 0.15, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 4,
        tilt: 4, L: { kind: 'grab', t: [235, 640] }, R: 'hang' }); drawBasket(p, f, 0); },
      x: -52, y: 0, z: -10, s: 0.78, tint, order: 3, ground: 0 });
  } else if (f < 196) { // P2: milk & bread far away — smile on "bread" f126, neutral out on "possible" f169
    // STILLS FIX 2026-12-10: hero stays at the entrance x=-52 (was -40, behind the
    // OPEN camera — the hero was invisible for the whole of P2 at f145). The
    // camera holds OPEN through f180, so the hero must stay in its view.
    out.push({ key: 'heroFar' + (f >= 169 ? 'neut' : f >= 126 ? 'smile' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: f >= 169 ? 'neutral' : f >= 126 ? 'smile' : 'neutral',
        look: f >= 157 ? 0.3 : 0.15, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 4,
        tilt: 4, L: { kind: 'grab', t: [250, 700] },
        R: { kind: 'reach', t: [430, 460] } }); drawBasket(p, f, 0); },
      x: -52, y: 0, z: -10, s: 0.78, tint, order: 3, ground: 0 });
  } else if (f < 334) { // P3: the big question — nervous on "walk" f229, two fingers on "two" f288
    const nervous = f >= 229, two = f >= 288;
    out.push({ key: 'heroQ' + (two ? 'two' : nervous ? 'nerv' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: nervous ? (f >= 308 ? 'neutral' : 'nervous') : 'smile',
        look: 0.25, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: two ? 5 : 2,
        tilt: two ? -2 : 2,
        L: { kind: 'grab', t: [250, 700] },
        R: two ? { kind: 'reach', t: [440, 380] } : { kind: 'reach', t: [430, 460] } }); drawBasket(p, f, 0); },
      x: -40, y: 0, z: -10, s: 0.78, tint, order: 3, ground: 0 });
  } else if (f < 429) { // P4: pointing at the fridge run — stern on "refrigerators" f374
    const stern = f >= 374;
    out.push({ key: 'heroFridge' + (stern ? 'stern' : 'point') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: stern ? 'stern' : 'smile',
        look: stern ? 0.25 : 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: stern ? 2 : 5,
        L: { kind: 'grab', t: [235, 640] }, R: 'point' }); drawBasket(p, f, 0); },
      x: -28, y: 0, z: -10, s: 0.78, tint, order: 3, ground: 0 });
  } else if (f < 454) { // P5: "Wrong." — palm-out stop, head shake, direct address
    const shake = (f % 8 < 4) ? -4 : 4; // head shakes "no" across the phrase
    out.push({ key: 'heroNo' + Math.floor(f / 4) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: f >= 437 ? 'grin' : 'stern',
        look: 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: shake,
        tilt: -4, L: { kind: 'grab', t: [235, 640] }, R: { kind: 'push', t: [440, 320] } }); drawBasket(p, f, 0); }, // #6 Round 3 lesson: default push went horizontal across the chest and read as 'presenting right' — palm raised up-right of the head reads as STOP
      x: -16, y: 0, z: -10, s: 0.78, tint, order: 3, ground: 0 });
  } else if (f < 552) { // P6: looking down at the glowing footstep trail, pointing at it
    const nervous = f >= 522;
    out.push({ key: 'heroSteps' + (nervous ? 'nerv' : f >= 497 ? 'look' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: (nervous || f >= 497) ? 'nervous' : 'neutral', // 'grin' here read as delighted laughter in the prep audit — the dawning realisation wants neutral
        look: 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: f >= 497 ? 12 : 4,
        tilt: f >= 497 ? 5 : 2,
        L: { kind: 'grab', t: [235, 640] },
        R: f >= 522 ? { kind: 'reach', t: [420, 780] } : 'hang' }); drawBasket(p, f, 0); },
      x: -4, y: 0, z: -10, s: 0.78, tint, order: 3, ground: 0 });
  } else if (f < 810) { // P7+P8: walking the snack gauntlet, snack pack lands on "snacks" f689
    const pack = f >= 689;
    out.push({ key: 'heroGaunt' + (pack ? 'pack' : 'walk') + Math.floor(f / 6) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: f >= 689 ? 'smile' : 'stern',
        look: 0.25, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 4,
        tilt: 3, L: { kind: 'grab', t: [235, 640] },
        R: f >= 632 ? { kind: 'reach', t: [460, 600] } : 'hang' }); drawBasket(p, f, pack ? 1 : 0); },
      x: 10, y: 0, z: -10, s: 0.78, tint, order: 3, ground: 0 });
  } else if (f < 888) { // P9: at the dairy wall — hand pre-shapes, grabs the milk on "grab" f851
    const grabbed = f >= 851;
    out.push({ key: 'heroGrab' + (grabbed ? 'got' : 'reach') + Math.floor(f / 6) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: grabbed ? 'grin' : 'smile',
        look: 0.25, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 4,
        tilt: 5, L: { kind: 'grab', t: [235, 640] },
        R: { kind: 'grab', t: [470, 560] } }); drawBasket(p, f, 1); if (grabbed) drawMilk(p, f, 470, 560); },
      x: 26, y: 0, z: -10, s: 0.78, tint, order: 3, ground: 0 });
  } else if (f < 914) { // P10a: both hands lift the overflowing basket into display
    const nervous = f >= 895;
    out.push({ key: 'heroFull' + (nervous ? 'nerv' : 'show') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: nervous ? (f >= 910 ? 'smile' : 'nervous') : 'grin',
        look: f >= 908 ? 0.3 : 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 2,
        L: { kind: 'grab', t: [165, 690] }, R: { kind: 'grab', t: [300, 690] } }); // hands at the basket rim corners — inside the basket rect they vanished behind it (prep Round 1)
        // full basket drawn in front of the torso, both hands on its rim
        p.poly([[150, 700], [310, 700], [292, 830], [168, 830]], '#c03030', 3);
        p.poly([[162, 712], [298, 712], [290, 818], [170, 818]], '#a02828', 0);
        p.poly([[168, 640], [210, 640], [206, 706], [172, 706]], '#e83030', 3);
        p.poly([[172, 648], [206, 648], [204, 700], [174, 700]], '#ffd23a', 0);
        p.poly([[214, 622], [258, 622], [258, 706], [214, 706]], '#f5f5f5', 3);
        p.poly([[214, 622], [258, 622], [258, 652], [214, 652]], '#2a6ab8', 0);
        const gg = p.g; gg.save(); gg.fillStyle = '#2a6ab8'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; // white text on a white carton was illegible (prep Round 1)
        gg.font = '900 20px Arial'; gg.fillText('MILK', 236, 682); gg.restore();
        p.poly([[262, 648], [308, 648], [304, 706], [266, 706]], '#d8a860', 3);
        p.poly([[266, 656], [304, 656], [302, 700], [268, 700]], '#b8873a', 0);
      },
      x: 22, y: 0, z: -10, s: 0.78, tint, order: 3, ground: 0 });
  } else if (f < 929) { // P10b: milk held high in R, L palm open to the coins + "$" panel
    out.push({ key: 'heroBill' + (f >= 923 ? 'grin' : 'up') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: f >= 923 ? 'grin' : 'smile',
        look: 0.25, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 2,
        tilt: 3, L: 'offer', R: { kind: 'reach', t: [470, 280] } }); drawMilk(p, f, 470, 280); }, // [470,280] clears the head — [440,300] ran the forearm across the mouth (prep Round 1)
      x: 28, y: 0, z: -10, s: 0.78, tint, order: 3, ground: 0 });
    // the full basket sits on the floor at the hero's feet (set down for the reveal)
    out.push({ key: 'basketFloor', draw: (p) => { drawBasket(p, f, 2); },
      x: 27.6, y: 0, z: -10, s: 0.55, tint, order: 2, ground: 0 }); // was x=26.4, outside the P8 visible window (prep Round 1)
  } else { // LOOP-BACK: hero back at the entrance in his f0 pose (swap masked — the camera has turned away from the dairy wall by f929)
    out.push({ key: 'heroLoop' + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: 'neutral',
        look: 0.15, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 4,
        tilt: 4, L: { kind: 'grab', t: [235, 640] }, R: 'hang' }); drawBasket(p, 0, 0); }, // swing frozen at f0's value — otherwise f947 differs from f0 by ~1px of handle swing
      x: -52, y: 0, z: -10, s: 0.78, tint, order: 3, ground: 0 });
  }
  return out;
};

// ---------- 2D effects ----------
export const fxAt = (f, T) => {
  const out = [];
  // No weather in a supermarket. The world stays in motion via ambient shoppers,
  // the fridge-door swing, the lighting footstep trail and the coin glint (all in main.js).
  return out;
};
