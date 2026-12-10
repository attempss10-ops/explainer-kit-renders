// ======================================================================================
// rig2.js — outfits (modern cast), pose generators (stand / sit / gaits), arm presets, figure assembler.
// ======================================================================================
const SK = ["#f6cfa6", "#eab890", "#d49a6c", "#b27650", "#80502f"];
/** Modern cast. kind drives torso details in rig3. hat: hair | cap | helmet | hardhat | beret | none. */
export const OUT = {
  suit:      { kind: "suit", jacket: "#2e4a6e", pants: "#272c37", boots: "#17171a", shirt: "#eef0f2", tie: "#a4262c", hat: "hair", hair: "#1a1511", sleeves: "long" },
  suit_p:    { kind: "suit", jacket: "#4b3280", pants: "#2a2a36", boots: "#17171a", shirt: "#e9e6f2", tie: "#d8b230", hat: "hair", hair: "#16120f", sleeves: "long" },
  casual:    { kind: "tee", jacket: "#d96a3b", pants: "#3a4a68", boots: "#e8e8e8", hat: "hair", hair: "#3a2416", sleeves: "short" },
  hoodie:    { kind: "hoodie", jacket: "#5d7f6a", pants: "#2d3340", boots: "#f0f0f0", hat: "cap", cap: "#222831", hair: "#1c1c1c", sleeves: "long" },
  dress:     { kind: "dress", jacket: "#b83a5a", pants: "#b83a5a", boots: "#2a2024", hat: "hair", hair: "#5a2e1a", sleeves: "short", skirt: true },
  elder:     { kind: "cardigan", jacket: "#7a6a58", pants: "#4a463f", boots: "#2b2622", shirt: "#e8e0d0", hat: "hair", hair: "#cfcfcf", sleeves: "long" },
  worker:    { kind: "vest", jacket: "#e8872a", pants: "#3c4352", boots: "#4a3a2a", shirt: "#8fa6b8", hat: "hardhat", cap: "#f2c230", hair: "#2a1d14", sleeves: "long" },
  police:    { kind: "uniform", jacket: "#243a5e", pants: "#1d2638", boots: "#101216", shirt: "#8ea4c4", hat: "cap", cap: "#1c2a46", hair: "#222", sleeves: "long" },
  doctor:    { kind: "coat", jacket: "#f1f3f4", pants: "#4d6e8a", boots: "#d8d8d8", hat: "hair", hair: "#2a2018", sleeves: "long" },
  soldier:   { kind: "combat", jacket: "#5d6a48", pants: "#566240", boots: "#2c2a22", vest: "#3f4a31", hat: "helmet", cap: "#4d5a3a", hair: "#2b2118", sleeves: "long" },
  soldier_d: { kind: "combat", jacket: "#b8a272", pants: "#aa9666", boots: "#5a4a32", vest: "#8f7d55", hat: "helmet", cap: "#a89464", hair: "#2b2118", sleeves: "long" },
  soldier_w: { kind: "combat", jacket: "#e6e8ea", pants: "#d5d8dc", boots: "#6b7078", vest: "#aab0b8", hat: "helmet", cap: "#cfd4d9", hair: "#2b2118", sleeves: "long" },
  officer:   { kind: "uniform", jacket: "#4a5238", pants: "#3a4030", boots: "#17140f", shirt: "#cfc9a8", hat: "beret", cap: "#8a1f2b", hair: "#201810", sleeves: "long" },
  rebel:     { kind: "tee", jacket: "#6b4f3a", pants: "#4a4a3a", boots: "#2a2418", hat: "beret", cap: "#2a2a2a", hair: "#1a1410", sleeves: "short" },
};
export const CROWD_MIX = ["suit", "casual", "hoodie", "dress", "elder", "worker", "casual", "suit_p"];
export const makeChar = (outfit = "suit", seed = 1, build = "adult", over = {}) => {
  const o = { ...(typeof outfit === "string" ? OUT[outfit] : outfit), ...over };
  if (!o.skin) o.skin = SK[Math.abs(Math.floor(seed * 7.13)) % SK.length];
  const H = headBlob(seed, 118, 0);
  return { o, seed, build, B: BODY[build] || BODY.adult, H, W: 2 * H.a, HH: 2 * H.b, u: (2 * H.a) / 100 };
};

// ---------------------------------------------------------------- pose generators
const sm = (t) => t * t * (3 - 2 * t);
export const SIT_STYLES = {                                     // trunk pitch (fwd +), head pitch, ankle forward distance from the hip
  upright:  { pitch: 0.05, head: 0.0, feet: 0.40, spread: 0.03 },
  lean_fwd: { pitch: 0.34, head: -0.18, feet: 0.34, spread: 0.03 },      // elbows on the table
  relaxed:  { pitch: -0.14, head: 0.05, feet: 0.46, spread: 0.07 },      // leaning back
  slouch:   { pitch: -0.10, head: 0.26, feet: 0.52, spread: 0.08 },
  perched:  { pitch: 0.14, head: -0.04, feet: 0.22, spread: 0.02 },      // nervous, on the edge, feet tucked
  tense:    { pitch: 0.20, head: -0.08, feet: 0.30, spread: 0.02 },
};
export const poseStand = (C, o = {}) => {
  const B = C.B, P = newPose(B), t = o.t || 0, sd = o.seed ?? C.seed, w = o.weight ?? 0.5;
  const sway = Math.sin(t * 1.3 + sd) * 0.012, br = Math.sin(t * 2.3 + sd * 2) * 0.004;
  P.hip[0] = sway + (w - 0.5) * 0.05; P.hip[1] += br - (Math.abs(w - 0.5) * 0.02);
  P.trunk.roll = -sway * 2.2 + (w - 0.5) * 0.06; P.trunk.pitch = 0.02 + (o.lean || 0);
  P.head.yaw = Math.sin(t * 0.7 + sd) * 0.05; P.head.pitch = Math.sin(t * 0.9 + sd * 3) * 0.02;
  P.feet.L.p[0] -= (w - 0.5) * 0.04; P.feet.R.p[0] += (0.5 - w) * 0.04; P.feet.R.p[2] += Math.max(0, w - 0.5) * 0.12; P.feet.L.p[2] += Math.max(0, 0.5 - w) * 0.12;
  return P;
};
/** Sit ON a chair: pelvis on the seat plane, thighs forward, shins down, feet flat. Heading must point at the table (see rig_seat in worlds). */
export const poseSit = (C, o = {}) => {
  const B = C.B, P = newPose(B), t = o.t || 0, sd = o.seed ?? C.seed, st = SIT_STYLES[o.style || "upright"], seatH = o.seatH ?? 0.42;
  P.hip = [Math.sin(t * 0.4 + sd) * 0.006, seatH + 0.065 + Math.sin(t * 2.1 + sd) * 0.003, o.back ?? -0.03];
  P.trunk.pitch = st.pitch + (o.lean || 0) + Math.sin(t * 0.6 + sd) * 0.012; P.trunk.roll = Math.sin(t * 0.5 + sd * 1.7) * 0.02;
  P.head.pitch = st.head; P.head.yaw = Math.sin(t * 0.6 + sd) * 0.04;
  const fx = P.hip[2] + st.feet;
  P.feet.L = { p: [-B.hipW - st.spread, B.ankle, fx], pitch: 0, yaw: -0.1 }; P.feet.R = { p: [B.hipW + st.spread, B.ankle, fx], pitch: 0, yaw: 0.1 };
  if (o.crossed) { P.feet.R = { p: [-B.hipW + 0.04, B.ankle + 0.1, fx + 0.14], pitch: 0.2, yaw: -0.15 }; }
  if (o.tucked) { P.feet.L.p[2] = P.hip[2] + 0.12; P.feet.R.p[2] = P.hip[2] + 0.12; }
  P.arms.L = { k: "ik", to: [-0.13, seatH + 0.17, 0.2], assist: false, grip: "relaxed", palm: "down" };
  P.arms.R = { k: "ik", to: [0.13, seatH + 0.17, 0.2], assist: false, grip: "relaxed", palm: "down" };
  return P;
};

/** Gaits. step = step length (m); ds = stance fraction; lift = foot lift; armAmp = shoulder swing (rad); elbow = base elbow flex (rad). */
export const GAIT = {
  stroll: { step: 0.46, ds: 0.64, lift: 0.07, armAmp: 0.26, elbow: 0.18, lean: 0.02, yaw: 0.07 },
  walk:   { step: 0.58, ds: 0.62, lift: 0.09, armAmp: 0.40, elbow: 0.26, lean: 0.04, yaw: 0.10 },
  brisk:  { step: 0.70, ds: 0.58, lift: 0.12, armAmp: 0.55, elbow: 0.50, lean: 0.09, yaw: 0.13 },
  march:  { step: 0.62, ds: 0.60, lift: 0.14, armAmp: 0.52, elbow: 0.10, lean: 0.00, yaw: 0.05, stiff: true },
  jog:    { step: 0.85, ds: 0.45, lift: 0.14, armAmp: 0.65, elbow: 1.15, lean: 0.16, yaw: 0.18 },
  run:    { step: 1.00, ds: 0.38, lift: 0.19, armAmp: 0.80, elbow: 1.40, lean: 0.26, yaw: 0.22 },
  sprint: { step: 1.30, ds: 0.32, lift: 0.23, armAmp: 0.95, elbow: 1.55, lean: 0.40, yaw: 0.26 },
  crouch: { step: 0.42, ds: 0.66, lift: 0.06, armAmp: 0.10, elbow: 0.50, lean: 0.46, yaw: 0.05, drop: 0.20 },
  tired:  { step: 0.36, ds: 0.70, lift: 0.035, armAmp: 0.10, elbow: 0.12, lean: 0.12, yaw: 0.03 },
};
export const MOOD = {                                           // multipliers on a gait: cadence is the caller's, these shape the pose
  neutral:   { step: 1, arm: 1, lift: 1, lean: 0, head: 0, bob: 1 },
  confident: { step: 1.08, arm: 1.2, lift: 1.05, lean: -0.02, head: -0.04, bob: 1 },
  scared:    { step: 0.8, arm: 0.5, lift: 0.9, lean: 0.06, head: 0.0, bob: 0.8 },
  sad:       { step: 0.78, arm: 0.4, lift: 0.5, lean: 0.14, head: 0.32, bob: 0.6 },
  angry:     { step: 1.0, arm: 0.7, lift: 1.1, lean: 0.08, head: 0.12, bob: 1.15 },
  excited:   { step: 1.0, arm: 1.3, lift: 1.3, lean: -0.02, head: -0.05, bob: 1.5 },
  sneak:     { step: 0.6, arm: 0.3, lift: 1.0, lean: 0.18, head: 0.05, bob: 0.5 },
};
/** phase: 0..1 per full stride (two steps); left foot strikes at phase 0, right at 0.5. Planted feet hold when root speed = step / (0.5 * strideTime). */
export const poseGait = (C, o = {}) => {
  const B = C.B, g = GAIT[o.gait || "walk"], md = MOOD[o.mood || "neutral"], ph = (((o.phase ?? 0) % 1) + 1) % 1;
  const P = newPose(B), step = g.step * (o.stepMul ?? 1) * md.step, ds = g.ds, D = 2 * ds * step;
  const Lm = (B.thigh + B.shin) * 0.985, drop = g.drop || 0;
  const foot = (c) => {                                          // c = cycle position of this foot
    let x, y = B.ankle, pitch = 0, st;
    if (c < ds) { st = true; x = D / 2 - D * (c / ds); const k = c / ds; pitch = k < 0.18 ? 0.28 * (1 - k / 0.18) : (k > 0.78 ? -0.55 * ((k - 0.78) / 0.22) : 0); }
    else { st = false; const s = (c - ds) / (1 - ds), e = sm(s); x = -D / 2 + D * e; y = B.ankle + g.lift * md.lift * Math.pow(Math.sin(Math.PI * s), 0.85); pitch = s < 0.3 ? -0.55 * (1 - s / 0.3) : (s > 0.75 ? 0.3 * ((s - 0.75) / 0.25) : 0); }
    return { x, y, pitch, st };
  };
  const fl = foot(ph), fr = foot((ph + 0.5) % 1);
  const lat = g.stiff ? B.hipW + 0.04 : B.hipW + (o.gait === "run" || o.gait === "sprint" ? 0.025 : 0.04);
  P.feet.L = { p: [-lat, fl.y, fl.x], pitch: fl.pitch, yaw: -0.08 }; P.feet.R = { p: [lat, fr.y, fr.x], pitch: fr.pitch, yaw: 0.08 };
  const hBase = B.ankle + Math.sqrt(Lm * Lm - (D / 2) * (D / 2));
  let h;
  if (fl.st || fr.st) { const xs = Math.min(fl.st ? Math.abs(fl.x) : 9, fr.st ? Math.abs(fr.x) : 9); h = B.ankle + Math.sqrt(Math.max(0.05, Lm * Lm - xs * xs)); h = hBase + (h - hBase) * md.bob; }
  else { const pm = ph % 0.5, tf = (pm - ds) / (0.5 - ds); h = hBase + 0.07 * Math.sin(Math.PI * clamp(tf, 0, 1)) * md.bob; }
  P.hip = [Math.sin(2 * Math.PI * ph) * 0.014, h - drop, 0];
  P.trunk.pitch = g.lean + md.lean + (o.lean || 0); P.trunk.yaw = -g.yaw * Math.cos(2 * Math.PI * ph); P.trunk.roll = Math.sin(2 * Math.PI * ph) * 0.03;
  P.pelvis = { yaw: g.yaw * 0.55 * Math.cos(2 * Math.PI * ph), roll: -Math.sin(2 * Math.PI * ph) * 0.04 };
  P.head.pitch = -P.trunk.pitch * 0.8 + md.head; P.head.yaw = -P.trunk.yaw * 0.7;
  // arms swing contra-laterally: right arm forward when the left foot strikes
  const A = g.armAmp * md.arm * (o.armMul ?? 1), c = Math.cos(2 * Math.PI * ph);
  const run = (o.gait === "run" || o.gait === "sprint" || o.gait === "jog");
  const armFor = (sd, sign) => { const sw = sign * c, front = Math.max(0, sw); return { k: "fk", pitch: A * sw + (run ? 0.15 : 0.03), abd: run ? 0.10 : 0.10, elbow: g.elbow + (run ? 0.25 * sw : 0.35 * front), grip: run ? "fist" : "relaxed" }; };
  P.arms.R = armFor("R", 1); P.arms.L = armFor("L", -1);
  P.stride = { D, step, ph };
  return P;
};

// ---------------------------------------------------------------- arm presets (torso frame 'tf': origin = pelvis, follows the trunk; shoulders at (+-0.17, 0.43, 0))
const SH = (s) => [s * 0.17, 0.43, 0];
const ptDir = (s, d, len = 0.54) => { const n = V.norm(d); return V.add(SH(s), V.mul(n, len)); };
export const ARM = {
  rest:     (s) => ({ k: "fk", pitch: 0.06, abd: 0.12, elbow: 0.2, grip: "relaxed" }),
  hips:     (s) => ({ k: "ik", tf: [s * 0.25, 0.17, 0.04], pole: [s, -0.15, -0.5], grip: "fist", palm: "in" }),
  crossed:  (s) => ({ k: "ik", tf: [-s * 0.10, 0.31, 0.17], pole: [s * 0.1, -1, 0], grip: "relaxed", palm: "in" }),
  chin:     (s) => ({ k: "ik", tf: [s * 0.045, 0.52, 0.19], pole: [s * 0.4, -1, -0.2], grip: "relaxed", palm: "in" }),
  cheek:    (s) => ({ k: "ik", tf: [s * 0.15, 0.62, 0.17], pole: [s * 0.8, -1, -0.2], grip: "relaxed", palm: "in" }),
  headScratch: (s) => ({ k: "ik", tf: [s * 0.13, 0.86, 0.06], pole: [s, -0.3, -0.3], grip: "relaxed", palm: "in" }),
  forehead: (s) => ({ k: "ik", tf: [s * 0.04, 0.84, 0.2], pole: [s * 0.6, -0.5, -0.3], grip: "flat", palm: "in" }),
  mouth:    (s) => ({ k: "ik", tf: [s * 0.04, 0.55, 0.22], pole: [s * 0.5, -1, -0.2], grip: "relaxed", palm: "in" }),
  cup:      (s) => ({ k: "ik", tf: [s * 0.08, 0.56, 0.2], pole: [s, -0.35, -0.2], grip: "open", palm: "in" }),      // cup hands at the mouth (yell)
  up:       (s) => ({ k: "ik", tf: [s * 0.26, 0.9, 0.06], pole: [s, -0.25, -0.1], grip: "open", palm: "front" }),   // hands up / surrender
  cheer:    (s) => ({ k: "ik", tf: [s * 0.2, 1.0, 0.12], pole: [s, -0.3, -0.1], grip: "fist", palm: "in" }),
  wave:     (s, ctx) => ({ k: "ik", tf: [s * 0.3 + Math.sin((ctx.t || 0) * 9) * 0.07, 0.8, 0.1], pole: [s, -0.8, -0.1], grip: "open", palm: "front" }),
  salute:   (s) => ({ k: "ik", tf: [s * 0.09, 0.84, 0.26], pole: [s, -0.6, -0.1], grip: "flat", palm: "down" }),
  phone:    (s) => ({ k: "ik", tf: [s * 0.2, 0.72, 0.07], pole: [s * 0.6, -1, -0.2], grip: "wrap", palm: "in" }),
  clap:     (s, ctx) => ({ k: "ik", tf: [s * (0.03 + 0.05 * Math.max(0, Math.sin((ctx.t || 0) * 12))), 0.4, 0.3], pole: [s, -0.6, 0], grip: "flat", palm: "in" }),
  shrug:    (s) => ({ k: "ik", tf: [s * 0.36, 0.32, 0.2], pole: [s, -0.4, -0.2], grip: "open", palm: "up" }),
  boxCarry: (s) => ({ k: "ik", tf: [s * 0.2, 0.28, 0.35], pole: [s, -1, -0.2], grip: "flat", palm: "in" }),
  strap:    (s) => ({ k: "ik", tf: [s * 0.17, 0.38, 0.09], pole: [s, -0.6, -0.3], grip: "wrap", palm: "in" }),
  pocket:   (s) => ({ k: "ik", tf: [s * 0.2, 0.14, 0.12], pole: [s, -0.3, -0.5], grip: "fist", palm: "in" }),
  swing:    (s, ctx) => ({ k: "fk", pitch: (ctx.swing || 0) * s, abd: 0.1, elbow: 0.25, grip: "relaxed", keep: true }),
  point:    (s, ctx) => ({ k: "ik", tf: ptDir(s, ctx.dir || [0, 0, 1]), pole: [s, -1, -0.2], grip: "point", palm: "in", hdir: ctx.dir }),
  // ---- carried weapons / objects (two hands define the object's axis; rig3 draws the 2D object from the grip points)
  rifle_low:   (s) => s > 0 ? { k: "ik", tf: [0.15, 0.28, 0.22], pole: [1, -0.6, -0.4], grip: "wrap", palm: "in" } : { k: "ik", tf: [-0.03, 0.23, 0.46], pole: [-1, -0.7, 0], grip: "wrap", palm: "up" },
  rifle_port:  (s) => s > 0 ? { k: "ik", tf: [0.10, 0.30, 0.17], pole: [1, -0.7, -0.3], grip: "wrap", palm: "in" } : { k: "ik", tf: [-0.12, 0.41, 0.40], pole: [-1, -0.5, 0], grip: "wrap", palm: "up" },
  rifle_aim:   (s) => s > 0 ? { k: "ik", tf: [0.14, 0.44, 0.20], pole: [1, -0.9, -0.2], grip: "wrap", palm: "in" } : { k: "ik", tf: [0.02, 0.46, 0.52], pole: [-0.5, -1, 0], grip: "wrap", palm: "up" },
  rifle_slung: (s) => s > 0 ? { k: "ik", tf: [0.17, 0.30, 0.13], pole: [1, -1, -0.2], grip: "wrap", palm: "in" } : ARM.swing(s, { swing: 0 }),
  rifle_shoulder: (s) => s > 0 ? { k: "ik", tf: [0.23, 0.46, 0.17], pole: [1, -0.5, -0.3], grip: "wrap", palm: "in" } : ARM.swing(s, { swing: 0 }),
  rifle_back:  (s) => ARM.rest(s),
  pistol_aim:  (s) => s > 0 ? { k: "ik", tf: [0.07, 0.50, 0.50], pole: [1, -1, 0], grip: "wrap", palm: "in", hdir: [0, 0.05, 1] } : { k: "ik", tf: [-0.03, 0.46, 0.46], pole: [-1, -1, 0], grip: "wrap", palm: "in", hdir: [0, 0.05, 1] },
  pistol_low:  (s) => s > 0 ? { k: "ik", tf: [0.17, 0.25, 0.22], pole: [1, -0.8, -0.2], grip: "wrap", palm: "in", hdir: [0, -0.2, 1] } : ARM.rest(s),
  sword_ready: (s) => s > 0 ? { k: "ik", tf: [0.27, 0.40, 0.24], pole: [1, -1, -0.2], grip: "wrap", palm: "in", hdir: [0, 0.4, 1] } : ARM.rest(s),
  sword_raised:(s) => s > 0 ? { k: "ik", tf: [0.22, 0.95, 0.14], pole: [1, -0.2, 0], grip: "wrap", palm: "in", hdir: [0, 1, 0.3] } : ARM.up(s),
  spear_carry: (s) => s > 0 ? { k: "ik", tf: [0.25, 0.46, 0.16], pole: [1, -1, -0.2], grip: "wrap", palm: "in", hdir: [0, 1, 0] } : ARM.swing(s, { swing: 0 }),
  shield_hold: (s) => s < 0 ? { k: "ik", tf: [-0.26, 0.38, 0.24], pole: [-1, -1, -0.1], grip: "wrap", palm: "in", hdir: [0, 0.2, 1] } : ARM.swing(s, { swing: 0 }),
  flag_hold:   (s) => s > 0 ? { k: "ik", tf: [0.24, 0.50, 0.16], pole: [1, -1, -0.2], grip: "wrap", palm: "in", hdir: [0, 1, 0] } : ARM.rest(s),
  bag_hand:    (s) => ({ k: "fk", pitch: 0.02, abd: 0.08, elbow: 0.08, grip: "wrap" }),
  bag_shoulder:(s) => s > 0 ? { k: "ik", tf: [0.2, 0.55, 0.06], pole: [1, -1, -0.5], grip: "wrap", palm: "in" } : ARM.swing(s, { swing: 0 }),
  holdCup:     (s) => ({ k: "ik", tf: [s * 0.19, 0.24, 0.28], pole: [s, -1, -0.2], grip: "wrap", palm: "in", holdSteady: true }),
  holdPhone:   (s) => ({ k: "ik", tf: [s * 0.14, 0.34, 0.30], pole: [s, -1, -0.2], grip: "pinch", palm: "up", holdSteady: true }),
  holdTray:    (s) => ({ k: "ik", tf: [s * 0.18, 0.26, 0.32], pole: [s, -1, -0.2], grip: "flat", palm: "up", holdSteady: true }),
  pushFlat:    (s) => ({ k: "ik", tf: [s * 0.18, 0.38, 0.42], pole: [s, -0.6, -0.2], grip: "flat", palm: "front" }),
  pullWrap:    (s) => ({ k: "ik", tf: [s * 0.16, 0.34, 0.30], pole: [s, -0.8, -0.3], grip: "wrap", palm: "in" }),
};
/** Carried objects. Each lists the arm preset for the hand(s) that hold it; S.carry may be one key or an array (e.g. ['sword','shield']). */
export const CARRY = {
  rifle_low: { L: "rifle_low", R: "rifle_low", draw: "rifle" }, rifle_port: { L: "rifle_port", R: "rifle_port", draw: "rifle" },
  rifle_aim: { L: "rifle_aim", R: "rifle_aim", draw: "rifle" }, rifle_slung: { R: "rifle_slung", draw: "rifle_slung" },
  rifle_shoulder: { R: "rifle_shoulder", draw: "rifle_shoulder" },
  pistol_aim: { L: "pistol_aim", R: "pistol_aim", draw: "pistol" }, pistol_low: { R: "pistol_low", draw: "pistol" },
  sword: { R: "sword_ready", draw: "sword" }, sword_raised: { R: "sword_raised", draw: "sword" },
  spear: { R: "spear_carry", draw: "spear" }, shield: { L: "shield_hold", draw: "shield" },
  flag: { R: "flag_hold", draw: "flag" }, backpack: { L: "strap", R: "strap", draw: "backpack" },
  briefcase: { R: "bag_hand", draw: "briefcase" }, bag_shoulder: { R: "bag_shoulder", draw: "bag" },
  box: { L: "boxCarry", R: "boxCarry", draw: "box" },
};

// ---------------------------------------------------------------- figure assembler
/** S = { pos:[x,y,z], heading, s, gen:{kind:'stand'|'sit'|'gait', ...}, arms:{L,R} (preset name | spec | {wld:[x,y,z], grip}), carry:'rifle_low'|..., carryHand:'R',
 *        look:[x,y,z]|null, lookAmt, expr, blink, t, tilt }   ctx = { cam:[x,y,z] } */
export const figure = (C, S, ctx) => {
  const B = C.B, s = S.s || 1, root = S.pos, h = S.heading || 0;
  const g = S.gen || { kind: "stand" };
  const genPose = (q) => q.kind === "sit" ? poseSit(C, { ...q, t: S.t }) : (q.kind === "gait" ? poseGait(C, q) : poseStand(C, { ...q, t: S.t }));
  let P;
  if (g.kind === "transition") {                       // sit-down / stand-up: blend + "nose over toes" lean that peaks mid-move, hips travel back over the seat
    const e = sm(clamp(g.t, 0, 1)); P = blendPose(genPose(g.from), genPose(g.to), e);
    P.trunk.pitch += (g.lean ?? 0.34) * Math.sin(Math.PI * e); P.head.pitch -= (g.lean ?? 0.34) * 0.6 * Math.sin(Math.PI * e); P.hip[2] -= 0.06 * Math.sin(Math.PI * e);
  } else P = genPose(g);
  const carries = [].concat(S.carry || []).map((k) => ({ key: k, ...CARRY[k] })).filter((c) => c.draw), swingBase = { L: P.arms.L, R: P.arms.R };
  const resolve = (side, a) => {
    const sd = SIDE[side];
    if (!a) return null;
    if (typeof a === "string") return (ARM[a] || ARM.rest)(sd, { t: S.t || 0, swing: 0, dir: S.pointDir });
    if (a.wld) return { k: "ik", to: toLocal(root, h, a.wld), grip: a.grip || "relaxed", palm: a.palm || "down", pole: a.pole, assist: a.assist !== false, hdir: a.hdir };
    return a;
  };
  const bobOffset = (g.kind === "gait") ? (P.hip[1] - (B.ankle + B.thigh + B.shin)) : 0;
  for (const side of ["L", "R"]) {
    let a = S.arms && S.arms[side];
    if (!a) for (const c of carries) if (c[side]) { a = c[side]; break; }
    const r = resolve(side, a);
    if (r) {
      let armSpec = (r.keep && g.kind === "gait") ? swingBase[side] : r;
      if (armSpec.holdSteady && g.kind === "gait" && armSpec.tf) {
        armSpec = { ...armSpec, tf: [armSpec.tf[0], armSpec.tf[1] - bobOffset * 0.7, armSpec.tf[2]] };
      }
      P.arms[side] = armSpec;
    }
  }
  if (S.trunk) Object.assign(P.trunk, S.trunk);
  if (S.headRel) Object.assign(P.head, S.headRel);
  // head look-at (world target)
  if (S.look) {
    const loc = toLocal(root, h, S.look), headY = P.hip[1] + B.chin + B.headH / 2, rel = [loc[0], loc[1] - headY, loc[2]];
    const yaw = clamp(Math.atan2(rel[0], rel[2]) - P.trunk.yaw, -1.2, 1.2), pit = clamp(-Math.atan2(rel[1], Math.hypot(rel[0], rel[2])) - P.trunk.pitch, -0.45, 0.5);
    const a = S.lookAmt ?? 1; P.head.yaw = P.head.yaw * (1 - a) + yaw * a; P.head.pitch = P.head.pitch * (1 - a) + pit * a;
  }
  if (S.tilt) P.head.roll = S.tilt;
  let J = solveJoints(C, P);
  const fix = {}; for (const side of ["L", "R"]) { const a = S.arms && S.arms[side]; if (a && a.wld && a.hold !== false && P.arms[side].k === "ik") fix[side] = P.arms[side].to.slice(); }
  if (Object.keys(fix).length) { for (const side in fix) P.arms[side].to = V.add(P.arms[side].to, V.sub(fix[side], J.hd[side])); J = solveJoints(C, P); }
  // world + card projection
  const fr = cardFrame(root, ctx.cam, s), W = {}, Q = {};
  const put = (k, loc) => { const w = toWorld(root, h, V.mul(loc, s)); W[k] = w; Q[k] = fr.project(w); };
  for (const sd of ["L", "R"]) { put("sh" + sd, J.sh[sd]); put("el" + sd, J.el[sd]); put("wr" + sd, J.wr[sd]); put("hd" + sd, J.hd[sd]); put("hp" + sd, J.hp[sd]); put("kn" + sd, J.kn[sd]); put("an" + sd, J.an[sd]); put("heel" + sd, J.heel[sd]); put("toe" + sd, J.toe[sd]); }
  put("pelvis", J.hip); put("pelvisTop", J.pelvisTop); put("neck", J.neck); put("chin", J.chin); put("headC", J.headC);
  const { F: Fv, Rt } = charAxes(h), dirW = (loc) => V.add(V.mul(Rt, loc[0]), V.add([0, loc[1], 0], V.mul(Fv, loc[2])));
  const fxz = (loc) => { const d = dirW(loc); return { fx: V.dot(d, fr.cx), fz: V.dot(d, fr.n) }; };
  const view = { head: fxz(J.headFwd), torso: fxz(J.torsoFwd) };
  const segDist = (A, B0, P0) => { const ab = V.sub(B0, A), l2 = V.dot(ab, ab) || 1e-6, tt = clamp(V.dot(V.sub(P0, A), ab) / l2, 0, 1); return V.len(V.sub(P0, V.add(A, V.mul(ab, tt)))); };
  const faceZone = V.add(J.headC, V.mul(J.headFwd, 0.10));
  const hands = {};
  for (const sd of ["L", "R"]) {
    const aSpec = (S.arms && S.arms[sd]) || {};
    const facePreset = typeof aSpec === "string" && /^(chin|cheek|headScratch|forehead|mouth|cup|phone|salute)$/.test(aSpec);
    const allowFace = !!aSpec.allowFace || facePreset;
    const dFace = Math.min(segDist(J.sh[sd], J.el[sd], faceZone), segDist(J.el[sd], J.wr[sd], faceZone), segDist(J.wr[sd], J.hd[sd], faceZone));
    const faceClear = allowFace || dFace >= 0.12;
    hands[sd] = { pos: W["hd" + sd], wrist: W["wr" + sd], dir: dirW(J.hdir[sd]), reach: J.reach[sd], gap: J.gap[sd], clamped: J.clamped[sd], fk: J.fk[sd], grip: P.arms[sd].grip || "relaxed", faceClear };
  }
  return { C, S, P, J, fr, W, Q, view, hands, s, root, heading: h, dirW, expr: S.expr || "neutral", blink: S.blink || 0, look: S.look, carry: carries.length ? carries.map((c) => ({ kind: c.draw, key: c.key, hands: ["L", "R"].filter((h) => c[h]) })) : null, prop: S.prop };
};

/** foot phase (0..1 per two steps) from DISTANCE TRAVELLED: feet stay planted because the phase follows the ground, not the clock. */
export const gaitPhase = (gait, dist, mood = "neutral", stepMul = 1) => dist / (2 * GAIT[gait].step * ((MOOD[mood] || MOOD.neutral).step) * stepMul);

// ---------------------------------------------------------------- transitions (stand <-> sit <-> crouch ...): blend two generated poses
const lerpA = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), lerpN = (a, b, t) => a + (b - a) * t;
/** blendPose(A, B, t): per-field interpolation; arm specs switch at t = 0.5 unless both are FK (then the angles blend). */
export const blendPose = (A, B, t) => {
  const P = newPose();
  P.hip = lerpA(A.hip, B.hip, t);
  for (const k of ["pitch", "roll", "yaw"]) P.trunk[k] = lerpN(A.trunk[k] || 0, B.trunk[k] || 0, t);
  for (const k of ["yaw", "pitch", "roll"]) P.head[k] = lerpN(A.head[k] || 0, B.head[k] || 0, t);
  for (const s of ["L", "R"]) P.feet[s] = { p: lerpA(A.feet[s].p, B.feet[s].p, t), pitch: lerpN(A.feet[s].pitch || 0, B.feet[s].pitch || 0, t), yaw: lerpN(A.feet[s].yaw || 0, B.feet[s].yaw || 0, t) };
  P.pelvis = { yaw: lerpN((A.pelvis || {}).yaw || 0, (B.pelvis || {}).yaw || 0, t), roll: lerpN((A.pelvis || {}).roll || 0, (B.pelvis || {}).roll || 0, t) };
  for (const s of ["L", "R"]) { const a = A.arms[s], b = B.arms[s]; P.arms[s] = (a.k === "fk" && b.k === "fk") ? { ...b, pitch: lerpN(a.pitch, b.pitch, t), abd: lerpN(a.abd, b.abd, t), elbow: lerpN(a.elbow, b.elbow, t) } : (t < 0.5 ? a : b); }
  return P;
};

// ---------------------------------------------------------------- minimum-jerk, curved reach arcs, bodyMood (§7.7), handAction (§11.7-11.9)
export const mj = (t) => { t = clamp(t, 0, 1); return t * t * t * (10 - 15 * t + 6 * t * t); };

/** Curved 3D reach arc using minimum-jerk velocity profile. Prevents straight-line clipping through tables or torsos. */
export const reachArc = (fromWld, toWld, u, opts = {}) => {
  const e = mj(u), arcH = opts.arcH ?? 0.08, arcOut = opts.arcOut ?? 0.05;
  const p = lerpA(fromWld, toWld, e);
  const bell = Math.sin(Math.PI * clamp(u, 0, 1));
  p[1] += arcH * bell;
  if (opts.outDir) { p[0] += opts.outDir[0] * arcOut * bell; p[2] += opts.outDir[2] * arcOut * bell; }
  return p;
};

const MOOD_TABLE = {
  curiosity:     { expr: "curious",    trunk: { pitch: 0.12, roll: 0 },   headRel: { roll: 0.12, pitch: -0.04 }, arm: "chin",       gaitMood: "neutral" },
  doubt:         { expr: "sly",        trunk: { pitch: -0.06, roll: 0 },  headRel: { roll: -0.08, pitch: 0.05 }, arm: "crossed",    gaitMood: "neutral" },
  surprise:      { expr: "shock",      trunk: { pitch: -0.18, roll: 0 },  headRel: { pitch: -0.08 },             arm: "up",         gaitMood: "scared" },
  realisation:   { expr: "curious",    trunk: { pitch: 0.04, roll: 0 },   headRel: { pitch: -0.10 },             arm: "forehead",   gaitMood: "confident" },
  fear:          { expr: "scared",     trunk: { pitch: 0.22, roll: 0 },   headRel: { pitch: 0.12 },              arm: "mouth",      gaitMood: "scared" },
  relief:        { expr: "relief",     trunk: { pitch: -0.08, roll: 0 },  headRel: { pitch: 0.10 },              arm: "rest",       gaitMood: "neutral" },
  smug:          { expr: "smirk",      trunk: { pitch: -0.10, roll: 0 },  headRel: { pitch: -0.08 },             arm: "hips",       gaitMood: "confident" },
  confusion:     { expr: "curious",    trunk: { pitch: 0.02, roll: 0.04 },headRel: { roll: 0.16 },              arm: "headScratch",gaitMood: "neutral" },
  excitement:    { expr: "happy",      trunk: { pitch: 0.08, roll: 0 },   headRel: { pitch: -0.06 },             arm: "cheer",      gaitMood: "excited" },
  effort:        { expr: "determined", trunk: { pitch: 0.28, roll: 0 },   headRel: { pitch: 0.10 },              arm: "pushFlat",   gaitMood: "angry" },
  exhaustion:    { expr: "tired",      trunk: { pitch: 0.18, roll: 0 },   headRel: { pitch: 0.26 },              arm: "rest",       gaitMood: "sad" },
  anger:         { expr: "angry",      trunk: { pitch: 0.14, roll: 0 },   headRel: { pitch: 0.10 },              arm: "hips",       gaitMood: "angry" },
  awe:           { expr: "shock",      trunk: { pitch: -0.08, roll: 0 },  headRel: { pitch: -0.22 },             arm: "open",       gaitMood: "neutral" },
  panic:         { expr: "scared",     trunk: { pitch: 0.24, roll: 0 },   headRel: { pitch: -0.05 },             arm: "up",         gaitMood: "scared" },
  concentration: { expr: "focus",      trunk: { pitch: 0.16, roll: 0 },   headRel: { pitch: 0.08 },              arm: "chin",       gaitMood: "neutral" },
  authority:     { expr: "determined", trunk: { pitch: -0.04, roll: 0 },  headRel: { pitch: -0.02 },             arm: "hips",       gaitMood: "confident" },
  sneak:         { expr: "focus",      trunk: { pitch: 0.30, roll: 0 },   headRel: { pitch: 0.04 },              arm: "mouth",      gaitMood: "sneak" },
};
/** Map §7.7 situation name + intensity (0..3) to full-body acting overrides { expr, trunk, headRel, armPreset, gaitMood }. */
export const bodyMood = (situation, intensity = 1) => {
  const m = MOOD_TABLE[situation] || MOOD_TABLE.concentration;
  const k = clamp(intensity, 0, 3) / 1.5;
  return {
    expr: intensity <= 0.1 ? "neutral" : m.expr,
    trunk: { pitch: (m.trunk.pitch || 0) * k, roll: (m.trunk.roll || 0) * k },
    headRel: { pitch: (m.headRel.pitch || 0) * k, roll: (m.headRel.roll || 0) * k },
    armPreset: m.arm,
    gaitMood: m.gaitMood,
  };
};

/**
 * Reusable native-arm hand-action generator (§11.7-11.9).
 * Supports: 'spin', 'push', 'pull', 'putIn', 'takeOut', 'pickUp', 'putDown', 'press', 'knock', 'wipe', 'pour'
 * Returns { handWld, grip, palm, trunk, propPos, propSpin, propVisible, look, side, camAzimuth }
 */
export const handAction = (kind, opts = {}) => {
  const u = clamp(opts.u ?? 0, 0, 1), side = opts.side || "R", sd = side === "R" ? 1 : -1;
  const rest = opts.restWld || [0, 0.85, 0], target = opts.targetWld || [0, 0.85, 0.4];
  const fwd = opts.fwd || [0, 0, 1], right = [-fwd[2], 0, fwd[0]];
  const outDir = [right[0] * sd * 0.6, 0, right[2] * sd * 0.6];
  if (kind === "spin") {
    // mode: 'flick' | 'palmSweep' | 'crank' | 'twist'
    const mode = opts.mode || "palmSweep", r = opts.radius ?? 0.14;
    const hitU = 0.35;
    if (mode === "flick" || mode === "palmSweep") {
      const a0 = opts.startAng ?? -0.6 * sd, a1 = opts.endAng ?? 0.5 * sd;
      const contactPt = [target[0] + Math.sin(a0) * r, target[1] + 0.02, target[2] + Math.cos(a0) * r];
      let handWld, grip = mode === "flick" ? "pinch" : "flat";
      if (u < 0.25) handWld = reachArc(rest, contactPt, u / 0.25, { arcH: 0.07, outDir });
      else if (u < hitU) { const s = mj((u - 0.25) / (hitU - 0.25)); const ang = lerpN(a0, a1, s); handWld = [target[0] + Math.sin(ang) * r, target[1] + 0.02, target[2] + Math.cos(ang) * r]; }
      else { const liftPt = [target[0] + Math.sin(a1) * (r + 0.08), target[1] + 0.06, target[2] + Math.cos(a1) * (r + 0.08)]; handWld = reachArc(liftPt, rest, (u - hitU) / (1 - hitU), { arcH: 0.05, outDir }); grip = "relaxed"; }
      const dt = Math.max(0, (u - 0.25) * (opts.durSec ?? 1.8)), tau = opts.tau ?? 1.1, w0 = opts.omega0 ?? 14;
      const propSpin = (opts.spin0 ?? 0) + w0 * tau * (1 - Math.exp(-dt / tau));
      return { handWld, grip, palm: mode === "flick" ? "in" : "down", trunk: { pitch: u < hitU ? 0.14 * Math.sin(Math.PI * u / hitU) : 0 }, propSpin, look: target, side, camAzimuth: 55 };
    }
    // crank / wheel continuous orbit
    const rev = (opts.turns ?? 1.5) * 2 * Math.PI * mj(u);
    const handWld = [target[0] + Math.cos(rev) * r, target[1] + Math.sin(rev) * r, target[2]];
    return { handWld, grip: "wrap", palm: "in", trunk: { pitch: 0.1 + 0.04 * Math.sin(rev) }, propSpin: rev, look: target, side, camAzimuth: 45 };
  }
  if (kind === "push") {
    const end = opts.endWld || [target[0] + fwd[0] * 0.35, target[1], target[2] + fwd[2] * 0.35];
    if (u < 0.2) return { handWld: reachArc(rest, target, u / 0.2, { arcH: 0.05, outDir }), grip: "flat", palm: "front", trunk: { pitch: 0.12 * mj(u / 0.2) }, propPos: target, look: target, side };
    if (u < 0.38) { const st = (u - 0.2) / 0.18; return { handWld: target, grip: "flat", palm: "front", trunk: { pitch: 0.12 + 0.16 * st }, propPos: target, look: end, side }; } // stiction
    if (u < 0.82) { const s = mj((u - 0.38) / 0.44); const p = lerpA(target, end, s); return { handWld: p, grip: "flat", palm: "front", trunk: { pitch: 0.28 - 0.10 * s }, propPos: p, look: end, side }; }
    const s = (u - 0.82) / 0.18; return { handWld: reachArc(end, rest, s, { arcH: 0.04, outDir }), grip: "relaxed", palm: "down", trunk: { pitch: 0.18 * (1 - s) }, propPos: end, look: end, side };
  }
  if (kind === "pull") {
    const end = opts.endWld || [target[0] - fwd[0] * 0.30, target[1], target[2] - fwd[2] * 0.30];
    if (u < 0.22) return { handWld: reachArc(rest, target, u / 0.22, { arcH: 0.05, outDir }), grip: "wrap", palm: "in", trunk: { pitch: 0.14 * mj(u / 0.22) }, propPos: target, look: target, side };
    if (u < 0.38) { const st = (u - 0.22) / 0.16; return { handWld: target, grip: "wrap", palm: "in", trunk: { pitch: 0.14 - 0.24 * st }, propPos: target, look: target, side }; }
    if (u < 0.82) { const s = mj((u - 0.38) / 0.44); const p = lerpA(target, end, s); return { handWld: p, grip: "wrap", palm: "in", trunk: { pitch: -0.10 - 0.10 * s }, propPos: p, look: end, side }; }
    const s = (u - 0.82) / 0.18; return { handWld: reachArc(end, rest, s, { arcH: 0.04, outDir }), grip: "relaxed", palm: "down", trunk: { pitch: -0.20 * (1 - s) }, propPos: end, look: end, side };
  }
  if (kind === "putIn" || kind === "takeOut") {
    const rim = opts.rimWld || [target[0], target[1] + 0.14, target[2]], isPut = kind === "putIn";
    if (u < 0.35) { const p = reachArc(rest, rim, u / 0.35, { arcH: 0.09, outDir }); return { handWld: p, grip: isPut ? "pinch" : "open", palm: "down", trunk: { pitch: 0.12 * mj(u / 0.35) }, propPos: isPut ? p : target, propVisible: isPut, look: rim, side }; }
    if (u < 0.62) { const s = mj((u - 0.35) / 0.27); const p = lerpA(rim, target, isPut ? s : 1 - s); return { handWld: p, grip: "pinch", palm: "down", trunk: { pitch: 0.12 }, propPos: p, propVisible: isPut ? (u < 0.55) : (u > 0.45), look: target, side }; }
    const s = (u - 0.62) / 0.38; const p = reachArc(rim, rest, s, { arcH: 0.06, outDir }); return { handWld: p, grip: isPut ? "relaxed" : "pinch", palm: "in", trunk: { pitch: 0.12 * (1 - s) }, propPos: isPut ? target : p, propVisible: !isPut, look: isPut ? rim : p, side };
  }
  if (kind === "pickUp" || kind === "putDown") {
    const isPick = kind === "pickUp", carry = opts.carryWld || [rest[0], rest[1] + 0.12, rest[2] + 0.18];
    if (u < 0.35) { const s = u / 0.35; const p = reachArc(isPick ? rest : carry, target, s, { arcH: 0.05, outDir }); return { handWld: p, grip: isPick ? "open" : "wrap", palm: "in", trunk: { pitch: 0.22 * mj(s) }, propPos: isPick ? target : p, look: target, side }; }
    if (u < 0.45) return { handWld: target, grip: isPick ? "wrap" : "open", palm: "in", trunk: { pitch: 0.22 }, propPos: target, look: target, side };
    const s = (u - 0.45) / 0.55; const p = reachArc(target, isPick ? carry : rest, s, { arcH: 0.06, outDir });
    return { handWld: p, grip: isPick ? "wrap" : "relaxed", palm: "in", trunk: { pitch: 0.22 * (1 - mj(s)) }, propPos: isPick ? p : target, look: isPick ? carry : target, side };
  }
  // default: press / knock / tap
  const hover = [target[0] - fwd[0] * 0.06, target[1] + 0.04, target[2] - fwd[2] * 0.06];
  if (u < 0.4) return { handWld: reachArc(rest, hover, u / 0.4, { arcH: 0.06, outDir }), grip: "point", palm: "down", trunk: { pitch: 0.08 * mj(u / 0.4) }, look: target, side };
  if (u < 0.6) { const s = Math.sin(Math.PI * (u - 0.4) / 0.2); return { handWld: lerpA(hover, target, s), grip: "point", palm: "down", trunk: { pitch: 0.08 }, look: target, side }; }
  return { handWld: reachArc(hover, rest, (u - 0.6) / 0.4, { arcH: 0.04, outDir }), grip: "relaxed", palm: "down", trunk: { pitch: 0.08 * (1 - (u - 0.6) / 0.4) }, look: target, side };
};
