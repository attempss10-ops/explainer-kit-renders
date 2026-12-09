// ======================================================================================
// crowd.js — BULK characters (squads, armies, pedestrians, queues). Every agent is the SAME native-arm rig as a hero character
// (T.figure + T.drawFigure), drawn each frame into one shared atlas texture (64 agents per layer) and shown on billboard quads.
// Hero characters (close to camera, acting with props) should be cards via T.actorOf; use the crowd for everything at mid/far range.
//
// Story side:  crowdAt(f, ctx) => [ agent, ... ]   with   agent = { pos:[x,y,z], heading, gait:'walk'|'run'|'march'|'crouch'|'stand'|'sit',
//              dist (metres travelled → foot phase), outfit:'soldier', seed, carry:'rifle_port', mood, expr, s, arms, look, stepMul }
// Helpers:     squad(spec, t) builds a whole formation (column / line / wedge / blob / grid) marching along a heading or a path.
// ======================================================================================
import * as THREE from './lib/three.module.js';

const hash = (n) => { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const FORMATION = {                       // local offsets [right, back] in metres for agent i of n
  column: (i, n, sp) => [((i % 2) - 0.5) * sp * 1.1, -Math.floor(i / 2) * sp * 1.25],
  file:   (i, n, sp) => [0, -i * sp * 1.15],
  line:   (i, n, sp) => [(i - (n - 1) / 2) * sp, 0],
  wedge:  (i, n, sp) => { const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), k = i - row * (row + 1) / 2; return [(k - row / 2) * sp, -row * sp * 0.9]; },
  grid:   (i, n, sp) => { const c = Math.ceil(Math.sqrt(n)); return [((i % c) - (c - 1) / 2) * sp, -Math.floor(i / c) * sp]; },
  blob:   (i, n, sp) => { const a = hash(i + 1) * 6.283, r = Math.sqrt(hash(i + 77)) * sp * Math.sqrt(n) * 0.55; return [Math.cos(a) * r, Math.sin(a) * r]; },
  skirmish: (i, n, sp) => [(hash(i * 3 + 1) - 0.5) * sp * Math.sqrt(n) * 1.6, -hash(i * 3 + 2) * sp * Math.sqrt(n) * 1.4],
};
/** position + heading at arc length s along a polyline path [[x,z],...] (clamped at the ends, extrapolated along the last segment) */
export const pathAt = (path, s) => {
  let acc = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= acc + L || i === path.length - 2) { const t = (s - acc) / (L || 1); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, heading: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
    acc += L;
  }
  return { x: path[0][0], z: path[0][1], heading: 0 };
};
/** A formation marching. spec = { n, origin:[x,z] | path:[[x,z],..], heading, speed (m/s), formation, spacing, gait, carry, outfit (key | [keys]), mood, sync, seed, y, startDist, expr, arms }
 *  t = seconds. sync:false gives every agent its own step phase / length (real units are never in perfect lockstep); sync:true = parade. */
export const squad = (spec, t) => {
  const n = spec.n || 8, sp = spec.spacing || 1.5, travelled = (spec.startDist || 0) + (spec.speed || 0) * t, out = [], seed = spec.seed || 1;
  const outfits = [].concat(spec.outfit || 'soldier'), form = FORMATION[spec.formation || 'column'];
  for (let i = 0; i < n; i++) {
    const [right, back] = form(i, n, sp), s0 = travelled + back + (hash(seed + i * 5) - 0.5) * (spec.sync ? 0 : sp * 0.5);
    let x, z, h;
    if (spec.path) { const p = pathAt(spec.path, Math.max(0, s0)), q = pathAt(spec.path, Math.max(0, s0) + 0.5); x = p.x + Math.cos(p.heading) * -right; z = p.z + Math.sin(p.heading) * right; h = p.heading; void q; }
    else { h = spec.heading || 0; const F = [Math.sin(h), Math.cos(h)], R = [-Math.cos(h), Math.sin(h)]; x = spec.origin[0] + F[0] * (travelled + back) + R[0] * right; z = spec.origin[1] + F[1] * (travelled + back) + R[1] * right; }
    out.push({
      pos: [x, spec.y || 0, z], heading: h + (spec.sync ? 0 : (hash(seed + i * 9) - 0.5) * 0.12), gait: spec.gait || 'walk', dist: Math.max(0, s0) + (spec.sync ? 0 : hash(seed + i * 13) * 1.2),
      outfit: outfits[Math.floor(hash(seed + i * 3) * outfits.length) % outfits.length], seed: seed * 31 + i, carry: spec.carry, mood: spec.mood, expr: spec.expr, arms: spec.arms,
      stepMul: spec.sync ? 1 : 0.94 + hash(seed + i * 17) * 0.12, s: (spec.s || 1) * (spec.sync ? 1 : 0.96 + hash(seed + i * 23) * 0.08),
    });
  }
  return out;
};

export function createCrowd(K, opts = {}) {
  const { T, scene } = K, cols = opts.cols ?? 8, rows = opts.rows ?? 8, cw = opts.cw ?? 240, ch = opts.ch ?? 400, W = cols * cw, H = rows * ch;
  const cnv = document.createElement('canvas'); cnv.width = W; cnv.height = H; const g = cnv.getContext('2d');
  const tex = new THREE.CanvasTexture(cnv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
  const nd = K.ND.cardNd(tex), depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  const slots = [], chars = new Map(), max = cols * rows;
  const slot = (i) => {
    if (slots[i]) return slots[i];
    const geo = K.cardGeo.clone(), m = new THREE.Mesh(geo, mat); m.userData.nd = nd; m.castShadow = true; m.customDepthMaterial = depthMat; m.visible = false;
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: K.blobTex, transparent: true, depthWrite: false, fog: true }));
    blob.rotation.x = -Math.PI / 2; blob.userData.ndSkip = true; blob.renderOrder = 1; blob.visible = false; scene.add(m); scene.add(blob);
    return (slots[i] = { m, geo, blob });
  };
  const charOf = (a) => { const k = (a.outfit || 'casual') + '|' + (a.seed || 1) + '|' + (a.build || 'adult'); let c = chars.get(k); if (!c) { c = T.makeChar(a.outfit || 'casual', a.seed || 1, a.build || 'adult'); chars.set(k, c); } return c; };
  const genOf = (a) => {
    if (a.gen) return a.gen;
    if (a.gait === 'sit') return { kind: 'sit', style: a.style || 'upright' };
    if (!a.gait || a.gait === 'stand') return { kind: 'stand', weight: 0.35 + 0.3 * hash((a.seed || 1) * 7) };
    return { kind: 'gait', gait: a.gait, mood: a.mood, stepMul: a.stepMul, phase: a.phase ?? T.gaitPhase(a.gait, a.dist || 0, a.mood, a.stepMul || 1) };
  };
  return {
    update(list, ctx) {
      const n = Math.min(list.length, max); g.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = 0; i < n; i++) {
        const a = list[i], sl = slot(i), cx = (i % cols) * cw, cy = Math.floor(i / cols) * ch, s = a.s || 1;
        g.save(); g.beginPath(); g.rect(cx, cy, cw, ch); g.clip(); g.clearRect(cx, cy, cw, ch); g.translate(cx, cy); g.scale(cw / 600, ch / 1000);
        const F = T.figure(charOf(a), { pos: a.pos, heading: a.heading || 0, s, t: ctx.f / 30 + (a.seed || 0) * 0.37, gen: genOf(a), carry: a.carry, arms: a.arms, expr: a.expr || 'neutral', look: a.look, lookAmt: a.lookAmt }, ctx);
        T.drawFigure(new T.Pen(g), F); g.restore();
        const uv = sl.geo.attributes.uv, u0 = cx / W, u1 = (cx + cw) / W, v1 = 1 - cy / H, v0 = 1 - (cy + ch) / H;
        uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0); uv.needsUpdate = true;
        sl.m.visible = true; sl.m.position.set(a.pos[0], a.pos[1], a.pos[2]); sl.m.scale.set(s, s, s);
        sl.m.rotation.set(0, Math.atan2(ctx.camera.position.x - a.pos[0], ctx.camera.position.z - a.pos[2]), 0);
        sl.blob.visible = a.blob !== false; sl.blob.position.set(a.pos[0], a.pos[1] + 0.02, a.pos[2]); sl.blob.scale.set(0.95 * s, 0.6 * s, 1);
      }
      for (let i = n; i < slots.length; i++) { slots[i].m.visible = slots[i].blob.visible = false; }
      tex.needsUpdate = n > 0;
    },
    max,
  };
}
