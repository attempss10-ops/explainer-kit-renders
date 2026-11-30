// Cast for "The Ship With No Crew" (Mary Celeste) — own designs on Pen/blob/face helpers.
// Same base character for everyone; only clothes colour and hair/cap change.
FACE.scared = { eye: ["shock", "shock"], brow: [-4, -4], mouth: "o" };
FACE.tired = { eye: ["lid", "lid"], brow: [-2, -2], mouth: "dash" };
FACE.hope = { eye: ["small", "small"], brow: [-3, -3], mouth: "smile" };
FACE.puzzled = { eye: ["small", "small"], brow: [-3, 2], mouth: "dash" };
FACE.surprise = { eye: ["shock", "shock"], brow: [-4, -4], mouth: "o" };

export const OUTFITS = {
  sailor: { top: "#1abc9c", pants: "#2c3e50", shoes: "#f4f1ea", skin: "#f5c9a0", cap: "#ecf0f1", hair: "#1e1714" },
  investigator: { top: "#b7791f", pants: "#34495e", shoes: "#2b211c", skin: "#c99067", cap: "#5d4037", hair: "#1e1714" },
  captain: { top: "#1a3a6b", pants: "#1c1c22", shoes: "#16171c", skin: "#ffe2c2", cap: "#f1c40f", hair: "#4a2c1a" },
  crewA: { top: "#e67e22", pants: "#2c3e50", shoes: "#f4f1ea", skin: "#ecd0b6", cap: "#e74c3c", hair: "#5a3b2a" },
  crewB: { top: "#8e44ad", pants: "#34495e", shoes: "#f4f1ea", skin: "#f5c9a0", hair: "#1e1714" },
  ghost: { top: "#5d6d7e", pants: "#2c3e50", shoes: "#2c3e50", skin: "#d5d8dc", cap: "#5d6d7e", hair: "#2c3e50" },
};

const bottle = (p, x, y, u, tiltA = 0) => {
  const g = p.g; g.save(); g.translate(x, y); g.rotate(tiltA);
  p.poly(rrect(-9 * u, -30 * u, 9 * u, 14 * u, 5 * u), "#9fd4ff", 2 * u);
  p.poly(rrect(-4 * u, -40 * u, 4 * u, -29 * u, 2 * u), "#2e86c1", 1.6 * u);
  p.poly(rrect(-9 * u, -12 * u, 9 * u, 2 * u, 2 * u), "#ffffff", 1.2 * u);
  g.restore();
};
const packet = (p, x, y, u) => {
  p.poly(rrect(x - 14 * u, y - 16 * u, x + 14 * u, y + 16 * u, 3 * u), "#f3e27a", 2 * u);
  p.stroke([[x - 14 * u, y - 6 * u], [x + 14 * u, y - 6 * u]], 2 * u, "#c9a227");
  p.dot(x, y + 5 * u, 4 * u, "#e0655a");
};
const flashlight = (p, x, y, u, dir = 1) => {
  const g = p.g; g.save(); g.globalAlpha = 0.35;
  p.poly([[x + dir * 16 * u, y - 6 * u], [x + dir * 120 * u, y - 34 * u], [x + dir * 120 * u, y + 34 * u], [x + dir * 16 * u, y + 6 * u]], "#fff3b0", 0);
  g.restore();
  p.poly(rrect(x - 4 * u, y - 7 * u, x + dir * 18 * u, y + 7 * u, 3 * u), "#34495e", 2 * u);
  p.ell(x + dir * 18 * u, y, 4 * u, 7 * u, "#fff3b0", 1.6 * u);
};
const shovel = (p, x, y, u, ang = 0.5) => {
  const g = p.g; g.save(); g.translate(x, y); g.rotate(ang);
  p.band([[0, -70 * u], [0, 30 * u]], "#8a5a34", 5 * u, 1.4 * u, "round");
  p.poly([[-13 * u, 28 * u], [13 * u, 28 * u], [9 * u, 62 * u], [-9 * u, 62 * u]], "#aeb6bf", 2 * u);
  g.restore();
};
const magnifier = (p, x, y, u, dir = 1) => {
  p.stroke([[x, y], [x + dir * 26 * u, y - 22 * u]], 6 * u, "#5d4037");
  p.ell(x + dir * 48 * u, y - 44 * u, 30 * u, 30 * u, "#cfeaff", 5 * u);
  p.ell(x + dir * 48 * u, y - 44 * u, 30 * u, 30 * u, "#00000000", 5 * u);
  p.stroke(ellPts(x + dir * 48 * u, y - 44 * u, 30 * u, 30 * u, 0, 360, 0, 28), 5 * u, "#2c3e50");
  p.stroke([[x + dir * 34 * u, y - 58 * u], [x + dir * 52 * u, y - 40 * u]], 3 * u, "#ffffff");
};
const rod = (p, x, y, u, dip = 0) => {
  p.stroke([[x, y - 70 * u], [x, y + 150 * u + dip * 40 * u]], 4 * u, "#5d4037");
  p.poly(rrect(x - 7 * u, y + 140 * u + dip * 40 * u, x + 7 * u, y + 162 * u + dip * 40 * u, 3 * u), "#aeb6bf", 2 * u);
  p.stroke([[x - 12 * u, y + 60 * u], [x + 12 * u, y + 60 * u]], 3 * u, "#e74c3c");
};

/** front-facing modern character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, sit, light, digPhase */
export const modernFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = "hang", tilt = 0, headTilt = 0,
    bob = 0, sit = false, light = rad(-120), digPhase = 0, drink = 0 } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = 1.08, sole = 975;
  const torsoBot = (sit ? sole - 0.25 * HH : sole - 1.38 * HH) - bob * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = mix(O.pants, INK, 0.45), armCol = mix(O.top, INK, 0.45);
  p.rot = null;
  // ---- long hair behind everything ----
  if (O.longHair) {
    const hb = blobPts(cx, hc + 0.35 * HH, { a: H.a * 1.12, b: H.b * 1.75, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.008, seed: seed + 5 });
    p.shadedFill(hb, O.hair, mul(O.hair, [0.7, 0.7, 0.75]), light, H.a, 0.35); p.inkRing(hb, ow * 0.8, thick);
  }
  // ---- legs: cargo pants + sneakers ----
  for (const side of [-1, 1]) {
    const hx = cx + side * 16 * u;
    if (sit) {
      const kx = cx + side * 38 * u, ky = sole - 0.28 * HH, fx = cx + side * 14 * u, fy = sole - 6 * u;
      p.stroke(curve([hx, hipY], [kx, ky], [fx, fy]), 7 * u, legCol);
      p.stroke([[fx - side * 4 * u, fy], [fx + side * 14 * u, fy]], 8 * u + 3, INK);
      p.stroke([[fx - side * 4 * u, fy], [fx + side * 14 * u, fy]], 8 * u, O.shoes);
    } else {
      const fx = cx + side * 22 * u, fy = sole - 4 * u;
      p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 7 * u, legCol);
      p.poly(rrect(fx - 8 * u, (hipY + fy) / 2 - 10 * u, fx + 8 * u, (hipY + fy) / 2 + 12 * u, 3 * u), mix(O.pants, INK, 0.25), 1.4 * u); // cargo pocket
      p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy + 0.5 * u]], 8 * u + 3, INK);
      p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy + 0.5 * u]], 8 * u, O.shoes);
    }
  }
  // ---- upper body ----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: 0.4 * W / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const digSwing = Math.sin(digPhase * Math.PI * 2) * 0.18 * HH;
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "up": return { pts: [s, [X(16), s[1] - 0.55 * HH], [tcx + side * 0.5 * T.a, s[1] - 1.38 * HH]], front: false };
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "bottle": return { pts: [s, [X(14), s[1] + 0.3 * HH], [cx + side * 0.35 * H.a, hc + 0.55 * H.b]], front: true, prop: "bottle" };
      case "food": return { pts: [s, [X(10), s[1] + 0.4 * HH], [tcx + side * 0.55 * T.a, torsoBot - 0.3 * HH]], front: true, prop: "food" };
      case "flash": return { pts: [s, [X(24), s[1] + 0.15 * HH], [X(48), s[1] + 0.05 * HH]], front: true, prop: "flash" };
      case "dig": return { pts: [s, [X(20), s[1] + 0.3 * HH + digSwing * 0.5], [tcx + side * 0.4 * T.a, torsoBot + 0.25 * HH + digSwing]], front: true, prop: side > 0 ? "shovel" : null };
      case "cover": return { pts: [s, [X(18), s[1] + 0.02 * HH], [cx + side * 0.55 * H.a, hc + 0.2 * H.b]], front: true };
      case "wave": return { pts: [s, [X(16), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "hatch": return { pts: [s, [X(22), s[1] + 0.35 * HH], [X(38), s[1] + 0.75 * HH]], front: true };
      case "mag": return { pts: [s, [X(24), s[1] + 0.12 * HH], [X(46), s[1] + 0.02 * HH]], front: true, prop: "mag" };
      case "rod": return { pts: [s, [X(18), s[1] + 0.3 * HH], [X(30), s[1] + 0.55 * HH]], front: true, prop: "rod" };
      case "wheel": return { pts: [s, [X(26), s[1] + 0.05 * HH], [tcx + side * 0.7 * T.a, s[1] + 0.3 * HH]], front: true };
      case "shrug": return { pts: [s, [X(30), s[1] - 0.05 * HH], [X(48), s[1] - 0.3 * HH]], front: false };
      case "pump": return { pts: [s, [X(24), s[1] + 0.3 * HH], [X(44), s[1] + 0.6 * HH]], front: true, finger: true };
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
  // torso: hoodie/tee with zip + pocket
  p.gradFill(tp, O.top, mul(O.top, SH_CLOTH), light);
  p.clip(tp, () => {
    p.stroke([[tcx, chin - 0.05 * HH], [tcx, torsoBot - 0.1 * HH]], 2.2 * u, mix(O.top, INK, 0.5));
    p.poly(rrect(tcx - 0.45 * T.a, torsoBot - 0.42 * HH, tcx + 0.45 * T.a, torsoBot - 0.12 * HH, 4 * u), mix(O.top, INK, 0.18), 1.4 * u);
    p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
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
  else if (O.longHair) {
    const hb = blobPts(cx, hc - 0.08 * HH, { ...H, a: H.a * 1.05, b: H.b * 1.02 });
    p.clip(hb, () => { p.poly([[cx - 1.3 * H.a, hc - 1.4 * H.b], [cx + 1.3 * H.a, hc - 1.4 * H.b], [cx + 1.3 * H.a, hc - 0.25 * H.b], [cx - 1.3 * H.a, hc - 0.25 * H.b]], O.hair, 0); });
    p.stroke(ellPts(cx, hc - 0.25 * H.b, H.a * 1.02, H.b * 0.5, 180, 360, 0, 24), 3 * u, O.hair);
  } else if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.top }, hp, H, cx, hc, light, seed, facing, false);
  faceFront(p, cx, hc, W, expr, facing, look, lid, false, skin, null, false);
  p.rot = null;
  for (const a of arms) {
    const [hx, hy] = a.pts[2];
    if (a.prop === "bottle") bottle(p, hx, hy - 6 * u, u * 1.7, -0.5 - drink * 0.4);
    if (a.prop === "food") packet(p, hx, hy, u);
    if (a.prop === "flash") flashlight(p, hx, hy, u, Math.sign(hx - cx) || 1);
    if (a.prop === "shovel") shovel(p, hx, hy + 10 * u, u, 0.45 + digSwing * 0.004);
    if (a.prop === "mag") magnifier(p, hx, hy, u, Math.sign(hx - cx) || 1);
    if (a.prop === "rod") rod(p, hx, hy, u, opts.dip || 0);
  }

};

// ---------------- fx cards ----------------
export const fxDirt = (p, k, col = "#8a6a48") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 80 + 140 * k; p.ell(300 + Math.cos(a) * r, 540 + Math.sin(a) * r * 0.55, 90 + 50 * k, 70 + 40 * k, col, 10); }
  p.ell(300, 540, 150 + 90 * k, 110 + 60 * k, col, 0);
  g.restore();
};
export const fxAir = (p, t) => {
  const g = p.g; g.save();
  for (let i = 0; i < 5; i++) {
    const k = (t + i / 5) % 1, x = 300 + Math.sin(k * 9 + i * 2) * 60, y = 180 + k * 620, r = 16 + k * 22;
    g.globalAlpha = Math.sin(k * Math.PI) * 0.85;
    p.ell(x, y, r, r * 0.8, "#cfeaff", 5);
  }
  g.restore();
};
export const fxLeaf = (p, col) => { p.poly([[300, 380], [420, 470], [300, 620], [180, 470]], col, 14); p.stroke([[300, 400], [300, 600]], 8); };
export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
export const fxQuestion = (p, col = "#f39c12") => {
  p.stroke(ellPts(300, 420, 90, 90, 180, 430, 0, 24), 34, col);
  p.stroke([[368, 480], [300, 560]], 34, col);
  p.dot(300, 650, 26, col);
};
export const fxHypo = (p, k = 0) => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k);
  p.ell(300, 430, 210, 150, "#ffffff", 10);
  p.ell(180, 560, 42, 32, "#ffffff", 8); p.ell(130, 620, 26, 20, "#ffffff", 7);
  // pirate hat icon (hypothesis only)
  p.poly([[190, 420], [300, 350], [410, 420], [370, 450], [230, 450]], "#2c3e50", 8);
  p.dot(300, 405, 16, "#ffffff"); p.dot(292, 400, 5, "#2c3e50"); p.dot(308, 400, 5, "#2c3e50");
  // crossed swords (mutiny hypothesis)
  p.stroke([[230, 500], [370, 560]], 10, "#aeb6bf"); p.stroke([[370, 500], [230, 560]], 10, "#aeb6bf");
  g.restore();
};
export const fxTheory = (p) => {
  p.ell(300, 430, 200, 145, "#ffffff", 10);
  p.ell(190, 560, 40, 30, "#ffffff", 8); p.ell(140, 615, 24, 18, "#ffffff", 7);
  p.poly([[210, 470], [390, 470], [360, 510], [240, 510]], "#7a5434", 7);
  p.stroke([[300, 470], [300, 380]], 8, "#5d4037");
  p.poly([[300, 385], [360, 420], [300, 450]], "#ecf0f1", 6);
  p.stroke(ellPts(385, 375, 26, 26, 180, 430, 0, 16), 12, "#e74c3c"); p.dot(385, 430, 9, "#e74c3c");
};
export const fxComment = (p) => {
  p.poly(rrect(150, 360, 450, 540, 36), "#ffffff", 10);
  p.poly([[240, 540], [240, 610], [320, 540]], "#ffffff", 8);
  p.dot(225, 450, 16, "#2e86c1"); p.dot(300, 450, 16, "#2e86c1"); p.dot(375, 450, 16, "#2e86c1");
};
export const fxShare = (p) => {
  p.poly([[180, 520], [330, 520], [330, 580], [450, 480], [330, 380], [330, 440], [180, 440]], "#27ae60", 10);
};
export const fxGull = (p, flap = 0) => {
  const dy = Math.sin(flap * Math.PI * 2) * 40;
  p.stroke([[180, 500 + dy], [300, 460], [420, 500 + dy]], 14, "#ffffff");
  p.stroke([[180, 500 + dy], [300, 460], [420, 500 + dy]], 5, "#2c3e50");
};
export const headCenter = (seed = 3) => { const H = headBlob(seed, 118, 0), HH = 2 * H.b; return 975 - 1.38 * HH - 1.08 * HH - H.b; };
