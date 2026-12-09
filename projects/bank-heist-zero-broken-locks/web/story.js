// Shot plan for "The Bank Heist With Zero Broken Locks" — @ExplainerMaan short #10.
// ONE continuous building section along X (street x=-56 -> vault door x=-30 ->
// vault interior x=-18 -> police room x=-6 -> office upstairs x=+8 (platform
// y=3) -> back west to the vault door for the watch (P7) and the night copy
// (P8, same door, different framing/light) -> opening framing.
// No cuts: a single global camera key list travels the building — the vault
// door is revisited twice (P2 day/thieves, P7 day/guard, P8 night/thief),
// each time with different framing, light and action; every revisit is a real
// travel leg, never a jump.
// Voice: Warm Pebble avocado_v2:chip speed 112 — voiced 31.19 s.
// RE-KEYED 2026-12-10 to real words.json timings (83 tokens, TOTAL 955).
// 8 phrases: P1 f0-131, P2 f143-319, P3 f335-427, P4 f443-537, P5 f550-561,
// P6 f575-662, P7 f672-792, P8 f807-931; loop-back f936-954 (19f return to
// the exact opening framing, briefcase pattern).
// Staged EXACTLY as written (user order 2026-12-09 17:55). Research flags in
// REFERENCE_RESEARCH.md §0; wording unchanged.
// CAMERA ARRIVAL NOTES (disclosed, re-keyed): P2 arrives f167, 24f after
// "bypassed" f143 but the sensor ring is in frame from ~f153 as the camera
// settles, so the sweep on "ten" f163 lands in-frame; P3 arrives f359, 24f
// after "How" f335 (the offer happens as the travel ends); P4 arrives f467,
// 24f after "Police" f443; P5 has NO travel (same station, hero pivots to
// lens, push-in f540-550); P6 arrives f594, 3f before the acting word "two"
// f597; P7 arrives f696, 24f after "watching" f672 but the dial is in frame
// from ~f685 as the camera settles, so the first turn on "guards'" f694
// lands in-frame; P8 reframes f855, 20f before "copied" f875.
export const FPS = 30, TOTAL = 955, DECK = 0;
export const SHOTS = [
  { id: 'street', a: 0, b: 142, light: 'day' },     // P1 thieves walk into the Diamond Centre (f0-131)
  { id: 'door', a: 143, b: 334, light: 'day' },    // P2 ten layers, $100M, no broken lock (f143-319)
  { id: 'vault', a: 335, b: 442, light: 'day' },   // P3 the impossible-vault question (f335-427)
  { id: 'police', a: 443, b: 549, light: 'day' },  // P4 police assume an insider (f443-537)
  { id: 'wrong', a: 550, b: 574, light: 'day' },   // P5 "Wrong." (f550-561)
  { id: 'office', a: 575, b: 671, light: 'office' }, // P6 two years renting the office upstairs (f575-662)
  { id: 'watch', a: 672, b: 806, light: 'day' },   // P7 watching guards + hiding cameras (f672-792)
  { id: 'copy', a: 807, b: 935, light: 'night' },  // P8 copying the people who owned it (f807-931)
  { id: 'loop', a: 936, b: 954, light: 'day' },    // loop-back return to S1 (19f, inside the tail)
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

// ---------- lights: bright daylight street/corridor; warm office; dim night door ----------
// Far distance stays naturally lit in every light world (never a dark band).
export const LIGHTS = {
  day: { az: 140, el: 55, sky: '#a8c8e8', ground: '#8a8a8a', hemi: 1.2, sun: '#fff2d8', sunI: 2.0, fog: '#a8c8e8', fogNear: 60, fogFar: 400,
    skyTop: '#3a7ad8', skyHor: '#bfe0f8', sat: 1.05, waterDeep: '#2a5a8a', waterShal: '#5a9ac8', glint: '#e8f4ff', vig: 0.2, shadowExt: 40 },
  office: { az: 200, el: 35, sky: '#c8b8a8', ground: '#9a8a7a', hemi: 1.1, sun: '#ffe0b0', sunI: 1.8, fog: '#e8c8a8', fogNear: 60, fogFar: 400,
    skyTop: '#4a6ad8', skyHor: '#ffd8a8', sat: 1.08, waterDeep: '#2a5a8a', waterShal: '#5a9ac8', glint: '#ffe8c8', vig: 0.22, shadowExt: 40 },
  night: { az: 140, el: 30, sky: '#3a4a6a', ground: '#3a3a44', hemi: 0.75, sun: '#c8d8f0', sunI: 1.1, fog: '#2a3648', fogNear: 60, fogFar: 400,
    skyTop: '#16233e', skyHor: '#3a4a6a', sat: 1.0, waterDeep: '#1a2a44', waterShal: '#2a4a6a', glint: '#c8d8f0', vig: 0.25, shadowExt: 40 },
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
  if (f < 575) return { ...LIGHTS.day };
  if (f < 594) return blendL(LIGHTS.day, LIGHTS.office, smooth(ramp(f, 575, 594))); // rising to the office
  if (f < 672) return { ...LIGHTS.office };
  if (f < 696) return blendL(LIGHTS.office, LIGHTS.day, smooth(ramp(f, 672, 696))); // back down to the corridor
  if (f < 807) return { ...LIGHTS.day };
  if (f < 828) return blendL(LIGHTS.day, LIGHTS.night, smooth(ramp(f, 807, 828))); // night falls for the copy
  if (f < 936) return { ...LIGHTS.night };
  return blendL(LIGHTS.night, LIGHTS.day, smooth(ramp(f, 936, 954))); // loop-back restores daylight, exact at f954
};

// ---------- one continuous camera path (hold key at each phrase end; travel only between phrases) ----------
// Stations (x along the building, actors at z≈-10):
// -56 street (P1) | -30 vault door (P2) | -19 vault interior (P3) |
// -6 police room (P4+P5) | +8 office upstairs, platform y=3 (P6) |
// -28.2 vault door, watch framing (P7) | -28.8 vault door, night copy (P8) |
// loop-back west to OPEN.
// The portrait frame is only ~0.5 m wide per metre of distance (horizontal fov
// ~28°), so the camera sits close (z=+1.0..-4.5) and the look target splits
// the hero and his object. P1 is pulled back to z=+1.0 so the three thieves
// walk in from the left edge inside the frame; P6 is pulled back to z=-1.5
// so the calendar, desk, door and window all fit one wide office framing.
const OPEN = { pos: [-56, 1.9, 1.0], look: [-56, 1.9, -11], fov: 48 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 131, ...OPEN }, // hold through P1 (the walk-in)
  { f: 167, pos: [-30, 1.7, -3.5], look: [-30, 1.5, -12], fov: 48 }, // P2 arrival (travel f131-167; the ring is in frame from ~f153 as it settles)
  { f: 319, pos: [-30, 1.7, -3.5], look: [-30, 1.5, -12], fov: 48 }, // hold through P2
  { f: 359, pos: [-19, 1.6, -4.0], look: [-19, 1.6, -11], fov: 48 }, // P3 arrival (travel f319-359)
  { f: 427, pos: [-19, 1.6, -4.0], look: [-19, 1.6, -11], fov: 48 }, // hold through P3
  { f: 467, pos: [-6, 1.6, -4.0], look: [-6, 1.5, -11], fov: 48 }, // P4 arrival (travel f427-467)
  { f: 540, pos: [-6, 1.6, -4.0], look: [-6, 1.5, -11], fov: 48 }, // hold through P4
  { f: 550, pos: [-6, 1.5, -3.5], look: [-6, 1.4, -11], fov: 46 }, // P5 push-in (travel f540-550; 0f before "Wrong." f550)
  { f: 561, pos: [-6, 1.5, -3.5], look: [-6, 1.4, -11], fov: 46 }, // hold through P5
  { f: 594, pos: [8, 4.7, -1.5], look: [8, 4.2, -11.5], fov: 48 }, // P6 arrival (travel f561-594, rising to the office; 3f before "two" f597)
  { f: 662, pos: [8, 4.7, -1.5], look: [8, 4.2, -11.5], fov: 48 }, // hold through P6
  { f: 696, pos: [-27.8, 1.7, -4.0], look: [-28.2, 1.5, -11.5], fov: 48 }, // P7 arrival (travel f662-696; the dial is in frame from ~f685 as it settles)
  { f: 792, pos: [-27.8, 1.7, -4.0], look: [-28.2, 1.5, -11.5], fov: 48 }, // hold through P7
  { f: 855, pos: [-28.8, 1.6, -4.5], look: [-28.8, 1.5, -11.5], fov: 46 }, // P8 reframe (travel f792-855; 20f before "copied" f875)
  { f: 935, pos: [-28.8, 1.6, -4.5], look: [-28.8, 1.5, -11.5], fov: 46 }, // hold through P8
  { f: 954, ...OPEN }, // loop-back return to the exact opening framing (19 f leg)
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

// ---------- the hero's path (he walks during the travel legs; the camera and the hero move together) ----------
// P1 walk-in: -57.6 -> -56 f20-102. P6 rise: y 0 -> 3 f561-594 (up the stairs).
// P7 return west: +8 -> -27.5 f662-696, y 3 -> 0 (down the stairs).
// Loop-back: walks back west to his f0 spot (-57.6) during f936-954.
const heroAt = (f) => {
  if (f < 20) return { x: -57.6, y: 0, z: -10 };
  if (f < 102) return { x: lerp(-57.6, -56, smooth(ramp(f, 20, 102))), y: 0, z: -10 };
  if (f < 131) return { x: -56, y: 0, z: -10 };
  if (f < 167) return { x: lerp(-56, -31.2, smooth(ramp(f, 131, 167))), y: 0, z: -10 };
  if (f < 319) return { x: -31.2, y: 0, z: -10 };
  if (f < 359) return { x: lerp(-31.2, -19.5, smooth(ramp(f, 319, 359))), y: 0, z: -10 };
  if (f < 427) return { x: -19.5, y: 0, z: -10 }; // clear left of the vault table (audit still f346: his offer arms were hidden behind the bags)
  if (f < 467) return { x: lerp(-19.5, -6.8, smooth(ramp(f, 427, 467))), y: 0, z: -10 };
  if (f < 561) return { x: -6.8, y: 0, z: -10 };
  if (f < 594) return { x: lerp(-6.8, 8, smooth(ramp(f, 561, 594))), y: lerp(0, 3, smooth(ramp(f, 561, 594))), z: lerp(-10, -11, smooth(ramp(f, 561, 594))) };
  if (f < 662) return { x: 8, y: 3, z: -11 };
  if (f < 696) return { x: lerp(8, -27.5, smooth(ramp(f, 662, 696))), y: lerp(3, 0, smooth(ramp(f, 662, 696))), z: lerp(-11, -11.2, smooth(ramp(f, 662, 696))) };
  if (f < 792) return { x: -27.5, y: 0, z: -11.2 }; // in frame at the P7 framing (audit still f662: -26.5 was off-frame right)
  if (f < 855) return { x: lerp(-27.5, -27.8, smooth(ramp(f, 792, 855))), y: 0, z: lerp(-11.2, -10, smooth(ramp(f, 792, 855))) };
  if (f < 936) return { x: -27.8, y: 0, z: -10 }; // in frame at the P8 framing (audit still f784: -28 was off-frame right)
  if (f < 954) return { x: lerp(-27.8, -57.6, smooth(ramp(f, 936, 954))), y: 0, z: -10 };
  return { x: -57.6, y: 0, z: -10 };
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  if (f >= 936) return { focus: dist(C.pos, [-56, 1.9, -11]), cinf: 5 }; // loop-back: opening focus
  if (f < 143) return { focus: dist(C.pos, [-56, 1.9, -11]), cinf: 5 };
  if (f < 335) return { focus: dist(C.pos, [-30, 1.5, -12]), cinf: 5 };
  if (f < 443) return { focus: dist(C.pos, [-19, 1.6, -11]), cinf: 5 };
  if (f < 575) return { focus: dist(C.pos, [-6, 1.5, -11]), cinf: 5 };
  if (f < 672) return { focus: dist(C.pos, [8, 4.2, -11.5]), cinf: 5 };
  if (f < 807) return { focus: dist(C.pos, [-28.2, 1.5, -11.5]), cinf: 5 };
  return { focus: dist(C.pos, [-28.8, 1.5, -11.5]), cinf: 5 };
};

// ---------- world state (mechanism drivers; geometry lives in main.js) ----------
// doorK: the vault door swings open on "stole" (P2 f214) and on "owned" (P8 f913).
// dialK: signed dial turns in "turns" (left=-, right=+): guard f694/f704/f714,
// thief f875/f885/f895 — continuous, no snap at the P7/P8 boundary.
// keyK: the long key slides into the keyhole on "people" f894.
// calK: the office calendar flips 24 pages across f597-612 (two years).
// camOn: the hidden camera exists from the placement on "hiding" f728.
// keysOn: the police keys + code sheet land on the table on "handed" f490.
// signK: the office sign swaps TO LET -> DIAMONDS on "office" f633.
const turnsAt = (f, starts) => starts.reduce((acc, [s, dir]) => acc + dir * ramp(f, s, s + 6), 0);
export const worldAt = (f) => ({
  scene: 'diamond', night: f >= 807 && f < 936, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
  doorK: Math.max(ramp(f, 214, 235), ramp(f, 913, 932)),
  dialK: turnsAt(f, [[694, -1], [704, 1], [714, -1], [875, -1], [885, 1], [895, -1]]),
  keyK: ramp(f, 894, 901),
  calK: ramp(f, 597, 612),
  camOn: f >= 728,
  keysOn: f >= 490,
  signK: f >= 633 ? 1 : 0,
});

// ---------- cast (same base, told apart by jacket colour + hair/cap only) ----------
// Hero: standing outfit — black cap with yellow crown logo, black hoodie with
// yellow lining/stripes + crown logo, white tee, black cargo pants,
// black/yellow sneakers. Thief 1: dark navy suit, no cap. Thief 2: brown
// jacket, flat cap. Guard: navy uniform + peaked cap. Officer: light-blue
// shirt + badge cap.
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const HERO = { jacket: '#1a1d24', pants: '#22242c', boots: '#e8b13a', skin: '#f5c9a0', hair: '#241a14', cap: '#111318', hood: true };
const THIEF1 = { jacket: '#232a3a', pants: '#1c1f26', boots: '#2a2a2e', skin: '#e8b88a', hair: '#1a1210', hood: false };
const THIEF2 = { jacket: '#6a4a2a', pants: '#2a2a30', boots: '#3a2a1a', skin: '#f0c090', hair: '#3a2a1a', cap: '#4a3426', hood: false };
const GUARD = { jacket: '#1f2a44', pants: '#1f2a44', boots: '#111318', skin: '#e8b88a', hair: '#241a14', cap: '#1f2a44', hood: false };
const OFFICER = { jacket: '#4a7ab8', pants: '#232a3a', boots: '#1a1a1e', skin: '#f5c9a0', hair: '#2a1a10', cap: '#2a4a6a', hood: false };
// Yellow kit details the rig doesn't draw: chest stripe on the black hoodie
// + tiny crown logo on the cap front (design space 600x1000).
const drawHeroKit = (p) => {
  const g = p.g;
  g.save(); g.fillStyle = '#e8b13a'; g.fillRect(238, 548, 124, 14); g.restore(); // chest stripe
  g.save(); g.fillStyle = '#e8b13a';
  g.beginPath(); g.moveTo(282, 252); g.lineTo(282, 236); g.lineTo(291, 244); g.lineTo(300, 232); g.lineTo(309, 244); g.lineTo(318, 236); g.lineTo(318, 252); g.closePath(); g.fill(); g.restore(); // crown logo
};
// A tie for Thief 1 (dark suit): small dark-red triangle at the chest.
const drawTie = (p) => {
  const g = p.g;
  g.save(); g.fillStyle = '#8a2a2a';
  g.beginPath(); g.moveTo(292, 470); g.lineTo(308, 470); g.lineTo(304, 520); g.lineTo(300, 532); g.lineTo(296, 520); g.closePath(); g.fill(); g.restore();
};
// A brass key drawn at a hand anchor (design space): bow + shaft + teeth.
const drawKey = (p, x, y) => {
  const g = p.g;
  g.save(); g.strokeStyle = '#c8a04a'; g.fillStyle = '#c8a04a'; g.lineWidth = 3;
  g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
  g.beginPath(); g.arc(x, y, 4, 0, 7); g.fillStyle = '#f5c9a0'; g.fill();
  g.fillStyle = '#c8a04a'; g.fillRect(x + 6, y - 3, 26, 6);
  g.fillRect(x + 24, y + 3, 4, 8); g.fillRect(x + 31, y + 3, 4, 8); g.restore();
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const out = [];
  const H = heroAt(f);
  const bob = Math.sin(f * 0.11) * 0.01; // breathing bob (never frozen — static holds freeze on the final MP4)

  if (f < 143) { // P1: three thieves walk in from the left; hero points up at the sign on "vault"
    const pointing = f >= 102;
    out.push({ key: 'heroP1' + (pointing ? 'point' : 'walk') + Math.floor(f / 16) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: pointing ? 'smile' : 'neutral',
        look: 0.35, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: pointing ? -8 : 2,
        tilt: pointing ? 2 : 4, bob, L: 'hang', R: pointing ? { kind: 'reach', t: [500, 230] } : 'hang' }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
    const t1x = f < 20 ? -59.8 : f < 102 ? lerp(-59.8, -57.4, smooth(ramp(f, 20, 102))) : -57.4;
    out.push({ key: 't1P1' + Math.floor(f / 16) + (blinkAt(f, 5) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, THIEF1, { expr0: 'neutral',
        look: 0.25, blink: blinkAt(f, 5), seed: 5, facing: 1, headTilt: 2,
        tilt: 4, bob, L: 'hang', R: 'hang' }); drawTie(p); },
      x: t1x, y: 0, z: -10.5, s: 0.78, order: 2, ground: 0 });
    const t2x = f < 20 ? -60.5 : f < 102 ? lerp(-60.5, -58.2, smooth(ramp(f, 20, 102))) : -58.2;
    out.push({ key: 't2P1' + Math.floor(f / 16) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, THIEF2, { expr0: 'neutral',
        look: 0.25, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 2,
        tilt: 4, bob, L: 'hang', R: 'hang' }); },
      x: t2x, y: 0, z: -10.5, s: 0.78, order: 2, ground: 0 });
    // two guards flanking the entrance (one nods to the thieves as they pass, f90-110)
    // The left guard stands 1.6 m left of the hero's walk-in start — never on the same x.
    for (const [gx, seed, nod] of [[-59.0, 11, true], [-53.8, 13, false]]) {
      out.push({ key: 'gP1' + gx + (nod && f >= 94 && f < 114 ? 'nod' : 'idle') + Math.floor(f / 24) + (blinkAt(f, seed) > 0 ? 'b' : ''),
        draw: (p) => { T.poseFront(p, GUARD, { expr0: 'neutral',
          look: 0.2, blink: blinkAt(f, seed), seed, facing: 1, headTilt: (nod && f >= 94 && f < 114) ? 6 : 2,
          tilt: 1, bob: Math.sin(f * 0.09 + seed) * 0.008, L: 'hang', R: 'hang' }); },
        x: gx, y: 0, z: -11.5, s: 0.78, order: 2, ground: 0 });
    }
  } else if (f < 335) { // P2: sensor-ring sweep, bag lift, key hold — the door opens untouched
    const phase = f >= 282 ? 'key' : f >= 214 ? 'bag' : f >= 163 ? 'sweep' : 'idle';
    out.push({ key: 'heroP2' + phase + Math.floor(f / 12) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: phase === 'bag' ? 'grin' : phase === 'key' ? 'stern' : 'smile',
        look: 0.3, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: phase === 'key' ? 5 : 3,
        tilt: phase === 'key' ? -2 : 3, bob, L: 'hang',
        R: phase === 'sweep' ? { kind: 'reach', t: [460, 380] } : phase === 'key' ? { kind: 'reach', t: [440, 300] } : 'hang' });
        if (phase === 'key') drawKey(p, 440, 300); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
    out.push({ key: 't1P2' + (f >= 214 ? 'lift' : 'idle') + Math.floor(f / 12) + (blinkAt(f, 5) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, THIEF1, { expr0: f >= 214 ? 'grin' : 'neutral',
        look: 0.25, blink: blinkAt(f, 5), seed: 5, facing: 1, headTilt: 3,
        tilt: f >= 214 ? 5 : 2, bob, L: 'hang', R: f >= 214 ? { kind: 'holdUp', prop: 'bag', s: 1.2 } : 'hang' }); drawTie(p); },
      x: -29.3, y: 0, z: -10, s: 0.78, order: 2, ground: 0 }); // -29.3: his raised bag lands in frame (f209: at -28.5 it was off-frame right)
    out.push({ key: 't2P2' + Math.floor(f / 24) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, THIEF2, { expr0: 'neutral',
        look: 0.25, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: 2,
        tilt: 2, bob, L: 'hang', R: 'hang' }); },
      x: -31.8, y: 0, z: -11.5, s: 0.78, order: 2, ground: 0 });
  } else if (f < 443) { // P3: double offer, then the floor sweep — no trace anywhere
    const sweep = f >= 421;
    out.push({ key: 'heroP3' + (sweep ? 'sweep' : 'offer') + Math.floor(f / 12) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: sweep ? 'smile' : f >= 364 ? 'nervous' : 'neutral',
        look: 0.3, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: sweep ? 8 : 3,
        tilt: sweep ? 6 : -2, bob, L: sweep ? 'hang' : 'offer',
        R: sweep ? { kind: 'reach', t: [430, 620] } : 'offer' }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else if (f < 550) { // P4: the officer slaps the keys + code sheet on the table; hero leans on the wall, arms crossed
    out.push({ key: 'offP4' + (f >= 490 ? 'slap' : 'idle') + Math.floor(f / 12) + (blinkAt(f, 9) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, OFFICER, { expr0: f >= 527 ? 'grin' : 'stern',
        look: 0.3, blink: blinkAt(f, 9), seed: 9, facing: 1, headTilt: 3,
        tilt: f >= 490 ? 8 : 3, bob, L: f >= 490 ? { kind: 'reach', t: [200, 560] } : 'hang',
        R: f >= 490 ? { kind: 'reach', t: [400, 560] } : 'hang' }); },
      x: -5.5, y: 0, z: -11.3, s: 0.78, order: 2, ground: 0 });
    out.push({ key: 'heroP4' + Math.floor(f / 24) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: f >= 474 ? 'stern' : 'neutral',
        look: 0.25, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: 5,
        tilt: -4, bob, L: 'cross', R: 'cross' }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else if (f < 561) { // P5: "Wrong." — palm-out stop + head shake, straight to the lens
    const shake = (f % 8 < 4) ? -4 : 4; // head shakes "no" across the beat
    out.push({ key: 'heroP5' + Math.floor(f / 4) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: 'stern',
        look: 0.2, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: shake,
        tilt: -4, bob, L: 'hang', R: { kind: 'push', t: [470, 300] } }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
  } else if (f < 672) { // P6: hero signs the lease at the desk; Thief 2 hangs the company sign
    const signing = f >= 611;
    out.push({ key: 'heroP6' + (signing ? 'sign' : 'wait') + Math.floor(f / 12) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: f >= 633 ? 'grin' : f >= 604 ? 'smile' : 'neutral',
        look: 0.3, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: 6,
        tilt: 10, bob, L: { kind: 'reach', t: [250, 560] },
        R: signing ? { kind: 'reach', t: [330, 560] } : 'hang' }); drawHeroKit(p); },
      x: H.x, y: H.y, z: H.z, s: 0.78, order: 3, ground: 3 });
    out.push({ key: 't2P6' + (f >= 633 ? 'hang' : 'wait') + Math.floor(f / 12) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, THIEF2, { expr0: f >= 633 ? 'grin' : 'neutral',
        look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1, headTilt: f >= 633 ? -6 : 2,
        tilt: 2, bob, L: f >= 633 ? { kind: 'reach', t: [200, 260] } : 'hang',
        R: f >= 633 ? { kind: 'reach', t: [400, 260] } : 'hang' }); },
      x: 9.8, y: 3, z: -11.5, s: 0.78, order: 2, ground: 3 });
  } else if (f < 807) { // P7: the guard dials three turns; the hero watches, then hides the tiny camera
    const placing = f >= 728;
    out.push({ key: 'guardP7' + Math.floor(f / 6) + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, GUARD, { expr0: 'neutral',
        look: 0.3, blink: blinkAt(f, 11), seed: 11, facing: 1, headTilt: 4,
        tilt: 3, bob, L: { kind: 'reach', t: [180, 720] },
        R: { kind: 'reach', t: [520, 180] } }); drawKey(p, 180, 720); }, // R hand up at forehead height, on the dial (f662: [470,300] landed 0.3 m short)
      x: -29.3, y: 0, z: -11.5, s: 0.78, order: 2, ground: 0 });
    out.push({ key: 'heroP7' + (placing ? 'place' : 'watch') + Math.floor(f / 12) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: placing ? 'grin' : f >= 728 ? 'smile' : 'neutral',
        look: 0.3, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: 6,
        tilt: 6, bob, L: { kind: 'hold', prop: 'book', s: 0.9 },
        R: placing ? { kind: 'reach', t: [120, 240] } : 'hang' }); drawHeroKit(p); }, // reach up-LEFT toward the hidden camera (f662: [480,240] pointed away from it)
      x: H.x, y: 0, z: H.z, s: 0.78, order: 3, ground: 0 });
  } else if (f < 936) { // P8: THE COPY — the thief repeats the guard's exact moves at the same door, at night
    const phase = f >= 913 ? 'push' : f >= 894 ? 'key' : f >= 875 ? 'dial' : 'wait';
    out.push({ key: 't1P8' + phase + Math.floor(f / 6) + (blinkAt(f, 5) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, THIEF1, { expr0: phase === 'wait' ? 'stern' : phase === 'push' ? 'smile' : 'grin',
        look: 0.3, blink: blinkAt(f, 5), seed: 5, facing: 1, headTilt: 4,
        tilt: phase === 'push' ? 8 : 3, bob, L: phase === 'key' ? { kind: 'reach', t: [180, 720] } : 'hang',
        R: phase === 'push' ? { kind: 'push', t: [440, 420] } : phase === 'dial' || phase === 'key' ? { kind: 'reach', t: [520, 180] } : 'hang' });
        if (phase === 'key') drawKey(p, 180, 720); drawTie(p); },
      x: -29.3, y: 0, z: -11.5, s: 0.78, order: 3, ground: 0 });
    out.push({ key: 'heroP8' + Math.floor(f / 12) + (blinkAt(f, 3) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, HERO, { expr0: f >= 875 ? 'grin' : 'stern',
        look: 0.3, blink: blinkAt(f, 3), seed: 3, facing: 1, headTilt: 4,
        tilt: 3, bob, L: { kind: 'hold', prop: 'book', s: 0.9 }, R: 'hang' }); drawHeroKit(p); },
      x: H.x, y: 0, z: -10, s: 0.78, order: 2, ground: 0 });
    // a guard patrols slowly past far behind at the left edge, looking the other way, unaware
    // (f784: at 0.03/f he reached the thief and stacked on top of him — now 0.012/f from -32)
    const pgx = -32 + (f - 807) * 0.012;
    out.push({ key: 'patrolP8' + Math.floor(f / 16) + (blinkAt(f, 15) > 0 ? 'b' : ''),
      draw: (p) => { T.poseFront(p, GUARD, { expr0: 'neutral',
        look: 0.2, blink: blinkAt(f, 15), seed: 15, facing: 1, headTilt: 2,
        tilt: 4, bob, L: 'hang', R: 'hang' }); },
      x: pgx, y: 0, z: -12.5, s: 0.78, order: 1, ground: 0 });
  } else { // LOOP-BACK: hero back on the street in his f0 pose (walk, neutral)
    out.push({ key: 'heroP1walk0',
      draw: (p) => { T.poseFront(p, HERO, { expr0: 'neutral',
        look: 0.35, blink: 0, seed: 3, facing: 1, headTilt: 2,
        tilt: 4, bob: Math.sin(0 * 0.11) * 0.01, L: 'hang', R: 'hang' }); drawHeroKit(p); },
      x: -57.6, y: 0, z: -10, s: 0.78, order: 3, ground: 0 });
    out.push({ key: 't1P1' + Math.floor(0 / 16),
      draw: (p) => { T.poseFront(p, THIEF1, { expr0: 'neutral',
        look: 0.25, blink: 0, seed: 5, facing: 1, headTilt: 2,
        tilt: 4, bob: Math.sin(0 * 0.11) * 0.01, L: 'hang', R: 'hang' }); drawTie(p); },
      x: -59.8, y: 0, z: -10.5, s: 0.78, order: 2, ground: 0 });
    out.push({ key: 't2P1' + Math.floor(0 / 16),
      draw: (p) => { T.poseFront(p, THIEF2, { expr0: 'neutral',
        look: 0.25, blink: 0, seed: 7, facing: 1, headTilt: 2,
        tilt: 4, bob: Math.sin(0 * 0.11) * 0.01, L: 'hang', R: 'hang' }); },
      x: -60.5, y: 0, z: -10.5, s: 0.78, order: 2, ground: 0 });
    for (const [gx, seed] of [[-59.0, 11], [-53.8, 13]]) {
      out.push({ key: 'gP1' + gx + 'idle' + Math.floor(0 / 24),
        draw: (p) => { T.poseFront(p, GUARD, { expr0: 'neutral',
          look: 0.2, blink: 0, seed, facing: 1, headTilt: 2,
          tilt: 1, bob: Math.sin(0 * 0.09 + seed) * 0.008, L: 'hang', R: 'hang' }); },
        x: gx, y: 0, z: -11.5, s: 0.78, order: 2, ground: 0 });
    }
  }
  return out;
};

// ---------- 2D effects ----------
export const fxAt = (f, T) => {
  const out = [];
  // No 2D weather. The world stays in motion via the waving flag, the
  // patrolling guards, the calendar pages, the dial turns, the blinking
  // camera dot, the swaying box doors, the glinting diamonds and the clouds
  // (all in main.js).
  return out;
};
