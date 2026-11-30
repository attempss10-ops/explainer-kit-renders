// Cast for "The Island Humans Cannot Visit" — own designs on Pen/blob/face helpers.
// Same base character for everyone; only clothes colour and hair/cap change.
FACE.gasp = { eye: ["shock", "shock"], brow: [-4, -4], mouth: "o" };
FACE.worried = { eye: ["small", "small"], brow: [-3, 2], mouth: "dash" };
FACE.smile = { eye: ["small", "small"], brow: [-3, -3], mouth: "smile" };
FACE.stern = { eye: ["small", "small"], brow: [3, 3], mouth: "dash" };

export const OUTFITS = {
  tourist: { top: "#23232e", pants: "#16171c", shoes: "#f1c40f", skin: "#f5c9a0", cap: "#16171c", hair: "#1e1714" },
  poacher: { top: "#4a5d23", pants: "#16171c", shoes: "#2b211c", skin: "#c99067", cap: "#3a4a1e", hair: "#1e1714" },
  researcher: { top: "#e67e22", pants: "#16171c", shoes: "#f4f1ea", skin: "#ecd0b6", cap: "#d35400", hair: "#5a3b2a" },
  navy: { top: "#1f3a6e", pants: "#10182e", shoes: "#f4f1ea", skin: "#f5c9a0", cap: "#f4f1ea", hair: "#1e1714" },
};

const cameraProp = (p, x, y, u) => {
  p.poly(rrect(x - 20 * u, y - 13 * u, x + 20 * u, y + 13 * u, 4 * u), "#2c3e50", 2.4 * u);
  p.ell(x, y, 9 * u, 9 * u, "#5fa8bf", 2 * u);
  p.dot(x, y, 4 * u, "#dcebf8");
  p.poly(rrect(x - 8 * u, y - 19 * u, x + 8 * u, y - 13 * u, 2 * u), "#2c3e50", 1.6 * u);
};
const binocProp = (p, x, y, u) => {
  p.poly(rrect(x - 22 * u, y - 12 * u, x - 3 * u, y + 12 * u, 4 * u), "#2c3e50", 2.2 * u);
  p.poly(rrect(x + 3 * u, y - 12 * u, x + 22 * u, y + 12 * u, 4 * u), "#2c3e50", 2.2 * u);
  p.ell(x - 12 * u, y + 6 * u, 6 * u, 6 * u, "#5fa8bf", 1.4 * u);
  p.ell(x + 12 * u, y + 6 * u, 6 * u, 6 * u, "#5fa8bf", 1.4 * u);
};
const netProp = (p, x, y, u) => {
  p.stroke([[x, y], [x + 34 * u, y - 46 * u]], 4.5 * u, "#7a5434");
  p.stroke(ellPts(x + 52 * u, y - 58 * u, 26 * u, 30 * u, 0, 360, 0, 24), 3 * u, "#aeb6bf");
  p.stroke([[x + 30 * u, y - 58 * u], [x + 74 * u, y - 58 * u]], 1.6 * u, "#aeb6bf");
  p.stroke([[x + 52 * u, y - 86 * u], [x + 52 * u, y - 30 * u]], 1.6 * u, "#aeb6bf");
};

/** front-facing modern character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, brace */
export const modernFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = "hang", tilt = 0, headTilt = 0,
    bob = 0, brace = 0, light = rad(-120) } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = 1.08, sole = 975;
  const torsoBot = sole - 1.38 * HH - bob * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = mix(O.pants, INK, 0.45), armCol = mix(O.top, INK, 0.45);
  p.rot = null;
  for (const side of [-1, 1]) {
    const hx = cx + side * 16 * u;
    const fx = cx + side * (22 + brace * 14) * u, fy = sole - 4 * u;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * (2 + brace * 6) * u, (hipY + fy) / 2], [fx, fy]), 7 * u, legCol);
    p.poly(rrect(fx - 8 * u, (hipY + fy) / 2 - 10 * u, fx + 8 * u, (hipY + fy) / 2 + 12 * u, 3 * u), mix(O.pants, INK, 0.25), 1.4 * u);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy + 0.5 * u]], 8 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy + 0.5 * u]], 8 * u, O.shoes);
  }
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: 0.4 * W / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "camera": return { pts: [s, [X(18), s[1] - 0.28 * HH], [cx + side * 0.42 * H.a, hc + 0.28 * H.b]], front: true, prop: "camera" };
      case "cameraLow": return { pts: [s, [X(12), s[1] + 0.32 * HH], [tcx + side * 0.5 * T.a, torsoBot - 0.3 * HH]], front: true, prop: "camera" };
      case "binoc": return { pts: [s, [X(20), s[1] - 0.24 * HH], [cx + side * 0.38 * H.a, hc + 0.1 * H.b]], front: true, prop: "binoc" };
      case "binocLow": return { pts: [s, [X(10), s[1] + 0.4 * HH], [tcx + side * 0.4 * T.a, torsoBot - 0.32 * HH]], front: true, prop: "binoc" };
      case "net": return { pts: [s, [X(22), s[1] - 0.1 * HH], [X(46), s[1] - 0.3 * HH]], front: false, prop: "net" };
      case "netLow": return { pts: [s, [X(10), s[1] + 0.4 * HH], [X(26), chin + 0.95 * HH]], front: false, prop: "net" };
      case "stop": return { pts: [s, [X(26), s[1] - 0.3 * HH], [X(40), s[1] - 0.72 * HH]], front: true, palm: true };
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "pointDown": return { pts: [s, [X(20), s[1] + 0.3 * HH], [X(34), chin + 1.15 * HH]], front: true, finger: true };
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
    if (a.palm) p.poly(rrect(hx - 8 * u, hy - 20 * u, hx + 8 * u, hy + 2 * u, 4 * u), skin, 2 * u);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
  };
  for (const a of arms) if (!a.front) drawArm(a);
  p.gradFill(tp, O.top, mul(O.top, SH_CLOTH), light);
  p.clip(tp, () => {
    p.stroke([[tcx, chin - 0.05 * HH], [tcx, torsoBot - 0.1 * HH]], 2.2 * u, mix(O.top, INK, 0.5));
    p.poly(rrect(tcx - 0.45 * T.a, torsoBot - 0.42 * HH, tcx + 0.45 * T.a, torsoBot - 0.12 * HH, 4 * u), mix(O.top, INK, 0.18), 1.4 * u);
    p.stroke([[tcx - 0.7 * T.a, torsoBot - 0.55 * HH], [tcx + 0.7 * T.a, torsoBot - 0.55 * HH]], 3 * u, "#f1c40f");
  });
  p.inkRing(tp, ow, thick);
  for (const a of arms) if (a.front) drawArm(a);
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
    if (a.prop === "camera") cameraProp(p, hx + 10 * u, hy - 2 * u, u * 1.9);
    if (a.prop === "binoc") binocProp(p, cx, hc + 0.05 * H.b, u * 2.0);
    if (a.prop === "net") netProp(p, hx, hy, u * 1.9);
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
export const fxShield = (p) => {
  p.poly([[300, 330], [430, 380], [430, 520], [300, 660], [170, 520], [170, 380]], "#2e86c1", 10);
  p.stroke([[240, 500], [285, 545], [370, 450]], 22, "#ffffff");
};
export const fxRing = (p, t = 0) => {
  const r = 80 + 120 * t;
  p.stroke(ellPts(300, 500, r, r * 0.75, 0, 360, 0, 28), 14, "#ffd93b");
};
