// ======================================================================================
// rig4.js — carried objects drawn from the HANDS' world positions (so they stay in the native hands in every view).
// A rifle's axis is the line between the two grips; one-handed items follow the hand direction. Everything is projected through the
// same card frame as the body, so foreshortening is correct from front / 3-4 / side / back.
// ======================================================================================
const PROP_BEHIND = { rifle_slung: 1, backpack: 1, bag_shoulder: 1 };
const propDepth = (F, c, handDepth) => PROP_BEHIND[c.key] ? (F.view.torso.fz > 0 ? -0.16 : 0.16) : handDepth;

const drawProp = (p, F, c0, light, thick, m, ow) => {
  const kind = c0.kind, W = F.W, s = F.s, V3 = V;
  const pj = (w) => { const r = F.fr.project(w); return [r.x, r.y]; };
  const off = (w, dir, t) => V3.add(w, V3.mul(dir, t * s));
  const band = (a, b, col, wm, rk = 0.5) => p.band([a, b], col, wm * m, ow * rk, "round");
  const hR = W.hdR, hL = W.hdL, up = [0, 1, 0], right = F.dirW([1, 0, 0]), fwd = F.dirW([0, 0, 1]);
  const dirR = F.hands.R.dir, dirL = F.hands.L.dir;
  const WOOD = "#7a5230", STEEL = "#5b6168", DARK = "#2e3236", SILVER = "#cfd6dc";
  const quad = (c, a, b, col, rk = 0.7) => {                                    // box face in the plane spanned by world vectors a (half-width), b (half-height)
    const P4 = [V3.add(V3.add(c, V3.mul(a, -1)), V3.mul(b, -1)), V3.add(V3.add(c, a), V3.mul(b, -1)), V3.add(V3.add(c, a), b), V3.add(V3.add(c, V3.mul(a, -1)), b)].map(pj);
    p.shadedFill(P4, col, shade(col, 0.7), light, 90 * s, 0.3); p.poly(P4, null, ow * rk); return P4;
  };
  switch (kind) {
    case "rifle": case "rifle_slung": case "rifle_shoulder": {
      let A, g;                                                                   // A = unit axis (rear → muzzle), origin = rear grip
      let o0 = hR;
      if (kind === "rifle") { const d = V3.sub(hL, hR); g = V3.len(d) / s; A = g > 0.05 ? V3.norm(d) : fwd; }
      else if (kind === "rifle_shoulder") { A = V3.norm(V3.add(V3.add(V3.mul(up, 0.95), V3.mul(fwd, -0.25)), V3.mul(right, -0.1))); g = 0.0; o0 = off(hR, A, -0.0); }
      else { const base = F.dirW([-0.1, 0, -0.12]); o0 = V3.add(F.W.pelvis, V3.mul(F.dirW([-0.14, 0.12, -0.16]), s)); const tip = V3.add(F.W.pelvis, V3.mul(F.dirW([0.15, 0.84, -0.14]), s)); A = V3.norm(V3.sub(tip, o0)); g = 0.55; }
      const T = (t) => pj(off(o0, A, t)), dn = V3.mul([0, -1, 0], 1);
      const rear = kind === "rifle" ? -0.26 : (kind === "rifle_shoulder" ? -0.32 : -0.1), mz = kind === "rifle" ? g + 0.42 : (kind === "rifle_shoulder" ? 0.55 : 0.82);
      band(T(rear), T(0.03), WOOD, 0.058);                                        // stock
      band(T(-0.04), T(kind === "rifle" ? g - 0.04 : 0.34), DARK, 0.05);          // receiver
      band(T(kind === "rifle" ? g - 0.1 : 0.3), T(kind === "rifle" ? g + 0.12 : 0.5), WOOD, 0.05);   // handguard
      band(T(kind === "rifle" ? g + 0.1 : 0.48), T(mz), STEEL, 0.026, 0.4);       // barrel
      const mg0 = off(o0, A, kind === "rifle" ? g * 0.42 : 0.2), mg1 = V3.add(off(mg0, A, 0.04), V3.mul(dn, 0.115 * s));
      band(pj(mg0), pj(mg1), "#2a2c30", 0.042);                                   // magazine
      p.dot(...T(mz), 0.016 * m, DARK);
      if (kind === "rifle") p.line([T(rear + 0.04), pj(V3.add(off(o0, A, g * 0.5), V3.mul(dn, 0.07 * s))), T(g + 0.02)], "#2a241c", 0.008 * m, false);   // sling
      break;
    }
    case "pistol": {
      const d = dirR, grip = pj(hR), tip = pj(off(hR, d, 0.18)), back = pj(off(hR, d, -0.03));
      band(back, tip, STEEL, 0.048); band(pj(off(hR, d, 0.0)), pj(V3.add(off(hR, d, 0.0), V3.mul(up, -0.11 * s))), "#2a2018", 0.04); p.dot(tip[0], tip[1], 0.012 * m, DARK); break;
    }
    case "sword": {
      const d = dirR, a = pj(off(hR, d, -0.07)), b = pj(off(hR, d, 0.06)), tip = pj(off(hR, d, 0.95));
      band(a, b, "#4a3320", 0.036); p.dot(a[0], a[1], 0.026 * m, "#c9a24a");
      const bd = n2(tip[0] - b[0], tip[1] - b[1]), pn = [-bd[1], bd[0]];
      p.line([[b[0] - pn[0] * 0.09 * m, b[1] - pn[1] * 0.09 * m], [b[0] + pn[0] * 0.09 * m, b[1] + pn[1] * 0.09 * m]], "#c9a24a", 0.03 * m, true);
      band(b, tip, SILVER, 0.04, 0.45); p.line([m2(b, tip, 0.08), m2(b, tip, 0.9)], "#ffffff", 0.008 * m, false); break;
    }
    case "spear": {
      const d = dirR, a = pj(off(hR, d, -0.8)), b = pj(off(hR, d, 1.25)), t = pj(off(hR, d, 1.5));
      band(a, b, WOOD, 0.03, 0.5);
      const bd = n2(t[0] - b[0], t[1] - b[1]), pn = [-bd[1], bd[0]], hw = 0.04 * m;
      p.poly([[b[0] + pn[0] * hw, b[1] + pn[1] * hw], t, [b[0] - pn[0] * hw, b[1] - pn[1] * hw]], SILVER, ow * 0.6); break;
    }
    case "shield": {
      const c = pj(V3.add(off(hL, fwd, 0.1), V3.mul(up, 0.04 * s))), r = 0.30 * m, fx = 0.28 + 0.72 * Math.abs(F.view.torso.fz), col = F.S.shieldColor || "#8a2b2b";
      p.ell(c[0], c[1], r * fx, r, col, ow * 0.9); p.ell(c[0], c[1], r * fx * 0.82, r * 0.82, shade(col, 1.15), ow * 0.5); p.ell(c[0], c[1], r * fx * 0.2, r * 0.2, "#d9c27a", ow * 0.6); break;
    }
    case "flag": {
      const d = V3.norm(V3.add(V3.mul(up, 0.98), V3.mul(dirR, 0.02))), a = pj(off(hR, d, -0.45)), b = pj(off(hR, d, 0.95));
      band(a, b, "#6b5a44", 0.03);
      const back = V3.mul(fwd, -1), t = F.S.t || 0, w0 = off(hR, d, 0.92), w1 = off(hR, d, 0.58);
      const pts = []; for (let i = 0; i <= 6; i++) { const f = i / 6, wob = Math.sin(t * 6 + f * 4) * 0.05 * f; pts.push(pj(V3.add(V3.add(off(w0, back, 0.62 * f), V3.mul(up, wob * s)), V3.mul(right, 0)))); }
      for (let i = 6; i >= 0; i--) { const f = i / 6, wob = Math.sin(t * 6 + f * 4) * 0.05 * f; pts.push(pj(V3.add(V3.add(off(w1, back, 0.62 * f), V3.mul(up, wob * s)), V3.mul(right, 0)))); }
      p.shadedFill(pts, F.S.flagColor || "#b5302a", shade(F.S.flagColor || "#b5302a", 0.7), light, 100 * s, 0.3); p.poly(pts, null, ow * 0.6); break;
    }
    case "backpack": {
      const c = V3.add(F.W.pelvis, V3.mul(F.dirW([0, 0.28, -0.17]), s)), col = F.S.packColor || "#2d5d8a";
      quad(c, V3.mul(F.fr.cx, 0.17 * s), V3.mul(up, 0.24 * s), col);
      if (F.view.torso.fz > 0.25) for (const sd of [-1, 1]) { const sh = F.Q[sd < 0 ? "shL" : "shR"], a = [sh.x, sh.y], b = pj(V3.add(F.W[sd < 0 ? "shL" : "shR"], V3.mul(up, -0.30 * s))); p.line([a, b], shade(col, 0.8), 0.035 * m, true); }
      break;
    }
    case "briefcase": {
      const c = off(hR, up, -0.27), a = V3.mul(F.fr.cx, 0.19 * s), b = V3.mul(up, 0.14 * s);
      quad(c, a, b, "#5b3a24"); p.arc(...pj(V3.add(c, V3.mul(up, 0.15 * s))), 0.07 * m, 0.04 * m, 180, 360, 0.016 * m, "#2a1c10"); break;
    }
    case "bag": {
      const c = V3.add(F.W.pelvis, V3.mul(F.dirW([0.3, 0.2, 0.02]), s));
      quad(c, V3.mul(F.fr.cx, 0.14 * s), V3.mul(up, 0.12 * s), F.S.bagColor || "#6a5a3a");
      p.line([[F.Q.shR.x, F.Q.shR.y], pj(c)], "#3a3022", 0.02 * m, false); break;
    }
    case "box": {
      const c = V3.mul(V3.add(hL, hR), 0.5), w = Math.max(0.36, V3.len(V3.sub(hR, hL)) / s + 0.08);
      const P4 = quad(V3.add(c, V3.mul(fwd, 0.1 * s)), V3.mul(F.fr.cx, (w / 2) * s), V3.mul(up, 0.15 * s), "#b98d56");
      p.line([m2(P4[0], P4[3], 0.5), m2(P4[1], P4[2], 0.5)], "#e8d8b8", 0.02 * m, false); break;
    }
  }
};

/** Build a HERO card actor from a skeleton. The NATIVE arms reach real 3D targets (S.arms.R = {wld:[x,y,z], grip:'wrap'}), props sit in the hands.
 *  Returns the actor for actorsAt() plus .F (hands, reach, gap, world joints) so the story can place 3D props: holdAt('wineGlass', a.F.hands.R.pos). */
export const actorOf = (C, S, ctx, extra = {}) => {
  const F = figure(C, S, ctx), keys = Object.keys(F.Q);
  const key = C.o.jacket + C.seed + "|" + keys.map((n) => Math.round(F.Q[n].x * 2) + "," + Math.round(F.Q[n].y * 2)).join(";") + "|" + F.expr + F.blink + (S.carry ? [].concat(S.carry).join("+") : "") + (F.view.head.fx > 0 ? "r" : "l") + Math.round(F.view.head.fz * 8);
  return { key, draw: (p) => drawFigure(p, F, extra.drawOpts), x: S.pos[0], y: S.pos[1], z: S.pos[2], s: S.s || 1, F, ...extra };
};
