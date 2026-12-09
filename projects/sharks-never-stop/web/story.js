// Shot plan for "Why Sharks Never Stop Swimming" — @ExplainerMaan short #8.
// ONE continuous underwater world (reef x=-52 to sinking station x=+22), no cuts:
// a single global camera key list travels with the shark — reef -> question ->
// lunge -> "no choice" -> gills -> flow -> sinking -> opening framing.
// Voice: Warm Pebble avocado_v2:chip speed 112 — voiced, 29.41 s.
// *** RE-KEYED 2026-12-10 *** — real words.json timings (88 words, 29.41 s).
// TOTAL = 882 frames. Word-onset frame = round(s x 30) from work/words.json.
// 7 phrases: P1 f0-130, P2 f131-280, P3 f281-372, P4 f373-439, P5 f440-582,
// P6 f583-745, P7 f746-881 (loop-back folded into P7, return leg f863-881).
// Key word onsets: Most 0, hover 17, still 51, water 69, rest. 114; So 131, why 137,
// sharks 162, moving 187, lives? 255; You'd 281, hunting 320, meal. 352; Actually, 373,
// no 409, choice. 417; Unlike 440, fish, 460, great 477, muscles 507, pump 526,
// gills. 563; The 583, breathe 625, forcing 646, open 688, mouths 702, swim. 723;
// If 746, stops 782, moving, 788, sink-it 831, suffocates. 847.
// Staged EXACTLY as written (user order 2026-12-09 17:55). Research flags in
// REFERENCE_RESEARCH.md §0; wording unchanged.
// REBUILT 2026-12-10: a VM restart wiped the /tmp staging dir where this prep
// lived (disk quota had blocked the project dir). Reconstructed in the project
// dir from the prep session record; stills re-rendered and re-verified after
// the rebuild (see PHRASE_AUDIT.md, "Stills audit").
export const FPS = 30, TOTAL = 882, DECK = -13;
export const SHOTS = [
  { id: 'reef', a: 0, b: 130, light: 'ocean' },     // P1 fish hovering still at rest (f0-130)
  { id: 'question', a: 131, b: 280, light: 'ocean' }, // P2 why must sharks keep moving (f131-280)
  { id: 'hunt', a: 281, b: 372, light: 'ocean' },   // P3 hunting head-fake (f281-372)
  { id: 'nochoice', a: 373, b: 439, light: 'ocean' }, // P4 "Actually, they have no choice." (f373-439)
  { id: 'gills', a: 440, b: 582, light: 'ocean' },  // P5 no muscles to pump water over the gills (f440-582)
  { id: 'flow', a: 583, b: 745, light: 'ocean' },   // P6 breathing by forcing water through the mouth (f583-745)
  { id: 'sink', a: 746, b: 881, light: 'deep' },    // P7 stop = sink + suffocate (f746-881); loop-back folded in, return leg f863-881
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

// ---------- lights: bright blue photic zone throughout; deep/dark lift for the sinking ----------
// Far distance stays naturally lit blue in every light world (never a black void).
export const LIGHTS = {
  ocean: { az: 140, el: 52, sky: '#7ab8d8', ground: '#5a8aaa', hemi: 1.2, sun: '#e8f4ff', sunI: 2.0, fog: '#5a9ac8', fogNear: 40, fogFar: 300,
    skyTop: '#2a7ab8', skyHor: '#8ac8e8', sat: 1.05, waterDeep: '#1a5a8a', waterShal: '#3a8ab8', glint: '#e8f4ff', vig: 0.2, shadowExt: 40 },
  deep: { az: 140, el: 40, sky: '#2a5a7a', ground: '#3a5a7a', hemi: 0.9, sun: '#b8d8e8', sunI: 1.2, fog: '#2a5a7a', fogNear: 30, fogFar: 250,
    skyTop: '#1a3a5a', skyHor: '#3a6a8a', sat: 1.0, waterDeep: '#123a5a', waterShal: '#2a5a7a', glint: '#b8d8e8', vig: 0.3, shadowExt: 40 },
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
  if (f < 746) return { ...LIGHTS.ocean };
  if (f < 782) return blendL(LIGHTS.ocean, LIGHTS.deep, smooth(ramp(f, 746, 782))); // the water darkens as the shark stops and sinks
  if (f < 863) return { ...LIGHTS.deep };
  return blendL(LIGHTS.deep, LIGHTS.ocean, smooth(ramp(f, 863, 881))); // loop-back restores ocean light, exact at f881
};

// ---------- one continuous camera path (hold key at each phrase end; travel only between phrases) ----------
// Stations (x along the reef wall, all actors at z≈-10):
// -52 reef (P1) | -40 question (P2) | -28 lunge (P3) | -16 "no choice" (P4) |
// tracking -6 -> 0 gills (P5) | +12 flow (P6) | +23 sinking (P7) | loop-back west to OPEN.
// The portrait frame is only ~2.5 m wide at the shark's depth (horizontal fov
// ~28°), so the camera sits at z=-4.0 (pulled back from -6.2 in the prep
// Round 2 fix) and the look target splits the diver and the shark's head.
const OPEN = { pos: [-49.5, 2.2, -4.0], look: [-52, 2.0, -10], fov: 48 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 120, ...OPEN }, // hold through P1 (the reef, the hovering school)
  { f: 155, pos: [-37.5, 2.2, -4.0], look: [-39.5, 2.0, -11], fov: 48 }, // P2 arrival (travel f120-155, settles for "sharks have to keep moving" f162)
  { f: 267, pos: [-37.5, 2.2, -4.0], look: [-39.5, 2.0, -11], fov: 48 }, // hold through P2
  { f: 312, pos: [-25.5, 2.2, -4.0], look: [-27.5, 2.0, -10.5], fov: 46 }, // P3 arrival, 8 f before "hunting" (f320)
  { f: 358, pos: [-25.5, 2.2, -4.0], look: [-27.5, 2.0, -10.5], fov: 46 }, // hold through P3
  { f: 405, pos: [-13.5, 2.2, -4.0], look: [-15.3, 2.0, -10.5], fov: 46 }, // P4 arrival, 4 f before "no" (f409)
  { f: 425, pos: [-13.5, 2.2, -4.0], look: [-15.3, 2.0, -10.5], fov: 46 }, // hold through P4
  { f: 449, pos: [-6.0, 2.4, -4.0], look: [-4.4, 2.0, -10.5], fov: 46 }, // P5 tracking start (the camera drifts east with the shark's head)
  { f: 568, pos: [-0.5, 2.4, -4.0], look: [1.4, 2.0, -10.5], fov: 46 }, // P5 tracking end
  { f: 583, pos: [12.5, 2.2, -4.0], look: [12.4, 2.0, -10], fov: 48 }, // P6 arrival — 13 m in 15 f (f568-583), slower than the old 9 f whip
  { f: 729, pos: [12.5, 2.2, -4.0], look: [12.4, 2.0, -10], fov: 48 }, // hold through P6
  { f: 742, pos: [24.5, 2.0, -4.0], look: [23.0, 1.6, -10], fov: 48 }, // P7 arrival, set well before "stops" (f782 is the stop; the camera is set by f742)
  { f: 863, pos: [24.5, 1.4, -4.0], look: [23.0, 0.2, -10], fov: 48 }, // the camera descends as the shark sinks
  { f: 881, ...OPEN }, // loop-back return to the exact opening framing (18 f leg)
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

// ---------- the shark's path (the shark never stops until f782 — that is the point) ----------
// swimK: tail-beat 0..1.4 (1.4 = the P3 lunge). flowK: ram-flow 0..1 (the water
// streaming mouth -> gills -> slits). sinkK: 0..1 (sinks ~4 m, nose down 8°).
// Head = centre + 2.2 m; snout tip = centre + 2.65 m. The shark's near flank
// sits at z = centre z + 0.55, so the diver (z=-9.2 in P5-P7) stays in front.
const SHARK_KEYS = [
  { f: 0, x: -30, y: 2.5, z: -16, swimK: 0.5, flowK: 0, sinkK: 0 },   // P1: distant, fogged, cruising past the reef
  { f: 120, x: -44, y: 2.0, z: -14, swimK: 0.8, flowK: 0, sinkK: 0 },
  { f: 131, x: -46.7, y: 2.0, z: -13.5, swimK: 1.0, flowK: 0.4, sinkK: 0 }, // P2: cruise, head near the look x
  { f: 267, x: -34.7, y: 2.0, z: -13.5, swimK: 1.0, flowK: 0.4, sinkK: 0 },
  { f: 281, x: -34.5, y: 2.0, z: -11.5, swimK: 1.4, flowK: 0.5, sinkK: 0 }, // P3: the lunge (tail-beat max)
  { f: 305, x: -31.5, y: 2.0, z: -11.5, swimK: 1.4, flowK: 0.5, sinkK: 0 },
  { f: 335, x: -25.5, y: 2.0, z: -11.5, swimK: 1.4, flowK: 0.5, sinkK: 0 },
  { f: 358, x: -22.5, y: 2.0, z: -11.5, swimK: 1.4, flowK: 0.5, sinkK: 0 },
  { f: 373, x: -19.5, y: 2.0, z: -11.5, swimK: 1.0, flowK: 0.5, sinkK: 0 }, // P4: steady cruise, "no choice"
  { f: 425, x: -14.0, y: 2.0, z: -11.5, swimK: 1.0, flowK: 0.5, sinkK: 0 },
  { f: 440, x: -14.0, y: 2.0, z: -11, swimK: 1.0, flowK: 1, sinkK: 0 }, // P5: flow on full — the gill demo
  { f: 449, x: -5.66, y: 2.0, z: -11, swimK: 1.0, flowK: 1, sinkK: 0 }, // the shark surges ~8 m in 9 f to catch the tracking shot (masked by the simultaneous camera travel; disclosed in PREP_STATUS.md)
  { f: 568, x: 0, y: 2.0, z: -11, swimK: 1.0, flowK: 1, sinkK: 0 },
  { f: 583, x: 8, y: 2.0, z: -10.5, swimK: 1.0, flowK: 1, sinkK: 0 },   // P6: flow demo, streaks streaming
  { f: 729, x: 14, y: 2.0, z: -10.5, swimK: 1.0, flowK: 1, sinkK: 0 },
  { f: 746, x: 20, y: 2.0, z: -10.5, swimK: 1.0, flowK: 1, sinkK: 0 },  // P7: still swimming at the phrase start
  { f: 782, x: 22, y: 1.8, z: -10.5, swimK: 0, flowK: 0.3, sinkK: 0.1 },// tail stops on "stops" f782
  { f: 825, x: 22, y: -0.2, z: -10.5, swimK: 0, flowK: 0, sinkK: 0.7 },  // flow dead, sinking (deepened from y 0.6 after the stills re-check: at y 0.6 the shark's back met the diver's feet on "sink-it" and read as standing on the shark)
  { f: 877, x: 22, y: -2.0, z: -10.5, swimK: 0, flowK: 0, sinkK: 1 },   // sunk ~4 m, nose down
];
export const sharkAt = (f) => {
  let a = SHARK_KEYS[0], b = SHARK_KEYS[SHARK_KEYS.length - 1];
  if (f <= SHARK_KEYS[0].f) return { ...a, pitch: -a.sinkK * 0.14 };
  if (f >= b.f) return { ...b, pitch: -b.sinkK * 0.14 };
  for (let i = 0; i < SHARK_KEYS.length - 1; i++) if (f >= SHARK_KEYS[i].f && f <= SHARK_KEYS[i + 1].f) { a = SHARK_KEYS[i]; b = SHARK_KEYS[i + 1]; break; }
  const t = smooth((f - a.f) / (b.f - a.f));
  const o = {};
  for (const k of ['x', 'y', 'z', 'swimK', 'flowK', 'sinkK']) o[k] = lerp(a[k], b[k], t);
  o.pitch = -o.sinkK * 0.14; // nose down 8° at full sink
  return o;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f), S = sharkAt(f);
  if (f >= 863) return { focus: dist(C.pos, [-52, 2.2, -10]), cinf: 5 }; // loop-back: opening focus
  if (f < 131) return { focus: dist(C.pos, [-52, 2.2, -10]), cinf: 5 };
  if (f < 281) return { focus: dist(C.pos, [-39.5, 2.0, -11]), cinf: 5 };
  if (f < 373) return { focus: dist(C.pos, [-27.5, 2.0, -10.5]), cinf: 5 };
  if (f < 440) return { focus: dist(C.pos, [-15.3, 2.0, -10.5]), cinf: 5 };
  if (f < 583) return { focus: dist(C.pos, [S.x + 2.2, 2.0, -11]), cinf: 5 }; // P5: focus on the shark's head
  if (f < 746) return { focus: dist(C.pos, [S.x + 2.2, 2.0, -10.5]), cinf: 5 }; // P6: focus on the shark's head
  return { focus: dist(C.pos, [S.x + 2.2, 2.0, -10.5]), cinf: 5 }; // P7: focus on the shark's head
};

// ---------- the diver's path (mirrors actorsAt; used by worldAt for the bubbles) ----------
const diverAt = (f) => {
  const S = sharkAt(f);
  if (f < 131) return { x: -52, y: 0.9, z: -10 };
  if (f < 281) return { x: -40, y: 0.9, z: -10 };
  if (f < 373) return { x: -28, y: 0.9, z: -10 };
  if (f < 440) return { x: -16, y: 0.9, z: -10 };
  if (f < 583) return { x: S.x, y: 0.9, z: -9.2 };
  if (f < 746) return { x: S.x + 0.6, y: 0.9, z: -9.2 };
  if (f < 863) return { x: S.x + 0.4, y: 0.9, z: -9.2 };
  return { x: -52, y: 0.9, z: -10 };
};

// ---------- world state (shark + school + flee drivers; geometry lives in main.js) ----------
// schoolK: the reef-fish school hovers at the reef (P1 + loop-back). fleeK: the
// fleeing fish bolt on the P3 lunge. bubbleK: regulator bubbles, always on.
export const worldAt = (f) => ({
  scene: 'ocean', night: false, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
  shark: sharkAt(f),
  diver: diverAt(f),
  schoolK: (f < 131 || f >= 863) ? 1 : 0,
  fleeK: (f >= 281 && f < 373) ? 1 : 0,
  bubbleK: 1,
});

// ---------- cast (same base, told apart by jacket colour + hair/cap only) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
// The diver: teal wetsuit + yellow stripe, black mask (translucent lens — the
// eyes stay visible), snorkel, tank straps, regulator hose, yellow fin blades.
const DIVER = { jacket: '#1f6a6a', pants: '#1f6a6a', boots: '#e8b13a', skin: '#f5c9a0', hair: '#241a14' };

// ---------- small custom card drawings (design space 600x1000; head centre ≈(300,318), shoulders y≈460, sole y=975) ----------
// Manual rounded-rect (the kit's p has no roundRect): used for the mask + lens.
const rrect = (g, x, y, w, h, r) => {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
  g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
  g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
  g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath();
};
// Scuba gear, drawn AFTER poseFront so it sits on top of the wetsuit: mask
// (black frame + translucent lens over the eyes), snorkel tube, tank straps,
// regulator hose from the mouth to the chest, yellow stripe, yellow fin blades.
const drawScuba = (p, f) => {
  const g = p.g;
  // mask: translucent lens first, then the frame as a STROKE (a filled frame
  // hides the eyes — the rebuild's first pass painted the mask opaque)
  g.save(); g.fillStyle = 'rgba(180,220,240,0.35)'; rrect(g, 222, 276, 156, 58, 16); g.fill(); g.restore();
  g.save(); g.strokeStyle = '#11151f'; g.lineWidth = 10; rrect(g, 212, 268, 176, 74, 22); g.stroke(); g.restore();
  g.save(); g.strokeStyle = '#11151f'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(212, 305); g.lineTo(196, 305); g.stroke(); g.restore(); // mask strap, left
  g.save(); g.strokeStyle = '#11151f'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(388, 305); g.lineTo(404, 305); g.stroke(); g.restore(); // mask strap, right
  // snorkel: tube up from the mask's right edge, mouthpiece curving to the mouth
  g.save(); g.strokeStyle = '#2a4a5a'; g.lineWidth = 10; g.lineCap = 'round';
  g.beginPath(); g.moveTo(392, 292); g.lineTo(412, 190); g.stroke(); g.restore();
  g.save(); g.fillStyle = '#2a4a5a'; p.ell(412, 186, 8, 12, '#2a4a5a', 0); g.restore();
  g.save(); g.strokeStyle = '#2a4a5a'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(388, 300); g.quadraticCurveTo(360, 360, 322, 392); g.stroke(); g.restore(); // mouthpiece to the mouth
  // tank straps over the shoulders
  g.save(); g.strokeStyle = '#14242e'; g.lineWidth = 12; g.lineCap = 'round';
  g.beginPath(); g.moveTo(248, 470); g.lineTo(272, 600); g.stroke();
  g.beginPath(); g.moveTo(352, 470); g.lineTo(328, 600); g.stroke(); g.restore();
  // regulator hose: mouth -> chest
  g.save(); g.strokeStyle = '#2a4a5a'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(310, 400); g.quadraticCurveTo(360, 470, 340, 540); g.stroke(); g.restore();
  // yellow stripe across the chest
  p.poly([[238, 520], [362, 520], [362, 546], [238, 546]], '#e8b13a', 0);
  // yellow fin blades at the feet (two trapezoids, splayed with the kick)
  const kick = Math.sin(f * 0.35) * 6;
  p.poly([[238, 880], [292, 880], [306 + kick, 972], [224 + kick, 972]], '#e8b13a', 3);
  p.poly([[308, 880], [362, 880], [376 - kick, 972], [294 - kick, 972]], '#e8b13a', 3);
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#cfe8f2'; // underwater tint on the diver card
  const bob = Math.sin(f * 0.11) * 0.02; // gentle hover bob (never frozen — static holds freeze on the final MP4)

  if (f < 131) { // P1: at the reef, pointing at the hovering school — calm, restful
    out.push({ key: 'diverRest' + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, DIVER, { expr0: 'neutral',
        look: f >= 69 ? 0.2 : 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 4,
        tilt: 3, bob, L: 'hang', R: 'point' }); drawScuba(p, f); },
      x: -52, y: 0.9, z: -10, s: 0.78, tint, order: 3, ground: 0, blob: false });
  } else if (f < 281) { // P2: open arms, the big question
    const nervous = f >= 187;
    out.push({ key: 'diverQ' + (nervous ? 'nerv' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, DIVER, { expr0: nervous ? (f >= 255 ? 'neutral' : 'nervous') : 'smile',
        look: 0.25, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: nervous ? 5 : 2,
        tilt: 2, bob, L: 'offer', R: { kind: 'reach', t: [440, 420] } }); drawScuba(p, f); },
      x: -40, y: 0.9, z: -10, s: 0.78, tint, order: 3, ground: 0, blob: false });
  } else if (f < 373) { // P3: pointing, tracking the lunge
    const grinning = f >= 320;
    out.push({ key: 'diverHunt' + (grinning ? 'grin' : 'point') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, DIVER, { expr0: grinning ? 'grin' : 'smile',
        look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 4,
        tilt: 4, bob, L: 'hang', R: 'point' }); drawScuba(p, f); },
      x: -28, y: 0.9, z: -10, s: 0.78, tint, order: 3, ground: 0, blob: false });
  } else if (f < 440) { // P4: "Actually, they have no choice." — palm-out stop + shrug
    const shake = (f % 8 < 4) ? -4 : 4; // head shakes "no" across the phrase
    out.push({ key: 'diverNo' + Math.floor(f / 4) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, DIVER, { expr0: f >= 417 ? 'grin' : 'stern',
        look: 0.2, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: shake,
        tilt: -4, bob, L: f >= 417 ? 'offer' : 'hang', R: { kind: 'push', t: [440, 320] } }); drawScuba(p, f); },
      x: -16, y: 0.9, z: -10, s: 0.78, tint, order: 3, ground: 0, blob: false });
  } else if (f < 583) { // P5: pointing at the gill slits
    const stern = f >= 526;
    out.push({ key: 'diverGills' + (stern ? 'stern' : 'point') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, DIVER, { expr0: stern ? 'stern' : 'neutral',
        look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 5,
        tilt: 4, bob, L: 'hang', R: { kind: 'reach', t: [440, 460] } }); drawScuba(p, f); },
      x: sharkAt(f).x, y: 0.9, z: -9.2, s: 0.78, tint, order: 3, ground: 0, blob: false }); // REBUILD (Round 5): diver swims beside the head (headX - 2.2) — his head clears the gill slits he points at; z=-9.2 keeps him in front of the shark's near flank (-9.9)
  } else if (f < 746) { // P6: tracing the flow path mouth -> gills -> slits
    const grinning = f >= 702;
    out.push({ key: 'diverFlow' + (grinning ? 'grin' : f >= 646 ? 'trace' : 'watch') + Math.floor(f / 6) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { const ty = f < 646 ? 380 : f < 688 ? 420 : 460; // hand follows the flow: mouth -> gills -> slits
        T.poseFront(p, DIVER, { expr0: grinning ? 'grin' : f >= 646 ? 'smile' : 'stern',
          look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 4,
          tilt: 3, bob, L: 'hang', R: { kind: 'reach', t: [450, ty] } }); drawScuba(p, f); },
      x: sharkAt(f).x + 0.6, y: 0.9, z: -9.2, s: 0.78, tint, order: 3, ground: 0, blob: false }); // REBUILD (Round 4): the original had a stale hard-coded x: 10 here — the diver was off-frame left at f693. Now he tracks the head (headX - 1.6).
  } else if (f < 863) { // P7: hands open on "sink—it", R hand to the mask on "suffocates."
    const dismay = f >= 847;
    out.push({ key: 'diverSink' + (dismay ? 'mask' : f >= 831 ? 'sink' : f >= 782 ? 'watch' : 'idle') + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, DIVER, { expr0: dismay ? 'neutral' : f >= 831 ? 'stern' : f >= 782 ? 'nervous' : 'neutral',
        look: 0.25, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: dismay ? 6 : 2,
        tilt: dismay ? 6 : 2, bob,
        L: f >= 831 && !dismay ? 'offer' : 'hang',
        R: dismay ? { kind: 'reach', t: [380, 300] } : f >= 831 ? 'offer' : 'hang' }); drawScuba(p, f); },
      x: sharkAt(f).x + 0.4, y: 0.9, z: -9.2, s: 0.78, tint, order: 3, ground: 0, blob: false }); // diver beside the head (headX - 1.8)
  } else { // LOOP-BACK: diver back at the reef in his f0 pose (swap masked — the camera has turned away from the sinking shark by f863)
    out.push({ key: 'diverLoop' + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, DIVER, { expr0: 'neutral',
        look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 4,
        tilt: 3, bob: Math.sin(0 * 0.11) * 0.02, L: 'hang', R: 'point' }); drawScuba(p, 0); }, // bob frozen at f0's value so f881 matches f0
      x: -52, y: 0.9, z: -10, s: 0.78, tint, order: 3, ground: 0, blob: false });
  }
  return out;
};

// ---------- 2D effects ----------
export const fxAt = (f, T) => {
  const out = [];
  // No 2D weather underwater. The world stays in motion via the shark's tail,
  // the ram-flow streaks, regulator bubbles, marine snow, kelp sway and the
  // reef-fish opercula (all in main.js).
  return out;
};
