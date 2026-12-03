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

// ---------- world: one continuous police station (own builds, per REFERENCE_RESEARCH.md) ----------
// ---------- world: one continuous game room (own builds, per REFERENCE_RESEARCH.md) ----------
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
const woodM = mat('#8a5a34'), woodD = mat('#6e4526'), wallM = mat('#e6ddcb'), trimM = mat('#a8895e'), darkM = mat('#3a2e22'), goldM = mat('#d9a441');

// floor + back wall + wainscot + ceiling beams (extend past every framing)
add(box(44, 0.1, 18), texM(P.planks(1), 8, 4), 0, -0.03, -0.5, world, { cast: false });
add(box(44, 4.2, 0.25), wallM, 0, 2.1, -4.05, world);
add(box(44, 0.9, 0.3), trimM, 0, 0.45, -4.0, world, { cast: false });
add(box(44, 0.18, 0.32), woodD, 0, 0.95, -4.0, world, { cast: false });
for (let x = -14; x <= 14; x += 3.5) add(box(0.28, 0.28, 9), woodD, x, 3.55, -0.4, world, { cast: false });
add(box(44, 0.2, 0.3), woodD, 0, 3.35, -4.0, world, { cast: false });
// doorway (hook / loop-back station)
add(box(1.3, 2.5, 0.12), darkM, -3.2, 1.25, -3.96, world, { cast: false });
add(box(0.12, 2.5, 0.2), woodD, -3.9, 1.25, -3.9, world); add(box(0.12, 2.5, 0.2), woodD, -2.5, 1.25, -3.9, world);
add(box(1.55, 0.14, 0.2), woodD, -3.2, 2.55, -3.9, world);
const doorSlab = add(box(0.95, 2.3, 0.06), woodM, -3.75, 1.15, -3.55, world); doorSlab.rotation.y = 0.7;
// window with daylight panes
add(box(1.7, 1.5, 0.1), mat('#bfe3ff'), -1.4, 2.2, -3.96, world, { cast: false });
add(box(1.85, 0.1, 0.16), woodD, -1.4, 2.98, -3.92, world); add(box(1.85, 0.1, 0.16), woodD, -1.4, 1.42, -3.92, world);
add(box(0.09, 1.5, 0.16), woodD, -1.4, 2.2, -3.92, world); add(box(1.7, 0.09, 0.16), woodD, -1.4, 2.2, -3.92, world);
// clock (ambient life: hands turn)
function makeClock(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
  add(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 28), woodD, 0, 0, 0, g).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 28), mat('#fdf6e3'), 0, 0, 0.005, g, { cast: false }).rotation.x = Math.PI / 2;
  const hour = add(box(0.025, 0.1, 0.01), mat('#23232e'), 0, 0, 0.04, g, { cast: false }); hour.geometry.translate(0, 0.04, 0);
  const min = add(box(0.018, 0.15, 0.01), mat('#23232e'), 0, 0, 0.045, g, { cast: false }); min.geometry.translate(0, 0.06, 0);
  const sec = add(box(0.008, 0.16, 0.01), mat('#c94a4a'), 0, 0, 0.05, g, { cast: false }); sec.geometry.translate(0, 0.06, 0);
  return { hour, min, sec };
}
const clockA = makeClock(0.45, 2.85, -3.9);
// bottle shelf behind stranger
add(box(0.08, 2.0, 0.3), woodD, 1.85, 1.4, -3.85, world); add(box(0.08, 2.0, 0.3), woodD, 2.95, 1.4, -3.85, world);
for (const sy of [0.55, 1.15, 1.75, 2.35]) add(box(1.2, 0.06, 0.32), woodM, 2.4, sy, -3.85, world);
const bottleCols = ['#2e6e4e', '#7a3b2e', '#2e4e7a', '#8a6d2e', '#5b2a6e', '#2e7a7a'];
for (let i = 0; i < 12; i++) {
  const bx = 1.98 + (i % 4) * 0.28, by = [0.58, 1.18, 1.78][Math.floor(i / 4)];
  add(new THREE.CylinderGeometry(0.05, 0.055, 0.24, 12), mat(bottleCols[i % 6]), bx, by + 0.12, -3.85, world);
  add(new THREE.CylinderGeometry(0.018, 0.03, 0.09, 10), mat(bottleCols[i % 6]), bx, by + 0.28, -3.85, world);
}
// game table + chairs
add(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 32), woodM, 0.2, 0.725, -2.4, world);
add(new THREE.CylinderGeometry(0.07, 0.09, 0.68, 16), woodD, 0.2, 0.36, -2.4, world);
add(new THREE.CylinderGeometry(0.26, 0.3, 0.05, 24), woodD, 0.2, 0.03, -2.4, world);
function chair(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  add(box(0.44, 0.05, 0.42), woodM, 0, 0.45, 0, g);
  add(box(0.44, 0.55, 0.05), woodM, 0, 0.78, -0.2, g);
  for (const sx of [-0.19, 0.19]) for (const sz of [-0.18, 0.18]) add(box(0.05, 0.45, 0.05), woodD, sx, 0.22, sz, g);
  return g;
}
chair(-0.7, -2.82); chair(1.1, -2.82);
// second table + patron cup (ambient station)
add(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 28), woodM, 3.35, 0.725, -2.6, world);
add(new THREE.CylinderGeometry(0.06, 0.08, 0.68, 14), woodD, 3.35, 0.36, -2.6, world);
chair(2.75, -2.95); chair(3.95, -2.95);
add(new THREE.CylinderGeometry(0.045, 0.035, 0.09, 14), mat('#fdf6e3'), 3.25, 0.8, -2.55, world);
// hanging lamp over game table (swings gently)
const lampG = new THREE.Group(); lampG.position.set(0.2, 3.55, -2.4); world.add(lampG);
add(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 8), darkM, 0, -0.42, 0, lampG, { cast: false });
add(new THREE.ConeGeometry(0.22, 0.16, 20, 1, true), mat('#2e6e4e'), 0, -0.88, 0, lampG);
const bulb = add(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffe9b8' }), 0, -0.95, 0, lampG, { cast: false });
const lampLight = new THREE.PointLight('#ffd9a0', 12, 7, 1.6); lampLight.position.set(0.2, 2.55, -2.4); world.add(lampLight);
// chess side-table + board (thought props live here)
add(box(0.62, 0.05, 0.62), woodM, -1.7, 0.72, -2.7, world);
for (const sx of [-0.26, 0.26]) for (const sz of [-0.26, 0.26]) add(box(0.05, 0.7, 0.05), woodD, -1.7 + sx, 0.35, -2.7 + sz, world);
for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) add(box(0.062, 0.012, 0.062), mat((i + j) % 2 ? '#3a2e22' : '#e8dcc0'), -1.917 + i * 0.062, 0.752, -2.917 + j * 0.062, world, { cast: false });

// ---------- wine glasses (lathe: foot/stem/bowl per research) ----------
const glassMat = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#dff4ff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
const wineMat = toon({ color: '#a12338' });
function makeGlass() {
  const g = new THREE.Group(); world.add(g);
  const pts = [[0, 0], [0.037, 0], [0.037, 0.005], [0.007, 0.012], [0.005, 0.09], [0.02, 0.105], [0.043, 0.16], [0.045, 0.22], [0.042, 0.22], [0.04, 0.16], [0.018, 0.11], [0, 0.105]].map((p) => new THREE.Vector2(p[0], p[1]));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 26), glassMat); m.castShadow = true; g.add(m);
  const wine = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.07, 20), wineMat); wine.position.y = 0.14; g.add(wine);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.004, 8, 26), new THREE.MeshBasicMaterial({ color: '#7dff8a', transparent: true, opacity: 0 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.22; rim.userData.ndSkip = true; g.add(rim);
  return { g, wine, rim };
}
const glassAG = makeGlass(), glassBG = makeGlass();
function setGlass(G, s, tiltSign) {
  G.g.visible = !!s; if (!s) return;
  G.g.position.set(s.pos[0], s.pos[1], s.pos[2]); G.g.rotation.z = tiltSign * s.tilt;
  G.wine.scale.y = Math.max(s.wine, 0.02); G.wine.position.y = 0.105 + 0.035 * Math.max(s.wine, 0.02);
}
// poison vial + drops + ripple
const vialG = new THREE.Group(); world.add(vialG);
add(new THREE.CylinderGeometry(0.017, 0.019, 0.07, 14), mat('#24407a'), 0, 0, 0, vialG);
add(new THREE.CylinderGeometry(0.008, 0.013, 0.02, 10), mat('#24407a'), 0, 0.045, 0, vialG);
add(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 10), mat('#c9a06a'), 0, 0.06, 0, vialG);
const dropM = new THREE.MeshBasicMaterial({ color: '#bfefff' });
const drops = [0, 1, 2].map(() => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), dropM); d.userData.ndSkip = true; d.visible = false; world.add(d); return d; });
const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.002, 6, 24), new THREE.MeshBasicMaterial({ color: '#ffd9e8', transparent: true, opacity: 0 }));
ripple.rotation.x = Math.PI / 2; ripple.position.set(0.48, 0.915, -2.35); ripple.userData.ndSkip = true; world.add(ripple);
// antidote bottle with label
function labelTex(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#fdf6e3'; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#7a3b2e'; g.lineWidth = 6; g.strokeRect(8, 8, 240, 112);
  g.fillStyle = '#7a3b2e'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const antidoteG = new THREE.Group(); world.add(antidoteG);
add(new THREE.CylinderGeometry(0.03, 0.033, 0.11, 16), mat('#8a5a2e'), 0, 0, 0, antidoteG);
add(new THREE.CylinderGeometry(0.012, 0.02, 0.035, 12), mat('#8a5a2e'), 0, 0.07, 0, antidoteG);
const antLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.028), new THREE.MeshBasicMaterial({ map: labelTex('ANTIDOTE') }));
antLabel.position.set(0, 0, 0.034); antidoteG.add(antLabel);
// ---------- glowing chess pieces + equation cards (physical thought props) ----------
const chessGold = new THREE.MeshBasicMaterial({ color: '#ffd76a' });
const chessTeal = new THREE.MeshBasicMaterial({ color: '#5fe8d8' });
function chessPiece(kind, material) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.046, 0.018, 16), material); base.position.y = 0.009; g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.07, 12), material); stem.position.y = 0.05; g.add(stem);
  if (kind === 'pawn') { const s = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), material); s.position.y = 0.105; g.add(s); }
  else if (kind === 'rook') {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.045, 14), material); t.position.y = 0.105; g.add(t);
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(box(0.014, 0.018, 0.014), material); const a = i * Math.PI / 2 + 0.4; c.position.set(Math.cos(a) * 0.024, 0.136, Math.sin(a) * 0.024); g.add(c); }
  } else if (kind === 'knight') {
    const n = new THREE.Mesh(box(0.03, 0.07, 0.045), material); n.position.y = 0.11; n.rotation.z = -0.35; g.add(n);
    const sn = new THREE.Mesh(box(0.055, 0.024, 0.03), material); sn.position.set(0.025, 0.135, 0); sn.rotation.z = -0.5; g.add(sn);
  } else if (kind === 'queen') {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.04, 14), material); t.position.y = 0.105; g.add(t);
    for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), material); const a = i * Math.PI / 3; s.position.set(Math.cos(a) * 0.026, 0.132, Math.sin(a) * 0.026); g.add(s); }
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), material); s.position.y = 0.145; g.add(s);
  } else { // king
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.045, 14), material); t.position.y = 0.108; g.add(t);
    const v = new THREE.Mesh(box(0.008, 0.034, 0.008), material); v.position.y = 0.15; g.add(v);
    const h = new THREE.Mesh(box(0.024, 0.008, 0.008), material); h.position.y = 0.152; g.add(h);
  }
  g.traverse((o) => { o.castShadow = true; });
  world.add(g); return g;
}
function eqCard(glyph) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#123a4a'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#5fe8d8'; g.lineWidth = 6; g.strokeRect(6, 6, 116, 116);
  g.fillStyle = '#ffd76a'; g.font = 'bold 72px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(glyph, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, side: THREE.DoubleSide }));
  m.userData.ndSkip = true; world.add(m); return m;
}
const pieces = [chessPiece('king', chessGold), chessPiece('queen', chessTeal), chessPiece('knight', chessGold), chessPiece('rook', chessTeal), chessPiece('pawn', chessGold)];
const pieceBase = [[-1.83, 0.758, -2.83], [-1.7, 0.758, -2.83], [-1.57, 0.758, -2.83], [-1.83, 0.758, -2.57], [-1.57, 0.758, -2.57]];
const eqs = [eqCard('×'), eqCard('÷'), eqCard('?'), eqCard('=')];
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
  return { upper: ovCyl(arm), fore: ovCyl(arm), hand: ovSph(ovSkin), f1: ovCyl(ovSkin), f2: ovCyl(ovSkin), palm: ovSph(ovSkin), patch, armMat: arm };
}
const ovA = makeOvHand('#5b2a6e'), ovB = makeOvHand('#2c7a8c');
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

function worldState(S, f) {
  setGlass(glassAG, S.glassA, 1); setGlass(glassBG, S.glassB, -1);
  glassAG.rim.material.opacity = S.bothGlow * 0.95; glassBG.rim.material.opacity = S.bothGlow * 0.95;
  vialG.visible = !!S.vial; if (S.vial) { vialG.position.set(...S.vial.pos); vialG.rotation.z = S.vial.tilt; }
  drops.forEach((d, i) => { const t = S.drops[i]; d.visible = t !== null && t !== undefined; if (d.visible) d.position.set(0.48, 1.0 - t * 0.12, -2.35); });
  ripple.material.opacity = S.ripple * 0.8; ripple.scale.setScalar(0.5 + S.ripple * 1.4);
  antidoteG.visible = !!S.antidote; if (S.antidote) { antidoteG.position.set(...S.antidote.pos); antidoteG.rotation.z = S.antidote.rot; antidoteG.rotation.x = S.antidote.rot * 0.4; }
  // thought props: board -> orbit around hero head -> burst outward on swap
  const hp = S.heroPos || [-0.7, 0, -2.62];
  pieces.forEach((pc, i) => {
    const ang = f * 0.02 * S.thinkSpeed + i * 1.256;
    const rad = 0.42 + S.burst * 0.7;
    const ox = hp[0] + Math.cos(ang) * rad, oy = 1.55 + Math.sin(ang * 1.7 + i) * 0.13 + S.burst * 0.25, oz = -2.45 + Math.sin(ang) * 0.3;
    const b = pieceBase[i], t = S.think;
    pc.position.set(b[0] + (ox - b[0]) * t, b[1] + (oy - b[1]) * t, b[2] + (oz - b[2]) * t);
    pc.rotation.y = ang * 1.5;
    const sc = 0.7 + t * 0.9; pc.scale.setScalar(sc);
    pc.visible = true;
  });
  eqs.forEach((e, i) => {
    const ang = -f * 0.016 * S.thinkSpeed + i * 1.57 + 0.7;
    const rad = 0.55 + S.burst * 0.9;
    e.position.set(hp[0] + Math.cos(ang) * rad, 1.62 + Math.sin(ang * 2 + i) * 0.16 + S.burst * 0.3, -2.45 + Math.sin(ang) * 0.35);
    e.quaternion.copy(camera.quaternion);
    e.material.opacity = S.think * (1 - S.burst * 0.4);
    e.visible = S.think > 0.02;
  });
  clockA.sec.rotation.z = -(f % 30) / 30 * Math.PI * 2; clockA.min.rotation.z = -f * 0.001; clockA.hour.rotation.z = -0.6 - f * 0.0001;
  lampG.rotation.z = 0.05 * Math.sin(f * 0.05); lampG.rotation.x = 0.03 * Math.sin(f * 0.037 + 1);
  lampLight.position.set(0.2 + Math.sin(f * 0.05) * 0.05, 2.55, -2.4);
  motes.forEach((p) => {
    const t = (f * 0.008 + p.userData.seed) % 1;
    p.position.set(-1.4 + Math.sin(p.userData.seed * 30 + f * 0.02) * 0.7, 1.2 + t * 1.4, -3.2 + Math.cos(p.userData.seed * 22) * 0.5);
    p.scale.setScalar(0.025 + t * 0.025);
    p.material.opacity = 0.28; p.visible = true;
  });
  ovA.armMat.color.set(f >= 1320 && f <= 1465 ? '#2c7a8c' : '#5b2a6e');
  ovB.armMat.color.set(f < 700 ? '#5b2a6e' : '#2c7a8c');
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
