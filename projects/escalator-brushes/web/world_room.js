// ======================================================================================
// world_room.js — MODERN INTERIORS (café, living room, office, bedroom, dining). Used standalone (WORLD = 'room') or inside the city
// (world_city builds a café behind its storefront). Real-world furniture sizes in metres. CHAIRS ALWAYS FACE THEIR TABLE.
//
// const room = buildRoom(K, { kind:'cafe', x, z, w, d, h, yaw, front:true, seed })     (local +z = the open / window side)
// room.seats  -> { id:'T1a', pos:[x,0,z] (ground point under the pelvis), heading (rad, facing the table), table:'T1' }
// room.tables -> { id:'T1', pos:[x,y,z] (centre of the top), r, top }       room.world(lx,lz) -> [x,z] world   room.floorY
// Use a seat for a sitting character:  T.actorOf(C, { pos: seat.pos, heading: seat.heading, gen:{kind:'sit', style:'upright'}, ... }, ctx)
// ======================================================================================
import * as THREE from './lib/three.module.js';
export const SEAT_H = 0.42, TABLE_H = 0.74;
const R3 = (k) => (k % 1 + 1) % 1;

export function buildRoom(K, spec = {}) {
  const { toon, texM, PC } = K, kind = spec.kind || 'living', w = spec.w || 6, d = spec.d || 5, h = spec.h || 3.0, yaw = spec.yaw || 0, seed = spec.seed || 3;
  const g = new THREE.Group(); g.position.set(spec.x || 0, spec.y || 0, spec.z || 0); g.rotation.y = yaw; (spec.parent || K.world).add(g);
  const mc = new Map(), mat = (c) => mc.get(c) || (mc.set(c, toon({ color: c })), mc.get(c));
  const rnd = K.rng(seed);
  const add = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
  const bx = (W, H, D, x, y, z, c, o = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), typeof c === 'string' ? mat(c) : c); m.position.set(x, y + H / 2, z); if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx; return add(m, o.cast !== false); };
  const cy = (r, H, x, y, z, c, seg = 20, r2) => add(new THREE.Mesh(new THREE.CylinderGeometry(r2 ?? r, r, H, seg), typeof c === 'string' ? mat(c) : c)).translateX(x).translateY(y + H / 2).translateZ(z);
  const sph = (r, x, y, z, c, o = {}) => { const m = add(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), typeof c === 'string' ? mat(c) : c)); m.position.set(x, y, z); if (o.sy) m.scale.y = o.sy; return m; };
  const wy = (lx, lz) => [(spec.x || 0) + lx * Math.cos(yaw) + lz * Math.sin(yaw), (spec.z || 0) - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
  const out = { group: g, kind, seats: [], tables: [], floorY: spec.y || 0, world: wy, w, d, h, yaw, items: {} };
  const wallCol = spec.wall || { cafe: '#efe3cf', living: '#e8e2d6', office: '#eceeef', bedroom: '#dfe6ee', dining: '#f0e6d2' }[kind] || '#eee';
  const floorTex = { cafe: () => PC.parquet(seed, 30), living: () => PC.parquet(seed + 1, 34), office: () => PC.carpet(seed, '#8895a8'), bedroom: () => PC.carpet(seed, '#b7a99a'), dining: () => PC.floorTiles(seed, '#ece7dc', '#c9c0ae') }[kind]();
  const wallMat = texM(PC.paintWall(wallCol, seed), w / 2, h / 2);

  // ---- shell: floor, ceiling, walls (with window openings), skirting
  add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), texM(floorTex, w / 2, d / 2))).position.set(0, -0.06, 0);
  const ceil = bx(w, 0.1, d, 0, h, 0, '#f6f4ee', { cast: spec.ceilShadow ?? false });
  const glass = (W, H, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: '#cfe8f5', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry; m.userData.ndSkip = true; g.add(m); return m; };
  const wall = (axis, fixed, a0, a1, opens = [], col = wallMat) => {            // axis 'x': runs along x at z=fixed; 'z': along z at x=fixed
    const T = 0.16, put = (s0, s1, y0, y1) => { if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return; const L = s1 - s0, c = (s0 + s1) / 2; if (axis === 'x') bx(L, y1 - y0, T, c, y0, fixed, col); else bx(T, y1 - y0, L, fixed, y0, c, col); };
    let cur = a0; opens.slice().sort((p, q) => p.a0 - q.a0).forEach((o) => { put(cur, o.a0, 0, h); put(o.a0, o.a1, 0, o.y0); put(o.a0, o.a1, o.y1, h); cur = o.a1;
      const mid = (o.a0 + o.a1) / 2, W = o.a1 - o.a0, H = o.y1 - o.y0, yc = (o.y0 + o.y1) / 2;
      if (!o.open) { if (axis === 'x') glass(W, H, mid, yc, fixed); else glass(W, H, fixed, yc, mid, Math.PI / 2); }
      if (!o.noFrame) { const f = '#f4f2ec'; if (axis === 'x') { bx(W + 0.1, 0.06, 0.2, mid, o.y1, fixed, f); bx(W + 0.1, 0.06, 0.2, mid, o.y0 - 0.06, fixed, f); bx(0.06, H, 0.2, o.a0, o.y0, fixed, f); bx(0.06, H, 0.2, o.a1 - 0.06, o.y0, fixed, f); bx(0.04, H, 0.12, mid, o.y0, fixed, f); } else { bx(0.2, 0.06, W + 0.1, fixed, o.y1, mid, f); bx(0.2, 0.06, W + 0.1, fixed, o.y0 - 0.06, mid, f); bx(0.2, H, 0.06, fixed, o.y0, o.a0, f); bx(0.2, H, 0.06, fixed, o.y0, o.a1 - 0.06, f); } }
    }); put(cur, a1, 0, h);
  };
  const winY0 = kind === 'cafe' ? 0.05 : 0.95, winY1 = kind === 'cafe' ? 2.55 : 2.35;
  const sideWins = (kind === 'office' ? [{ a0: -d / 2 + 0.6, a1: d / 2 - 0.6, y0: 0.9, y1: 2.4 }] : (kind === 'cafe' ? [] : [{ a0: -0.9, a1: 0.9, y0: 0.95, y1: 2.3 }]));
  wall('x', -d / 2, -w / 2, w / 2, kind === 'living' || kind === 'bedroom' || kind === 'dining' ? [{ a0: w / 2 - 2.4, a1: w / 2 - 0.6, y0: 0.0, y1: 2.1, open: true, noFrame: false }] : []);   // back wall (+ a door opening)
  wall('z', -w / 2, -d / 2, d / 2, kind === 'cafe' ? [] : sideWins); wall('z', w / 2, -d / 2, d / 2, kind === 'office' ? sideWins : (kind === 'cafe' ? [] : sideWins));
  const frontOpen = spec.front !== false;                                         // local +z side: floor-to-ceiling glass shopfront (cafe) or a window wall
  if (frontOpen) wall('x', d / 2, -w / 2, w / 2, kind === 'cafe' ? [{ a0: -w / 2 + 0.3, a1: -0.7, y0: 0.05, y1: 2.6 }, { a0: -0.7, a1: 0.5, y0: 0, y1: 2.35, open: true }, { a0: 0.5, a1: w / 2 - 0.3, y0: 0.05, y1: 2.6 }] : [{ a0: -w / 2 + 0.7, a1: w / 2 - 0.7, y0: 0.9, y1: 2.4 }], wallMat);
  else wall('x', d / 2, -w / 2, w / 2, [], wallMat);
  for (const [axis, fx, a0, a1] of [['x', -d / 2 + 0.09, -w / 2, w / 2], ['z', -w / 2 + 0.09, -d / 2, d / 2], ['z', w / 2 - 0.09, -d / 2, d / 2]]) { const L = a1 - a0, c = (a0 + a1) / 2; if (axis === 'x') bx(L, 0.1, 0.04, c, 0, fx, '#faf8f2'); else bx(0.04, 0.1, L, fx, 0, c, '#faf8f2'); }
  // window view backdrop (standalone rooms, behind the glass)
  if (spec.view) { const vt = texM(PC.windowView(seed, spec.tod || 'day')); const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 3, 12), new THREE.MeshBasicMaterial({ map: vt.map, fog: false })); m.map = vt.map; m.position.set(0, 4, -d / 2 - 14); m.userData.sky = false; g.add(m); }

  // ---- reusable furniture
  const WOOD = '#9a6b3f', DWOOD = '#6b4426', METAL = '#2c2f34', WHITE = '#f4f2ee', FAB = ['#4f7cac', '#b8504a', '#6e8f6a', '#d9a441', '#7c6aa6'];
  const chair = (lx, lz, face, o = {}) => {                                       // front of the chair looks along (sin face, cos face): pass the angle TOWARD the table
    const c = new THREE.Group(); c.position.set(lx, 0, lz); c.rotation.y = face; g.add(c);
    const col = mat(o.color || FAB[(rnd() * FAB.length) | 0]), leg = mat(o.leg || METAL), parts = [];
    const pb = (W, H, D, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), m); b.position.set(x, y + H / 2, z); b.castShadow = b.receiveShadow = true; c.add(b); return b; };
    pb(0.42, 0.045, 0.42, 0, SEAT_H - 0.045, 0, col);                                  // seat (top at 0.42)
    for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) pb(0.03, SEAT_H - 0.045, 0.03, x, 0, z, leg);
    pb(0.42, 0.42, 0.035, 0, SEAT_H, -0.2, col);                                       // backrest at the BACK (-z local), i.e. away from the table
    pb(0.36, 0.03, 0.03, 0, SEAT_H + 0.44, -0.2, leg);
    return c;
  };
  const roundTable = (id, lx, lz, r = 0.36, top = TABLE_H, o = {}) => {
    cy(r, 0.035, lx, top - 0.035, lz, o.color || WOOD, 28); cy(0.035, top - 0.05, lx, 0, lz, METAL, 12); cy(0.2, 0.025, lx, 0, lz, METAL, 20);
    const [wx, wz] = wy(lx, lz); out.tables.push({ id, pos: [wx, (spec.y || 0) + top, wz], r, top, local: [lx, lz] });
    return { lx, lz, r };
  };
  const seatAt = (tid, lx, lz, r, ang, sid, o = {}) => {                              // chair on the circle around the table, facing the table centre
    const cx = lx + Math.sin(ang) * (r + 0.14), cz = lz + Math.cos(ang) * (r + 0.14), face = Math.atan2(lx - cx, lz - cz);
    chair(cx, cz, face, o); const [wx, wz] = wy(cx, cz); out.seats.push({ id: sid, pos: [wx, spec.y || 0, wz], heading: face + yaw, table: tid, local: [cx, cz] });
  };
  const sofa = (lx, lz, face, len = 2.0, col = '#5f7f9a') => { const s = new THREE.Group(); s.position.set(lx, 0, lz); s.rotation.y = face; g.add(s); const pb = (W, H, D, x, y, z, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), mat(c)); b.position.set(x, y + H / 2, z); b.castShadow = b.receiveShadow = true; s.add(b); };
    pb(len, 0.3, 0.9, 0, 0.08, 0, col); pb(len, 0.45, 0.2, 0, 0.38, -0.38, col); pb(0.2, 0.3, 0.9, -len / 2 + 0.1, 0.3, 0, col); pb(0.2, 0.3, 0.9, len / 2 - 0.1, 0.3, 0, col); pb(len - 0.4, 0.12, 0.62, 0, 0.38, 0.1, '#6f92ad'); for (const sx of [-1, 1]) pb(0.06, 0.08, 0.06, sx * (len / 2 - 0.15), 0, 0.35, DWOOD); };
  const plant = (lx, lz, hgt = 1.1) => { cy(0.16, 0.32, lx, 0, lz, '#c4673e', 14, 0.12); for (let i = 0; i < 6; i++) sph(0.17 + rnd() * 0.08, lx + (rnd() - 0.5) * 0.28, 0.45 + hgt * (0.2 + 0.75 * rnd()), lz + (rnd() - 0.5) * 0.28, ['#3d7d44', '#4f9650', '#2f6a3b'][i % 3]); cy(0.015, hgt * 0.5, lx, 0.3, lz, '#5a3b22', 6); };
  const lampFloor = (lx, lz) => { cy(0.14, 0.03, lx, 0, lz, METAL, 14); cy(0.015, 1.5, lx, 0.03, lz, METAL, 8); cy(0.2, 0.26, lx, 1.5, lz, '#f6e6b8', 16, 0.13); };
  const pic = (lx, ly, lz, ry, W = 0.7, H = 0.9, sd = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: texM(PC.poster(sd)).map })); m.position.set(lx, ly, lz); m.rotation.y = ry; g.add(m); const fr = bx(W + 0.06, H + 0.06, 0.03, lx, ly - H / 2 - 0.03, lz, DWOOD, { ry }); fr.position.set(lx + Math.sin(ry) * -0.012, ly, lz + Math.cos(ry) * -0.012); return m; };
  const clock = (lx, ly, lz, ry) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), new THREE.MeshBasicMaterial({ map: texM(PC.clockFace()).map })); m.position.set(lx, ly, lz); m.rotation.y = ry; g.add(m); const b = cy(0.215, 0.03, lx, ly - 0.215, lz, '#2a2a2a', 28); b.rotation.x = Math.PI / 2; b.position.set(lx, ly, lz - Math.cos(ry) * 0.016); };
  const ac = (lx, ly, lz) => { const a = bx(0.95, 0.28, 0.2, lx, ly, lz, '#f3f3f1'); bx(0.8, 0.03, 0.01, lx, ly + 0.05, lz + 0.1, '#bfc6cc'); return a; };
  const monitor = (lx, ly, lz, ry = 0) => { const m = bx(0.55, 0.32, 0.03, lx, ly + 0.14, lz, '#15171a', { ry }); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.28), new THREE.MeshBasicMaterial({ map: texM(PC.screen(seed + lx * 3, true)).map })); s.position.set(lx + Math.sin(ry) * 0.017, ly + 0.3, lz + Math.cos(ry) * 0.017); s.rotation.y = ry; g.add(s); bx(0.05, 0.14, 0.05, lx, ly, lz - 0.02, '#15171a'); bx(0.2, 0.015, 0.14, lx, ly, lz, '#15171a'); };
  const pendant = (lx, lz, col = '#e9b44c') => { cy(0.006, h - 2.0, lx, 2.0, lz, METAL, 5); const s = cy(0.2, 0.18, lx, 1.84, lz, col, 20, 0.06); s.userData.glow = true; sph(0.06, lx, 1.84, lz, '#fff6d8'); };
  const shelf = (lx, lz, face, W = 1.6, Hh = 1.9, tiers = 4) => { const s = new THREE.Group(); s.position.set(lx, 0, lz); s.rotation.y = face; g.add(s); const pb = (Wd, H, D, x, y, z, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(Wd, H, D), typeof c === 'string' ? mat(c) : c); b.position.set(x, y + H / 2, z); b.castShadow = b.receiveShadow = true; s.add(b); };
    pb(0.04, Hh, 0.32, -W / 2, 0, 0, WOOD); pb(0.04, Hh, 0.32, W / 2, 0, 0, WOOD); pb(W, Hh, 0.02, 0, 0, -0.15, DWOOD); for (let i = 0; i <= tiers; i++) pb(W, 0.03, 0.32, 0, i * (Hh - 0.03) / tiers, 0, WOOD);
    for (let i = 0; i < tiers; i++) { let x = -W / 2 + 0.07; while (x < W / 2 - 0.12) { const bw = 0.03 + rnd() * 0.04, bh = 0.18 + rnd() * 0.12; pb(bw, bh, 0.22, x + bw / 2, i * (Hh - 0.03) / tiers + 0.03, 0, ['#a33a2f', '#2f5d8a', '#d9a441', '#4f7d4a', '#7a5aa6', '#e9e4d6'][(rnd() * 6) | 0]); x += bw + 0.005; } } };
  const door = (lx, lz, ry) => { const dm = bx(0.9, 2.05, 0.05, lx, 0, lz, '#c9a779', { ry }); bx(0.05, 0.1, 0.09, lx + Math.cos(ry) * 0.38, 1.0, lz - Math.sin(ry) * 0.38, '#cfa94a', { ry }); return dm; };

  // ---- layouts
  if (kind === 'cafe') {
    const rows = Math.max(1, Math.floor((w - 1.2) / 1.9)), tz = d * 0.12, nTab = Math.min(rows, spec.tables || 3);
    for (let i = 0; i < nTab; i++) { const lx = -w / 2 + 1.3 + i * 1.9, lz = i % 2 ? tz + 0.45 : tz - 0.15, T = roundTable('T' + (i + 1), lx, lz, 0.36);
      seatAt('T' + (i + 1), lx, lz, T.r, Math.PI / 2, 'T' + (i + 1) + 'a'); seatAt('T' + (i + 1), lx, lz, T.r, -Math.PI / 2, 'T' + (i + 1) + 'b'); }
    // counter + espresso machine along the back wall, shelves, menu, pendant lamps, plants
    bx(Math.min(w - 1.6, 4.2), 1.0, 0.6, -0.5, 0, -d / 2 + 0.65, '#d9d1c0'); bx(Math.min(w - 1.5, 4.3), 0.06, 0.7, -0.5, 1.0, -d / 2 + 0.65, '#3a2a1c');
    bx(0.5, 0.45, 0.4, -1.2, 1.06, -d / 2 + 0.62, '#b9bec5'); bx(0.4, 0.08, 0.3, -1.2, 1.5, -d / 2 + 0.62, '#8a8f96'); for (let i = 0; i < 3; i++) cy(0.05, 0.08, 0.2 + i * 0.28, 1.06, -d / 2 + 0.6, '#f4efe6', 12);
    shelf(w / 2 - 1.0, -d / 2 + 0.3, 0, 1.4, 2.0, 4); bx(0.6, 0.9, 0.6, w / 2 - 0.6, 0, d / 2 - 0.7, '#cfd6dc'); plant(-w / 2 + 0.5, d / 2 - 0.5, 1.4); plant(w / 2 - 0.45, -d / 2 + 1.7, 1.0);
    const mb = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), new THREE.MeshBasicMaterial({ map: texM(PC.menuBoard()).map })); mb.position.set(-w / 2 + 1.3, 1.7, -d / 2 + 0.1); g.add(mb);
    for (let i = 0; i < nTab; i++) pendant(-w / 2 + 1.3 + i * 1.9, i % 2 ? tz + 0.45 : tz - 0.15); clock(w / 2 - 2.2, 2.3, -d / 2 + 0.1, 0); pic(-w / 2 + 0.1, 1.9, -0.6, Math.PI / 2, 0.8, 1.0, 3); ac(w / 2 - 1.6, 2.5, -d / 2 + 0.2);
  } else if (kind === 'living') {
    bx(3.0, 0.03, 2.2, 0, 0, d * 0.05, '#c9b79c', { cast: false });                           // rug
    sofa(0, -d / 2 + 1.0, 0, 2.1); sofa(-w / 2 + 1.0, d * 0.05, Math.PI / 2, 1.7, '#b3745a');
    bx(1.1, 0.04, 0.6, 0, 0.4, d * 0.05, '#a97c50'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(0.04, 0.4, 0.04, sx * 0.5, 0, d * 0.05 + sz * 0.25, METAL);
    bx(1.8, 0.5, 0.42, w / 2 - 0.6, 0, 0.2, '#6b4426', { ry: Math.PI / 2 }); const tv = bx(0.1, 0.75, 1.3, w / 2 - 0.35, 0.95, 0.2, '#101215'); const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.68), new THREE.MeshBasicMaterial({ map: texM(PC.screen(seed)).map })); sc.position.set(w / 2 - 0.405, 1.32, 0.2); sc.rotation.y = -Math.PI / 2; g.add(sc);
    shelf(-w / 2 + 0.25, -d / 2 + 1.6, Math.PI / 2, 1.5, 2.0, 4); lampFloor(w / 2 - 0.6, -d / 2 + 0.6); plant(-w / 2 + 0.5, d / 2 - 0.6, 1.3); pic(0.6, 1.7, -d / 2 + 0.1, 0, 0.9, 0.7, 5); clock(-0.9, 2.1, -d / 2 + 0.1, 0); ac(-w / 2 + 0.1, 2.4, -1.4).rotation.y = Math.PI / 2;
    cy(0.22, 0.04, -1.6, 0.0, -d / 2 + 0.9, '#6b5b95', 20); bx(0.5, 0.5, 0.5, 1.2, 0, -d / 2 + 0.5, '#9a6b3f'); door(w / 2 - 1.5, -d / 2 + 0.05, 0).rotation.y = 0;
  } else if (kind === 'office') {
    for (let i = 0; i < 4; i++) { const lx = -w / 2 + 1.2 + (i % 2) * 2.6, lz = -d / 2 + 1.2 + Math.floor(i / 2) * 2.2; bx(1.5, 0.04, 0.75, lx, 0.72, lz, '#d9d3c4'); bx(0.04, 0.72, 0.7, lx - 0.7, 0, lz, METAL); bx(0.04, 0.72, 0.7, lx + 0.7, 0, lz, METAL); monitor(lx, 0.76, lz - 0.15, 0);
      bx(0.4, 0.015, 0.13, lx, 0.76, lz + 0.18, '#2a2d31'); const ch = chair(lx, lz + 0.62, Math.PI, { color: '#3a4350' }); const [wx, wz] = wy(lx, lz + 0.62); out.seats.push({ id: 'D' + (i + 1), pos: [wx, spec.y || 0, wz], heading: Math.PI + yaw, table: 'D' + (i + 1), local: [lx, lz + 0.62] }); out.tables.push({ id: 'D' + (i + 1), pos: [wy(lx, lz)[0], (spec.y || 0) + 0.74, wy(lx, lz)[1]], r: 0.6, top: 0.74, local: [lx, lz] }); }
    bx(2.0, 1.0, 0.05, 0, 1.0, -d / 2 + 0.1, '#f6f6f4'); bx(2.1, 0.05, 0.07, 0, 0.98, -d / 2 + 0.1, '#888'); plant(w / 2 - 0.5, -d / 2 + 0.5, 1.3); cy(0.16, 1.0, w / 2 - 0.7, 0, d / 2 - 0.7, '#cfe3f0', 16); shelf(w / 2 - 0.25, 0, -Math.PI / 2, 1.8, 1.9, 4); clock(2.0, 2.3, -d / 2 + 0.1, 0);
    for (let i = 0; i < 3; i++) bx(1.2, 0.04, 0.2, -w / 2 + 0.6 + i * 2.2, h - 0.04, 0, '#fffdf4', { cast: false });
  } else if (kind === 'bedroom') {
    bx(1.6, 0.35, 2.1, 0, 0, -d / 2 + 1.3, '#8a6a4a'); bx(1.5, 0.22, 2.0, 0, 0.35, -d / 2 + 1.3, '#e8e4ee'); bx(1.6, 0.9, 0.1, 0, 0, -d / 2 + 0.2, '#6b4426'); bx(0.6, 0.12, 0.4, -0.4, 0.57, -d / 2 + 0.55, '#fff'); bx(0.6, 0.12, 0.4, 0.4, 0.57, -d / 2 + 0.55, '#fff'); bx(1.5, 0.14, 1.2, 0, 0.57, -d / 2 + 1.9, '#5f7f9a');
    bx(0.5, 0.5, 0.45, -1.2, 0, -d / 2 + 0.4, '#9a6b3f'); lampFloor(1.3, -d / 2 + 0.4); bx(1.6, 2.1, 0.6, w / 2 - 1.0, 0, d / 2 - 0.5, '#d9d3c4'); plant(-w / 2 + 0.5, d / 2 - 0.5, 1.2); pic(0, 1.7, -d / 2 + 0.1, 0, 1.0, 0.7, 8); clock(-1.8, 2.0, -d / 2 + 0.1, 0);
  } else if (kind === 'dining') {
    const T = roundTable('T1', 0, 0.2, 0.55, 0.75, { color: '#b98d56' }); for (let i = 0; i < 4; i++) seatAt('T1', 0, 0.2, T.r, i * Math.PI / 2 + Math.PI / 4, 'T1' + 'abcd'[i]);
    bx(3.2, 0.9, 0.6, 0, 0, -d / 2 + 0.4, '#d9d1c0'); bx(3.3, 0.05, 0.65, 0, 0.9, -d / 2 + 0.4, '#3a3a3e'); bx(0.7, 1.8, 0.7, w / 2 - 0.5, 0, -d / 2 + 0.5, '#cfd6dc'); shelf(-w / 2 + 0.2, -d / 2 + 1.3, Math.PI / 2, 1.2, 1.2, 3); pendant(0, 0.2, '#e6e0d0'); clock(1.5, 2.2, -d / 2 + 0.1, 0); plant(-w / 2 + 0.5, d / 2 - 0.5, 1.2);
  }

  // ---- modern livelihood details: wall outlets, light switches, wastebasket, coat stand, curtains
  const outlet = (lx, ly, lz, ry = 0) => {
    bx(0.08, 0.12, 0.015, lx, ly, lz, WHITE, { ry });
    bx(0.03, 0.02, 0.018, lx, ly + 0.03, lz, '#3a3d42', { ry });
  };
  const wasteBin = (lx, lz) => { cy(0.14, 0.32, lx, 0, lz, '#3a3f46', 14, 0.11); };
  const coatStand = (lx, lz) => {
    cy(0.16, 0.03, lx, 0, lz, METAL, 14); cy(0.02, 1.65, lx, 0.03, lz, DWOOD, 8);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; bx(0.16, 0.025, 0.025, lx + Math.cos(a) * 0.08, 1.55, lz + Math.sin(a) * 0.08, METAL, { ry: -a }); }
  };
  // Power outlets & light switch on back/side walls
  outlet(-w * 0.25, 0.35, -d / 2 + 0.09, 0); outlet(w * 0.28, 0.35, -d / 2 + 0.09, 0);
  bx(0.08, 0.12, 0.018, w / 2 - 0.8, 1.22, -d / 2 + 0.09, WHITE); // light switch
  wasteBin(w / 2 - 0.45, -d / 2 + 0.45);
  if (kind === 'cafe' || kind === 'office' || kind === 'living') coatStand(-w / 2 + 0.45, -d / 2 + 0.45);
  if (kind === 'cafe') {
    // subtle napkin holder on non-hero tables (T2+) so T1 stays clear for hero props
    for (let i = 1; i < out.tables.length; i++) { const [lx, lz] = out.tables[i].local; bx(0.12, 0.09, 0.06, lx + 0.12, TABLE_H, lz, '#d8d2c6'); cy(0.035, 0.07, lx - 0.12, TABLE_H, lz, WHITE, 12); }
  }

  // ceiling light (interior fill) — toon materials respond to point lights
  const lights = [];
  const nL = w > 7 ? 2 : 1; for (let i = 0; i < nL; i++) { const L = new THREE.PointLight('#fff1d6', spec.lightI ?? 14, Math.max(w, d) * 1.6, 1.6); L.position.set((i - (nL - 1) / 2) * w * 0.45, h - 0.35, 0); g.add(L); lights.push(L); }
  out.lights = lights; out.ceiling = ceil;
  return out;
}

// ---- standalone world: WORLD = 'room'  (WORLD_OPTS.room = { kind:'living', w, d, h, view:true })
export default function build(K, opts = {}) {
  const room = buildRoom(K, { kind: 'living', w: 7, d: 6, h: 3, view: true, ...opts, x: 0, z: 0, yaw: 0 });
  K.room = room; K.rooms = [room];
  return { ground: 0, room, update() {} };
}
