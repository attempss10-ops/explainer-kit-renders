import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { TOTAL, shotAt, camAt, dofAt, lightFor, actorsAt, worldAt, fxAt, roadZ, roadYaw } from './story.js';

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
const per = (f, k, ph = 0) => Math.sin(2 * Math.PI * (k * f / TOTAL + ph));

const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  grass: texM(P.grass(6), 80, 80), stone: texM(P.stone(4), 4, 4),
  plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1), plaster3: texM(P.plaster(24, 200), 1, 1),
  roof: texM(P.roof(9), 3, 3), plank: texM(P.planks(1), 1, 2),
  trunk: toon({ color: '#6a4a32' }), leaf: toon({ color: '#4d7d34' }), leaf2: toon({ color: '#5d8f3c' }), bush: toon({ color: '#557f36' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#8cb468' }),
  asphalt: toon({ color: '#3d4048' }), line: toon({ color: '#e8e4d8' }), kerb: toon({ color: '#9a978e' }),
  wood: toon({ color: '#8a5a34' }), woodDark: toon({ color: '#654222' }),
  winDark: toon({ color: '#2c3e50' }),
  winGlass: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#9fc4d8', emissive: '#b8d8e8', emissiveIntensity: 0.18 }),
  white: toon({ color: '#f2ede2' }), red: toon({ color: '#b03030' }), orange: toon({ color: '#e07a1e' }),
  steel: toon({ color: '#aeb6c2' }), steelDark: toon({ color: '#5a6270' }), chrome: toon({ color: '#d8dee8' }),
  tyre: toon({ color: '#1d1f24' }), hub: toon({ color: '#c8ccd4' }),
  cabHero: toon({ color: '#c0303a' }), cabMilk: toon({ color: '#2b5da8' }),
  tankHero: toon({ color: '#e8e2d4' }), tankMilk: toon({ color: '#f4f6f8' }),
  stripeHero: toon({ color: '#c0303a' }), stripeMilk: toon({ color: '#2b5da8' }),
  petrol: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#dd7a16', emissive: '#6a3404', emissiveIntensity: 0.45 }),
  petrolTop: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#f09a2e', emissive: '#7a4206', emissiveIntensity: 0.5 }),
  milk: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#fbf7ec', emissive: '#8a8474', emissiveIntensity: 0.22 }),
  milkTop: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#ffffff', emissive: '#9a9484', emissiveIntensity: 0.25 }),
  shellGlass: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#cfe4ee', transparent: true, opacity: 0.22, depthWrite: false }),
  wall: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#7a8698', side: THREE.DoubleSide }), holeDark: toon({ color: '#23262e' }),
  jet: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#ffe9b8', emissive: '#a87a20', emissiveIntensity: 0.5, transparent: true, opacity: 0.9 }),
  ghost: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#9ab8a0', transparent: true, opacity: 0.45, depthWrite: false }),
  rot: toon({ color: '#4d7d34' }), placard: toon({ color: '#e07a1e' }),
  barn: toon({ color: '#a83a32' }), silo: toon({ color: '#c8ccd4' }),
  cowW: toon({ color: '#f2ede2' }), cowB: toon({ color: '#3a2e28' }),
  carA: toon({ color: '#3f6fb5' }), carB: toon({ color: '#e8b13a' }), carC: toon({ color: '#3f7a4a' }),
  lampOff: toon({ color: '#3a3f4a' }),
  lampR: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#e83a30', emissive: '#c01810', emissiveIntensity: 1.4 }),
  lampA: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#f2a03c', emissive: '#c07010', emissiveIntensity: 1.2 }),
  lampG: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#3ac95e', emissive: '#189a3a', emissiveIntensity: 1.2 }),
  brakeOn: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#ff4038', emissive: '#d01810', emissiveIntensity: 1.6 }),
  brakeOff: toon({ color: '#7a201c' }),
  headlamp: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#fff3c8', emissive: '#e8c86a', emissiveIntensity: 0.7 }),
};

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
const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n);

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
scene.fog = new THREE.Fog('#ffffff', 80, 750);

const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250;
    m.position.set(Math.cos(a) * d + 60, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; m.userData.x0 = m.position.x; scene.add(m); clouds.push(m);
  } }

// ---------- continuous road world ----------
const world = new THREE.Group(); scene.add(world);
{ const g = add(new THREE.PlaneGeometry(900, 500), M.grass, 60, 0, 0, world, { cast: false });
  g.rotation.x = -Math.PI / 2;
  // main road segments following S-bend, extends far beyond frame both ways
  for (let x = -90; x < 230; x += 5) {
    const zc = roadZ(x + 2.5), yaw = rx(-roadYaw(x + 2.5));
    const seg = add(new THREE.PlaneGeometry(5.4, 8.6), M.asphalt, x + 2.5, 0.03, zc, world, { cast: false });
    seg.rotation.x = -Math.PI / 2; seg.rotation.z = yaw;
    const dash = add(box(2.0, 0.03, 0.18), M.line, x + 2.5, 0.055, zc, world, { cast: false });
    dash.rotation.y = -yaw;
    for (const sd of [-1, 1]) {
      const pav = add(tbox(5.4, 0.14, 2.6, 3), M.stone, x + 2.5, 0.07, zc + sd * 5.6, world, { cast: false });
      pav.rotation.y = -yaw;
    }
  }
  // cross road at intersection x=14
  const cross = add(new THREE.PlaneGeometry(8.6, 160), M.asphalt, 14, 0.035, 0, world, { cast: false });
  cross.rotation.x = -Math.PI / 2;
  for (let z = -76; z < 80; z += 4.4) { if (Math.abs(z) < 6) continue; add(box(0.18, 0.03, 2.0), M.line, 14, 0.06, z, world, { cast: false }); }
  add(box(0.5, 0.04, 7.6), M.line, 9.3, 0.06, 0, world, { cast: false }); // stop line
  // zebra crossing
  for (let i = -3; i <= 3; i++) add(box(1.6, 0.04, 0.7), M.line, 11.2, 0.06, i * 1.15, world, { cast: false });
  // milk-station stop line
  add(box(0.5, 0.04, 7.6), M.line, 168, 0.06, roadZ(168), world, { cast: false });
}
function building(x, z, w, d, h, mat, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
  add(tbox(w, h, d, 2.2), mat, 0, h / 2, 0, g);
  const rf = add(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.5, h * 0.34, 4), M.roof, 0, h + h * 0.17, 0, g);
  rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
  for (let i = 0; i < Math.floor(w / 2.2); i++) for (let j = 0; j < Math.floor(h / 2.4); j++) {
    add(box(1.0, 1.2, 0.1), M.white, -w / 2 + 1.4 + i * 2.2, 1.6 + j * 2.4, d / 2 + 0.04, g, { cast: false });
    add(box(0.85, 1.05, 0.12), M.winGlass, -w / 2 + 1.4 + i * 2.2, 1.6 + j * 2.4, d / 2 + 0.05, g, { cast: false });
  }
  return g;
}
building(-24, -15, 11, 7, 7, M.plaster); building(-8, -16, 9, 7, 5.6, M.plaster2);
building(28, -15, 10, 7, 6.4, M.plaster3); building(42, -16, 9, 7, 5.4, M.plaster);
building(-20, 27, 10, 7, 6, M.plaster3, Math.PI); building(30, 27, 9, 7, 5.6, M.plaster2, Math.PI);
building(70, -15, 10, 7, 6, M.plaster2); building(84, 28, 9, 7, 5.4, M.plaster, Math.PI);
// petrol station near intersection
{ const g = new THREE.Group(); g.position.set(-16, 0, -11); world.add(g);
  add(tbox(11, 0.35, 7, 2), M.white, 0, 4.6, 0, g);
  add(box(11.2, 0.5, 7.2), M.red, 0, 4.25, 0, g);
  for (const [px, pz] of [[-4.8, -2.8], [4.8, -2.8], [-4.8, 2.8], [4.8, 2.8]]) add(cyl(0.14, 0.14, 4.4, 8), M.steel, px, 2.2, pz, g);
  for (const px of [-2.6, 0, 2.6]) {
    add(tbox(0.7, 1.5, 0.55, 0.7), M.red, px, 0.75, 0, g);
    add(box(0.5, 0.45, 0.06), M.winGlass, px, 1.12, 0.3, g, { cast: false });
  }
  add(tbox(5, 3, 4, 2), M.plaster2, -8.5, 1.5, -1, g);
  add(box(4.6, 1.4, 0.1), M.winGlass, -8.5, 1.7, 1.05, g, { cast: false });
  const sign = add(cyl(0.09, 0.09, 6.4, 8), M.steelDark, 6.4, 3.2, 3.4, g);
  add(cyl(0.72, 0.72, 0.22, 20), M.orange, 6.4, 6.2, 3.4, g).rotation.x = Math.PI / 2;
}
// depot at x=52
{ const g = new THREE.Group(); g.position.set(52, 0, -13); world.add(g);
  add(tbox(18, 5.2, 8, 2.4), M.plaster3, 0, 2.6, 0, g);
  const rf = add(box(19, 0.4, 9.4), M.steelDark, 0, 5.5, 0, g); rf.rotation.z = 0.06;
  for (const dx of [-5.5, 0, 5.5]) add(tbox(3.6, 3.8, 0.16, 1.2), M.steel, dx, 1.9, 4.05, g);
  for (let i = 0; i < 6; i++) add(tbox(1.1, 1.1, 1.1, 0.8), M.plank, -8 + i * 1.35, 0.55, 6.2, g);
  for (let i = 0; i < 3; i++) { const t = add(cyl(0.55, 0.55, 0.42, 16), M.tyre, 8.6, 0.22 + i * 0.44, 6.0, g); }
  for (const cx of [44, 47.5, 57, 60.5]) {
    add(new THREE.ConeGeometry(0.32, 0.85, 12), M.orange, cx - 52, 0.43, 17.5, g);
    add(cyl(0.2, 0.26, 0.2, 12), M.white, cx - 52, 0.45, 17.5, g);
  }
}
// curve chevrons + guardrail
for (const cx of [90, 97, 104, 111]) {
  const zc = roadZ(cx);
  add(cyl(0.06, 0.06, 1.5, 8), M.steelDark, cx, 0.75, zc - 5.6, world);
  const board = add(box(1.5, 0.85, 0.08), M.orange, cx, 1.75, zc - 5.6, world);
  board.rotation.y = rx(-roadYaw(cx));
  for (const off of [-0.38, 0.12]) {
    const ch = add(box(0.16, 0.62, 0.1), M.white, cx + off, 1.75, zc - 5.53, world, { cast: false });
    ch.rotation.z = 0.6;
  }
}
for (let x = 86; x < 124; x += 3) add(box(0.14, 0.75, 0.14), M.steel, x, 0.38, roadZ(x) - 5.1, world, { cast: false });
for (let x = 86; x < 124; x += 5) {
  const rail = add(box(5.2, 0.32, 0.08), M.chrome, x + 2.5, 0.72, roadZ(x + 2.5) - 5.1, world);
  rail.rotation.y = rx(-roadYaw(x + 2.5));
}
// dairy: barn, silos, fence, cows
{ const g = new THREE.Group(); g.position.set(146, 0, -7); world.add(g);
  add(tbox(13, 5.4, 8, 2.4), M.barn, 0, 2.7, 0, g);
  const rf = add(new THREE.ConeGeometry(8.6, 3.4, 4), M.woodDark, 0, 7.1, 0, g);
  rf.rotation.y = Math.PI / 4; rf.scale.set(1.12, 1, 0.72);
  add(tbox(3.4, 3.8, 0.16, 1.4), M.woodDark, 0, 1.9, 4.05, g);
  add(box(0.14, 3.8, 0.18), M.white, 0, 1.9, 4.08, g, { cast: false });
  add(box(3.4, 0.14, 0.18), M.white, 0, 1.9, 4.08, g, { cast: false });
  for (const sx of [-9.5, -12.2]) {
    add(cyl(1.7, 1.7, 9.5, 18), M.silo, sx, 4.75, -1, g);
    add(sph(1.7, 18, 10), M.steelDark, sx, 9.5, -1, g).scale.y = 0.55;
    for (let i = 1; i < 5; i++) add(cyl(1.74, 1.74, 0.14, 18), M.steelDark, sx, i * 2.1, -1, g, { cast: false });
  }
  for (let i = 0; i < 7; i++) { // milk cans row
    add(cyl(0.3, 0.36, 0.85, 12), M.chrome, 5.4 + (i % 4) * 0.85, 0.43, 4.8 + Math.floor(i / 4) * 0.85, g);
    add(cyl(0.2, 0.26, 0.22, 12), M.steel, 5.4 + (i % 4) * 0.85, 0.96, 4.8 + Math.floor(i / 4) * 0.85, g);
  }
}
for (let x = 128; x < 186; x += 2.6) add(box(0.12, 1.05, 0.12), M.wood, x, 0.53, 13.5, world, { cast: false });
add(box(60, 0.1, 0.06), M.wood, 157, 0.92, 13.5, world);
add(box(60, 0.1, 0.06), M.wood, 157, 0.5, 13.5, world);
const cowHeads = [];
function cow(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
  const body = add(sph(0.85, 16, 12), M.cowW, 0, 1.15, 0, g); body.scale.set(1.45, 0.92, 0.82);
  for (const [px, py, pz] of [[-0.5, 1.35, 0.55], [0.45, 1.0, 0.6], [0.1, 1.5, -0.5]]) {
    const patch = add(sph(0.34, 10, 8), M.cowB, px, py, pz, g, { cast: false }); patch.scale.set(1.2, 0.8, 0.4);
  }
  const head = new THREE.Group(); head.position.set(1.35, 1.35, 0); g.add(head);
  add(tbox(0.62, 0.55, 0.5, 0.6), M.cowW, 0.15, 0, 0, head);
  add(box(0.3, 0.34, 0.44), toon({ color: '#e8a8b8' }), 0.5, -0.12, 0, head);
  for (const sd of [-1, 1]) {
    add(sph(0.09, 8, 6), M.cowB, 0.32, 0.1, sd * 0.2, head, { cast: false });
    const ear = add(sph(0.16, 8, 6), M.cowW, -0.05, 0.16, sd * 0.36, head); ear.scale.set(0.7, 0.4, 1.1);
    const horn = add(new THREE.ConeGeometry(0.06, 0.34, 8), M.white, -0.02, 0.38, sd * 0.2, head);
    horn.rotation.x = sd * 0.5;
  }
  cowHeads.push(head);
  for (const [lx, lz] of [[-0.85, 0.42], [0.85, 0.42], [-0.85, -0.42], [0.85, -0.42]])
    add(cyl(0.11, 0.09, 0.95, 8), M.cowW, lx, 0.48, lz, g);
  const tail = add(cyl(0.035, 0.05, 0.95, 6), M.cowW, -1.28, 1.05, 0, g); tail.rotation.z = 0.25;
  add(sph(0.11, 8, 6), M.cowB, -1.4, 0.55, 0, g);
  return g;
}
cow(140, 17.5, 0.5); cow(150, 19.5, -0.4); cow(161, 17.8, 2.6); cow(133, 20.5, 1.2);
// trees, lamps, bushes, hills
const canopies = [];
function tree(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  add(cyl(0.16, 0.3, 3.2, 8), M.trunk, 0, 1.6, 0, g);
  const can = new THREE.Group(); can.position.set(0, 4.4, 0); g.add(can);
  const r = P.rng(Math.round(x * 10 + z));
  for (let i = 0; i < 5; i++) {
    const b = add(sph(1.25 + r() * 0.8), i % 2 ? M.leaf : M.leaf2, (r() - 0.5) * 2.6, (r() - 0.5) * 1.5, (r() - 0.5) * 2.2, can);
    b.scale.y = 0.82;
  }
  canopies.push(can); return g;
}
for (const [tx, tz, ts] of [[-34, -9, 1.1], [-30, 11, 1.0], [24, -11, 0.95], [38, -10, 1.1], [64, -12, 1.0], [76, -10, 1.15], [92, -8, 1.0], [118, -6, 1.1], [128, -6, 0.95], [172, -4, 1.1], [184, 16, 1.0], [-46, 2, 1.15], [200, 4, 1.1]])
  tree(tx, tz, ts);
for (let x = -50; x < 205; x += 26) {
  const zc = roadZ(x);
  add(cyl(0.06, 0.09, 4.8, 8), M.steelDark, x, 2.4, zc - 5.4, world);
  add(box(0.08, 0.08, 1.1), M.steelDark, x, 4.85, zc - 4.9, world);
  add(sph(0.17, 10, 8), M.white, x, 4.72, zc - 4.4, world, { cast: false });
}
for (let i = 0; i < 14; i++) {
  const a = i / 14 * Math.PI * 2 + 0.4, d = 210 + (i % 3) * 50;
  const h = add(sph(58 + (i % 4) * 15, 18, 10), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d + 60, -17, Math.sin(a) * d, world, { cast: false });
  h.scale.y = 0.42;
}
// traffic lights
function trafficLight(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
  add(cyl(0.07, 0.1, 3.9, 8), M.steelDark, 0, 1.95, 0, g);
  add(tbox(0.52, 1.45, 0.42, 0.6), M.holeDark, 0, 4.35, 0, g);
  const lamps = [];
  for (let i = 0; i < 3; i++) {
    const lamp = add(cyl(0.16, 0.16, 0.1, 14), M.lampOff, 0, 4.82 - i * 0.47, 0.24, g, { cast: false });
    lamp.rotation.x = Math.PI / 2; lamps.push(lamp);
  }
  return lamps;
}
const lightMain = trafficLight(10.6, 5.6, -1.05);       // faces hero (-x after ry? lamps +z local -> rotated)
const lightMilk = trafficLight(169.5, roadZ(169.5) + 5.6, -1.05);
function setLight(lamps, state) { // 0 green 1 amber 2 red
  lamps[0].material = state === 2 ? M.lampR : M.lampOff;
  lamps[1].material = state === 1 ? M.lampA : M.lampOff;
  lamps[2].material = state === 0 ? M.lampG : M.lampOff;
}
// ambient cars
function car(mat) {
  const g = new THREE.Group(); world.add(g);
  add(tbox(3.6, 0.62, 1.65, 1.5), mat, 0, 0.62, 0, g);
  add(tbox(1.9, 0.58, 1.5, 1.5), M.winDark, -0.15, 1.18, 0, g);
  const wheels = [];
  for (const [wx, wz] of [[-1.25, 0.82], [1.25, 0.82], [-1.25, -0.82], [1.25, -0.82]]) {
    const w = add(cyl(0.34, 0.34, 0.22, 14), M.tyre, wx, 0.34, wz, g); w.rotation.x = Math.PI / 2; wheels.push(w);
  }
  add(box(0.1, 0.18, 0.4), M.headlamp, 1.82, 0.68, 0.5, g, { cast: false });
  add(box(0.1, 0.18, 0.4), M.headlamp, 1.82, 0.68, -0.5, g, { cast: false });
  g.userData.wheels = wheels;
  return g;
}
const crossCar = car(M.carA);
const ambCar1 = car(M.carB); const ambCar2 = car(M.carC);
const parkedCar = car(M.carC); parkedCar.position.set(-26, 0.05, 8.8); parkedCar.rotation.y = 0.04;

// ---------- tanker builder (cutaway liquid hero visual) ----------
const TANK = { cx: -0.8, cy: 2.05, r: 1.25, len: 7.6, bot: 0.95 };
function makeTanker(o) {
  const g = new THREE.Group(); scene.add(g);
  const u = { wheels: [], walls: [], holeSets: [], jets: [], brakeLights: [] };
  // chassis + cab
  add(box(10.6, 0.32, 1.9), M.steelDark, 0.2, 0.82, 0, g);
  const cab = new THREE.Group(); cab.position.set(4.45, 0, 0); g.add(cab);
  add(tbox(2.3, 1.15, 2.3, 1.4), o.cab, 0, 1.35, 0, cab);                 // lower cab
  add(tbox(2.1, 1.25, 0.14, 1.4), o.cab, -0.08, 2.5, -1.05, cab);        // upper cab far panel
  add(tbox(0.14, 1.25, 2.24, 1.4), o.cab, -1.08, 2.5, 0, cab);          // rear panel
  add(box(0.16, 1.25, 0.16), o.cab, 0.92, 2.5, -1.05, cab);             // front far pillar
  add(box(0.14, 1.0, 2.0), M.winDark, 1.02, 2.55, 0, cab, { cast: false }); // windshield
  add(box(1.5, 0.85, 0.1), M.winDark, 0.05, 2.62, -1.13, cab, { cast: false }); // far window
  // near window frame (open, driver card inside)
  add(box(1.62, 0.12, 0.1), o.cab, 0.05, 3.08, 1.13, cab, { cast: false });
  add(box(1.62, 0.12, 0.1), o.cab, 0.05, 2.14, 1.13, cab, { cast: false });
  add(box(0.12, 1.0, 0.1), o.cab, 0.82, 2.61, 1.13, cab, { cast: false });
  add(box(0.12, 1.0, 0.1), o.cab, -0.72, 2.61, 1.13, cab, { cast: false });
  add(box(2.2, 0.18, 2.34), o.cab, -0.05, 3.2, 0, cab);                  // roof
  const defl = add(box(1.1, 0.45, 2.0), o.cab, -0.3, 3.45, 0, cab); defl.rotation.z = 0.42;
  add(tbox(0.35, 0.85, 2.2, 1), M.steelDark, 1.22, 1.05, 0, cab);        // grille/bumper
  for (const sd of [-1, 1]) {
    add(box(0.12, 0.3, 0.52), M.headlamp, 1.38, 1.32, sd * 0.78, cab, { cast: false });
    add(box(0.08, 0.42, 0.2), M.holeDark, 0.95, 2.75, sd * 1.32, cab);   // mirrors
    add(box(0.5, 0.08, 0.08), M.steelDark, 0.9, 2.95, sd * 1.2, cab, { cast: false });
  }
  add(cyl(0.09, 0.09, 2.6, 10), M.chrome, -1.35, 2.2, -0.95, cab);       // exhaust stack
  add(cyl(0.34, 0.34, 1.5, 14), M.steel, 0.4, 0.62, 1.0, cab).rotation.z = Math.PI / 2; // side fuel tank
  // tank shell: far half solid, near half transparent cutaway
  const shellFar = add(new THREE.CylinderGeometry(TANK.r, TANK.r, TANK.len, 30, 1, true, Math.PI / 2, Math.PI), o.tank, TANK.cx, TANK.cy, 0, g);
  shellFar.rotation.z = Math.PI / 2;
  const shellNear = add(new THREE.CylinderGeometry(TANK.r, TANK.r, TANK.len, 30, 1, true, -Math.PI / 2, Math.PI), M.shellGlass, TANK.cx, TANK.cy, 0, g, { cast: false });
  shellNear.rotation.z = Math.PI / 2; shellNear.renderOrder = 4; shellNear.userData.ndSkip = true;
  // stripe band (far + near rim)
  const stripe = add(new THREE.CylinderGeometry(TANK.r + 0.015, TANK.r + 0.015, TANK.len * 0.98, 30, 1, true, Math.PI * 0.68, Math.PI * 0.3), o.stripe, TANK.cx, TANK.cy, 0, g, { cast: false });
  stripe.rotation.z = Math.PI / 2;
  // end heads
  for (const ex of [TANK.cx + TANK.len / 2, TANK.cx - TANK.len / 2]) {
    const cap = add(sph(TANK.r, 22, 14), o.tank, ex, TANK.cy, 0, g);
    cap.scale.set(0.32, 1, 1);
    const ring = add(new THREE.TorusGeometry(TANK.r - 0.02, 0.045, 8, 30), M.steelDark, ex, TANK.cy, 0, g, { cast: false });
    ring.rotation.y = Math.PI / 2;
  }
  // top walkway, manholes, coaming
  add(box(TANK.len * 0.92, 0.07, 0.62), M.steelDark, TANK.cx, TANK.cy + TANK.r + 0.05, 0, g);
  u.manholes = [];
  for (const mx of [-3.4, -0.8, 1.8]) {
    add(cyl(0.34, 0.38, 0.24, 16), M.steel, mx, TANK.cy + TANK.r + 0.14, 0, g);
    const lid = add(cyl(0.37, 0.37, 0.1, 16), M.steelDark, mx, TANK.cy + TANK.r + 0.3, 0, g);
    u.manholes.push(lid);
  }
  // rear ladder + placard + discharge cabinet
  for (const sd of [-1, 1]) add(box(0.07, 2.6, 0.07), M.steel, TANK.cx - TANK.len / 2 - 0.42, 1.7, sd * 0.3, g);
  for (let i = 0; i < 6; i++) add(box(0.06, 0.06, 0.62), M.steel, TANK.cx - TANK.len / 2 - 0.42, 0.65 + i * 0.44, 0, g, { cast: false });
  const plac = add(box(0.62, 0.62, 0.06), M.placard, -1.6, 1.15, 1.22, g, { cast: false });
  plac.rotation.z = Math.PI / 4;
  add(tbox(2.6, 0.85, 0.5, 1), M.steel, -1.2, 0.62, 1.05, g);
  add(tbox(1.4, 0.8, 0.5, 1), M.steelDark, 1.6, 0.6, 1.05, g);
  // mudguards + wheels
  for (const wx of [4.45, -2.55, -3.95]) {
    const guard = add(new THREE.CylinderGeometry(0.66, 0.66, 0.5, 16, 1, true, 0, Math.PI), o.cab, wx, 0.56, 1.02, g);
    guard.rotation.z = Math.PI / 2; guard.rotation.y = Math.PI / 2;
    for (const sd of [-1, 1]) {
      const wg = new THREE.Group(); wg.position.set(wx, 0.52, sd * 1.02); g.add(wg);
      const tyre = add(cyl(0.52, 0.52, 0.4, 20), M.tyre, 0, 0, 0, wg); tyre.rotation.x = Math.PI / 2;
      const hub = add(cyl(0.24, 0.24, 0.44, 14), M.hub, 0, 0, 0, wg); hub.rotation.x = Math.PI / 2;
      for (let i = 0; i < 5; i++) {
        const spoke = add(box(0.09, 0.42, 0.46), M.steelDark, 0, 0, 0, wg, { cast: false });
        spoke.rotation.z = i * Math.PI * 2 / 5;
      }
      u.wheels.push(wg);
    }
  }
  for (const sd of [-1, 1]) {
    const bl = add(box(0.12, 0.26, 0.44), M.brakeOff, -5.05, 0.95, sd * 0.85, g, { cast: false });
    u.brakeLights.push(bl);
  }
  add(box(0.18, 0.5, 2.1), M.steelDark, -5.1, 0.55, 0, g); // rear underrun
  // ---- liquid body + wavy top surface ----
  u.liquid = add(box(TANK.len - 0.3, 1, 2.14), o.liquid, TANK.cx, TANK.bot + 0.5, 0, g, { cast: false });
  const waveGeo = new THREE.PlaneGeometry(TANK.len - 0.3, 2.14, 56, 6);
  waveGeo.rotateX(-Math.PI / 2);
  u.waveBase = waveGeo.attributes.position.array.slice();
  u.wave = add(waveGeo, o.liquidTop, TANK.cx, 2.0, 0, g, { cast: false });
  // crest ridge (surge wave front)
  u.crest = add(sph(0.62, 18, 12), o.liquidTop, 0, 2.0, 0, g, { cast: false });
  u.crest.scale.set(0.85, 1.15, 1.72); u.crest.visible = false;
  // ---- internal walls (bulkheads -> baffles) ----
  for (const wx of [-2.7, -0.8, 1.1]) {
    const wall = new THREE.Group(); wall.position.set(wx, TANK.cy, 0); g.add(wall);
    const disc = add(new THREE.CircleGeometry(TANK.r - 0.04, 26), M.wall, 0, 0, 0, wall, { cast: false });
    disc.rotation.y = Math.PI / 2; disc.material = M.wall;
    const rim = add(new THREE.TorusGeometry(TANK.r - 0.06, 0.05, 8, 28), M.steelDark, 0, 0, 0, wall, { cast: false });
    rim.rotation.y = Math.PI / 2;
    const holes = new THREE.Group(); wall.add(holes);
    const r = P.rng(Math.round(wx * 100 + 500));
    for (let i = 0; i < 14; i++) {
      const a = r() * Math.PI * 2, d = 0.25 + r() * 0.82;
      const h = add(new THREE.CircleGeometry(0.13 + r() * 0.07, 12), M.holeDark, 0.03, Math.sin(a) * d, Math.cos(a) * d, holes, { cast: false });
      h.rotation.y = Math.PI / 2;
      const jet = add(new THREE.ConeGeometry(0.09, 0.85, 8), M.jet, 0.45, Math.sin(a) * d, Math.cos(a) * d, holes, { cast: false });
      jet.rotation.z = -Math.PI / 2; jet.visible = false; u.jets.push(jet);
    }
    holes.visible = false;
    wall.visible = false;
    u.walls.push(wall); u.holeSets.push(holes);
  }
  // ghost baffle + rot (milk)
  u.ghost = new THREE.Group(); u.ghost.position.set(-0.8, TANK.cy, 0); g.add(u.ghost);
  const gd = add(new THREE.CircleGeometry(TANK.r - 0.04, 26), M.ghost, 0, 0, 0, u.ghost, { cast: false });
  gd.rotation.y = Math.PI / 2; gd.userData.ndSkip = true;
  u.rotSpots = [];
  { const r = P.rng(99);
    for (let i = 0; i < 12; i++) {
      const a = r() * Math.PI * 2, d = 0.2 + r() * 0.85;
      const s = add(sph(0.1 + r() * 0.12, 10, 8), M.rot, 0.06, Math.sin(a) * d, Math.cos(a) * d, u.ghost, { cast: false });
      s.scale.x = 0.4; u.rotSpots.push(s);
    } }
  u.ghost.visible = false;
  // spill stream from middle manhole
  u.spill = add(cyl(0.13, 0.22, 2.9, 10), o.liquidTop, -0.8, TANK.cy + TANK.r - 1.2, 1.3, g, { cast: false });
  u.spill.rotation.x = 0.18; u.spill.visible = false;
  u.puddle = add(cyl(0.85, 1.05, 0.05, 18), o.liquid, -0.8, 0.06, 1.9, g, { cast: false });
  u.puddle.visible = false;
  g.userData = u;
  return g;
}
const heroTruck = makeTanker({ cab: M.cabHero, tank: M.tankHero, stripe: M.stripeHero, liquid: M.petrol, liquidTop: M.petrolTop });
const milkTruck = makeTanker({ cab: M.cabMilk, tank: M.tankMilk, stripe: M.stripeMilk, liquid: M.milk, liquidTop: M.milkTop });

// liquid surface update
function setLiquid(truck, f, o) {
  const u = truck.userData;
  const levelY = TANK.bot + o.level * 2.2;
  const h = Math.max(0.05, levelY - TANK.bot);
  u.liquid.scale.y = h; u.liquid.position.y = TANK.bot + h / 2;
  const pos = u.wave.geometry.attributes.position, base = u.waveBase;
  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 3], bz = base[i * 3 + 2];
    let y = o.waveAmp * Math.sin(bx * 2.1 - f * 0.32) * Math.cos(bz * 1.4);
    if (o.compSlosh > 0) {
      const frac = ((bx + 3.65) % 1.9) / 1.9;
      y += o.compSlosh * 0.17 * Math.sin(frac * Math.PI) * Math.sin(f * 0.42 + Math.floor((bx + 3.65) / 1.9) * 1.7);
    }
    if (o.crestAmp > 0.02) {
      const d = bx - (o.crestX - TANK.cx);
      y += o.crestAmp * 0.55 * Math.exp(-d * d * 1.6);
    }
    y += (o.lateral || 0) * bz * 0.62; // climbs +z side on curve
    pos.setY(i, y);
  }
  pos.needsUpdate = true;
  u.wave.geometry.computeVertexNormals();
  u.wave.position.y = levelY;
  u.crest.visible = o.crestAmp > 0.04;
  if (u.crest.visible) {
    u.crest.position.set(o.crestX, levelY + o.crestAmp * 0.28, 0);
    u.crest.scale.set(0.55, 0.65 + o.crestAmp * 0.8, 1.66);
    u.crest.rotation.z = -0.35 * o.crestAmp;
  }
}

// ---------- pointing labels (1-2s, animated) ----------
function makeLabel(text) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = '#1d2430'; g.strokeStyle = '#ffb03c'; g.lineWidth = 10;
  g.beginPath(); g.roundRect(14, 14, 612, 130, 34); g.fill(); g.stroke();
  g.fillStyle = '#ffffff'; g.font = 'bold 74px DejaVu Sans, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 320, 82);
  g.fillStyle = '#ffb03c';
  g.beginPath(); g.moveTo(292, 144); g.lineTo(348, 144); g.lineTo(320, 196); g.closePath(); g.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.9),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  m.userData.ndSkip = true; m.renderOrder = 8; m.visible = false; scene.add(m);
  return m;
}
const labelOutage = makeLabel('OUTAGE');
const labelBulk = makeLabel('BULKHEADS');
const labelBaffle = makeLabel('BAFFLES');
const labelNoBaffle = makeLabel('NO BAFFLES');
function placeLabel(m, amt, x, y, z, f) {
  m.visible = amt > 0.03;
  if (!m.visible) return;
  const s = 0.6 + 0.4 * Math.min(1, amt * 1.6);
  m.scale.setScalar(s);
  m.position.set(x, y + Math.sin(f * 0.14) * 0.08, z);
  m.quaternion.copy(camera.quaternion);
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

function poseTruck(truck, x, z, yawDeg, roll, pitch, brake) {
  truck.position.set(x, 0.05, z);
  truck.rotation.set(roll, rx(-yawDeg), pitch);
  const spin = -x / 0.52;
  for (const w of truck.userData.wheels) w.rotation.z = spin;
  for (const bl of truck.userData.brakeLights) bl.material = brake ? M.brakeOn : M.brakeOff;
}

function worldState(S, f) {
  // hero truck (impact tremor 3 frames at slam only)
  const tremor = (f >= 776 && f < 782) ? Math.sin((f - 776) * 2.4) * 0.012 : 0;
  poseTruck(heroTruck, S.truckX, S.truckZ, S.truckYaw, S.roll + tremor, -S.noseDive, S.brake);
  setLiquid(heroTruck, f, S);
  const hu = heroTruck.userData;
  hu.walls.forEach((wall, i) => {
    const t = clamp(S.walls * 1.5 - i * 0.22);
    wall.visible = t > 0.02;
    wall.position.y = TANK.cy + (1 - t) * 2.8;
  });
  hu.holeSets.forEach((hs) => { hs.visible = S.holes > 0.03; hs.scale.setScalar(0.3 + 0.7 * S.holes); });
  hu.jets.forEach((j, i) => { j.visible = S.jets > 0.08; const s = S.jets * (0.7 + 0.3 * Math.sin(f * 0.9 + i)); j.scale.set(s, s, s); });
  hu.spill.visible = S.spill > 0.03;
  hu.spill.scale.set(S.spill, S.spill, S.spill);
  hu.puddle.visible = S.spill > 0.03;
  hu.puddle.scale.setScalar(0.4 + S.spill * 0.9);
  hu.manholes[1].position.y = TANK.cy + TANK.r + 0.3 + S.spill * 0.35;
  hu.manholes[1].rotation.z = S.spill * 0.7;
  // milk truck
  poseTruck(milkTruck, S.milkX, S.milkZ, roadYaw(S.milkX), 0, S.milkBrake ? -0.02 : 0, S.milkBrake);
  setLiquid(milkTruck, f, { level: S.milkLevel, waveAmp: S.milkWave, crestX: S.milkCrestX, crestAmp: S.milkCrestAmp, compSlosh: 0, lateral: 0 });
  const mu = milkTruck.userData;
  mu.ghost.visible = S.ghost > 0.03;
  M.ghost.opacity = 0.45 * S.ghost;
  mu.rotSpots.forEach((s, i) => { const t = clamp(S.rot * 1.6 - i * 0.05); s.scale.set(0.4 * t + 0.01, t + 0.01, t + 0.01); });
  // lights
  setLight(lightMain, S.lightRed ? 2 : (f >= 560 && f < 600 ? 1 : 0));
  setLight(lightMilk, f >= 1750 ? 2 : 0);
  // cross car
  crossCar.position.set(16.3, 0.05, S.crossZ);
  crossCar.rotation.y = Math.PI / 2;
  for (const w of crossCar.userData.wheels) w.rotation.z = S.crossZ / 0.34;
  // ambient cars periodic in TOTAL (loop-back match)
  const t1 = ((f / TOTAL) * 2 + 0.42) % 1, t2 = ((f / TOTAL) * 2 + 0.08) % 1;
  const ax1 = -80 + t1 * 300, ax2 = 220 - t2 * 300;
  ambCar1.position.set(ax1, 0.05, roadZ(ax1) - 2.65); ambCar1.rotation.y = rx(-roadYaw(ax1));
  ambCar2.position.set(ax2, 0.05, roadZ(ax2) + 2.65); ambCar2.rotation.y = Math.PI + rx(-roadYaw(ax2));
  // ambient life
  canopies.forEach((c, i) => { c.rotation.z = per(f, 14 + i, i * 0.13) * 0.016; c.rotation.x = per(f, 11 + i, i * 0.29) * 0.012; });
  clouds.forEach((c, i) => { c.position.x = c.userData.x0 + per(f, 1, i * 0.07) * 26; });
  cowHeads.forEach((h, i) => { h.rotation.z = per(f, 9 + i * 3, i * 0.31) * 0.22 - 0.1; h.rotation.y = per(f, 7 + i, i * 0.47) * 0.3; });
  // labels
  placeLabel(labelOutage, S.labelOutage, S.truckX - 0.5, 5.1, S.truckZ + 1.2, f);
  placeLabel(labelBulk, S.labelBulk, 52, 5.3, 1.2, f);
  placeLabel(labelBaffle, S.labelBaffle, 51, 5.3, 1.2, f);
  placeLabel(labelNoBaffle, S.labelNoBaffle, S.milkX + 3.0, 5.3, S.milkZ + 1.2, f);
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
