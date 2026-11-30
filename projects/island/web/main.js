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


// ===== ISLAND WORLD (own builds) =====
const water = add(new THREE.PlaneGeometry(120, 120), mat('#2e7fa8'), 0, -0.28, -20, world, { cast: false }); water.rotation.x = -Math.PI / 2;
const waves = [];
for (let i = 0; i < 10; i++) { const w = add(box(1.6 + (i % 3) * 0.5, 0.07, 0.16), mat('#bfe9f7'), -8 + i * 1.7, -0.18, -3.5 - (i % 4) * 1.6, world, { cast: false }); w.userData.x0 = w.position.x; waves.push(w); }
// island background
const island = new THREE.Group(); island.position.set(0.6, 0, -9); world.add(island);
{
  const hill = add(new THREE.SphereGeometry(5.2, 18, 12), mat('#4e8a3c'), 0, -2.2, 0, island, { cast: false }); hill.scale.set(1.25, 0.62, 0.8);
  const rock = add(new THREE.SphereGeometry(2.2, 12, 8), mat('#8a8f96'), 3.4, -0.4, 0.8, island); rock.scale.set(1.1, 0.7, 0.8);
  const sand = add(new THREE.SphereGeometry(3.4, 14, 8), mat('#e8d29a'), -1.2, -1.15, 1.6, island, { cast: false }); sand.scale.set(1.3, 0.35, 0.7);
}
const crowns = [];
for (const [x, z, s] of [[-2.6, -0.5, 1], [-0.8, -1.2, 1.2], [1.2, -0.8, 0.9], [2.6, -1.4, 1.1], [-3.8, 0.4, 0.8], [0.2, 0.6, 0.75]]) {
  const t = new THREE.Group(); t.position.set(x, 0.7, z); island.add(t);
  add(new THREE.CylinderGeometry(0.13, 0.2, 1.5 * s, 6), M.trunk, 0, 0.7 * s, 0, t);
  const c = add(new THREE.SphereGeometry(1.0 * s, 12, 8), M.pine, 0, 1.9 * s, 0, t); c.scale.y = 0.85; crowns.push(c);
  const c2 = add(new THREE.SphereGeometry(0.65 * s, 10, 8), M.bush, 0.55 * s, 1.55 * s, 0.2, t); crowns.push(c2);
}
// lighthouse + sweeping beam
const lighthouse = new THREE.Group(); lighthouse.position.set(3.9, 0.6, -1.6); island.add(lighthouse);
add(new THREE.CylinderGeometry(0.34, 0.44, 2.6, 10), mat('#f4f1ea'), 0, 1.3, 0, lighthouse);
add(new THREE.CylinderGeometry(0.38, 0.38, 0.5, 10), mat('#b8282b'), 0, 1.9, 0, lighthouse);
add(new THREE.ConeGeometry(0.5, 0.6, 10), mat('#2c3e50'), 0, 2.95, 0, lighthouse);
const beam = add(new THREE.ConeGeometry(0.85, 5.5, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), 0, 2.55, 0, lighthouse, { cast: false });
beam.geometry.translate(0, -2.75, 0); beam.userData.ndSkip = true; beam.renderOrder = 2;
const beamPivot = new THREE.Group(); beamPivot.position.set(0, 2.55, 0); lighthouse.add(beamPivot); beamPivot.add(beam); beam.position.set(0, 0, 0); beam.rotation.z = Math.PI / 2.3;
// patrol light post on shore
const patrolLight = add(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff5252' }), -3.2, 1.1, 2.2, island, { cast: false });
patrolLight.userData.ndSkip = true;
add(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), M.iron, -3.2, 0.55, 2.2, island);
// NO LANDING sign
const signG = new THREE.Group(); signG.position.set(1.15, 0, -2.2); world.add(signG);
add(tbox(0.12, 1.7, 0.12, 1), M.beam, 0, 0.85, 0, signG);
const noLanding = labelPlane(1.7, 0.85); noLanding.position.set(0, 1.9, 0.08); signG.add(noLanding); noLanding.userData.set('NO LANDING', '#b8282b', '#ffffff', 72);
// name board
const nameBoard = labelPlane(4.4, 0.95); nameBoard.position.set(0.3, 3.3, -3.6); world.add(nameBoard); nameBoard.userData.set('ILHA DA QUEIMADA GRANDE', '#2c3e50', '#ffffff', 54);
// barrier arm
const barrierG = new THREE.Group(); barrierG.position.set(1.7, 0, -1.4); world.add(barrierG);
add(tbox(0.3, 1.1, 0.3, 1), mat('#f39c12'), 0, 0.55, 0, barrierG);
const barrierArm = new THREE.Group(); barrierArm.position.set(0, 1.05, 0); barrierG.add(barrierArm);
{ const a = add(box(2.6, 0.14, 0.14), mat('#e74c3c'), -1.3, 0, 0, barrierArm); const b = add(box(0.5, 0.16, 0.16), mat('#ffffff'), -1.9, 0, 0, barrierArm); const c = add(box(0.5, 0.16, 0.16), mat('#ffffff'), -0.8, 0, 0, barrierArm); }
// boat foreground
const boatG = new THREE.Group(); world.add(boatG);
{
  add(tbox(7.5, 0.22, 3.4, 2), M.plank, 0, -0.12, 0.7, boatG, { cast: false });
  add(tbox(7.5, 0.7, 0.18, 2), mat('#b03a2e'), 0, 0.2, 2.35, boatG);
  add(tbox(0.18, 0.7, 3.4, 2), mat('#b03a2e'), -3.7, 0.2, 0.7, boatG);
  add(tbox(0.18, 0.7, 3.4, 2), mat('#b03a2e'), 3.7, 0.2, 0.7, boatG);
  add(new THREE.CylinderGeometry(0.07, 0.09, 3.4, 6), M.beam, 2.6, 1.7, -0.6, boatG);
  add(box(0.7, 0.45, 0.05), mat('#e74c3c'), 2.25, 2.9, -0.6, boatG);
}
// beach set
const beachG = new THREE.Group(); world.add(beachG);
{
  const sand = add(new THREE.PlaneGeometry(18, 12), mat('#e8d29a'), 0, -0.02, 0, beachG, { cast: false }); sand.rotation.x = -Math.PI / 2;
  const branch = add(new THREE.CylinderGeometry(0.09, 0.13, 3.6, 6), M.trunk, 0.9, 1.5, -0.9, beachG); branch.rotation.z = 1.15;
  add(new THREE.CylinderGeometry(0.16, 0.24, 2.2, 6), M.trunk, -0.6, 1.1, -1.1, beachG);
  const c = add(new THREE.SphereGeometry(1.3, 12, 8), M.pine, -0.6, 2.9, -1.1, beachG); crowns.push(c);
}
const umbrellaG = new THREE.Group(); umbrellaG.position.set(-0.9, 0, -0.2); beachG.add(umbrellaG);
add(new THREE.CylinderGeometry(0.045, 0.045, 2.2, 6), M.iron, 0, 1.1, 0, umbrellaG);
add(new THREE.ConeGeometry(1.25, 0.5, 10), mat('#e74c3c'), 0, 2.25, 0, umbrellaG);
// evolution set
const evoG = new THREE.Group(); world.add(evoG);
{
  const main = add(new THREE.SphereGeometry(2.6, 14, 10), mat('#5c8a3c'), -3.4, -1.0, -1.6, evoG, { cast: false }); main.scale.set(1.2, 0.6, 0.8);
  const isl = add(new THREE.SphereGeometry(2.4, 14, 10), mat('#4e8a3c'), 2.4, -0.9, -1.6, evoG, { cast: false }); isl.scale.set(1.2, 0.62, 0.8);
  add(new THREE.CylinderGeometry(0.13, 0.2, 1.4, 6), M.trunk, 2.2, 0.6, -1.8, evoG);
  const c = add(new THREE.SphereGeometry(0.95, 12, 8), M.pine, 2.2, 1.9, -1.8, evoG); crowns.push(c);
}
const bridge = add(box(3.6, 0.22, 1.1), mat('#c9a86a'), -0.4, 0.05, -1.6, evoG);
const tlBar = add(box(3.2, 0.2, 0.1), mat('#f39c12'), 0, 3.15, -1.2, evoG, { cast: false }); tlBar.geometry.translate(1.6, 0, 0); tlBar.position.x = -1.6;
const tlLabel = labelPlane(2.2, 0.55); tlLabel.position.set(0, 3.75, -1.2); evoG.add(tlLabel); tlLabel.userData.set('11,000 YEARS', '#2c3e50', '#ffd93b', 84);
// research cones
const researchG = new THREE.Group(); world.add(researchG);
for (let i = 0; i < 4; i++) { const cone = add(new THREE.ConeGeometry(0.22, 0.55, 8), mat('#e67e22'), -1.8 + i * 1.1, 0.28, -0.7, researchG); add(box(0.5, 0.06, 0.5), mat('#d35400'), -1.8 + i * 1.1, 0.03, -0.7, researchG); }
// golden lancehead snake (3D)
const snakeG = new THREE.Group(); world.add(snakeG);
const goldM = mat('#d9a441'), goldD = mat('#b07d2a');
let snakeHead, snakeTongue;
{
  for (let i = 0; i < 6; i++) { const seg = add(new THREE.SphereGeometry(0.24 - i * 0.018, 10, 8), i % 2 ? goldD : goldM, -i * 0.22, 0.14 + Math.sin(i * 1.2) * 0.04, Math.sin(i * 1.6) * 0.13, snakeG); seg.scale.y = 0.72; }
  const neck = add(new THREE.CylinderGeometry(0.1, 0.14, 0.85, 8), goldM, 0.32, 0.5, 0, snakeG); neck.rotation.z = -0.35;
  snakeHead = add(new THREE.SphereGeometry(0.2, 12, 8), goldM, 0.55, 0.95, 0, snakeG); snakeHead.scale.set(1.35, 0.8, 0.9);
  add(new THREE.SphereGeometry(0.045, 6, 5), mat('#1a1a1a'), 0.66, 1.02, 0.11, snakeG, { cast: false });
  add(new THREE.SphereGeometry(0.045, 6, 5), mat('#1a1a1a'), 0.66, 1.02, -0.11, snakeG, { cast: false });
  snakeTongue = add(box(0.3, 0.03, 0.05), mat('#e74c3c'), 0.85, 0.92, 0, snakeG, { cast: false });
}
// bird (3D)
const birdG = new THREE.Group(); world.add(birdG);
let wingL, wingR;
{
  const body = add(new THREE.SphereGeometry(0.17, 10, 8), mat('#5fa8bf'), 0, 0, 0, birdG); body.scale.set(1.4, 0.85, 0.85);
  add(new THREE.SphereGeometry(0.11, 8, 6), mat('#dcebf8'), 0.24, 0.06, 0, birdG);
  const beak = add(new THREE.ConeGeometry(0.05, 0.16, 5), mat('#f39c12'), 0.38, 0.04, 0, birdG); beak.rotation.z = -Math.PI / 2;
  wingL = add(box(0.34, 0.03, 0.2), mat('#2e86c1'), -0.02, 0.08, 0.2, birdG); wingL.geometry.translate(0, 0, 0.1);
  wingR = add(box(0.34, 0.03, 0.2), mat('#2e86c1'), -0.02, 0.08, -0.2, birdG); wingR.geometry.translate(0, 0, -0.1);
}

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
  boatG.visible = S.set === 'boat'; beachG.visible = S.set === 'beach' || S.set === 'research';
  evoG.visible = S.set === 'evo'; researchG.visible = S.set === 'research';
  island.visible = S.set === 'boat' || S.set === 'island';
  water.visible = S.set !== 'beach' && S.set !== 'research';
  waves.forEach((w, i) => { w.visible = water.visible; w.position.x = w.userData.x0 + Math.sin(f * 0.05 + i * 1.7) * 0.35; w.position.y = -0.18 + Math.sin(f * 0.09 + i) * 0.03; });
  crowns.forEach((c, i) => { c.rotation.z = Math.sin(f * 0.04 + i * 1.3) * 0.03; });
  beamPivot.rotation.y = f * 0.03;
  boatG.position.y = Math.sin(f * 0.07) * 0.05; boatG.rotation.z = Math.sin(f * 0.05) * 0.008;
  const patrolOn = (S.patrol || 0) > 0;
  patrolLight.visible = patrolOn; patrolLight.material.color.setHex(Math.sin(f * 0.5) > 0 ? 0xff5252 : 0x7a1f1f);
  signG.visible = (S.sign || 0) > 0.02; signG.scale.setScalar(Math.max(0.01, S.sign || 0));
  nameBoard.visible = (S.nameScale || 0) > 0.02; nameBoard.scale.setScalar(Math.max(0.01, S.nameScale || 0));
  barrierG.visible = S.set === 'boat' && f >= 286 && f <= 399;
  umbrellaG.visible = S.set === 'beach';
  barrierArm.rotation.z = (1 - (S.barrier || 0)) * 1.25;
  umbrellaG.rotation.z = (1 - (S.umbrella ?? 1)) * 1.35; umbrellaG.position.y = -(1 - (S.umbrella ?? 1)) * 0.35;
  bridge.position.y = 0.05 - (1 - (S.bridge ?? 1)) * 0.85;
  tlBar.scale.x = Math.max(0.01, S.timeline || 0); tlLabel.visible = (S.timeline || 0) > 0.45;
  // snake placement per set
  const rise = S.snake || 0;
  snakeG.visible = rise > 0.02;
  if (S.set === 'boat') snakeG.position.set(0.95, -0.55 + rise * 0.75, -2.0);
  else if (S.set === 'evo') snakeG.position.set(1.3, 0.05 + rise * 0.1, -1.2);
  else if (S.set === 'research') snakeG.position.set(1.9, 0.05, -1.6);
  else snakeG.position.set(0.75, 0.55 + rise * 0.35, -0.7);
  const lunge = S.lunge || 0;
  snakeG.position.x -= lunge * 0.55; snakeG.position.y += lunge * 0.3;
  snakeHead.position.x = 0.55 + ((S.snakeTrack || 0) ? Math.sin(f * 0.12) * 0.08 : 0) - lunge * 0.25;
  snakeTongue.visible = (S.snakeTrack || 0) > 0 && (f % 24) < 7;
  // bird flight
  birdG.visible = (S.bird || 0) > 0 || S.set === 'island' || S.set === 'boat';
  if (S.set === 'evo') { const t = Math.min(1, Math.max(0, (f - 580) / 60)); birdG.position.set(3.2 - t * 4.6, 1.7 + t * 0.5 + Math.sin(f * 0.2) * 0.08, -1.0); birdG.rotation.y = Math.PI; }
  else { birdG.position.set(Math.sin(f * 0.012) * 3.4, 3.3 + Math.sin(f * 0.06) * 0.25, -3.6); birdG.rotation.y = Math.cos(f * 0.012) > 0 ? Math.PI / 2 : -Math.PI / 2; }
  const flap = Math.sin(f * 0.55) * 0.55; wingL.rotation.x = flap; wingR.rotation.x = -flap;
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
