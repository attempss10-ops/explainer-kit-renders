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
// ---------- world: one continuous prison block (own builds, per REFERENCE_RESEARCH.md) ----------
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
const steel = mat('#7d8794'), steelD = mat('#4c545e'), conc = mat('#b9bcc0'), concD = mat('#9aa0a6'), wallM = mat('#dde2e8'), woodM = mat('#8a5a34'), woodD = mat('#6e4526'), goldM = mat('#d9a441');

// floors: court wood, corridor + cell concrete (extend past every framing)
add(box(26, 0.12, 14), woodM, -17, 0.0, -0.5, world, { cast: false });
add(box(150, 0.1, 16), conc, 12, -0.03, 0.5, world, { cast: false });
for (let x = -40; x < 70; x += 2) add(box(0.06, 0.02, 7), concD, x, 0.03, 0.8, world, { cast: false });
add(box(150, 0.06, 0.5), mat('#e8e4da'), 12, 0.03, 3.4, world, { cast: false });
// far bright end + hills of corridor continuation
add(box(0.3, 5, 7), new THREE.MeshBasicMaterial({ color: '#dff2ff' }), 46, 2.5, -0.5, world, { cast: false });
add(box(0.3, 5, 7), new THREE.MeshBasicMaterial({ color: '#dff2ff' }), -32, 2.5, -0.5, world, { cast: false });

// north wall (cell fronts) + south pillars + ceiling beams + pipes + lamps
add(box(150, 3.6, 0.25), wallM, 12, 1.8, -4.05, world);
for (let x = -36; x < 66; x += 6) {
  add(box(0.35, 3.6, 0.35), concD, x, 1.8, 3.6, world);
  add(box(6, 0.3, 8), concD, x + 3, 3.75, -0.2, world, { cast: false });
}
const pipe = add(new THREE.CylinderGeometry(0.07, 0.07, 140, 8), steel, 12, 3.3, -3.8, world); pipe.rotation.z = Math.PI / 2;
const lampMats = [];
for (let x = -30; x < 62; x += 8) {
  const lm = new THREE.MeshBasicMaterial({ color: '#ffe9b8' }); lampMats.push(lm);
  add(new THREE.SphereGeometry(0.16, 10, 8), lm, x, 3.45, -0.4, world, { cast: false });
  add(box(0.06, 0.3, 0.06), steelD, x, 3.62, -0.4, world, { cast: false });
}
// generic cell doors along north wall (skip hero cell + court)
for (let x = -8; x < 44; x += 6) {
  if (Math.abs(x - 14) < 4) continue;
  add(box(1.0, 2.2, 0.12), steelD, x, 1.1, -3.9, world);
  for (let b = -0.3; b <= 0.31; b += 0.15) add(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), steel, x + b, 1.7, -3.82, world, { cast: false });
  add(box(0.5, 0.5, 0.06), mat('#3a3f4a'), x + 1.8, 2.6, -3.9, world, { cast: false });
}

// ---- court station (x=-16): elevated bench, seal, clerk desk, counsel table, bar ----
add(box(9, 0.45, 3.2), woodD, -16, 0.225, -2.9, world);
add(box(4.6, 1.05, 0.9), woodM, -16, 0.98, -2.75, world);
add(box(4.8, 0.08, 1.0), woodD, -16, 1.54, -2.75, world);
const seal = add(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 24), goldM, -16, 2.85, -3.9, world); seal.rotation.x = Math.PI / 2;
add(box(2.2, 0.75, 0.7), woodM, -14.6, 0.38, -1.2, world);
add(box(3.2, 0.08, 0.9), woodM, -16, 0.74, 0.6, world);
for (const lx of [-17.4, -14.6]) add(box(0.08, 0.74, 0.08), woodD, lx, 0.37, 0.6, world);
for (let x = -19.5; x <= -12.5; x += 1.0) add(box(0.07, 0.85, 0.07), woodD, x, 0.43, 1.9, world);
add(box(7.4, 0.07, 0.07), woodD, -16, 0.88, 1.9, world);
add(box(0.7, 2.4, 0.06), mat('#7c2c3e'), -19.3, 2.2, -3.9, world, { cast: false });
add(box(0.7, 2.4, 0.06), mat('#2c4a7c'), -12.7, 2.2, -3.9, world, { cast: false });
const gavelG = new THREE.Group(); gavelG.position.set(-15.5, 1.62, -2.6); world.add(gavelG);
add(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10), woodD, 0, 0.05, 0, gavelG).rotation.z = Math.PI / 2;
add(box(0.22, 0.03, 0.03), woodD, 0.16, 0.02, 0, gavelG);
add(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 14), woodD, -15.5, 1.6, -2.6, world);
const paperM = add(new THREE.PlaneGeometry(0.24, 0.32), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), -16.2, 1.62, -2.6, world, { cast: false });

// clocks
function makeClock(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), mat('#f4f1ea'), 0, 0, 0, g).rotation.x = Math.PI / 2;
  const hour = add(box(0.025, 0.1, 0.01), mat('#23232e'), 0, 0, 0.04, g, { cast: false }); hour.geometry.translate(0, 0.04, 0);
  const min = add(box(0.018, 0.15, 0.01), mat('#23232e'), 0, 0, 0.045, g, { cast: false }); min.geometry.translate(0, 0.06, 0);
  const sec = add(box(0.008, 0.16, 0.01), mat('#c94a4a'), 0, 0, 0.05, g, { cast: false }); sec.geometry.translate(0, 0.06, 0);
  return { hour, min, sec };
}
const clockCourt = makeClock(-13.2, 2.5, -3.9);
const clockCell = makeClock(16.2, 2.45, -3.9);

// ---- hero cell (x 11..17, z -4..-1) ----
add(box(0.25, 3.6, 3.2), wallM, 16.9, 1.8, -2.5, world);
add(box(6, 0.25, 0.2), wallM, 14, 3.45, -0.95, world);
// west wall segments around door (door z -2.65..-1.75)
add(box(0.25, 3.6, 1.35), wallM, 11.2, 1.8, -3.35, world);
add(box(0.25, 3.6, 0.75), wallM, 11.2, 1.8, -1.35, world);
add(box(0.25, 1.3, 0.95), wallM, 11.2, 2.95, -2.2, world);
const doorG = new THREE.Group(); doorG.position.set(11.3, 0, -2.2); world.add(doorG);
add(box(0.08, 1.15, 0.9), steelD, 0, 0.58, 0, doorG);
add(box(0.08, 0.35, 0.9), steelD, 0, 2.12, 0, doorG);
for (let b = -0.36; b <= 0.37; b += 0.12) add(new THREE.CylinderGeometry(0.022, 0.022, 0.85, 6), steel, 0, 1.58, b, doorG, { cast: false });
add(box(0.1, 0.08, 0.2), steel, -0.05, 1.05, 0.32, doorG);
// bunk (wall-bracketed steel frame + thin mattress + blanket + pillow)
add(box(1.9, 0.08, 0.85), steelD, 13.15, 0.5, -3.45, world);
add(box(1.85, 0.12, 0.8), mat('#d8d2c2'), 13.15, 0.6, -3.45, world);
add(box(1.1, 0.06, 0.82), mat('#7a8c4a'), 13.5, 0.68, -3.45, world, { cast: false });
add(box(0.35, 0.1, 0.5), mat('#f4f1ea'), 12.45, 0.68, -3.45, world, { cast: false });
for (const lx of [12.3, 14.0]) add(box(0.07, 0.5, 0.07), steelD, lx, 0.25, -3.1, world);
// steel sink/toilet unit + stool
add(box(0.55, 0.75, 0.5), steel, 16.45, 0.38, -3.6, world);
add(new THREE.CylinderGeometry(0.19, 0.15, 0.18, 12), steel, 16.45, 0.82, -3.6, world);
add(box(0.4, 0.45, 0.4), woodM, 13.0, 0.23, -2.2, world);
// high barred window + light shaft
add(box(0.9, 0.7, 0.06), new THREE.MeshBasicMaterial({ color: '#dff2ff' }), 16.2, 2.9, -3.95, world, { cast: false });
for (let b = -0.3; b <= 0.31; b += 0.15) add(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 6), steelD, 16.2 + b, 2.9, -3.9, world, { cast: false });
const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.2), new THREE.MeshBasicMaterial({ color: '#fff3c8', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
shaft.position.set(15.6, 1.7, -3.2); shaft.rotation.z = 0.5; shaft.userData.ndSkip = true; shaft.renderOrder = 1; world.add(shaft);

// calendar board + day tiles
add(box(2.5, 0.95, 0.06), woodD, 14.35, 1.55, -3.92, world);
function tileTex(label) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f3e8'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#3a3f4a'; g.lineWidth = 10; g.strokeRect(8, 8, 240, 240);
  g.fillStyle = '#23232e'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center';
  g.fillText(label, 128, 84);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TILE_LABELS = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
const tiles = [], xBars = [];
for (let i = 0; i < 5; i++) {
  const m = new THREE.MeshBasicMaterial({ map: tileTex(TILE_LABELS[i]) });
  const tile = add(box(0.38, 0.52, 0.04), m, 13.55 + i * 0.4, 1.55, -3.86, world, { cast: false });
  tiles.push({ mesh: tile, mat: m });
  const bars = [];
  for (const rot of [-0.72, 0.72]) {
    const geo = box(0.34, 0.045, 0.015); geo.translate(0.17, 0, 0);
    const b = add(geo, new THREE.MeshBasicMaterial({ color: '#d8342a' }), 13.55 + i * 0.4 - 0.11, 1.55 + (rot < 0 ? 0.12 : -0.12), -3.82, world, { cast: false });
    b.rotation.z = rot; b.scale.x = 0.001; b.visible = false; bars.push(b);
  }
  xBars.push(bars);
}
// WED burst halves + flash
const wedHalves = [];
for (const s of [-1, 1]) {
  const g = new THREE.Group(); g.position.set(14.35, 1.55, -3.86); world.add(g);
  const half = add(box(0.19, 0.52, 0.04), new THREE.MeshBasicMaterial({ map: tileTex('WED') }), s * 0.095, 0, 0, g, { cast: false });
  half.visible = false; wedHalves.push({ g, half, s });
}
const burstFlash = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.8), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0, depthWrite: false }));
burstFlash.position.set(14.35, 1.55, -3.78); burstFlash.userData.ndSkip = true; burstFlash.renderOrder = 3; world.add(burstFlash);

// marker prop (follows overlay tip)
const markerG = new THREE.Group(); world.add(markerG);
add(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8), mat('#23232e'), 0, 0.05, 0, markerG, { cast: false });
add(new THREE.CylinderGeometry(0.004, 0.016, 0.03, 8), mat('#d8342a'), 0, -0.035, 0, markerG, { cast: false });

const motes = []; for (let i = 0; i < 6; i++) { const p = puff('#ffe9b8'); p.userData.seed = i / 6; motes.push(p); }

// overlay acting hands (skill__2 §11.1)
const ovSkin = new THREE.MeshBasicMaterial({ color: '#f6c99b' });
const ovPatchMat = new THREE.MeshBasicMaterial({ map: P.tex(P.radial('10,8,20', 0.6)), transparent: true, depthWrite: false });
const UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
function ovCyl(m) { const mm = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), m); mm.renderOrder = 6; mm.castShadow = false; world.add(mm); return mm; }
function ovSph(m) { const mm = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m); mm.renderOrder = 6; mm.castShadow = false; world.add(mm); return mm; }
function makeOvHand(armCol) {
  const arm = new THREE.MeshBasicMaterial({ color: armCol });
  const patch = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), ovPatchMat); patch.renderOrder = 5; world.add(patch);
  return { upper: ovCyl(arm), fore: ovCyl(arm), hand: ovSph(ovSkin), f1: ovCyl(ovSkin), f2: ovCyl(ovSkin), palm: ovSph(ovSkin), patch };
}
const ovMark = makeOvHand('#4d4d63'), ovKnock = makeOvHand('#2c6e8c');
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
  else { H.palm.position.set(tip[0], tip[1], tip[2]); H.palm.scale.set(0.06, 0.055, 0.06); H.palm.visible = true; }
  if (o.patch) { H.patch.position.set(o.patch[0], o.patch[1], o.patch[2] + 0.012); H.patch.quaternion.copy(camera.quaternion); H.patch.visible = true; }
  else H.patch.visible = false;
}

function worldState(S, f) {
  for (let i = 0; i < 5; i++) {
    const t = S.tiles[i];
    const base = 0.55 + 0.45 * t.light * t.dim;
    tiles[i].mat.color.setRGB(base, base, base * 0.98);
    if (i === 2) { const g = 1 + (S.wedGlow || 0) * 0.25; tiles[i].mat.color.setRGB(Math.min(1.3, base * g), base, base * 0.9); }
    xBars[i][0].scale.x = Math.max(t.s1, 0.001); xBars[i][0].visible = t.s1 > 0.01;
    xBars[i][1].scale.x = Math.max(t.s2, 0.001); xBars[i][1].visible = t.s2 > 0.01;
  }
  const burst = S.wedBurst || 0;
  tiles[2].mesh.visible = burst < 0.05;
  xBars[2].forEach((b) => { if (burst >= 0.05) b.visible = false; });
  wedHalves.forEach(({ g, half, s }) => { half.visible = burst >= 0.05; g.rotation.y = -s * burst * 1.15; });
  burstFlash.material.opacity = burst > 0 ? Math.min(burst * 1.2, 0.55) : 0;
  clockCourt.min.rotation.z = -0.5 * (1 - S.clockCourt); clockCourt.hour.rotation.z = -0.08 * (1 - S.clockCourt);
  clockCell.min.rotation.z = -0.9 * (1 - S.clockCell); clockCell.hour.rotation.z = -0.15 * (1 - S.clockCell);
  clockCourt.sec.rotation.z = -(f % 30) / 30 * Math.PI * 2; clockCell.sec.rotation.z = -(f % 30) / 30 * Math.PI * 2;
  gavelG.rotation.z = -(S.gavel || 0) * 0.75;
  paperM.position.y = 1.62 + (S.paperUp || 0) * 0.22; paperM.rotation.x = -0.4 - (S.paperUp || 0) * 0.5;
  doorG.position.x = 11.3 + (S.doorShake || 0);
  markerG.position.set(S.marker[0], S.marker[1] + 0.03, S.marker[2]); markerG.rotation.z = 0.35; markerG.visible = f >= 583 && f <= 1070;
  const flick = 0.92 + 0.08 * Math.sin(f * 0.7);
  lampMats.forEach((m, i) => m.color.set((S.lamp || 0) > 0.4 ? '#ffd98a' : '#f2ecd8').multiplyScalar(i % 3 === 0 ? flick : 1));
  shaft.material.opacity = 0.08 + 0.1 * (1 - (S.lamp || 0));
  motes.forEach((p) => {
    const t = (f * 0.008 + p.userData.seed) % 1;
    p.position.set(14 + Math.sin(p.userData.seed * 30 + f * 0.02) * 0.8, 0.7 + t * 1.4, -2.8 + Math.cos(p.userData.seed * 22) * 0.4);
    p.scale.setScalar(0.03 + t * 0.03);
    p.material.opacity = (S.lamp || 0) * 0.45; p.visible = p.material.opacity > 0.03;
  });
  updateOv(ovMark, S.ov && S.ov.mark);
  updateOv(ovKnock, S.ov && S.ov.knock);
  clouds.forEach((c, i) => { c.position.x = c.userData.x0 + Math.sin(f * 0.002 + i) * 18; });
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
