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

// ---------- world: stage / lab (own builds) ----------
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
const AMB = (f) => f * Math.PI * 2 / 91; // ambient phase; period 91 -> f0 and f1092 match for the loop

// ===== STAGE (S1/S2/S4/S5/S7/S8) =====
const stage = new THREE.Group(); world.add(stage);
{
  const fl = add(new THREE.PlaneGeometry(18, 14), M.plank, 0, 0, 0, stage, { cast: false }); fl.rotation.x = -Math.PI / 2;
  add(tbox(18, 8, 0.3, 3), mat('#3d2b4a'), 0, 4, -3.4, stage, { cast: false });
  add(tbox(18, 0.8, 0.35, 2), mat('#7a1f2b'), 0, 6.6, -3.2, stage, { cast: false }); // valance
  // footlights
  for (let x = -4; x <= 4; x += 1) { const s = add(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd93b' }), x, 0.12, 2.6, stage, { cast: false }); s.userData.ndSkip = true; }
}
// curtains (sway)
const curtains = [];
for (const s of [-1, 1]) {
  const c = add(new THREE.PlaneGeometry(1.5, 6.4, 6, 1), mat('#a52a3a'), s * 3.1, 3.2, -2.9, stage);
  c.userData.base = c.geometry.attributes.position.array.slice(); c.userData.side = s; curtains.push(c);
  add(new THREE.CylinderGeometry(0.06, 0.06, 6.4, 6), mat('#d4af37'), s * 3.1, 3.2, -2.8, stage);
}
// spotlights (cones sweep)
const spots = [];
for (const s of [-1, 1]) {
  const g = new THREE.Group(); g.position.set(s * 3.4, 5.6, 1.8); stage.add(g);
  add(new THREE.CylinderGeometry(0.16, 0.22, 0.4, 8), M.iron, 0, 0, 0, g);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 5.6, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
  cone.position.y = -2.8; cone.userData.ndSkip = true; cone.renderOrder = 2; g.add(cone);
  spots.push(g);
}
// audience heads (bob, foreground)
const audHeads = [];
for (let i = 0; i < 7; i++) {
  const h = add(new THREE.SphereGeometry(0.34, 10, 8), mat(['#2c3e50', '#5a3b2a', '#7a1f2b', '#275d73'][i % 4]), -3.0 + i * 1.0, 0.12, 3.1, stage, { cast: false });
  h.scale.y = 0.85; audHeads.push(h);
}
// DO NOT TRY sign (always on stage sets)
const dntSign = labelPlane(1.9, 0.55); dntSign.position.set(1.55, 3.05, -3.15); stage.add(dntSign); dntSign.userData.set('DO NOT TRY', '#e74c3c', '#ffffff', 84);
// table + tray + big object + tiny pieces (S2)
const tableG = new THREE.Group(); tableG.position.set(1.35, 0, -0.4); stage.add(tableG);
add(tbox(2.0, 0.12, 1.0, 1), M.wood, 0, 0.8, 0, tableG);
for (const [lx, lz] of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]) add(tbox(0.1, 0.8, 0.1, 1), M.beam, lx, 0.4, lz, tableG);
add(tbox(1.5, 0.06, 0.7, 1), mat('#9aa3ad'), 0, 0.89, 0, tableG); // tray
const bigObj = add(tbox(0.55, 0.4, 0.4, 1), mat('#7f8c8d'), -0.2, 1.12, 0, tableG);
const tinyPieces = [];
for (let i = 0; i < 8; i++) { const p = add(tbox(0.13, 0.09, 0.13, 1), mat('#b9c2cc'), -0.55 + (i % 4) * 0.32, 0.97, -0.18 + Math.floor(i / 4) * 0.34, tableG); tinyPieces.push(p); }
// name / nickname plates (S2)
const namePlate = labelPlane(2.8, 0.55); namePlate.position.set(-0.5, 4.15, -3.15); stage.add(namePlate); namePlate.userData.set('MICHEL LOTITO', '#2c3e50', '#ffffff', 64);
const nickPlate = labelPlane(2.8, 0.55); nickPlate.position.set(-0.5, 3.45, -3.15); stage.add(nickPlate); nickPlate.userData.set('MISTER EAT-ALL', '#f39c12', '#ffffff', 64);
// claim panel + mini plane icon (S1)
const claimPanel = labelPlane(3.0, 0.65); claimPanel.position.set(0.2, 4.15, -3.15); stage.add(claimPanel); claimPanel.userData.set('CLAIM: A PLANE?', '#ffffff', '#7a1f2b', 72);
// Cessna (solid -> ghost), prop spins
const plane = new THREE.Group(); plane.position.set(1.25, 2.7, -1.2); stage.add(plane);
const planeMats = [];
{
  const pm = (c) => { const m = toon({ color: c }); planeMats.push(m); return m; };
  const fus = add(new THREE.CylinderGeometry(0.32, 0.2, 2.6, 10), pm('#e8edf2'), 0, 0, 0, plane); fus.rotation.z = Math.PI / 2;
  add(tbox(0.7, 0.08, 2.2, 1), pm('#2e86c1'), 0.25, 0.32, 0, plane); // wing
  add(tbox(0.45, 0.06, 0.9, 1), pm('#2e86c1'), -1.15, 0.15, 0, plane); // tailplane
  add(tbox(0.4, 0.5, 0.06, 1), pm('#2e86c1'), -1.15, 0.3, 0, plane); // fin
  add(new THREE.SphereGeometry(0.24, 10, 8), pm('#5fa8bf'), 0.55, 0.22, 0, plane); // canopy
}
const prop = new THREE.Group(); prop.position.set(1.38, 0, 0); plane.add(prop);
add(tbox(0.05, 1.1, 0.12, 1), mat('#2c3e50'), 0, 0, 0, prop);
add(tbox(0.05, 0.12, 1.1, 1), mat('#2c3e50'), 0, 0, 0, prop);
const setGhost = (g) => planeMats.forEach((m) => { m.transparent = g; m.opacity = g ? 0.28 : 1; m.needsUpdate = true; });
// Guinness plaque + claim sign (S4/S5)
const plaque = new THREE.Group(); plaque.position.set(-1.15, 3.55, -3.1); stage.add(plaque);
add(tbox(1.7, 1.3, 0.1, 1), mat('#d4af37'), 0, 0, 0, plaque);
const plaqueTxt = labelPlane(1.5, 0.5); plaqueTxt.position.set(0, 0.15, 0.07); plaque.add(plaqueTxt); plaqueTxt.userData.set('GUINNESS', '#2c3e50', '#ffd93b', 80);
const claimSign = labelPlane(2.6, 0.6); claimSign.position.set(0.1, 4.15, -3.15); stage.add(claimSign); claimSign.userData.set('GUINNESS CLAIM', '#2c3e50', '#ffd93b', 68);
// UNCONFIRMED stamp (S5)
const stamp = labelPlane(2.1, 0.55); stamp.position.set(0.95, 3.5, -0.9); stamp.rotation.z = -0.18; stage.add(stamp); stamp.userData.set('UNCONFIRMED', '#ffffff', '#e74c3c', 72);
// bicycle (S7)
const bike = new THREE.Group(); bike.position.set(-1.7, 0, -0.6); stage.add(bike);
const bikeWheels = [];
for (const s of [-1, 1]) { const w = add(new THREE.TorusGeometry(0.42, 0.05, 6, 18), mat('#2c3e50'), s * 0.55, 0.42, 0, bike); bikeWheels.push(w); }
{ const bar = (x1, y1, x2, y2) => { const L = Math.hypot(x2 - x1, y2 - y1); const b = add(tbox(L, 0.06, 0.06, 1), mat('#e74c3c'), (x1 + x2) / 2, (y1 + y2) / 2, 0, bike); b.rotation.z = Math.atan2(y2 - y1, x2 - x1); };
  bar(-0.55, 0.42, 0, 0.95); bar(0, 0.95, 0.55, 0.42); bar(-0.55, 0.42, 0.55, 0.42); bar(0, 0.95, 0.1, 1.15); }
add(tbox(0.3, 0.07, 0.18, 1), mat('#7a4a2a'), -0.05, 1.0, 0, bike); // seat
// verdict panels (S7)
const docPanel = labelPlane(2.0, 0.6); docPanel.position.set(-1.1, 3.25, -3.15); stage.add(docPanel); docPanel.userData.set('DOCUMENTED', '#27ae60', '#ffffff', 72);
const dispPanel = labelPlane(2.3, 0.6); dispPanel.position.set(1.15, 3.9, -3.15); stage.add(dispPanel); dispPanel.userData.set('DISPUTED', '#e74c3c', '#ffffff', 84);

// ===== LAB (S3/S6) =====
const lab = new THREE.Group(); world.add(lab);
{
  const fl = add(new THREE.PlaneGeometry(16, 12), mat('#d5ece4'), 0, 0, 0, lab, { cast: false }); fl.rotation.x = -Math.PI / 2;
  add(tbox(16, 7, 0.3, 3), mat('#e6f5ee'), 0, 3.5, -3.2, lab, { cast: false });
  add(tbox(1.6, 2.2, 0.5, 1), mat('#ffffff'), -3.9, 1.1, -2.7, lab); // cabinet
  add(tbox(2.6, 0.5, 1.1, 1), mat('#bfe3d9'), 0, 0.5, -1.9, lab); // exam table
}
// stomach chart board (pops S3, studied S6)
const chartBoard = new THREE.Group(); chartBoard.position.set(0.8, 3.0, -3.0); lab.add(chartBoard);
add(tbox(2.2, 2.0, 0.12, 1), mat('#ffffff'), 0, 0, 0, chartBoard);
const stomach = new THREE.Group(); stomach.position.set(0, 0.05, 0.12); chartBoard.add(stomach);
{
  const sm = mat('#e8a0b4');
  for (const [sx, sy, ss] of [[-0.35, 0.25, 0.34], [0.05, 0.05, 0.44], [0.4, -0.2, 0.3], [-0.1, -0.35, 0.26]]) { const b = add(new THREE.SphereGeometry(ss, 10, 8), sm, sx, sy, 0, stomach); b.scale.set(1, 0.85, 0.4); }
  add(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 6), sm, -0.55, 0.55, 0, stomach).rotation.z = 0.5;
}
const chartPieces = [];
for (let i = 0; i < 5; i++) { const p = add(tbox(0.11, 0.08, 0.05, 1), mat('#9aa3ad'), -0.3 + i * 0.16, 0.12 - (i % 2) * 0.2, 0.16, stomach); p.userData.x0 = p.position.x; p.userData.y0 = p.position.y; chartPieces.push(p); }
// clock (turns)
const clockG = new THREE.Group(); clockG.position.set(-1.65, 3.9, -3.0); lab.add(clockG);
add(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 20), mat('#ffffff'), 0, 0, 0, clockG).rotation.x = Math.PI / 2;
const hourH = add(box(0.06, 0.3, 0.03), mat('#2c3e50'), 0, 0.1, 0.06, clockG); hourH.geometry.translate(0, 0.08, 0);
const minH = add(box(0.045, 0.42, 0.03), mat('#2c3e50'), 0, 0.12, 0.07, clockG); minH.geometry.translate(0, 0.12, 0);
// monitor (flickers)
const monitor = new THREE.Group(); monitor.position.set(3.1, 2.4, -2.6); lab.add(monitor);
add(tbox(1.1, 0.85, 0.12, 1), mat('#2c3e50'), 0, 0, 0, monitor);
const screenM = new THREE.MeshBasicMaterial({ color: '#7fe8c9' });
const screen = add(new THREE.PlaneGeometry(0.95, 0.7), screenM, 0, 0, 0.07, monitor, { cast: false }); screen.userData.ndSkip = true;
add(tbox(0.12, 0.7, 0.12, 1), M.iron, 0, -0.75, 0, monitor);
// NO CLEAR EXPLANATION sign (S6)
const docSign = labelPlane(3.2, 0.6); docSign.position.set(0.1, 4.3, -3.05); lab.add(docSign); docSign.userData.set('NO CLEAR EXPLANATION', '#ffffff', '#e74c3c', 60);
// ceiling fan (spins)
const fan = new THREE.Group(); fan.position.set(0, 5.6, -1.2); lab.add(fan);
add(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6), M.iron, 0, 0.35, 0, fan);
const fanBlades = new THREE.Group(); fan.add(fanBlades);
for (let i = 0; i < 3; i++) { const h = new THREE.Group(); h.rotation.y = i * Math.PI * 2 / 3; fanBlades.add(h); add(box(1.1, 0.04, 0.3), mat('#aeb6bf'), 0.65, 0, 0, h); }

function worldState(S, f) {
  stage.visible = S.set === 'stage'; lab.visible = S.set === 'lab';
  const a = AMB(f);
  // stage life
  curtains.forEach((c, i) => { const pa = c.geometry.attributes.position, base = c.userData.base; for (let k = 0; k < pa.count; k++) { const x = base[k * 3]; pa.setZ(k, Math.sin(a * 3 + x * 4 + i * 2) * 0.07); } pa.needsUpdate = true; });
  spots.forEach((g, i) => { g.rotation.z = Math.sin(a * 2 + i * Math.PI) * 0.16; g.rotation.x = Math.sin(a * 1.5 + i) * 0.05; });
  audHeads.forEach((h, i) => { h.position.y = 0.05 + Math.abs(Math.sin(a * 4 + i * 1.1)) * 0.07; });
  tableG.visible = f >= 145 && f <= 328;
  bigObj.visible = (S.bigObj || 0) > 0.03; bigObj.scale.setScalar(Math.max(0.05, S.bigObj || 0));
  tinyPieces.forEach((p, i) => { const on = (S.trayPieces || 0) > i / 8; p.visible = on; });
  namePlate.visible = (S.nameScale || 0) > 0.02; namePlate.scale.setScalar(Math.max(0.01, S.nameScale || 0));
  nickPlate.visible = (S.nickScale || 0) > 0.02; nickPlate.scale.setScalar(Math.max(0.01, S.nickScale || 0));
  claimPanel.visible = (S.claimPanel || 0) > 0.02; claimPanel.scale.setScalar(Math.max(0.01, S.claimPanel || 0));
  const planeOn = (S.planeSolid || 0) > 0.02 || (S.planeGhost || 0) > 0.02 || (S.claimPlane || 0) > 0.02;
  plane.visible = planeOn;
  if (planeOn) {
    const sc = Math.max(0.01, (S.planeScale ?? 1)) * Math.max(S.planeSolid || 0, S.planeGhost || 0, S.claimPlane || 0);
    plane.scale.setScalar(sc);
    plane.position.y = 2.7 + (S.planeBob || 0);
    plane.rotation.y = Math.sin(a * 2) * 0.04;
    prop.rotation.x = f * 0.9;
    setGhost((S.planeGhost || 0) > 0.02 && (S.planeSolid || 0) <= 0.02);
  }
  plaque.visible = (S.plaque || 0) > 0.02; plaque.scale.setScalar(Math.max(0.01, S.plaque || 0));
  claimSign.visible = (S.claimSign || 0) > 0.02; claimSign.scale.setScalar(Math.max(0.01, S.claimSign || 0));
  stamp.visible = (S.stamp || 0) > 0.02; stamp.scale.setScalar(Math.max(0.01, S.stamp || 0));
  bike.visible = (S.bike || 0) > 0.02; bike.scale.setScalar(Math.max(0.01, S.bike || 0));
  bikeWheels.forEach((w) => { w.rotation.z = f * 0.05; });
  docPanel.visible = (S.docPanel || 0) > 0.02; docPanel.scale.setScalar(Math.max(0.01, S.docPanel || 0));
  dispPanel.visible = (S.dispPanel || 0) > 0.02; dispPanel.scale.setScalar(Math.max(0.01, S.dispPanel || 0));
  // lab life
  chartBoard.visible = (S.stomachPop || 0) > 0.02; chartBoard.scale.setScalar(Math.max(0.01, S.stomachPop || 0));
  stomach.rotation.z = (S.stomachWob || 0) * 0.12;
  stomach.scale.setScalar(1 + Math.abs(S.stomachWob || 0) * 0.05);
  chartPieces.forEach((p, i) => { p.position.x = p.userData.x0 + (S.piecesShift || 0) * 0.12 * (i % 2 ? 1 : -1); p.position.y = p.userData.y0 + Math.sin(a * 5 + i * 1.7) * 0.02; });
  minH.rotation.z = -f * 0.03; hourH.rotation.z = -f * 0.003;
  screenM.color.setHSL(0.42, 0.55, 0.55 + 0.18 * Math.sin(f * 1.7) * (Math.sin(f * 0.31) > 0 ? 1 : 0.3));
  fanBlades.rotation.y = f * 0.35;
  docSign.visible = (S.docSign || 0) > 0.02; docSign.scale.setScalar(Math.max(0.01, S.docSign || 0));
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
