// Shot plan for "Why Your Phone Battery Dies at 1%" — @ExplainerMaan short #6.
// ONE continuous cold winter city street (the kit's city world, cold-graded),
// no cuts: a single global camera key list travels scrolling phone -> % board
// -> battery-bar panel -> "Not quite." -> fuel tank vs voltmeter -> Li-ion
// cutaway -> phone shuts off -> trapped-charge panel -> opening framing.
// Voice: Warm Pebble avocado_v2:chip speed 112 — VOICED, 28.94 s.
// *** REAL TIMINGS *** — re-keyed 2026-12-09 from work/words.json (81 tokens,
// silence-align, cost 1.58). TOTAL = 868 frames (28.9 s); voice ends f864,
// loop-back return folded into the final phrase f849-867 (briefcase pattern).
// 9 phrases: P1 f0-145 | P2 f157-273 | P3 f288-397 | P4 f411-430 | P5 f440-568
// P6 f582-622 | P7 f629-681 | P8 f689-716 | P9 f725-863.
// Staged EXACTLY as written (user order 2026-12-09 17:55). Research flags in
// REFERENCE_RESEARCH.md §0; wording unchanged.
export const FPS = 30, TOTAL = 868, DECK = 6;
export const SHOTS = [
  { id: 'scroll', a: 0, b: 145, light: 'day' },    // P1 1% for 20 min, scrolling
  { id: 'board', a: 146, b: 273, light: 'cold' },  // P2 20% -> dead in the cold
  { id: 'bar', a: 274, b: 397, light: 'cold' },    // P3 percentage bar measuring electricity
  { id: 'notquite', a: 398, b: 430, light: 'cold' }, // P4 "Not quite."
  { id: 'gauge', a: 431, b: 568, light: 'cold' },  // P5 no fuel gauge, guessing from voltage
  { id: 'cell', a: 569, b: 716, light: 'cold' },   // P6-P8 freezing slows the reaction, voltage drops
  { id: 'shutoff', a: 717, b: 813, light: 'cold' }, // P9a panics and shuts off
  { id: 'trapped', a: 814, b: 848, light: 'warm' }, // P9b power still trapped inside
  { id: 'loop', a: 849, b: 867, light: 'day' },    // loop-back return to S1 (folded into final phrase)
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

// ---------- lights: neutral day at the scroll, cold blue for the freeze, warm amber for the trapped-charge reveal ----------
// Far distance stays bright in every light world (bright sky + skyline); no light cuts, blends only.
export const LIGHTS = {
  day: { az: 140, el: 52, sky: '#a8c8e8', ground: '#5a5a58', hemi: 1.15, sun: '#fff1dc', sunI: 2.2, fog: '#9ab8d8', fogNear: 60, fogFar: 700,
    skyTop: '#2a5a8a', skyHor: '#b8d8f0', sat: 1.05, waterDeep: '#1a4a7a', waterShal: '#3a7ab8', glint: '#e8f4ff', vig: 0.2, shadowExt: 40, sunDisc: '#fff1dc', sunSize: 0.05 },
  cold: { az: 150, el: 38, sky: '#b8c8d8', ground: '#565a60', hemi: 1.1, sun: '#e8f0ff', sunI: 1.9, fog: '#a8bdd0', fogNear: 60, fogFar: 700,
    skyTop: '#3a5a7a', skyHor: '#d8e4ee', sat: 1.0, waterDeep: '#1a4a7a', waterShal: '#3a7ab8', glint: '#d8ecff', vig: 0.2, shadowExt: 40, sunDisc: '#e8f0ff', sunSize: 0.05 },
  warm: { az: 130, el: 48, sky: '#b8a888', ground: '#5a5248', hemi: 1.1, sun: '#ffe0a0', sunI: 2.3, fog: '#c8b898', fogNear: 60, fogFar: 700,
    skyTop: '#3a5a7a', skyHor: '#e8d8b0', sat: 1.06, waterDeep: '#1a4a7a', waterShal: '#3a7ab8', glint: '#ffeec8', vig: 0.2, shadowExt: 40, sunDisc: '#ffe0a0', sunSize: 0.06 },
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
  if (f < 157) return { ...LIGHTS.day };
  if (f < 188) return blendL(LIGHTS.day, LIGHTS.cold, smooth(ramp(f, 157, 188)));
  if (f < 800) return { ...LIGHTS.cold };
  if (f < 830) return blendL(LIGHTS.cold, LIGHTS.warm, smooth(ramp(f, 800, 830)));
  if (f < 849) return { ...LIGHTS.warm };
  return blendL(LIGHTS.warm, LIGHTS.day, smooth(ramp(f, 849, 867))); // loop-back restores day
};

// ---------- one continuous camera path (hold key at each phrase end; travel only between phrases) ----------
// Stations (x along the north sidewalk, all actors at z≈-10):
// -52 scroll (P1) | -40 % board (P2) | -28 bar panel (P3) | -16 "Not quite." (P4) |
// -4 fuel vs voltmeter (P5) | +8 cell cutaway (P6) | +20 shutoff (P7) | +32 trapped core (P8) | loop-back west to OPEN.
const OPEN = { pos: [-49.5, 2.0, -6.2], look: [-52, 1.6, -10], fov: 48 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 145, ...OPEN }, // hold through P1 (phone at chest, bench + shopfront behind)
  { f: 175, pos: [-37.5, 2.0, -6.2], look: [-40, 1.6, -10], fov: 48 }, // P2 arrival, 8 f before "suddenly" (f183)
  { f: 273, pos: [-37.5, 2.0, -6.2], look: [-40, 1.6, -10], fov: 48 }, // hold through P2
  { f: 296, pos: [-25.5, 2.0, -6.2], look: [-28, 1.7, -10], fov: 46 }, // P3 arrival, 8 f before "percentage" (f304)
  { f: 397, pos: [-25.5, 2.0, -6.2], look: [-28, 1.7, -10], fov: 46 }, // hold through P3 (travel starts on "inside." f387)
  { f: 412, pos: [-13.5, 2.0, -6.2], look: [-16, 1.6, -10], fov: 46 }, // P4 arrival, ON "Not" (f412) — the 2-word phrase leaves no room for an early arrival
  { f: 430, pos: [-13.5, 2.0, -6.2], look: [-16, 1.6, -10], fov: 46 }, // hold through P4
  { f: 473, pos: [-1.5, 2.0, -6.2], look: [-4, 1.7, -10], fov: 48 }, // P5 arrival, 8 f before "fuel" (f481)
  { f: 568, pos: [-1.5, 2.0, -6.2], look: [-4, 1.7, -10], fov: 48 }, // hold through P5
  { f: 588, pos: [10.5, 2.0, -6.2], look: [8, 1.8, -10], fov: 46 }, // P6 arrival, 8 f before "freezing" (f596)
  { f: 716, pos: [10.5, 2.0, -6.2], look: [8, 1.8, -10], fov: 46 }, // hold through P6 (cell shot ends on "drops," f710)
  { f: 739, pos: [22.5, 2.0, -6.2], look: [20, 1.6, -10], fov: 46 }, // P7 arrival, 8 f before "panics" (f747)
  { f: 800, pos: [22.5, 2.0, -6.2], look: [20, 1.6, -10], fov: 46 }, // hold through P7 (travel to trapped starts after "there's" f802)
  { f: 814, pos: [34.5, 2.0, -6.2], look: [32, 1.8, -10], fov: 48 }, // P8 arrival, 8 f before "power" (f822)
  { f: 848, pos: [34.5, 2.0, -6.2], look: [32, 1.8, -10], fov: 48 }, // hold through P8 (voice ends f864; loop-back return f849-867)
  { f: 867, ...OPEN }, // loop-back return to the exact opening framing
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
  if (f >= 849) return { focus: dist(C.pos, [-52, 2.2, -10]), cinf: 5 }; // loop-back: opening focus
  if (f < 146) return { focus: dist(C.pos, [-52, 2.2, -10]), cinf: 5 };
  if (f < 274) return { focus: dist(C.pos, [-40, 2.0, -10]), cinf: 5 };
  if (f < 398) return { focus: dist(C.pos, [-28, 2.1, -10]), cinf: 5 };
  if (f < 431) return { focus: dist(C.pos, [-16, 2.0, -10]), cinf: 5 };
  if (f < 569) return { focus: dist(C.pos, [-4, 2.1, -10]), cinf: 5 };
  if (f < 717) return { focus: dist(C.pos, [8, 2.2, -10]), cinf: 5 };
  if (f < 814) return { focus: dist(C.pos, [20, 2.0, -10]), cinf: 5 };
  return { focus: dist(C.pos, [32, 2.2, -10]), cinf: 5 };
};

// ---------- world state (hero animation drivers; geometry lives in main.js) ----------
// needleDeg: voltmeter needle angle in radians (0 = straight up; negative = green/left, positive = red/right).
//   -0.7 resting green | hunts ±0.14 f521-555 | drops to +0.85 (dead) f669-710 | holds +0.85 after.
// ionSpeed: Li-ion drift speed 1 (warm) -> 0.05 (frozen stall).
// pct: the % board value (20 holds, plunges 20->0 f215-247, dark 0 after).
const needleDegAt = (f) => {
  if (f < 521) return -0.7;
  if (f < 555) return -0.55 + Math.sin(f * 0.9) * 0.14; // hunting for the value on "guessing" (f521-555)
  if (f < 636) return -0.3;
  if (f < 669) return lerp(-0.3, 0, (f - 636) / 33); // reaction slowing, needle sags
  if (f < 710) return lerp(0, 0.85, (f - 669) / 41); // voltage drops into the red
  return 0.85; // dead
};
const ionSpeedAt = (f) => {
  if (f < 582) return 1;
  if (f < 636) return lerp(1, 0.5, (f - 582) / 54);
  if (f < 669) return lerp(0.5, 0.15, (f - 636) / 33);
  if (f < 710) return lerp(0.15, 0.05, (f - 669) / 41);
  return 0.05; // stalled
};
const pctAt = (f) => {
  if (f < 215) return 20;
  if (f < 247) return Math.round(20 * (247 - f) / 32); // plunges 20->0 on "twenty" f215 -> "dead" f247
  return 0;
};
export const worldAt = (f) => ({
  scene: 'city', night: false, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
  voiceProps: false, // hide #5's voice props (mic stands, speaker, ear/skull panels, globe) — this short builds its own battery layer
  needleDeg: needleDegAt(f),
  ionSpeed: ionSpeedAt(f),
  pct: pctAt(f),
  pctDark: f >= 247 && f < 274 ? 1 : 0, // the board goes dark on "dead" (f247) through the end of P2
  trapK: f >= 814 ? 1 : 0, // the trapped-charge core glows from P8 on
  snowK: f < 157 ? 0 : f < 582 ? 0.6 : f < 814 ? 1 : 0.3, // light snow P2-P5, heavier P6-P7, easing in the warm P8
  globeK: 1,
});

// ---------- cast (same base, told apart by jacket colour + hair/cap only) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const HERO = { jacket: '#2a3a6a', pants: '#2a3440', boots: '#20262e', skin: '#f5c9a0', hair: '#241a14', cap: '#1a1a1a' };
const AMB = [{ jacket: '#6a6a72', pants: '#2a3440', boots: '#20262e', skin: '#c99067', hair: '#1e1714' },
  { jacket: '#8a6a3a', pants: '#3b3f52', boots: '#4a3426', skin: '#ecd0b6', hair: '#3b2a20' },
  { jacket: '#4a5a7a', pants: '#2a3440', boots: '#20262e', skin: '#e8c39a', hair: '#5a3b2a' }];

// ---------- small custom card drawings (design space 600x1000; head centre ≈(300,318), shoulders y≈460, sole y=975) ----------
// The phone is drawn AFTER poseFront so it sits in front of the torso (fingers wrap behind it,
// exactly as a real held phone reads); the R thumb is drawn on the screen by this function.
const drawPhone = (p, f, lit) => {
  const scroll = Math.floor(f / 6) % 4; // the feed scrolls: bars step upward every 6 frames
  p.poly([[376, 520], [484, 520], [484, 704], [376, 704]], '#1a1d24', 3); // phone body, held at chest (ROUND 1: the f0 phone read as a small dangling tag at the hip — enlarged ~1.2x and raised onto the chest)
  if (lit) {
    p.poly([[384, 532], [476, 532], [476, 692], [384, 692]], '#9fd4ff', 0); // lit screen
    // feed bars, scrolling upward
    for (let i = 0; i < 3; i++) {
      const y = 664 - ((i * 30 + scroll * 8) % 90);
      p.poly([[394, y - 12], [466, y - 12], [466, y + 8], [394, y + 8]], '#5a8ac8', 0);
    }
    // big "1%" + "20:00" timer, drawn with the raw canvas context (Pen has no text verb)
    const g = p.g; g.save(); g.fillStyle = '#1a3a6a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 56px Arial'; g.fillText('1%', 430, 584);
    g.font = '700 24px Arial'; g.fillText('20:00', 430, 626); g.restore();
    p.ell(462, 660, 9, 13, '#f5c9a0', 2); // R thumb on the screen edge, mid-scroll
  } else {
    p.poly([[384, 532], [476, 532], [476, 692], [384, 692]], '#0a0c10', 0); // BLACK screen on "shuts off"
  }
};
const drawPhoneLow = (p, f, lit) => { // phone held low at the side (P2): same body, lower on the card
  p.poly([[436, 700], [516, 700], [516, 852], [436, 852]], '#1a1d24', 3);
  if (lit) {
    p.poly([[443, 710], [509, 710], [509, 842], [443, 842]], '#9fd4ff', 0);
    const g = p.g; g.save(); g.fillStyle = '#1a3a6a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 40px Arial'; g.fillText('20%', 476, 762); g.restore();
  } else {
    p.poly([[443, 710], [509, 710], [509, 842], [443, 842]], '#0a0c10', 0);
  }
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';
  const shiver = (f >= 157 && f < 274) || (f >= 582 && f < 814); // cold phrases: small fast bob
  const bob = shiver ? Math.sin(f * 0.9) * 0.012 : 0;

  // ambient pedestrians on the far north strip (z≈-13, behind the hero stations,
  // in front of the shopfronts) — two lanes, opposite directions; kept out of the
  // settled shots' centres. Loop-back: frozen at the f0 spread.
  if (f < 717 || f >= 849) {
    const cf = f >= 824 ? 0 : f;
    out.push(...T.crowdWalk(3, { f: cf, f0: 0, from: [-70, -13], to: [60, -13], speed: 1.1, zSpread: 0.8, head: 0.3 + (cf % 600) / 2400,
      outfits: AMB, props: [null, 'bag', null], groundY: 0.18, tint }));
    out.push(...T.crowdWalk(3, { f: cf, f0: 0, from: [55, -13.8], to: [-65, -13.8], speed: 1.0, zSpread: 0.8, head: 0.2 + (cf % 600) / 2400,
      outfits: AMB, props: ['bag', null, null], groundY: 0.18, tint }));
  }

  // ---- HERO ----
  if (f < 146) { // P1: scrolling, phone cradled at chest, screen stuck on 1% + 20:00
    const smiling = f >= 70; // "twenty" f70, amused disbelief
    out.push({ key: 'heroScroll' + (smiling ? 'smile' : 'idle') + Math.floor(f / 6) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: smiling ? 'smile' : 'neutral',
        look: f >= 123 ? 0.3 : 0.15, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 8,
        L: { kind: 'grab', t: [388, 612] }, R: { kind: 'grab', t: [468, 612] } }); drawPhone(p, f, true); },
      x: -52, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 274) { // P2: shivering at the % board, phone low at the side, shock on "dead"
    const dead = f >= 247;
    out.push({ key: 'heroBoard' + (dead ? 'dead' : f >= 183 ? 'watch' : 'cold') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: dead ? 'shock' : f >= 183 ? 'nervous' : 'nervous',
        look: dead ? 0.3 : 0.2, blink: dead ? 0 : blinkAt(f, 7), seed: 7, facing: 1, headTilt: dead ? -6 : 4,
        tilt: 4, bob,
        L: 'cross', R: { kind: 'grab', t: [478, 782] } }); drawPhoneLow(p, f, !dead); },
      x: -40, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 398) { // P3: pointing at the battery-bar panel
    const stern = f >= 330; // "measuring" f330
    out.push({ key: 'heroBar' + (stern ? 'stern' : 'point') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: stern ? 'stern' : 'smile',
        look: stern ? 0.25 : 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: stern ? 2 : 5,
        L: 'hang', R: 'point' }),
      x: -28, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 431) { // P4: "Not quite." — palm-out stop, head shake, direct address
    const shake = (f % 8 < 4) ? -4 : 4; // head shakes "no" across the phrase
    out.push({ key: 'heroNo' + Math.floor(f / 4) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: f >= 421 ? 'smile' : 'stern', // "quite." f421
        look: 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: shake,
        tilt: -4, L: { kind: 'push', t: [440, 320] }, R: 'hang' }), // ROUND 3 (f433): default push went horizontal across the chest and read as 'presenting right' — palm raised up-right of the head (figure space) reads as STOP
      x: -16, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 569) { // P5: compare — L palm to the fuel tank, R palm to the voltmeter
    const volt = f >= 521; // "guessing" f521
    out.push({ key: 'heroGauge' + (volt ? 'volt' : f >= 488 ? 'fuel' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: volt ? 'grin' : 'neutral',
        look: volt ? 0.25 : -0.25, blink: blinkAt(f, 7), seed: 7, facing: 1,
        headTilt: volt ? 4 : -4, tilt: volt ? 3 : -3,
        L: f >= 481 ? 'offer' : 'hang', R: volt ? 'offer' : 'hang' }),
      x: -4, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 717) { // P6: pointing at the slowing ions in the cutaway, hugging against the cold
    const dazed = f >= 669; // "slows" f669
    out.push({ key: 'heroCell' + (dazed ? 'dazed' : 'watch') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: dazed ? 'dazed' : 'nervous',
        look: 0.25, blink: dazed ? 0.5 : blinkAt(f, 7), seed: 7, facing: 1, headTilt: 4,
        tilt: 4, bob, L: 'cross', R: 'point' }),
      x: 8, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 801) { // P7: panic — L hand to the head, phone screen goes BLACK on "shuts"
    const panicking = f >= 747, off = f >= 767; // "panics" f747, "shuts" f767
    out.push({ key: 'heroPanic' + (off ? 'off' : panicking ? 'panic' : 'worry') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: panicking ? (off ? 'pained' : 'shock') : 'nervous',
        look: panicking ? 0.3 : 0.2, blink: panicking ? 0 : blinkAt(f, 7), seed: 7, facing: 1,
        headTilt: panicking ? -8 : 4, tilt: panicking ? -5 : 3, bob,
        L: panicking ? 'cover' : 'hang',
        R: off ? { kind: 'reach', t: [490, 740] } : { kind: 'grab', t: [468, 612] } }); drawPhone(p, f, !off); },
      x: 20, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else if (f < 849) { // P8: arms wide open at the trapped-charge panel, relief
    out.push({ key: 'heroTrapped' + (f >= 836 ? 'relief' : 'turn') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, HERO, { expr0: f >= 836 ? 'relief' : 'smile', // "trapped" f836
        look: 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 2,
        L: f >= 822 ? 'offer' : 'hang', R: f >= 822 ? 'offer' : 'hang' }), // step forward on "power" f822
      x: 32, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  } else { // LOOP-BACK: hero back at the phone in his f0 pose (swap masked — the camera has turned away from the trapped panel by f849)
    out.push({ key: 'heroLoop' + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: 'neutral',
        look: 0.15, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 8,
        L: { kind: 'grab', t: [388, 612] }, R: { kind: 'grab', t: [468, 612] } }); drawPhone(p, f, true); },
      x: -52, y: 0.18, z: -10, s: 0.78, tint, order: 3, ground: 0.18 });
  }
  return out;
};

// ---------- 2D effects ----------
export const fxAt = (f, T) => {
  const out = [];
  const W_ = worldAt(f);
  // snowfall: white dots drifting down across the cold stations (P2, P6, P7 heaviest).
  // Keys change every 2 frames so the flakes fall; each card holds 4 flakes.
  if (W_.snowK > 0) {
    for (let i = 0; i < 6; i++) {
      const cx = -46 + i * 14; // spread across the street; the camera only ever sees the 2-3 cards near its station
      out.push({ key: 'snow' + i + '_' + Math.floor(f / 2), draw: (p) => {
        for (let j = 0; j < 4; j++) {
          const px = 60 + ((i * 97 + j * 173) % 480);
          const py = 40 + ((i * 61 + j * 211 + f * 9) % 900);
          p.ell(px, py, 11, 11, '#e8eef4', 0); // ROUND 2: r=7 white flakes were invisible against the pale sky — bigger, blue-grey
        }
      }, x: cx, y: 0.2, z: -9.2, s: 1.4, blob: false, shadow: false, alpha: 0.55 + 0.3 * W_.snowK, order: 6 });
    }
  }
  return out;
};
