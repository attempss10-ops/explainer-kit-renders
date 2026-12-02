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

// ---------- world: one continuous garage/lab (own builds, per REFERENCE_RESEARCH.md) ----------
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
const steel = mat('#7d8794'), steelD = mat('#4c545e'), conc = mat('#b9bcc0'), concD = mat('#9aa0a6'), wallM = mat('#e6ddcb'), woodM = mat('#8a5a34'), woodD = mat('#6e4526'), goldM = mat('#d9a441'), tealM = mat('#2c7a8c'), redM = mat('#b8282b');

// floor + back wall + pillars + beams + lamps (extend past every framing)
add(box(170, 0.1, 18), conc, 10, -0.03, 0.5, world, { cast: false });
for (let x = -50; x < 75; x += 2.5) add(box(0.05, 0.02, 9), concD, x, 0.03, 0.2, world, { cast: false });
add(box(170, 3.8, 0.25), wallM, 10, 1.9, -4.05, world);
add(box(170, 0.5, 0.3), mat('#cbbfa5'), 10, 0.25, -4.0, world, { cast: false });
for (let x = -44; x < 70; x += 7) {
  add(box(0.35, 3.8, 0.35), concD, x, 1.9, 3.8, world);
  add(box(7, 0.3, 8.5), concD, x + 3.5, 3.95, -0.1, world, { cast: false });
}
const pipe = add(new THREE.CylinderGeometry(0.07, 0.07, 160, 8), steel, 10, 3.45, -3.8, world); pipe.rotation.z = Math.PI / 2;
const lampMats = [];
for (let x = -36; x < 66; x += 9) {
  const lm = new THREE.MeshBasicMaterial({ color: '#ffe9b8' }); lampMats.push(lm);
  add(new THREE.SphereGeometry(0.16, 10, 8), lm, x, 3.55, -0.4, world, { cast: false });
  add(box(0.06, 0.3, 0.06), steelD, x, 3.72, -0.4, world, { cast: false });
}
// bright far ends (garage door right, window glow left)
add(box(0.3, 3.4, 6), new THREE.MeshBasicMaterial({ color: '#eaf6ff' }), 34, 1.7, -0.5, world, { cast: false });
for (let i = 0; i < 4; i++) add(box(0.32, 0.08, 6), concD, 34, 0.6 + i * 0.8, -0.5, world, { cast: false });
add(box(0.3, 3.4, 6), new THREE.MeshBasicMaterial({ color: '#fdf3d8' }), -30, 1.7, -0.5, world, { cast: false });

// shelves + storage (left zone)
for (const sx of [-24, -21.5]) {
  add(box(0.08, 2.2, 0.5), steelD, sx - 0.9, 1.1, -3.6, world); add(box(0.08, 2.2, 0.5), steelD, sx + 0.9, 1.1, -3.6, world);
  for (let s = 0; s < 3; s++) {
    add(box(1.9, 0.06, 0.5), steel, sx, 0.45 + s * 0.7, -3.6, world);
    add(box(0.45, 0.35, 0.4), mat(s % 2 ? '#c98a4a' : '#7a9a5c'), sx - 0.5, 0.65 + s * 0.7, -3.6, world, { cast: false });
    add(box(0.35, 0.28, 0.35), mat('#8c6aa8'), sx + 0.45, 0.62 + s * 0.7, -3.6, world, { cast: false });
  }
}

// ---- desk station (x=-14) ----
add(box(1.7, 0.07, 0.85), woodM, -14.1, 0.78, -2.45, world);
for (const [lx, lz] of [[-14.85, -2.8], [-13.35, -2.8], [-14.85, -2.1], [-13.35, -2.1]]) add(box(0.07, 0.78, 0.07), woodD, lx, 0.39, lz, world);
add(box(0.5, 0.35, 0.7), woodD, -14.7, 0.58, -2.45, world); // drawer unit
add(box(0.42, 0.02, 0.6), mat('#f4f1ea'), -14.15, 0.83, -2.42, world, { cast: false }); // paper stack
add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), tealM, -13.5, 0.88, -2.7, world, { cast: false }); // pencil cup
// desk lamp
add(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 8), steelD, -14.75, 1.0, -2.7, world, { cast: false });
const deskLampM = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
add(new THREE.CylinderGeometry(0.09, 0.13, 0.12, 12), deskLampM, -14.6, 1.24, -2.6, world, { cast: false });
// bin
add(new THREE.CylinderGeometry(0.16, 0.13, 0.34, 12), steelD, -15.3, 0.17, -2.9, world);
// blueprint roll (lifted on "steal")
const rollG = new THREE.Group(); rollG.position.set(-13.7, 0.85, -2.25); world.add(rollG);
const rollMesh = add(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 12), mat('#bcd8f0'), 0, 0, 0, rollG, { cast: false }); rollMesh.rotation.z = Math.PI / 2;
add(new THREE.TorusGeometry(0.047, 0.008, 6, 14), redM, 0.1, 0, 0, rollG, { cast: false }).rotation.y = Math.PI / 2;
// paper ball (crumple + toss)
const ballM = add(new THREE.SphereGeometry(0.045, 8, 6), mat('#f4f1ea'), -14.05, 0.86, -2.4, world, { cast: false }); ballM.visible = false;
// wall calendar + flipping pages
add(box(0.42, 0.55, 0.04), mat('#f7f3e8'), -16.6, 2.0, -3.9, world, { cast: false });
add(box(0.42, 0.1, 0.045), redM, -16.6, 2.22, -3.9, world, { cast: false });
const calPages = [];
for (let i = 0; i < 3; i++) {
  const g = new THREE.Group(); g.position.set(-16.6, 2.24, -3.87); world.add(g);
  add(new THREE.PlaneGeometry(0.38, 0.44), new THREE.MeshBasicMaterial({ color: '#fffdf4', side: THREE.DoubleSide }), 0, -0.22, 0, g, { cast: false });
  calPages.push(g);
}
// wall clock (ambient second hand)
function makeClock(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), mat('#f4f1ea'), 0, 0, 0, g).rotation.x = Math.PI / 2;
  const hour = add(box(0.025, 0.1, 0.01), mat('#23232e'), 0, 0, 0.04, g, { cast: false }); hour.geometry.translate(0, 0.04, 0);
  const min = add(box(0.018, 0.15, 0.01), mat('#23232e'), 0, 0, 0.045, g, { cast: false }); min.geometry.translate(0, 0.06, 0);
  const sec = add(box(0.008, 0.16, 0.01), mat('#c94a4a'), 0, 0, 0.05, g, { cast: false }); sec.geometry.translate(0, 0.06, 0);
  return { hour, min, sec };
}
const clockWall = makeClock(-19.5, 2.6, -3.9);

// ---- portal ring (x=-8) ----
const portalG = new THREE.Group(); portalG.position.set(-8, 0, -3.3); world.add(portalG);
add(box(0.5, 0.12, 0.5), steelD, -0.7, 0.06, 0, portalG); add(box(0.5, 0.12, 0.5), steelD, 0.7, 0.06, 0, portalG);
add(box(0.1, 0.5, 0.1), steelD, -0.7, 0.3, 0, portalG); add(box(0.1, 0.5, 0.1), steelD, 0.7, 0.3, 0, portalG);
const portalRing = add(new THREE.TorusGeometry(1.05, 0.07, 10, 40), tealM, 0, 1.5, 0, portalG);
const portalDiscM = new THREE.MeshBasicMaterial({ color: '#bfe9ff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
const portalDisc = new THREE.Mesh(new THREE.CircleGeometry(1.0, 36), portalDiscM); portalDisc.position.set(0, 1.5, 0); portalDisc.userData.ndSkip = true; portalDisc.renderOrder = 2; portalG.add(portalDisc);
const portalGlowM = new THREE.MeshBasicMaterial({ color: '#7fd4ff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
const portalGlow = new THREE.Mesh(new THREE.CircleGeometry(1.45, 36), portalGlowM); portalGlow.position.set(0, 1.5, -0.05); portalGlow.userData.ndSkip = true; portalGlow.renderOrder = 1; portalG.add(portalGlow);
// swirling papers near portal
const swirlPapers = [];
for (let i = 0; i < 5; i++) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), new THREE.MeshBasicMaterial({ color: '#fffdf4', side: THREE.DoubleSide, transparent: true, opacity: 0 }));
  p.userData.ndSkip = true; p.userData.seed = i / 5; world.add(p); swirlPapers.push(p);
}

// ---- workbench (x=2) ----
add(box(1.9, 0.08, 0.7), woodM, 1.9, 0.92, -2.6, world);
for (const [lx, lz] of [[1.05, -2.9], [2.75, -2.9], [1.05, -2.3], [2.75, -2.3]]) add(box(0.08, 0.92, 0.08), steelD, lx, 0.46, lz, world);
add(box(1.9, 0.06, 0.65), steel, 1.9, 0.35, -2.6, world, { cast: false }); // lower shelf
add(box(0.4, 0.3, 0.4), mat('#c98a4a'), 1.3, 0.53, -2.6, world, { cast: false });
add(box(1.9, 0.9, 0.05), mat('#a8895e'), 1.9, 1.95, -3.92, world, { cast: false }); // pegboard
for (let i = 0; i < 6; i++) {
  const tx = 1.15 + i * 0.3;
  add(box(0.05, 0.34, 0.03), i % 2 ? steel : redM, tx, 1.95, -3.88, world, { cast: false });
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 8), goldM, tx, 2.18, -3.88, world, { cast: false }).rotation.x = Math.PI / 2;
}
add(box(0.28, 0.2, 0.2), steelD, 1.1, 1.06, -2.75, world); // vise
add(box(0.5, 0.05, 0.3), steel, 2.6, 0.99, -2.5, world, { cast: false }); // parts tray
// assembling machine parts on bench (scale in with W.parts)
const partsG = new THREE.Group(); partsG.position.set(2.6, 0.96, -2.55); world.add(partsG);
add(new THREE.TorusGeometry(0.16, 0.025, 8, 24), tealM, 0, 0.1, 0, partsG, { cast: false });
add(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 10), goldM, -0.18, 0.06, 0.05, partsG, { cast: false });
add(box(0.2, 0.08, 0.14), steel, 0.16, 0.04, -0.04, partsG, { cast: false });
// pencil (follows writing overlay tip)
const pencilG = new THREE.Group(); world.add(pencilG);
add(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), goldM, 0, 0.06, 0, pencilG, { cast: false });
add(new THREE.CylinderGeometry(0.001, 0.008, 0.025, 6), mat('#23232e'), 0, -0.03, 0, pencilG, { cast: false });

// ---- notebook prop ----
const nbG = new THREE.Group(); world.add(nbG);
const nbCover = add(box(0.22, 0.025, 0.16), mat('#7a4a2e'), 0, 0, 0, nbG, { cast: false });
const nbPages = add(box(0.2, 0.018, 0.145), mat('#f7f3e8'), 0.005, 0.004, 0, nbG, { cast: false });
const nbCoverTopG = new THREE.Group(); nbCoverTopG.position.set(-0.11, 0.016, 0); nbG.add(nbCoverTopG);
add(box(0.22, 0.006, 0.16), mat('#8c5a36'), 0.11, 0, 0, nbCoverTopG, { cast: false });
const nbPageG = new THREE.Group(); nbPageG.position.set(-0.1, 0.014, 0); nbG.add(nbPageG);
add(new THREE.PlaneGeometry(0.2, 0.145), new THREE.MeshBasicMaterial({ color: '#fffdf4', side: THREE.DoubleSide }), 0.1, 0, 0, nbPageG, { cast: false }).rotation.x = -Math.PI / 2;

// ---- time machine (x=12) ----
add(box(2.4, 0.14, 1.8), steelD, 12, 0.07, -2.8, world);
add(box(0.25, 1.2, 0.25), steelD, 11.1, 0.6, -2.8, world); add(box(0.25, 1.2, 0.25), steelD, 12.9, 0.6, -2.8, world);
const ringOuter = add(new THREE.TorusGeometry(1.3, 0.09, 10, 44), tealM, 12, 1.7, -2.8, world);
const ringInner = add(new THREE.TorusGeometry(1.0, 0.06, 10, 40), goldM, 12, 1.7, -2.8, world);
for (let i = 0; i < 6; i++) {
  const a = i / 6 * Math.PI * 2;
  add(new THREE.SphereGeometry(0.07, 8, 6), steel, 12 + Math.cos(a) * 1.3, 1.7 + Math.sin(a) * 1.3, -2.8, world, { cast: false });
}
const machineDiscM = new THREE.MeshBasicMaterial({ color: '#cfeeff', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
const machineDisc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 36), machineDiscM); machineDisc.position.set(12, 1.7, -2.8); machineDisc.userData.ndSkip = true; machineDisc.renderOrder = 2; world.add(machineDisc);
// console + lever + lamps
add(box(0.7, 0.95, 0.5), steelD, 10.9, 0.48, -1.8, world);
add(box(0.66, 0.06, 0.46), steel, 10.9, 0.98, -1.8, world, { cast: false });
const leverG = new THREE.Group(); leverG.position.set(11.05, 1.0, -1.85); world.add(leverG);
add(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), steel, 0, 0.1, 0, leverG, { cast: false });
add(new THREE.SphereGeometry(0.035, 10, 8), redM, 0, 0.22, 0, leverG, { cast: false });
const machineLamps = [];
for (let i = 0; i < 3; i++) {
  const lm = new THREE.MeshBasicMaterial({ color: '#5a4a3a' }); machineLamps.push(lm);
  add(new THREE.SphereGeometry(0.035, 8, 6), lm, 10.7 + i * 0.12, 1.03, -1.62, world, { cast: false });
}
// far bench + wall fan (ambient)
add(box(1.9, 0.08, 0.7), woodM, 23.5, 0.92, -2.6, world);
for (const [lx, lz] of [[22.65, -2.9], [24.35, -2.9], [22.65, -2.3], [24.35, -2.3]]) add(box(0.08, 0.92, 0.08), steelD, lx, 0.46, lz, world);
const fanG = new THREE.Group(); fanG.position.set(19, 2.5, -3.85); world.add(fanG);
add(new THREE.TorusGeometry(0.32, 0.02, 6, 20), steelD, 0, 0, 0, fanG, { cast: false });
const fanBlades = new THREE.Group(); fanG.add(fanBlades);
for (let i = 0; i < 3; i++) { const b = add(box(0.09, 0.26, 0.01), steel, 0, 0.13, 0, fanBlades, { cast: false }); const h = new THREE.Group(); h.rotation.z = i * Math.PI * 2 / 3; fanBlades.add(h); h.add(b); b.position.set(0, 0.13, 0); }
add(box(0.5, 0.35, 0.4), mat('#7a9a5c'), 26, 0.18, -2.8, world, { cast: false });
add(box(0.4, 0.3, 0.35), mat('#c98a4a'), 26.1, 0.5, -2.8, world, { cast: false });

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
const ovA = makeOvHand('#4d4d63'), ovB = makeOvHand('#4d4d63');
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
  nbG.visible = S.nb.vis;
  nbG.position.set(S.nb.pos[0], S.nb.pos[1], S.nb.pos[2]); nbG.rotation.y = S.nb.ry;
  nbCoverTopG.rotation.z = S.nb.open * 2.6;
  const pagePhase = S.nbPage > 0 ? (S.nbPage * 4) % 1 : 0;
  nbPageG.rotation.z = S.nb.open > 0.5 ? Math.sin(pagePhase * Math.PI) * 2.4 : 0;
  portalDiscM.opacity = S.portal * 0.85; portalGlowM.opacity = S.portal * 0.35;
  portalDisc.scale.setScalar(Math.max(S.portal, 0.001)); portalGlow.scale.setScalar(Math.max(S.portal, 0.001));
  portalRing.rotation.z = S.portalSpin * (0.2 + S.portal);
  ringOuter.rotation.z = S.ringAngle; ringInner.rotation.z = -S.ringAngle * 1.4;
  machineDiscM.opacity = 0.1 + S.machineOn * 0.55;
  leverG.rotation.x = -0.5 + S.lever * 0.9;
  machineLamps.forEach((m, i) => m.color.set(S.machineOn > 0.5 ? (i === 1 ? '#7dff8a' : '#ffd98a') : '#5a4a3a'));
  rollG.position.y = 0.85 + S.rollLift * 0.3; rollG.rotation.z = S.rollLift * 0.6;
  ballM.visible = !!S.ball; if (S.ball) ballM.position.set(S.ball[0], S.ball[1], S.ball[2]);
  calPages.forEach((g, i) => { const t = clamp(S.calFlip * 3 - i, 0, 1); g.rotation.x = -t * 2.6; });
  partsG.scale.setScalar(Math.max(S.parts, 0.001)); partsG.visible = S.parts > 0.02;
  pencilG.visible = f >= 720 && f <= 765;
  if (S.ov && S.ov.a && pencilG.visible) { pencilG.position.set(S.ov.a.tip[0], S.ov.a.tip[1] + 0.02, S.ov.a.tip[2]); pencilG.rotation.z = 0.3; }
  clockWall.sec.rotation.z = -(f % 30) / 30 * Math.PI * 2; clockWall.min.rotation.z = -f * 0.001; clockWall.hour.rotation.z = -0.6 - f * 0.0001;
  fanBlades.rotation.z = f * 0.35;
  const flick = 0.92 + 0.08 * Math.sin(f * 0.7);
  lampMats.forEach((m, i) => m.color.set((S.lamp || 0) > 0.4 ? '#ffd98a' : '#f2ecd8').multiplyScalar(i % 3 === 0 ? flick : 1));
  deskLampM.color.set((S.lamp || 0) > 0.4 ? '#ffd98a' : '#f7e8c8');
  swirlPapers.forEach((p) => {
    const t = (f * 0.01 + p.userData.seed) % 1, a = t * Math.PI * 4 + p.userData.seed * 6;
    p.position.set(-8 + Math.cos(a) * (0.5 + t * 0.7), 0.5 + t * 2.2, -3.0 + Math.sin(a) * 0.3);
    p.rotation.set(a, a * 0.7, 0); p.material.opacity = S.portal * 0.9; p.visible = S.portal > 0.05;
  });
  motes.forEach((p) => {
    const t = (f * 0.008 + p.userData.seed) % 1;
    p.position.set(-6 + Math.sin(p.userData.seed * 30 + f * 0.02) * 6, 0.7 + t * 1.6, -2.6 + Math.cos(p.userData.seed * 22) * 0.6);
    p.scale.setScalar(0.03 + t * 0.03);
    p.material.opacity = 0.3; p.visible = true;
  });
  updateOv(ovA, S.ov && S.ov.a);
  updateOv(ovB, S.ov && S.ov.b);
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
