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

// ---------- world: highway + car cutaway (own builds) ----------
const DECK = 0;
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#1f5f7a') }, shal: { value: new THREE.Color('#4fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
const world = new THREE.Group(); scene.add(world);
const mat = (c) => toon({ color: c });
const labelPlane = (w, h) => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.max(128, Math.round(1024 * h / w));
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


// ===== environment: one long nuclear-plant route (own builds) =====
const env = new THREE.Group(); world.add(env);
const steelM = mat('#9fb2c4'), steelD = mat('#7e8b97'), concreteM = texM(P.stone(4), 2, 2, '#cfd4d8');
const orangeM = mat('#e07b39'), bluePipeM = mat('#3a7bd5'), greyPipeM = mat('#8d97a1');
const waterMat = new THREE.MeshBasicMaterial({ color: '#3f9fd8', transparent: true, opacity: 0.55, depthWrite: false });
waterMat.userData = {};
{
  const g = add(new THREE.PlaneGeometry(6000, 6000), texM(P.grass(6), 600, 600), 0, -0.02, -600, env, { cast: false }); g.rotation.x = -Math.PI / 2;
  add(tbox(6.4, 0.18, 780, 3), texM(P.dirt(7), 2, 90), 0, 0.07, -350, env, { cast: false }); // service road along the route
  for (const [x, z, s] of [[-46, -200, 18], [44, -260, 20], [-44, -520, 16], [46, -640, 18]]) { const h = add(new THREE.SphereGeometry(s, 16, 10), M.hillFar, x, -s * 0.62, z, env, { cast: false }); h.scale.y = 0.5; }
}
const trees = [];
for (let i = 0; i < 30; i++) {
  const side = i % 2 ? 1 : -1, t = new THREE.Group();
  t.position.set(side * (11 + (i % 3) * 3.2), 0, -6 - i * 25);
  add(new THREE.CylinderGeometry(0.14, 0.2, 1.6, 7), M.trunk, 0, 0.8, 0, t);
  const s = 0.9 + (i % 4) * 0.18;
  const c = add(new THREE.SphereGeometry(1.35 * s, 12, 8), M.pine, 0, 2.7 * s, 0, t); c.scale.y = 0.9; t.userData.crown = c;
  env.add(t); trees.push(t);
}
{ // scattered rocks, tufts, bushes, lamps along the route
  const rr = P.rng(777);
  const stoneM2 = mat('#918c81'), tuftM = mat('#4e7d2e'), tuftM2 = mat('#6da344');
  for (let i = 0; i < 260; i++) {
    const side = rr() > 0.5 ? 1 : -1;
    const t = add(new THREE.ConeGeometry(0.16 + rr() * 0.14, 0.4 + rr() * 0.35, 6), rr() > 0.5 ? tuftM : tuftM2, side * (4.4 + rr() * 9), 0.18, 8 - rr() * 750, env, { cast: false });
    t.rotation.z = (rr() - 0.5) * 0.3;
  }
  for (let i = 0; i < 60; i++) {
    const side = rr() > 0.5 ? 1 : -1, s = 0.25 + rr() * 0.7;
    const rk = add(new THREE.DodecahedronGeometry(s, 0), stoneM2, side * (5.5 + rr() * 14), s * 0.4, 6 - rr() * 750, env);
    rk.rotation.set(rr() * 3, rr() * 3, 0); rk.scale.y = 0.65;
  }
  for (let i = 0; i < 26; i++) { // route lamps
    const side = i % 2 ? 1 : -1, p = new THREE.Group(); p.position.set(side * 3.6, 0, -2 - i * 29); env.add(p);
    add(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 7), steelD, 0, 1.3, 0, p);
    const lamp = add(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), 0, 2.65, 0, p, { cast: false });
    lamp.userData.ndSkip = true;
  }
}
const pipe = (x1, y1, z1, x2, y2, z2, r, m, parent = env) => {
  const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2);
  const len = a.distanceTo(b);
  const p = add(new THREE.CylinderGeometry(r, r, len, 10), m, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, parent);
  p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return p;
};
const puff = (color = '#eef3f8') => {
  const p = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }));
  p.userData.ndSkip = true; world.add(p); return p;
};
const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffd93b', fog: false }));
sunDisc.userData.ndSkip = true; sunDisc.userData.sky = true; scene.add(sunDisc);
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 6; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    for (let k = 0; k < 5; k++) pen.poly(T.blobPts(150 + k * 80, 200 + (k % 2) * 30, { a: 95, b: 55, seed: i * 7 + k, noise: 0.1 }), '#ffffff', 0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.userData.x0 = m.position.x; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ===== station 1: reactor (z -20) — fuel pellets + rods in water =====
const bubbles = [];
let coreGlow, pelletHero;
{
  const g = new THREE.Group(); g.position.set(0, 0, -20); env.add(g);
  add(tbox(7.5, 0.35, 7.5, 2), concreteM, 0, 0.17, 0, g, { cast: false });
  const shell = add(new THREE.CylinderGeometry(2.3, 2.3, 3.6, 28, 1, true, Math.PI * 0.28, Math.PI * 1.55), steelM, 0, 2.1, 0, g);
  shell.material = steelM;
  add(new THREE.CylinderGeometry(2.35, 2.35, 0.3, 28), steelD, 0, 4.05, 0, g);
  add(new THREE.CylinderGeometry(2.35, 2.45, 0.35, 28), steelD, 0, 0.5, 0, g);
  const wtr = add(box(3.4, 2.7, 3.4), waterMat, 0, 2.0, 0, g, { cast: false }); wtr.userData.ndSkip = true;
  const rodM = mat('#5b6672');
  for (let ix = -2; ix <= 2; ix++) for (let iz = -2; iz <= 2; iz++) add(new THREE.CylinderGeometry(0.09, 0.09, 2.5, 8), rodM, ix * 0.55, 1.95, iz * 0.55, g, { cast: false });
  coreGlow = add(box(2.6, 2.2, 2.6), new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0, depthWrite: false }), 0, 1.95, 0, g, { cast: false });
  coreGlow.userData.ndSkip = true;
  for (let i = 0; i < 14; i++) { const b = puff('#dff4ff'); b.userData.seed = i / 14; bubbles.push(b); }
  // hero pellet stack on a pedestal in front
  add(tbox(0.9, 0.8, 0.9, 1), concreteM, -2.9, 0.4, 7.5, g);
  pelletHero = new THREE.Group(); pelletHero.position.set(-2.9, 0.8, 7.5); g.add(pelletHero);
  for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.22, 0.22, 0.24, 14), mat('#6b7684'), 0, 0.14 + i * 0.26, 0, pelletHero);
  pipe(1.8, 1.2, 0, 1.8, 1.2, -98, 0.22, orangeM, g); // primary pipe toward steam generator
  pipe(1.8, 1.2, -98, 0.8, 1.6, -100, 0.22, orangeM, g);
}
const flowDots = [];
for (let i = 0; i < 5; i++) { const d = puff('#ffb46c'); d.userData.seed = i / 5; flowDots.push(d); }

// ===== station 2: steam generator (z -120) + question icons =====
const sgPuffs = [];
let iconFire, iconSteam, iconMagnet;
{
  const g = new THREE.Group(); g.position.set(0, 0, -120); env.add(g);
  add(tbox(7.5, 0.35, 7.5, 2), concreteM, 0, 0.17, 0, g, { cast: false });
  add(new THREE.CylinderGeometry(1.7, 1.7, 4.6, 24, 1, true, Math.PI * 0.28, Math.PI * 1.55), steelM, 0, 2.6, 0, g);
  add(new THREE.CylinderGeometry(1.75, 1.75, 0.3, 24), steelD, 0, 5.05, 0, g);
  add(new THREE.CylinderGeometry(1.75, 1.85, 0.35, 24), steelD, 0, 0.5, 0, g);
  for (let i = 0; i < 5; i++) { // U-tubes
    const x = -0.9 + i * 0.45;
    pipe(x, 1.0, 0.4, x, 3.6, 0.4, 0.07, orangeM, g);
    const u = add(new THREE.TorusGeometry(0.22, 0.07, 8, 14, Math.PI), orangeM, x + 0.22, 3.6, 0.4, g, { cast: false }); u.rotation.z = 0;
    pipe(x + 0.44, 3.6, 0.4, x + 0.44, 1.0, 0.4, 0.07, orangeM, g);
  }
  const wtr = add(box(2.6, 3.4, 2.6), waterMat, 0, 2.4, 0, g, { cast: false }); wtr.userData.ndSkip = true;
  pipe(0.8, 4.6, 0, 0.8, 4.6, -98, 0.2, bluePipeM, g); // secondary steam pipe to turbine
  for (let i = 0; i < 6; i++) { const p = puff(); p.userData.seed = i / 6; sgPuffs.push(p); }
  // question icons: fire / steam / magnet
  iconFire = new THREE.Group(); iconFire.position.set(-2.4, 4.9, 2.2); g.add(iconFire);
  add(new THREE.ConeGeometry(0.55, 1.5, 10), new THREE.MeshBasicMaterial({ color: '#ff7b3b' }), 0, 0, 0, iconFire, { cast: false });
  add(new THREE.ConeGeometry(0.3, 0.9, 10), new THREE.MeshBasicMaterial({ color: '#ffd93b' }), 0, -0.15, 0.1, iconFire, { cast: false });
  iconSteam = new THREE.Group(); iconSteam.position.set(0, 5.0, 2.2); g.add(iconSteam);
  for (const [x, y, s] of [[-0.4, 0, 0.45], [0.1, 0.25, 0.6], [0.55, 0, 0.42]]) add(new THREE.SphereGeometry(s, 12, 9), new THREE.MeshBasicMaterial({ color: '#ffffff' }), x, y, 0, iconSteam, { cast: false });
  iconMagnet = new THREE.Group(); iconMagnet.position.set(2.4, 4.9, 2.2); g.add(iconMagnet);
  const mg = add(new THREE.TorusGeometry(0.55, 0.2, 10, 20, Math.PI), mat('#d63a2f'), 0, 0.2, 0, iconMagnet, { cast: false }); mg.rotation.z = Math.PI;
  add(box(0.38, 0.5, 0.38), mat('#f2f2f2'), -0.55, -0.25, 0, iconMagnet, { cast: false });
  add(box(0.38, 0.5, 0.38), mat('#f2f2f2'), 0.55, -0.25, 0, iconMagnet, { cast: false });
  iconFire.traverse((o) => { o.userData.ndSkip = true; }); iconSteam.traverse((o) => { o.userData.ndSkip = true; }); iconMagnet.traverse((o) => { o.userData.ndSkip = true; });
}

// ===== station 3: turbine + generator + town (z -220) =====
let turbineFan; const houseWins = [];
{
  const g = new THREE.Group(); g.position.set(0, 0, -220); env.add(g);
  add(tbox(9, 0.35, 8, 2), concreteM, 0, 0.17, 0, g, { cast: false });
  const body = add(new THREE.CylinderGeometry(1.15, 1.15, 4.6, 20), mat('#3d5a74'), -0.6, 1.6, 0, g); body.rotation.x = Math.PI / 2;
  turbineFan = new THREE.Group(); turbineFan.position.set(-0.6, 1.6, 2.45); g.add(turbineFan);
  add(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 12), steelD, 0, 0, 0, turbineFan).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const hold = new THREE.Group(); hold.rotation.z = i * Math.PI / 4; turbineFan.add(hold); add(box(0.34, 1.05, 0.08), mat('#c8d4de'), 0, 0.62, 0, hold, { cast: false }); }
  add(tbox(1.8, 1.5, 1.8, 1), mat('#e2574c'), 3.4, 1.1, 0, g); // generator
  pipe(0.8, 4.6, 100, 0.8, 2.4, 1.5, 0.2, bluePipeM, g);
  pipe(1.2, 1.2, 0, 1.2, 1.2, -98, 0.18, greyPipeM, g); // exhaust to condenser/cooling
  for (let i = 0; i < 3; i++) { // pylons
    const p = new THREE.Group(); p.position.set(4.6 + i * 3.4, 0, -4 - i * 3); g.add(p);
    add(box(0.22, 5.2, 0.22), steelD, 0, 2.6, 0, p);
    add(box(2.2, 0.16, 0.16), steelD, 0, 4.8, 0, p);
    add(box(1.6, 0.14, 0.14), steelD, 0, 4.2, 0, p);
  }
  for (let i = 0; i < 4; i++) { // town houses
    const h = new THREE.Group(); h.position.set(5.0 + (i % 2) * 2.2, 0, -8 + Math.floor(i / 2) * 3.4); g.add(h);
    add(tbox(2.0, 1.5, 1.8, 1.2), M.plaster, 0, 0.75, 0, h);
    const rf = add(tbox(2.3, 0.16, 2.1, 1), M.roof, 0, 1.58, 0, h); rf.rotation.z = 0.05;
    const win = add(box(0.5, 0.45, 0.06), new THREE.MeshBasicMaterial({ color: '#5a6672' }), -0.4, 0.85, 0.93, h, { cast: false });
    win.userData.ndSkip = true; houseWins.push(win);
    const win2 = add(box(0.5, 0.45, 0.06), win.material, 0.45, 0.85, 0.93, h, { cast: false }); win2.userData.ndSkip = true; houseWins.push(win2);
  }
}

// ===== station 4: cooling tower + river (z -320) =====
const plume = [];
{
  const g = new THREE.Group(); g.position.set(0, 0, -320); env.add(g);
  add(tbox(9, 0.35, 8, 2), concreteM, 0, 0.17, 0, g, { cast: false });
  add(new THREE.CylinderGeometry(1.9, 2.7, 6.2, 24, 1, true), concreteM, 0, 3.4, 0, g);
  add(new THREE.TorusGeometry(1.95, 0.16, 8, 28), steelD, 0, 6.5, 0, g).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(2.75, 2.85, 0.5, 24), steelD, 0, 0.55, 0, g);
  const basin = add(new THREE.CylinderGeometry(2.2, 2.2, 0.15, 24), waterMat, 0, 0.85, 0, g, { cast: false }); basin.userData.ndSkip = true;
  const river = add(new THREE.PlaneGeometry(16, 90), mat('#4fa8bf'), 10.5, 0.03, 0, g, { cast: false }); river.rotation.x = -Math.PI / 2;
  pipe(1.2, 1.2, 98, 1.2, 1.4, 2, 0.18, greyPipeM, g);
  for (let i = 0; i < 7; i++) { const p = puff(); p.userData.seed = i / 7; plume.push(p); }
}

// ===== station 5: containment dome + control rods (z -420) =====
let rodGroup, beacon;
{
  const g = new THREE.Group(); g.position.set(0, 0, -420); env.add(g);
  add(tbox(10, 0.35, 9, 2), concreteM, 0, 0.17, 0, g, { cast: false });
  add(new THREE.CylinderGeometry(4.1, 4.1, 3.2, 28, 1, true, Math.PI * 0.28, Math.PI * 1.55), concreteM, 0, 1.9, 0, g);
  const dome = add(new THREE.SphereGeometry(4.1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), concreteM, 0, 3.5, 0, g);
  add(new THREE.CylinderGeometry(3.7, 3.7, 3.0, 28, 1, true, Math.PI * 0.28, Math.PI * 1.55), steelM, 0, 1.85, 0, g); // steel liner
  add(tbox(2.6, 1.6, 2.6, 1), mat('#5b6672'), 0, 1.15, 0, g); // core block
  const coreGlow2 = add(box(2.2, 1.2, 2.2), new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.5, depthWrite: false }), 0, 1.15, 0, g, { cast: false });
  coreGlow2.userData.ndSkip = true; g.userData.coreGlow2 = coreGlow2;
  rodGroup = new THREE.Group(); rodGroup.position.set(0, 3.6, 0); g.add(rodGroup);
  for (let ix = -2; ix <= 2; ix++) add(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 8), mat('#2f3b47'), ix * 0.5, -0.6, 0, rodGroup, { cast: false });
  add(box(2.6, 0.18, 0.5), steelD, 0, 0.55, 0, rodGroup);
  beacon = add(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff5544' }), 0, 7.9, 0, g, { cast: false });
  beacon.userData.ndSkip = true;
  g.userData.dome = dome;
}

// ===== station 6: backup pumps + generators + elevated tank (z -520) =====
const pumpWheels = []; const exhaust = [];
{
  const g = new THREE.Group(); g.position.set(0, 0, -520); env.add(g);
  add(tbox(10, 0.35, 9, 2), concreteM, 0, 0.17, 0, g, { cast: false });
  for (const px of [-2.2, 0.2]) { // pumps
    add(new THREE.CylinderGeometry(0.85, 0.85, 0.7, 16), mat('#3a7bd5'), px, 0.85, 1.2, g);
    const wheel = new THREE.Group(); wheel.position.set(px, 0.85, 1.65); g.add(wheel);
    for (let i = 0; i < 4; i++) { const sp = add(box(0.1, 1.3, 0.08), steelD, 0, 0, 0, wheel, { cast: false }); sp.rotation.z = i * Math.PI / 4; }
    pumpWheels.push(wheel);
    pipe(px, 0.85, 0.8, px, 0.85, -3.5, 0.14, bluePipeM, g);
  }
  for (const gx of [-2.6, 0.6]) { // diesel generators
    add(tbox(2.2, 1.3, 1.4, 1), mat('#f39c12'), gx, 0.85, -2.2, g);
    add(new THREE.CylinderGeometry(0.12, 0.12, 1.0, 8), steelD, gx + 0.7, 1.9, -2.2, g);
  }
  for (let i = 0; i < 5; i++) { const p = puff('#cfd6dd'); p.userData.seed = i / 5; exhaust.push(p); }
  const tank = new THREE.Group(); tank.position.set(3.8, 0, -1); g.add(tank); // elevated tank
  for (const [lx, lz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) add(box(0.2, 4.6, 0.2), steelD, lx, 2.3, lz, tank);
  add(new THREE.CylinderGeometry(1.6, 1.6, 1.9, 16), mat('#7fb3d5'), 0, 5.5, 0, tank);
  add(new THREE.ConeGeometry(1.85, 0.9, 16), M.roof, 0, 6.9, 0, tank);
  pipe(3.8, 4.6, -1, 1.0, 1.0, -1, 0.12, bluePipeM, g);
}

// ===== station 7: spent-fuel pool (z -620) =====
let poolWater; const poolAssemblies = [];
{
  const g = new THREE.Group(); g.position.set(0, 0, -620); env.add(g);
  add(tbox(9.5, 0.35, 8.5, 2), concreteM, 0, 0.17, 0, g, { cast: false });
  add(tbox(6.4, 1.1, 0.4, 1), concreteM, 0, 0.55, 2.6, g);
  add(tbox(6.4, 1.1, 0.4, 1), concreteM, 0, 0.55, -2.6, g);
  add(tbox(0.4, 1.1, 5.6, 1), concreteM, -3.2, 0.55, 0, g);
  add(tbox(0.4, 1.1, 5.6, 1), concreteM, 3.2, 0.55, 0, g);
  poolWater = add(box(6.0, 0.12, 4.8), new THREE.MeshBasicMaterial({ color: '#2e7fc4', transparent: true, opacity: 0.62 }), 0, 1.02, 0, g, { cast: false });
  poolWater.userData.ndSkip = true;
  for (let ix = -2; ix <= 2; ix++) for (let iz = -1; iz <= 1; iz++) {
    const a = add(box(0.55, 1.5, 0.55), new THREE.MeshBasicMaterial({ color: '#7fd0ff' }), ix * 1.05, 0.72, iz * 1.2, g, { cast: false });
    a.userData.ndSkip = true; poolAssemblies.push(a);
  }
  add(box(7.6, 0.25, 0.4), steelD, 0, 4.4, 0, g); // crane beam
  add(box(0.25, 4.4, 0.25), steelD, -3.7, 2.2, 0, g);
  add(box(0.25, 4.4, 0.25), steelD, 3.7, 2.2, 0, g);
  add(box(0.08, 2.2, 0.08), steelD, 1.0, 3.3, 0, g, { cast: false });
}

// ===== station 8: pellet vs coal balance (z -720) =====
let scaleBeam, scalePellet;
{
  const g = new THREE.Group(); g.position.set(0, 0, -720); env.add(g);
  add(tbox(9.5, 0.35, 8.5, 2), concreteM, 0, 0.17, 0, g, { cast: false });
  add(new THREE.CylinderGeometry(0.22, 0.3, 3.0, 10), steelD, 0, 1.5, 0, g);
  scaleBeam = new THREE.Group(); scaleBeam.position.set(0, 3.0, 0); g.add(scaleBeam);
  add(box(5.6, 0.14, 0.14), steelD, 0, 0, 0, scaleBeam);
  for (const sx of [-2.6, 2.6]) {
    add(box(0.05, 0.8, 0.05), steelD, sx, -0.45, 0, scaleBeam, { cast: false });
    add(new THREE.CylinderGeometry(0.85, 0.6, 0.16, 14), mat('#c79f5c'), sx, -0.9, 0, scaleBeam);
  }
  scalePellet = add(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 12), new THREE.MeshBasicMaterial({ color: '#ffd93b' }), -2.6, -0.68, 0, scaleBeam, { cast: false });
  scalePellet.userData.ndSkip = true;
  const coalM = mat('#23272c');
  for (let i = 0; i < 9; i++) {
    const s = 0.2 + (i % 3) * 0.09;
    const c = add(new THREE.DodecahedronGeometry(s, 0), coalM, 2.6 + ((i % 3) - 1) * 0.3, -0.72 + Math.floor(i / 3) * 0.16, ((i * 7) % 3 - 1) * 0.25, scaleBeam, { cast: false });
    c.rotation.set(i, i * 2, 0);
  }
  for (let i = 0; i < 14; i++) { // coal heap beside
    const s = 0.3 + (i % 4) * 0.12;
    const c = add(new THREE.DodecahedronGeometry(s, 0), coalM, 3.9 + ((i % 4) - 1.5) * 0.4, 0.25 + Math.floor(i / 4) * 0.22, 1.6 + ((i * 5) % 3 - 1) * 0.35, g);
    c.rotation.set(i * 1.3, i, 0);
  }
}

function worldState(S, f) {
  trees.forEach((t, i) => { t.userData.crown.rotation.z = Math.sin(f * 0.04 + i * 1.3) * 0.03; });
  coreGlow.material.opacity = (S.heat || 0) * (0.35 + 0.12 * Math.sin(f * 0.3));
  bubbles.forEach((b) => {
    const t = (f * 0.012 * (0.4 + (S.heat || 0)) + b.userData.seed) % 1;
    b.position.set(Math.sin(b.userData.seed * 40) * 1.1, 0.9 + t * 2.2, -20 + Math.cos(b.userData.seed * 31) * 1.1);
    b.scale.setScalar(0.07 + t * 0.1);
    b.material.opacity = (S.heat || 0) * (1 - t) * 0.85; b.visible = b.material.opacity > 0.03;
  });
  flowDots.forEach((d) => {
    const t = (f * 0.008 + d.userData.seed) % 1;
    d.position.set(1.8, 1.2, -20 - t * 98);
    d.scale.setScalar(0.16);
    d.material.opacity = (S.primaryFlow || 0) * 0.9; d.visible = d.material.opacity > 0.03;
  });
  iconFire.visible = (S.iconFire || 0) > 0.02; iconFire.scale.setScalar(0.5 + 0.85 * (S.iconFire || 0));
  iconSteam.visible = (S.iconSteam || 0) > 0.02; iconSteam.scale.setScalar(0.5 + 0.85 * (S.iconSteam || 0));
  iconMagnet.visible = (S.iconMagnet || 0) > 0.02; iconMagnet.scale.setScalar(0.5 + 0.85 * (S.iconMagnet || 0));
  sgPuffs.forEach((p) => {
    const t = (f * 0.02 + p.userData.seed) % 1;
    p.position.set(0.8 + Math.sin(f * 0.08 + p.userData.seed * 9) * 0.2, 5.4 + t * 2.4, -120);
    p.scale.setScalar(0.25 + t * 0.8);
    p.material.opacity = (S.steam || 0) * (1 - t) * 0.8; p.visible = p.material.opacity > 0.03;
  });
  turbineFan.rotation.z = S.turbineA || 0;
  houseWins.forEach((w) => { w.material.color.set((S.powerOn || 0) > 0.5 ? '#ffd93b' : '#5a6672'); });
  plume.forEach((p) => {
    const t = (f * 0.014 + p.userData.seed) % 1;
    p.position.set(Math.sin(f * 0.05 + p.userData.seed * 8) * 0.4, 6.8 + t * 3.4, -320);
    p.scale.setScalar(0.7 + t * 1.6);
    p.material.opacity = (0.25 + 0.75 * (S.cool || 0)) * (1 - t) * 0.75; p.visible = p.material.opacity > 0.03;
  });
  rodGroup.position.y = 3.6 - (S.rodDrop || 0) * 1.9;
  beacon.material.color.set((S.rodDrop || 0) > 0.6 ? '#57d977' : ((f % 40) < 20 ? '#ff5544' : '#7a2018'));
  pumpWheels.forEach((w) => { w.rotation.z = S.pumpA || 0; });
  exhaust.forEach((p, i) => {
    const t = (f * 0.025 + p.userData.seed) % 1;
    p.position.set(-1.9 + (i % 2) * 3.2, 2.6 + t * 1.6, -522.2);
    p.scale.setScalar(0.18 + t * 0.5);
    p.material.opacity = f > 836 ? (1 - t) * 0.6 : 0; p.visible = p.material.opacity > 0.03;
  });
  poolWater.material.color.setHSL(0.58, 0.85, 0.2 + 0.2 * (S.poolGlow || 0));
  poolAssemblies.forEach((a) => { a.material.color.setHSL(0.56, 1, 0.5 + 0.15 * (S.poolGlow || 0)); });
  scaleBeam.rotation.z = S.scaleTilt || 0;
  scalePellet.material.color.setHSL(0.13, 1, 0.45 + 0.25 * (S.pelletGlow || 0));
  sunDisc.position.set(26, 22, S.sunZ ?? -180);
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
