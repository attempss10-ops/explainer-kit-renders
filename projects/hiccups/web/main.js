import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = false; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
};
M.banner = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.banner()), alphaTest: 0.5, side: THREE.DoubleSide });
// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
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
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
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

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world: farm / home / clinic (own builds) ----------
const DECK = 0;
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#1f5f7a') }, shal: { value: new THREE.Color('#4fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
const world = new THREE.Group(); scene.add(world);
const mat = (c) => toon({ color: c });
const labelPlane = (w, h) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.max(64, Math.round(512 * h / w));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  m.userData.ndSkip = true; m.renderOrder = 3;
  m.userData.set = (text, bg = '#ffffff', fg = '#2c3e50', px = 90) => {
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(5, 5, c.width - 10, c.height - 10);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = px; g.font = `bold ${fs}px sans-serif`;
    while (g.measureText(text).width > c.width - 40 && fs > 20) { fs -= 4; g.font = `bold ${fs}px sans-serif`; }
    g.fillText(text, c.width / 2, c.height / 2 + 4); t.needsUpdate = true;
  };
  return m;
};

// ===== FARM (S1/S8 loop set) =====
const farm = new THREE.Group(); world.add(farm);
{
  const ground = add(new THREE.PlaneGeometry(60, 60), M.grass, 0, 0, -6, farm, { cast: false }); ground.rotation.x = -Math.PI / 2;
  const dirt = add(new THREE.PlaneGeometry(9, 7), M.dirt, 0, 0.01, 0.5, farm, { cast: false }); dirt.rotation.x = -Math.PI / 2;
  // barn
  const barn = new THREE.Group(); barn.position.set(-3.0, 0, -5.5); farm.add(barn);
  add(tbox(3.4, 2.4, 2.4, 2), mat('#b03a2e'), 0, 1.2, 0, barn);
  const roof = add(new THREE.ConeGeometry(2.6, 1.3, 4), mat('#7a4a2a'), 0, 3.05, 0, barn); roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.85);
  add(box(1.1, 1.5, 0.08), M.door, 0, 0.75, 1.22, barn);
  const x1 = add(box(1.5, 0.12, 0.06), mat('#f4f1ea'), 0, 0.75, 1.28, barn); x1.rotation.z = 0.9;
  const x2 = add(box(1.5, 0.12, 0.06), mat('#f4f1ea'), 0, 0.75, 1.28, barn); x2.rotation.z = -0.9;
  // fence
  for (let x = -5; x <= 5; x += 1.25) add(tbox(0.12, 0.9, 0.12, 1), M.beam, x, 0.45, -2.2, farm);
  add(tbox(10.5, 0.12, 0.1, 2), M.beam, 0, 0.75, -2.2, farm); add(tbox(10.5, 0.12, 0.1, 2), M.beam, 0, 0.4, -2.2, farm);
  // hills
  for (const [x, z, s] of [[-14, -22, 10], [12, -26, 13], [0, -34, 16]]) { const h = add(new THREE.SphereGeometry(s, 16, 10), M.hill, x, -s * 0.55, z, farm, { cast: false }); h.scale.y = 0.55; }
}
// windmill (rotor spins)
const windmill = new THREE.Group(); windmill.position.set(3.1, 0, -4.5); farm.add(windmill);
add(new THREE.CylinderGeometry(0.14, 0.3, 4.6, 6), M.beam, 0, 2.3, 0, windmill);
const rotor = new THREE.Group(); rotor.position.set(0, 4.4, 0.25); windmill.add(rotor);
for (let i = 0; i < 4; i++) { const b = add(box(0.5, 1.5, 0.05), mat('#f4f1ea'), 0, 0.8, 0, rotor); const holder = new THREE.Group(); holder.rotation.z = i * Math.PI / 2; rotor.add(holder); holder.add(b); b.position.set(0, 0.85, 0); }
add(new THREE.SphereGeometry(0.16, 8, 6), M.iron, 0, 0, 0.05, rotor);
// trees (crowns sway)
const crowns = [];
for (const [x, z, s] of [[-4.3, -3.5, 1], [4.4, -3, 0.85], [-6.5, -7, 1.2], [6.8, -8, 1.1]]) {
  const t = new THREE.Group(); t.position.set(x, 0, z); farm.add(t);
  add(new THREE.CylinderGeometry(0.16, 0.24, 1.6 * s, 6), M.trunk, 0, 0.8 * s, 0, t);
  const c = add(new THREE.SphereGeometry(1.15 * s, 12, 8), M.pine, 0, 2.2 * s, 0, t); c.scale.y = 0.85; crowns.push(c);
  const c2 = add(new THREE.SphereGeometry(0.8 * s, 10, 8), M.bush, 0.6 * s, 1.8 * s, 0.2, t); crowns.push(c2);
}
// hog (3D, beside Osborne)
const hog = new THREE.Group(); hog.position.set(0.6, 0, 0.7); farm.add(hog);
const hogPink = mat('#e8a0a8'), hogDark = mat('#c97b86');
{
  const body = add(new THREE.SphereGeometry(0.55, 14, 10), hogPink, 0, 0.55, 0, hog); body.scale.set(1.35, 0.95, 0.9);
  const head = add(new THREE.SphereGeometry(0.32, 12, 8), hogPink, -0.72, 0.62, 0, hog);
  add(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 10), hogDark, -1.0, 0.58, 0, hog).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const ear = add(new THREE.ConeGeometry(0.09, 0.18, 5), hogDark, -0.62, 0.92, s * 0.16, hog); ear.rotation.z = -0.3; }
  for (const [lx, lz] of [[-0.45, 0.3], [-0.45, -0.3], [0.45, 0.3], [0.45, -0.3]]) add(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 6), hogDark, lx, 0.15, lz, hog);
  const tail = add(new THREE.TorusGeometry(0.09, 0.03, 5, 10, Math.PI * 1.4), hogDark, 0.78, 0.7, 0, hog); tail.rotation.y = Math.PI / 2;
  hog.userData.head = head;
}

// ===== HOME (S2/S3/S5/S6/S7) =====
const home = new THREE.Group(); world.add(home);
const wallM = mat('#f2e2c8'), floorM = M.plank;
{
  const fl = add(new THREE.PlaneGeometry(16, 12), floorM, 0, 0, 0, home, { cast: false }); fl.rotation.x = -Math.PI / 2;
  add(tbox(16, 7, 0.3, 3), wallM, 0, 3.5, -3.2, home, { cast: false });
  // table + bed
  add(tbox(2.2, 0.12, 1.1, 1), M.wood, -2.6, 0.75, -1.6, home);
  for (const [lx, lz] of [[-3.5, -2.0], [-1.7, -2.0], [-3.5, -1.2], [-1.7, -1.2]]) add(tbox(0.1, 0.75, 0.1, 1), M.beam, lx, 0.37, lz, home);
  add(tbox(2.4, 0.35, 1.3, 1), mat('#5fa8bf'), 3.2, 0.35, -2.2, home);
  add(tbox(2.4, 0.5, 0.15, 1), M.wood, 3.2, 0.6, -2.9, home);
  add(box(0.7, 0.15, 0.5), mat('#ffffff'), 2.5, 0.6, -2.2, home);
}
// window with day/night pane + curtains
const paneM = new THREE.MeshBasicMaterial({ color: '#bfe3ff' });
const pane = add(new THREE.PlaneGeometry(1.7, 2.1), paneM, 1.9, 3.1, -3.0, home, { cast: false }); pane.userData.ndSkip = true;
add(tbox(1.9, 0.12, 0.1, 1), M.beam, 1.9, 4.2, -2.98, home); add(tbox(1.9, 0.12, 0.1, 1), M.beam, 1.9, 2.0, -2.98, home);
add(tbox(0.12, 2.3, 0.1, 1), M.beam, 1.0, 3.1, -2.98, home); add(tbox(0.12, 2.3, 0.1, 1), M.beam, 2.8, 3.1, -2.98, home);
const curtains = [];
for (const s of [-1, 1]) { const c = add(new THREE.PlaneGeometry(0.45, 2.2, 5, 1), mat('#e0655a'), 1.9 + s * 0.72, 3.1, -2.9, home); c.userData.base = c.geometry.attributes.position.array.slice(); curtains.push(c); }
// clock (hands turn; fast in S6)
const clockG = new THREE.Group(); clockG.position.set(-2.55, 4.35, -3.0); home.add(clockG);
add(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 20), mat('#ffffff'), 0, 0, 0, clockG).rotation.x = Math.PI / 2;
const hourH = add(box(0.06, 0.3, 0.03), mat('#2c3e50'), 0, 0.1, 0.06, clockG); hourH.geometry.translate(0, 0.08, 0);
const minH = add(box(0.045, 0.42, 0.03), mat('#2c3e50'), 0, 0.12, 0.07, clockG); minH.geometry.translate(0, 0.12, 0);
// plant (sways)
const plant = new THREE.Group(); plant.position.set(-2.7, 0, -1.8); home.add(plant);
add(new THREE.CylinderGeometry(0.28, 0.2, 0.45, 8), mat('#b03a2e'), 0, 0.22, 0, plant);
const leaves = add(new THREE.SphereGeometry(0.42, 10, 8), M.bush, 0, 0.85, 0, plant); leaves.scale.y = 1.15;
// labels: name plate, calendar, rate, counter, estimated, hog photo
const namePlate = labelPlane(2.6, 0.55); namePlate.position.set(0, 4.9, -2.9); home.add(namePlate); namePlate.userData.set('CHARLES OSBORNE', '#2c3e50', '#ffffff', 64);
const calBoard = labelPlane(1.5, 1.1); calBoard.position.set(-1.6, 3.6, -2.95); home.add(calBoard);
const calRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 6, 24), new THREE.MeshBasicMaterial({ color: '#ffd93b', transparent: true, opacity: 0, depthWrite: false }));
calRing.position.set(-1.6, 3.6, -2.85); calRing.userData.ndSkip = true; calRing.renderOrder = 4; home.add(calRing);
const hogPhoto = labelPlane(1.3, 1.0); hogPhoto.position.set(0.6, 3.7, -2.95); home.add(hogPhoto); hogPhoto.userData.set('HOG', '#e8a0a8', '#5d2a32', 110);
const rateLabel = labelPlane(1.6, 0.6); rateLabel.position.set(0.9, 2.2, -1.2); home.add(rateLabel); rateLabel.userData.set('40 / MIN', '#f39c12', '#ffffff', 100);
const counterBoard = labelPlane(3.2, 1.0); counterBoard.position.set(0.1, 4.15, -2.95); home.add(counterBoard);
const estLabel = labelPlane(1.9, 0.55); estLabel.position.set(0.1, 3.45, -2.95); home.add(estLabel); estLabel.userData.set('ESTIMATED', '#27ae60', '#ffffff', 84);
const COUNTERS = ['1,000,000', '50,000,000', '200,000,000', '430,000,000'];
let lastCounter = -2;

// ===== CLINIC (S4) =====
const clinic = new THREE.Group(); world.add(clinic);
{
  const fl = add(new THREE.PlaneGeometry(16, 12), mat('#d5ece4'), 0, 0, 0, clinic, { cast: false }); fl.rotation.x = -Math.PI / 2;
  add(tbox(16, 7, 0.3, 3), mat('#e6f5ee'), 0, 3.5, -3.2, clinic, { cast: false });
  add(tbox(1.6, 2.2, 0.5, 1), mat('#ffffff'), -3.8, 1.1, -2.7, clinic); // cabinet
  add(tbox(2.6, 0.5, 1.1, 1), mat('#bfe3d9'), 0, 0.5, -1.8, clinic); // exam table
  // brain board
  add(tbox(2.0, 1.9, 0.12, 1), mat('#ffffff'), 0.1, 3.4, -3.0, clinic);
  const brainM = mat('#e8a0b4');
  for (const [bx, by, bs] of [[-0.3, 3.55, 0.34], [0.15, 3.7, 0.4], [0.55, 3.5, 0.3], [0.1, 3.3, 0.28]]) { const b = add(new THREE.SphereGeometry(bs, 10, 8), brainM, bx, by, -2.9, clinic); b.scale.y = 0.85; }
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.35, 6), mat('#e74c3c'), 0.1, 2.95, -2.9, clinic); // brainstem highlight
}
const brainQ = labelPlane(0.8, 0.8); brainQ.position.set(0.85, 4.2, -2.88); clinic.add(brainQ); brainQ.userData.set('?', '#ffffff', '#e74c3c', 150);
const brainGlow = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 6, 24), new THREE.MeshBasicMaterial({ color: '#ffd93b', transparent: true, opacity: 0, depthWrite: false }));
brainGlow.position.set(0.1, 3.5, -2.85); brainGlow.userData.ndSkip = true; brainGlow.renderOrder = 4; clinic.add(brainGlow);
// control dial (needle wobbles)
const dialG = new THREE.Group(); dialG.position.set(2.7, 2.6, -2.95); clinic.add(dialG);
add(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 20), mat('#ffffff'), 0, 0, 0, dialG).rotation.x = Math.PI / 2;
const dialNeedle = add(box(0.05, 0.36, 0.03), mat('#e74c3c'), 0, 0.1, 0.06, dialG); dialNeedle.geometry.translate(0, 0.1, 0);
// ceiling fan (spins)
const fan = new THREE.Group(); fan.position.set(0, 5.6, -1.2); clinic.add(fan);
add(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6), M.iron, 0, 0.35, 0, fan);
const fanBlades = new THREE.Group(); fan.add(fanBlades);
for (let i = 0; i < 3; i++) { const h = new THREE.Group(); h.rotation.y = i * Math.PI * 2 / 3; fanBlades.add(h); add(box(1.1, 0.04, 0.3), mat('#aeb6bf'), 0.65, 0, 0, h); }

// clouds: painted billboards, drifting
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 10; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.userData.x0 = m.position.x; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

function worldState(S, f) {
  farm.visible = S.set === 'farm'; home.visible = S.set === 'home'; clinic.visible = S.set === 'clinic';
  // farm life
  rotor.rotation.z = f * 0.09;
  crowns.forEach((c, i) => { c.rotation.z = Math.sin(f * 0.04 + i * 1.3) * 0.03; c.position.x += 0; });
  hog.position.x = 0.6 + 0.55 * (S.hogBack || 0);
  hog.userData.head.position.y = 0.62 + Math.sin(f * 0.12) * 0.03;
  hog.rotation.y = Math.sin(f * 0.05) * 0.06;
  // home life
  const fast = S.clockFast ? 6 : 1;
  minH.rotation.z = -f * 0.02 * fast; hourH.rotation.z = -f * 0.002 * fast;
  curtains.forEach((c, i) => { const pa = c.geometry.attributes.position, base = c.userData.base; for (let k = 0; k < pa.count; k++) { const x = base[k * 3]; pa.setZ(k, Math.sin(f * 0.15 + x * 5 + i * 2) * 0.04); } pa.needsUpdate = true; });
  leaves.rotation.z = Math.sin(f * 0.06) * 0.05;
  const night = S.night || 0, bright = S.lightBright || 0;
  paneM.color.setRGB(0.75 - night * 0.55 + bright * 0.1, 0.89 - night * 0.6 + bright * 0.05, 1.0 - night * 0.35);
  namePlate.visible = (S.nameScale || 0) > 0.02; namePlate.scale.setScalar(Math.max(0.01, S.nameScale || 0));
  calBoard.visible = S.set === 'home' && S.counter < 0;
  if (calBoard.visible) { const yr = String(S.calYear || 1922); if (calBoard.userData.yr !== yr) { calBoard.userData.yr = yr; calBoard.userData.set(yr, '#ffffff', '#2c3e50', 120); } calBoard.rotation.x = -0.25 * (S.calFlip || 0); }
  calRing.material.opacity = Math.min(1, (S.calFlip || 0) * 1.4); calRing.visible = calRing.material.opacity > 0.03;
  hogPhoto.visible = (S.hogPhoto || 0) > 0.02; hogPhoto.scale.setScalar(Math.max(0.01, S.hogPhoto || 0));
  rateLabel.visible = f >= 334 && f <= 434;
  counterBoard.visible = S.counter >= 0;
  if (S.counter >= 0 && S.counter !== lastCounter) { lastCounter = S.counter; counterBoard.userData.set(COUNTERS[S.counter], '#2c3e50', '#ffd93b', 72); }
  estLabel.visible = (S.est || 0) > 0 && S.counter >= 0;
  // clinic life
  fanBlades.rotation.y = f * 0.35;
  dialNeedle.rotation.z = -(S.dial || 0) * 0.8;
  brainGlow.material.opacity = Math.min(1, (S.brainPulse || 0)); brainGlow.visible = brainGlow.material.opacity > 0.03;
  brainQ.visible = (S.theory || 0) > 0;
  clouds.forEach((c, i) => { c.position.x = c.userData.x0 + Math.sin(f * 0.002 + i) * 18; });
  waterU.t.value = f / 30;
}

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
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
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 0, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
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
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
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
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

const helmetState = () => {};

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  helmetState(W_.helmet);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
