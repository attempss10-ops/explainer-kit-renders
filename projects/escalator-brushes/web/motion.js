// Motion & Retention Camera helpers: smooth, curved, cinematic movement for cameras and cards.
// Import in story.js:  import { M, CAM, spline, camFromKeys } from './motion.js';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const ramp = (f, a, b) => clamp((f - a) / (b - a));
export const M = {
  smooth: (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); },           // smootherstep (glides)
  easeOut: (t) => 1 - Math.pow(1 - clamp(t), 3),                                          // fast start, soft land (burst moves)
  easeIn: (t) => Math.pow(clamp(t), 3),
  easeInOut: (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  back: (t, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; },        // overshoot then settle (pops, arrivals)
  anticip: (t, s = 0.12) => { t = clamp(t); return t < 0.25 ? -s * Math.sin(t / 0.25 * Math.PI) : M.back((t - 0.25) / 0.75); },
  spring: (t, freq = 3, damp = 5) => { t = Math.max(0, t); return 1 - Math.exp(-damp * t) * Math.cos(freq * 2 * Math.PI * t); },
};

/** Centripetal Catmull-Rom through 3D points; u in [0,1] over the whole path. */
export const spline = (pts, u) => {
  const n = pts.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  return p1.map((_, k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t));
};

/**
 * Camera from keys { f, pos, look, fov, roll?, ease?, path?, arc?, lift?, bank? }.
 * Automatically curves long moves when arc/lift/path is supplied, adds subtle bank on lateral sweeps,
 * and keeps a gentle push-in drift during holds so nothing freezes (zero jitter).
 */
export const camFromKeys = (K, f, { creep = 0.0012, kicks = [] } = {}) => {
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else {
    const i = K.findIndex((k, j) => f >= k.f && f <= K[j + 1].f), a = K[i], b = K[i + 1];
    const ease = M[b.ease || 'smooth'], t = ease((f - a.f) / (b.f - a.f));
    let pos, look = lerp3(a.look, b.look, t);
    if (b.path) {
      const pts = [a.pos, ...b.path, b.pos];
      pos = spline(pts, t);
    } else if (b.arc || b.lift) {
      const mid = lerp3(a.pos, b.pos, 0.5);
      const dx = b.pos[0] - a.pos[0], dz = b.pos[2] - a.pos[2], d = Math.hypot(dx, dz) || 1;
      const nx = -dz / d, nz = dx / d;
      mid[0] += nx * (b.arc || 0); mid[2] += nz * (b.arc || 0);
      mid[1] += (b.lift || 0);
      pos = spline([a.pos, mid, b.pos], t);
    } else {
      pos = lerp3(a.pos, b.pos, t);
    }
    const bank = (b.bank || 0) * Math.sin(Math.PI * t);
    c = { pos, look, fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) + bank };
  }
  c.fov *= 1 - creep * Math.max(0, f - K[0].f) * 0.15;
  for (const k of kicks) {
    const d = f - k.f;
    if (d >= 0 && d < 5) {
      const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 5);
      c.look = [c.look[0], c.look[1] + s * 2.2, c.look[2] + s * 1.5];
      c.roll = (c.roll || 0) + s * 14;
    }
  }
  return c;
};

/**
 * Retention Cinematography Primitives (non-linear travel, multi-scale reveals, orbits, macro close-ups, 4-direction bearing).
 */
export const CAM = {
  /** Long-distance curved travel leg between distant places with crane rise and lateral sweep. */
  travelLeg(aPos, aLook, bPos, bLook, u, opts = {}) {
    const t = M[opts.ease || 'smooth'](clamp(u));
    const dx = bPos[0] - aPos[0], dz = bPos[2] - aPos[2], dist = Math.hypot(dx, dz) || 1;
    const lift = opts.lift ?? clamp(dist * 0.14, 1.2, 18);
    const arc = opts.arc ?? clamp(dist * 0.12, -16, 16) * (opts.side ?? 1);
    const nx = -dz / dist, nz = dx / dist;
    const p1 = [lerp(aPos[0], bPos[0], 0.35) + nx * arc, lerp(aPos[1], bPos[1], 0.35) + lift, lerp(aPos[2], bPos[2], 0.35) + nz * arc];
    const p2 = [lerp(aPos[0], bPos[0], 0.68) + nx * arc * 0.7, lerp(aPos[1], bPos[1], 0.68) + lift * 0.85, lerp(aPos[2], bPos[2], 0.68) + nz * arc * 0.7];
    const pos = spline([aPos, p1, p2, bPos], t);
    const look = spline([aLook, lerp3(aLook, bLook, 0.35), lerp3(aLook, bLook, 0.72), bLook], t);
    const fov0 = opts.fov0 ?? 46, fov1 = opts.fov1 ?? 42;
    const fov = lerp(fov0, fov1, t) + (opts.fovPeak ?? 6) * Math.sin(Math.PI * t);
    const roll = (opts.bank ?? 0.025) * Math.sin(Math.PI * t) * Math.sign(arc || 1);
    return { pos, look, fov, roll };
  },

  /** Curved orbital arc around a 3D object or character (az0 -> az1 radians, optional radius tightening). */
  orbit(center, r0, az0, az1, elDeg, u, opts = {}) {
    const t = M[opts.ease || 'smooth'](clamp(u));
    const r = lerp(r0, opts.r1 ?? r0, t), az = lerp(az0, az1, t);
    const el = (lerp(elDeg, opts.el1 ?? elDeg, t)) * Math.PI / 180;
    const ch = Math.cos(el);
    return {
      pos: [center[0] + Math.sin(az) * ch * r, center[1] + Math.sin(el) * r, center[2] + Math.cos(az) * ch * r],
      look: opts.look ? lerp3(center, opts.look, t) : center,
      fov: lerp(opts.fov0 ?? 42, opts.fov1 ?? 40, t),
    };
  },

  /** Short-distance dolly-in (emphasis, reaction) or pull-out (reveal). */
  pushIn(pos, look, frac, u, fovShift = -3) {
    const t = M.smooth(clamp(u));
    return { pos: lerp3(pos, look, frac * t), look, fov: 42 + fovShift * t };
  },

  /** Tight macro close-up on a 3D object (0.4–0.9 m away) with 3/4 elevation. */
  macroClose(targetPos, azRad, elDeg, dist = 0.65, fov = 34) {
    const el = elDeg * Math.PI / 180, ch = Math.cos(el);
    return {
      pos: [targetPos[0] + Math.sin(azRad) * ch * dist, targetPos[1] + Math.sin(el) * dist, targetPos[2] + Math.cos(azRad) * ch * dist],
      look: targetPos,
      fov,
    };
  },

  /** Subtle contra-zoom (dolly-zoom) for turn / shock beats: subject holds size while background stretches. */
  dollyZoom(target, d0, d1, fov0, azRad, elDeg, u) {
    const t = M.smooth(clamp(u)), d = lerp(d0, d1, t);
    const el = elDeg * Math.PI / 180, ch = Math.cos(el);
    const fov = 2 * Math.atan((d0 / d) * Math.tan((fov0 * Math.PI / 180) / 2)) * 180 / Math.PI;
    return {
      pos: [target[0] + Math.sin(azRad) * ch * d, target[1] + Math.sin(el) * d, target[2] + Math.cos(azRad) * ch * d],
      look: target,
      fov: clamp(fov, 20, 75),
    };
  },

  /**
   * 4-Direction Object Bearing & Camera Arrival Solver (§11.9).
   * Given character pos + heading and a 3D object pos (in any direction: front, back, left, right, above, below),
   * picks the non-crossing arm ('L' | 'R') and places the camera at 45–65° azimuth so face, hand, and object all read.
   */
  forBearing(charPos, charHeading, objPos, opts = {}) {
    const F = [Math.sin(charHeading), 0, Math.cos(charHeading)], Rt = [-Math.cos(charHeading), 0, Math.sin(charHeading)];
    const d = [objPos[0] - charPos[0], objPos[1] - charPos[1], objPos[2] - charPos[2]];
    const lr = d[0] * Rt[0] + d[2] * Rt[2], fb = d[0] * F[0] + d[2] * F[2], dy = d[1] - 1.15;
    let bearing = 'front';
    if (dy > 0.45) bearing = 'above';
    else if (dy < -0.55) bearing = 'below';
    else if (Math.abs(lr) > Math.abs(fb) * 0.75) bearing = lr >= 0 ? 'right' : 'left';
    else if (fb < 0) bearing = 'back';

    const preferredArm = lr >= 0 ? 'R' : 'L';
    const lineAng = Math.atan2(d[0], d[2]);
    const azOffset = (opts.azDeg ?? 55) * Math.PI / 180 * (lr >= 0 ? 1 : -1);
    const camAz = bearing === 'back' ? lineAng + Math.PI * 0.55 : lineAng + azOffset;
    const elDeg = bearing === 'above' ? -12 : (bearing === 'below' ? 32 : (opts.elDeg ?? 18));
    const dist = opts.dist ?? 2.3;
    const el = elDeg * Math.PI / 180, ch = Math.cos(el);
    const mid = [(charPos[0] + objPos[0]) * 0.5, Math.max(charPos[1] + 1.05, objPos[1]), (charPos[2] + objPos[2]) * 0.5];
    const camPos = [mid[0] + Math.sin(camAz) * ch * dist, mid[1] + Math.sin(el) * dist, mid[2] + Math.cos(camAz) * ch * dist];
    return { bearing, preferredArm, camPos, camLook: mid, camAz };
  },
};

/** Idle life for a card: breathing bob + small sway, deterministic per seed. */
export const idle = (f, seed = 1) => ({
  bob: 0.006 * Math.sin((f + seed * 11) * 0.11),
  tilt: 1.2 * Math.sin((f + seed * 7) * 0.05),
  headTilt: 1.5 * Math.sin((f + seed * 5) * 0.037 + 1),
});
/** Blink: 4-frame lid every 0.5-2.3 s. */
export const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
/** Walk: phase for step cycles + planted travel. speed m/s, stride m. */
export const walk = (f, f0, speed = 1.1, stride = 0.8) => { const t = Math.max(0, f - f0) / 30; return { dist: t * speed, phase: (t * speed / (2 * stride)) % 1 }; };
/** Round values used in card keys so canvas redraws happen only when the pose visibly changes. */
export const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
