// ======================================================================================
// rig3.js — DRAW the solved figure onto a card (painter's algorithm by depth): legs, torso, native arms + mitt hands, head in any view.
// ======================================================================================
FACE.smirk = { eye: ["lid", "dot"], brow: [2, -3], mouth: "smirk" };
FACE.sly = { eye: ["slit", "dot"], brow: [1, -3], mouth: "smirk" };
FACE.worried = { eye: ["small", "small"], brow: [-4, 2], mouth: "wave" };
FACE.angry = { eye: ["lid", "lid"], brow: [5, -3], mouth: "teeth" };
FACE.sad = { eye: ["small", "small"], brow: [-4, 1], mouth: "frown" };
FACE.focus = { eye: ["slit", "slit"], brow: [2, -1], mouth: "dash" };
FACE.yell = { eye: ["squeeze", "squeeze"], brow: [3, -3], mouth: "O" };
FACE.curious = { eye: ["dot", "dot"], brow: [-3, -4], mouth: "o" };
FACE.tired = { eye: ["dash", "dash"], brow: [-1, 0], mouth: "frown" };
FACE.scared = { eye: ["shock", "shock"], brow: [-6, 3], mouth: "wave" };
FACE.determined = { eye: ["lid", "lid"], brow: [3, -2], mouth: "dash" };
FACE.happy = { eye: ["happy", "happy"], brow: [-2, -3], mouth: "smileWide" };
const DEFL = rad(-120);
const n2 = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const m2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ---------------------------------------------------------------- hands: mitt = palm + finger block + thumb nub (reads grip, never a bare tube end)
const THUMB = (palm, sd) => ({ in: [0, 0, 1], out: [0, 0, -1], down: [-sd, 0, 0], up: [sd, 0, 0], front: [sd, 0, 0.3], back: [-sd, 0, -0.3] }[palm || "in"] || [0, 0, 1]);
const drawMitt = (p, G, d, kind, tv, skin, m, ol) => {
  const pn = [-d[1], d[0]], t = tv || pn, rot = Math.atan2(d[1], d[0]) * 180 / Math.PI - 90;
  const rx = 0.040 * m, ry = 0.050 * m, sk = skin;
  const nub = (off, along, r) => p.ell(G[0] + t[0] * off + d[0] * along, G[1] + t[1] * off + d[1] * along, r, r * 1.2, sk, ol * 0.8, 0, 360, rot);
  switch (kind) {
    case "open": p.ell(G[0] + d[0] * ry * 0.85, G[1] + d[1] * ry * 0.85, rx * 0.92, ry * 0.95, sk, ol * 0.8, 0, 360, rot); p.ell(G[0], G[1], rx, ry * 0.8, sk, ol, 0, 360, rot); nub(rx * 1.15, ry * 0.15, 0.017 * m); break;
    case "flat": p.ell(G[0] + d[0] * ry * 0.35, G[1] + d[1] * ry * 0.35, rx * 0.95, ry * 1.5, sk, ol, 0, 360, rot); nub(rx * 0.75, -ry * 0.3, 0.015 * m); break;
    case "wrap": p.ell(G[0], G[1], 0.046 * m, 0.046 * m, sk, ol, 0, 360, 0); nub(0.004 * m, -0.006 * m, 0.02 * m);
      p.arc(G[0] + d[0] * 0.012 * m, G[1] + d[1] * 0.012 * m, 0.03 * m, 0.012 * m, 0, 180, ol * 0.35, shade(sk, 0.7)); break;
    case "fist": p.ell(G[0], G[1], 0.048 * m, 0.046 * m, sk, ol, 0, 360, rot); nub(0.005 * m, 0.012 * m, 0.02 * m); break;
    case "point": p.ell(G[0], G[1], 0.04 * m, 0.04 * m, sk, ol, 0, 360, 0); p.line([[G[0] + d[0] * 0.02 * m, G[1] + d[1] * 0.02 * m], [G[0] + d[0] * 0.115 * m, G[1] + d[1] * 0.115 * m]], sk, 0.022 * m, true); nub(0.02 * m, 0.0, 0.015 * m); break;
    case "pinch": p.ell(G[0], G[1], 0.036 * m, 0.04 * m, sk, ol, 0, 360, rot); nub(0.026 * m, 0.04 * m, 0.012 * m); p.ell(G[0] + d[0] * 0.05 * m, G[1] + d[1] * 0.05 * m, 0.011 * m, 0.014 * m, sk, ol * 0.7, 0, 360, rot); break;
    default: p.ell(G[0], G[1], rx, ry, sk, ol, 0, 360, rot); nub(rx * 0.95, -ry * 0.1, 0.017 * m); break;
  }
};

// ---------------------------------------------------------------- modern hats (helmet / hardhat / beret); cap + hair come from hatOn
const hatModern = (p, o, H, cx, hc, light, ow, view) => {
  const col = o.cap || "#4d5a3a", dk = shade(col, 0.7), top = hc - H.b;
  if (o.hat === "beret") {
    p.ell(cx + (view === "side" ? -0.12 : 0.1) * H.a, top + 0.03 * H.b, H.a * 0.98, H.b * 0.34, col, ow, 0, 360, view === "side" ? -6 : 8);
    p.ell(cx + 0.15 * H.a, top - 0.28 * H.b, 0.04 * H.a, 0.05 * H.b, dk, ow * 0.5); return;
  }
  const dome = (ry, y0) => { const pts = ellPts(cx, y0, H.a * 1.07, ry, 180, 360); pts.push([cx + H.a * 1.07, y0], [cx - H.a * 1.07, y0]); return pts; };
  const y0 = top + 0.50 * H.b, pts = dome(H.b * 0.72, y0);
  p.shadedFill(pts, col, dk, light, H.a, 0.35); p.poly(pts, null, ow);
  p.line([[cx - H.a * 1.08, y0], [cx + H.a * 1.08, y0]], dk, 0.07 * H.b, true);
  if (o.hat === "hardhat") { p.line([[cx, top + 0.02 * H.b], [cx, y0]], shade(col, 0.8), 0.07 * H.b, true); p.ell(cx + (view === "side" ? 0.55 * H.a : 0), y0 + 0.02 * H.b, H.a * 0.78, H.b * 0.09, shade(col, 0.9), ow * 0.8); }
  else {                                                                        // combat helmet: net + strap
    for (let i = 0; i < 5; i++) p.dot(cx + (i - 2) * 0.32 * H.a, y0 - 0.34 * H.b - ((i % 2) ? 0 : 0.14 * H.b), 0.05 * H.a, shade(col, 0.6));
    p.line([[cx - H.a * 0.98, y0 + 0.02 * H.b], [cx - H.a * 0.9, hc + 0.55 * H.b]], "#2a2a22", 0.045 * H.b, false);
    p.line([[cx + H.a * 0.98, y0 + 0.02 * H.b], [cx + H.a * 0.9, hc + 0.55 * H.b]], "#2a2a22", 0.045 * H.b, false);
  }
};
const modernHat = (o) => o.hat === "helmet" || o.hat === "hardhat" || o.hat === "beret";

const drawHead = (p, F, light, thick, k) => {
  const { C, Q, view } = F, { o } = C, g = p.g;
  const Hs = { ...C.H, a: C.H.a * k, b: C.H.b * k }, Wd = 2 * Hs.a, u = Wd / 100, ow = 5 * u, skin = o.skin, lid = lidOf(F.blink);
  const hx = Q.headC.x, hy = Q.headC.y, up = n2(Q.headC.x - Q.chin.x, Q.headC.y - Q.chin.y), tilt = Math.atan2(up[0], -up[1]);
  const fx = view.head.fx, fz = view.head.fz, mode = fz > 0.34 ? "front" : (fz < -0.34 ? "back" : "side");
  const brim = modernHat(o) || (!!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap");
  const seed = C.seed, stout = C.build === "stout", expr = FACE[F.expr] ? F.expr : "neutral", look = (F.S.eyeLook || 0);
  p.rot = null; g.save(); g.translate(hx, hy); g.rotate(tilt);
  if (mode === "front") {
    const face = fx >= 0 ? 1 : -1, hb = headBlob(seed, Hs.a, face), hp = blobPts(0, 0, hb);
    hatBehind(p, o, hb, 0, 0, light, thick, ow, false);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, hb.a); p.inkRing(hp, ow, thick);
    if (modernHat(o)) hatModern(p, o, hb, 0, 0, light, ow, "front"); else hatOn(p, o, hp, hb, 0, 0, light, seed, face, false);
    const sx = Math.max(0.56, fz), shift = fx * 0.30 * Wd;                       // 3/4 turn: slide + foreshorten the feature cluster
    g.save(); g.translate(shift, 0); g.scale(sx, 1); faceFront(p, 0, 0, Wd, expr, 0, look, lid, brim, skin, o.moustache, stout); g.restore();
  } else if (mode === "side") {
    const flip = fx < 0; if (flip) g.scale(-1, 1);
    const hb = headBlob(seed, Hs.a, 1), hp = blobPts(0, 0, hb);
    hatBehind(p, o, hb, 0, 0, light, thick, ow, true);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, hb.a); p.inkRing(hp, ow, thick);
    if (modernHat(o)) hatModern(p, o, hb, 0, 0, light, ow, "side"); else hatOn(p, o, hp, hb, 0, 0, light, seed, 1, true);
    faceSide(p, 0, 0, Wd, expr, lid, brim, skin, o.moustache, stout);
  } else {                                                                        // back of the head: hair covers everything
    const hb = headBlob(seed, Hs.a, 1), hp = blobPts(0, 0, hb), hair = o.hair || "#222";
    hatBehind(p, o, hb, 0, 0, light, thick, ow, false);
    p.shadedFill(hp, hair, shade(hair, 0.7), light, hb.a); p.inkRing(hp, ow, thick);
    if (modernHat(o)) hatModern(p, o, hb, 0, 0, light, ow, "back");
    else if (o.hat === "cap") { const arc = hp.filter(([x, y]) => y < 0.05 * hb.b); p.shadedFill(arc, o.cap, shade(o.cap, 0.7), light, hb.a, 0.35); p.poly(arc, null, ow * 0.8); }
    if (o.skin) p.ell(0, hb.b * 0.62, hb.a * 0.55, hb.b * 0.16, shade(skin, 0.95), ow * 0.5);   // neck nape
  }
  g.restore();
};

// ---------------------------------------------------------------- torso + outfit details
const drawTorso = (p, F, light, thick, k) => {
  const { C, Q, view } = F, { o, B } = C, u = (2 * C.H.a * k) / 100, ow = 5 * u, m = PXM * k;
  const bot = [Q.pelvisTop.x, Q.pelvisTop.y], top = [Q.chin.x, Q.chin.y], mid = m2(bot, top, 0.5);
  const dx = top[0] - bot[0], dy = top[1] - bot[1], half = Math.hypot(dx, dy) / 2, rot = Math.atan2(dx, -dy);
  const fz = view.torso.fz, aw = (B.tDepth + (B.tHalf - B.tDepth) * Math.abs(fz)) * m, front = fz > 0.25, back = fz < -0.25;
  const T = { a: aw, b: half * 1.02, nTop: 2.2, nBot: 2.7, egg: 0.10, asym: 0, rot, noise: 0.006, seed: C.seed + 3 };
  const jac = o.jacket, kind = o.kind || "suit";
  const T2 = (x, y) => { const X = x * aw, Y = y * T.b * 1.0, c = Math.cos(rot), s = Math.sin(rot); return [mid[0] + X * c - Y * s, mid[1] + X * s + Y * c]; };
  const tp = blobPts(mid[0], mid[1], T);
  if (kind === "hoodie" && !front) { p.ell(...T2(0, -0.82), aw * 0.6, aw * 0.28, shade(jac, 0.8), ow * 0.8, 0, 360, rot * 180 / Math.PI); }
  if (kind === "dress") {                                                         // skirt flares below the waist
    const w0 = aw * 0.95, w1 = aw * 1.35, y1 = 0.92;
    const sk = [T2(-w0 / aw, 0.35), T2(w0 / aw, 0.35), T2(w1 / aw * 1.0, y1 + 0.55), T2(-w1 / aw, y1 + 0.55)];
    p.shadedFill(sk, jac, shade(jac, 0.72), light, aw); p.poly(sk, null, ow * 0.9);
  }
  if (kind === "coat") { const lw = [T2(-1.02, 0.1), T2(1.02, 0.1), T2(1.12, 0.85), T2(-1.12, 0.85)]; p.shadedFill(lw, jac, shade(jac, 0.8), light, aw); p.poly(lw, null, ow * 0.8); }
  p.gradFill(tp, jac, shade(jac, 0.68), light, 0.22); p.inkRing(tp, ow * 0.95, thick);
  const line = (pts, col, w) => p.line(pts, col, w, false);
  if (front) {
    if (kind === "suit" || kind === "uniform") {
      const vs = [T2(-0.22, -0.95), T2(0.22, -0.95), T2(0, -0.45)]; p.poly(vs, o.shirt || "#eee", ow * 0.5);
      if (kind === "suit" && o.tie) { const tie = [T2(-0.06, -0.78), T2(0.06, -0.78), T2(0.09, -0.15), T2(0, -0.05), T2(-0.09, -0.15)]; p.poly(tie, o.tie, ow * 0.5); }
      line([T2(-0.22, -0.95), T2(-0.07, -0.1)], shade(jac, 0.5), ow * 0.5); line([T2(0.22, -0.95), T2(0.07, -0.1)], shade(jac, 0.5), ow * 0.5);
      p.dot(...T2(0.13, 0.12), 0.02 * m, shade(jac, 0.45)); p.dot(...T2(0.13, 0.4), 0.02 * m, shade(jac, 0.45));
      if (kind === "uniform") { p.ell(...T2(-0.45, -0.3), 0.03 * m, 0.04 * m, "#d8b84a", ow * 0.4); line([T2(-1, 0.58), T2(1, 0.58)], "#1a1a1a", ow); }
    } else if (kind === "tee" || kind === "dress") { p.arc(...T2(0, -0.97), aw * 0.26, aw * 0.16, 0, 180, ow * 0.6, shade(jac, 0.55)); }
    else if (kind === "hoodie") { p.arc(...T2(0, -0.93), aw * 0.42, aw * 0.2, 0, 180, ow * 0.7, shade(jac, 0.6)); line([T2(-0.1, -0.85), T2(-0.12, -0.35)], "#e6e6e6", ow * 0.45); line([T2(0.1, -0.85), T2(0.12, -0.35)], "#e6e6e6", ow * 0.45);
      p.poly([T2(-0.55, 0.2), T2(0.55, 0.2), T2(0.62, 0.62), T2(-0.62, 0.62)], shade(jac, 0.85), ow * 0.6); }
    else if (kind === "cardigan") { line([T2(0, -0.95), T2(0, 0.9)], shade(jac, 0.5), ow * 0.5); for (let i = 0; i < 4; i++) p.dot(...T2(0.08, -0.55 + i * 0.4), 0.016 * m, "#3a2a1a"); p.poly([T2(-0.2, -0.95), T2(0.2, -0.95), T2(0, -0.5)], o.shirt || "#eee", ow * 0.4); }
    else if (kind === "vest") { for (const sx of [-0.42, 0.42]) { const st = [T2(sx - 0.07, -0.9), T2(sx + 0.07, -0.9), T2(sx + 0.07, 0.95), T2(sx - 0.07, 0.95)]; p.poly(st, "#e9e9d6", ow * 0.3); }
      line([T2(-1, 0.3), T2(1, 0.3)], "#e9e9d6", ow * 0.7); }
    else if (kind === "coat") { line([T2(0, -0.9), T2(0, 0.95)], shade(jac, 0.6), ow * 0.5); p.poly([T2(-0.25, -0.95), T2(0, -0.55), T2(-0.05, -0.95)], "#fff", ow * 0.4); p.poly([T2(0.25, -0.95), T2(0, -0.55), T2(0.05, -0.95)], "#fff", ow * 0.4); p.poly([T2(0.35, 0.15), T2(0.7, 0.15), T2(0.7, 0.5), T2(0.35, 0.5)], shade(jac, 0.9), ow * 0.4); }
    else if (kind === "combat") {
      const vp = [T2(-0.78, -0.82), T2(0.78, -0.82), T2(0.7, 0.55), T2(-0.7, 0.55)]; p.shadedFill(vp, o.vest, shade(o.vest, 0.7), light, aw); p.poly(vp, null, ow * 0.7);
      for (const sx of [-0.4, 0, 0.4]) { const pc = [T2(sx - 0.15, 0.05), T2(sx + 0.15, 0.05), T2(sx + 0.15, 0.45), T2(sx - 0.15, 0.45)]; p.poly(pc, shade(o.vest, 0.82), ow * 0.45); }
      p.poly([T2(-0.3, -0.55), T2(0.3, -0.55), T2(0.3, -0.12), T2(-0.3, -0.12)], shade(o.vest, 1.12), ow * 0.45);
      line([T2(-1, 0.72), T2(1, 0.72)], "#2a2418", ow * 1.1);
    }
  } else if (back) {
    if (kind === "combat") { const vp = [T2(-0.78, -0.82), T2(0.78, -0.82), T2(0.7, 0.55), T2(-0.7, 0.55)]; p.poly(vp, o.vest, ow * 0.6); }
    if (kind === "hoodie") p.poly([T2(-0.5, -0.9), T2(0.5, -0.9), T2(0.35, -0.2), T2(-0.35, -0.2)], shade(jac, 0.85), ow * 0.5);
    line([T2(-1, 0.7), T2(1, 0.7)], shade(o.pants, 0.7), ow * 0.8);
  } else {                                                                         // profile: belt line + vest panel
    if (kind === "combat") p.poly([T2(-0.6, -0.8), T2(0.6, -0.8), T2(0.55, 0.5), T2(-0.55, 0.5)], o.vest, ow * 0.5);
    line([T2(-1, 0.72), T2(1, 0.72)], shade(o.pants, 0.6), ow * 0.8);
  }
};

// ---------------------------------------------------------------- the whole figure
export const drawFigure = (p, F, opts = {}) => {
  const { C, Q, view, J, P } = F, k = 1, { o, B } = C, light = opts.light ?? DEFL, thick = thickAngle(light);
  const u = (2 * C.H.a * k) / 100, ow = 5 * u, m = PXM * k, skin = o.skin;
  const legCol = mix(o.pants, INK, 0.38), shirtSleeve = o.kind === "vest" || o.kind === "uniform" && o.shirt ? mix(o.shirt || o.jacket, INK, 0.12) : mix(o.jacket, INK, 0.16);
  const items = []; const add = (d, fn) => items.push({ d, fn });
  const q = (key) => [Q[key].x, Q[key].y];
  p.rot = null;
  // legs
  for (const s of ["L", "R"]) {
    const pts = [q("hp" + s), q("kn" + s), q("an" + s)], dep = (Q["hp" + s].d + Q["kn" + s].d + Q["an" + s].d) / 3;
    add(Math.abs(dep) > 0.07 ? dep : dep - 0.06, () => {
      p.band(pts, legCol, B.legW * m, ow * 0.5, "round");
      const heel = q("heel" + s), toe = q("toe" + s), a = q("an" + s), L = Math.hypot(toe[0] - heel[0], toe[1] - heel[1]);
      if (L > 0.09 * m) p.band([[a[0] + (heel[0] - a[0]) * 0.8, a[1] + (heel[1] - a[1]) * 0.8 + 0.01 * m], toe], o.boots, 0.062 * m, ow * 0.5, "round");
      else p.ell(a[0], a[1] + 0.03 * m, 0.045 * m, 0.04 * m, o.boots, ow * 0.5);
    });
  }
  add(0, () => drawTorso(p, F, light, thick, k));
  // arms + hand props
  const gripping = new Set(), propDs = {};
  for (const c of F.carry || []) { for (const h of c.hands) gripping.add(h); propDs[c.key] = Math.max(...c.hands.map((h) => Q["hd" + h].d)) + 0.012; }
  const handProp = (h) => (F.carry || []).find((c) => c.hands.includes(h));
  for (const s of ["L", "R"]) {
    const sh = q("sh" + s), el = q("el" + s), wr = q("wr" + s), hd = q("hd" + s);
    const dArm = (Q["sh" + s].d + Q["el" + s].d + Q["wr" + s].d) / 3, back = dArm < -0.03;
    const dv = n2(hd[0] - wr[0], hd[1] - wr[1]), sd = SIDE[s];
    const th = THUMB(P.arms[s].palm, sd), tw = F.dirW(th), t2 = [V.dot(tw, F.fr.cx), -tw[1]], tdot = t2[0] * dv[0] + t2[1] * dv[1];
    const tvec = (Math.hypot(t2[0] - dv[0] * tdot, t2[1] - dv[1] * tdot) > 0.25) ? n2(t2[0] - dv[0] * tdot, t2[1] - dv[1] * tdot) : null;
    const hp = handProp(s), armD = (hp ? Math.min(dArm + 0.03, propDs[hp.key] - 0.02) : dArm + 0.035);
    add(armD, () => {
      const col = back ? mix(shirtSleeve, INK, 0.3) : shirtSleeve, w = B.armW * m;
      p.band([sh, el, wr], col, w, ow * 0.5, "round");
      if (o.sleeves === "short") p.band([m2(sh, el, 0.6), el, wr], mix(skin, INK, back ? 0.2 : 0), w * 0.9, ow * 0.5, "round");
      else if (o.kind === "vest" || o.kind === "coat") { /* long sleeves in shirt colour already */ }
      p.dot(sh[0], sh[1], w * 0.62, col);
    });
    add((hp ? propDs[hp.key] : dArm + 0.035) + 0.02, () => drawMitt(p, hd, dv, P.arms[s].grip || "relaxed", tvec, back ? mix(skin, INK, 0.2) : skin, m, ow * 0.55));
  }
  for (const c of F.carry || []) add(propDepth(F, c, propDs[c.key]), () => drawProp(p, F, c, light, thick, m, ow));
  add(0.02, () => drawHead(p, F, light, thick, k));
  items.sort((a, b) => a.d - b.d);
  for (const it of items) it.fn();
  p.rot = null;
};
