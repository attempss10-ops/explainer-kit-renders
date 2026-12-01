import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt, PHASE, seatRock } from './story.js';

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

// ---------- world: highway + car cutaway (own builds) ----------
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

// ===== environment: road, trees, hills =====
const env = new THREE.Group(); world.add(env);
{
  const g = add(new THREE.PlaneGeometry(320, 320), M.grass, 0, -0.02, -60, env, { cast: false }); g.rotation.x = -Math.PI / 2;
  const road = add(new THREE.PlaneGeometry(8.4, 240), mat('#3d4451'), 0, 0, -70, env, { cast: false }); road.rotation.x = -Math.PI / 2;
  for (const sx of [-3.9, 3.9]) { const e = add(new THREE.PlaneGeometry(0.28, 240), mat('#e8e8e8'), sx, 0.01, -70, env, { cast: false }); e.rotation.x = -Math.PI / 2; }
  for (const [x, z, s] of [[-26, -95, 22], [24, -105, 26], [0, -130, 34]]) { const h = add(new THREE.SphereGeometry(s, 16, 10), M.hill, x, -s * 0.55, z, env, { cast: false }); h.scale.y = 0.55; }
}
const dashes = [];
for (let i = 0; i < 16; i++) { const d = add(box(0.24, 0.02, 1.7), mat('#f4f6fa'), 0, 0.015, 0, env, { cast: false }); d.userData.i = i; dashes.push(d); }
const trees = [];
for (let i = 0; i < 14; i++) {
  const side = i % 2 ? 1 : -1, t = new THREE.Group();
  t.position.x = side * (6.8 + (i % 3) * 2.4); t.userData.base = i * 4.15; env.add(t);
  const s = 0.9 + (i % 4) * 0.18;
  add(new THREE.CylinderGeometry(0.16, 0.26, 1.9 * s, 6), M.trunk, 0, 0.95 * s, 0, t);
  const c = add(new THREE.SphereGeometry(1.35 * s, 12, 8), M.pine, 0, 2.7 * s, 0, t); c.scale.y = 0.9; t.userData.crown = c;
  add(new THREE.SphereGeometry(0.9 * s, 10, 8), M.bush, 0.7 * s, 2.1 * s, 0.2, t);
  trees.push(t);
}

// ===== car (front cutaway; rocks as one group) =====
const car = new THREE.Group(); world.add(car);
const carBlue = mat('#3a7bd5'), carDark = mat('#2c5f9e'), trimM = mat('#22303f'), seatM = mat('#5d6d7e'), seatPM = mat('#148f77');
add(tbox(3.9, 0.78, 3.5, 2), carBlue, 0, 0.74, 0, car);
add(box(4.0, 0.2, 3.6), trimM, 0, 0.4, 0, car);
add(tbox(3.6, 0.34, 1.15, 2), carBlue, 0, 1.06, 1.62, car);
for (const sx of [-1.25, 1.25]) add(new THREE.SphereGeometry(0.17, 10, 8), mat('#fff3c4'), sx, 1.04, 2.18, car);
add(box(1.5, 0.24, 0.07), trimM, 0, 0.98, 2.2, car);
add(tbox(3.7, 0.16, 2.3, 2), carDark, 0, 2.94, -0.1, car);
for (const sx of [-1.78, 1.78]) {
  const p1 = add(box(0.15, 1.8, 0.15), carDark, sx, 2.05, 0.98, car); p1.rotation.x = -0.16;
  add(box(0.15, 1.8, 0.15), carDark, sx, 2.05, -1.08, car);
  add(tbox(0.12, 0.9, 2.1, 1), carBlue, sx * 1.02, 1.18, -0.05, car);
  add(box(0.06, 0.07, 0.4), trimM, sx * 1.06, 1.45, 0.35, car);
}
add(tbox(3.7, 1.8, 0.12, 2), mat('#f2e2c8'), 0, 2.0, -1.16, car);
const rearWin = add(new THREE.PlaneGeometry(2.7, 0.85), new THREE.MeshBasicMaterial({ color: '#bfe3ff' }), 0, 2.38, -1.09, car, { cast: false }); rearWin.userData.ndSkip = true;
add(box(3.5, 0.44, 0.55), trimM, 0, 1.12, 0.88, car);
add(box(0.62, 0.3, 0.05), mat('#17a589'), 0, 1.2, 1.17, car);
for (const sx of [-1.3, 1.3]) add(box(0.5, 0.16, 0.05), mat('#7f8c9b'), sx, 1.22, 1.17, car);
add(box(0.55, 0.18, 0.06), trimM, 0, 2.66, 0.95, car);
function makeSeat(x, m) {
  const g = new THREE.Group(); g.position.set(x, 0.92, -0.28); car.add(g);
  add(tbox(0.98, 0.18, 0.88, 1), m, 0, 0.02, 0, g);
  const bk = add(tbox(0.98, 1.2, 0.16, 1), m, 0, 0.62, -0.44, g); bk.rotation.x = -0.1;
  add(box(0.52, 0.32, 0.15), m, 0, 1.36, -0.5, g);
  return g;
}
const seatD = makeSeat(-1.05, seatM);
const seatP = makeSeat(1.05, seatPM);
const wheelG = new THREE.Group(); wheelG.position.set(-1.05, 1.52, 0.98); car.add(wheelG);
add(new THREE.TorusGeometry(0.33, 0.045, 8, 24), trimM, 0, 0, 0, wheelG);
add(box(0.58, 0.07, 0.04), trimM, 0, 0, 0, wheelG);
const wsp = add(box(0.07, 0.3, 0.04), trimM, 0, -0.14, 0, wheelG);
add(new THREE.SphereGeometry(0.09, 10, 8), mat('#f1c40f'), 0, 0, 0.03, wheelG);
const col = add(new THREE.CylinderGeometry(0.045, 0.045, 0.35, 8), trimM, -1.05, 1.36, 0.92, car); col.rotation.x = Math.PI / 2.6;
const carWheels = [];
for (const [wx, wz] of [[-1.88, 1.3], [1.88, 1.3], [-1.88, -1.3], [1.88, -1.3]]) {
  const w = add(new THREE.CylinderGeometry(0.43, 0.43, 0.3, 14), mat('#1c1f24'), wx, 0.43, wz, car); w.rotation.z = Math.PI / 2; carWheels.push(w);
  const hub = add(new THREE.CylinderGeometry(0.17, 0.17, 0.32, 10), mat('#aeb6bf'), wx, 0.43, wz, car); hub.rotation.z = Math.PI / 2; carWheels.push(hub);
}
// pillow + red cross (S3)
const pillowG = new THREE.Group(); pillowG.position.set(1.05, 2.98, 0.55); car.add(pillowG);
add(tbox(1.1, 0.62, 0.2, 1), mat('#ffffff'), 0, 0, 0, pillowG);
const px1 = add(box(1.05, 0.13, 0.06), mat('#e74c3c'), 0, 0, 0.14, pillowG); px1.rotation.z = 0.55;
const px2 = add(box(1.05, 0.13, 0.06), mat('#e74c3c'), 0, 0, 0.14, pillowG); px2.rotation.z = -0.55;
// labels: 4 / 7 / study card / timer
const lab4 = labelPlane(0.55, 0.55); lab4.position.set(0.18, 2.5, 0.55); car.add(lab4); lab4.userData.set('4', '#f39c12', '#ffffff', 230);
const lab7 = labelPlane(0.55, 0.55); lab7.position.set(1.85, 2.5, 0.55); car.add(lab7); lab7.userData.set('7', '#f39c12', '#ffffff', 230);
const studyCard = labelPlane(1.6, 0.7); studyCard.position.set(1.0, 3.18, 0.5); car.add(studyCard); studyCard.userData.set('RMIT 2018', '#2c3e50', '#ffffff', 92);
const timerLab = labelPlane(0.85, 0.6); timerLab.position.set(-1.35, 3.0, 0.55); car.add(timerLab);
// clock + drowsiness meter (S4)
const clockG = new THREE.Group(); clockG.position.set(-0.55, 3.05, 0.5); car.add(clockG);
add(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 20), mat('#ffffff'), 0, 0, 0, clockG).rotation.x = Math.PI / 2;
const clockHand = add(box(0.045, 0.3, 0.03), mat('#e74c3c'), 0, 0.08, 0.06, clockG); clockHand.geometry.translate(0, 0.08, 0);
add(new THREE.SphereGeometry(0.05, 8, 6), mat('#2c3e50'), 0, 0, 0.07, clockG);
const meterBg = add(box(1.3, 0.2, 0.04), mat('#2c3e50'), 1.05, 1.22, 1.17, car);
const meterGeo = new THREE.PlaneGeometry(1.24, 0.14); meterGeo.translate(0.62, 0, 0);
const meterFill = new THREE.Mesh(meterGeo, new THREE.MeshBasicMaterial({ color: '#e74c3c' })); meterFill.position.set(0.47, 1.22, 1.2); meterFill.userData.ndSkip = true; meterFill.renderOrder = 3; car.add(meterFill);
// vibration waves around passenger seat
const waves = [];
for (let i = 0; i < 3; i++) {
  const w = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 6, 28), new THREE.MeshBasicMaterial({ color: '#ffd93b', transparent: true, opacity: 0, depthWrite: false }));
  w.position.set(1.05, 1.15, 0.35); w.userData.ndSkip = true; w.renderOrder = 4; car.add(w); waves.push(w);
}
// AC puffs
const puffs = [];
for (let i = 0; i < 6; i++) {
  const p = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: 0, depthWrite: false }));
  p.userData.ndSkip = true; p.renderOrder = 4; car.add(p); puffs.push(p);
}
// yawn arc dots
const arcDots = [];
for (let i = 0; i < 10; i++) {
  const d = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: '#f39c12', transparent: true, opacity: 0, depthWrite: false }));
  d.userData.ndSkip = true; d.renderOrder = 4; car.add(d); arcDots.push(d);
}
const arcGlow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd93b', transparent: true, opacity: 0, depthWrite: false }));
arcGlow.userData.ndSkip = true; arcGlow.renderOrder = 4; car.add(arcGlow);
const arcPt = (t) => { const a = [1.0, 2.3, 0.55], c = [0, 3.0, 0.55], b = [-1.0, 2.3, 0.55]; return [0, 1, 2].map((k) => (1 - t) * (1 - t) * a[k] + 2 * (1 - t) * t * c[k] + t * t * b[k]); };
// distance markers (S7)
const markers = [];
['0 m', '50 m', '100 m'].forEach((txt, i) => {
  const g = new THREE.Group(); env.add(g);
  for (const px of [-2.3, 2.3]) add(new THREE.CylinderGeometry(0.07, 0.07, 3.9, 6), M.iron, px, 1.95, 0, g);
  add(box(4.8, 0.12, 0.12), M.iron, 0, 3.88, 0, g);
  const lab = labelPlane(1.7, 0.85); lab.position.set(0, 3.38, 0); g.add(lab); lab.userData.set(txt, '#ffffff', '#2c3e50', 110);
  g.userData.i = i; markers.push(g);
});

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

let lastTimerTxt = '';
function worldState(S, f) {
  const ph = PHASE(f);
  dashes.forEach((d) => { d.position.z = -50 + ((d.userData.i * 3.6 + ph) % 54); });
  trees.forEach((t, i) => { t.position.z = -48 + ((t.userData.base + ph) % 54); t.userData.crown.rotation.z = Math.sin(f * 0.04 + i * 1.3) * 0.03; });
  carWheels.forEach((w) => { w.rotation.x = ph * 2.4; });
  car.position.x = S.drift || 0;
  car.rotation.z = (S.rock || 0) * Math.sin((2 * Math.PI * 21 * f) / 1209);
  car.position.y = 0.015 * Math.sin((2 * Math.PI * 21 * f) / 1209 + 1);
  wheelG.rotation.z = -(S.wheel || 0);
  seatP.rotation.z = (S.cradle || 0) * 0.07 * seatRock(f);
  seatP.position.y = 0.92 + (S.vib || 0) * 0.012 * Math.sin(f * 2.2);
  pillowG.visible = (S.pillow || 0) > 0.02; pillowG.scale.setScalar(Math.max(0.01, S.pillow || 0));
  px1.visible = px2.visible = (S.pillowX || 0) > 0.02; px1.scale.setScalar(Math.max(0.01, S.pillowX || 0)); px2.scale.setScalar(Math.max(0.01, S.pillowX || 0));
  lab4.visible = (S.n4 || 0) > 0.02; lab4.scale.setScalar(Math.max(0.01, S.n4 || 0));
  lab7.visible = (S.n7 || 0) > 0.02; lab7.scale.setScalar(Math.max(0.01, S.n7 || 0));
  studyCard.visible = (S.study || 0) > 0.02; studyCard.scale.setScalar(Math.max(0.01, S.study || 0));
  clockG.visible = (S.study || 0) > 0.02; clockHand.rotation.z = -(S.clockT || 0) * Math.PI * 3;
  meterBg.visible = meterFill.visible = (S.study || 0) > 0.02; meterFill.scale.x = Math.max(0.001, S.meter || 0);
  waves.forEach((w, i) => { const t = ((f % 30) / 30 + i / 3) % 1; w.scale.setScalar(0.55 + t * 1.1); w.material.opacity = (S.waves || 0) * (1 - t) * 0.9; w.visible = w.material.opacity > 0.03; });
  puffs.forEach((p, i) => {
    const t = (f * 0.028 + i / 6) % 1;
    p.position.set(1.3 + (1.05 - 1.3) * t + Math.sin(f * 0.2 + i * 2) * 0.05, 1.25 + (2.3 - 1.25) * t, 1.05 + (0.45 - 1.05) * t);
    p.scale.setScalar(0.05 + t * 0.13); p.material.opacity = (S.ac || 0) * (1 - t) * 0.85; p.visible = p.material.opacity > 0.03;
  });
  arcDots.forEach((d, i) => { const t = i / 9; const [x, y, z] = arcPt(t); d.position.set(x, y, z); d.material.opacity = (S.arc || 0) > t ? 0.85 : 0; d.visible = d.material.opacity > 0.03; });
  { const [x, y, z] = arcPt(Math.min(1, S.arc || 0)); arcGlow.position.set(x, y, z); arcGlow.material.opacity = (S.arc || 0) > 0.02 && (S.arc || 0) < 1 ? 0.9 : 0; arcGlow.visible = arcGlow.material.opacity > 0.03; }
  timerLab.visible = (S.timer ?? -1) >= 0;
  if (timerLab.visible) { const txt = Math.ceil(S.timer) + 's'; if (txt !== lastTimerTxt) { lastTimerTxt = txt; timerLab.userData.set(txt, '#e74c3c', '#ffffff', 120); } }
  markers.forEach((g) => { g.visible = f >= 911; g.position.z = -22 + (S.markers || 0) * 28 - g.userData.i * 9; });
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
