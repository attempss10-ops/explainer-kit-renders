// Shot plan for "Why Your Brain Deletes Memories" (short #2).
// ONE continuous city-street world, no cuts: a single global camera key list
// travels brain plaza -> plate station -> sidewalk crack (x=0) -> stranger faces (x=+22)
// -> road crossing (danger) -> night bedroom at the plaza -> opening framing.
// Voice: Warm Pebble avocado_v2:chip speed 112 (DONE, voice.mp3 29.37 s).
// RE-KEYED to real words.json (86 tokens): TOTAL 881 frames.
// Phrase spans from work/phrases.json; word frames = round(t*30).
export const FPS = 30, TOTAL = 881, DECK = 6;
export const SHOTS = [
  { id: 'hook', a: 0, b: 124, light: 'day' },
  { id: 'question', a: 140, b: 247, light: 'day' },
  { id: 'headfake', a: 259, b: 356, light: 'day' },
  { id: 'snap', a: 368, b: 405, light: 'day' },
  { id: 'plates', a: 418, b: 477, light: 'day' },
  { id: 'crack', a: 486, b: 535, light: 'day' },
  { id: 'faces', a: 538, b: 572, light: 'day' },
  { id: 'danger', a: 584, b: 686, light: 'day' },
  { id: 'night', a: 698, b: 740, light: 'night' },
  { id: 'keep', a: 749, b: 880, light: 'night' },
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

// ---------- lights: day -> night -> dawn, blended (no light cuts) ----------
// NOTE: "overheat with noise" is a METAPHOR. Never stage the brain hot/steaming/red-hot.
export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 55, fogFar: 720,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 40 },
  night: { az: 30, el: 38, sky: '#2a3550', ground: '#20242e', hemi: 0.66, sun: '#9fb4d8', sunI: 0.8, fog: '#1d2637', fogNear: 40, fogFar: 420,
    skyTop: '#0e1526', skyHor: '#2c3a58', sat: 0.95, waterDeep: '#14243a', waterShal: '#1c3050', glint: '#3a5a80', vig: 0.32, shadowExt: 34, gain: '#c8d4ee', lift: '#0a0e18' },
};
const blendL = (A, B, t) => {
  const L = {};
  for (const k of Object.keys(A)) {
    if (typeof A[k] === 'string' && A[k].startsWith('#')) L[k] = hexLerp(A[k], B[k] || A[k], t);
    else if (typeof A[k] === 'number') L[k] = lerp(A[k], B[k] ?? A[k], t);
    else L[k] = A[k];
  }
  if (t > 0.5) { if (B.gain) L.gain = B.gain; if (B.lift) L.lift = B.lift; }
  return L;
};
export const lightFor = (S, f) => {
  if (f < 690) return { ...LIGHTS.day };
  if (f < 715) return blendL(LIGHTS.day, LIGHTS.night, smooth(ramp(f, 690, 715)));
  if (f < 855) return { ...LIGHTS.night };
  if (f < 880) return blendL(LIGHTS.night, LIGHTS.day, smooth(ramp(f, 855, 880)));
  return { ...LIGHTS.day }; // f880 = pure day: blendL would carry night's gain/lift keys (day has none), darkening the loop-back frame ~21 levels
};

// ---------- one continuous camera path (arrivals on spoken words) ----------
// Stations (x along the street, all cards at z=-12.5 on the north strip):
// -55 brain plaza | -20 plates | 0 crack | +22 faces | +20 crossing | -55 night bedroom
const OPEN = { pos: [-49, 3.4, -6.5], look: [-56.5, 3.2, -13], fov: 52 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 124, pos: [-49, 3.6, -7], look: [-56.5, 3.2, -13], fov: 52 }, // hold through P1
  { f: 170, pos: [-51, 2.6, -6], look: [-56.6, 2.2, -12.5], fov: 50 }, // P2 arrival (mid 193)
  { f: 247, pos: [-51, 2.6, -6], look: [-56.6, 2.2, -12.5], fov: 50 }, // hold through P2
  { f: 280, pos: [-50, 3.4, -4], look: [-56.5, 2.8, -13], fov: 52 }, // P3 arrival (mid 307)
  { f: 356, pos: [-50, 3.4, -4], look: [-56.5, 2.8, -13], fov: 52 }, // hold through P3
  { f: 368, pos: [-49, 3.6, -7], look: [-56.5, 3.2, -13], fov: 52 }, // P4 pull-back; hold through the reveal
  { f: 405, pos: [-49, 3.6, -7], look: [-56.5, 3.2, -13], fov: 52 }, // hold through P4; travel east starts after it
  { f: 455, pos: [-17, 2.6, -6], look: [-20, 1.4, -12.5], fov: 46 }, // P5 arrival (license f463)
  { f: 477, pos: [-17, 2.6, -6], look: [-20, 1.4, -12.5], fov: 46 }, // hold through P5; travel to the crack starts after it
  { f: 504, pos: [-2, 2.6, -5.5], look: [0.8, 1.3, -12.5], fov: 46 }, // P6 arrival = crack contact (f503)
  { f: 535, pos: [-2, 2.6, -5.5], look: [0.8, 1.3, -12.5], fov: 46 }, // hold through P6; travel to faces starts after it
  { f: 552, pos: [15, 3.0, -2.5], look: [21, 1.7, -10.5], fov: 52 }, // P7 arrival (mid 555)
  { f: 572, pos: [15, 3.0, -2.5], look: [21, 1.7, -10.5], fov: 52 }, // hold through P7; travel to the crossing starts after it
  { f: 610, pos: [16, 3.4, -1], look: [20, 1.5, -6], fov: 48 }, // P8 arrival (mid 635)
  { f: 686, pos: [16, 3.4, -1], look: [20, 1.5, -6], fov: 48 }, // hold through P8; travel back west starts after it
  { f: 700, pos: [-49, 3.4, -5], look: [-55, 2.4, -12.5], fov: 48 }, // bedroom arrival (P9 starts f698)
  { f: 740, pos: [-49, 3.4, -5], look: [-55, 2.4, -12.5], fov: 48 }, // hold through P9
  { f: 800, pos: [-50, 3.2, -6], look: [-55, 2.6, -12.5], fov: 47 }, // P10 drift
  { f: 862, pos: [-49, 3.6, -6.5], look: [-56.5, 3.2, -13], fov: 52 }, // loop-back return starts (last ~19 f)
  { f: 880, ...OPEN }, // final frame = exact opening framing
];
export const camAt = (f) => {
  let c;
  if (f <= KEYS[0].f) c = { ...KEYS[0] };
  else if (f >= KEYS[KEYS.length - 1].f) c = { ...KEYS[KEYS.length - 1] };
  else for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
    // hold creep: gentle fov breathing inside hold segments (identical keys)
    // so settled shots never freeze — the kit's own rule ("every hold creeps").
    // Amplitude scales with hold length (constant creep rate); exactly 0 at
    // every key, so the f880 loop-back key stays exact OPEN.
    const same = JSON.stringify([a.pos, a.look, a.fov]) === JSON.stringify([b.pos, b.look, b.fov]);
    if (same) {
      const L = b.f - a.f, u = (f - a.f) / L;
      const amp = Math.min(0.02, 0.0003 * L);
      c.fov *= 1 - amp * (1 - Math.abs(2 * u - 1)); // triangle breathing: constant slope, 0 at both keys
    }
  }
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  if (f < 418) return { focus: dist(C.pos, [-56.5, 3.2, -13]), cinf: 5 };
  if (f < 486) return { focus: dist(C.pos, [-20, 1.4, -12.5]), cinf: 5 };
  if (f < 538) return { focus: dist(C.pos, [0, 1.2, -12.5]), cinf: 5 };
  if (f < 584) return { focus: dist(C.pos, [21, 1.7, -10.5]), cinf: 5 };
  if (f < 698) return { focus: dist(C.pos, [20, 1.5, -6]), cinf: 4 };
  return { focus: dist(C.pos, f >= 862 ? [-56.5, 3.2, -13] : [-55, 2.4, -12.5]), cinf: 5 };
};

// ---------- world state (hero animation drivers) ----------
export const worldAt = (f) => ({
  scene: 'city', night: f >= 710 && f < 855, traffic: 1, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
  scrub: f >= 6 && f < 125 ? ramp(f, 6, 30) : (f >= 698 ? 1 : 0),          // brain scrub brush active
  gaugeK: f < 286 || f >= 862 ? 0.15 : f < 351 ? ramp(f, 286, 351) : f < 392 ? 1 : 1 - ramp(f, 392, 407), // false-belief gauge
  noise: f >= 600 && f < 671 ? ramp(f, 600, 639) : 0,                     // clutter swarm (P8)
  carIn: f >= 634 && f < 686 ? ramp(f, 634, 671) : 0,                     // red danger car approach
  sleepScrub: f >= 698 ? ramp(f, 748, 780) : 0,                          // night chips dissolving
  dawn: f >= 855 ? ramp(f, 855, 880) : 0,
});

// ---------- cast (same base, told apart by clothes colour + hair/cap only) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const HERO = { jacket: '#2e7d6b', pants: '#232a3d', boots: '#e8e4da', skin: '#f5c9a0', hair: '#241a14', cap: '#e8b13a' };
const STR1 = { jacket: '#8c3b4a', pants: '#3b3f52', boots: '#4a3426', skin: '#ecd0b6', hair: '#3b2a20' };
const STR2 = { jacket: '#3f6fb5', pants: '#37414f', boots: '#e8e4da', skin: '#c99067', hair: '#1e1714', cap: '#33546e' };
const STR3 = { jacket: '#c96a2c', pants: '#2a3440', boots: '#20262e', skin: '#ffe2c2', hair: '#5a3b2a' };
const TOWNS = [HERO, STR1, STR2, STR3];

// ---------- small custom card drawings (design space 600x1000) ----------
const drawBrain = (p, cx, cy, s) => { // hero-scale brain model: pink wrinkled ovoid, fissure, cerebellum, stem
  p.ell(cx, cy, 185 * s, 140 * s, '#f0a3ab', 4);
  p.ell(cx - 30 * s, cy - 20 * s, 120 * s, 90 * s, '#f4b3ba', 0);
  p.stroke([[cx - 140 * s, cy - 40 * s], [cx - 90 * s, cy - 70 * s], [cx - 40 * s, cy - 30 * s], [cx + 10 * s, cy - 65 * s]], 6, '#d97a82');
  p.stroke([[cx - 120 * s, cy + 30 * s], [cx - 60 * s, cy + 60 * s], [cx, cy + 25 * s], [cx + 60 * s, cy + 55 * s]], 6, '#d97a82');
  p.stroke([[cx + 40 * s, cy - 90 * s], [cx + 90 * s, cy - 60 * s], [cx + 130 * s, cy - 90 * s]], 6, '#d97a82');
  p.stroke([[cx - 150 * s, cy + 80 * s], [cx - 100 * s, cy + 105 * s], [cx - 50 * s, cy + 85 * s]], 6, '#d97a82');
  p.stroke([[cx + 20 * s, cy + 90 * s], [cx + 70 * s, cy + 110 * s], [cx + 120 * s, cy + 85 * s]], 6, '#d97a82');
  p.stroke([[cx - 60 * s, cy - 110 * s], [cx - 10 * s, cy - 95 * s], [cx + 30 * s, cy - 115 * s]], 5, '#d97a82');
  p.stroke([[cx, cy - 135 * s], [cx - 6 * s, cy], [cx + 4 * s, cy + 130 * s]], 5, '#c96a72'); // longitudinal fissure
  p.ell(cx + 128 * s, cy + 108 * s, 55 * s, 38 * s, '#e88f97', 3); // cerebellum (fine ridges)
  p.stroke([[cx + 85 * s, cy + 95 * s], [cx + 130 * s, cy + 90 * s], [cx + 170 * s, cy + 100 * s]], 4, '#c96a72');
  p.stroke([[cx + 85 * s, cy + 112 * s], [cx + 130 * s, cy + 108 * s], [cx + 170 * s, cy + 116 * s]], 4, '#c96a72');
  p.stroke([[cx + 90 * s, cy + 126 * s], [cx + 130 * s, cy + 122 * s], [cx + 165 * s, cy + 128 * s]], 4, '#c96a72');
  p.poly([[cx - 22 * s, cy + 128 * s], [cx + 22 * s, cy + 128 * s], [cx + 14 * s, cy + 188 * s], [cx - 14 * s, cy + 188 * s]], '#e88f97', 3); // brainstem
  p.stroke([[cx, cy + 132 * s], [cx, cy + 180 * s]], 3, '#c96a72');
  p.stroke([[cx - 100 * s, cy - 100 * s], [cx - 40 * s, cy - 120 * s]], 3, '#c0303a'); // vessels
  p.stroke([[cx + 60 * s, cy + 40 * s], [cx + 120 * s, cy + 20 * s]], 3, '#c0303a');
};
const drawChip = (p, x, y, col, s = 1) => { // a memory chip: small rounded card with glyph lines
  p.poly([[x - 23 * s, y - 15 * s], [x + 23 * s, y - 15 * s], [x + 23 * s, y + 15 * s], [x - 23 * s, y + 15 * s]], col, 3);
  p.stroke([[x - 14 * s, y - 6 * s], [x + 14 * s, y - 6 * s]], 3, '#5a5f66');
  p.stroke([[x - 14 * s, y + 4 * s], [x + 4 * s, y + 4 * s]], 3, '#5a5f66');
};
const drawBrush = (p, x, y) => { // scrub brush: handle + bristles
  p.poly([[x - 8, y - 52], [x + 8, y - 52], [x + 8, y + 6], [x - 8, y + 6]], '#8a5a34', 3);
  p.poly([[x - 26, y + 6], [x + 26, y + 6], [x + 26, y + 26], [x - 26, y + 26]], '#e8b13a', 3);
  p.stroke([[x - 26, y + 26], [x + 26, y + 26]], 4, '#c9a15e');
};
const drawPlate = (p, x, y, w, h) => { // US license plate 12x6in, generic made-up number K7 4821
  p.poly([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], '#f2f6f8', 3);
  p.stroke([[x - w / 2 + 4, y - h / 2 + 4], [x + w / 2 - 4, y - h / 2 + 4], [x + w / 2 - 4, y + h / 2 - 4], [x - w / 2 + 4, y + h / 2 - 4]], 3, '#2f6fb5');
  p.dot(x - w / 2 + 12, y, 3, '#5a5f66'); p.dot(x + w / 2 - 12, y, 3, '#5a5f66');
  p.g.save(); p.g.fillStyle = '#1d2a38'; p.g.font = 'bold 34px sans-serif'; p.g.textAlign = 'center'; p.g.textBaseline = 'middle';
  p.g.fillText('K7 4821', x, y + 2); p.g.restore();
};
const drawCar = (p, x, y, col = '#c0303a', k = 2.2) => { // red car, side profile; y = ground line; k scales it to ~3 m on a 2.8 card
  const X = (dx) => x + dx * k, Y = (dy) => y + dy * k;
  p.poly([[X(-110), Y(-52)], [X(-104), Y(-96)], [X(-60), Y(-118)], [X(56), Y(-118)], [X(104), Y(-96)], [X(110), Y(-52)]], col, 4);
  p.poly([[X(-62), Y(-108)], [X(-40), Y(-152)], [X(44), Y(-152)], [X(62), Y(-108)]], '#2b3a48', 3);
  p.poly([[X(-56), Y(-110)], [X(-38), Y(-146)], [X(6), Y(-146)], [X(6), Y(-110)]], '#9fd4ff', 0);
  p.poly([[X(14), Y(-110)], [X(14), Y(-146)], [X(40), Y(-146)], [X(56), Y(-110)]], '#9fd4ff', 0);
  p.ell(X(-62), Y(-22), 26 * k, 26 * k, '#1d1f24', 3); p.dot(X(-62), Y(-22), 9 * k, '#8d949c');
  p.ell(X(62), Y(-22), 26 * k, 26 * k, '#1d1f24', 3); p.dot(X(62), Y(-22), 9 * k, '#8d949c');
  p.dot(X(108), Y(-72), 10 * k, '#fff6d8'); // headlight
};
const drawCrack = (p) => { // jagged random crack across one slab + straight control joints
  p.stroke([[300, 975], [330, 900], [310, 830], [345, 770], [330, 720]], 7, '#3a3f46');
  p.stroke([[330, 900], [360, 880], [385, 895]], 4, '#3a3f46');
  p.stroke([[60, 860], [540, 860]], 4, '#5a5f66');
  p.stroke([[150, 700], [150, 975]], 4, '#5a5f66');
  p.stroke([[470, 700], [470, 975]], 4, '#5a5f66');
};
const drawZ = (p, x, y, s) => { // a "Zzz" letter as filled bars (stroke-only version never appeared on screen)
  const b = 9 * s; // bar thickness
  p.poly([[x - 16 * s, y - 16 * s], [x + 16 * s, y - 16 * s], [x + 16 * s, y - 16 * s + b], [x - 16 * s, y - 16 * s + b]], '#cfe4ff', 0);
  p.poly([[x + 16 * s - b, y - 16 * s], [x + 16 * s, y - 16 * s], [x - 16 * s + b, y + 16 * s], [x - 16 * s, y + 16 * s]], '#cfe4ff', 0);
  p.poly([[x - 16 * s, y + 16 * s - b], [x + 16 * s, y + 16 * s - b], [x + 16 * s, y + 16 * s], [x - 16 * s, y + 16 * s]], '#cfe4ff', 0);
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const night = f >= 715 && f < 855;
  const tint = night ? '#c8d8f2' : '#ffffff';

  // ambient pedestrians on both sidewalks (world always in motion)
  out.push(...T.crowdWalk(7, { f, f0: 0, from: [-95, -9.2], to: [95, -9.2], speed: 1.35, zSpread: 1.0, head: 0.2 + (f % 600) / 2400,
    outfits: TOWNS, props: [null, 'bag', null, 'box', null, 'sack', null], groundY: 0.18, tint }));
  out.push(...T.crowdWalk(9, { f, f0: 0, from: [90, 8.8], to: [-90, 8.8], speed: 1.25, zSpread: 1.2, head: 0.35 + (f % 600) / 2400,
    outfits: TOWNS, props: ['bag', null, null, 'box', null], groundY: 0.18, tint }));

  // ---- brain plaza: BRAIN card (P1-P4, day) — hero-scale brain on a tall plinth ----
  // Card scale is world scale: the brain card is 5.85 m tall, the hero card 1.76 m.
  // They are separate cards so the hero stays life-size next to the monumental brain.
  if (f < 698 || f >= 862) {
    // LOOP-BACK: from f862 the plaza cards fade back in (alpha ramp) in their
    // exact f0 state (ef remaps the return leg to frame 0) while the bedroom
    // card fades out, so f880 matches f0. Without this the bedroom wall card
    // stayed in frame at f880 and the hero/brain never came back.
    const ef = f >= 862 ? 0 : f;
    const W_ = worldAt(f);
    const gaugeK = W_.gaugeK;
    const chipFade = ef < 53 ? 1 : Math.max(0, 1 - (ef - 53) / 13);       // the erased chip
    const chipFall = ef < 53 ? 0 : Math.min(26, (ef - 53) * 2);
    const burst = ef >= 392 ? ramp(ef, 392, 409) : 0;                     // P4 chips fly OUT
    const brushX = 150 + ((ef % 60) / 60) * 180;                          // scrub sweep, slow continuous (P1-P4 + loop-back)
    out.push({ key: 'brain' + f + q(gaugeK, 2) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => {
        // tall plinth, grounded: from the brain down to the card's ground line
        p.ell(300, 960, 170, 20, '#00000040', 0);
        p.poly([[180, 560], [420, 560], [420, 975], [180, 975]], '#8d949c', 4);
        p.poly([[170, 545], [430, 545], [420, 565], [180, 565]], '#aab6c0', 4);
        drawBrain(p, 300, 360, 1);
        // memory chips on/around the brain; P4 burst pushes them outward
        const chips = [[180, 300, '#8d949c'], [420, 280, '#8d949c'], [350, 180, '#8d949c'], [160, 180, '#e8b13a']];
        for (const [cx, cy, col] of chips) {
          const ox = burst * (cx - 300) * 1.6, oy = burst * (cy - 360) * 1.6 - burst * 40;
          p.g.save(); p.g.globalAlpha = 1 - burst * 0.7; drawChip(p, cx + ox, cy + oy, col); p.g.restore();
        }
        // the erased chip (P1): scrubbed off on "erasing", falls and dissolves
        if (ef < 76) {
          p.g.save(); p.g.globalAlpha = chipFade; drawChip(p, 220, 330 + chipFall, '#8d949c'); p.g.restore();
        }
        if (ef < 698) drawBrush(p, brushX, 330); // scrub brush sweeping while the brain is on screen in daylight
        // false-belief storage gauge ON the plinth face (P3): fills red to FULL on
        // "space", drains on "opposite"
        p.poly([[340, 640], [390, 640], [390, 920], [340, 920]], '#f2f6f8', 3);
        const gh = 270 * gaugeK;
        p.poly([[344, 916 - gh], [386, 916 - gh], [386, 916], [344, 916]], gaugeK > 0.95 ? '#c0303a' : '#e8b13a', 0);
      },
      x: -55, y: 0.18, z: -13.5, s: 2.6, tint, order: 3, ground: 0.18,
      alpha: f >= 862 ? ramp(f, 862, 880) : 1, blob: f < 862, shadow: f < 862 });

    // ---- brain plaza: HERO card (P1-P4) — life-size hero standing left of the brain ----
    const heroExpr = ef < 18 ? 'neutral' : ef < 53 ? 'curious' : ef < 125 ? 'nervous'
      : ef < 206 ? 'curious' : ef < 247 ? 'worried' : ef < 265 ? 'neutral'
      : ef < 392 ? 'squint' : ef < 400 ? 'shock' : 'relief';
    const heroArms = ef < 18 ? { L: 'hang', R: 'hang' }
      : ef < 125 ? { L: 'hang', R: 'point' }
      : ef < 206 ? { L: 'hang', R: { kind: 'grab', t: [430, 640] } }
      : ef < 265 ? { L: 'hang', R: 'hang' }
      : ef < 356 ? { L: 'hang', R: 'temple' } // gauge is on the brain card; hero thinks + watches it fill
      : { L: 'up', R: 'up' };
    out.push({ key: 'heroBrain' + f + heroExpr + (blinkAt(ef, 7) > 0 ? 'b' : ''),
      draw: (p) => {
        T.poseFront(p, HERO, { expr0: heroExpr, look: 0.35, blink: blinkAt(ef, 7), seed: 7,
          facing: 1, headTilt: ef < 247 ? -4 : 0, tilt: ef >= 392 ? 2 : 0, ...heroArms });
        // chip in the hero's hand (P2): drawn at the grab target, tossed away on "throw"
        if (ef >= 140 && ef < 206) drawChip(p, 430, 640, '#8d949c', 2.0);
      },
      x: -58.2, y: 0.18, z: -11.5, s: 0.78, tint, order: 3, ground: 0.18,
      alpha: f >= 862 ? ramp(f, 862, 880) : 1, blob: f < 862, shadow: f < 862 });
  }

  // ---- plate station card (P5): hero holds a license plate up ----
  if (f >= 418 && f < 486) {
    const tap = f >= 473 && f < 481 ? 3 : 0; // plate tilt on the tap word
    out.push({ key: 'plate' + f + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => {
        // hero first; the held plate is drawn AFTER him so it sits in front of
        // his torso, with his hands landing just outside its left/right edges
        T.poseFront(p, HERO, { expr0: f < 463 ? 'attentive' : f < 473 ? 'curious' : 'grin',
          look: 0.25, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 2,
          L: { kind: 'reach', t: [195, 645] }, R: { kind: 'reach', t: [405, 645] } });
        drawPlate(p, 300, 645 + tap, 200, 100);
      },
      x: -20, y: 0.18, z: -12.5, s: 0.78, tint, order: 3, ground: 0.18 });
  }

  // ---- sidewalk crack card (P6): hero seated on the kerb, tracing the crack ----
  if (f >= 486 && f < 538) {
    out.push({ key: 'crack' + f + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => {
        // pavement slabs as a receding ground plane + the jagged crack + a root-lifted slab edge
        p.poly([[20, 975], [580, 975], [540, 700], [60, 700]], '#b9b4a8', 3);
        drawCrack(p);
        // tree at the right edge (its root lifts the slab) — drawn AFTER the slab so
        // the trunk stays visible and the canopy is grounded instead of floating
        p.poly([[505, 590], [535, 590], [535, 975], [505, 975]], '#6a4a32', 3);
        p.ell(520, 600, 100, 80, '#5d8a3a', 3);
        p.ell(520, 545, 70, 50, '#6c9a42', 0);
        p.poly([[440, 860], [540, 860], [540, 878], [440, 878]], '#8d949c', 2); // lifted slab lip
        // kerb seat the hero sits on
        p.poly([[40, 780], [300, 780], [300, 840], [40, 840]], '#9a978e', 4);
        const trace = f < 503 ? 0 : Math.min(1, (f - 503) / 32); // fingertip travels down the crack (330,720)->(345,770) over f503-535
        T.poseFront(p, HERO, { at: [-140, 0], expr0: f < 503 ? 'curious' : f < 519 ? 'attentive' : 'worried',
          look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1, sit: { seatY: 792, face: 1 }, headTilt: 8,
          L: { kind: 'reach', t: [240, 730] }, R: { kind: 'reach', t: [330 + 15 * trace, 720 + 50 * trace] } });
      },
      x: 0, y: 0.18, z: -12.5, s: 1.4, tint, order: 3, ground: 0.18 });
  }

  // ---- stranger faces (P7): hero at the kerb, three strangers walk past ----
  // Station moved to x=+22 (was +34): the kit street tree at x=+34, z=-9.6 blocked
  // the whole framing there. Strangers walk west past the hero at x=19.5.
  if (f >= 538 && f < 584) {
    out.push({ key: 'heroFaces' + f + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: f < 558 ? 'attentive' : f < 567 ? 'curious' : 'neutral',
        look: 0.35, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 3, L: 'hang', R: 'pocket' }),
      x: 18.5, y: 0.18, z: -10.5, s: 0.78, tint, order: 3, ground: 0.18 });
    const strangers = [[STR1, 24, null], [STR2, 22, 'phone'], [STR3, 20, null]];
    strangers.forEach(([o, x0, prop], i) => {
      const x = x0 - (f - 538) * 0.03;
      out.push({ key: 'str' + i + f + (blinkAt(f, 11 + i) > 0 ? 'b' : ''),
        draw: (p) => T.poseFront(p, o, { expr0: 'neutral', look: i === 2 && f >= 560 ? -0.3 : 0.1,
          blink: blinkAt(f, 11 + i), seed: 11 + i, facing: -1,
          L: prop ? { kind: 'hold', prop, s: 2.4 } : 'hang', R: 'hang' }),
        x, y: 0.18, z: -9, s: 0.8, tint, order: 3, ground: 0.18 });
    });
  }

  // ---- road crossing (P8): hero mid-crossing, buried in noise chips ----
  if (f >= 584 && f < 698) {
    out.push({ key: 'danger' + f + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: f < 608 ? 'neutral' : f < 671 ? 'nervous' : 'shock',
        look: f < 671 ? 0.1 : 0.45, blink: f < 671 ? blinkAt(f, 7) : 0, seed: 7, facing: 1,
        headTilt: f < 671 ? 10 : -2, tilt: f >= 671 ? -3 : 0,
        L: f >= 671 ? 'belly' : 'hang', R: f >= 671 ? 'push' : 'hang' }),
      x: 20, y: 0.18, z: -5, s: 0.78, tint, order: 3, ground: 0.18 });
  }

  // ---- night bedroom card (P9-P10): sleeper + brain scrubbing above the bed ----
  if (f >= 698) {
    const W_ = worldAt(f);
    const breath = Math.sin((f * Math.PI * 2) / 120) * 4; // 4 s breath cycle
    const dissolve = W_.sleepScrub;                        // night chips dissolving
    const dawn = W_.dawn;
    out.push({ key: 'bed' + f + q(dissolve, 2) + q(dawn, 2) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => {
        // room wall behind the furniture, so the bed reads as a bedroom interior
        // (not a bed standing on the street); floor line at the bed's base
        p.poly([[0, 0], [600, 0], [600, 975], [0, 975]], '#3a3f5a', 0);
        p.stroke([[0, 880], [600, 880]], 4, '#2c3040');
        // window with moon (top-left), bedside table + clock + keep tray (right)
        p.poly([[70, 110], [230, 110], [230, 290], [70, 290]], '#2c3a58', 3);
        p.ell(150, 180, 34, 34, '#f4f1de', 0);
        p.poly([[470, 620], [560, 620], [560, 780], [470, 780]], '#8a5a34', 3);
        p.ell(515, 560, 24, 24, '#f2ede2', 3);
        p.stroke([[515, 560], [515, 542]], 3, '#2f333b');
        p.stroke([[515, 560], [528, 566]], 3, '#2f333b');
        p.poly([[480, 600], [550, 600], [550, 618], [480, 618]], '#a67c2e', 3); // keep tray (dark brass so the bright gold chip reads)
        // bed: frame, mattress, pillow, sleeper's head, breathing blanket
        p.poly([[50, 780], [550, 780], [550, 975], [50, 975]], '#5a3a24', 4);
        p.poly([[60, 800], [540, 800], [540, 880], [60, 880]], '#f2ede2', 3);
        p.poly([[80, 800], [220, 800], [220, 880], [80, 880]], '#ffffff', 3); // pillow
        p.ell(150, 840, 30, 26, '#f5c9a0', 3); // sleeper's head on the pillow
        p.stroke([[138, 838], [162, 838]], 3, '#2f333b'); // closed eye
        p.arc(150, 826, 30, 22, 180, 360, 5, '#241a14'); // hair
        // "Zzz" drifting up from the sleeper (painted on the wall card: standalone
        // fx cards at this spot never rendered — the position is occluded)
        if (f >= 710 && f < 790) {
          for (let i = 0; i < 2; i++) {
            const ph = ((f - 698 + i * 30) % 60) / 60;
            p.g.save(); p.g.globalAlpha = 0.9 - ph * 0.5;
            drawZ(p, 195 + i * 60, 760 - ph * 90, 1.2);
            p.g.restore();
          }
        }
        const topY = 835 + breath;
        p.poly([[200, topY], [540, topY], [540, 975], [200, 975]], '#7a8ab5', 4); // blanket
        p.stroke([[220, topY + 30], [520, topY + 30]], 4, '#5a6b8c');
        // small brain on its plinth above the bed, gently scrubbing
        p.poly([[400, 420], [500, 420], [490, 460], [410, 460]], '#8d949c', 3);
        drawBrain(p, 450, 300, 0.42);
        if (f < 710) drawBrush(p, 430 + ((f % 30) / 30) * 60, 250);
        // grey clutter chips dissolving one by one (P9)
        const nchips = [[380, 380], [500, 360], [440, 460], [330, 470]];
        nchips.forEach(([cx, cy], i) => {
          const a = Math.max(0, 1 - dissolve * 1.4 + i * 0.12);
          if (a > 0) { p.g.save(); p.g.globalAlpha = a; drawChip(p, cx, cy, '#8d949c', 0.8); p.g.restore(); }
        });
        // the gold keep-chip glows in the tray from P10 on (drawn here once seated)
        if (f >= 820) { p.g.save(); p.g.globalAlpha = 0.6 + 0.4 * Math.sin(f * 0.2); drawChip(p, 515, 592, '#e8b13a', 0.9); p.g.restore(); }
        // dawn warmth returns for the loop-back
        if (dawn > 0) { p.g.save(); p.g.globalAlpha = dawn * 0.25; p.poly([[0, 0], [600, 0], [600, 1000], [0, 1000]], '#ffd9a0', 0); p.g.restore(); }
      },
      x: -55, y: 0.18, z: -12.5, s: 2.2, tint, order: 3, ground: 0.18,
      alpha: 1 - ramp(f, 862, 880), blob: f < 862, shadow: f < 862 });
  }
  return out;
};

// ---------- 2D effects ----------
export const fxAt = (f, T) => {
  const out = [];
  // P2 tossed chip: arcs away from the hero's hand on "throw" (f206) and fades
  if (f >= 206 && f < 236) {
    const t = (f - 206) / 30;
    out.push({ key: 'toss' + f, draw: (p) => { p.g.save(); p.g.globalAlpha = 1 - t; drawChip(p, 300, 500, '#8d949c', 2.0); p.g.restore(); },
      x: -57.97 + t * 1.6, y: 0.81 + t * 0.8 - t * t * 0.6, z: -11.2, s: 0.72, blob: false, shadow: false, alpha: 1 - t, order: 6 });
  }
  // P8 noise swarm: grey chips orbit the hero at the crossing, thickening to "noise"
  if (f >= 600 && f < 671) {
    const n = 3 + Math.floor(ramp(f, 600, 639) * 4);
    for (let i = 0; i < n; i++) {
      const ang = f * 0.12 + i * 1.1, r = 1.1 + (i % 3) * 0.45;
      out.push({ key: 'nz' + i + f, draw: (p) => drawChip(p, 300, 500, '#8d949c', 2.0),
        x: 20 + Math.cos(ang) * r, y: 1.2 + Math.sin(ang * 1.7) * 0.7, z: -4.6 + Math.sin(ang) * 0.8,
        s: 0.72, blob: false, shadow: false, alpha: 0.9, order: 6 });
    }
  }
  // P8 red danger car: speeds in from the east, headlights on
  if (f >= 634 && f < 686) {
    const cx = 42 - (f - 634) * 0.57; // at 'danger' (f671) the whole car is in frame, looming over the hero — the near-miss reads
    out.push({ key: 'car' + f, draw: (p) => drawCar(p, 300, 960, '#c0303a'),
      x: cx, y: 0.02, z: -6.5, s: 2.8, blob: false, shadow: false, order: 5 });
  }
  // (P9 "Zzz" removed: standalone fx cards at the sleeper's head never rendered
  // in any configuration — see bed draw, where the Zzz is painted on the wall card)
  // P10 gold keep-chip: rises from the brain and seats in the tray (f799-820)
  if (f >= 799 && f < 820) {
    const t = smooth(ramp(f, 799, 820));
    out.push({ key: 'gold' + f, draw: (p) => { p.g.save(); p.g.globalAlpha = 0.7 + 0.3 * Math.sin(f * 0.3); drawChip(p, 300, 500, '#e8b13a', 2.0); p.g.restore(); },
      x: -55 + t * 1.06, y: 3.9 - t * 1.74, z: -12.2, s: 0.72, blob: false, shadow: false, order: 6 });
  }
  return out;
};
