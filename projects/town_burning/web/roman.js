// Cast for "The Town Burning Underground" — own designs on Pen/blob/face helpers.
// Same base character for everyone; only clothes colour and hair/cap change. Black cargo pants family.
FACE.gasp = { eye: ["shock", "shock"], brow: [-4, -4], mouth: "o" };
FACE.worried = { eye: ["small", "small"], brow: [-3, 2], mouth: "dash" };
FACE.smile = { eye: ["small", "small"], brow: [-3, -3], mouth: "smile" };
FACE.stern = { eye: ["small", "small"], brow: [3, 3], mouth: "dash" };
FACE.sad = { eye: ["small", "small"], brow: [-2, 3], mouth: "frown" };

export const OUTFITS = {
  resident: { top: "#23232e", pants: "#16171c", shoes: "#f1c40f", skin: "#f5c9a0", cap: "#16171c", hair: "#1e1714" },
  miner: { top: "#4a5d23", pants: "#16171c", shoes: "#2b211c", skin: "#c99067", cap: "#f1c40f", hair: "#1e1714" },
  worker: { top: "#e67e22", pants: "#16171c", shoes: "#f4f1ea", skin: "#ecd0b6", cap: "#d35400", hair: "#5a3b2a" },
  worker2: { top: "#2e86c1", pants: "#16171c", shoes: "#f4f1ea", skin: "#c99067", cap: "#1f3a6e", hair: "#1e1714" },
  official: { top: "#1f3a6e", pants: "#16171c", shoes: "#f4f1ea", skin: "#f5c9a0", cap: "#f4f1ea", hair: "#1e1714" },
  neighbour: { top: "#7d3c98", pants: "#16171c", shoes: "#f1c40f", skin: "#ecd0b6", cap: "#5b2c6f", hair: "#3a2418" },
};

const lampProp = (p, x, y, u) => {
  p.poly(rrect(x - 13 * u, y - 6 * u, x + 13 * u, y + 22 * u, 4 * u), "#2c3e50", 2.2 * u);
  p.ell(x, y + 8 * u, 8 * u, 10 * u, "#ffd93b", 1.8 * u);
  p.stroke([[x - 8 * u, y - 6 * u], [x, y - 16 * u], [x + 8 * u, y - 6 * u]], 2.4 * u, "#2c3e50");
};
const boxProp = (p, cx, cy, u) => {
  p.poly(rrect(cx - 34 * u, cy - 26 * u, cx + 34 * u, cy + 26 * u, 4 * u), "#c98a5e", 2.4 * u);
  p.stroke([[cx - 34 * u, cy - 8 * u], [cx + 34 * u, cy - 8 * u]], 2 * u, "#8a5f3a");
  p.stroke([[cx, cy - 26 * u], [cx, cy - 8 * u]], 2 * u, "#8a5f3a");
};
const shovelProp = (p, x, y, u, ang) => {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  p.stroke([[x, y], [x + dx * 52 * u, y + dy * 52 * u]], 4.5 * u, "#7a5434");
  p.poly([[x + dx * 52 * u - 10 * u, y + dy * 52 * u], [x + dx * 52 * u + 10 * u, y + dy * 52 * u], [x + dx * 74 * u, y + dy * 74 * u + 8 * u]], "#5c5a57", 2 * u);
};
const hoseProp = (p, x, y, u) => {
  p.poly(rrect(x - 6 * u, y - 8 * u, x + 30 * u, y + 8 * u, 5 * u), "#b8282b", 2.2 * u);
  p.poly(rrect(x + 28 * u, y - 5 * u, x + 40 * u, y + 5 * u, 3 * u), "#f1c40f", 1.8 * u);
};
const paperProp = (p, cx, cy, u, penX) => {
  p.poly(rrect(cx - 30 * u, cy - 38 * u, cx + 30 * u, cy + 38 * u, 4 * u), "#ffffff", 2.4 * u);
  for (let i = 0; i < 3; i++) p.stroke([[cx - 20 * u, cy - 20 * u + i * 13 * u], [cx + 20 * u, cy - 20 * u + i * 13 * u]], 2 * u, "#b9bec6");
  p.stroke([[cx - 16 * u, cy + 24 * u], [cx + penX * u, cy + 24 * u]], 2.6 * u, "#2c3e50");
};

export const modernFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = "hang", tilt = 0, headTilt = 0,
    bob = 0, brace = 0, light = rad(-120), penX = 0, shovelAng = 0.7 } = opts;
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
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "pointDown": return { pts: [s, [X(20), s[1] + 0.3 * HH], [X(34), chin + 1.15 * HH]], front: true, finger: true };
      case "pointUp": return { pts: [s, [X(24), s[1] - 0.35 * HH], [X(40), s[1] - 0.85 * HH]], front: true, finger: true };
      case "shrug": return { pts: [s, [X(30), s[1] - 0.05 * HH], [X(48), s[1] - 0.3 * HH]], front: false };
      case "lamp": return { pts: [s, [X(26), s[1] - 0.3 * HH], [X(44), s[1] - 0.62 * HH]], front: true, prop: "lamp" };
      case "box": return { pts: [s, [X(14), s[1] + 0.35 * HH], [tcx + side * 30 * u, torsoBot - 0.28 * HH]], front: true, prop: "box" };
      case "shovel": return { pts: [s, [X(16), s[1] + 0.3 * HH], [tcx + side * 18 * u + 14 * u, torsoBot - 0.05 * HH]], front: true, prop: "shovel" };
      case "hose": return { pts: [s, [X(18), s[1] + 0.25 * HH], [tcx + side * 16 * u + 22 * u, torsoBot - 0.35 * HH]], front: true, prop: "hose" };
      case "paper": return { pts: [s, [X(12), s[1] + 0.3 * HH], [tcx - 26 * u, torsoBot - 0.3 * HH]], front: true, prop: "paper" };
      case "pen": return { pts: [s, [X(16), s[1] + 0.28 * HH], [tcx + (penX - 2) * u, torsoBot - 0.06 * HH]], front: true, prop: "pen" };
      case "touch": return { pts: [s, [X(30), s[1] + 0.1 * HH], [X(58), s[1] + 0.28 * HH]], front: true };
      case "gesture": return { pts: [s, [X(24), s[1] + 0.15 * HH], [X(46), s[1] + 0.05 * HH]], front: true, palm: true };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      default: return { pts: [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.6 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 5.5 * u);
    if (a.palm) p.poly(rrect(hx - 11 * u, hy - 28 * u, hx + 11 * u, hy + 2 * u, 5 * u), skin, 2.4 * u);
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
    if (a.prop === "lamp") lampProp(p, hx + 6 * u, hy + 10 * u, u * 2.6);
    if (a.prop === "shovel" && hx > cx) shovelProp(p, hx, hy, u * 2.2, shovelAng);
    if (a.prop === "hose" && hx > cx) hoseProp(p, hx, hy, u * 2.4);
  }
  if (arms.some((a) => a.prop === "box")) boxProp(p, tcx, torsoBot - 0.28 * HH, u * 1.7);
  if (arms.some((a) => a.prop === "paper" || a.prop === "pen")) {
    paperProp(p, tcx, torsoBot - 0.3 * HH, u * 1.5, penX);
    const pen = arms.find((a) => a.prop === "pen");
    if (pen) { const [hx, hy] = pen.pts[2]; p.stroke([[hx, hy], [hx + 8 * u, hy - 16 * u]], 3 * u, "#2c3e50"); }
  }
};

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
