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

// ---------- world: one continuous farm valley (own builds, per REFERENCE_RESEARCH.md) ----------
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
const woodM = mat('#8a5a34'), woodD = mat('#6e4526'), darkM = mat('#3a2e22'), redM = mat('#b03a30'), whiteM = mat('#fdf6e3'), greenM = mat('#5c8a3c'), goldM = mat('#d9a441');

// ground + path (extend far beyond every framing)
add(box(420, 0.1, 520), texM(P.grass(6), 80, 90), 4, -0.05, -180, world, { cast: false });
add(box(90, 0.06, 2.2), texM(P.dirt(7), 30, 2), 4, 0.01, -0.4, world, { cast: false });
// far hills + treeline (bright)
for (const [hx, hz, hw, hh, hc] of [[-40, -75, 90, 7, '#a8d47e'], [20, -85, 120, 9, '#9ccb72'], [85, -78, 90, 6.5, '#a8d47e'], [-100, -82, 80, 8, '#9ccb72']]) {
  const h = add(box(hw, hh, 1), new THREE.MeshBasicMaterial({ color: hc }), hx, hh / 2 - 0.5, hz, world, { cast: false }); h.userData.ndSkip = true;
}
function tree(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  add(new THREE.CylinderGeometry(0.09, 0.13, 1.1, 8), woodD, 0, 0.55, 0, g);
  add(new THREE.SphereGeometry(0.75, 12, 9), greenM, 0, 1.55, 0, g);
  add(new THREE.SphereGeometry(0.5, 10, 8), mat('#6c9a42'), 0.45, 1.25, 0.15, g);
  return g;
}
for (let i = 0; i < 26; i++) tree(-30 + i * 3.4 + (i % 3), -14 - (i % 4) * 2.2, 1.1 + (i % 3) * 0.35);
tree(-13.5, -11, 1.2); tree(28, -11, 1.3); tree(-17, -9, 1.0); tree(31, -9, 1.1);
// drifting clouds (ambient)
const cloudGroups = [];
for (let i = 0; i < 6; i++) {
  const g = new THREE.Group(); const cm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92 });
  for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), cm); s.position.set(j * 1.3 - 2, (j % 2) * 0.3, 0); s.scale.set(1.6, 0.55, 0.9); s.userData.ndSkip = true; g.add(s); }
  g.position.set(-30 + i * 13, 13 + (i % 3) * 2, -38 - (i % 2) * 8); g.userData.seed = i * 7.3; world.add(g); cloudGroups.push(g);
}
// signs
function makeSign(w, h, bg = '#fdf6e3', fg = '#3a2e22') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  m.userData.setText = (t) => {
    const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = fg; g.lineWidth = 12; g.strokeRect(10, 10, 492, 236);
    g.fillStyle = fg; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = t.split('\n'); lines.forEach((ln, i) => g.fillText(ln, 256, 128 + (i - (lines.length - 1) / 2) * 72));
    tex.needsUpdate = true;
  };
  world.add(m); return m;
}
function signPost(x, z, w, h, text) {
  add(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), woodD, x, 0.8, z, world);
  const s = makeSign(w, h); s.position.set(x, 1.85, z); s.userData.setText(text); return s;
}
const daySign = signPost(-3, -4.6, 2.2, 1.1, 'DAY 1: EQUAL');
const zeroSign = signPost(-7.1, -3.4, 1.5, 0.75, '0 CHICKENS');
const counterSign = signPost(-0.7, -3.6, 1.6, 0.8, 'EGGS: +1 / DAY\n0');
// fences
function fenceRun(x0, x1, z) {
  const g = new THREE.Group(); world.add(g);
  for (let x = x0; x <= x1; x += 1.1) add(box(0.09, 0.75, 0.09), woodM, x, 0.37, z, g);
  add(box(x1 - x0, 0.07, 0.05), woodM, (x0 + x1) / 2, 0.62, z, g); add(box(x1 - x0, 0.07, 0.05), woodM, (x0 + x1) / 2, 0.3, z, g);
  return g;
}
function fenceSide(x, z0, z1) {
  const g = new THREE.Group(); world.add(g);
  for (let z = z0; z <= z1; z += 1.1) add(box(0.09, 0.75, 0.09), woodM, x, 0.37, z, g);
  add(box(0.05, 0.07, z1 - z0), woodM, x, 0.62, (z0 + z1) / 2, g); add(box(0.05, 0.07, z1 - z0), woodM, x, 0.3, (z0 + z1) / 2, g);
  return g;
}
for (const px of [-8, -3, 2]) { fenceRun(px - 2, px + 2, -4.2); fenceSide(px - 2, -4.2, -0.6); fenceSide(px + 2, -4.2, -0.6); }
// money stacks per plot (vanish at reset)
const moneyGroups = [];
for (const px of [-8, -3, 2]) {
  const g = new THREE.Group(); g.position.set(px + 1.2, 0, -3.2); world.add(g);
  for (let i = 0; i < 3; i++) add(box(0.34, 0.09, 0.2), mat('#3f9e4d'), 0, 0.05 + i * 0.095, 0, g);
  for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 14), goldM, -0.3 + i * 0.13, 0.02, 0.22, g);
  moneyGroups.push(g);
}
// empire wealth (opening end-state + payoff; swept away at reset) + modest huts + giant hands
const empireG = new THREE.Group(); world.add(empireG);
add(box(17, 0.06, 1.6), mat('#9aa3ad'), 14, 0.03, -5.4, empireG, { cast: false }); // paved road
for (let i = 0; i < 14; i++) add(box(0.5, 0.16, 0.28), goldM, 11.4 + (i % 4) * 0.55, 0.1 + Math.floor(i / 4) * 0.17, -3.1, empireG);
for (let i = 0; i < 10; i++) add(box(0.5, 0.16, 0.28), goldM, 17.6 + (i % 3) * 0.55, 0.1 + Math.floor(i / 3) * 0.17, -3.4, empireG);
const mansion = new THREE.Group(); mansion.position.set(20.5, 0, -7.5); empireG.add(mansion);
add(box(3.4, 2.6, 2.6), whiteM, 0, 1.3, 0, mansion); add(box(3.8, 0.25, 3.0), mat('#7a3b2e'), 0, 2.85, 0, mansion);
for (let i = 0; i < 3; i++) add(box(0.5, 0.7, 0.08), mat('#bfe3ff'), -1 + i, 1.6, 1.32, mansion, { cast: false });
add(box(0.7, 1.2, 0.08), woodD, 0, 0.6, 1.32, mansion);
const shop = new THREE.Group(); shop.position.set(8.6, 0, -7.6); empireG.add(shop);
add(box(2.4, 1.9, 2.0), mat('#e8dcc0'), 0, 0.95, 0, shop); add(box(2.7, 0.18, 2.3), redM, 0, 2.05, 0, shop);
add(box(1.6, 0.8, 0.08), mat('#bfe3ff'), 0, 1.1, 1.02, shop, { cast: false });
function hut(x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g); add(box(1.7, 1.2, 1.4), mat('#c9a876'), 0, 0.6, 0, g); const r = add(box(2.0, 0.1, 1.7), mat('#8a6a3a'), 0, 1.35, 0, g); r.rotation.x = 0.18; add(box(0.5, 0.8, 0.06), darkM, 0, 0.4, 0.72, g); return g; }
hut(-9.6, -4.9); hut(-4.8, -5.0);
function giantHand() {
  const g = new THREE.Group(); world.add(g);
  const palm = add(new THREE.SphereGeometry(0.9, 18, 14), mat('#ffe9a8'), 0, 0, 0, g); palm.scale.set(1.15, 0.42, 1.3);
  for (let i = 0; i < 4; i++) { const fg = add(new THREE.CylinderGeometry(0.13, 0.16, 1.1, 10), mat('#ffe9a8'), -0.55 + i * 0.37, -0.15, 0.95, g); fg.rotation.x = 1.25; }
  const th = add(new THREE.CylinderGeometry(0.13, 0.16, 0.8, 10), mat('#ffe9a8'), 0.85, -0.1, 0.45, g); th.rotation.z = -0.8; th.rotation.x = 0.6;
  g.visible = false; return g;
}
const handL = giantHand(), handR = giantHand();
// G1 kitchen: stove, pan, drumstick, table, plate
add(box(0.55, 0.45, 0.5), mat('#4a4a55'), -8.15, 0.23, -2.35, world);
add(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18), darkM, -8.15, 0.47, -2.35, world);
const panG = new THREE.Group(); panG.position.set(-8.15, 0.5, -2.35); world.add(panG);
add(new THREE.CylinderGeometry(0.19, 0.16, 0.05, 20), mat('#2b2b33'), 0, 0.02, 0, panG);
add(box(0.3, 0.03, 0.05), mat('#2b2b33'), 0.3, 0.03, 0, panG);
function makeDrumstick() {
  const g = new THREE.Group(); world.add(g);
  const meat = add(new THREE.SphereGeometry(0.09, 14, 10), mat('#a85a2a'), 0, 0, 0, g); meat.scale.set(1.5, 0.85, 0.85);
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), whiteM, 0.16, 0, 0, g).rotation.z = Math.PI / 2;
  add(new THREE.SphereGeometry(0.028, 10, 8), whiteM, 0.22, 0, 0, g);
  return g;
}
const drumPan = makeDrumstick(); drumPan.position.set(-8.15, 0.58, -2.35); drumPan.scale.setScalar(1.3);
const drumEat = makeDrumstick();
add(box(1.1, 0.06, 0.7), woodM, -7.6, 0.62, -2.9, world);
for (const sx of [-0.45, 0.45]) for (const sz of [-0.28, 0.28]) add(box(0.06, 0.62, 0.06), woodD, -7.6 + sx, 0.31, -2.9 + sz, world);
add(new THREE.CylinderGeometry(0.17, 0.13, 0.03, 20), whiteM, -7.6, 0.67, -2.9, world);
const steamPuffs = [puff('#ffffff'), puff('#ffffff'), puff('#ffffff')];
// G2 coop + nest + basket
const coopG = new THREE.Group(); coopG.position.set(-4.3, 0, -3.3); world.add(coopG);
add(box(1.3, 0.9, 1.0), woodM, 0, 0.65, 0, coopG);
const roof1 = add(box(1.5, 0.06, 0.75), redM, 0, 1.28, -0.28, coopG); roof1.rotation.x = 0.55;
const roof2 = add(box(1.5, 0.06, 0.75), redM, 0, 1.28, 0.28, coopG); roof2.rotation.x = -0.55;
add(box(0.35, 0.45, 0.04), darkM, 0.2, 0.55, 0.52, coopG);
const rampM = add(box(0.3, 0.04, 0.8), woodD, 0.2, 0.2, 0.85, coopG); rampM.rotation.x = 0.5;
add(box(0.42, 0.34, 0.4), woodD, -0.85, 0.55, 0.1, coopG); // nest box
add(box(0.36, 0.08, 0.34), mat('#e8c85a'), -0.85, 0.42, 0.1, coopG); // straw
add(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8), woodD, 0, 0.45, -0.2, coopG).rotation.z = Math.PI / 2; // roost
const basketG = new THREE.Group(); basketG.position.set(-2.55, 0, -1.95); world.add(basketG);
add(new THREE.CylinderGeometry(0.2, 0.15, 0.18, 14, 1, true), mat('#b8894a'), 0, 0.09, 0, basketG);
const basketEggs = [];
for (let i = 0; i < 8; i++) { const e = add(new THREE.SphereGeometry(0.045, 10, 8), whiteM, (i % 4 - 1.5) * 0.07, 0.2 + Math.floor(i / 4) * 0.05, (i % 2) * 0.07 - 0.03, basketG); e.scale.set(0.85, 1.1, 0.85); basketEggs.push(e); }
const nestEgg = add(new THREE.SphereGeometry(0.045, 10, 8), whiteM, -3.55, 0.42, -3.05, world); nestEgg.scale.set(0.85, 1.1, 0.85);
// G3 shelter
add(box(1.0, 0.7, 0.8), woodM, 3.1, 0.35, -3.4, world);
const sr = add(box(1.2, 0.05, 1.0), redM, 3.1, 0.85, -3.4, world); sr.rotation.x = 0.3;
// chickens (researched geometry)
function makeChicken(rooster = false, col = '#ffffff') {
  const g = new THREE.Group(); world.add(g);
  const bodyM = mat(col), red = mat('#d63a30'), yel = mat('#f0a832');
  const body = add(new THREE.SphereGeometry(0.16, 16, 12), bodyM, 0, 0.24, 0, g); body.scale.set(1.35, 1.0, 0.95);
  const breast = add(new THREE.SphereGeometry(0.11, 12, 9), bodyM, 0.14, 0.2, 0, g); breast.scale.set(1, 1.1, 0.9);
  for (const s of [-1, 1]) { const w = add(new THREE.SphereGeometry(0.1, 10, 8), bodyM, -0.02, 0.26, s * 0.13, g); w.scale.set(1.3, 0.7, 0.35); w.rotation.x = s * 0.2; }
  const headG = new THREE.Group(); headG.position.set(0.2, 0.36, 0); g.add(headG);
  add(new THREE.SphereGeometry(0.065, 12, 9), bodyM, 0.03, 0.05, 0, headG);
  const beak = add(new THREE.ConeGeometry(0.028, 0.09, 10), yel, 0.12, 0.04, 0, headG); beak.rotation.z = -Math.PI / 2;
  for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(rooster ? 0.03 : 0.022, 8, 6), red, -0.01 + i * 0.022, 0.12 + (i % 2) * 0.012, 0, headG);
  add(new THREE.SphereGeometry(0.025, 8, 6), red, 0.07, -0.02, 0.02, headG); add(new THREE.SphereGeometry(0.025, 8, 6), red, 0.07, -0.02, -0.02, headG);
  add(new THREE.SphereGeometry(0.012, 8, 6), darkM, 0.06, 0.07, 0.055, headG, { cast: false }); add(new THREE.SphereGeometry(0.012, 8, 6), darkM, 0.06, 0.07, -0.055, headG, { cast: false });
  const tailG = new THREE.Group(); tailG.position.set(-0.2, 0.32, 0); g.add(tailG);
  const nT = rooster ? 6 : 4;
  for (let i = 0; i < nT; i++) { const t = add(new THREE.ConeGeometry(0.03, rooster ? 0.34 : 0.2, 8), rooster ? mat('#2e6e4e') : bodyM, -0.08, 0.08, (i - (nT - 1) / 2) * 0.045, tailG); t.rotation.z = rooster ? 0.9 : 0.65; t.rotation.y = (i - (nT - 1) / 2) * 0.18; }
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), yel, 0.02, 0.07, s * 0.06, g);
    for (let tI = -1; tI <= 1; tI++) { const toe = add(box(0.07, 0.012, 0.014), yel, 0.05, 0.008, s * 0.06 + tI * 0.025, g); toe.rotation.y = tI * 0.4; }
  }
  g.userData.head = headG; g.userData.tail = tailG;
  return g;
}
const chick1 = makeChicken(false, '#ffffff'), chick2 = makeChicken(false, '#f3e2c7'), chick3 = makeChicken(true, '#ffffff');
function setChicken(g, s, f, seed) {
  g.visible = !!s; if (!s) return;
  g.position.set(s.pos[0], s.pos[1], s.pos[2]);
  g.rotation.z = s.flop * 1.4; g.rotation.y = Math.sin(f * 0.01 + seed) * 0.4; g.scale.setScalar(1.55);
  g.userData.head.rotation.x = s.peck ? 0.7 : Math.sin(f * 0.05 + seed) * 0.08;
  g.userData.tail.rotation.y = Math.sin(f * 0.09 + seed) * 0.15;
}
// farm: barn, silo, yards, conveyor, crates, windmill
const barnG = new THREE.Group(); barnG.position.set(15, 0, -6.5); world.add(barnG);
add(box(11, 3.6, 5.5), redM, 0, 1.8, 0, barnG);
const br1 = add(box(11.6, 0.18, 3.4), mat('#7a3b2e'), 0, 4.6, -1.5, barnG); br1.rotation.x = 0.5;
const br2 = add(box(11.6, 0.18, 3.4), mat('#7a3b2e'), 0, 4.6, 1.5, barnG); br2.rotation.x = -0.5;
add(box(11.6, 0.18, 1.6), mat('#7a3b2e'), 0, 5.35, 0, barnG);
add(box(2.4, 2.6, 0.12), woodD, -2.5, 1.3, 2.78, barnG); add(box(2.4, 2.6, 0.12), woodD, 2.5, 1.3, 2.78, barnG);
add(box(1.1, 1.1, 0.12), whiteM, 0, 3.6, 2.78, barnG);
for (let i = 0; i < 5; i++) add(box(0.7, 0.7, 0.1), mat('#bfe3ff'), -4 + i * 2, 2.4, 2.78, barnG, { cast: false });
const silo = add(new THREE.CylinderGeometry(1.1, 1.1, 6.5, 18), mat('#c8ccd2'), 22.5, 3.25, -6.5, world);
add(new THREE.SphereGeometry(1.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#9aa0a8'), 22.5, 6.5, -6.5, world);
fenceRun(5.5, 24, -3.6); fenceRun(5.5, 24, 0.6); fenceSide(5.5, -3.6, 0.6); fenceSide(24, -3.6, 0.6); fenceSide(12, -3.6, 0.6); fenceSide(18, -3.6, 0.6);
// feeder line + drinker + perches + nest wall
add(box(9, 0.18, 0.4), mat('#c8ccd2'), 11, 0.35, -3.0, world);
add(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 12), mat('#3a7bd5'), 8, 0.25, -1.2, world);
for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.03, 0.03, 5, 8), woodD, 19, 0.5 + i * 0.25, -3.2 + i * 0.35, world).rotation.z = Math.PI / 2;
for (let i = 0; i < 6; i++) add(box(0.45, 0.4, 0.4), woodD, 10.2 + i * 0.55, 0.5, -3.85, world);
// egg conveyor + crates
add(box(4.5, 0.12, 0.5), darkM, 16.5, 0.55, -1.0, world);
const convEggs = [];
for (let i = 0; i < 6; i++) { const e = add(new THREE.SphereGeometry(0.05, 10, 8), whiteM, 14.6 + i * 0.7, 0.66, -1.0, world); e.scale.set(0.85, 1.1, 0.85); convEggs.push(e); }
const crateG = new THREE.Group(); crateG.position.set(19.5, 0, -1.0); world.add(crateG);
for (let i = 0; i < 6; i++) add(box(0.7, 0.3, 0.5), mat('#b8894a'), (i % 2) * 0.75, 0.15 + Math.floor(i / 2) * 0.32, 0, crateG);
const weeklyCrate = new THREE.Group(); weeklyCrate.position.set(-0.2, 0, -1.2); world.add(weeklyCrate);
add(box(0.6, 0.25, 0.45), mat('#b8894a'), 0, 0.13, 0, weeklyCrate);
for (let i = 0; i < 6; i++) { const e = add(new THREE.SphereGeometry(0.045, 10, 8), whiteM, (i % 3 - 1) * 0.15, 0.3, (Math.floor(i / 3) - 0.5) * 0.16, weeklyCrate); e.scale.set(0.85, 1.1, 0.85); }
// work pile: feed sacks
const workG = new THREE.Group(); workG.position.set(10.5, 0, -0.6); world.add(workG);
for (let i = 0; i < 5; i++) { const s = add(new THREE.SphereGeometry(0.32, 10, 8), mat('#d8c49a'), (i % 3) * 0.5, 0.22 + Math.floor(i / 3) * 0.4, (i % 2) * 0.3, workG); s.scale.set(1, 0.75, 0.8); }
// windmill (ambient mechanism)
const windG = new THREE.Group(); windG.position.set(25.5, 0, -5); world.add(windG);
add(new THREE.CylinderGeometry(0.06, 0.1, 4.2, 8), woodD, 0, 2.1, 0, windG);
const windRotor = new THREE.Group(); windRotor.position.set(0, 4.2, 0.25); windG.add(windRotor);
for (let i = 0; i < 6; i++) { const b = add(box(0.16, 1.1, 0.03), whiteM, 0, 0.55, 0, windRotor, { cast: false }); const holder = new THREE.Group(); holder.rotation.z = i * Math.PI / 3; windRotor.add(holder); holder.add(b); b.position.set(0, 0.55, 0); }
// flock (instanced)
const FLOCKN = 240;
const flockBody = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 8, 6), mat('#ffffff'), FLOCKN);
const flockHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), mat('#ffffff'), FLOCKN);
const flockTail = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.2, 6), mat('#e8dcc0'), FLOCKN);
flockBody.castShadow = true; flockBody.frustumCulled = flockHead.frustumCulled = flockTail.frustumCulled = false; world.add(flockBody, flockHead, flockTail);
const flockPos = [];
for (let i = 0; i < FLOCKN; i++) {
  const yard = i % 3, x = 6.2 + yard * 6 + ((i * 37) % 50) / 10, z = -3.2 + ((i * 53) % 34) / 10;
  flockPos.push([x, z, (i * 29) % 628 / 100]);
}
const dummy = new THREE.Object3D();
// chicks
const chicklets = [];
for (let i = 0; i < 8; i++) { const c = add(new THREE.SphereGeometry(0.05, 8, 6), mat('#ffd76a'), 6 + (i % 4) * 0.3, 0.05, -2 + Math.floor(i / 4) * 0.3, world); chicklets.push(c); }
// broom + dust + pay egg + reset glow
const broomG = new THREE.Group(); world.add(broomG);
add(new THREE.CylinderGeometry(0.032, 0.032, 1.4, 8), woodM, 0, 0.72, 0, broomG);
add(box(0.5, 0.3, 0.08), mat('#e8c85a'), 0, 0.06, 0, broomG);
const dustPuffs = [puff('#e8dcc0'), puff('#e8dcc0'), puff('#e8dcc0')];
const payEgg = add(new THREE.SphereGeometry(0.045, 10, 8), whiteM, 0, -10, 0, world); payEgg.scale.set(0.85, 1.1, 0.85);
const resetGlow = puff('#fff3b8'); resetGlow.position.set(-3, 8, -10); resetGlow.scale.set(16, 6, 4);
const sunBall = add(new THREE.SphereGeometry(1.6, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff2a8' }), 30, 9, -60, world, { cast: false }); sunBall.userData.ndSkip = true;

// overlay acting hands (skill v3 §11.1)
const ovSkin = new THREE.MeshBasicMaterial({ color: '#f6c99b' });
const ovPatchMat = new THREE.MeshBasicMaterial({ map: P.tex(P.radial('10,8,20', 0.6)), transparent: true, depthWrite: false });
const UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
function ovCyl(m) { const mm = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), m); mm.renderOrder = 6; mm.castShadow = false; world.add(mm); return mm; }
function ovSph(m) { const mm = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m); mm.renderOrder = 6; mm.castShadow = false; world.add(mm); return mm; }
function makeOvHand(armCol) {
  const arm = new THREE.MeshBasicMaterial({ color: armCol });
  const patch = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), ovPatchMat); patch.renderOrder = 5; world.add(patch);
  return { upper: ovCyl(arm), fore: ovCyl(arm), hand: ovSph(ovSkin), f1: ovCyl(ovSkin), f2: ovCyl(ovSkin), palm: ovSph(ovSkin), patch, armMat: arm };
}
const ovA = makeOvHand('#5b2a6e'), ovB = makeOvHand('#2c8c7a');
function setSeg(m, a, b, r) {
  _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]); _d.subVectors(_b, _a);
  const len = Math.max(_d.length(), 0.001);
  m.position.copy(_a).addScaledVector(_d, 0.5); m.scale.set(r, len, r);
  m.quaternion.setFromUnitVectors(UP, _d.normalize()); m.visible = true;
}
function updateOv(H, o) {
  if (!o) { Object.values(H).forEach((m) => { if (m && m.isMesh) m.visible = false; }); return; }
  const tip = o.tip, wrist = [tip[0], tip[1] + 0.06, tip[2] + 0.005];
  setSeg(H.upper, o.shoulder, o.elbow, 0.032);
  setSeg(H.fore, o.elbow, wrist, 0.027);
  H.hand.position.set(wrist[0], wrist[1], wrist[2]); H.hand.scale.set(0.04, 0.045, 0.04); H.hand.visible = true;
  H.f1.visible = H.f2.visible = H.palm.visible = false;
  if (o.kind === 'press') setSeg(H.f1, [tip[0], tip[1] + 0.045, tip[2]], tip, 0.015);
  else { H.palm.position.set(tip[0], tip[1], tip[2]); H.palm.scale.set(0.06, 0.055, 0.06); H.palm.visible = true; }
  if (o.patch) { H.patch.position.set(o.patch[0], o.patch[1], o.patch[2] + 0.012); H.patch.quaternion.copy(camera.quaternion); H.patch.visible = true; }
  else H.patch.visible = false;
}
let lastCounter = -1;
function worldState(S, f) {
  moneyGroups.forEach((g) => { g.visible = S.moneyVis; g.scale.setScalar(Math.max(S.moneyScale, 0.001)); });
  empireG.visible = S.empire > 0.02; empireG.scale.set(1, Math.max(S.empire, 0.001), 1); empireG.position.y = (1 - S.empire) * 2.2;
  daySign.visible = S.daySign;
  handL.visible = handR.visible = !!S.hands;
  if (S.hands) { handL.position.set(S.hands.x - S.hands.spread, S.hands.y, -3.2); handR.position.set(S.hands.x + S.hands.spread, S.hands.y, -3.2); handL.rotation.z = 0.25; handR.rotation.z = -0.25; }
  resetGlow.material.opacity = S.resetGlow * 0.22;
  sunBall.position.y = 9 + S.sunRise * 3;
  zeroSign.visible = S.zeroSign;
  if (S.counter !== lastCounter) { lastCounter = S.counter; counterSign.userData.setText('EGGS: +1 / DAY\n' + S.counter); }
  setChicken(chick1, S.c1, f, 1); setChicken(chick2, S.c2, f, 3); setChicken(chick3, S.c3, f, 5);
  drumPan.visible = S.drumPan;
  drumEat.visible = !!S.drumEat;
  if (S.drumEat) { drumEat.position.set(-8.5 + S.drumEat.t * 0.08, 1.42 + S.drumEat.t * 0.12, -1.5); drumEat.rotation.z = -0.5; drumEat.scale.setScalar(1.3); }
  steamPuffs.forEach((p, i) => {
    const t = ((f * 0.02 + i / 3) % 1);
    p.position.set(-8.15 + Math.sin(f * 0.1 + i * 2) * 0.05, 0.65 + t * 0.5, -2.35);
    p.scale.setScalar(0.05 + t * 0.08); p.material.opacity = S.drumPan ? 0.5 * (1 - t) : 0; p.visible = S.drumPan;
  });
  nestEgg.visible = !!S.eggNest;
  if (S.eggNest) nestEgg.position.set(...S.eggNest.pos);
  basketEggs.forEach((e, i) => { e.visible = i < S.basketEggs; });
  weeklyCrate.visible = S.weeklyCrate;
  barnG.scale.set(0.4 + S.farmGrow * 0.6, Math.max(S.farmGrow, 0.02), 1);
  barnG.visible = S.farmGrow > 0.02;
  silo.visible = S.farmGrow > 0.4;
  crateG.visible = S.farmGrow > 0.5;
  workG.scale.setScalar(Math.max(S.workPile, 0.001)); workG.visible = S.workPile > 0.02;
  chicklets.forEach((c, i) => { c.visible = S.chicks; c.position.x = 6 + (i % 4) * 0.3 + Math.sin(f * 0.05 + i * 2) * 0.08; });
  flockBody.count = flockHead.count = flockTail.count = S.flockCount;
  for (let i = 0; i < S.flockCount; i++) {
    const [x, z, ph] = flockPos[i];
    const bobY = Math.abs(Math.sin(f * 0.08 + ph)) * 0.02;
    dummy.position.set(x + Math.sin(f * 0.01 + ph) * 0.15, 0.26 + bobY, z); dummy.rotation.set(0, ph + Math.sin(f * 0.02 + ph) * 0.5, 0); dummy.scale.set(1.9, 1.5, 1.4); dummy.updateMatrix(); flockBody.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 0.48 + bobY; dummy.position.x += Math.cos(ph) * 0.24; dummy.scale.set(1.4, 1.4, 1.4); dummy.updateMatrix(); flockHead.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x - Math.cos(ph) * 0.26, 0.42 + bobY, z); dummy.rotation.set(0, ph, 0.7); dummy.scale.set(1.6, 1.6, 1.6); dummy.updateMatrix(); flockTail.setMatrixAt(i, dummy.matrix);
  }
  flockBody.instanceMatrix.needsUpdate = true; flockHead.instanceMatrix.needsUpdate = true; flockTail.instanceMatrix.needsUpdate = true;
  convEggs.forEach((e, i) => { e.visible = S.farmGrow > 0.5; e.position.x = 14.4 + ((i * 0.7 + f * 0.01) % 4.2); });
  windRotor.rotation.z = f * 0.03;
  cloudGroups.forEach((g) => { g.position.x = -34 + ((f * 0.008 + g.userData.seed) % 70); });
  broomG.visible = !!S.broom;
  if (S.broom) { broomG.position.set(S.g1a[0] + 0.35, 0.05, S.g1a[2] + 0.3); broomG.rotation.z = S.broom.ang; broomG.rotation.x = 0.25; }
  dustPuffs.forEach((p, i) => {
    const t = S.dust === null ? 0 : (S.dust + i / 3) % 1;
    p.position.set(S.g1a[0] + 0.4 + t * 0.3, 0.12 + t * 0.2, S.g1a[2] + 0.35);
    p.scale.setScalar(0.06 + t * 0.1); p.material.opacity = S.dust === null ? 0 : 0.45 * (1 - t); p.visible = S.dust !== null;
  });
  payEgg.visible = !!S.payEgg;
  if (S.payEgg) payEgg.position.set(...S.payEgg.pos);
  ovA.armMat.color.set(S.eggNest ? '#2c8c7a' : '#5b2a6e'); ovB.armMat.color.set('#2c8c7a');
  updateOv(ovA, S.ov && S.ov.a);
  updateOv(ovB, S.ov && S.ov.b);
  waterU.t.value = f / 30;
}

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
      e = max(e, smoothstep(.006, .02, (ds - d)/d) * (1. - step(.72, n.y)));   // depth jump (not on up-facing ground)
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
