// ============================================================================
// rig.js — universal native-arm cast + staging grammar (the fix for "face arms").
// Concatenated after toonbase.js and roman.js:  cat toonbase.js roman.js rig.js > toon.js
// Everything below shares the base scope (INK, SKIN, blobPts, headBlob, faceFront,
// hatOn, hatBehind, faceSide, lidOf, curve, ellPts, rrect, rotPts, rotAbout, lerp2,
// mul, mix, rad, clamp, rnd, ik, SH_SKIN, SH_CLOTH...).
//
// The laws encoded here (mirrored in SKILL.md §5.4–5.7):
//   1. Arms are anchored at the SHOULDERS (top corners of the torso bean), never at the
//      face, neck or chest. Two segments (upper/fore) with fixed lengths — an arm never
//      stretches. If a target is out of reach, the BODY leans/steps, not the arm.
//   2. Hands grip props: props attach to the hand point (or the object point for grabs)
//      and rotate with the verb.
//   3. Sitting: hips on the seat, thighs horizontal TOWARD THE TABLE, shins down, feet
//      planted. Chairs face the table (backrest away from it), never the camera.
//   4. Walk/run: arms counterswing; carrying an object damps the same-side swing.
// ============================================================================

// ---------- shared rig geometry (design canvas 600x1000, soles at y=975) ----------
const RIG_LEGS = 1.38, RIG_TORSO = 1.08;                    // in HH, adult build
export const RIG = {
  armU: 0.52, armF: 0.48,                                   // upper/fore arm lengths in HH
  seatK: 0.16,                                              // hip sits seatY - seatK*HH
  tableK: 0.62,                                             // table top y = seat top - tableK*HH
  thighK: 0.56,                                             // thigh length in HH (horizontal when seated)
  stride: 1.5,                                              // metres per full walk cycle
  seatDrop: 0.6,                                            // seat top y = sole - seatDrop*legs*HH
};
/** correct seat-top design y for a build (adult ≈ 792, so shins end at the floor) */
export const seatFor = (build = "adult", seed = 3) => {
  const legs = { adult: RIG_LEGS, stout: 1.32, kid: 1.0 }[build] ?? RIG_LEGS;
  const H = headBlob(seed, build === "kid" ? 112 : 118, 0);
  return 975 - RIG.seatDrop * legs * 2 * H.b;
};
/** matching table-top design y */
export const tableFor = (build = "adult", seed = 3) => seatFor(build, seed) - RIG.tableK * 2 * headBlob(seed, build === "kid" ? 112 : 118, 0).b;

// local helpers (motion.js lives in a separate module, so keep tiny copies here)
const rigQ = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const rigBlink = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };

// two-bone IK for an arm: returns { S, e, h } — h is CLAMPED, an arm never stretches
const ikArm = (S, tgt, l1, l2, bend) => {
  let dx = tgt[0] - S[0], dy = tgt[1] - S[1], d0 = Math.hypot(dx, dy) || 1;
  const d = clamp(d0, Math.abs(l1 - l2) + 4, (l1 + l2) * 0.985);
  const hx = S[0] + dx / d0 * d, hy = S[1] + dy / d0 * d;   // hand pulled to the reachable sphere
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const k = Math.atan2(hy - S[1], hx - S[0]) - bend * A;
  return { S, e: [S[0] + l1 * Math.cos(k), S[1] + l1 * Math.sin(k)], h: [hx, hy] };
};

// ---------- props (drawn at an anchor point; a = tilt deg, s = scale) ----------
export const drawProp = (p, kind, x, y, u, a = 0, s = 1) => {
  const R = (pts) => rotPts(pts.map(([px, py]) => [x + px * s, y + py * s]), rad(a), x, y);
  const ol = 2.2 * u * s;
  switch (kind) {
    case "glass": { // wine glass; anchor = base on the table
      p.poly(R([[-4, -40], [4, -40], [4, 0], [-4, 0]]), "#e8d9c4", ol);
      p.poly(R([[-16, -92], [16, -92], [11, -44], [-11, -44]]), "#f4efe6", ol);
      p.poly(R([[-13, -86], [13, -86], [10, -62], [-10, -62]]), "#c0303a", 0);
      p.stroke(R([[-13, -84], [11, -80]]), 2.4 * u * s, "#ffffff88");
      break; }
    case "mug": {
      p.poly(R([[-13, -34], [13, -34], [13, 0], [-13, 0]]), "#d07840", ol);
      p.stroke(R([[13, -26], [22, -22], [22, -10], [13, -7]]), 3.4 * u * s, "#d07840");
      p.ell(x, y - 34 * s, 12 * s, 4 * s, "#6a3a1c", ol * 0.6);
      break; }
    case "bottle": {
      p.poly(R([[-9, 0], [9, 0], [9, -52], [4, -60], [4, -76], [-4, -76], [-4, -60], [-9, -52]]), "#3f7a4a", ol);
      p.poly(R([[-4, -86], [4, -86], [4, -76], [-4, -76]]), "#8a5a34", ol);
      break; }
    case "cup": { p.poly(R([[-11, 0], [11, 0], [8, -24], [-8, -24]]), "#e8e2d4", ol); p.stroke(R([[-8, -20], [8, -20]]), 2 * u * s, "#b0906a"); break; }
    case "bag": { // shopping bag, anchor = bottom center
      p.poly(R([[-20, 0], [20, 0], [17, -44], [-17, -44]]), "#d8b04a", ol);
      p.stroke(R([[-12, -44], [-6, -62]]), 3 * u * s, "#8a5a34");
      p.stroke(R([[12, -44], [6, -62]]), 3 * u * s, "#8a5a34");
      p.stroke(R([[-8, -26], [8, -26]]), 2.4 * u * s, mul("#d8b04a", [0.7, 0.7, 0.7]));
      break; }
    case "box": {
      p.poly(R([[-22, -40], [22, -40], [22, 0], [-22, 0]]), "#c9a15e", ol);
      p.stroke(R([[-22, -20], [22, -20]]), 2.4 * u * s, mul("#c9a15e", [0.72, 0.72, 0.72]));
      p.stroke(R([[0, -40], [0, -20]]), 2.4 * u * s, mul("#c9a15e", [0.72, 0.72, 0.72]));
      break; }
    case "sack": {
      p.poly(R([[-18, 0], [18, 0], [13, -40], [-13, -40]]), "#d8c9a6", ol);
      p.stroke(R([[-13, -40], [0, -52]]), 3.4 * u * s, "#8a5a34");
      p.stroke(R([[13, -40], [0, -52]]), 3.4 * u * s, "#8a5a34");
      break; }
    case "plate": { p.ell(x, y, 26 * s, 8 * s, "#f2ede2", ol); p.ell(x, y - 1.5 * s, 17 * s, 5 * s, "#ffffff", 0); break; }
    case "bowl": {
      p.poly(R([[-20, 0], [20, 0], [13, -16], [-13, -16]]), "#e2e8ee", ol);
      p.ell(x, y - 16 * s, 13 * s, 4.4 * s, "#c0303a", ol * 0.7);
      break; }
    case "tray": { p.ell(x, y, 30 * s, 9 * s, "#b08a4a", ol); p.ell(x, y - 2 * s, 24 * s, 6 * s, mul("#b08a4a", [0.8, 0.8, 0.8]), 0); break; }
    case "rifle": { // anchor = grip; barrel up at a = 0, a = 90 points forward (+x)
      p.poly(R([[-6, 16], [10, 16], [14, 4], [12, -4], [-8, -4], [-9, 8]]), "#7a4b2a", ol);          // stock
      p.poly(R([[-4, -4], [4, -4], [4, -58], [-4, -58]]), "#5a5f66", ol);                            // receiver+barrel
      p.poly(R([[-7, -26], [7, -26], [7, -18], [-7, -18]]), "#6a4a30", ol);                          // handguard
      p.stroke(R([[-2, -58], [-2, -66]]), 2.6 * u * s, "#3a3f46");
      break; }
    case "pistol": {
      p.poly(R([[-5, 0], [7, 0], [7, -14], [-5, -14]]), "#4a5058", ol);
      p.poly(R([[-5, -14], [7, -14], [7, -20], [-2, -20], [-5, -10]]), "#3a3f46", ol);
      break; }
    case "sword": {
      p.poly(R([[-3, 0], [3, 0], [3, 10], [-3, 10]]), "#8a5a34", ol);
      p.poly(R([[-9, 0], [9, 0], [9, -6], [-9, -6]]), "#d9a845", ol);
      p.poly(R([[-3.4, -6], [3.4, -6], [2, -64], [0, -72], [-2, -64]]), "#c9ccd2", ol);
      break; }
    case "baton": { p.poly(R([[-4, 12], [4, 12], [4, -34], [-4, -34]]), "#3a3f46", ol); break; }
    case "flag": {
      p.poly(R([[-2.6, 14], [2.6, 14], [2.6, -92], [-2.6, -92]]), "#8a5a34", ol);
      p.poly(R([[2.6, -92], [46 + 6 * Math.cos(a / 30), -86], [44, -70], [2.6, -64]]), "#c0303a", ol);
      break; }
    case "phone": { p.poly(R([[-8, -14], [8, -14], [8, 6], [-8, 6]]), "#2f333b", ol); p.poly(R([[-6, -12], [6, -12], [6, -2], [-6, -2]]), "#9fd4ff", 0); break; }
    case "book": { p.poly(R([[-14, -20], [14, -20], [14, 0], [-14, 0]]), "#c0303a", ol); p.stroke(R([[0, -20], [0, 0]]), 2.2 * u * s, "#f2ede2"); break; }
    case "lantern": {
      p.poly(R([[-4, -6], [4, -6], [4, 4], [-4, 4]]), "#8a5a34", ol);
      p.poly(R([[-10, -30], [10, -30], [8, -6], [-8, -6]]), "#e8c878", ol);
      p.stroke(R([[0, -30], [0, -38]]), 2.6 * u * s, "#4a3426");
      break; }
    default: break;
  }
};

// ---------- furniture (staging cards; chairs FACE the table) ----------
// All coordinates are design units on the 600x1000 card; floor = 975.
const FLOOR = 975;
/** round pedestal table, FRONT view (café two-shot). topY = table-top surface y. */
export const tableFront = (p, { x = 300, topY = 648, hw = 130, ry = 26, col = "#c06a28" } = {}) => {
  const thick = thickAngle(rad(-120)), ow = 4.6 * 2.36;
  p.poly([[x - 18, topY + ry * 0.4], [x + 18, topY + ry * 0.4], [x + 24, FLOOR - 4], [x - 24, FLOOR - 4]], mul(col, [0.72, 0.72, 0.72]), 2.4 * 2.36);
  p.ell(x, FLOOR - 2, 62, 16, mul(col, [0.62, 0.62, 0.62]), 2.4 * 2.36);
  const top = ellPts(x, topY, hw, ry);
  p.gradFill(top, col, mul(col, [0.62, 0.62, 0.72]), rad(-120), 0.3);
  p.ell(x, topY - ry * 0.16, hw * 0.94, ry * 0.8, mul(col, [1.12, 1.08, 1.0]), 0);
  p.inkRing(top, ow, thick);
};
/** rectangular table, side view. len may be negative (extends screen-left). */
export const tableSide = (p, { x = 300, topY = 648, len = 240, col = "#b5653f" } = {}) => {
  p.poly([[x, topY], [x + len, topY], [x + len, topY + 13], [x, topY + 13]], col, 2.4 * 2.36);
  for (const k of [0.12, 0.88]) { const lx = x + len * k; p.poly([[lx - 6, topY + 13], [lx + 6, topY + 13], [lx + 6, FLOOR - 4], [lx - 6, FLOOR - 4]], mul(col, [0.62, 0.62, 0.62]), 2.4 * 2.36); }
};
/** chair FRONT-3/4: chairBack before the sitter (backrest + rear legs), chairFront after
 *  (seat front edge + front legs). side = direction the sitter faces (-1 table to left). */
export const chairBack = (p, { x = 220, seatY = 784, side = -1, col = "#a05a2c" } = {}) => {
  const bx = x - side * 36;                                     // backrest post on the away-from-table side
  p.poly([[bx - 9, seatY - 2], [bx + 9, seatY - 2], [bx + 9, seatY - 218], [bx - 9, seatY - 218]], mul(col, [0.78, 0.78, 0.78]), 2.4 * 2.36);
  p.poly([[bx - 11, seatY - 218], [bx + 11, seatY - 218], [bx + 11, seatY - 192], [bx - 11, seatY - 192]], col, 2.4 * 2.36);
  p.stroke([[bx - side * 8, seatY], [bx - side * 12, FLOOR - 4]], 5.4 * 2.36, mul(col, [0.68, 0.68, 0.68]));
};
export const chairFront = (p, { x = 220, seatY = 784, side = -1, col = "#a05a2c" } = {}) => {
  const fx = x + side * 22;                                     // front edge of the seat, toward the table
  p.poly([[x - side * 30, seatY - 6], [fx + side * 30, seatY - 6], [fx + side * 30, seatY + 9], [x - side * 30, seatY + 9]], col, 2.4 * 2.36);
  p.stroke([[fx + side * 22, seatY + 8], [fx + side * 30, FLOOR - 4]], 5.4 * 2.36, col);
  p.stroke([[x - side * 18, seatY + 8], [x - side * 26, FLOOR - 4]], 5.4 * 2.36, mul(col, [0.8, 0.8, 0.8]));
};
/** chair SIDE view: face +1 = sitter faces screen right (backrest behind). */
export const chairSide = (p, { x = 220, seatY = 784, face = 1, col = "#a05a2c" } = {}) => {
  p.poly([[x - 30, seatY - 6], [x + 30, seatY - 6], [x + 30, seatY + 9], [x - 30, seatY + 9]], col, 2.4 * 2.36);
  const bx = x - face * 28;
  p.poly([[bx - face * 9, seatY - 218], [bx + face * 9, seatY - 218], [bx + face * 9, seatY], [bx - face * 9, seatY]], mul(col, [0.85, 0.85, 0.85]), 2.4 * 2.36);
  for (const [lx, sh] of [[x - 24, 0.8], [x + 24, 1], [bx - face * 5, 0.85], [x + face * 20, 1]])
    p.stroke([[lx, seatY + 8], [lx + (sh < 1 ? -4 : 3), FLOOR - 4]], 5.4 * 2.36, mul(col, [sh, sh, sh]));
};

// ---------- the rig: poseable figure with native two-segment shoulder arms ----------
// outfit: { jacket|tunic, pants, boots, skin, hair, cap, hat, dress, apron, buttons, belt, sash, build, hood, moustache }
// opts: expr, look, blink, seed, facing(-1|0|1), tilt, headTilt, bob, light, wv, sit:{seatY, face}, layers
// arms L/R — string name or object:
//   { kind:'reach'|'touch', t:[x,y] }                     hand to an exact design-space point
//   { kind:'grab', t:[x,y], prop?, a?, s? }               hand closes ON a prop drawn at t
//   { kind:'spin', t:[x,y], r:28, a:deg, prop, s? }       hand rides the rim of a rotating object
//   { kind:'hold', prop, a?, s?, t? }                     prop carried in hand
//   { kind:'holdUp'|'offer', prop, a?, s? }               prop raised / extended forward
//   { kind:'push'|'pull', t? }                            shove / haul (add opts.tilt lean)
//   { kind:'both', t:[x,y], prop?, a?, s? }               this arm joins the other at one target
//   { kind:'aim', weapon:'rifle'|'pistol', aim:deg }      weapon aimed (aim 0 = level, +down)
//   strings: hang point up wave hip belly cheek thumb temple cross lift cover pocket rest lap
// layers: 'all' (default) | 'behind' (figure + back arms) | 'front' (front arms + props only)
export const poseFront = (p, o, opts = {}) => {
  const { expr0 = "neutral", look = 0, blink = 0, seed = 3, facing = 0, tilt = 0, headTilt = 0, bob = 0,
    light = rad(-120), layers = "all", wv = 0 } = opts;
  const expr = FACE[expr0] ? expr0 : "neutral";
  const lid = lidOf(blink), skin = o.skin ?? SKIN;
  const Bd = { adult: { a: 118, torso: RIG_TORSO, legs: RIG_LEGS, tw: 0.8 }, stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 }, kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 } }[o.build ?? "adult"];
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const sit = opts.sit, face = sit ? (sit.face ?? (facing || 1)) : 1;
  const OFF = opts.at || [0, 0];                              // place the figure anywhere on the card
  if (OFF[0] || OFF[1]) { p.g.save(); p.g.translate(OFF[0], OFF[1]); }
  const sole = 975;
  let torsoBot, hipY;
  if (sit) { hipY = sit.seatY - RIG.seatK * HH; torsoBot = hipY + 0.14 * HH; }
  else { torsoBot = sole - Bd.legs * HH - bob * HH; hipY = torsoBot - 0.12 * HH; }
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = mix(o.pants ?? o.tunic ?? "#3b3f52", INK, 0.62);
  const jacket = o.jacket ?? o.tunic ?? "#4f7fb8";
  const armCol = mix(jacket, INK, 0.5);
  const l1 = RIG.armU * HH, l2 = RIG.armF * HH;
  const tableTop = () => (sit ? sit.seatY - RIG.tableK * HH : torsoBot - 0.5 * HH);
  // ---- geometry only (no drawing) so 'front' layer can re-run this cheaply ----
  p.rot = null;
  const drawAll = layers !== "front";
  if (drawAll) {
    // legs
    if (sit) {
      for (const sd of [-1, 1]) {
        const hx = cx + sd * 13 * u, kx = hx + face * RIG.thighK * HH * 0.62, ky = hipY + 0.1 * HH;
        const fx2 = kx + face * 6 * u, fy = sole - 4 * u;
        p.stroke(curve([hx, hipY], [kx, ky], [fx2, fy]), 5.8 * u, legCol);
        p.stroke([[fx2 - face * 2 * u, fy], [fx2 + face * 11 * u, fy - 0.5 * u]], 7.5 * u + 3, INK);
        p.stroke([[fx2 - face * 2 * u, fy], [fx2 + face * 11 * u, fy - 0.5 * u]], 7.5 * u, o.boots ?? "#4a3426");
      }
    } else {
      for (const sd of [-1, 1]) {
        const hx = cx + sd * 15 * u, fx2 = cx + sd * 22 * u, fy = sole - 4 * u;
        p.stroke(curve([hx, hipY], [(hx + fx2) / 2 + sd * 2 * u, (hipY + fy) / 2], [fx2, fy]), 5.8 * u, legCol);
        p.stroke([[fx2 - sd * 3 * u, fy], [fx2 + sd * 12 * u, fy + 0.5 * u]], 7.5 * u + 3, INK);
        p.stroke([[fx2 - sd * 3 * u, fy], [fx2 + sd * 12 * u, fy + 0.5 * u]], 7.5 * u, o.boots ?? "#4a3426");
      }
    }
  }
  // ---- arm verbs -> {S, e, h} + flags ----
  const S = (side) => [cx + 3 * u * facing + side * 0.85 * ((Bd.tw / 2) * W / 1.06), chin + 0.14 * HH];
  const verb = (side, spec0) => {
    const Sd = S(side), Taw = (Bd.tw / 2) * W / 1.06;
    let spec = typeof spec0 === "string" ? { kind: spec0 } : (spec0 || { kind: "hang" });
    const K = spec.kind;
    const arm = (t, bend, extra = {}) => ({ ...ikArm(Sd, t, l1, l2, bend), ...extra });
    switch (K) {
      case "point": return arm([Sd[0] + side * 0.62 * W, Sd[1] - 0.06 * HH], side * 0.9, { front: false, finger: true });
      case "up": case "raise": return arm([Sd[0] + side * 0.3 * W, hc - 0.5 * HH], side * 0.9, { front: false });
      case "wave": return arm([Sd[0] + side * (0.34 * W + 5 * u * Math.sin(wv)), hc - 0.48 * HH], side * 0.9, { front: false });
      case "hip": return arm([tcx2() + side * 0.92 * Taw, torsoBot - 0.3 * HH], side * 1.35, { front: false });
      case "belly": return arm([tcx2() + side * 0.22 * Taw, torsoBot - 0.42 * HH], side * 1.2, { front: true });
      case "cheek": case "facepalm": return arm([cx + side * (H.a + 3 * u), hc + 0.2 * H.b], side * 1.1, { front: false });
      case "thumb": return arm([Sd[0] + side * 0.42 * W, Sd[1] + 0.06 * HH], side, { front: false, thumb: true });
      case "temple": return arm([cx + side * (H.a + 14 * u), hc - 0.12 * HH], side * 1.15, { front: false });
      case "cross": return arm([tcx2() - side * 0.42 * Taw, Sd[1] + 0.42 * HH], side * 0.7, { front: true });
      case "lift": return arm([Sd[0] + side * 0.12 * W, hc - 0.95 * HH], side * 0.9, { front: false });
      case "cover": return arm([cx + side * 0.42 * H.a, hc - 0.8 * H.b], side * 1.1, { front: false });
      case "pocket": return arm([tcx2() + side * 0.72 * Taw, torsoBot - 0.06 * HH], side * 1.1, { front: false });
      case "rest": { const tx = tcx2() + face * 0.75 * Taw + side * 0.3 * Taw; return arm([tx, tableTop() + 3 * u], side * 0.9, { front: true }); }
      case "lap": return arm([tcx2() + side * 0.34 * Taw + face * 0.3 * Taw, torsoBot + 0.1 * HH], side * 0.9, { front: false });
      case "reach": case "touch": case "grab": case "spin": {
        const at = spec.t ? [spec.t[0] - OFF[0], spec.t[1] - OFF[1]] : null;   // absolute card target -> body space
        const t = at || [Sd[0] + side * 1.4 * Taw, Sd[1] + 0.3 * HH];
        const hand = K === "spin" ? [t[0] + Math.cos(rad(spec.a || 0)) * (spec.r ?? 28), t[1] + Math.sin(rad(spec.a || 0)) * (spec.r ?? 28)] : t;
        const tAbs = spec.t || [Sd[0] + side * 1.4 * Taw + OFF[0], Sd[1] + 0.3 * HH + OFF[1]];
        return { ...ikArm(Sd, hand, l1, l2, side * (K === "spin" ? 0.8 : 0.95)), front: true, grab: K === "grab" || K === "spin",
          spin: K === "spin" ? spec : null, prop: spec.prop, propA: spec.a, propS: spec.s, t: tAbs, propAtT: K === "grab" || K === "spin" || (K === "reach" && spec.prop) };
      }
      case "hold": { const t = spec.t || [Sd[0] + side * (1.05 * Taw + 10 * u), torsoBot - 0.22 * HH];
        return { ...ikArm(Sd, t, l1, l2, side * 0.85), front: false, prop: spec.prop, propA: spec.a, propS: spec.s }; }
      case "holdUp": case "offer": { const up = K === "holdUp";
        const t = spec.t || [Sd[0] + side * (up ? 0.4 : 0.62) * W, Sd[1] - (up ? 0.55 : 0.1) * HH];
        return { ...ikArm(Sd, t, l1, l2, side * 0.9), front: true, prop: spec.prop, propA: spec.a, propS: spec.s }; }
      case "push": { const t = spec.t || [cx + face * 1.9 * Taw, Sd[1] + 0.16 * HH]; return { ...ikArm(Sd, t, l1, l2, side * 0.5), front: true, palm: 1 }; }
      case "pull": { const t = spec.t || [tcx2() - face * 0.15 * Taw + side * 0.3 * Taw, Sd[1] + 0.28 * HH]; return { ...ikArm(Sd, t, l1, l2, side * 1.5), front: true }; }
      case "both": { const t = spec.t || [tcx2() + face * 0.9 * Taw, torsoBot - 0.5 * HH];
        return { ...ikArm(Sd, [t[0] + side * 7 * u, t[1] + 2 * u], l1, l2, side * 1.15), front: true, grab: true,
          prop: side > 0 ? spec.prop : null, propA: spec.a, propS: spec.s, t, propAtT: !!spec.prop }; }
      case "aim": { const wp = spec.weapon || "rifle", am = rad(spec.aim ?? 0);
        const chest = [Sd[0] + side * 0.58 * Taw, Sd[1] + 0.2 * HH];                    // grip at chest height
        const grip = side > 0 ? chest : [chest[0] + (facing || 1) * 0.55 * Taw, chest[1] - 0.06 * HH]; // support hand rides the forestock
        return { ...ikArm(Sd, grip, l1, l2, side * 1.15), front: true, weapon: wp, aim: am }; }
      default: return arm([Sd[0] + side * 5 * u, chin + 1.06 * HH - (sit ? 0.1 * HH : 0)], side, { front: false });
    }
    function tcx2() { return cx + 3 * u * facing; }
  };
  const arms = [verb(-1, opts.L), verb(1, opts.R)];
  const drawArm = (a) => {
    p.stroke(curve(a.S, a.e, a.h), 5.2 * u, armCol);
    p.dot(a.h[0], a.h[1], 5.5 * u);
    const dx = a.h[0] - a.e[0], dy = a.h[1] - a.e[1], l = Math.hypot(dx, dy) || 1;
    if (a.finger) p.stroke([[a.h[0], a.h[1]], [a.h[0] + dx / l * 14 * u, a.h[1] + dy / l * 14 * u]], 2.6 * u);
    if (a.thumb) p.stroke([[a.h[0], a.h[1]], [a.h[0] + Math.sign(a.h[0] - cx) * 6 * u, a.h[1] - 12 * u]], 2.6 * u);
    if (a.grab) p.stroke([[a.h[0], a.h[1]], [a.h[0] + dx / l * 11 * u, a.h[1] + dy / l * 11 * u]], 3.6 * u); // closing fingers
    if (a.palm) p.ell(a.h[0] + dx / l * 6 * u, a.h[1] + dy / l * 6 * u, 8 * u, 8 * u, skin, 2.2 * u);
  };
  const drawWeapon = (a, part) => {
    const [hx, hy] = a.h, dx = Math.cos(a.aim), dy = Math.sin(a.aim);
    if (a.weapon === "rifle") {
      if (part === "back") p.band([[hx - dx * 62 * u, hy - dy * 62 * u + 8 * u], [hx + dx * 8 * u, hy + dy * 8 * u]], "#7a4b2a", 6 * u, 1.6 * u, "round");
      else {
        p.band([[hx, hy], [hx + dx * 88 * u, hy + dy * 88 * u]], "#5a5f66", 4.4 * u, 1.5 * u, "round");
        p.band([[hx - dx * 20 * u, hy - dy * 20 * u], [hx + dx * 26 * u, hy + dy * 26 * u]], "#6a4a30", 7 * u, 1.6 * u, "round");
        p.dot(hx + dx * 2 * u, hy + dy * 2 * u, 3 * u, "#3a3f46");
        p.dot(hx - dx * 34 * u, hy - dy * 34 * u, 5.2 * u); // support hand on the forestock
      }
    } else if (a.weapon === "pistol" && part === "front") {
      const muz = [hx + dx * 40 * u, hy + dy * 40 * u];
      p.band([[hx, hy], muz], "#4a5058", 7 * u, 1.6 * u, "round");
      p.band([[hx - dy * 4 * u, hy + dx * 4 * u], [hx - dx * 10 * u - dy * 4 * u, hy - dy * 10 * u + dx * 4 * u]], "#3a3f46", 8 * u, 1.5 * u, "round");
    }
  };
  const layerOK = (frontArm) => layers === "all" || (layers === "front" ? frontArm : !frontArm);
  if (drawAll) {
    // back arms + props held low
    for (const a of arms) if (!a.front && a.weapon) drawWeapon(a, "back");
    for (const a of arms) if (!a.front) drawArm(a);
    for (const a of arms) if (!a.front && a.prop) { const [hx, hy] = a.h; drawProp(p, a.prop, hx, hy - 4 * u, u, a.propA ?? 0, a.propS ?? 1); }
  }
  // torso + head (skipped on the 'front' layer)
  if (drawAll) {
    const Taw = (Bd.tw / 2) * W / 1.06, tcx = cx + 3 * u * facing, tcy = torsoBot - 0.5 * (torsoBot - (chin - 0.25 * HH));
    const T = { a: Taw, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: (o.build === "stout" ? 0.17 : 0.12), asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
    const tp = blobPts(tcx, tcy, T);
    if (o.dress) {
      const dh = (sit ? torsoBot + 0.62 * HH : sole - 0.35 * HH);
      const D = { a: 0.5 * W * 0.98, b: 0.5 * (dh - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
      const dp = blobPts(cx, dh - D.b, D);
      p.gradFill(dp, o.dress, mul(o.dress, SH_CLOTH), light); p.inkRing(dp, ow, thick);
    }
    p.gradFill(tp, jacket, mul(jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.02 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.08 * HH]], o.belt, 5.5 * u, 1.8 * u);
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.apron) p.poly([[tcx - 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.6 * T.a, torsoBot + 0.24 * HH], [tcx - 0.6 * T.a, torsoBot + 0.24 * HH]], o.apron, 1.6 * u);
      for (let i = 0; i < 4; i++) { const y = chin + 0.14 * HH + i * 0.2 * HH; p.dot(tcx + 2 * u * facing, y, 2.6 * u, INK); p.dot(tcx + 2 * u * facing, y, 2 * u, o.buttons ?? mul(jacket, [0.7, 0.7, 0.7])); }
      p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.14 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
    });
    p.inkRing(tp, ow, thick);
    if (o.hood) {
      const hb = blobPts(tcx - facing * 0.2 * T.a, chin + 0.05 * HH, { a: 0.62 * T.a, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.01, seed: seed + 11 });
      p.gradFill(hb, mul(jacket, [0.9, 0.9, 0.95]), mul(jacket, [0.6, 0.6, 0.7]), light); p.inkRing(hb, ow * 0.8, thick);
    }
    // head
    const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
    const Ah = tilt + headTilt;
    p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
    const hp = blobPts(cx, hc, H);
    if (o.hair && !o.cap && !o.hat) { const hb = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.05, b: H.b * 1.06 }); p.poly(hb, o.hair, 0); }
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
    p.inkRing(hp, ow, thick);
    if (o.cap) hatOn(p, { hat: "cap", cap: o.cap, jacket }, hp, H, cx, hc, light, seed, facing, false);
    else if (o.hat && o.hat !== "hair") hatOn(p, { hat: o.hat, jacket }, hp, H, cx, hc, light, seed, facing, false);
    else if (o.hair) hatOn(p, { hat: "hair", hair: o.hair, jacket }, hp, H, cx, hc, light, seed, facing, false);
    faceFront(p, cx, hc, W, expr, facing, look, lid, false, skin, o.moustache, o.build === "stout");
    p.rot = null;
  }
  // front arms + props drawn OVER anything in front (table surface, grabbed object)
  if (layerOK(true)) {
    for (const a of arms) if (a.front) drawArm(a);
    for (const a of arms) if (a.front) {
      const [hx, hy] = a.h;
      if (a.spin && a.prop) drawProp(p, a.prop, a.t[0] - OFF[0], a.t[1] - OFF[1], u, a.spin.a, a.spin.s ?? 1);
      else if (a.prop) drawProp(p, a.prop, (a.propAtT ? a.t[0] : hx) - OFF[0], (a.propAtT ? a.t[1] : hy - 4 * u) - OFF[1], u, a.propA ?? 0, a.propS ?? 1);
      if (a.weapon) drawWeapon(a, "front");
    }
  }
  if (OFF[0] || OFF[1]) p.g.restore();
};

// ---------- poseSide: side-view figure for gait-heavy shots (walk/run/push/pull/sit) ----------
// Faces screen right (+1) — flip the card for leftward travel. Legs use the planted-foot
// march (stance foot slides back at true speed); arms IK to verb targets, so carried props
// swing naturally. opts: mode walk|run|stand|sit|push|pull|fall, phase, stride, stomp, leanExtra,
// L/R verbs (side targets), seatY (sit), layers, expr, look, blink, seed, light.
export const poseSide = (p, o, opts = {}) => {
  const { mode = "stand", phase = 0, stride = 1, expr0 = "neutral", blink = 0, seed = 1,
    light = rad(-120), layers = "all", leanExtra = 0, stomp = 1 } = opts;
  const expr = FACE[expr0] ? expr0 : "neutral";
  const lid = lidOf(blink), skin = o.skin ?? SKIN, two = Math.PI * 2;
  const Bd = { adult: { a: 118, torso: RIG_TORSO, legs: RIG_LEGS, tw: 0.8 }, stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 }, kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 } }[o.build ?? "adult"];
  const H = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const run = mode === "run", walk = mode === "walk" || run;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1l = legLen / 2, l2l = legLen / 2;
  const legCol = mix(o.pants ?? o.tunic ?? "#3b3f52", INK, 0.62);
  const jacket = o.jacket ?? o.tunic ?? "#4f7fb8";
  const armCol = mix(jacket, INK, 0.5);
  let hipY, legsArr = [];
  const S370 = 370 * (run ? 1.35 : 1) * stride;
  const st = (ph) => {
    const c = (((phase + ph) % 1) + 1) % 1;
    if (c < 0.5) { const s2 = c / 0.5; return { x: S370 / 2 - S370 * s2, h: 0, stance: true, s: s2 }; }
    const s2 = (c - 0.5) / 0.5;
    const liftH = run ? 55 : Math.max(22, 40 + 70 * (stomp - 1));
    return { x: -S370 / 2 + S370 * s2 - (S370 / Math.PI) * Math.sin(two * s2), h: liftH * Math.sin(Math.PI * s2), stance: false, s: s2 };
  };
  const nL = st(0), fL = st(0.5);
  if (walk) {
    const stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x)) - (run ? 7 * u * Math.abs(Math.sin(two * phase)) : 0);
    for (const [L, near] of [[fL, false], [nL, true]]) legsArr.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad((run ? 50 : 35) * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
  } else if (mode === "sit") {
    hipY = (opts.seatY ?? 784) - RIG.seatK * HH;
    const knee = [300 + RIG.thighK * HH * 0.9, hipY + 0.08 * HH];
    for (const sd of [-1, 1]) legsArr.push({ ank: [knee[0] + sd * 5 * u, ankY], pitch: 0, near: sd > 0 });
  } else if (mode === "push" || mode === "pull") {
    hipY = ankY - 0.87 * legLen;
    legsArr.push({ ank: [300 - (mode === "push" ? 0.5 : 0.3) * legLen, ankY], pitch: rad(mode === "push" ? -10 : 6), near: false },
      { ank: [300 + (mode === "push" ? 0.32 : 0.4) * legLen, ankY], pitch: 0, near: true });
  } else if (mode === "fall") {
    hipY = ankY - 0.5 * legLen;
    legsArr.push({ ank: [300 - 60 * u, ankY - 20 * u], pitch: rad(-30), near: false }, { ank: [300 + 70 * u, ankY - 4 * u], pitch: rad(20), near: true });
  } else {
    hipY = ankY - legLen * 0.995;
    legsArr.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const hip = [300, hipY];
  p.rot = null;
  for (const L of legsArr) {
    const knee = ik(hip, L.ank, l1l, l2l);
    const hp0 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? legCol : mix(legCol, INK, 0.3));
    const c = Math.cos(L.pitch), s2 = Math.sin(L.pitch);
    const fa = [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s2], fb = [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s2 + 0.5 * u];
    p.stroke([fa, fb], 7.5 * u + 3, INK);
    p.stroke([fa, fb], 7.5 * u, o.boots ?? "#4a3426");
  }
  let lean = walk ? (run ? 12 + 3 * Math.cos(two * phase) : 4 + 3 * Math.cos(two * phase)) : mode === "push" ? 14 : mode === "pull" ? -10 : 0;
  lean += leanExtra;
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b;
  const Taw = (o.build === "stout" ? 0.36 : 0.31) * W;
  const T = { a: Taw, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const Sd = [tcx + 0.05 * T.a, chin + 0.14 * HH];
  const armL = (RIG.armU + RIG.armF) * HH;
  const swingA = walk ? (run ? 0.95 : 0.5) : 0;
  const armTgt = (spec0, phOff) => {
    const spec = typeof spec0 === "string" ? { kind: spec0 } : (spec0 || { kind: "hang" });
    const K = spec.kind;
    if (walk && (K === "hang" || K === "swing")) {
      // arm pump: bent elbow, hands swing forward/back and ride higher on run
      const a = rad((run ? 75 : 40) * Math.sin(two * (phase + phOff)));
      const lift = run ? 0.18 * armL : 0;
      return [Sd[0] + Math.sin(a) * armL * (run ? 0.72 : 0.55), Sd[1] + Math.cos(a) * armL * (run ? 0.52 : 0.62) - lift];
    }
    switch (K) {
      case "carry": { const a = rad(20 + (walk ? 12 * Math.sin(two * (phase + phOff)) : 0)); return [Sd[0] + Math.sin(a) * armL * 0.8, Sd[1] + Math.cos(a) * armL * 0.8]; }
      case "reach": case "grab": return spec.t ? spec.t : [Sd[0] + armL * 0.92, Sd[1] + 0.1 * HH];
      case "push": return [Sd[0] + armL * 0.98, Sd[1] + 0.22 * HH];
      case "pull": return [Sd[0] - armL * 0.3, Sd[1] + 0.34 * HH];
      case "aim": return [Sd[0] + armL * 0.85, Sd[1] - 0.05 * HH];
      case "up": return [Sd[0] + armL * 0.3, hc - 0.6 * HH];
      case "point": return [Sd[0] + armL * 0.95, Sd[1] - 0.02 * HH];
      case "both": return [Sd[0] + armL * 0.8, Sd[1] + 0.3 * HH];
      case "hip": return [tcx + 0.4 * T.a, torsoBot - 0.2 * HH];
      default: return [Sd[0] + 3 * u, Sd[1] + armL * 0.96];
    }
  };
  const farTgt = armTgt(opts.R, 0.5), nearTgt = armTgt(opts.L ?? opts.R, 0);
  const runBend = run ? 1.35 : 1.05;
  const far = ikArm([Sd[0] - 6 * u, Sd[1]], farTgt, RIG.armU * HH, RIG.armF * HH, -runBend);
  const near = ikArm(Sd, nearTgt, RIG.armU * HH, RIG.armF * HH, runBend);
  const drawArmS = (a, col) => { p.stroke(curve(a.S, a.e, a.h), 5.2 * u, col); p.dot(a.h[0], a.h[1], 5.5 * u); };
  const layerOK = (frontArm) => layers === "all" || (layers === "front" ? frontArm : !frontArm);
  const propOf = (spec) => (spec && typeof spec === "object" && spec.prop ? spec : null);
  if (layerOK(false)) drawArmS(far, mix(armCol, INK, 0.3));
  if (layerOK(false)) { const ps = propOf(opts.R); if (ps) drawProp(p, ps.prop, far.h[0], far.h[1] - 4 * u, u, ps.a ?? (mode === "aim" && ps.prop === "rifle" ? 96 : 24), ps.s ?? 1); }
  p.gradFill(tp, jacket, mul(jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (o.apron) p.poly([[tcx - 0.3 * T.a, torsoBot - 0.25 * HH], [tcx + 0.6 * T.a, torsoBot - 0.25 * HH], [tcx + 0.55 * T.a, torsoBot + 0.3 * HH], [tcx - 0.15 * T.a, torsoBot + 0.3 * HH]], o.apron, 1.6 * u);
  });
  p.inkRing(tp, ow, thick);
  const hx2 = 300 + 4 * u;
  const oo = o.cap ? { ...o, hat: o.hat || "cap" } : o;         // normalize cap outfits for the hat fitter
  hatBehind(p, oo, H, hx2, hc, light, thick, ow, true);
  const hp = blobPts(hx2, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, oo, hp, H, hx2, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx2, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  p.rot = null;
  if (layerOK(true)) {
    drawArmS(near, armCol);
    const ps = propOf(opts.L ?? opts.R);
    if (ps) drawProp(p, ps.prop, near.h[0], near.h[1] - 4 * u, u, ps.a ?? (mode === "aim" && ps.prop === "rifle" ? 96 : 24), ps.s ?? 1);
  }
};

// ---------- crowd helper: bulk walk/run with per-agent variation ----------
// Returns card specs for n agents walking/running from[] -> to[]; phases, speeds and seeds
// are staggered so no two agents ever sync. Sort order = far row first.
export const crowdWalk = (n, opt) => {
  const out = [];
  const { f, f0 = 0, from, to, speed = 1.3, zSpread = 1.4, outfits, run = false, props = null,
    scale = [0.92, 1.06], seeds = 3, tint = "#ffffff", exprs = null, groundY = 0, head = 0 } = opt;
  const span = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const l2r = to[0] >= from[0];
  for (let i = 0; i < n; i++) {
    const sd = seeds + i * 7;
    const jit = 0.82 + rnd(sd, 3) * 0.36;                       // ±18 % speed jitter
    const dist = Math.max(0, f - f0) * speed * jit / 30;        // metres travelled
    const t = (head + dist / span) % 1;                         // head: start part-way along
    const x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t + (rnd(sd, 5) - 0.5) * zSpread;
    const sc = scale[0] + rnd(sd, 6) * (scale[1] - scale[0]);
    const outfit = outfits[i % outfits.length];
    const prop = props ? props[i % props.length] : null;
    const ph = (dist / RIG.stride) % 1;                         // one cycle per stride metres
    out.push({
      key: `cr${i}_${sd}_${rigQ(ph, 2)}_${run ? 1 : 0}`,
      draw: (p) => poseSide(p, outfit, { mode: run ? "run" : "walk", phase: rigQ(ph, 2), seed: sd,
        expr: exprs ? exprs[i % exprs.length] : (run ? "stern" : "neutral"),
        L: prop ? { kind: "carry", prop } : "swing", R: "swing", blink: rigBlink(f, sd), stomp: run ? 1.2 : 1 }),
      x, y: groundY, z, s: sc, flip: !l2r, tint, order: 2,
    });
  }
  out.sort((a, b) => a.z - b.z);                                // far row first, near row over it
  return out;
};

export const rigHeadTop = (seed = 3) => { const H = headBlob(seed, 118, 0); return 975 - (RIG_LEGS + RIG_TORSO) * 2 * H.b - 2 * H.b; };
