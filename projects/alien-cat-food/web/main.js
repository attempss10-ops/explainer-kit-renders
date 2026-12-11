import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { TOTAL, shotAt, camAt, dofAt, lightFor, actorsAt, worldAt, fxAt, alienAt } from './story.js';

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
const per = (f, k, ph = 0) => Math.sin(2 * Math.PI * (k * f / 2410 + ph));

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
for (const hx of [-11, -6.5, 18]) { const b = add(sph(1.15), M.bush, hx, 0.75, -4.2, world); b.scale.set(1.5, 0.75, 0.8); }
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
tree(10.5, -2.5, 1.0); tree(-9.5, 6.5, 0.9); tree(20, 4, 1.1); tree(-24, 3, 1.05);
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

// ---------- alien world additions ----------
const AM = {
  metal: toon({ color: '#b9c2cc' }), metalDark: toon({ color: '#7d8894' }),
  glass: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#bfe4f2', transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
  glassTank: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#cfeef8', transparent: true, opacity: 0.18, side: THREE.DoubleSide }),
  alien: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#6fce62', emissive: '#2a5a24', emissiveIntensity: 0.25 }),
  alienBelly: toon({ color: '#cdeed0' }), alienEye: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#101820', emissive: '#1c3a4a', emissiveIntensity: 0.6 }),
  bulb: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#ffe98a', emissive: '#ffca3a', emissiveIntensity: 0.9 }),
  cardboard: toon({ color: '#c99a5e' }), cheese: toon({ color: '#f2c14e' }), crust: toon({ color: '#d99a4e' }),
  pepperoni: toon({ color: '#b03030' }), fridgeM: toon({ color: '#e8ecf0' }), steel: toon({ color: '#9aa4ae' }),
  rubber: toon({ color: '#e8b13a' }), crater: toon({ color: '#5a4632' }), scorch: toon({ color: '#2e2620' }),
  suvM: toon({ color: '#17191f' }), beamM: new THREE.MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
  smokeM: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#9aa0a8', transparent: true, opacity: 0.55 }),
  screenM: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#7fd4e8', emissive: '#4fc3e8', emissiveIntensity: 0.2 }),
  skinM: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#6fce62', transparent: true, opacity: 0.75 }),
  hatM: toon({ color: '#e84a7a' }), hatM2: toon({ color: '#f2c14e' }),
};
const alienGreen = new THREE.Color('#6fce62'), alienBlue = new THREE.Color('#4a7fd4');

// driveway + hero car + bumper
{ const slab = add(new THREE.PlaneGeometry(4.2, 14.5), M.stone, 11.5, 0.025, 2.6, world, { cast: false }); slab.rotation.x = -Math.PI / 2; }
const heroCar = car(toon({ color: '#3f6fb5' })); heroCar.position.set(11.5, 0.05, 2.6); heroCar.rotation.y = Math.PI / 2;
const bumper = add(box(1.7, 0.28, 0.3), M.metalDark, 11.5, 0.18, 5.4, world); bumper.rotation.y = 0.4; bumper.visible = false;
// black SUV on street
const suv = new THREE.Group(); world.add(suv);
{
  add(tbox(4.8, 0.85, 1.95, 1.5), AM.suvM, 0, 0.78, 0, suv);
  add(tbox(2.9, 0.8, 1.85, 1.5), M.winDark, -0.25, 1.58, 0, suv);
  add(box(3.0, 0.09, 1.9), AM.suvM, -0.25, 2.02, 0, suv);
  for (const [wx, wz] of [[-1.65, 0.98], [1.65, 0.98], [-1.65, -0.98], [1.65, -0.98]]) {
    const w = add(cyl(0.42, 0.42, 0.26, 16), M.tyre, wx, 0.42, wz, suv); w.rotation.x = Math.PI / 2;
    const hub = add(cyl(0.2, 0.2, 0.28, 12), M.silver, wx, 0.42, wz, suv); hub.rotation.x = Math.PI / 2;
  }
  add(box(0.1, 0.22, 1.5), M.silver, 2.42, 0.75, 0, suv);
  suv.position.set(8.2, 0.05, 14.6);
}
// kitchen annex (open-front cutaway, east of hero house)
let fridge, fridgeFoodGroup;
{
  const g = new THREE.Group(); g.position.set(8.3, 0, -6.1); world.add(g);
  add(tbox(4.6, 3.4, 0.25, 2), M.plaster, 0, 1.7, -1.55, g);                    // back wall
  add(tbox(0.25, 3.4, 3.2, 2), M.plaster, -2.3, 1.7, 0, g);
  add(tbox(0.25, 3.4, 3.2, 2), M.plaster, 2.3, 1.7, 0, g);
  const rf = add(box(5.0, 0.22, 3.7), M.roof, 0, 3.55, 0, g); rf.rotation.x = 0.1;
  const fl = add(new THREE.PlaneGeometry(4.6, 3.2), texM(P.planks(3), 2, 2), 0, 0.04, 0, g, { cast: false }); fl.rotation.x = -Math.PI / 2;
  // counters + cabinets + sink + stove
  add(tbox(3.4, 0.95, 0.7, 1), toon({ color: '#7a9a8c' }), -0.4, 0.48, -1.15, g);
  add(box(3.5, 0.07, 0.78), M.white, -0.4, 0.99, -1.15, g);
  add(box(0.8, 0.05, 0.5), M.steel, -1.2, 1.03, -1.15, g, { cast: false });
  for (const [dx, dz] of [[0.35, -1.3], [0.75, -1.3], [0.35, -0.98], [0.75, -0.98]])
    add(cyl(0.11, 0.11, 0.03, 12), M.slotDark, dx, 1.04, dz, g, { cast: false });
  add(tbox(2.6, 0.85, 0.45, 1), toon({ color: '#8aab9c' }), -0.6, 2.55, -1.3, g); // wall cabinets
  const lamp = add(sph(0.22, 14, 10), AM.bulb, 0, 3.15, -0.4, g, { cast: false });
  add(cyl(0.02, 0.02, 0.4, 6), AM.metalDark, 0, 3.4, -0.4, g, { cast: false });
  // table + chairs
  add(cyl(0.75, 0.75, 0.07, 18), M.wood, 0.9, 0.78, 0.5, g);
  add(cyl(0.07, 0.09, 0.75, 10), M.woodDark, 0.9, 0.38, 0.5, g);
  for (const [cx, cz] of [[0.05, 0.5], [1.75, 0.5]]) { add(box(0.45, 0.06, 0.45), M.wood, cx, 0.47, cz, g); add(box(0.45, 0.55, 0.06), M.wood, cx, 0.78, cz - 0.22, g); }
  // fridge (eaten later)
  fridge = new THREE.Group(); fridge.position.set(1.75, 0, -1.05); g.add(fridge);
  add(tbox(0.95, 1.85, 0.8, 1), AM.fridgeM, 0, 0.93, 0, fridge);
  add(box(0.97, 0.04, 0.82), M.steel, 0, 1.32, 0, fridge, { cast: false });
  add(box(0.05, 0.5, 0.06), M.steel, -0.38, 1.05, 0.43, fridge);
  add(box(0.05, 0.34, 0.06), M.steel, -0.38, 1.52, 0.43, fridge);
  fridgeFoodGroup = new THREE.Group(); fridgeFoodGroup.position.set(8.3 + 1.75, 1.1, -6.1 - 0.4); world.add(fridgeFoodGroup);
  const r = P.rng(9); const foodCols = ['#d84a6a', '#f2c14e', '#7fae5a', '#e8e4da', '#c96a2c', '#b45ac9'];
  for (let i = 0; i < 14; i++) {
    const fd = add(box(0.22, 0.3, 0.22), toon({ color: foodCols[i % 6] }), (r() - 0.5) * 1.1, (r() - 0.5) * 1.2, (r() - 0.5) * 0.5, fridgeFoodGroup);
    fd.rotation.set(r(), r() * 3, r());
  }
  fridgeFoodGroup.visible = false;
}
// crater + crashed UFO
const smokePuffs = [];
let crashShip;
{
  const crater = add(cyl(2.9, 3.4, 0.22, 24), AM.crater, -6, 0.08, 1.8, world, { cast: false });
  const scorch = add(cyl(2.2, 2.6, 0.24, 24), AM.scorch, -6, 0.1, 1.8, world, { cast: false });
  const r = P.rng(14);
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 2.6 + r() * 1.3;
    const rock = add(sph(0.16 + r() * 0.22, 8, 6), AM.crater, -6 + Math.cos(a) * d, 0.14, 1.8 + Math.sin(a) * d, world); rock.scale.y = 0.65; }
  crashShip = new THREE.Group(); crashShip.position.set(-6, 0.55, 1.8); crashShip.rotation.set(0.16, 0.5, 0.22); world.add(crashShip);
  const disc = add(sph(2.2, 28, 16), AM.metal, 0, 0, 0, crashShip); disc.scale.set(1, 0.3, 1);
  const domeTop = add(sph(0.95, 22, 14), AM.glass, 0, 0.42, 0, crashShip); domeTop.scale.y = 0.75; domeTop.castShadow = false;
  add(cyl(1.0, 1.15, 0.3, 22), AM.metalDark, 0, 0.3, 0, crashShip);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2;
    add(sph(0.11, 10, 8), AM.bulb, Math.cos(a) * 2.05, -0.05, Math.sin(a) * 2.05, crashShip, { cast: false }); }
  const hatchLid = add(cyl(0.55, 0.55, 0.09, 18), AM.metalDark, 0.9, 0.75, 0.7, crashShip); hatchLid.rotation.z = 0.9;
  for (let i = 0; i < 7; i++) {
    const s = add(sph(0.32 + i * 0.07, 12, 9), AM.smokeM.clone(), -6.6 + (r() - 0.5), 1.1 + i * 0.42, 1.2 + (r() - 0.5), world, { cast: false });
    s.userData.ph = i / 7; smokePuffs.push(s);
  }
}
// bubble dome + hose + gloves + zipper + steel hatch
let domeMesh, zipL, zipR, hatchMesh, gloveL, gloveR;
{
  const g = new THREE.Group(); g.position.set(0, 0, 2); world.add(g);
  add(cyl(1.85, 1.95, 0.22, 28), M.woodDark, 0, 0.11, 0, g);
  const floor = add(cyl(1.7, 1.7, 0.06, 28), toon({ color: '#a8c98a' }), 0, 0.24, 0, g, { cast: false });
  domeMesh = add(new THREE.SphereGeometry(1.72, 30, 18, 0, Math.PI * 2, 0, Math.PI / 2), AM.glass, 0, 0.24, 0, g, { cast: false });
  domeMesh.userData.ndSkip = true; domeMesh.renderOrder = 4;
  const rim = add(new THREE.TorusGeometry(1.72, 0.055, 10, 40), AM.steel, 0, 0.26, 0, g); rim.rotation.x = Math.PI / 2;
  // glove ports front
  const makeGlove = (sx) => {
    const port = new THREE.Group(); port.position.set(sx * 0.98, 0.82, 1.34); port.rotation.x = 0.5; g.add(port);
    const ring = add(new THREE.TorusGeometry(0.15, 0.035, 10, 22), AM.steel, 0, 0, 0, port);
    const cuff = add(cyl(0.12, 0.145, 0.34, 14, true), AM.rubber, 0, 0, -0.16, port); cuff.rotation.x = Math.PI / 2;
    const hand = add(sph(0.115, 14, 10), AM.rubber, 0, -0.02, -0.4, port); hand.scale.set(0.9, 1.05, 1.25);
    for (let i = -1; i <= 1; i++) { const fg = add(cyl(0.032, 0.028, 0.2, 8), AM.rubber, i * 0.06, -0.03, -0.56, port); fg.rotation.x = Math.PI / 2 - 0.25; }
    return port;
  };
  gloveL = makeGlove(-1); gloveR = makeGlove(1);
  // zipper seam front (two strips that part)
  zipL = add(box(0.045, 1.15, 0.04), AM.metalDark, -0.035, 0.82, 1.7, g);
  zipR = add(box(0.045, 1.15, 0.04), AM.metalDark, 0.035, 0.82, 1.7, g);
  zipL.rotation.x = zipR.rotation.x = -0.18;
  // steel hatch on right side
  hatchMesh = new THREE.Group(); hatchMesh.position.set(1.62, 0.95, 0.55); hatchMesh.rotation.y = Math.PI / 2 - 0.32; g.add(hatchMesh);
  add(cyl(0.52, 0.52, 0.1, 24), AM.steel, 0, 0, 0, hatchMesh).rotation.x = Math.PI / 2;
  const wheel = add(new THREE.TorusGeometry(0.26, 0.04, 10, 24), AM.metalDark, 0, 0, 0.14, hatchMesh);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(sph(0.045, 8, 6), AM.metalDark, Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.06, hatchMesh, { cast: false }); }
  hatchMesh.visible = false;
  // hose to ship (corrugated tube)
  const hosePts = [new THREE.Vector3(-1.4, 0.55, 1.2), new THREE.Vector3(-2.8, 0.32, 0.9),
    new THREE.Vector3(-4.2, 0.4, 1.1), new THREE.Vector3(-5.2, 0.75, 1.5)];
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hosePts), 32, 0.13, 10), toon({ color: '#8a94a0' }));
  hose.castShadow = true; world.add(hose);
  for (let i = 0; i <= 12; i++) {
    const p = new THREE.CatmullRomCurve3(hosePts).getPoint(i / 12);
    const ring = add(new THREE.TorusGeometry(0.145, 0.03, 8, 16), AM.metalDark, p.x, p.y, p.z, world, { cast: false });
    ring.rotation.y = Math.PI / 2 - 0.3;
  }
  // alien bed + toy ball inside
  add(box(0.95, 0.18, 0.6), toon({ color: '#7b5ac9' }), -0.75, 0.36, -0.75, g);
  add(sph(0.17, 14, 10), M.red, 0.95, 0.42, -0.8, g);
}
// food props inside dome front
let catBowlGroup, pizzaSliceMesh, pizzaBoxMesh, monitorGroup;
{
  catBowlGroup = new THREE.Group(); catBowlGroup.position.set(0, 0.27, 3.25); world.add(catBowlGroup);
  add(cyl(0.3, 0.2, 0.14, 18), toon({ color: '#3f7a8c' }), 0, 0.07, 0, catBowlGroup);
  for (let i = 0; i < 9; i++) add(sph(0.055, 8, 6), toon({ color: '#8a5a34' }), (Math.random() - 0.5) * 0.34, 0.15, (Math.random() - 0.5) * 0.34, catBowlGroup, { cast: false });
  const tin = add(cyl(0.14, 0.14, 0.24, 16), M.silver, 0.48, 0.12, 0.1, catBowlGroup);
  add(cyl(0.145, 0.145, 0.11, 16), toon({ color: '#c96a2c' }), 0.48, 0.12, 0.1, catBowlGroup, { cast: false });
  pizzaBoxMesh = new THREE.Group(); pizzaBoxMesh.position.set(0, 0.3, 3.3); world.add(pizzaBoxMesh);
  add(box(0.85, 0.09, 0.85), AM.cardboard, 0, 0.05, 0, pizzaBoxMesh);
  const lidB = add(box(0.85, 0.04, 0.85), AM.cardboard, 0, 0.3, -0.62, pizzaBoxMesh); lidB.rotation.x = -1.15;
  const pie = add(cyl(0.37, 0.37, 0.045, 22), AM.cheese, 0, 0.12, 0, pizzaBoxMesh);
  for (let i = 0; i < 7; i++) { const a = i * 2.4; add(cyl(0.06, 0.06, 0.02, 12), AM.pepperoni, Math.cos(a) * 0.2, 0.15, Math.sin(a) * 0.2, pizzaBoxMesh, { cast: false }); }
  pizzaBoxMesh.visible = false;
  pizzaSliceMesh = new THREE.Group(); pizzaSliceMesh.position.set(0.55, 0.8, 3.2); world.add(pizzaSliceMesh);
  const wedge = add(new THREE.ConeGeometry(0.34, 0.72, 3), AM.cheese, 0, 0, 0, pizzaSliceMesh); wedge.rotation.set(Math.PI/2, 0, Math.PI); wedge.scale.set(1, 1, 0.16);
  for (const [px,py] of [[-0.12,0.14],[0.13,0.1],[0,-0.16]]) add(cyl(0.055,0.055,0.03,12), AM.pepperoni, px, py, 0.05, pizzaSliceMesh, {cast:false}).rotation.x = Math.PI/2;
  pizzaSliceMesh.visible = false;
  monitorGroup = new THREE.Group(); monitorGroup.position.set(0.78, 0.27, 1.35); world.add(monitorGroup);
  add(box(0.5, 0.42, 0.5), M.wood, 0, 0.21, 0, monitorGroup);
  add(tbox(0.42, 0.55, 0.14, 0.6), M.white, 0, 0.72, 0, monitorGroup);
  const scr = add(box(0.32, 0.4, 0.03), AM.screenM, 0, 0.74, 0.085, monitorGroup, { cast: false });
  const ant = add(cyl(0.012, 0.012, 0.55, 6), AM.metalDark, 0.16, 1.2, 0, monitorGroup); ant.rotation.z = -0.35;
  monitorGroup.visible = false;
}
// porch pizza stacks
const pizzaStackGroup = new THREE.Group(); pizzaStackGroup.position.set(3.2, 0, -4.15); world.add(pizzaStackGroup);
{
  for (const sx of [-0.62, 0.62]) for (let i = 0; i < 10; i++) {
    const b = add(box(0.92, 0.11, 0.92), AM.cardboard, sx + (i % 2 ? 0.035 : -0.03), 0.14 + i * 0.115, (i % 3 - 1) * 0.03, pizzaStackGroup);
    b.rotation.y = (i % 2 ? 0.06 : -0.05);
  }
  pizzaStackGroup.visible = false;
}
// delivery scooter (leaves at dawn)
const scooter = new THREE.Group(); world.add(scooter);
{
  add(box(1.15, 0.42, 0.5), M.red, 0, 0.48, 0, scooter);
  add(box(0.55, 0.55, 0.55), AM.cardboard, -0.55, 0.95, 0, scooter);
  for (const wx of [-0.48, 0.52]) { const w = add(cyl(0.24, 0.24, 0.14, 14), M.tyre, wx, 0.24, 0, scooter); w.rotation.x = Math.PI / 2; }
  const bar = add(cyl(0.03, 0.03, 0.75, 8), AM.metalDark, 0.62, 0.95, 0, scooter); bar.rotation.z = 0.35;
  scooter.position.set(4.6, 0.05, 6.5); scooter.visible = false;
}
// glass tank with replica backyard
{
  const g = new THREE.Group(); g.position.set(-20, 0, 2); world.add(g);
  add(tbox(7.6, 0.55, 5.6, 2), M.woodDark, 0, 0.28, 0, g);                       // plinth
  const lawn = add(new THREE.PlaneGeometry(7.0, 5.0), texM(P.grass(11), 8, 6), 0, 0.57, 0, g, { cast: false }); lawn.rotation.x = -Math.PI / 2;
  // mini house
  const mh = new THREE.Group(); mh.position.set(-1.4, 0.57, -1.55); g.add(mh);
  add(tbox(3.4, 2.0, 1.9, 1.2), M.plaster, 0, 1.0, 0, mh);
  const mrf = add(new THREE.ConeGeometry(2.35, 1.05, 4), M.roof, 0, 2.5, 0, mh); mrf.rotation.y = Math.PI / 4; mrf.scale.set(1.05, 1, 0.62);
  add(box(0.5, 1.0, 0.08), M.door, 0.8, 0.5, 0.98, mh, { cast: false });
  add(box(0.62, 0.72, 0.08), M.winGlass, -0.7, 1.25, 0.98, mh, { cast: false });
  // mini fence + tree + crater disc
  for (let x = -3.3; x <= 3.3; x += 0.55) add(box(0.07, 0.5, 0.04), M.white, x, 0.82, 2.35, g, { cast: false });
  add(box(6.8, 0.06, 0.04), M.white, 0, 0.98, 2.35, g, { cast: false });
  add(cyl(0.09, 0.16, 1.5, 8), M.trunk, 2.6, 1.3, -1.2, g);
  const mc = add(sph(0.85, 14, 10), M.leaf, 2.6, 2.35, -1.2, g); mc.scale.y = 0.85;
  add(cyl(0.85, 1.0, 0.1, 20), AM.crater, 1.9, 0.62, 0.9, g, { cast: false });
  // cat food bowl beside hero
  add(cyl(0.34, 0.23, 0.16, 18), toon({ color: '#3f7a8c' }), 1.15, 0.65, 1.15, g);
  for (let i = 0; i < 8; i++) add(sph(0.06, 8, 6), toon({ color: '#8a5a34' }), 1.15 + (Math.random() - 0.5) * 0.36, 0.74, 1.15 + (Math.random() - 0.5) * 0.36, g, { cast: false });
  // glass walls + seams + top rim
  const wall = (w, h, x, y, z, ry) => { const m = add(new THREE.PlaneGeometry(w, h), AM.glassTank, x, y, z, g, { cast: false });
    m.rotation.y = ry; m.userData.ndSkip = true; m.renderOrder = 5; return m; };
  wall(7.4, 3.9, 0, 2.5, 2.62, 0); wall(7.4, 3.9, 0, 2.5, -2.62, Math.PI);
  wall(5.25, 3.9, -3.7, 2.5, 0, Math.PI / 2); wall(5.25, 3.9, 3.7, 2.5, 0, -Math.PI / 2);
  for (const [sx, sz] of [[-3.7, -2.62], [3.7, -2.62], [-3.7, 2.62], [3.7, 2.62]])
    add(box(0.09, 3.95, 0.09), AM.metalDark, sx, 2.5, sz, g, { cast: false });
  add(box(7.55, 0.12, 0.12), AM.metalDark, 0, 4.48, 2.62, g, { cast: false });
  add(box(7.55, 0.12, 0.12), AM.metalDark, 0, 4.48, -2.62, g, { cast: false });
  add(box(0.12, 0.12, 5.35), AM.metalDark, -3.7, 4.48, 0, g, { cast: false });
  add(box(0.12, 0.12, 5.35), AM.metalDark, 3.7, 4.48, 0, g, { cast: false });
}
// BOUNCY HOUSE sign + agent shoes
let signGroup, shoesGroup;
{
  signGroup = new THREE.Group(); signGroup.position.set(5.0, 0, 7.6); signGroup.rotation.y = 0.5; world.add(signGroup);
  add(box(0.09, 1.15, 0.09), M.woodDark, -0.75, 0.58, 0, signGroup);
  add(box(0.09, 1.15, 0.09), M.woodDark, 0.75, 0.58, 0, signGroup);
  const c = document.createElement('canvas'); c.width = 640; c.height = 300;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#f7ead0'; ctx.fillRect(0, 0, 640, 300);
  ctx.strokeStyle = '#b03030'; ctx.lineWidth = 16; ctx.strokeRect(14, 14, 612, 272);
  ctx.fillStyle = '#b03030'; ctx.font = 'bold 92px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('BOUNCY', 320, 128); ctx.fillText('HOUSE', 320, 238);
  const board = add(box(1.95, 0.92, 0.07), new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(c) }), 0, 1.35, 0, signGroup);
  signGroup.visible = false;
  shoesGroup = new THREE.Group(); shoesGroup.position.set(4.55, 0.05, 7.9); world.add(shoesGroup);
  for (const sx of [-0.22, 0.22]) { add(box(0.17, 0.11, 0.42), M.slotDark, sx, 0.06, 0, shoesGroup); add(box(0.18, 0.05, 0.44), M.white, sx, 0.025, 0, shoesGroup); }
  shoesGroup.visible = false;
}
// finale UFO + beam + moon
let finaleShip, beamMesh, moonMesh;
{
  finaleShip = new THREE.Group(); world.add(finaleShip);
  const disc = add(sph(3.6, 30, 18), AM.metal, 0, 0, 0, finaleShip); disc.scale.set(1, 0.3, 1);
  const domeTop = add(sph(1.5, 24, 16), AM.glass, 0, 0.68, 0, finaleShip); domeTop.scale.y = 0.75; domeTop.castShadow = false;
  add(cyl(1.6, 1.85, 0.45, 24), AM.metalDark, 0, 0.45, 0, finaleShip);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2;
    add(sph(0.17, 10, 8), AM.bulb, Math.cos(a) * 3.35, -0.08, Math.sin(a) * 3.35, finaleShip, { cast: false }); }
  finaleShip.position.set(0, 60, 1);
  beamMesh = new THREE.Mesh(new THREE.ConeGeometry(2.6, 13, 26, 1, true), AM.beamM);
  beamMesh.position.set(0.6, 6.5, 2.6); beamMesh.userData.ndSkip = true; beamMesh.renderOrder = 6; world.add(beamMesh);
  moonMesh = add(sph(6, 20, 14), new THREE.MeshBasicMaterial({ color: '#f4f0dc', fog: false }), -70, 62, -120, world, { cast: false });
  moonMesh.userData.ndSkip = true;
}

// ---------- alien builder (original design) ----------
function makeAlien() {
  const g = new THREE.Group();
  const bodyG = new THREE.Group(); g.add(bodyG);
  const mat = AM.alien.clone();
  const body = add(sph(0.34, 20, 16), mat, 0, 0.42, 0, bodyG); body.scale.set(0.92, 1.18, 0.88);
  const belly = add(sph(0.25, 18, 14), AM.alienBelly, 0, 0.36, 0.17, bodyG); belly.scale.set(0.85, 1.1, 0.7);
  const headG = new THREE.Group(); headG.position.set(0, 0.92, 0.02); bodyG.add(headG);
  const head = add(sph(0.4, 24, 18), mat, 0, 0.1, 0, headG); head.scale.set(1.08, 0.92, 0.95);
  const chin = add(sph(0.2, 16, 12), mat, 0, -0.16, 0.14, headG); chin.scale.set(0.9, 0.8, 0.9);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eye = add(sph(0.105, 16, 14), AM.alienEye, sx * 0.17, 0.16, 0.33, headG, { cast: false });
    eye.scale.set(0.78, 1.45, 0.55); eye.rotation.z = sx * -0.28; eyes.push(eye);
    add(sph(0.028, 8, 6), M.white, sx * 0.14, 0.26, 0.4, headG, { cast: false });
  }
  const mouth = add(new THREE.TorusGeometry(0.09, 0.022, 8, 18, Math.PI), toon({ color: '#2a4a2a' }), 0, -0.13, 0.34, headG, { cast: false });
  mouth.rotation.z = Math.PI; mouth.rotation.x = -0.25;
  const antennae = [];
  for (const sx of [-1, 1]) {
    const ant = new THREE.Group(); ant.position.set(sx * 0.16, 0.42, 0); headG.add(ant);
    const stalk = add(cyl(0.02, 0.028, 0.42, 8), mat, sx * 0.07, 0.19, 0, ant); stalk.rotation.z = sx * -0.35;
    add(sph(0.075, 12, 10), AM.bulb, sx * 0.15, 0.42, 0, ant, { cast: false });
    antennae.push(ant);
  }
  const arms = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * 0.3, 0.62, 0.02); bodyG.add(pivot);
    const arm = add(cyl(0.045, 0.035, 0.62, 10), mat, sx * 0.1, -0.28, 0, pivot); arm.rotation.z = sx * 0.32;
    const hand = add(sph(0.09, 12, 10), mat, sx * 0.2, -0.58, 0.02, pivot); hand.scale.set(0.9, 1.1, 0.7);
    for (let i = -1; i <= 1; i++) {
      const fg = add(cyl(0.016, 0.013, 0.17, 7), mat, sx * 0.2 + i * 0.055, -0.72, 0.04, pivot);
      fg.rotation.z = i * 0.35;
    }
    arms.push(pivot);
  }
  const legs = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(sx * 0.14, 0.16, 0); bodyG.add(leg);
    add(cyl(0.055, 0.045, 0.3, 10), mat, 0, -0.1, 0, leg);
    const foot = add(sph(0.11, 12, 9), mat, 0, -0.26, 0.07, leg); foot.scale.set(0.95, 0.45, 1.5);
    legs.push(leg);
  }
  // party hat + fishbowl (toggled)
  const hat = new THREE.Group(); hat.position.set(0.12, 0.52, 0); hat.rotation.z = -0.22; headG.add(hat);
  add(new THREE.ConeGeometry(0.24, 0.62, 18), AM.hatM, 0, 0.3, 0, hat);
  const stripe = add(new THREE.ConeGeometry(0.17, 0.3, 18), AM.hatM2, 0, 0.32, 0, hat);
  add(sph(0.09, 12, 10), M.white, 0, 0.65, 0, hat);
  hat.visible = false;
  const bowl = add(sph(0.56, 24, 18), AM.glass, 0, 0.12, 0.02, headG, { cast: false });
  bowl.userData.ndSkip = true; bowl.renderOrder = 5; bowl.visible = false;
  const bowlRim = add(new THREE.TorusGeometry(0.3, 0.035, 10, 24), AM.steel, 0, -0.38, 0.02, headG);
  bowlRim.rotation.x = Math.PI / 2; bowlRim.visible = false;
  g.userData = { bodyG, headG, arms, legs, antennae, mouth, mat, hat, bowl, bowlRim, belly };
  scene.add(g);
  return g;
}
const alien = makeAlien();
// shed skin (flat translucent copy silhouette)
const shedSkin = makeAlien();
shedSkin.traverse((o) => { if (o.isMesh) { o.material = AM.skinM; o.castShadow = false; } });
shedSkin.position.set(0.7, 0.04, 4.1); shedSkin.rotation.set(-Math.PI / 2 + 0.12, 0, 0.5);
shedSkin.scale.set(1.45, 1.45, 0.16); shedSkin.visible = false;

function poseAlien(A, f) {
  const u = alien.userData;
  alien.visible = A.visible;
  alien.position.set(A.x, A.y, A.z);
  alien.rotation.y = rx(A.yaw);
  const splat = A.splat;
  const sy = A.scale * (1 - Math.max(0, splat) * 0.82) * (1 + Math.min(0, splat) * -0.35);
  const sxz = A.scale * (1 + Math.max(0, splat) * 0.85);
  alien.scale.set(sxz, sy, sxz);
  u.mat.color.copy(alienGreen).lerp(alienBlue, A.blue);
  u.mat.emissive.set('#2a5a24').lerp(new THREE.Color('#1c2f5a'), A.blue);
  const wheeze = A.wheeze || 0;
  u.bodyG.scale.set(1 + wheeze * 0.05, 1 - wheeze * 0.04, 1 + wheeze * 0.05);
  u.headG.rotation.x = A.blue * 0.38 - (A.mouth > 0.6 ? 0.22 : 0);
  u.headG.rotation.z = Math.sin(f * 0.11) * 0.05 + (A.arm === 4 ? Math.sin(f * 0.3) * 0.08 : 0);
  u.mouth.scale.set(0.7 + A.mouth * 0.9, 0.5 + A.mouth * 1.5, 1);
  u.belly.scale.set(0.85 + (A.growl || 0) * 0.22, 1.1 + (A.growl || 0) * 0.18, 0.7 + (A.growl || 0) * 0.3);
  u.hat.visible = A.hat; u.bowl.visible = A.fishbowl; u.bowlRim.visible = A.fishbowl;
  const armPose = {
    0: [0.15, -0.15], 1: [2.5, 2.5], 2: [0.95, -0.95], 3: [1.35, -0.4],
    4: [0.2, -2.75], 5: [2.9, -2.9], 6: [1.15, -0.3],
  }[A.arm] || [0.15, -0.15];
  const tap = A.arm === 6 ? Math.sin(f * 1.15) * 0.35 : 0;
  const wave = A.arm === 4 ? Math.sin(f * 0.42) * 0.45 : 0;
  u.arms[0].rotation.x = -armPose[0] + tap;
  u.arms[1].rotation.x = armPose[1] + wave;
  u.arms[0].rotation.z = 0.18; u.arms[1].rotation.z = -0.18;
  u.antennae[0].rotation.z = Math.sin(f * 0.21) * 0.1;
  u.antennae[1].rotation.z = Math.sin(f * 0.21 + 1.4) * 0.1;
  const bob = A.arm === 5 || A.y > 0.3 ? Math.sin(f * 0.5) * 0.03 : Math.sin(f * 0.16) * 0.012;
  u.bodyG.position.y = bob;
}

function worldState(S, f) {
  const A = alienAt(f);
  domeMesh.position.y = 0.24 + (1 - S.dome) * 2.6;
  domeMesh.visible = S.dome > 0.02;
  zipL.position.x = -0.05 - S.zipOpen * 0.55; zipR.position.x = 0.05 + S.zipOpen * 0.55;
  zipL.rotation.z = S.zipOpen * 0.5; zipR.rotation.z = -S.zipOpen * 0.5;
  hatchMesh.visible = S.hatch > 0.03;
  hatchMesh.scale.setScalar(Math.max(0.01, S.hatch));
  gloveL.rotation.x = 0.5 - (f >= 300 && f < 437 ? 0.35 : 0);
  gloveR.rotation.x = 0.5 - (f >= 300 && f < 437 ? 0.35 : 0);
  catBowlGroup.visible = S.catBowl > 0.03;
  catBowlGroup.position.z = 3.25 + (f >= 655 ? clamp((f - 655) / 35) * 0.55 : 0);
  pizzaSliceMesh.visible = S.pizzaSlice > 0.03;
  if (pizzaSliceMesh.visible) {
    const t = clamp((f - 722) / 23);
    pizzaSliceMesh.position.set(lerp(0.55, A.x, t), lerp(0.8, 1.05, t), lerp(3.2, A.z + 0.4, t));
    pizzaSliceMesh.scale.setScalar(Math.max(0.01, 1 - t * 0.95));
    pizzaSliceMesh.rotation.y = f * 0.06;
  }
  pizzaBoxMesh.visible = S.pizzaBox > 0.03;
  if (pizzaBoxMesh.visible) {
    const t = clamp((f - 745) / 23);
    pizzaBoxMesh.position.set(lerp(0, A.x, t), lerp(0.3, 0.8, t), lerp(3.3, A.z + 0.3, t));
    pizzaBoxMesh.scale.setScalar(Math.max(0.01, 1 - t * 0.95));
    pizzaBoxMesh.rotation.y = t * 2.2;
  }
  monitorGroup.visible = S.monitor > 0.03;
  AM.screenM.emissiveIntensity = 0.2 + S.monitorGlow * 1.6;
  pizzaStackGroup.visible = S.pizzaStack > 0.03;
  pizzaStackGroup.scale.y = Math.max(0.01, S.pizzaStack);
  scooter.visible = f >= 882 && f < 985;
  if (scooter.visible) scooter.position.x = 4.6 + clamp((f - 920) / 60) * 26;
  fridgeFoodGroup.visible = S.fridgeFood > 0.03;
  if (fridgeFoodGroup.visible) {
    const t = clamp((f - 1135) / 40);
    fridgeFoodGroup.position.set(lerp(10.05, 7.6, t), lerp(1.1, 0.95, t), lerp(-6.5, -4.8, t));
    fridgeFoodGroup.scale.setScalar(Math.max(0.01, 1 - t * 0.9));
    fridgeFoodGroup.rotation.y = f * 0.05;
  }
  fridge.visible = S.fridge > 0.03;
  if (fridge.visible && f >= 1175) {
    const t = clamp((f - 1175) / 25);
    fridge.position.set(lerp(1.75, -0.7, t), lerp(0, 0.55, t), lerp(-1.05, 0.9, t));
    fridge.scale.setScalar(Math.max(0.01, 1 - t * 0.95));
    fridge.rotation.y = t * 2.6;
  }
  shedSkin.visible = S.shedSkin > 0.03;
  heroCar.visible = S.car > 0.03;
  if (heroCar.visible && f >= 1490) {
    const t = clamp((f - 1490) / 55);
    heroCar.position.set(lerp(11.5, 4.6, t), lerp(0.05, 2.4, t), lerp(2.6, 4.9, t));
    heroCar.scale.setScalar(Math.max(0.01, 1 - t * 0.96));
    heroCar.rotation.y = Math.PI / 2 + t * 2.4;
  }
  bumper.visible = f >= 1545;
  signGroup.visible = S.sign > 0.03;
  shoesGroup.visible = S.shoesOff > 0.03;
  suv.visible = S.suv > 0.03;
  if (suv.visible && f >= 1862) {
    const t = clamp((f - 1885) / 33), lift = S.suvLift;
    suv.position.set(lerp(8.2, 3.4, lift), lerp(0.05, 2.5, lift) - t * 0.4, lerp(14.6, 5.6, lift));
    suv.scale.setScalar(Math.max(0.01, 1 - t * 0.96));
    suv.rotation.y = lift * 0.7 + t * 2.0;
    suv.rotation.z = lift * 0.14;
  }
  finaleShip.position.set(0.4, S.ufoY, 1.6);
  finaleShip.rotation.y = f * 0.004;
  AM.beamM.opacity = S.beam * 0.34;
  beamMesh.visible = S.beam > 0.02;
  beamMesh.scale.x = beamMesh.scale.z = 0.4 + S.beam * 0.6;
  M.winGlow.emissiveIntensity = 0.05 + S.nightWin * 1.15;
  smokePuffs.forEach((s, i) => {
    s.visible = S.smoke > 0.03;
    const t = ((f / 90) + s.userData.ph) % 1;
    s.position.y = 1.0 + t * 3.2;
    s.position.x = -6.6 + t * 0.9 + Math.sin(f * 0.05 + i) * 0.12;
    s.scale.setScalar((0.7 + t * 1.5) * S.smoke);
    s.material.opacity = 0.5 * (1 - t) * S.smoke;
  });
  // ambient periodic in 2410 (loop-back match)
  canopies.forEach((c, i) => { c.rotation.z = per(f, 14 + i, i * 0.13) * 0.016; c.rotation.x = per(f, 11 + i, i * 0.29) * 0.012; });
  clouds.forEach((c, i) => { c.position.x = c.userData.x0 + per(f, 1, i * 0.07) * 26; });
  const carT = ((f / 2410) * 3) % 1;
  passCar.position.x = -75 + carT * 150;
  passCar.visible = carT > 0.02 && carT < 0.98;
  poseAlien(A, f);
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
