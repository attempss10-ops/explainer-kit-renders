// ======================================================================================
// world_city.js — THE DEFAULT WORLD: a modern city / town. Always present unless the story says otherwise (WORLD = 'room' / 'bridge').
// Main street along X (4 lanes: z = ±1.5 inner, ±4.5 outer; eastbound = +x), two cross streets, sidewalks, mixed building styles with
// shops + signs, a walk-in café (interior from world_room.js; chairs face tables), trees, lamps, benches, bus stop, hydrants, traffic lights,
// billboards, MOVING CARS (sedan / hatch / SUV / taxi / bus), a distant skyline, and ambient pedestrians (crowd).
//
// opts: { seed, length, cafe:{ x, w, side:'south'|'north' } | false, traffic:14, walkers:24, crossStreets:[34,-52] }
// returns { ground:0, update(state,f,cam), crowd(state,f,ctx), cafe (room), roadZ, sidewalkZ, lanes, LEN }
//   state (from story worldAt): { traffic: 1 (0 = empty street), speed: 1, signalsT }
// Street lines: south sidewalk z ≈ 6..10.5 (buildings behind, z > 10.5), north sidewalk z ≈ -10.5..-6.  Camera usually y 1.5–6.
// ======================================================================================
import * as THREE from './lib/three.module.js';
import { buildRoom } from './world_room.js';

const SHOPS = [['PHARMACY', '#2f9e6b'], ['BANK', '#1f4e8c'], ['BOOKS', '#8a4f2a'], ['MARKET', '#c8442f'], ['PIZZA', '#d8872a'], ['HOTEL', '#5a3b7a'], ['PHONES', '#2a7fb8'], ['BAKERY', '#c97a8a'],
  ['GYM', '#3a3f48'], ['SALON', '#b84a8f'], ['OPTIC', '#2a8a8a'], ['LAUNDRY', '#4a78c8'], ['BURGERS', '#c23b2a'], ['TAILOR', '#6b5a3a'], ['FLOWERS', '#4f9a4a'], ['CINEMA', '#7a2a3a']];
const TINT = { glass: ['#ffffff', '#e8f4ff', '#dff2ee'], brick: ['#ffffff', '#ffe9dd', '#f3d9cf'], concrete: ['#ffffff', '#f4efe4', '#e6f0f0'], modern: ['#ffffff', '#f2f6ff'], apt: ['#fff1dd', '#e4f1e8', '#f7e3ea', '#e5e8f7', '#fdf3c8'], tower: ['#ffffff', '#cfe0f5'] };
const KINDS = ['apt', 'brick', 'concrete', 'modern', 'glass', 'apt', 'brick'];
const CAR_COLORS = ['#c8442f', '#2f5d8a', '#e9e6df', '#2a2d33', '#d9d4c4', '#3d7a52', '#c9a24a', '#7a8794', '#a33a5a', '#f2efe6'];
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a, n) => ((a % n) + n) % n;

export default function build(K, opts = {}) {
  const { toon, texM, PC, rng, THREE: _T } = K, R = rng(opts.seed ?? 7), LEN = opts.length || 220, HALF = LEN / 2, CROSS = opts.crossStreets || [34, -52];
  const root = new THREE.Group(); K.world.add(root);
  const mesh = (g, m, x, y, z, o = {}) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); e.receiveShadow = true; e.castShadow = o.cast ?? false; if (o.rx) e.rotation.x = o.rx; if (o.ry) e.rotation.y = o.ry; root.add(e); return e; };
  const PLAIN = K.batch(toon({ color: '#ffffff' })), FAC = {}, SKYL = K.batch(toon({ map: K.P.tex(PC.facade('tower', 3)), color: '#fff' }));
  const fac = (kind) => FAC[kind] || (FAC[kind] = K.batch(toon({ map: K.P.tex(PC.facade(kind, kind.length * 3)), color: '#ffffff' })));
  const cyl = (r, h, seg = 12) => new THREE.CylinderGeometry(r, r, h, seg), sphereG = (r) => new THREE.SphereGeometry(r, 12, 9);

  // ---------------------------------------------------------------- ground, roads, sidewalks, markings
  const gnd = mesh(new THREE.PlaneGeometry(2200, 2200), toon({ color: '#aab0b5' }), 0, -0.08, 0); gnd.rotation.x = -Math.PI / 2;
  const roadMat = texM(PC.asphalt(1), LEN / 8, 12 / 8), swMat = texM(PC.pavers(2), LEN / 4, 4.5 / 4);
  mesh(new THREE.BoxGeometry(LEN, 0.1, 12), roadMat, 0, -0.05, 0);
  const xs = [-HALF, ...CROSS.slice().sort((a, b) => a - b).flatMap((c) => [c - 5, c + 5]), HALF];
  for (let i = 0; i < xs.length; i += 2) { const a = xs[i], b = xs[i + 1], L = b - a, c = (a + b) / 2; for (const s of [-1, 1]) { const m = mesh(new THREE.BoxGeometry(L, 0.16, 4.5), texM(PC.pavers(2 + i, 40), L / 4, 4.5 / 4), c, 0.07, s * 8.25); m.receiveShadow = true; PLAIN.box(L, 0.17, 0.16, c, 0.075, s * 6.08, { color: '#c9c6bd' }); } }
  for (const xc of CROSS) {
    mesh(new THREE.BoxGeometry(10, 0.1, 150), texM(PC.asphalt(5), 10 / 8, 150 / 8), xc, -0.04, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const L = 70, m = mesh(new THREE.BoxGeometry(4.5, 0.16, L), texM(PC.pavers(9, 40), 4.5 / 4, L / 4), xc + sx * 7.25, 0.07, sz * (10.5 + L / 2)); void m; }
  }
  // lane paint
  const WHT = '#f1efe6', YEL = '#e6b422';
  for (const dz of [-0.14, 0.14]) PLAIN.box(LEN, 0.012, 0.1, 0, 0.012, dz, { color: YEL });
  for (const z of [-3, 3]) for (let x = -HALF + 2; x < HALF - 3; x += 6) if (!CROSS.some((c) => Math.abs(x - c) < 12)) PLAIN.box(2.4, 0.012, 0.12, x + 1.2, 0.012, z, { color: WHT });
  for (const xc of CROSS) {
    for (const sx of [-1, 1]) { const cx = xc + sx * 8.4; for (let z = -5.4; z <= 5.4; z += 1.0) PLAIN.box(3.0, 0.014, 0.5, cx, 0.012, z, { color: WHT }); PLAIN.box(0.4, 0.013, 5.8, xc + sx * 10.3, 0.012, sx * 2.9, { color: WHT }); }
    for (const sz of [-1, 1]) { const cz = sz * 13.8; for (let x = -4.4; x <= 4.4; x += 1.0) PLAIN.box(0.5, 0.014, 3.0, xc + x, 0.012, cz, { color: WHT }); }
    for (const sz of [-1, 1]) for (let z = 16.5; z < 70; z += 6) PLAIN.box(0.12, 0.012, 2.4, xc, 0.012, sz * z, { color: WHT });
  }

  // ---------------------------------------------------------------- buildings
  const cafeOpt = opts.cafe === false ? null : { x: -6, w: 10.5, side: 'south', ...(opts.cafe || {}) };
  const names = SHOPS.slice(); let nameI = (R() * 100) | 0, cafe = null;
  const storefrontCache = new Map();
  const shopMat = (nm, col, i) => { const k = nm + col; if (!storefrontCache.has(k)) storefrontCache.set(k, new THREE.MeshBasicMaterial({ map: K.P.tex(PC.storefront(nm, col, i)), toneMapped: false })); return storefrontCache.get(k); };
  const roofStuff = (cx, top, cz, w, d, seedI) => {
    PLAIN.box(w, 0.5, 0.25, cx, top + 0.25, cz - d / 2 + 0.12, { color: '#d8d2c6' }); PLAIN.box(w, 0.5, 0.25, cx, top + 0.25, cz + d / 2 - 0.12, { color: '#d8d2c6' }); PLAIN.box(0.25, 0.5, d, cx - w / 2 + 0.12, top + 0.25, cz, { color: '#d8d2c6' }); PLAIN.box(0.25, 0.5, d, cx + w / 2 - 0.12, top + 0.25, cz, { color: '#d8d2c6' });
    PLAIN.box(w - 0.5, 0.05, d - 0.5, cx, top + 0.03, cz, { color: '#777b80' });
    const r = hash(seedI); if (r < 0.35) { PLAIN.geo(cyl(1.1, 2.2, 14), cx + w * 0.2, top + 1.6, cz, { color: '#8a6a4a' }); PLAIN.geo(new THREE.ConeGeometry(1.2, 0.8, 14), cx + w * 0.2, top + 3.1, cz, { color: '#5a4a3a' }); }
    else if (r < 0.7) { for (let i = 0; i < 3; i++) PLAIN.box(1.4, 0.9, 1.0, cx - w * 0.25 + i * 1.8, top + 0.55, cz + d * 0.15, { color: '#c9ced3' }); }
    if (hash(seedI + 5) < 0.5) { PLAIN.geo(cyl(0.05, 6, 6), cx - w * 0.3, top + 3.2, cz - d * 0.2, { color: '#44484e' }); }
  };
  const mkRow = (sgn) => {
    const sw = sgn > 0 ? 'south' : 'north', zf = sgn * 10.5, lots = [];
    const cuts = [];                                                               // free intervals between cross streets
    const edges = [-HALF, ...CROSS.slice().sort((a, b) => a - b).flatMap((c) => [c - 5.5, c + 5.5]), HALF];
    for (let i = 0; i < edges.length; i += 2) cuts.push([edges[i], edges[i + 1]]);
    for (const [a, b] of cuts) {
      let segs = [[a, b]];
      if (cafeOpt && cafeOpt.side === sw && cafeOpt.x - cafeOpt.w / 2 > a && cafeOpt.x + cafeOpt.w / 2 < b) { segs = [[a, cafeOpt.x - cafeOpt.w / 2], [cafeOpt.x + cafeOpt.w / 2, b]]; lots.push({ x0: cafeOpt.x - cafeOpt.w / 2, w: cafeOpt.w, cafe: true }); }
      for (const [s0, s1] of segs) if (s1 - s0 > 4) { const n = Math.max(1, Math.round((s1 - s0) / 12.5)), base = (s1 - s0) / n; for (let i = 0; i < n; i++) lots.push({ x0: s0 + i * base, w: base }); }
    }
    lots.forEach((L, li) => {
      const w = L.w - 0.15, cx = L.x0 + L.w / 2, d = 11 + R() * 5, floors = L.cafe ? 5 : 3 + ((R() * 7) | 0), kind = KINDS[(R() * KINDS.length) | 0], tints = TINT[kind], tint = tints[(R() * tints.length) | 0], zc = sgn * (10.5 + d / 2);
      const bay = w / Math.max(2, Math.round(w / 3.5)), gh = L.cafe ? 3.7 : 3.9, hUp = floors * 3.4;
      fac(kind).box(w, hUp, d, cx, gh + hUp / 2, zc, { color: tint, tile: [bay, 3.4] });
      roofStuff(cx, gh + hUp, zc, w, d, li * 7 + sgn * 31);
      if (L.cafe) {
        const room = buildRoom(K, { kind: 'cafe', x: cx, z: sgn * 14.5, w: w - 0.3, d: 8, h: 3.6, yaw: sgn > 0 ? Math.PI : 0, seed: 11, tables: opts.cafeTables || 3, parent: root });   // front wall lands on the building line z = ±10.5
        cafe = room; room.lights.forEach((l) => { l.intensity = 10; });
        const sign = mesh(new THREE.PlaneGeometry(Math.min(7, w - 1), 0.9), new THREE.MeshBasicMaterial({ map: K.P.tex(PC.signText('CAFÉ  ·  COFFEE', '#2b1d14', '#f6e4c0', 768, 128)), toneMapped: false }), cx, 3.35, sgn * 10.47); sign.rotation.y = sgn > 0 ? Math.PI : 0;
        PLAIN.box(w - 0.6, 0.12, 1.1, cx, 2.92, sgn * 11.0, { color: '#8a3b2a', rx: 0 });                                           // awning
      } else {
        const sf = names[nameI++ % names.length], gd = 3.9;
        PLAIN.box(w, gd, d, cx, gd / 2, zc, { color: '#cfc8b8' });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, gd - 0.1), shopMat(sf[0], sf[1], li + 3)); m.position.set(cx, gd / 2, sgn * 10.47); m.rotation.y = sgn > 0 ? Math.PI : 0; root.add(m);
      }
    });
  };
  mkRow(1); mkRow(-1);
  // distant skyline (cheap boxes, fogged)
  for (let i = 0; i < 84; i++) { const x = -280 + i * 6.8 + R() * 3, side = i % 2 ? 1 : -1, z = side * (48 + R() * 90), h = 40 + R() * 110, w = 12 + R() * 14, d = 12 + R() * 12; SKYL.box(w, h, d, x, h / 2, z, { color: TINT.tower[(R() * 2) | 0], tile: [4, 3.6] }); }
  // far end caps so the street doesn't "end"
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) SKYL.box(14, 30 + R() * 40, 20, sx * (HALF + 12 + k * 14), 20, (k % 2 ? 22 : -22), { color: '#ffffff', tile: [4, 3.6] });

  // ---------------------------------------------------------------- street furniture (all in ONE plain batch)
  const lampAt = (x, sgn) => { PLAIN.geo(cyl(0.06, 6.6, 8), x, 3.3, sgn * 6.7, { color: '#3b3f46' }); PLAIN.box(0.1, 0.1, 1.7, x, 6.55, sgn * 6.0, { color: '#3b3f46' }); PLAIN.box(0.28, 0.12, 0.6, x, 6.46, sgn * 5.25, { color: '#fff4b8' }); };
  const treeAt = (x, sgn, sd) => { PLAIN.box(1.3, 0.12, 1.3, x, 0.08, sgn * 7.5, { color: '#9b9488' }); PLAIN.geo(cyl(0.13, 2.8, 8), x, 1.5, sgn * 7.5, { color: '#6b4a2d' });
    for (let i = 0; i < 4; i++) PLAIN.geo(sphereG(1.0 + hash(sd + i) * 0.7), x + (hash(sd + i * 2) - 0.5) * 1.6, 3.5 + hash(sd + i * 3) * 1.2, sgn * 7.5 + (hash(sd + i * 4) - 0.5) * 1.6, { color: ['#4f9650', '#3d7d44', '#62a85a'][i % 3] }); };
  const bench = (x, sgn) => { PLAIN.box(1.7, 0.07, 0.5, x, 0.46, sgn * 9.5, { color: '#9a6b3f' }); PLAIN.box(1.7, 0.45, 0.06, x, 0.72, sgn * 9.72, { color: '#9a6b3f' }); for (const dx of [-0.7, 0.7]) PLAIN.box(0.06, 0.46, 0.46, x + dx, 0.23, sgn * 9.5, { color: '#2c2f34' }); };
  const bin = (x, sgn) => PLAIN.geo(cyl(0.26, 0.95, 12), x, 0.5, sgn * 9.8, { color: '#2f6f4a' });
  const hydrant = (x, sgn) => { PLAIN.geo(cyl(0.12, 0.7, 10), x, 0.45, sgn * 6.5, { color: '#c8302a' }); PLAIN.geo(sphereG(0.13), x, 0.82, sgn * 6.5, { color: '#c8302a' }); };
  let tIdx = 0;
  for (let x = -HALF + 8; x < HALF - 4; x += 12) { if (CROSS.some((c) => Math.abs(x - c) < 10)) continue; for (const sgn of [-1, 1]) { if (Math.floor(x / 12) % 2 === (sgn > 0 ? 0 : 1)) treeAt(x, sgn, tIdx++); else lampAt(x, sgn); if (hash(x * 3 + sgn) < 0.3) bench(x + 4, sgn); if (hash(x * 5 + sgn) < 0.25) bin(x + 6, sgn); if (hash(x * 7 + sgn) < 0.15) hydrant(x - 3, sgn); } }
  // modern street life: parking meters, mailboxes, newsstand kiosk, bollards at crossings, street-name signs, bike racks
  for (let x = -HALF + 14; x < HALF - 8; x += 15) { if (CROSS.some((c) => Math.abs(x - c) < 11)) continue; for (const sgn of [-1, 1]) if (hash(x + sgn * 9) < 0.55) { PLAIN.geo(cyl(0.03, 1.2, 6), x, 0.75, sgn * 6.45, { color: '#4a4f57' }); PLAIN.box(0.16, 0.3, 0.12, x, 1.45, sgn * 6.45, { color: '#7d8590' }); } }
  for (const [mx, ms] of [[-17, 1], [12, -1], [58, 1]]) { PLAIN.box(0.5, 1.1, 0.5, mx, 0.7, ms * 9.9, { color: '#2a5fb0' }); PLAIN.geo(cyl(0.25, 0.5, 12), mx, 1.35, ms * 9.9, { color: '#2a5fb0', rz: Math.PI / 2 }); }
  PLAIN.box(2.0, 2.2, 1.4, 6, 1.2, 9.2, { color: '#3a6b52' }); PLAIN.box(2.2, 0.15, 1.6, 6, 2.4, 9.2, { color: '#c8442f' }); PLAIN.box(1.4, 0.7, 0.05, 6, 1.5, 8.5, { color: '#f4e9c8' });      // newsstand kiosk
  for (const xc of CROSS) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { for (let i = 0; i < 3; i++) PLAIN.geo(cyl(0.09, 0.8, 8), xc + sx * (5.6 + i * 0.9), 0.55, sz * 6.3, { color: '#d9a82a' });
    PLAIN.geo(cyl(0.04, 3.2, 6), xc + sx * 6.0, 1.6, sz * 10.2, { color: '#3b3f46' }); PLAIN.box(1.3, 0.28, 0.05, xc + sx * 6.0, 3.1, sz * 10.2, { color: '#1f7a4a' }); } }
  for (let x = -HALF + 22; x < HALF - 10; x += 38) for (const sgn of [-1, 1]) if (!CROSS.some((c) => Math.abs(x - c) < 12) && hash(x * 2 + sgn) < 0.6) { for (let i = 0; i < 4; i++) PLAIN.geo(new THREE.TorusGeometry(0.28, 0.025, 6, 12, Math.PI), x + i * 0.34, 0.28, sgn * 9.2, { color: '#4a4f57', ry: Math.PI / 2 }); }
  // bus stop (south sidewalk)
  const bsx = -30; for (const dx of [-1.6, 1.6]) PLAIN.box(0.08, 2.5, 0.08, bsx + dx, 1.25, 7.4, { color: '#3b3f46' }); PLAIN.box(3.6, 0.1, 1.6, bsx, 2.55, 8.0, { color: '#3b6fb0' }); PLAIN.box(3.2, 2.2, 0.04, bsx, 1.2, 8.75, { color: '#bcd8ea' }); PLAIN.box(2.4, 0.07, 0.5, bsx, 0.5, 8.4, { color: '#9a6b3f' }); PLAIN.geo(cyl(0.04, 3, 6), bsx + 2.3, 1.5, 7.1, { color: '#3b3f46' }); PLAIN.box(0.5, 0.5, 0.05, bsx + 2.3, 2.9, 7.1, { color: '#1f6fd0' });
  // billboard on a roof
  const bb = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), new THREE.MeshBasicMaterial({ map: K.P.tex(PC.billboardAd(9, 'FRESH')), toneMapped: false })); bb.position.set(20, 33, 21); bb.rotation.y = Math.PI; root.add(bb);
  PLAIN.box(10.4, 5.4, 0.3, 20, 33, 21.2, { color: '#2c2f34' }); for (const dx of [-3.5, 3.5]) PLAIN.box(0.3, 6, 0.3, 20 + dx, 29.5, 21.4, { color: '#44484e' });
  // traffic lights at each crossing (4 corners, signal heads animated)
  const sigs = [];
  for (const xc of CROSS) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = xc + sx * 6.4, pz = sz * 6.5; PLAIN.geo(cyl(0.07, 4.6, 8), px, 2.3, pz, { color: '#3b3f46' }); PLAIN.box(0.5, 0.3, 0.12, px, 4.6, pz, { color: '#25282d' });
    const cols = ['#ff3b30', '#ffcc00', '#32d74b'], heads = cols.map((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: c })); m.position.set(px + (i - 1) * 0.15, 4.62, pz - sz * 0.08); m.userData.ndSkip = true; root.add(m); return m; });
    sigs.push({ heads, phase: (sx * sz > 0 ? 0 : 1) });
  }

  // ---------------------------------------------------------------- terrain, grass, park, manholes, road patches & real-life trash/clutter
  // Roadside grass verges & city park (north side x: 46..108, z: -28..-10.8)
  PLAIN.box(62, 0.08, 17, 77, 0.02, -19.5, { color: '#638f4d' });
  PLAIN.box(62, 0.05, 1.8, 77, 0.06, -18.5, { color: '#cfc8b8' }); // park walkway
  for (let i = 0; i < 6; i++) { // gentle terrain berms in park
    const bx = 52 + i * 9.5, bz = -14.5 - (i % 2) * 8.0;
    PLAIN.geo(sphereG(2.6 + hash(i + 8) * 1.2), bx, -0.8, bz, { sx: 1.8, sy: 0.45, sz: 1.4, color: '#588444' });
  }
  // Grass tufts along tree pits, park lawns & sidewalk edges
  for (let i = 0; i < 180; i++) {
    const inPark = i < 90;
    const gx = inPark ? (48 + hash(i * 11) * 58) : (-HALF + 6 + hash(i * 13) * (LEN - 12));
    const gz = inPark ? (-11.2 - hash(i * 17) * 15.5) : ((hash(i * 19) < 0.5 ? 1 : -1) * (7.2 + hash(i * 23) * 0.7));
    if (!inPark && CROSS.some((c) => Math.abs(gx - c) < 10)) continue;
    const gh = 0.14 + hash(i * 29) * 0.16;
    PLAIN.box(0.04, gh, 0.04, gx, 0.14 + gh / 2, gz, { color: i % 3 ? '#5a8f45' : '#6fa856', ry: hash(i) * 3, rz: (hash(i + 2) - 0.5) * 0.35 });
    PLAIN.box(0.035, gh * 0.85, 0.035, gx + 0.04, 0.14 + gh * 0.4, gz + 0.02, { color: '#4d7d3a', rz: -0.25 });
  }
  // Manhole covers, storm drains & road repair patches
  for (let x = -HALF + 16; x < HALF - 12; x += 28) {
    if (CROSS.some((c) => Math.abs(x - c) < 9)) continue;
    PLAIN.geo(cyl(0.36, 0.02, 12), x, 0.008, (hash(x) - 0.5) * 3.0, { color: '#464a50' });
    for (const sgn of [-1, 1]) PLAIN.box(0.75, 0.02, 0.38, x + 4, 0.008, sgn * 5.75, { color: '#393d42' }); // storm drain grate
    if (hash(x * 3) < 0.45) PLAIN.box(2.8, 0.014, 1.6, x + 9, 0.006, (hash(x + 1) - 0.5) * 6, { color: '#34373c', ry: (hash(x) - 0.5) * 0.15 });
  }
  // Real-life street trash/litter, trash bags, cardboard boxes, fallen leaves & utility boxes
  for (let x = -HALF + 10; x < HALF - 8; x += 14) {
    if (CROSS.some((c) => Math.abs(x - c) < 10)) continue;
    for (const sgn of [-1, 1]) {
      const h0 = hash(x * 7 + sgn * 13);
      if (h0 < 0.45) { // trash bag + cardboard box beside bin/alley
        const tx = x + 6.4, tz = sgn * 9.7;
        PLAIN.geo(sphereG(0.24), tx, 0.24, tz, { sy: 1.1, color: '#1f2226' });
        PLAIN.box(0.42, 0.30, 0.34, tx + 0.42, 0.28, tz - sgn * 0.1, { color: '#b48a5a', ry: h0 * 2 });
      }
      if (h0 > 0.25 && h0 < 0.85) { // scattered litter: crumpled paper, soda can, cup near curb
        const lx = x + (h0 - 0.5) * 8, lz = sgn * (6.35 + (hash(x + 4) * 1.4));
        PLAIN.geo(cyl(0.032, 0.11, 8), lx, 0.18, lz, { color: ['#d63a2f', '#2f6fb8', '#e6b830'][Math.floor(h0 * 10) % 3], rx: Math.PI / 2, ry: h0 * 5 });
        PLAIN.geo(sphereG(0.045), lx + 0.35, 0.17, lz + sgn * 0.15, { color: '#f0ece1' });
      }
      if (hash(x * 11 + sgn) < 0.22) { // sidewalk electrical utility box
        PLAIN.box(0.75, 1.15, 0.5, x - 4.2, 0.72, sgn * 10.0, { color: '#8f969e' });
      }
      // Fallen leaves near trees
      for (let k = 0; k < 4; k++) {
        const lfx = x + (hash(x + k * 7) - 0.5) * 3.5, lfz = sgn * (6.6 + hash(x + k * 9) * 2.2);
        PLAIN.box(0.08, 0.01, 0.05, lfx, 0.155, lfz, { color: k % 2 ? '#c47b2b' : '#a85a24', ry: hash(x + k) * 6 });
      }
    }
  }

  PLAIN.done(root); Object.values(FAC).forEach((b) => b.done(root)); SKYL.done(root, { cast: false });

  // ---------------------------------------------------------------- cars (each car = ONE merged mesh)
  const carG = {};
  const makeCar = (kind, color) => {
    const B = K.batch(toon({ color: '#fff' })), g = new THREE.Group(), L = { sedan: 4.5, hatch: 3.9, suv: 4.7, taxi: 4.5, bus: 10.5 }[kind], Wd = kind === 'bus' ? 2.5 : 1.82, wr = kind === 'bus' ? 0.5 : 0.33, glass = '#26343f';
    const hb = kind === 'bus' ? 3.0 : 0.55;
    B.box(L, hb, Wd, 0, wr + hb / 2 - 0.05, 0, { color });
    if (kind === 'bus') { B.box(L - 0.4, 0.95, Wd + 0.02, 0, 2.15, 0, { color: glass }); B.box(L, 0.1, Wd, 0, 3.05, 0, { color: '#e9e6df' }); B.box(0.12, 0.5, 0.9, L / 2 - 0.05, 2.9, 0, { color: '#f5d44a' }); }
    else { const cl = L * (kind === 'hatch' ? 0.62 : 0.5), cx = kind === 'suv' ? -0.2 : -0.25, ch = kind === 'suv' ? 0.62 : 0.5; B.box(cl, ch, Wd * 0.92, cx, 0.5 + wr + ch / 2 - 0.05, 0, { color: glass }); B.box(cl * 0.96, 0.07, Wd * 0.94, cx, 0.5 + wr + ch + 0.0, 0, { color });
      B.box(L * 0.3, 0.05, Wd * 0.96, L * 0.32, wr + 0.5, 0, { color }); if (kind === 'taxi') B.box(0.5, 0.16, 0.24, cx, 0.5 + wr + ch + 0.12, 0, { color: '#f7e25a' }); }
    const wxs = kind === 'bus' ? [-L * 0.3, L * 0.3] : [-L * 0.32, L * 0.32];
    for (const x of wxs) for (const z of [-1, 1]) { B.geo(new THREE.CylinderGeometry(wr, wr, 0.26, 14), x, wr, z * (Wd / 2 - 0.06), { rx: Math.PI / 2, color: '#1b1c1f' }); B.geo(new THREE.CylinderGeometry(wr * 0.5, wr * 0.5, 0.28, 10), x, wr, z * (Wd / 2 - 0.05), { rx: Math.PI / 2, color: '#c3c8ce' }); }
    for (const z of [-1, 1]) { B.box(0.08, 0.14, 0.3, L / 2 - 0.02, wr + 0.3, z * (Wd / 2 - 0.3), { color: '#fff3b0' }); B.box(0.08, 0.14, 0.3, -L / 2 + 0.02, wr + 0.3, z * (Wd / 2 - 0.3), { color: '#d4282c' }); }
    B.box(0.14, 0.18, Wd, L / 2, wr - 0.05, 0, { color: '#2a2d31' }); B.box(0.14, 0.18, Wd, -L / 2, wr - 0.05, 0, { color: '#2a2d31' });
    B.done(g); root.add(g); return g;
  };
  const NC = opts.traffic ?? 24, kinds = ['sedan', 'sedan', 'hatch', 'suv', 'taxi', 'sedan', 'bus', 'hatch', 'suv', 'taxi'], cars = [];
  const lanes = [{ z: 1.5, d: 1, v: 9 }, { z: 4.5, d: 1, v: 6.5 }, { z: -1.5, d: -1, v: 10 }, { z: -4.5, d: -1, v: 7.5 }];
  for (let i = 0; i < NC; i++) { const ln = lanes[i % 4], k = kinds[i % kinds.length]; cars.push({ g: makeCar(k, k === 'taxi' ? '#f2c230' : (k === 'bus' ? '#d94a3a' : CAR_COLORS[(R() * CAR_COLORS.length) | 0])), z: ln.z + (hash(i) - 0.5) * 0.3, d: ln.d, v: ln.v * (0.92 + hash(i + 40) * 0.16), x0: -HALF + (Math.floor(i / 4) + hash(i * 3)) * (LEN / Math.ceil(NC / 4)), len: k === 'bus' ? 10.5 : 4.5 }); }

  // ---------------------------------------------------------------- ambient pedestrians (crowd agents)
  const NW = opts.walkers ?? 40, CARRY = [null, null, null, 'briefcase', 'bag_shoulder', 'backpack', null, 'bag_shoulder'], MIX = ['suit', 'casual', 'hoodie', 'dress', 'elder', 'worker', 'casual', 'suit_p', 'doctor'];
  const walkers = []; for (let i = 0; i < NW + 6; i++) { const sgn = hash(i + 3) < 0.5 ? 1 : -1, still = i >= NW; walkers.push({ i, z: sgn * (7.4 + hash(i + 9) * 2.6), x0: (hash(i + 21) - 0.5) * LEN, dir: hash(i + 31) < 0.5 ? 1 : -1, v: 1.0 + hash(i + 41) * 0.7, outfit: MIX[(hash(i + 51) * MIX.length) | 0], carry: still ? null : CARRY[(hash(i + 61) * CARRY.length) | 0], gait: hash(i + 71) < 0.15 ? 'stroll' : (hash(i + 71) > 0.88 ? 'brisk' : 'walk'), still, sgn }); }
  const cafeSpec = cafeOpt;
  const out = {
    ground: 0, LEN, lanes, roadZ: [-6, 6], sidewalkZ: { south: [6, 10.5], north: [-10.5, -6] }, cafe,
    update(S, f, cam) {
      const t = f / 30, tr = S.traffic ?? 1, sp = (S.speed ?? 1);
      for (const c of cars) { c.g.visible = tr > 0; const x = mod(c.x0 + c.d * c.v * sp * t + HALF, LEN) - HALF; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; }
      const ph = mod(t, 24); sigs.forEach((s) => { const g1 = (ph < 11) === (s.phase === 0), yel = (ph >= 11 && ph < 12) || (ph >= 23); s.heads[0].visible = !g1 && !yel; s.heads[1].visible = yel; s.heads[2].visible = g1 && !yel; });
    },
    crowd(S, f, ctx) {
      if (S.pedestrians === 0) return []; const t = f / 30, cx = ctx.camera.position.x, list = [];
      for (const w of walkers) {
        const x = w.still ? w.x0 : mod(w.x0 + w.dir * w.v * t + HALF, LEN) - HALF; if (Math.abs(x - cx) > 70) continue;
        list.push({ pos: [x, 0.16, w.z], heading: w.still ? (w.sgn > 0 ? Math.PI : 0) + (hash(w.i) - 0.5) * 1.0 : (w.dir > 0 ? Math.PI / 2 : -Math.PI / 2), gait: w.still ? 'stand' : w.gait, dist: w.v * t * 1.0 + w.i, outfit: w.outfit, seed: w.i * 5 + 2, carry: w.carry, mood: 'neutral', expr: w.still ? 'smile' : 'neutral', stepMul: 1 });
      }
      return list.slice(0, opts.maxWalkers || 30);
    },
  };
  if (cafe) { K.cafe = cafe; K.rooms = [...(K.rooms || []), cafe]; }
  return out;
}
