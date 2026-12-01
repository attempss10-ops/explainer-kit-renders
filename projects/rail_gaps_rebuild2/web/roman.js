// Cast for "Hiccups for 68 Years" — own designs on Pen/blob/face helpers.
// Same base character for everyone; only clothes colour and hair/cap change.
// Black cargo pants family for all; stylish streetwear, never plain.
FACE.gasp = { eye: ["shock", "shock"], brow: [-4, -4], mouth: "o" };
FACE.yawn = { eye: ["squeeze", "squeeze"], brow: [-3, -3], mouth: "O" };
FACE.sleepy = { eye: ["small", "small"], brow: [-2, -2], mouth: "o" };
FACE.puzzled = { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" };
FACE.duty = { eye: ["small", "small"], brow: [2, 2], mouth: "smile" };
FACE.worried = { eye: ["small", "small"], brow: [-3, 2], mouth: "dash" };
FACE.smile = { eye: ["small", "small"], brow: [-3, -3], mouth: "smile" };
FACE.relief = { eye: ["lid", "lid"], brow: [-2, -2], mouth: "smile" };
FACE.stern = { eye: ["small", "small"], brow: [3, 3], mouth: "dash" };

export const OUTFITS = {
  engineer: { top: "#e67e22", pants: "#23232e", shoes: "#f1c40f", skin: "#f5c9a0", cap: "#23232e", hair: "#1e1714" },
  inspector: { top: "#2c4a7c", pants: "#16171c", shoes: "#f4f1ea", skin: "#f5c9a0", cap: "#7c2c3e", hair: "#1e1714" },
};

const cup = (p, x, y, u) => {
  p.poly(rrect(x - 13 * u, y - 16 * u, x + 13 * u, y + 14 * u, 3 * u), "#ffffff", 2 * u);
  p.poly(rrect(x - 13 * u, y - 16 * u, x + 13 * u, y - 9 * u, 3 * u), "#17a589", 1.4 * u);
  p.stroke(ellPts(x + 17 * u, y - 2 * u, 7 * u, 9 * u, -70, 70, 0, 14), 3 * u, "#17a589");
};
const glass = (p, x, y, u, tiltA = 0) => {
  const g = p.g; g.save(); g.translate(x, y); g.rotate(tiltA);
  p.poly([[-11 * u, -26 * u], [11 * u, -26 * u], [8 * u, 16 * u], [-8 * u, 16 * u]], "#cfeaff", 2 * u);
  p.poly([[-9 * u, -10 * u], [9 * u, -10 * u], [8 * u, 16 * u], [-8 * u, 16 * u]], "#5fa8bf", 0);
  g.restore();
};

/** front-facing modern character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, stoop, drink */
export const modernFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = "hang", tilt = 0, headTilt = 0,
    bob = 0, stoop = 0, light = rad(-120), drink = 0 } = opts;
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
      case "cup": return { pts: [s, [X(12), s[1] + 0.35 * HH], [tcx + side * 0.55 * T.a, torsoBot - 0.32 * HH]], front: true, prop: "cup" };
      case "glass": return { pts: [s, [X(14), s[1] + 0.3 * HH], [cx + side * 0.35 * H.a, hc + 0.55 * H.b]], front: true, prop: "glass" };
      case "glassLow": return { pts: [s, [X(12), s[1] + 0.35 * HH], [tcx + side * 0.55 * T.a, torsoBot - 0.32 * HH]], front: true, prop: "glass" };
      case "wheel": return { pts: [s, [X(10), s[1] + 0.3 * HH], [tcx + side * 0.62 * T.a, torsoBot - 0.28 * HH]], front: true };
      case "chest": return { pts: [s, [X(6), s[1] + 0.4 * HH], [tcx + side * 0.1 * T.a, torsoBot - 0.55 * HH]], front: true };
      case "cover": return { pts: [s, [X(18), s[1] + 0.02 * HH], [cx + side * 0.55 * H.a, hc + 0.2 * H.b]], front: true };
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
    if (key === "engineer") p.stroke([[tcx - 0.7 * T.a, torsoBot - 0.55 * HH], [tcx + 0.7 * T.a, torsoBot - 0.55 * HH]], 3 * u, "#f1c40f");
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
  if (O.cap && opts.capBack) {
    const dome = ellPts(cx, hc - 0.42 * H.b, H.a * 1.0, H.b * 0.66, 180, 360, 0, 20);
    p.poly(dome, O.cap, ow);
    p.poly(rrect(cx - H.a * 0.98, hc - 0.46 * H.b, cx + H.a * 0.98, hc - 0.3 * H.b, 3 * u), mix(O.cap, INK, 0.35), 1.6 * u);
    p.dot(cx, hc - 1.02 * H.b, 4.5 * u, mix(O.cap, INK, 0.3));
  } else if (O.cap) hatOn(p, { hat: "cap", cap: O.cap, jacket: O.top }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.top }, hp, H, cx, hc, light, seed, facing, false);
  faceFront(p, cx, hc, W, expr, facing, look, lid, false, skin, null, false);
  p.rot = null;
  for (const a of arms) {
    const [hx, hy] = a.pts[2];
    if (a.prop === "cup") cup(p, hx, hy - 4 * u, u * 1.8);
    if (a.prop === "glass") glass(p, hx, hy - 6 * u, u * 1.8, -0.4 - drink * 0.5);
  }
};

// ---------------- fx cards ----------------
export const fxQuestion = (p, col = "#f39c12") => {
  p.stroke(ellPts(300, 420, 90, 90, 180, 430, 0, 24), 34, col);
  p.stroke([[368, 480], [300, 560]], 34, col);
  p.dot(300, 650, 26, col);
};
export const fxCheck = (p) => {
  p.ell(300, 500, 120, 120, "#27ae60", 10);
  p.stroke([[240, 500], [285, 545], [370, 450]], 22, "#ffffff");
};
export const fxTheoryQ = (p) => {
  p.ell(300, 430, 200, 145, "#ffffff", 10);
  p.ell(190, 560, 40, 30, "#ffffff", 8); p.ell(140, 615, 24, 18, "#ffffff", 7);
  p.stroke(ellPts(300, 400, 55, 55, 180, 430, 0, 20), 22, "#e74c3c");
  p.stroke([[342, 440], [300, 490]], 22, "#e74c3c");
  p.dot(300, 535, 16, "#e74c3c");
};
export const fxRedX = (p) => {
  p.stroke([[220, 420], [380, 580]], 26, "#e74c3c");
  p.stroke([[380, 420], [220, 580]], 26, "#e74c3c");
};
export const fxCureGlass = (p) => { glass(p, 300, 500, 6.5, 0); };
export const fxCureBreath = (p) => {
  p.stroke([[150, 440], [300, 390], [450, 440]], 22, "#27ae60");
  p.stroke([[150, 560], [300, 510], [450, 560]], 22, "#27ae60");
  p.poly([[420, 410], [480, 440], [420, 470]], "#27ae60", 6);
  p.poly([[420, 530], [480, 560], [420, 590]], "#27ae60", 6);
};
export const fxCureCross = (p) => {
  p.poly(rrect(255, 350, 345, 650, 10), "#e74c3c", 10);
  p.poly(rrect(150, 455, 450, 545, 10), "#e74c3c", 10);
};
export const fxComment = (p) => {
  p.poly(rrect(150, 360, 450, 540, 36), "#ffffff", 10);
  p.poly([[240, 540], [240, 610], [320, 540]], "#ffffff", 8);
  p.dot(225, 450, 16, "#2e86c1"); p.dot(300, 450, 16, "#2e86c1"); p.dot(375, 450, 16, "#2e86c1");
};
export const fxShare = (p) => {
  p.poly([[180, 520], [330, 520], [330, 580], [450, 480], [330, 380], [330, 440], [180, 440]], "#27ae60", 10);
};
export const fxBreathRing = (p, t = 0) => {
  const r = 90 + 40 * Math.sin(t * Math.PI * 2);
  p.stroke(ellPts(300, 500, r, r * 0.7, 0, 360, 0, 28), 12, "#27ae60");
};
export const fxHen = (p, peck = 0) => {
  p.ell(300, 520, 130, 100, "#ffffff", 10);
  p.ell(400, 440 + peck * 40, 46, 46, "#ffffff", 9);
  p.poly([[442, 432 + peck * 40], [492, 448 + peck * 40], [442, 464 + peck * 40]], "#f39c12", 5);
  p.dot(412, 430 + peck * 40, 9, "#2c3e50");
  p.stroke([[270, 610], [270, 660]], 7, "#f39c12"); p.stroke([[330, 610], [330, 660]], 7, "#f39c12");
};

export const fxZzz = (p, t = 0) => {
  const drawZ = (x, y, s, col) => { p.stroke([[x - s, y - s], [x + s, y - s], [x - s, y + s], [x + s, y + s]], Math.max(6, s * 0.32), col); };
  drawZ(240 + t * 30, 560 - t * 60, 46, "#7fb3d5");
  drawZ(330 + t * 40, 440 - t * 70, 62, "#5d9ec4");
  drawZ(440 + t * 50, 300 - t * 80, 82, "#3d7ea6");
};
