// ======================================================================================
// The Briefcase — @ExplainerMaan short (cartoon-short-kit v2 / skill v4).
// 117-word script, Warm Pebble voiceover 39.62 s, TOTAL = 1189 frames @ 30 fps.
// Word timings: work/words.json (118 tokens = 117 words + 1 standalone em-dash token,
// token 68 "—" at 21.295–21.510 s — a pause beat, NOT a spoken word, NO caption for it).
// One continuous world, narration order, no cuts. Map: opposite sidewalk facing the café
// frontage -> across to the door -> through it to table T1 -> back out the same door to
// the kerb, where a dark sedan pulls up and stops -> final framing = the exact opening
// framing (visual loop-back, no fades, no repeated line).
// Hero = suited man with the locked briefcase (navy suit); stranger = second man
// (charcoal suit, grey hair). Same base character; told apart by clothes colour / hair.
// Key staging (approved): the stranger DOES briefly steady the briefcase handle as the
// hero sets the case down (P2) — that touch is what makes the poison logic read.
// The freeze keys +6 f AFTER the word "handle" (f823 -> f829), never before.
// Reach notes (0.56 m arms): the offer point is the one point both men can reach with
// leans; floor pick-up / set-down use a deep-bow crouch (trunk pitch 0.75) — a straight
// arm from standing or sitting cannot reach a 0.30 m handle. Gate 22 adjudicates.
// Subscribe hook is an assembly overlay (shared/subscribe_hook); the last ~2.5 s keep
// the bottom-right corner clear of action. Captions are external, word-by-word.
// ======================================================================================
export const FPS = 30, TOTAL = 1189;
export const WORLD = 'city';
export const WORLD_OPTS = { city: { seed: 7, cafe: { x: -6, w: 10.5, side: 'south' }, traffic: 14, walkers: 24 } };
export const SHOTS = [
  { id: 'street', a: 0, b: 109, light: 'day' },
  { id: 'cafe', a: 110, b: 1009, light: 'day' },
  { id: 'exit', a: 1010, b: 1188, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t, lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];

export const LIGHTS = {
  day: { az: 120, el: 52, sky: '#cfe0f5', ground: '#9a9588', hemi: 1.25, sun: '#fff3df', sunI: 2.6, fog: '#d6e4f4', fogNear: 90, fogFar: 520, skyTop: '#4b8bd8', skyHor: '#cfe3f6', sat: 1.12, vig: 0.2, shadowExt: 34 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

let KIT = null; export const init = (K) => { KIT = K; };
const cafeInfo = () => { const room = KIT.cafe, tb = room.tables[0], sa = room.seats.find((s) => s.id === 'T1a'), sb = room.seats.find((s) => s.id === 'T1b'); return { room, tb, sa, sb }; };

// ---------------------------------------------------------------- walk paths (world [x,z])
// In: road mid-crossing -> café door -> hero's chair. Out: chair -> door -> kerb -> east
// along the south sidewalk. Speeds are brisk power-walks (a man in a hurry): 2.1 m/s in,
// 2.0 m/s out. Feet stay planted: phase follows distance.
const PATH_IN = [[-8.0, 5.0], [-5.9, 10.5], [-3.05, 13.69]];
const PATH_OUT = [[-3.05, 13.69], [-5.9, 10.5], [-8.6, 6.9], [-4.5, 8.0]];
const pathLen = (p) => { let L = 0; for (let i = 0; i < p.length - 1; i++) L += Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); return L; };
const LEN_IN = pathLen(PATH_IN), LEN_OUT = pathLen(PATH_OUT);   // 10.16 m in, 13.02 m out
const pathAt = (path, d) => {                                    // -> {x, z, heading} at arc length d
  let acc = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= acc + L || i === path.length - 2) { const t = clamp((d - acc) / (L || 1)); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, heading: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
    acc += L;
  }
  return { x: path[0][0], z: path[0][1], heading: 0 };
};

// ---------------------------------------------------------------- sedan pull-up (world event, P12)
// Ambient traffic never stops; the hero car is a dedicated sedan (world_city.js heroCar):
// already driving east in the south lane at f940, decelerates from f1000, pulls toward the
// kerb and stops at (-6, 5.3) at f1088 — on the word "pulls" (f1084) it is visibly stopping.
const sedanAt = (f) => {
  const u = smooth(ramp(f, 940, 1088));
  return { x: -30 + 24 * u, z: 4.5 + 0.8 * smooth(ramp(f, 1000, 1088)), ry: 0, visible: f >= 940 };
};
export const worldAt = (f) => ({ traffic: 1, pedestrians: 1, heroCar: sedanAt(f) });

// ---------------------------------------------------------------- ambient crowd: seated patrons + barista (café section only)
export const crowdAt = (f, ctx) => {
  if (!KIT || !KIT.cafe || f < 110 || f > 1010) return [];
  const room = KIT.cafe, out = [];
  const pats = [
    { id: 'T2a', outfit: 'casual', seed: 11, expr: 'neutral', style: 'upright' },
    { id: 'T2b', outfit: 'hoodie', seed: 23, expr: 'smile', style: 'relaxed' },
    { id: 'T3a', outfit: 'dress', seed: 37, expr: 'neutral', style: 'upright' },
    { id: 'T3b', outfit: 'elder', seed: 51, expr: 'smile', style: 'relaxed' },
  ];
  for (const p of pats) {
    const st = room.seats.find((s) => s.id === p.id); if (!st) continue;
    out.push({ pos: st.pos, heading: st.heading, gait: 'sit', style: p.style, outfit: p.outfit, seed: p.seed, expr: p.expr });
  }
  out.push({ pos: [-5.5, 0, 17.2], heading: Math.PI, gait: 'stand', outfit: 'worker', seed: 71, expr: 'neutral' }); // barista behind the counter
  return out;
};

// ---------------------------------------------------------------- camera: one continuous path, keyed to the words
// K0 == K10/K11 exactly: the loop-back returns to the opening framing, no fades.
const CAMKEYS = [
  [0,    [-17.5, 3.0, -10.0], [-6.5, 1.7, 10.5],  52],  // opening: opposite sidewalk, café frontage
  [110,  [-8.6, 1.65, 6.9],   [-6.0, 1.5, 12.5],  42],  // crossed the street, at the kerb
  [150,  [-5.9, 1.5, 9.4],    [-4.0, 1.2, 12.8],  44],  // at the door
  [185,  [-5.0, 1.4, 11.1],   [-2.2, 0.95, 13.69], 44], // through the door, inside
  [230,  [-2.2, 1.35, 10.9],  [-2.2, 0.95, 13.69], 44], // profile two-shot at T1 (azimuth ~90° to table line)
  [750,  [-2.2, 1.32, 11.15], [-2.2, 0.95, 13.69], 42], // slow push-in holds through the head fake
  [830,  [-2.3, 1.3, 10.9],   [-2.3, 0.8, 13.6],   48], // push-in lands: stranger + briefcase handle in frame
  [940,  [-2.3, 1.3, 10.9],   [-2.3, 0.8, 13.6],   48], // freeze beat holds still
  [1010, [-3.0, 1.5, 11.0],   [-2.7, 1.2, 13.69],  42], // follows the hero standing
  [1090, [-8.6, 1.65, 6.9],   [-6.0, 1.5, 10.5],   42], // back out at the door / kerb
  [1170, [-17.5, 3.0, -10.0], [-6.5, 1.7, 10.5],  52],  // loop-back: the opening framing
  [1188, [-17.5, 3.0, -10.0], [-6.5, 1.7, 10.5],  52],
];
export const camAt = (f) => {
  let i = 0; while (i < CAMKEYS.length - 2 && f > CAMKEYS[i + 1][0]) i++;
  const [f0, p0, l0, v0] = CAMKEYS[i], [f1, p1, l1, v1] = CAMKEYS[i + 1];
  const u = smooth(ramp(f, f0, f1));
  return { pos: lerp3(p0, p1, u), look: lerp3(l0, l1, u), fov: lerp(v0, v1, u) };
};
export const dofAt = (f) => { const C = camAt(f); return { focus: dist(C.pos, C.look), cinf: f >= 150 && f <= 1010 ? 7 : 5 }; };

// ---------------------------------------------------------------- hero + stranger
const CH = {}; const mk = (T, k, o, seed, over) => CH[k] || (CH[k] = T.makeChar(o, seed, 'adult', over || {}));
let LAST = {};
const restOn = (seat, side, top) => { const fw = [Math.sin(seat.heading), 0, Math.cos(seat.heading)], rt = [-Math.cos(seat.heading), 0, Math.sin(seat.heading)]; return add(add(seat.pos, mul(fw, 0.32)), add(mul(rt, side * 0.17), [0, top + 0.02, 0])); };
const gripOf = (gp) => add(gp, [0, 0.075, 0]);   // wine-glass stem mid-point
const lerp3w = (a, b, u) => lerp3(a, b, smooth(clamp(u)));

// Glass positions on T1 (centre of the base). G1 = hero's glass (west side), G2 = stranger's.
const glassPos = (f, ci) => {
  const { tb, sa } = ci, Tp = tb.pos, toA = (() => { const d = sub(sa.pos, Tp); const l = Math.hypot(d[0], d[2]); return [d[0] / l, 0, d[2] / l]; })();
  const G1 = add(Tp, mul(toA, 0.13)), G2 = add(Tp, mul(toA, -0.13));
  const slide = smooth(ramp(f, 455, 495));                    // stranger slides HIS glass toward the hero
  const g2 = add(G2, mul(toA, 0.2 * slide));
  const lift = smooth(ramp(f, 534, 570));                     // stranger lifts the FIRST glass to chest height
  const g1 = add(G1, [0.17 * lift, 0.22 * lift, 0]);
  return { g1, g2, G1, G2 };
};
// Briefcase floor spot: beside the hero's chair, handle up, lock toward camera.
// Grip point = 0.30 m above the base (the 3D prop's grip): the hand closes there.
const caseSpot = (ci) => add(ci.sa.pos, [-0.2, 0, -0.29]);     // (-2.9, 0, 13.4)
const caseGrip = (ci) => add(caseSpot(ci), [0, 0.30, 0]);
const OFFER = [-2.32, 1.15, 13.66];                            // handle point above the table (hand-off; case bottom just kisses the tabletop)
const HIPW = [-2.95, 0.78, 13.55];                           // hero's right-hand hip waypoint: the hand parks here between the offer and the crouch (the offer rises from it, the set-down returns to it)
const lapRestW = (pos, heading, side) => {                   // seated lap-rest world point (the gen's sit-arm target, poseSit: [±0.13, 0.59, 0.2])
  const F = [Math.sin(heading), 0, Math.cos(heading)], Rt = [-Math.cos(heading), 0, Math.sin(heading)];
  return [pos[0] + Rt[0] * side * 0.13 + F[0] * 0.2, 0.59, pos[2] + Rt[2] * side * 0.13 + F[2] * 0.2];
};

export const actorsAt = (f, T, ctx) => {
  if (!KIT || !KIT.cafe) return [];
  const ci = cafeInfo(), { sa, sb, tb } = ci, g = glassPos(f, ci), t = f / 30, top = tb.pos[1];
  const HERO = mk(T, 'H', 'suit', 31, { jacket: '#1f3a5c', pants: '#1d2129', tie: '#a4262c' });       // navy suit
  const standPos = [-3.05, 0, 13.69];                          // hero stands beside his chair (not on it)
  const headB = add(sb.pos, [0, 1.35, 0]);
  const cg = caseGrip(ci);

  // ---- HERO ---------------------------------------------------------------
  let hPos, hHead, hGen, hArms = {}, hCarry = null, hLook = headB, hLookAmt = 0.7, hExpr = 'neutral', hTrunk = null, hHeadRel = null;
  const hBlink = ((f + 37) % 105 < 4) ? 1 : 0;
  if (f < 145) {                                                // P1: walks in (brisk, case in right hand)
    const d = Math.min(2.1 * (f / 30), LEN_IN), p = pathAt(PATH_IN, d);
    hPos = [p.x, 0, p.z]; hHead = p.heading;
    hGen = { kind: 'gait', gait: 'brisk', mood: 'confident', stepMul: 0.9, phase: T.gaitPhase('brisk', d, 'confident', 0.9) };
    hCarry = 'briefcase'; hExpr = 'focus';
    hLook = f < 60 ? [-5.9, 1.5, 10.5] : headB;                 // scanning, then locks onto the waiting man
  } else if (f < 151) {                                         // arrives, stops
    const p = pathAt(PATH_IN, LEN_IN);
    hPos = [p.x, 0, p.z]; hHead = lerp(0.73, sa.heading, smooth(ramp(f, 140, 165)));
    hGen = { kind: 'transition', from: { kind: 'gait', gait: 'brisk', mood: 'confident', stepMul: 0.9, phase: T.gaitPhase('brisk', LEN_IN, 'confident', 0.9) }, to: { kind: 'stand' }, t: ramp(f, 145, 151), lean: 0.1 };
    hCarry = 'briefcase'; hLook = headB;
  } else if (f < 168) {                                         // P2: offers the case across the table (the trap)
    hPos = standPos; hHead = sa.heading; hGen = { kind: 'stand' }; hCarry = 'briefcase'; hLook = headB;
    const u = smooth(ramp(f, 150, 156));
    hArms.R = { wld: lerp3w([-2.9, 0.78, 13.55], OFFER, u), grip: 'wrap', palm: 'in' };
    hTrunk = { pitch: 0.02 + 0.33 * u };                        // leans over the table to offer the handle
  } else if (f < 185) {                                         // P2: turns south, deep-bow crouch, sets the case down
    hPos = standPos; hHead = lerp(sa.heading, Math.PI, smooth(ramp(f, 178, 186))); hCarry = 'briefcase'; hLook = cg;
    hGen = { kind: 'gait', gait: 'crouch', phase: 0.15, mood: 'neutral' };
    hTrunk = { pitch: 0.35 + 0.40 * smooth(ramp(f, 170, 185)) }; // bow ramps in (no snap from the 0.35 offer lean); the turn waits until f178 so the hand is already descending — a turned + fully bowed body cannot reach back up to the OFFER point (gate 22: f168/f174 were OUT OF REACH)
    hArms.R = { wld: lerp3w(OFFER, cg, smooth(ramp(f, 170, 185))), grip: 'wrap', palm: 'in' };
  } else if (f < 213) {                                         // P2: sits (descent begins on "sits", f174-182 — the dip above is its start)
    const u = smooth(ramp(f, 185, 213));
    hPos = lerp3(standPos, sa.pos, u); hHead = lerp(Math.PI, sa.heading, smooth(ramp(f, 185, 200)));
    hGen = { kind: 'transition', from: { kind: 'gait', gait: 'crouch', phase: 0.15, mood: 'neutral' }, to: { kind: 'sit', style: 'upright' }, t: ramp(f, 185, 213), lean: 0.3 };
    hArms = { R: { wld: restOn(sa, 1, top), grip: 'relaxed', palm: 'down', assist: false }, L: { wld: restOn(sa, -1, top), grip: 'relaxed', palm: 'down', assist: false } };
    hLook = headB;
  } else if (f < 935) {                                         // P2 (seated) … P11: seated at T1a
    hPos = sa.pos; hHead = sa.heading; hGen = { kind: 'sit', style: 'upright' };
    hArms = { R: { wld: restOn(sa, 1, top), grip: 'relaxed', palm: 'down', assist: false }, L: { wld: restOn(sa, -1, top), grip: 'relaxed', palm: 'down', assist: false } };
    if (f >= 262 && f < 320) {                                  // P3: the refusal — right hand hovers, never touches
      const u = ramp(f, 262, 280) - ramp(f, 298, 318);
      hArms.R = { wld: lerp3w(restOn(sa, 1, top), [-2.42, 0.85, 13.66], u), grip: 'open', palm: 'down' };
      if (f >= 278 && f < 302) hArms.L = 'up';                  // small palm-out on "refuse" (f280)
      hHeadRel = (f >= 280 && f < 296) ? { yaw: 0.12 * Math.sin(2 * Math.PI * (f - 280) / 8) } : null;
      hLook = f < 310 ? g.g1 : headB; hLookAmt = 0.85;
    } else if (f >= 823) { hLook = cg; hLookAmt = 0.9; }        // "handle": gaze cuts to the case
    else if (f >= 534) { hLook = g.g1; hLookAmt = 0.85; }       // follows the lifted glass
    else if (f >= 455 && f < 495) { hLook = g.g2; hLookAmt = 0.85; } // follows the sliding glass
    else { hLook = headB; }
    if (f >= 635 && f < 660) { hLook = ctx.cam; hLookAmt = 0.9; hExpr = 'sly'; } // P7: looks at the viewer — "comment your guess"
    else if (f >= 723 && f < 753) { hExpr = 'focus'; }          // P9 "Big mistake": he knows
    else { hExpr = 'neutral'; }
  } else if (f < 958) {                                         // P12: stands (left hand reaches for the phone pocket)
    const u = smooth(ramp(f, 935, 958));
    hPos = lerp3(sa.pos, standPos, u); hHead = sa.heading;
    hGen = { kind: 'transition', from: { kind: 'sit', style: 'upright' }, to: { kind: 'stand' }, t: ramp(f, 935, 958), lean: 0.34 };
    hArms = { R: null, L: { wld: lerp3w(restOn(sa, -1, top), [-3.0, 1.05, 13.8], smooth(ramp(f, 948, 958))), grip: 'relaxed', palm: 'in' } };
    hLook = headB;
  } else if (f < 972) {                                         // P12: checks his phone (left hand, eyes drop on "phone" f968)
    hPos = standPos; hHead = sa.heading; hGen = { kind: 'stand' };
    hArms = { R: null, L: { wld: [-2.98, 1.35, 13.85], grip: 'wrap', palm: 'in' } };
    hLook = 'PHONE_L'; hLookAmt = 0.8; hExpr = 'neutral';
    if (f >= 970) hHeadRel = { pitch: 0.12 * Math.sin(Math.PI * (f - 970) / 10) }; // small confirmation nod
  } else if (f < 985) {                                         // P12: turns south, deep-bow crouch, picks the case up
    hPos = standPos; hHead = lerp(sa.heading, Math.PI, smooth(ramp(f, 972, 980))); hLook = cg;
    hGen = { kind: 'gait', gait: 'crouch', phase: 0.15, mood: 'neutral' };
    hTrunk = { pitch: 0.75 };
    hArms = { R: { wld: lerp3w([-2.9, 0.78, 13.55], cg, smooth(ramp(f, 974, 982))), grip: 'wrap', palm: 'in' }, L: 'pocket' };
    hCarry = f >= 982 ? 'briefcase' : null;                     // case in hand from f982
  } else if (f < 990) {                                         // P12: rises, first step out (on "walks", f983, +2 f)
    hPos = standPos; hHead = lerp(Math.PI, 0.73, smooth(ramp(f, 985, 990)));
    hGen = { kind: 'transition', from: { kind: 'gait', gait: 'crouch', phase: 0.15, mood: 'neutral' }, to: { kind: 'gait', gait: 'brisk', mood: 'confident', stepMul: 0.9, phase: 0 }, t: ramp(f, 985, 990), lean: 0.1 };
    hCarry = 'briefcase'; hArms = { L: 'pocket' }; hLook = [-5.9, 1.5, 10.5];
  } else if (f < 1179) {                                        // P12–P13: walks out (brisk, case in right hand)
    const d = Math.min(2.0 * ((f - 983) / 30), LEN_OUT), p = pathAt(PATH_OUT, d);
    hPos = [p.x, 0, p.z]; hHead = p.heading;
    hGen = { kind: 'gait', gait: 'brisk', mood: 'confident', stepMul: 0.9, phase: T.gaitPhase('brisk', d, 'confident', 0.9) };
    hCarry = 'briefcase'; hArms = f < 995 ? { L: 'pocket' } : {};
    hLook = f < 1050 ? [-5.9, 1.5, 10.5] : (f < 1150 ? [-6, 1.0, 5.3] : [-4.5, 1.4, 8.0]); // door, then a brief glance at the sedan
  } else {                                                      // loop-back hold: standing on the sidewalk, facing the sedan
    hPos = [-4.5, 0, 8.0]; hHead = Math.atan2(-6 - -4.5, 5.3 - 8.0); hGen = { kind: 'stand' }; hCarry = 'briefcase'; hLook = [-6, 1.0, 5.3];
  }
  const mkH = T.actorOf(HERO, { pos: hPos, heading: hHead, t, gen: hGen, expr: hExpr, blink: hBlink, arms: hArms, carry: hCarry, look: hLook === 'PHONE_L' ? null : hLook, lookAmt: hLookAmt, trunk: hTrunk, headRel: hHeadRel }, ctx);
  let heroActor = mkH;
  if (hLook === 'PHONE_L' && mkH.F) {                           // second pass: gaze at his own left hand (the phone)
    heroActor = T.actorOf(HERO, { pos: hPos, heading: hHead, t, gen: hGen, expr: hExpr, blink: hBlink, arms: hArms, carry: hCarry, look: mkH.F.hands.L.pos, lookAmt: 0.8, trunk: hTrunk, headRel: hHeadRel }, ctx);
  }
  LAST.H = heroActor.F; LAST.g = g;
  return [heroActor, strangerActor(f, T, ctx, ci, g, t, top, cg, hPos)];
};

// ---- STRANGER (seated at T1b for the whole short) ---------------------------
const strangerActor = (f, T, ctx, ci, g, t, top, cg, heroPos) => {
  const { sb } = ci;
  const STR = mk(T, 'B', 'suit', 47, { jacket: '#33373e', pants: '#22252a', shirt: '#e8e8e8', tie: '#8a8f96', hair: '#8a8a8a' });
  const headA = add(ci.sa.pos, [0, 1.35, 0]);
  let sStyle = 'upright', sExpr = 'neutral', sLook = headA, sLookAmt = 0.7, sTrunk = null, sHeadRel = null;
  let sBlink = ((f + 71) % 105 < 4) ? 1 : 0;
  const sArms = { R: { wld: restOn(sb, 1, top), grip: 'relaxed', palm: 'down', assist: false }, L: { wld: restOn(sb, -1, top), grip: 'relaxed', palm: 'down', assist: false } };
  if (f < 152) { sLook = [-5.9, 1.5, 10.5]; }                   // waiting, watching the door
  else if (f < 175) {                                           // P2: leans across, steadies the handle (THE touch, grip f162-170)
    sStyle = 'lean_fwd'; sLook = OFFER; sLookAmt = 0.85; sTrunk = { pitch: 0.5 }; // deep lean-in: the only way to reach the offered handle
    const u = ramp(f, 155, 162) - ramp(f, 170, 178);
    sArms.R = { wld: lerp3w(restOn(sb, 1, top), OFFER, u), grip: u > 0.5 ? 'wrap' : 'relaxed', palm: 'in' };
  } else if (f < 300) { sLook = headA; }
  else if (f < 363) { sExpr = 'curious'; sHeadRel = { roll: 0.08 }; sLook = headA; }   // P3: head tilt at the refusal
  else if (f < 443) { sExpr = 'smirk'; sLook = headA; }        // P4: smug (wrong) baseline
  else if (f < 600) {                                           // P5–P6: slide + lift (§17.10, re-keyed)
    sExpr = 'smile'; sStyle = 'lean_fwd'; sLook = headA;
    const uSlide = ramp(f, 430, 455) - ramp(f, 495, 510);       // hand to his glass, slide, release
    const uLift = ramp(f, 528, 534);                            // hand to the first glass, lift, HOLD (never releases)
    if (uSlide > 0) { sArms.R = { wld: lerp3w(restOn(sb, 1, top), gripOf(g.g2), uSlide), grip: uSlide > 0.5 ? 'wrap' : 'relaxed', palm: 'in' }; sLook = g.g2; sLookAmt = 0.85; }
    if (uLift > 0) { sArms.R = { wld: lerp3w(restOn(sb, 1, top), gripOf(g.g1), uLift), grip: uLift > 0.5 ? 'wrap' : 'relaxed', palm: 'in' }; sLook = g.g1; sLookAmt = 0.85; }
    if (f >= 584) sLook = headA;                                // "safe": looks at the hero, glass held up
  } else if (f < 725) {                                         // P7–P8: holds glass 1 up, smile fading
    sStyle = 'lean_fwd'; sExpr = f < 650 ? 'smile' : 'neutral';
    sArms.R = { wld: gripOf(g.g1), grip: 'wrap', palm: 'in' }; sLook = headA;
  } else if (f < 829) {                                         // P9–P10: smile thinned, first doubt
    sStyle = 'lean_fwd'; sExpr = 'neutral';
    sArms.R = { wld: gripOf(g.g1), grip: 'wrap', palm: 'in' }; sLook = f >= 823 ? cg : headA; sLookAmt = 0.9;
  } else if (f < 835) {                                         // THE FREEZE begins +6 f after "handle" (f823): eyes widen
    sStyle = 'lean_fwd'; sExpr = 'worried'; sBlink = 0;         // in-between state (surprise -> realisation)
    sArms.R = { wld: gripOf(g.g1), grip: 'wrap', palm: 'in' }; sLook = cg; sLookAmt = 0.9;
  } else {                                                      // P10–P13: frozen, glass locked mid-air
    sStyle = 'lean_fwd'; sExpr = f < 1050 ? 'shock' : 'dazed'; sBlink = (f >= 936 && f < 940) ? 1 : 0; // one slow blink after the wide-eyed hold
    sTrunk = { pitch: 0.34 - 0.10 * smooth(ramp(f, 833, 845)) }; // recoil 8–12° as the freeze lands
    sArms.R = { wld: gripOf(g.g1), grip: 'wrap', palm: 'in' };
    sLook = f < 900 ? cg : (f < 1050 ? gripOf(g.g1) : add(heroPos, [0, 1.2, 0])); // slow look down at his own hand, then follows the hero out
    sLookAmt = 0.9;
  }
  const mkB = T.actorOf(STR, { pos: sb.pos, heading: sb.heading, t, gen: { kind: 'sit', style: sStyle }, expr: sExpr, blink: sBlink, arms: sArms, look: sLook, lookAmt: sLookAmt, trunk: sTrunk, headRel: sHeadRel }, ctx);
  LAST.B = mkB.F;
  return mkB;
};

export const propsAt = (f, ctx) => {
  if (!KIT || !KIT.cafe) return [];
  const ci = cafeInfo(), g = LAST.g || glassPos(f, ci), hold = ctx.K.props.holdAt;
  let p1 = g.g1, p2 = g.g2;
  const uSlide = ramp(f, 450, 455) - ramp(f, 495, 505), uLift = ramp(f, 528, 534);
  if (LAST.B && uSlide > 0.6) p2 = hold('wineGlass', LAST.B.hands.R.pos);
  if (LAST.B && uLift > 0.6) p1 = hold('wineGlass', LAST.B.hands.R.pos);
  const out = [
    { id: 'g1', type: 'wineGlass', pos: p1, color: '#8a1d36' },
    { id: 'g2', type: 'wineGlass', pos: p2, color: '#8a1d36' },
  ];
  if (f >= 185 && f < 982) out.push({ id: 'case', type: 'briefcase', pos: caseSpot(ci), ry: Math.PI, color: '#3a2a1c' }); // set down, handle up, lock to camera
  if (f >= 962 && f < 985 && LAST.H) out.push({ id: 'phone', type: 'phone', pos: hold('phone', LAST.H.hands.L.pos), screen: '#7fb8ff' });
  return out;
};
