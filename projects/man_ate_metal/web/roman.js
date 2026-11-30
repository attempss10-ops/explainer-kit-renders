// Cast for "The Man Who Ate Metal" — own designs on Pen/blob/face helpers.
// Same base character for everyone; only clothes colour and hair/cap change.
// Black cargo pants family for all; stylish streetwear, never plain.
FACE.gasp = { eye: ["shock", "shock"], brow: [-4, -4], mouth: "o" };
FACE.worried = { eye: ["small", "small"], brow: [-3, 2], mouth: "dash" };
FACE.smile = { eye: ["small", "small"], brow: [-3, -3], mouth: "smile" };
FACE.relief = { eye: ["lid", "lid"], brow: [-2, -2], mouth: "smile" };
FACE.stern = { eye: ["small", "small"], brow: [3, 3], mouth: "dash" };

export const OUTFITS = {
  lotito: { top: "#23232e", pants: "#16171c", shoes: "#f1c40f", skin: "#f5c9a0", cap: "#16171c", hair: "#1e1714" },
  doctor: { top: "#f4f1ea", pants: "#16171c", shoes: "#2b211c", skin: "#c99067", cap: "#1abc9c", hair: "#1e1714" },
};

// hand props (drawn at the hand point; u = head-width unit)
const metalPiece = (p, x, y, u) => {
  p.poly([[x - 16 * u, y + 6 * u], [x - 6 * u, y - 14 * u], [x + 8 * u, y - 10 * u], [x + 16 * u, y + 4 * u], [x + 4 * u, y + 12 * u]], "#9aa3ad", 2 * u);
  p.stroke([[x - 8 * u, y - 2 * u], [x + 8 * u, y - 4 * u]], 2 * u, "#e8edf2");
};
const glassPiece = (p, x, y, u) => {
  p.poly([[x - 8 * u, y + 14 * u], [x, y - 20 * u], [x + 12 * u, y + 8 * u], [x + 2 * u, y + 14 * u]], "#cfeaff", 2 * u);
  p.stroke([[x - 2 * u, y - 8 * u], [x + 4 * u, y + 6 * u]], 2 * u, "#ffffff");
};
const sawProp = (p, x, y, u, a = 0) => {
  const g = p.g; g.save(); g.translate(x, y); g.rotate(a);
  p.poly([[0, -6 * u], [52 * u, -2 * u], [52 * u, 6 * u], [0, 8 * u]], "#c7ced6", 2 * u);
  for (let i = 0; i < 6; i++) p.poly([[6 * u + i * 8 * u, 7 * u], [10 * u + i * 8 * u, 13 * u], [14 * u + i * 8 * u, 7 * u]], "#c7ced6", 1.2 * u);
  p.poly(rrect(-16 * u, -8 * u, 2 * u, 10 * u, 3 * u), "#7a4a2a", 2 * u);
  g.restore();
};
const tinyPiece = (p, x, y, u) => {
  p.poly(rrect(x - 7 * u, y - 6 * u, x + 7 * u, y + 6 * u, 2 * u), "#9aa3ad", 1.6 * u);
};
const chartProp = (p, x, y, u) => {
  p.poly(rrect(x - 20 * u, y - 26 * u, x + 20 * u, y + 26 * u, 3 * u), "#ffffff", 2 * u);
  p.ell(x, y - 4 * u, 11 * u, 9 * u, "#e8a0b4", 1.6 * u);
  p.stroke([[x - 12 * u, y + 14 * u], [x + 12 * u, y + 14 * u]], 2 * u, "#2c3e50");
};

/** front-facing modern character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, stoop, sawA */
export const modernFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = "hang", tilt = 0, headTilt = 0,
    bob = 0, stoop = 0, light = rad(-120), sawA = 0 } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = 1.08, sole = 975;
  const torsoBot = sole - 1.38 * HH - bob * HH, chin = torsoBot - torsoL * HH + stoop * 0.14 * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = mix(O.pants, INK, 0.45), armCol = mix(O.top, INK, 0.45);
  p.rot = null;
  // ---- legs: black cargo pants + sneakers ----
  for (const side of [-1, 1]) {
    const hx = cx + side * 16 * u;
    const fx = cx + side * 22 * u, fy = sole - 4 * u;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 7 * u, legCol);
    p.poly(rrect(fx - 8 * u, (hipY + fy) / 2 - 10 * u, fx + 8 * u, (hipY + fy) / 2 + 12 * u, 3 * u), mix(O.pants, INK, 0.25), 1.4 * u);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy + 0.5 * u]], 8 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy + 0.5 * u]], 8 * u, O.shoes);
  }
  // ---- upper body ----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: 0.4 * W / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "up": return { pts: [s, [X(16), s[1] - 0.55 * HH], [tcx + side * 0.5 * T.a, s[1] - 1.38 * HH]], front: false };
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "metal": return { pts: [s, [X(14), s[1] + 0.28 * HH], [cx + side * 0.32 * H.a, hc + 0.62 * H.b]], front: true, prop: "metal" };
      case "glassUp": return { pts: [s, [X(20), s[1] - 0.3 * HH], [X(34), s[1] - 0.85 * HH]], front: false, prop: "glass" };
      case "saw": return { pts: [s, [X(24), s[1] + 0.3 * HH], [X(52), s[1] + 0.62 * HH]], front: true, prop: "saw" };
      case "pick": return { pts: [s, [X(18), s[1] + 0.5 * HH], [X(34), s[1] + 0.95 * HH]], front: true, prop: "tiny" };
      case "tray": return { pts: [s, [X(20), s[1] + 0.45 * HH], [X(40), s[1] + 0.7 * HH]], front: true };
      case "chart": return { pts: [s, [X(12), s[1] + 0.35 * HH], [tcx + side * 0.55 * T.a, torsoBot - 0.32 * HH]], front: true, prop: "chart" };
      case "chest": return { pts: [s, [X(6), s[1] + 0.4 * HH], [tcx + side * 0.1 * T.a, torsoBot - 0.55 * HH]], front: true };
      case "wave": return { pts: [s, [X(16), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "shrug": return { pts: [s, [X(30), s[1] - 0.05 * HH], [X(48), s[1] - 0.3 * HH]], front: false };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      default: return { pts: [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.6 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 5.5 * u);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
  };
  for (const a of arms) if (!a.front) drawArm(a);
  // torso: hoodie/jacket with zip + pocket + accent stripe
  p.gradFill(tp, O.top, mul(O.top, SH_CLOTH), light);
  p.clip(tp, () => {
    p.stroke([[tcx, chin - 0.05 * HH], [tcx, torsoBot - 0.1 * HH]], 2.2 * u, mix(O.top, INK, 0.5));
    p.poly(rrect(tcx - 0.45 * T.a, torsoBot - 0.42 * HH, tcx + 0.45 * T.a, torsoBot - 0.12 * HH, 4 * u), mix(O.top, INK, 0.18), 1.4 * u);
    p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
    if (key === "lotito") p.stroke([[tcx - 0.7 * T.a, torsoBot - 0.55 * HH], [tcx + 0.7 * T.a, torsoBot - 0.55 * HH]], 3 * u, "#f1c40f");
    if (key === "doctor") p.stroke([[tcx - 0.35 * T.a, torsoBot - 0.6 * HH], [tcx + 0.35 * T.a, torsoBot - 0.6 * HH]], 2.4 * u, "#1abc9c");
  });
  p.inkRing(tp, ow, thick);
  for (const a of arms) if (a.front) drawArm(a);
  // ---- head ----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (O.cap) hatOn(p, { hat: "cap", cap: O.cap, jacket: O.top }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.top }, hp, H, cx, hc, light, seed, facing, false);
  faceFront(p, cx, hc, W, expr, facing, look, lid, false, skin, null, false);
  p.rot = null;
  for (const a of arms) {
    const [hx, hy] = a.pts[2];
    if (a.prop === "metal") metalPiece(p, hx, hy - 4 * u, u * 1.25);
    if (a.prop === "glass") glassPiece(p, hx, hy - 8 * u, u * 1.7);
    if (a.prop === "saw") sawProp(p, hx, hy, u * 1.7, sawA);
    if (a.prop === "tiny") tinyPiece(p, hx, hy - 4 * u, u * 1.7);
    if (a.prop === "chart") chartProp(p, hx, hy - 6 * u, u * 1.7);
  }
};

// ---------------- fx cards ----------------
export const fxQuestion = (p, col = "#f39c12") => {
  p.stroke(ellPts(300, 420, 90, 90, 180, 430, 0, 24), 34, col);
  p.stroke([[368, 480], [300, 560]], 34, col);
  p.dot(300, 650, 26, col);
};
export const fxComment = (p) => {
  p.poly(rrect(150, 360, 450, 540, 36), "#ffffff", 10);
  p.poly([[240, 540], [240, 610], [320, 540]], "#ffffff", 8);
  p.dot(225, 450, 16, "#2e86c1"); p.dot(300, 450, 16, "#2e86c1"); p.dot(375, 450, 16, "#2e86c1");
};
export const fxShare = (p) => {
  p.poly([[180, 520], [330, 520], [330, 580], [450, 480], [330, 380], [330, 440], [180, 440]], "#27ae60", 10);
};
