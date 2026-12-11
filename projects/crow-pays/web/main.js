import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { TOTAL, shotAt, camAt, dofAt, lightFor, actorsAt, worldAt, fxAt, crowAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
// ambient motion periodic in 2011 frames so first/last frames match (loop-back)
const per = (f, k, ph = 0) => Math.sin(2 * Math.PI * (k * f / 2011 + ph));

const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  grass: texM(P.grass(6), 60, 60), dirt: texM(P.dirt(7), 8, 8),
  plank: texM(P.planks(1), 1, 2), beam: texM(P.beam(2), 1, 1),
  plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1), plaster3: texM(P.plaster(24, 200), 1, 1),
  roof: texM(P.roof(9), 3, 3), stone: texM(P.stone(4), 4, 4),
  trunk: toon({ color: '#6a4a32' }), leaf: toon({ color: '#4d7d34' }), leaf2: toon({ color: '#5d8f3c' }), bush: toon({ color: '#557f36' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#8cb468' }),
  asphalt: toon({ color: '#3d4048' }), line: toon({ color: '#e8e4d8' }), kerb: toon({ color: '#9a978e' }),
  wood: toon({ color: '#8a5a34' }), woodDark: toon({ color: '#654222' }), door: toon({ color: '#7a3b2e' }),
  winDark: toon({ color: '#2c3e50' }), winGlass: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#9fc4d8', emissive: '#b8d8e8', emissiveIntensity: 0.18 }),
  winGlow: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#9fc4d8', emissive: '#ffc86a', emissiveIntensity: 0.04 }),
  white: toon({ color: '#f2ede2' }), red: toon({ color: '#b03030' }),
  crowBody: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#23232e', emissive: '#2a2440', emissiveIntensity: 0.35 }),
  crowWing: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#1b1b24', emissive: '#33264d', emissiveIntensity: 0.3 }),
  crowBeak: toon({ color: '#33333c' }), crowLeg: toon({ color: '#26262e' }),
  gold: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#e8b13a', emissive: '#8a5f10', emissiveIntensity: 0.35 }),
  silver: toon({ color: '#c8ccd4' }), peanut: toon({ color: '#d9a860' }), peanut2: toon({ color: '#c9974e' }),
  note: toon({ color: '#7fae5a' }), noteEdge: toon({ color: '#5d8a42' }), paper: toon({ color: '#f4f0e4' }),
  glassLid: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#b8dcea', transparent: true, opacity: 0.45 }),
  slotDark: toon({ color: '#17171e' }), pole: toon({ color: '#5a4632' }), wire: toon({ color: '#2c2c34' }),
  carA: toon({ color: '#c0303a' }), carB: toon({ color: '#3f6fb5' }), tyre: toon({ color: '#1d1f24' }),
};

// ink / normal-depth contract (same as kit)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});

const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};
const sph = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const cyl = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n);

// ---------- sky / lights ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 70, 700);

const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250;
    m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; m.userData.x0 = m.position.x; scene.add(m); clouds.push(m);
  } }

// ---------- continuous world: house + garden + street + trees ----------
const world = new THREE.Group(); scene.add(world);
{ // ground extends far beyond every framing
  const g = add(new THREE.PlaneGeometry(700, 500), M.grass, 0, 0, 30, world, { cast: false });
  g.rotation.x = -Math.PI / 2;
  // garden path house -> gate
  const path = add(new THREE.PlaneGeometry(1.6, 17), M.stone, 3.4, 0.02, 3.5, world, { cast: false });
  path.rotation.x = -Math.PI / 2;
  // pavement + street
  const pav = add(tbox(220, 0.14, 3.4, 3), M.stone, 0, 0.07, 11.4, world, { cast: false });
  const road = add(new THREE.PlaneGeometry(240, 8.6), M.asphalt, 0, 0.03, 17.6, world, { cast: false });
  road.rotation.x = -Math.PI / 2;
  for (let x = -110; x < 110; x += 4.4) add(box(2.0, 0.03, 0.18), M.line, x, 0.055, 17.6, world, { cast: false });
  add(tbox(220, 0.2, 0.35, 2), M.kerb, 0, 0.1, 13.25, world);
  add(tbox(220, 0.2, 0.35, 2), M.kerb, 0, 0.1, 22.0, world);
  const pav2 = add(tbox(220, 0.14, 3.0, 3), M.stone, 0, 0.07, 23.6, world, { cast: false });
}
// houses row (hero house centre, front wall z=-5)
const heroWinGlow = [];
function house(x, z, w, d, h, mat, hero = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  add(tbox(w, h, d, 2.2), mat, 0, h / 2, 0, g);
  const rf = add(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.6, h * 0.42, 4), M.roof, 0, h + h * 0.21, 0, g);
  rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
  add(box(0.55, 1.1, 0.55), M.stone, w * 0.28, h + h * 0.3, 0, g); // chimney
  const fz = d / 2 + 0.04;
  add(box(1.0, 2.1, 0.12), M.door, w * 0.3, 1.05, fz, g, { cast: false });
  add(sph(0.05, 8, 6), M.gold, w * 0.3 + 0.34, 1.05, fz + 0.09, g, { cast: false });
  const win = (wx, wy, ww = 1.15, wh = 1.35, glow = false) => {
    add(box(ww + 0.18, wh + 0.18, 0.1), M.white, wx, wy, fz, g, { cast: false });
    const pane = add(box(ww, wh, 0.12), glow ? M.winGlow : M.winGlass, wx, wy, fz + 0.02, g, { cast: false });
    add(box(0.07, wh, 0.14), M.white, wx, wy, fz + 0.03, g, { cast: false });
    add(box(ww, 0.07, 0.14), M.white, wx, wy, fz + 0.03, g, { cast: false });
    add(box(ww + 0.3, 0.1, 0.34), M.white, wx, wy - wh / 2 - 0.1, fz + 0.1, g); // sill
    if (glow) heroWinGlow.push(pane);
    return pane;
  };
  if (hero) {
    win(-0.6, 2.62, 1.7, 1.55, true);            // the window (sill top ~1.8)
    win(-3.4, 2.7); win(3.2, 2.7); win(-2.2, 5.1); win(2.0, 5.1);
    // porch step + planters
    add(tbox(1.8, 0.22, 0.9, 1), M.stone, w * 0.3, 0.11, fz + 0.5, g);
    for (const px of [-2.2, 1.6]) { add(cyl(0.3, 0.24, 0.45, 10), M.red, px, 0.23, fz + 0.45, g); const b = add(sph(0.42), M.bush, px, 0.68, fz + 0.45, g); b.scale.y = 0.8; }
  } else {
    win(-w * 0.26, h * 0.62); win(w * 0.26, h * 0.62); win(0, h * 0.3, 0.9, 1.1);
  }
  return g;
}
house(0, -8.2, 10.5, 6.4, 6.4, M.plaster, true);
house(-14.5, -8.6, 8.5, 6, 5.6, M.plaster2);
house(14.8, -8.8, 9, 6.2, 5.9, M.plaster3);
house(-28, -9.5, 9, 6, 5.4, M.plaster3);
house(29, -9.2, 8.5, 6, 5.7, M.plaster2);
house(-16, 30, 9, 6, 5.8, M.plaster2).rotation.y = Math.PI;
house(2, 31, 10, 6.4, 6.2, M.plaster).rotation.y = Math.PI;
house(20, 30, 9, 6, 5.5, M.plaster3).rotation.y = Math.PI;
// garden fence + hedge + gate
for (let x = -24; x <= 24; x += 1.2) { if (Math.abs(x - 3.4) < 1.1) continue; add(box(0.12, 0.95, 0.06), M.white, x, 0.48, 9.6, world, { cast: false }); }
add(box(49, 0.1, 0.06), M.white, 0, 0.78, 9.6, world);
add(box(49, 0.1, 0.06), M.white, 0, 0.38, 9.6, world);
for (const hx of [-11, -6.5, 7.5, 12, 18]) { const b = add(sph(1.15), M.bush, hx, 0.75, -4.2, world); b.scale.set(1.5, 0.75, 0.8); }
// trees (canopies sway, periodic)
const canopies = [];
function tree(x, z, s = 1, big = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  const trunk = add(cyl(0.16, 0.3, 3.2, 8), M.trunk, 0, 1.6, 0, g); trunk.rotation.z = 0.05;
  for (const [bx, by, bz, rz] of [[-0.9, 3.4, 0, 0.7], [0.9, 3.6, 0.3, -0.65], [0.1, 3.9, -0.5, 0.15]]) {
    const br = add(cyl(0.07, 0.13, 1.9, 7), M.trunk, bx, by, bz, g); br.rotation.z = rz;
  }
  const can = new THREE.Group(); can.position.set(0, 4.4, 0); g.add(can);
  const r = P.rng(Math.round(x * 10 + z));
  for (let i = 0; i < (big ? 7 : 5); i++) {
    const b = add(sph(1.25 + r() * 0.8), i % 2 ? M.leaf : M.leaf2, (r() - 0.5) * 2.6, (r() - 0.5) * 1.5, (r() - 0.5) * 2.2, can);
    b.scale.y = 0.82;
  }
  canopies.push(can); return g;
}
tree(-16, -1.2, 1.25, true);           // the tearing tree
tree(10.5, -2.5, 1.0); tree(-5.5, 13.5, 0.9); tree(20, 4, 1.1); tree(-24, 3, 1.05);
tree(33, -3, 1.15); tree(-34, -4, 1.0); tree(26, 25, 1.0); tree(-22, 26, 1.1);
for (let i = 0; i < 10; i++) { const b = add(sph(0.55 + (i % 3) * 0.18), M.bush, -20 + i * 4.6 + (i % 2), 0.42, 8.6, world); b.scale.y = 0.75; }
// flower beds
{ const r = P.rng(7); const cols = ['#d84a6a', '#e8b13a', '#e8e4da', '#b45ac9'];
  for (let i = 0; i < 60; i++) {
    const x = -13 + r() * 27, z = -3.6 + r() * 1.1;
    add(sph(0.09, 8, 6), toon({ color: cols[i % 4] }), x, 0.32 + r() * 0.15, z, world, { cast: false });
    add(cyl(0.015, 0.015, 0.3, 5), M.leaf, x, 0.15, z, world, { cast: false });
  } }
// telegraph poles + sagging wires (crow perches) + lamps
const wirePts = [];
for (const px of [-26, -8, 10, 28]) {
  add(cyl(0.09, 0.13, 7.2, 8), M.pole, px, 3.6, 12.4, world);
  add(box(1.7, 0.1, 0.1), M.pole, px, 6.75, 12.4, world);
}
for (const wz of [11.75, 13.05]) for (let s = 0; s < 3; s++) {
  const x0 = [-26, -8, 10][s], x1 = [-8, 10, 28][s];
  const pts = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector3(lerp(x0, x1, t), 6.72 - Math.sin(t * Math.PI) * 0.55, wz)); }
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.022, 5), M.wire);
  tube.castShadow = false; world.add(tube); wirePts.push(pts);
}
for (const lx of [-18, 2, 22]) {
  add(cyl(0.06, 0.09, 4.6, 8), M.wire, lx, 2.3, 13.0, world);
  add(box(0.7, 0.08, 0.08), M.wire, lx + 0.3, 4.62, 13.0, world);
  add(sph(0.16, 10, 8), M.white, lx + 0.62, 4.5, 13.0, world, { cast: false });
}
// distant hills (bright far distance)
for (let i = 0; i < 12; i++) {
  const a = i / 12 * Math.PI * 2 + 0.4, d = 190 + (i % 3) * 45;
  const h = add(sph(55 + (i % 4) * 14, 18, 10), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d, -16, Math.sin(a) * d + 20, world, { cast: false });
  h.scale.y = 0.42;
}
// parked + passing cars
function car(mat) {
  const g = new THREE.Group(); world.add(g);
  add(tbox(3.6, 0.62, 1.65, 1.5), mat, 0, 0.62, 0, g);
  add(tbox(1.9, 0.58, 1.5, 1.5), M.winDark, -0.15, 1.18, 0, g);
  for (const [wx, wz] of [[-1.25, 0.82], [1.25, 0.82], [-1.25, -0.82], [1.25, -0.82]]) {
    const w = add(cyl(0.34, 0.34, 0.22, 14), M.tyre, wx, 0.34, wz, g); w.rotation.x = Math.PI / 2;
  }
  return g;
}
const parkedCar = car(M.carB); parkedCar.position.set(-13, 0.05, 20.6);
const passCar = car(M.carA); passCar.position.set(-60, 0.05, 15.2);

// ---------- CrowBox ----------
const crowBox = new THREE.Group(); crowBox.position.set(0, 0, 0); world.add(crowBox);
let lidPivot, trayCoinGroup, peanutGroup, bigPeanutGroup, knockCoinMesh, depositCoinMesh, streetCoinMesh;
{
  for (const [lx, lz] of [[-0.42, -0.26], [0.42, -0.26], [-0.42, 0.26], [0.42, 0.26]])
    add(box(0.13, 1.42, 0.13), M.woodDark, lx, 0.71, lz, crowBox);
  add(box(1.0, 0.08, 0.66), M.woodDark, 0, 0.35, 0, crowBox);            // lower shelf
  add(tbox(1.05, 0.58, 0.72, 0.8), M.plank, 0, 1.71, 0, crowBox);        // box body
  add(box(1.14, 0.07, 0.8), M.wood, 0, 2.03, 0, crowBox);               // top tray rim
  add(box(0.98, 0.04, 0.64), M.woodDark, 0, 2.05, 0, crowBox);          // tray floor
  // coin slot (dark slit) centre-top + brass plate
  add(box(0.34, 0.035, 0.2), M.gold, 0, 2.085, 0.12, crowBox, { cast: false });
  add(box(0.24, 0.045, 0.055), M.slotDark, 0, 2.095, 0.12, crowBox, { cast: false });
  // treat compartment at back with clear lid hinged at rear
  add(box(0.9, 0.16, 0.34), M.woodDark, 0, 2.1, -0.2, crowBox);
  lidPivot = new THREE.Group(); lidPivot.position.set(0, 2.2, -0.38); crowBox.add(lidPivot);
  const lid = add(box(0.92, 0.035, 0.4), M.glassLid, 0, 0.02, 0.19, lidPivot);
  lid.castShadow = false;
  add(box(0.92, 0.05, 0.05), M.wood, 0, 0.03, 0.38, lidPivot);          // lid front bar
  for (const sx of [-0.45, 0.45]) add(box(0.05, 0.05, 0.4), M.wood, sx, 0.03, 0.19, lidPivot);
  // perch dowel in front + supports
  const perch = add(cyl(0.035, 0.035, 1.15, 10), M.wood, 0, 1.74, 0.82, crowBox); perch.rotation.z = Math.PI / 2;
  for (const sx of [-0.45, 0.45]) { const sup = add(box(0.06, 0.06, 0.55), M.woodDark, sx, 1.62, 0.58, crowBox); sup.rotation.x = 0.35; }
  // side funnel
  const funnel = add(new THREE.ConeGeometry(0.17, 0.3, 14, 1, true), M.silver, 0.62, 1.95, 0.1, crowBox);
  funnel.rotation.x = Math.PI;
  // peanut pile inside compartment
  peanutGroup = new THREE.Group(); peanutGroup.position.set(0, 2.16, -0.2); crowBox.add(peanutGroup);
  const r = P.rng(21);
  for (let i = 0; i < 16; i++) {
    const px = (r() - 0.5) * 0.7, pz = (r() - 0.5) * 0.22, py = r() * 0.07;
    const a = add(sph(0.045, 9, 7), i % 2 ? M.peanut : M.peanut2, px, py, pz, peanutGroup);
    a.scale.set(1, 0.85, 1.7); a.rotation.y = r() * 3;
    const b = add(sph(0.038, 9, 7), i % 2 ? M.peanut2 : M.peanut, px, py + 0.01, pz + 0.07, peanutGroup);
    b.scale.set(1, 0.85, 1.5);
  }
  // big reward peanut heap (notes beat) beside box on tray extension
  bigPeanutGroup = new THREE.Group(); bigPeanutGroup.position.set(-0.85, 1.98, 0.35); crowBox.add(bigPeanutGroup);
  add(cyl(0.34, 0.26, 0.16, 14), M.red, 0, -0.04, 0, bigPeanutGroup);
  for (let i = 0; i < 22; i++) {
    const a = r() * 6.28, d = r() * 0.24;
    const pnut = add(sph(0.05, 9, 7), i % 2 ? M.peanut : M.peanut2, Math.cos(a) * d, 0.05 + r() * 0.13, Math.sin(a) * d, bigPeanutGroup);
    pnut.scale.set(1, 0.85, 1.7); pnut.rotation.y = r() * 3;
  }
  bigPeanutGroup.visible = false;
  // tray coins (count driven by worldAt.trayCoins)
  trayCoinGroup = new THREE.Group(); crowBox.add(trayCoinGroup);
  for (let i = 0; i < 14; i++) {
    const c = add(cyl(0.09, 0.09, 0.02, 16), i % 3 ? M.gold : M.silver,
      -0.36 + (i % 5) * 0.17 + (r() - 0.5) * 0.05, 2.09 + Math.floor(i / 5) * 0.02, 0.34 + (r() - 0.5) * 0.1, trayCoinGroup);
    c.rotation.y = r() * 3;
  }
  // the knocked coin (slides into slot) + deposit coin (falls through slot)
  knockCoinMesh = add(cyl(0.08, 0.08, 0.02, 16), M.gold, 0.3, 2.1, 0.3, crowBox);
  depositCoinMesh = add(cyl(0.08, 0.08, 0.02, 16), M.gold, 0, 2.3, 0.12, crowBox);
  depositCoinMesh.visible = false;
  // note pile beside box (opening pick-up)
  for (let i = 0; i < 4; i++) {
    const n = add(box(0.42, 0.012, 0.19), M.note, 0.78, 1.62 + i * 0.016, 0.55, crowBox);
    n.rotation.y = (i - 1.5) * 0.14;
  }
  add(box(0.55, 0.06, 0.4), M.wood, 0.78, 1.56, 0.55, crowBox);
}
// street coin (found on pavement)
streetCoinMesh = add(cyl(0.15, 0.15, 0.03, 18), M.gold, 24, 0.17, 11.5, world);
// cash pile by deckchair
const cashGroup = new THREE.Group(); cashGroup.position.set(-6.1, 0.05, 4.9); world.add(cashGroup);
{ const r = P.rng(33);
  for (let i = 0; i < 12; i++) {
    const n = add(box(0.46, 0.014, 0.2), M.note, (r() - 0.5) * 0.5, 0.03 + i * 0.02, (r() - 0.5) * 0.4, cashGroup);
    n.rotation.y = r() * 1.2 - 0.6;
  }
  for (let i = 0; i < 8; i++) add(cyl(0.08, 0.08, 0.02, 14), M.gold, (r() - 0.5) * 0.7, 0.03, (r() - 0.5) * 0.6, cashGroup);
}
cashGroup.visible = false;
// deckchair 3D base (card draws the sling; frame legs in world)
{ const g = new THREE.Group(); g.position.set(-7.5, 0, 3.55); g.rotation.y = 0.35; world.add(g);
  for (const sx of [-0.42, 0.42]) {
    const a = add(box(0.07, 1.7, 0.07), M.wood, sx, 0.75, -0.1, g); a.rotation.x = 0.62;
    const b = add(box(0.07, 1.25, 0.07), M.woodDark, sx, 0.55, 0.28, g); b.rotation.x = -0.55;
  }
  add(box(0.95, 0.06, 0.5), M.red, 0, 0.52, 0.32, g);
}
// paper sheet + torn piece + torn notes in tree
const sheetGroup = new THREE.Group(); sheetGroup.position.set(-14.85, 0.06, 1.62); world.add(sheetGroup);
let sheetMain, sheetStrip, tornPiece;
{
  sheetMain = add(box(1.15, 0.015, 0.85), M.paper, -0.18, 0.02, 0, sheetGroup);
  sheetMain.rotation.y = 0.25;
  sheetStrip = add(box(0.42, 0.015, 0.2), M.note, 0.42, 0.025, 0.18, sheetGroup);
  sheetStrip.rotation.y = 0.25;
  tornPiece = add(box(0.42, 0.014, 0.2), M.note, 0.42, 0.03, 0.18, sheetGroup);
  tornPiece.visible = false;
}
const treeNotes = new THREE.Group(); world.add(treeNotes);
{ const r = P.rng(55);
  for (let i = 0; i < 9; i++) {
    const n = add(box(0.42, 0.012, 0.2), M.note, -16 + (r() - 0.5) * 3.4, 3.6 + r() * 2.2, -1.2 + (r() - 0.5) * 2.6, treeNotes);
    n.rotation.set(r() * 0.7 - 0.35, r() * 3, r() * 0.5 - 0.25);
  }
}
treeNotes.visible = false;
// falling notes (army beat)
const fallNotes = [];
{ const r = P.rng(77);
  for (let i = 0; i < 16; i++) {
    const n = add(box(0.44, 0.012, 0.2), M.note, 0, -5, 0, world);
    n.userData = { ph: r(), x: -4 + r() * 9, z: -1 + r() * 6, sp: 0.5 + r() * 0.5 };
    n.visible = false; fallNotes.push(n);
  } }

// ---------- crow builder (original 3D crow) ----------
function makeCrow(scale = 1, tintBody = null) {
  const g = new THREE.Group();
  const bodyMat = tintBody ? new THREE.MeshToonMaterial({ gradientMap: grad, color: tintBody, emissive: '#2a2440', emissiveIntensity: 0.3 }) : M.crowBody;
  const bodyG = new THREE.Group(); bodyG.position.y = 0.34; g.add(bodyG);
  const body = add(sph(0.21, 18, 14), bodyMat, 0, 0, 0, bodyG);
  body.scale.set(0.95, 0.98, 1.28); body.rotation.x = -0.32;      // chest up, tail down-back
  const breast = add(sph(0.17, 16, 12), bodyMat, 0, -0.03, 0.16, bodyG);
  breast.scale.set(0.9, 1.05, 1.0);
  // fan tail (squared tip, ~40% of length)
  const tail = add(box(0.3, 0.035, 0.52), M.crowWing, 0, -0.1, -0.42, bodyG);
  tail.rotation.x = 0.38;
  for (let i = -2; i <= 2; i++) {
    const feather = add(box(0.055, 0.02, 0.5), M.crowWing, i * 0.058, -0.085 - Math.abs(i) * 0.008, -0.43, bodyG);
    feather.rotation.x = 0.38; feather.rotation.y = i * 0.05;
  }
  // head + stout beak
  const headG = new THREE.Group(); headG.position.set(0, 0.22, 0.26); bodyG.add(headG);
  const head = add(sph(0.152, 18, 14), bodyMat, 0, 0.02, 0.02, headG);
  head.scale.set(0.92, 0.98, 1.05);
  const beakUp = add(new THREE.ConeGeometry(0.068, 0.18, 10), M.crowBeak, 0, 0.015, 0.17, headG);
  beakUp.rotation.x = Math.PI / 2 + 0.16; beakUp.scale.set(0.85, 1, 1);
  const beakLo = add(new THREE.ConeGeometry(0.05, 0.15, 10), M.crowBeak, 0, -0.04, 0.15, headG);
  beakLo.rotation.x = Math.PI / 2 + 0.05;
  for (const sx of [-1, 1]) {
    add(sph(0.028, 10, 8), M.white, sx * 0.095, 0.055, 0.09, headG, { cast: false });
    add(sph(0.017, 8, 6), M.slotDark, sx * 0.112, 0.055, 0.105, headG, { cast: false });
  }
  // wings (flap around shoulder pivots)
  const wings = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * 0.14, 0.12, 0.05); bodyG.add(pivot);
    const wing = add(sph(0.19, 16, 12), M.crowWing, sx * 0.25, 0, -0.08, pivot);
    wing.scale.set(1.12, 0.2, 1.05); wing.rotation.y = sx * 0.18;
    const tip = add(box(0.26, 0.025, 0.28), M.crowWing, sx * 0.48, -0.01, -0.16, pivot);
    tip.rotation.y = sx * 0.3;
    wings.push(pivot);
  }
  // legs + toes
  const legs = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(sx * 0.09, 0.2, 0.05); g.add(leg);
    add(cyl(0.018, 0.015, 0.22, 7), M.crowLeg, 0, -0.1, 0, leg);
    for (const ta of [-0.55, 0, 0.55]) {
      const toe = add(cyl(0.011, 0.008, 0.13, 6), M.crowLeg, Math.sin(ta) * 0.055, -0.21, 0.055 + Math.cos(ta) * 0.04, leg);
      toe.rotation.x = Math.PI / 2 - 0.12; toe.rotation.y = ta;
    }
    const back = add(cyl(0.011, 0.008, 0.09, 6), M.crowLeg, 0, -0.21, -0.045, leg);
    back.rotation.x = Math.PI / 2 + 0.15;
    legs.push(leg);
  }
  // carry items at beak
  const carry = {};
  carry.coin = add(cyl(0.085, 0.085, 0.02, 18), M.gold, 0, -0.02, 0.34, headG);
  carry.coin.rotation.x = 0.5;
  carry.note = add(box(0.46, 0.012, 0.2), M.note, 0, -0.03, 0.36, headG);
  carry.note.rotation.x = 0.35;
  carry.torn = add(box(0.42, 0.012, 0.2), M.note, 0, -0.03, 0.35, headG);
  carry.torn.rotation.x = 0.4; carry.torn.rotation.z = 0.15;
  const pnut = new THREE.Group(); pnut.position.set(0, -0.03, 0.32); headG.add(pnut);
  const pa = add(sph(0.045, 9, 7), M.peanut, 0, 0, 0, pnut); pa.scale.set(1, 0.85, 1.6);
  const pb = add(sph(0.038, 9, 7), M.peanut2, 0, 0.01, 0.07, pnut); pb.scale.set(1, 0.85, 1.4);
  carry.peanut = pnut;
  carry.paper = add(box(0.5, 0.012, 0.34), M.paper, 0, -0.04, 0.36, headG);
  carry.paper.rotation.x = 0.5;
  for (const k of Object.keys(carry)) carry[k].visible = false;
  g.scale.setScalar(scale);
  g.userData = { bodyG, headG, wings, legs, carry, tail };
  scene.add(g);
  return g;
}
const heroCrow = makeCrow(1.12);
const flockCrows = [];
for (let i = 0; i < 9; i++) flockCrows.push(makeCrow(0.92 + (i % 3) * 0.09, i % 3 === 2 ? '#2c2c3a' : null));
const wireCrows = [makeCrow(0.98), makeCrow(0.9, '#2c2c3a')];

function poseCrow(g, x, y, z, yawDeg, pitch, flapAmp, f, carry, peck = 0, legTuck = 0) {
  const u = g.userData;
  g.position.set(x, y, z);
  g.rotation.y = rx(yawDeg);
  const peckOsc = peck > 0 ? Math.max(0, Math.sin(f * 0.85)) * 0.55 * peck : 0;
  u.headG.rotation.x = pitch + peckOsc;
  u.bodyG.rotation.x = pitch * 0.35 + flapAmp * 0.12;
  u.bodyG.position.y = 0.34 + Math.sin(f * 0.9) * 0.008 * flapAmp;
  const flap = Math.sin(f * 0.62) * 0.95 * flapAmp + (1 - flapAmp) * 0.08;
  const fold = 1 - flapAmp;
  u.wings[0].rotation.z = flap - fold * 0.38;
  u.wings[1].rotation.z = -flap + fold * 0.38;
  u.wings[0].rotation.y = fold * 1.18;
  u.wings[1].rotation.y = -fold * 1.18;
  for (const leg of u.legs) leg.rotation.x = legTuck * 0.9;
  for (const k of Object.keys(u.carry)) u.carry[k].visible = k === carry;
}

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25;
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = CW; this.c.height = CH;
    this.g = this.c.getContext('2d');
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH);
    g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    fn(new T.Pen(g)); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- post (ink + dof, kit standard) ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 2, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.18 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;
      if (card) ds = 1e4;
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9);
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame ----------
const tmpV = new THREE.Vector3();
function applyLight(L) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set('#fff3d0'); skyU.sunSize.value = 0.012;
  inkU.sat.value = L.sat; inkU.vig.value = L.vig ?? 0.18;
}
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el);
  tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 40, sc = sun.shadow.camera;
  sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 220; sc.updateProjectionMatrix();
}

function worldState(S, f) {
  lidPivot.rotation.x = -S.lid * 1.85;
  const nCoins = Math.round(S.trayCoins * 14);
  trayCoinGroup.children.forEach((c, i) => { c.visible = i < nCoins; });
  peanutGroup.scale.setScalar(0.55 + S.peanutPile * 0.55);
  bigPeanutGroup.visible = S.bigReward > 0.03;
  bigPeanutGroup.scale.setScalar(Math.max(0.01, S.bigReward));
  streetCoinMesh.visible = S.streetCoin > 0;
  if (S.knockCoin === 2) knockCoinMesh.visible = false;
  else if (S.knockCoin > 0) {
    knockCoinMesh.visible = true;
    knockCoinMesh.position.set(lerp(0.3, 0.02, S.knockCoin), 2.1 - S.knockCoin * S.knockCoin * 0.14, lerp(0.3, 0.13, S.knockCoin));
    knockCoinMesh.rotation.x = S.knockCoin * 1.2;
  } else { knockCoinMesh.visible = true; knockCoinMesh.position.set(0.3, 2.1, 0.3); knockCoinMesh.rotation.x = 0; }
  depositCoinMesh.visible = S.depositCoin > 0;
  if (depositCoinMesh.visible) depositCoinMesh.position.y = 2.34 - ((f % 16) / 16) * 0.3;
  M.winGlow.emissiveIntensity = 0.05 + S.windowGlow * 1.1;
  cashGroup.visible = S.cashPile > 0.03;
  cashGroup.scale.setScalar(Math.max(0.01, S.cashPile));
  treeNotes.visible = S.tornInTree > 0.05;
  sheetGroup.visible = f >= 1631 && f < 1900;
  if (sheetGroup.visible) {
    const tear = S.tear;
    sheetStrip.position.x = 0.42 + tear * 0.55;
    sheetStrip.position.y = 0.025 + tear * 0.12;
    sheetStrip.rotation.z = tear * 0.5;
    sheetStrip.visible = tear < 0.92;
    tornPiece.visible = tear >= 0.92 && f < 1858;
    sheetMain.scale.x = 1 - tear * 0.18;
  }
  // falling notes
  for (const n of fallNotes) {
    n.visible = S.notesFall > 0.03;
    if (!n.visible) continue;
    const t = ((f / 30) * 0.14 * n.userData.sp + n.userData.ph) % 1;
    n.position.set(n.userData.x + Math.sin(t * 9 + n.userData.ph * 7) * 0.7, 6.5 - t * 6.2, n.userData.z);
    n.rotation.set(t * 7, n.userData.ph * 6, t * 5);
  }
  // ambient: canopy sway, cloud drift, passing car (all periodic in 2011)
  canopies.forEach((c, i) => { c.rotation.z = per(f, 14 + i, i * 0.13) * 0.016; c.rotation.x = per(f, 11 + i, i * 0.29) * 0.012; });
  clouds.forEach((c, i) => { c.position.x = c.userData.x0 + per(f, 1, i * 0.07) * 26; });
  const carT = ((f / 2011) * 3) % 1;
  passCar.position.x = -75 + carT * 150;
  passCar.visible = carT > 0.02 && carT < 0.98;
}

function crowState(S, f) {
  const c = crowAt(f);
  poseCrow(heroCrow, c.x, c.y, c.z, c.yaw, c.pitch, c.flap, f, c.carry, c.peck, c.flap > 0.4 ? 1 : 0);
  // wire friends arrive when told (f1262+), stay through army, leave at catch
  const wireOn = f >= 1272 && f < 1640;
  wireCrows.forEach((g, i) => {
    g.visible = wireOn;
    if (!wireOn) return;
    const land = clamp((f - 1272 - i * 14) / 36);
    const x = lerp(16 + i * 3, -2.6 + i * 3.1, land), y = lerp(10.5, 7.72, land), z = lerp(8, -8.1, land);
    poseCrow(g, x, y, z, 175 + i * 24, 0.12 + Math.sin(f * 0.3 + i * 2) * 0.1, 1 - land, f + i * 9, i === 0 ? 'note' : 'coin', 0.25, 1 - land);
  });
  // flock circuit during army beat
  flockCrows.forEach((g, i) => {
    const on = S.flock > 0.03 && f < 1660;
    g.visible = on;
    if (!on) return;
    const ph = i / flockCrows.length;
    const t = ((f - 1290) / 330 + ph) % 1;                 // circuit period ~11 s
    const ang = t * Math.PI * 2;
    const cx = 1.5, cz = 3.5, rad2 = 7.5 - (i % 3) * 1.3;
    const x = cx + Math.cos(ang) * rad2, z = cz + Math.sin(ang) * rad2 * 0.72;
    const y = 5.6 + Math.sin(ang * 2 + i) * 1.1 - (i % 3) * 0.5;
    const yaw = Math.atan2(-Math.sin(ang), Math.cos(ang) * 0.72) * 180 / Math.PI + 90;
    const arrive = clamp(S.flock * 1.6 - ph * 0.7);
    const gx = lerp(34, x, arrive), gy = lerp(11, y, arrive), gz = lerp(14, z, arrive);
    poseCrow(g, gx, gy, gz, yaw, 0.05, 1, f + i * 13, i % 3 === 0 ? 'coin' : 'note', 0, 1);
  });
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false) {
      c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? 0) + 0.03, a.z);
      c.blob.scale.set(0.95 * s, 0.6 * s, 1);
    }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0;
      if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f);
  worldState(W_, f);
  crowState(W_, f);
  placeSun(L, new THREE.Vector3(...C.look));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null;
  const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const ds = fs(new THREE.MeshBasicMaterial({ map: rtNd.texture })); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : 0;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
