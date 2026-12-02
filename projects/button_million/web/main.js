import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt, PHASE } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([118, 118, 118, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [112, 120, 106]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#8a6543' }), cypress: toon({ color: '#558a49' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#a09c95' }), bronze: toon({ color: '#c79f5c' }), wood: toon({ color: '#9e7147' }), door: toon({ color: '#7f5434' }),
  window: toon({ color: '#4d4456' }), red: toon({ color: '#b8282b' }),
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
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight('#cfe4ff', 0.95); fill.position.set(-30, 18, 28); scene.add(fill); scene.add(fill.target);
const rim = new THREE.DirectionalLight('#ffe2b0', 1.05); rim.position.set(-12, 14, -45); scene.add(rim); scene.add(rim.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world: one continuous residential street (own builds, per REFERENCE_RESEARCH.md) ----------
const DECK = 0;
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#1f5f7a') }, shal: { value: new THREE.Color('#4fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
const world = new THREE.Group(); scene.add(world);
const mat = (c) => toon({ color: c });
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const puff = (color = '#eef3f8') => {
  const p = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }));
  p.userData.ndSkip = true; world.add(p); return p;
};
const clouds = [];
for (let i = 0; i < 7; i++) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, fog: false }));
  m.scale.set(16 + i * 3, 3.2, 5); m.position.set(-120 + i * 42, 34 + (i % 3) * 5, -90 - (i % 2) * 40);
  m.userData.ndSkip = true; m.userData.x0 = m.position.x; m.renderOrder = -1; scene.add(m); clouds.push(m);
}

// ground, road, sidewalks (extend far past every framing)
add(box(560, 0.1, 240), M.grass, 20, -0.06, 10, world, { cast: false });
add(box(560, 0.08, 8), mat('#4c4f57'), 20, 0.0, 10, world, { cast: false }); // asphalt z 6..14
for (let x = -180; x < 220; x += 6) add(box(2.4, 0.02, 0.18), mat('#e8e4da'), x, 0.05, 10, world, { cast: false });
add(box(560, 0.1, 1.8), mat('#c9c4b8'), 20, 0.02, 5.1, world, { cast: false }); // sidewalk north
add(box(560, 0.1, 1.8), mat('#c9c4b8'), 20, 0.02, 14.9, world, { cast: false }); // sidewalk south
add(box(560, 0.14, 0.3), mat('#a8a294'), 20, 0.04, 6.05, world, { cast: false });
add(box(560, 0.14, 0.3), mat('#a8a294'), 20, 0.04, 13.95, world, { cast: false });
// far hills (bright, natural distance)
for (const [hx, hz, hs] of [[-60, -120, 90], [40, -140, 120], [150, -110, 80], [0, 130, 110], [120, 140, 90]]) {
  const h = add(new THREE.SphereGeometry(1, 16, 10), M.hillFar, hx, -hs * 0.55, hz, world, { cast: false }); h.scale.set(hs, hs * 0.62, hs * 0.5);
}

// generic houses (facades) continuing past both ends
const houseCols = ['#e8dcc8', '#d8e4ee', '#eedaD2', '#dfe8d2', '#e8d2d2'];
const winMat = () => new THREE.MeshBasicMaterial({ color: '#ffd98a' });
const streetLamps = [];
function facadeHouse(cx, cz, flip, ci) {
  const g = new THREE.Group(); g.position.set(cx, 0, cz); if (flip) g.rotation.y = Math.PI; world.add(g);
  add(tbox(8, 3.4, 6, 3), mat(houseCols[ci % houseCols.length]), 0, 1.7, -3, g);
  const r1 = add(box(8.6, 0.18, 3.6), M.roof, 0, 4.1, -1.6, g); r1.rotation.x = 0.5;
  const r2 = add(box(8.6, 0.18, 3.6), M.roof, 0, 4.1, -4.4, g); r2.rotation.x = -0.5;
  add(box(1.0, 2.1, 0.12), M.door, -2.2, 1.05, 0.05, g);
  for (const wx of [0.4, 2.6]) { const w = add(box(1.3, 1.2, 0.08), winMat(), wx, 1.8, 0.04, g, { cast: false }); streetLamps.push(w); }
  add(box(2.2, 0.14, 1.4), mat('#c9c4b8'), -2.2, 0.07, 0.7, g, { cast: false });
  return g;
}
for (let i = 0, x = -110; x <= 190; x += 13, i++) {
  if (Math.abs(x) > 7 && Math.abs(x - 42) > 7 && Math.abs(x - 64) > 7) facadeHouse(x, 0, false, i);
  if (Math.abs(x - 20) > 7) facadeHouse(x + 6, 22, true, i + 2);
}
// streetlights + trees
const trees = [];
for (let x = -96; x <= 180; x += 24) {
  for (const [lx, lz] of [[x + 3, 5.6], [x + 12, 14.4]]) {
    add(new THREE.CylinderGeometry(0.07, 0.09, 4.5, 8), mat('#5a5e66'), lx, 2.25, lz, world);
    const head = add(new THREE.SphereGeometry(0.22, 10, 8), winMat(), lx, 4.55, lz, world, { cast: false }); streetLamps.push(head);
  }
  const tr = new THREE.Group(); tr.position.set(x + 6, 0, 4.4); world.add(tr);
  add(new THREE.CylinderGeometry(0.12, 0.18, 2.2, 8), M.trunk, 0, 1.1, 0, tr);
  const crown = add(new THREE.SphereGeometry(1.5, 12, 9), M.bush, 0, 3.1, 0, tr); crown.scale.y = 0.85;
  tr.userData.crown = crown; trees.push(tr);
}

// open-front room builder (House A at 0, House B at 64): identical layout for loop-back
function buildRoom(cx) {
  const g = new THREE.Group(); g.position.set(cx, 0, 0); world.add(g);
  add(tbox(7.4, 0.12, 5.6, 2), M.plank, 0, 0.06, -2.4, g, { cast: false }); // floor
  add(tbox(7.4, 3.2, 0.2, 3), M.plaster, 0, 1.6, -5.1, g); // back wall
  add(tbox(0.2, 3.2, 5.4, 3), M.plaster2, -3.6, 1.6, -2.4, g); // west wall
  // east wall with window opening (z -2.7..-1.3, y 1.05..2.15)
  add(tbox(0.2, 3.2, 2.3, 3), M.plaster2, 3.6, 1.6, -3.95, g);
  add(tbox(0.2, 3.2, 1.1, 3), M.plaster2, 3.6, 1.6, -0.75, g);
  add(tbox(0.2, 1.05, 1.4, 3), M.plaster2, 3.6, 0.52, -2.0, g);
  add(tbox(0.2, 1.05, 1.4, 3), M.plaster2, 3.6, 2.68, -2.0, g);
  add(box(0.1, 1.24, 0.1), M.wood, 3.6, 1.6, -2.0, g);
  add(box(0.1, 0.1, 1.5), M.wood, 3.6, 2.18, -2.0, g);
  // front wall stub with door opening (x 1.7..2.7)
  add(tbox(1.9, 3.2, 0.2, 3), M.plaster, 2.75, 1.6, 0.1, g);
  add(tbox(0.5, 3.2, 0.2, 3), M.plaster, -3.35, 1.6, 0.1, g);
  const topStub = add(tbox(1.1, 1.1, 0.2, 3), M.plaster, 2.2, 2.65, 0.1, g);
  const r1 = add(box(8.2, 0.18, 3.4), M.roof, 0, 4.25, -1.7, g); r1.rotation.x = 0.42;
  const r2 = add(box(8.2, 0.18, 3.4), M.roof, 0, 3.9, -4.2, g); r2.rotation.x = -0.42;
  // table + chairs
  add(box(1.3, 0.06, 0.85), M.wood, 0.1, 0.72, -1.75, g);
  for (const [lx, lz] of [[-0.45, -2.05], [0.65, -2.05], [-0.45, -1.45], [0.65, -1.45]]) add(box(0.07, 0.72, 0.07), M.door, lx, 0.36, lz, g);
  for (const chx of [-1.6, 1.65]) {
    add(box(0.45, 0.05, 0.42), M.wood, chx, 0.45, -1.75, g);
    add(box(0.45, 0.55, 0.05), M.wood, chx, 0.78, -1.98, g);
    for (const [lx, lz] of [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]]) add(box(0.05, 0.45, 0.05), M.door, chx + lx, 0.22, -1.75 + lz, g);
  }
  // rug, shelf, plant, lamp
  add(box(2.6, 0.03, 1.8), mat('#a84a4a'), 0, 0.14, -2.2, g, { cast: false });
  add(box(1.6, 0.06, 0.3), M.wood, -2.2, 1.9, -4.85, g);
  add(box(0.3, 0.4, 0.22), mat('#3a7bd5'), -2.6, 2.13, -4.85, g);
  add(box(0.24, 0.34, 0.2), mat('#c94a4a'), -2.25, 2.1, -4.85, g);
  add(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 10), mat('#b86a3a'), 3.0, 0.27, -4.5, g);
  add(new THREE.SphereGeometry(0.34, 10, 8), M.bush, 3.0, 0.7, -4.5, g);
  add(box(0.5, 0.55, 0.4), M.wood, -2.7, 0.4, -3.6, g);
  const shade = add(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 12), new THREE.MeshBasicMaterial({ color: '#ffe9b8' }), -2.7, 1.05, -3.6, g, { cast: false });
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), mat('#5a5e66'), -2.7, 0.8, -3.6, g);
  // porch + path
  add(box(2.6, 0.15, 1.7), mat('#c9c4b8'), 2.2, 0.075, 0.95, g, { cast: false });
  add(box(1.2, 0.06, 3.2), mat('#d8d2c2'), 2.2, 0.03, 3.2, g, { cast: false });
  return { g, shade, topStub };
}
const roomA = buildRoom(0), roomB = buildRoom(64);
// wall clock (House A back wall)
const clockG = new THREE.Group(); clockG.position.set(0.9, 2.15, -4.95); world.add(clockG);
add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 20), mat('#f4f1ea'), 0, 0, 0, clockG).rotation.x = Math.PI / 2;
const hourHand = add(box(0.02, 0.09, 0.01), mat('#23232e'), 0, 0.03, 0.04, clockG, { cast: false });
const minHand = add(box(0.015, 0.14, 0.01), mat('#23232e'), 0, 0.05, 0.045, clockG, { cast: false });
hourHand.geometry.translate(0, 0.03, 0); minHand.geometry.translate(0, 0.05, 0);
// lamp light (night key inside House A)
const lampLight = new THREE.PointLight('#ffb36b', 0, 9, 1.6); lampLight.position.set(-2.7, 1.3, -3.6); world.add(lampLight);
const lampLightB = new THREE.PointLight('#ffb36b', 0, 9, 1.6); lampLightB.position.set(61.3, 1.3, -3.6); world.add(lampLightB);

// door A (hinged panel + lever)
const doorG = new THREE.Group(); doorG.position.set(1.72, 0, 0.1); world.add(doorG);
add(box(0.95, 2.05, 0.07), M.door, 0.48, 1.03, 0, doorG);
add(box(0.7, 0.8, 0.03), mat('#6e4a2e'), 0.48, 1.5, 0.05, doorG);
const doorLever = add(box(0.16, 0.04, 0.04), mat('#c9c9d2'), 0.82, 1.0, 0.08, doorG);

// distant house (x=42): front wall with a real window opening, lit backdrop, silhouette inside
{
  const g = new THREE.Group(); g.position.set(42, 0, 0); world.add(g);
  add(tbox(2.1, 3.4, 0.2, 3), mat('#d8e4ee'), -2.95, 1.7, 0, g);
  add(tbox(2.1, 3.4, 0.2, 3), mat('#d8e4ee'), 2.95, 1.7, 0, g);
  add(tbox(3.8, 0.95, 0.2, 3), mat('#d8e4ee'), 0, 0.47, 0, g);
  add(tbox(3.8, 0.95, 0.2, 3), mat('#d8e4ee'), 0, 2.92, 0, g);
  add(tbox(8, 3.4, 0.2, 3), mat('#c9d4de'), 0, 1.7, -3.2, g);
  add(tbox(0.2, 3.4, 3.2, 3), mat('#d8e4ee'), -4, 1.7, -1.6, g);
  add(tbox(0.2, 3.4, 3.2, 3), mat('#d8e4ee'), 4, 1.7, -1.6, g);
  const rr1 = add(box(8.6, 0.18, 3.6), M.roof, 0, 4.1, -0.6, g); rr1.rotation.x = 0.5;
  const rr2 = add(box(8.6, 0.18, 3.6), M.roof, 0, 4.1, -2.6, g); rr2.rotation.x = -0.5;
  add(box(1.0, 2.1, 0.12), M.door, -2.6, 1.05, 0.05, g);
  add(box(2.2, 0.14, 1.4), mat('#c9c4b8'), -2.6, 0.07, 0.7, g, { cast: false });
}
const distWinMat = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
add(box(3.6, 2.2, 0.08), distWinMat, 42, 1.7, -2.6, world, { cast: false });
add(box(1.9, 0.1, 0.12), M.wood, 42, 2.5, 0.08, world);
add(box(1.9, 0.1, 0.12), M.wood, 42, 0.9, 0.08, world);
const curtain = add(box(0.5, 1.4, 0.04), mat('#a84a6a'), 43.3, 1.7, 0.14, world, { cast: false });

// car at curb (facing east), hood hinged at windshield
const carG = new THREE.Group(); carG.position.set(-2, 0, 7.5); world.add(carG);
add(box(4.2, 0.55, 1.8), mat('#3a7bd5'), 0, 0.55, 0, carG);
add(box(2.2, 0.5, 1.65), mat('#2c4a7c'), -0.3, 1.05, 0, carG);
add(box(2.0, 0.34, 1.68), mat('#bfe0f2'), -0.3, 1.08, 0, carG, { cast: false });
for (const [wx, wz] of [[-1.4, 0.92], [1.4, 0.92], [-1.4, -0.92], [1.4, -0.92]]) {
  const w = add(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 14), mat('#23232e'), wx, 0.32, wz, carG); w.rotation.x = Math.PI / 2;
}
add(box(1.2, 0.4, 1.2), mat('#5a5e66'), 1.2, 0.75, 0, carG); // engine block
const hoodG = new THREE.Group(); hoodG.position.set(0.45, 0.86, 0); carG.add(hoodG);
add(box(1.6, 0.06, 1.7), mat('#3a7bd5'), 0.8, 0.03, 0, hoodG);
const steamPuffs = []; for (let i = 0; i < 8; i++) { const p = puff(); p.userData.seed = i / 8; steamPuffs.push(p); }

// hero box + red dome button
const boxG = new THREE.Group(); world.add(boxG);
add(tbox(0.42, 0.22, 0.32, 0.4), M.plank, 0, 0, 0, boxG);
add(box(0.44, 0.04, 0.34), M.beamDark, 0, 0.12, 0, boxG);
for (const [bx, bz] of [[-0.19, -0.14], [0.19, -0.14], [-0.19, 0.14], [0.19, 0.14]]) add(box(0.05, 0.2, 0.05), mat('#8d97a1'), bx, 0, bz, boxG);
add(new THREE.CylinderGeometry(0.085, 0.09, 0.025, 18), mat('#c9c9d2'), 0, 0.15, 0, boxG);
const domeMat = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#e8322a', emissive: '#e8322a', emissiveIntensity: 0.35 });
const dome = add(new THREE.SphereGeometry(0.068, 18, 12), domeMat, 0, 0.165, 0, boxG); dome.scale.y = 0.62;
const boxPatch = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4), new THREE.MeshBasicMaterial({ map: P.tex(P.radial('20,14,30', 0.55)), transparent: true, depthWrite: false }));
boxPatch.rotation.x = -Math.PI / 2; boxPatch.userData.ndSkip = true; boxPatch.renderOrder = 1; world.add(boxPatch);

// rent paper
const paper = add(new THREE.PlaneGeometry(0.21, 0.3), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), 0, -5, 0, world, { cast: false });

// suitcase + cash (doorstep)
const suitG = new THREE.Group(); suitG.position.set(2.2, 0.15, 1.05); world.add(suitG);
add(box(0.55, 0.13, 0.4), mat('#7c2c3e'), 0, 0.065, 0, suitG);
add(box(0.2, 0.04, 0.05), mat('#5a1e2c'), 0, 0.16, 0.22, suitG);
const lidG = new THREE.Group(); lidG.position.set(0, 0.13, -0.2); suitG.add(lidG);
add(box(0.55, 0.1, 0.4), mat('#8c3446'), 0, 0.05, 0.2, lidG);
const cashG = new THREE.Group(); suitG.add(cashG);
for (let i = 0; i < 6; i++) {
  add(box(0.16, 0.05, 0.09), mat('#7ab86a'), -0.17 + (i % 3) * 0.17, 0.15, -0.1 + Math.floor(i / 3) * 0.18, cashG);
  add(box(0.05, 0.055, 0.095), mat('#e8dcc8'), -0.17 + (i % 3) * 0.17, 0.152, -0.1 + Math.floor(i / 3) * 0.18, cashG);
}
const dustPuffs = []; for (let i = 0; i < 5; i++) { const p = puff('#d8cbb2'); p.userData.seed = i / 5; dustPuffs.push(p); }
const motes = []; for (let i = 0; i < 6; i++) { const p = puff('#ffe9b8'); p.userData.seed = i / 6; motes.push(p); }

// ---- fix pass: overlay acting hands in front of props (skill__2 §11.1) ----
const ovSkin = new THREE.MeshBasicMaterial({ color: '#f6c99b' });
const ovPatchMat = new THREE.MeshBasicMaterial({ map: P.tex(P.radial('10,8,20', 0.6)), transparent: true, depthWrite: false });
const UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
function ovCyl(mat) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), mat); m.renderOrder = 6; m.castShadow = false; world.add(m); return m; }
function ovSph(mat) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat); m.renderOrder = 6; m.castShadow = false; world.add(m); return m; }
function makeOvHand(armCol) {
  const arm = new THREE.MeshBasicMaterial({ color: armCol });
  const patch = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), ovPatchMat); patch.renderOrder = 5; world.add(patch);
  return { upper: ovCyl(arm), fore: ovCyl(arm), hand: ovSph(ovSkin), f1: ovCyl(ovSkin), f2: ovCyl(ovSkin), palm: ovSph(ovSkin), patch };
}
const ovPress = makeOvHand('#232a4a'), ovSuitR = makeOvHand('#232a4a'), ovSuitL = makeOvHand('#232a4a'), ovBoxR = makeOvHand('#39415c'), ovBoxL = makeOvHand('#39415c');
function setSeg(m, a, b, r) {
  _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]); _d.subVectors(_b, _a);
  const len = Math.max(_d.length(), 0.001);
  m.position.copy(_a).addScaledVector(_d, 0.5); m.scale.set(r, len, r);
  m.quaternion.setFromUnitVectors(UP, _d.normalize()); m.visible = true;
}
function updateOv(H, o) {
  if (!o) { Object.values(H).forEach((m) => { m.visible = false; }); return; }
  const tip = o.tip, wrist = [tip[0], tip[1] + 0.06, tip[2] + 0.005];
  setSeg(H.upper, o.shoulder, o.elbow, 0.043);
  setSeg(H.fore, o.elbow, wrist, 0.037);
  H.hand.position.set(wrist[0], wrist[1], wrist[2]); H.hand.scale.set(0.046, 0.052, 0.046); H.hand.visible = true;
  H.f1.visible = H.f2.visible = H.palm.visible = false;
  if (o.kind === 'press') setSeg(H.f1, [tip[0], tip[1] + 0.045, tip[2]], tip, 0.015);
  else if (o.kind === 'wrap') {
    setSeg(H.f1, [tip[0] - 0.075, tip[1] + 0.012, tip[2] + 0.012], [tip[0] + 0.075, tip[1] + 0.012, tip[2] + 0.012], 0.016);
    setSeg(H.f2, [tip[0] + 0.05, tip[1] + 0.01, tip[2] + 0.035], [tip[0] + 0.05, tip[1] - 0.055, tip[2] + 0.035], 0.014);
  } else { H.palm.position.set(tip[0], tip[1], tip[2]); H.palm.scale.set(0.075, 0.028, 0.065); H.palm.visible = true; }
  if (o.patch) { H.patch.position.set(o.patch[0], o.patch[1], o.patch[2] + 0.012); H.patch.quaternion.copy(camera.quaternion); H.patch.visible = true; }
  else H.patch.visible = false;
}

function worldState(S, f) {
  boxG.position.set(S.box[0], S.box[1], S.box[2]);
  boxPatch.position.set(S.box[0], (S.boxHeld ? S.box[1] - 0.13 : 0.76), S.box[2]);
  boxPatch.material.opacity = S.boxContact ? 0.9 : 0.35;
  dome.position.y = 0.165 - (S.btn || 0) * 0.02;
  domeMat.emissiveIntensity = 0.25 + (S.btnGlow || 0) * 0.55;
  doorG.rotation.y = -(S.door || 0) * 1.85;
  if (S.paper) { paper.visible = true; paper.position.set(S.paper[0], S.paper[1], S.paper[2]); paper.rotation.set(-0.4, 0.3, S.paperFlutter || 0); }
  else paper.visible = false;
  hoodG.rotation.z = (S.hood || 0) * 0.85;
  steamPuffs.forEach((p) => {
    const t = (f * 0.03 + p.userData.seed) % 1;
    p.position.set(-0.8 + Math.sin(f * 0.2 + p.userData.seed * 9) * 0.2, 1.0 + t * 1.1, 7.5 + Math.cos(p.userData.seed * 7) * 0.2);
    p.scale.setScalar(0.14 + t * 0.4);
    p.material.opacity = (S.steam || 0) * (1 - t) * 0.8; p.visible = p.material.opacity > 0.03;
  });
  minHand.rotation.z = -(S.clockMin || 0);
  hourHand.rotation.z = -(S.clockHour || 0);
  suitG.visible = !!S.suit;
  suitG.position.y = 0.15 + (S.suitDrop || 0) + (S.suitLift || 0);
  lidG.rotation.x = -(S.lid || 0) * 1.9;
  cashG.visible = (S.lid || 0) > 0.25;
  dustPuffs.forEach((p) => {
    const t = clamp((f - 1028) / 18 + p.userData.seed * 0.3);
    p.position.set(2.2 + Math.sin(p.userData.seed * 20) * 0.3, 0.2 + t * 0.25, 1.05 + Math.cos(p.userData.seed * 14) * 0.2);
    p.scale.setScalar(0.08 + t * 0.22);
    p.material.opacity = f >= 1028 && f <= 1052 ? (1 - t) * 0.6 : 0; p.visible = p.material.opacity > 0.03;
  });
  distWinMat.color.set((S.distLight || 0) > 0.5 ? '#ffd98a' : (S.distLight > 0 ? '#c9a86a' : '#3a3f4a'));
  curtain.rotation.z = Math.sin(f * 0.05) * 0.04;
  lampLight.intensity = (S.lamp || 0) * 14;
  lampLightB.intensity = (S.lamp || 0) * 6;
  roomA.shade.material.color.set((S.lamp || 0) > 0.3 ? '#ffd98a' : '#ffe9b8');
  streetLamps.forEach((w) => w.material.color.set((S.lamp || 0) > 0.3 ? '#ffd98a' : '#e8e4da'));
  motes.forEach((p) => {
    const t = (f * 0.008 + p.userData.seed) % 1;
    p.position.set(-2.4 + Math.sin(p.userData.seed * 30 + f * 0.02) * 0.5, 0.7 + t * 0.9, -3.2 + Math.cos(p.userData.seed * 22) * 0.4);
    p.scale.setScalar(0.03 + t * 0.03);
    p.material.opacity = (S.lamp || 0) * 0.5; p.visible = p.material.opacity > 0.03;
  });
  trees.forEach((t, i) => { t.userData.crown.rotation.z = Math.sin(f * 0.04 + i * 1.3) * 0.03; });
  // fix pass: doorstep-wall artifact = z-fighting coplanar faces (door lever front
  // vs stub front; top stub front vs main stub front). Recess both, scoped to the block.
  const fixGeo = f >= 1023 && f <= 1180;
  doorLever.position.z = fixGeo ? 0.05 : 0.08;
  roomA.topStub.position.z = fixGeo ? 0.09 : 0.1;
  updateOv(ovPress, S.ov && S.ov.press);
  updateOv(ovSuitR, S.ov && S.ov.suitR);
  updateOv(ovSuitL, S.ov && S.ov.suitL);
  updateOv(ovBoxR, S.ov && S.ov.boxR);
  updateOv(ovBoxL, S.ov && S.ov.boxL);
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
    c = clamp((c - .5) * 1.22 + .5, 0., 1.);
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
