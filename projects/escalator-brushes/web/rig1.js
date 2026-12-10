// ======================================================================================
// rig1.js — NATIVE-ARM 3D PUPPET for the 2D cards: math, body dimensions, IK, pose solver.
// Concatenated after toonbase.js + roman.js (setup.sh: cat toonbase.js roman.js rig1.js rig2.js rig3.js > toon.js),
// so it shares their module scope (rad, clamp, mix, mul, blobPts, headBlob, Pen ...). Names here are prefixed to avoid clashes.
//
// WHY: a card is a flat billboard, so its drawn arms used to be canvas strokes that could not reach anything in the 3D world,
// and people bolted fat 3D "tube arms" onto the head to fake reaching. Here every card character owns a real skeleton
// in METRES (1.75 m tall, upper arm 0.30, forearm 0.26): arms are solved with two-bone IK to any 3D target, legs follow gaits
// or sit on real chairs, and the result is projected onto the card and drawn in depth order. Arms NEVER stretch.
//
// Char-local axes: [r, y, f] = right, up, forward (metres). 'R' side = +r, 'L' side = -r.
// ======================================================================================
export const PXM = 1000 / 2.25;                 // design px per metre (card: 600x1000 design px = 1.35 m x 2.25 m)
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
const rotR = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };   // pitch about r (+ = lean forward)
const rotY = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };   // yaw about up (+ = turn right)
const rotF = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]]; };   // roll about forward (+ = lean right)
const trunkRot = (v, t) => rotY(rotR(rotF(v, t.roll || 0), t.pitch || 0), t.yaw || 0);
const SIDE = { L: -1, R: 1 };

/** Body dimensions in metres. Matches the card art: 1.75 m tall, 0.50 m head, hip joint 0.76 m, shoulders 0.43 m above the hip. */
export const BODY = {
  adult: { ankle: 0.04, thigh: 0.36, shin: 0.36, hipW: 0.085, torso: 0.43, chin: 0.49, shW: 0.17, headH: 0.50, U: 0.30, F: 0.26, hand: 0.09, tHalf: 0.20, tDepth: 0.13, legW: 0.05, armW: 0.046 },
};
BODY.stout = { ...BODY.adult, shW: 0.20, tHalf: 0.235, tDepth: 0.16, hipW: 0.10, armW: 0.05 };
BODY.slim = { ...BODY.adult, shW: 0.16, tHalf: 0.185, tDepth: 0.12 };
BODY.kid = { ankle: 0.03, thigh: 0.26, shin: 0.26, hipW: 0.065, torso: 0.33, chin: 0.38, shW: 0.13, headH: 0.46, U: 0.22, F: 0.19, hand: 0.07, tHalf: 0.16, tDepth: 0.11, legW: 0.042, armW: 0.04 };

/** Two-bone IK in 3D. Bone lengths are CONSTANTS: the target is clamped to 0.97 of full extension, never stretched.
 *  pole = direction the middle joint (elbow / knee) is pushed toward. Returns the middle joint, the end joint and the reach ratio. */
export const ik2 = (S, T, l1, l2, pole, maxK = 0.97) => {
  const d = V.sub(T, S), L = V.len(d) || 1e-6;
  const maxR = maxK * (l1 + l2), minR = Math.abs(l1 - l2) + 0.10 * (l1 + l2);
  const r = clamp(L, minR, maxR), dir = V.mul(d, 1 / L);
  const cosA = clamp((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r), -1, 1), ang = Math.acos(cosA);
  let pv = V.sub(pole, V.mul(dir, V.dot(pole, dir)));
  if (V.len(pv) < 1e-4) pv = V.sub([0, -1, 0], V.mul(dir, dir[1] * -1));
  pv = V.norm(pv);
  const mid = V.add(S, V.add(V.mul(dir, l1 * Math.cos(ang)), V.mul(pv, l1 * Math.sin(ang))));
  const end = V.add(S, V.mul(dir, r));
  return { mid, end, reach: L / (l1 + l2), clamped: L > maxR, gap: Math.max(0, L - maxR) };
};

/** FK arm for rest / swing: pitch (fwd +), abd (out +), elbow flex (fwd/up +), all radians. */
const fkArm = (S, side, U, F, pitch, abd, elbow) => {
  const dirOf = (p, a) => V.norm([side * Math.sin(a), -Math.cos(a) * Math.cos(p), Math.sin(p) * Math.cos(a)]);
  const d1 = dirOf(pitch, abd), d2 = dirOf(pitch + elbow, abd * 0.6);
  const mid = V.add(S, V.mul(d1, U)), end = V.add(mid, V.mul(d2, F));
  return { mid, end, reach: V.len(V.sub(end, S)) / (U + F), clamped: false, gap: 0, fk: true };
};

/** Default pose container. hip = pelvis joint relative to the ground point under the character. */
export const newPose = (B = BODY.adult) => ({
  hip: [0, B.ankle + B.thigh + B.shin, 0],
  trunk: { pitch: 0.02, roll: 0, yaw: 0 }, head: { yaw: 0, pitch: 0, roll: 0 },
  feet: { L: { p: [-B.hipW - 0.03, B.ankle, 0.02], pitch: 0, yaw: -0.08 }, R: { p: [B.hipW + 0.03, B.ankle, 0.02], pitch: 0, yaw: 0.08 } },
  arms: { L: { k: 'fk', pitch: 0.06, abd: 0.12, elbow: 0.2 }, R: { k: 'fk', pitch: 0.06, abd: 0.12, elbow: 0.2 } },
  pelvis: { yaw: 0, roll: 0 },
});

const defaultPole = (side, S, T) => { const up = clamp((T[1] - S[1]) / 0.5, 0, 1); return V.norm([side * (0.35 + 0.5 * up), -1 + 1.0 * up, -0.28]); };

/** Solve every joint in char-local metres from a pose. Includes the reach assist: if an IK target is too far for the arm the
 *  trunk leans (pitch + yaw, up to maxLean) BEFORE the arm is allowed to run out; whatever is still out of reach is reported
 *  in J.gap (metres) so the story can step, stand, slide the object or move it closer. */
export const solveJoints = (C, pose, maxLean = 0.5) => {
  const B = C.B, P = pose.hip;
  const pel = pose.pelvis || { yaw: 0, roll: 0 };
  const tr = { pitch: pose.trunk.pitch, roll: pose.trunk.roll, yaw: pose.trunk.yaw };
  const J = { hip: P, B };
  const armTargets = {};
  for (const s of ['L', 'R']) { const a = pose.arms[s]; if (a && a.k === 'ik') armTargets[s] = a.tf ? null : a.to; }
  const frame = (v, t) => V.add(P, trunkRot(v, t));
  let assisted = 0;
  const solveArms = (t) => {
    const out = {}, shoulders = { L: frame([-B.shW, B.torso, 0], t), R: frame([B.shW, B.torso, 0], t) };
    for (const s of ['L', 'R']) {
      const a = pose.arms[s] || { k: 'fk', pitch: 0.06, abd: 0.12, elbow: 0.2 }, S = shoulders[s], sd = SIDE[s];
      if (a.k === 'fk') { out[s] = fkArm(S, sd, B.U, B.F, a.pitch || 0, a.abd ?? 0.12, a.elbow ?? 0.2); out[s].S = S; out[s].T = out[s].end; out[s].assist = false; continue; }
      const T = a.tf ? frame(a.tf, t) : a.to;               // 'tf' follows the trunk lean, 'to' is char-local absolute
      const r = ik2(S, T, B.U, B.F, a.pole ? V.norm(a.pole) : defaultPole(sd, S, T));
      out[s] = { ...r, S, T, assist: a.assist !== false && !a.tf };
    }
    return out;
  };
  let arms = solveArms(tr);
  // reach assist: lean toward the farthest out-of-comfort target (never stretch)
  for (let it = 0; it < 10; it++) {
    let worst = null;
    for (const s of ['L', 'R']) if (arms[s].assist && arms[s].reach > 0.9 && (!worst || arms[s].reach > worst.reach)) worst = { ...arms[s], s };
    if (!worst || Math.abs(tr.pitch) >= maxLean) break;
    const toT = V.sub(worst.T, P), fwd = toT[2], lat = toT[0];
    tr.pitch = clamp(tr.pitch + 0.045 * Math.sign(fwd || 1), -maxLean, maxLean);
    tr.yaw = clamp(tr.yaw + 0.03 * Math.sign(lat - (worst.S[0] - P[0])) * (Math.abs(lat) > 0.12 ? 1 : 0), -0.6, 0.6);
    arms = solveArms(tr); assisted++;
  }
  J.trunk = tr; J.assisted = assisted;
  J.sh = { L: arms.L.S, R: arms.R.S };
  J.el = { L: arms.L.mid, R: arms.R.mid }; J.wr = { L: arms.L.end, R: arms.R.end };
  J.fk = { L: !!arms.L.fk, R: !!arms.R.fk };
  J.reach = { L: arms.L.reach, R: arms.R.reach }; J.gap = { L: arms.L.gap, R: arms.R.gap }; J.clamped = { L: arms.L.clamped, R: arms.R.clamped };
  J.hd = {}; J.hdir = {};
  for (const s of ['L', 'R']) {
    const a = pose.arms[s] || {}, fd = V.norm(V.sub(arms[s].end, arms[s].mid));
    const hdir = a.hdir ? V.norm(trunkRot(a.hdir, tr)) : fd;
    J.hdir[s] = hdir; J.hd[s] = V.add(arms[s].end, V.mul(hdir, B.hand * 0.55));
  }
  // spine / head
  J.pelvisTop = frame([0, -0.06, 0], tr); J.neck = frame([0, B.torso, 0], tr); J.chin = frame([0, B.chin, 0], tr);
  const hr = { pitch: (tr.pitch) + (pose.head.pitch || 0), roll: (tr.roll) + (pose.head.roll || 0), yaw: (tr.yaw) + (pose.head.yaw || 0) };
  const hUp = V.add([0, 0, 0], trunkRot([0, 1, 0], hr)), hFwd = trunkRot([0, 0, 1], hr);
  J.headC = V.add(J.chin, V.mul(hUp, B.headH / 2)); J.headUp = hUp; J.headFwd = hFwd;
  J.torsoFwd = trunkRot([0, 0, 1], tr);
  // legs (attach at the pelvis; pelvis yaw/roll tilt the hip line)
  const pr = { pitch: 0, roll: pel.roll || 0, yaw: pel.yaw || 0 };
  J.hp = {}; J.kn = {}; J.an = {}; J.heel = {}; J.toe = {};
  for (const s of ['L', 'R']) {
    const sd = SIDE[s], H = V.add(P, trunkRot([sd * B.hipW, 0, 0], pr)), F = pose.feet[s];
    const r = ik2(H, F.p, B.thigh, B.shin, V.norm([sd * 0.12, 0.05, 1]), 0.995);
    J.hp[s] = H; J.kn[s] = r.mid; J.an[s] = r.end;
    const fy = (F.yaw || 0) + (pel.yaw || 0), fp = F.pitch || 0;
    const rel = (v) => V.add(r.end, rotY(rotR(v, -fp), fy));
    J.heel[s] = rel([0, -B.ankle, -0.06]); J.toe[s] = rel([0, -B.ankle, 0.17]);
  }
  return J;
};

/** world <-> char-local */
export const charAxes = (heading) => ({ F: [Math.sin(heading), 0, Math.cos(heading)], Rt: [-Math.cos(heading), 0, Math.sin(heading)] });
export const toWorld = (root, heading, loc) => { const { F, Rt } = charAxes(heading); return [root[0] + Rt[0] * loc[0] + F[0] * loc[2], root[1] + loc[1], root[2] + Rt[2] * loc[0] + F[2] * loc[2]]; };
export const toLocal = (root, heading, w) => { const { F, Rt } = charAxes(heading), d = [w[0] - root[0], w[1] - root[1], w[2] - root[2]]; return [d[0] * Rt[0] + d[2] * Rt[2], d[1], d[0] * F[0] + d[2] * F[2]]; };
/** card frame: the card is a vertical billboard facing the camera. Projects world points to design px + depth (m, + = toward camera). */
export const cardFrame = (pos, cam, s = 1) => {
  const dx = cam[0] - pos[0], dz = cam[2] - pos[2], d = Math.hypot(dx, dz) || 1, n = [dx / d, 0, dz / d], cx = [n[2], 0, -n[0]];
  return { pos, n, cx, s, project: (P) => { const rel = V.sub(P, pos); return { x: 300 + V.dot(rel, cx) * PXM / s, y: 975 - rel[1] * PXM / s, d: V.dot(rel, n) / s }; } };
};
export const unprojectCard = (fr, x, y, d = 0) => V.add(fr.pos, V.add(V.add(V.mul(fr.cx, (x - 300) * fr.s / PXM), [0, (975 - y) * fr.s / PXM, 0]), V.mul(fr.n, d * fr.s)));
