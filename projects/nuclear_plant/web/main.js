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


// ===== environment: clustered real PWR site (own builds, per REFERENCE_RESEARCH.md) =====
const env = new THREE.Group(); world.add(env);
const steelM = mat('#aebfcf'), steelD = mat('#7e8b97'), vesselM = mat('#93a7ba'), concreteM = mat('#d3d8dc');
const roofM = mat('#7d8b96');
const orangeM = mat('#e07b39'), bluePipeM = mat('#3a7bd5'), greyPipeM = mat('#8d97a1'), hallM = mat('#c7d2da');
const waterMat = new THREE.MeshBasicMaterial({ color: '#3f9fd8', transparent: true, opacity: 0.5, depthWrite: false });
waterMat.userData = {};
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

// --- site ground, pads, roads (clustered plant, not a station road) ---
{
  const g = add(new THREE.PlaneGeometry(6000, 6000), texM(P.grass(6), 140, 140), 0, -0.05, 0, env, { cast: false }); g.rotation.x = -Math.PI / 2;
  add(tbox(96, 0.3, 84, 4), mat('#c9cdd1'), 2, 0.1, -4, env, { cast: false }); // plant slab
  add(tbox(70, 0.16, 5, 3), texM(P.dirt(7), 10, 1), 2, 0.28, 24, env, { cast: false }); // south service road
  add(tbox(5, 0.16, 60, 3), texM(P.dirt(7), 1, 10), -34, 0.28, -6, env, { cast: false });
  for (const [x, z, s] of [[-70, -80, 26], [65, -90, 30], [-85, 30, 22], [80, 40, 24]]) { const h = add(new THREE.SphereGeometry(s, 16, 10), M.hillFar, x, -s * 0.6, z, env, { cast: false }); h.scale.y = 0.42; }
  const river = add(new THREE.PlaneGeometry(26, 260), mat('#4fa8bf'), -58, 0.02, -10, env, { cast: false }); river.rotation.x = -Math.PI / 2;
  add(tbox(4, 1.2, 10, 2), concreteM, -46, 0.6, -20, env); // intake pumphouse
  pipe(-46, 0.7, -20, -30, 0.7, -30, 0.35, greyPipeM);
}
const trees = [];
{ const rr = P.rng(424);
  for (let i = 0; i < 42; i++) {
    const a = rr() * Math.PI * 2, d = 52 + rr() * 55, x = Math.cos(a) * d, z = Math.sin(a) * d - 6;
    if (x < -42 && x > -74) continue;
    const t = new THREE.Group(); t.position.set(x, 0, z);
    add(new THREE.CylinderGeometry(0.18, 0.26, 2.2, 7), M.trunk, 0, 1.1, 0, t);
    const s = 1.1 + rr() * 0.9; const c = add(new THREE.SphereGeometry(1.8 * s, 12, 8), M.pine, 0, 3.4 * s, 0, t); c.scale.y = 0.9; t.userData.crown = c;
    env.add(t); trees.push(t);
  }
  for (let i = 0; i < 18; i++) { const p = new THREE.Group(); p.position.set(-40 + i * 5.2, 0, 27.5); env.add(p); add(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 7), steelD, 0, 1.6, 0, p); const lamp = add(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), 0, 3.25, 0, p, { cast: false }); lamp.userData.ndSkip = true; }
}

// ===== containment (center): cylinder + hemispherical dome, SE cutaway =====
const bubbles = []; let coreGlow, rodGroup, beacon;
const flowDots = []; const sgPuffs = [];
let iconFire, iconSteam, iconMagnet;
{
  const g = new THREE.Group(); g.position.set(0, 0, 0); env.add(g);
  add(new THREE.CylinderGeometry(10.4, 10.8, 0.7, 36), concreteM, 0, 0.35, 0, g, { cast: false }); // raft
  const shell = add(new THREE.CylinderGeometry(9, 9, 11, 36, 1, true, Math.PI * 0.25 + 0.95, Math.PI * 2 - 1.9), concreteM, 0, 6.2, 0, g);
  shell.material.side = THREE.DoubleSide;
  const liner = add(new THREE.CylinderGeometry(8.55, 8.55, 10.6, 36, 1, true, Math.PI * 0.25 + 0.95, Math.PI * 2 - 1.9), steelM, 0, 6.1, 0, g);
  liner.material = steelM.clone(); liner.material.side = THREE.DoubleSide;
  add(new THREE.SphereGeometry(9, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), concreteM, 0, 11.7, 0, g); // dome
  add(new THREE.TorusGeometry(9.05, 0.22, 8, 40), steelD, 0, 11.7, 0, g).rotation.x = Math.PI / 2;
  beacon = add(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff5544' }), 0, 21.1, 0, g, { cast: false }); beacon.userData.ndSkip = true;
  // --- reactor pressure vessel: tall steel cylinder, dished bottom, head + CRDMs ---
  const v = new THREE.Group(); v.position.set(0, 0, 0); g.add(v);
  add(new THREE.CylinderGeometry(1.15, 1.15, 4.6, 24, 1, true, Math.PI * 0.25 + 0.8, Math.PI * 2 - 1.6), vesselM, 0, 3.4, 0, v).material.side = THREE.DoubleSide;
  const dish = add(new THREE.SphereGeometry(1.15, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), vesselM, 0, 1.1, 0, v); dish.scale.y = 0.55;
  add(new THREE.SphereGeometry(1.18, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), steelD, 0, 5.7, 0, v); // head
  for (let ix = -2; ix <= 2; ix++) for (let iz = -1; iz <= 1; iz++) add(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 7), steelD, ix * 0.38, 6.6, iz * 0.38, v, { cast: false });
  const wtr = add(new THREE.CylinderGeometry(1.0, 1.0, 4.2, 20), waterMat, 0, 3.3, 0, v, { cast: false }); wtr.userData.ndSkip = true;
  const rodM = mat('#5b6672');
  for (let ix = -3; ix <= 3; ix++) for (let iz = -3; iz <= 3; iz++) { if (ix * ix + iz * iz > 11) continue; add(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), rodM, ix * 0.24, 3.1, iz * 0.24, v, { cast: false }); } // fuel assembly grid
  coreGlow = add(new THREE.CylinderGeometry(0.85, 0.85, 3.2, 16), new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0, depthWrite: false }), 0, 3.1, 0, v, { cast: false }); coreGlow.userData.ndSkip = true;
  rodGroup = new THREE.Group(); rodGroup.position.set(0, 6.1, 0); v.add(rodGroup);
  for (let ix = -2; ix <= 2; ix++) for (let iz = -1; iz <= 1; iz++) add(new THREE.CylinderGeometry(0.045, 0.045, 2.4, 6), mat('#2f3b47'), ix * 0.38, -1.0, iz * 0.38, rodGroup, { cast: false });
  for (let i = 0; i < 14; i++) { const b = puff('#dff4ff'); b.userData.seed = i / 14; bubbles.push(b); }
  // --- steam generators (taller than RPV) + pressurizer + pumps + short legs ---
  const sgPos = [[-3.6, -1.4], [3.4, -1.8], [0.2, -4.2]];
  sgPos.forEach(([sx, sz], idx) => {
    const sg = new THREE.Group(); sg.position.set(sx, 0, sz); g.add(sg);
    const shellSg = add(new THREE.CylinderGeometry(1.25, 1.25, 7.6, 24, 1, idx === 1, Math.PI * 0.25 + 0.8, Math.PI * 2 - 1.6), steelM, 0, 4.6, 0, sg);
    if (idx === 1) shellSg.material.side = THREE.DoubleSide;
    add(new THREE.SphereGeometry(1.28, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), steelD, 0, 8.4, 0, sg);
    add(new THREE.CylinderGeometry(1.3, 1.4, 0.5, 24), steelD, 0, 0.95, 0, sg);
    if (idx === 1) for (let i = 0; i < 5; i++) { const x = -0.7 + i * 0.35; pipe(x, 1.6, 0.3, x, 6.4, 0.3, 0.055, orangeM, sg); const u = add(new THREE.TorusGeometry(0.17, 0.055, 7, 12, Math.PI), orangeM, x + 0.17, 6.4, 0.3, sg, { cast: false }); pipe(x + 0.34, 6.4, 0.3, x + 0.34, 1.6, 0.3, 0.055, orangeM, sg); }
    pipe(0, 5.2, 0, -sx * 0.72, 5.0, -sz * 0.72, 0.2, orangeM, sg); // hot leg to vessel
    pipe(0, 2.0, 0, -sx * 0.55, 1.5, -sz * 0.55, 0.18, bluePipeM, sg); // cold leg via pump
    const pump = add(new THREE.CylinderGeometry(0.5, 0.5, 0.8, 14), mat('#3a7bd5'), -sx * 0.55, 1.3, -sz * 0.55, sg); pump.rotation.z = Math.PI / 2;
    pipe(0, 8.8, 0, 14 - sx, 6.5, -6 - sz, 0.2, bluePipeM, sg); // main steam line toward turbine hall
  });
  const pz = new THREE.Group(); pz.position.set(-2.7, 0, 2.9); g.add(pz); // pressurizer on one loop
  add(new THREE.CylinderGeometry(0.55, 0.55, 5.4, 16), steelM, 0, 3.6, 0, pz);
  add(new THREE.SphereGeometry(0.57, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), steelD, 0, 6.3, 0, pz);
  pipe(0, 2.2, 0, 1.2, 4.6, -3.4, 0.12, orangeM, pz);
  for (let i = 0; i < 6; i++) { const p = puff(); p.userData.seed = i / 6; sgPuffs.push(p); }
  for (let i = 0; i < 6; i++) { const d = puff('#ffb46c'); d.userData.seed = i / 6; flowDots.push(d); }
  // question icons above the SG/turbine sightline
  iconFire = new THREE.Group(); iconFire.position.set(4.6, 8.7, 5.8); g.add(iconFire);
  add(new THREE.ConeGeometry(0.55, 1.5, 10), new THREE.MeshBasicMaterial({ color: '#ff7b3b' }), 0, 0, 0, iconFire, { cast: false });
  add(new THREE.ConeGeometry(0.3, 0.9, 10), new THREE.MeshBasicMaterial({ color: '#ffd93b' }), 0, -0.15, 0.1, iconFire, { cast: false });
  iconSteam = new THREE.Group(); iconSteam.position.set(6.2, 8.9, 5.8); g.add(iconSteam);
  for (const [x, y, s] of [[-0.4, 0, 0.45], [0.1, 0.25, 0.6], [0.55, 0, 0.42]]) add(new THREE.SphereGeometry(s, 12, 9), new THREE.MeshBasicMaterial({ color: '#ffffff' }), x, y, 0, iconSteam, { cast: false });
  iconMagnet = new THREE.Group(); iconMagnet.position.set(7.8, 8.7, 5.8); g.add(iconMagnet);
  const mg = add(new THREE.TorusGeometry(0.55, 0.2, 10, 20, Math.PI), mat('#d63a2f'), 0, 0.2, 0, iconMagnet, { cast: false }); mg.rotation.z = Math.PI;
  add(box(0.38, 0.5, 0.38), mat('#f2f2f2'), -0.55, -0.25, 0, iconMagnet, { cast: false });
  add(box(0.38, 0.5, 0.38), mat('#f2f2f2'), 0.55, -0.25, 0, iconMagnet, { cast: false });
  iconFire.traverse((o) => { o.userData.ndSkip = true; }); iconSteam.traverse((o) => { o.userData.ndSkip = true; }); iconMagnet.traverse((o) => { o.userData.ndSkip = true; });
}

// ===== turbine hall (east): long rectangle, horizontal shaft line, condenser =====
let shaft; const yardLamps = []; const steamJet = []; const genLamps = [];
{
  const g = new THREE.Group(); g.position.set(23, 0, -6); env.add(g);
  add(tbox(36, 0.35, 15, 3), concreteM, 0, 0.17, 0, g, { cast: false });
  add(tbox(36, 7.5, 0.5, 3), hallM, 0, 3.75, -7.25, g); // north wall
  add(tbox(0.5, 7.5, 15, 3), hallM, -18, 3.75, 0, g); add(tbox(0.5, 7.5, 15, 3), hallM, 18, 3.75, 0, g);
  add(tbox(36, 1.1, 0.5, 3), hallM, 0, 0.55, 7.25, g); // low south wall (cutaway)
  add(tbox(36, 0.4, 8, 3), roofM, 0, 7.7, -3.5, g); // partial roof
  shaft = new THREE.Group(); shaft.position.set(0, 2.6, 0); g.add(shaft);
  const seg = (x, r, len, m) => { const c = add(new THREE.CylinderGeometry(r, r, len, 18), m, x, 0, 0, shaft); c.rotation.z = Math.PI / 2; return c; };
  seg(0, 0.3, 30, steelD); // common shaft line
  for (const bx of [-13, -1, 7, 13]) add(tbox(1.1, 2.2, 1.6, 1), steelD, bx, 1.1, 0, g); // bearing pedestals
  // Cutaway casings (back half shells) reveal rotor blade rows; stator rows stay fixed to the casing.
  const bladeM = mat('#d7e3ee'), markerM = mat('#ff7b3b');
  const casing = (x, r, len, m) => {
    const shellM = m.clone(); shellM.side = THREE.DoubleSide;
    const sh = add(new THREE.CylinderGeometry(r, r, len, 24, 1, true, Math.PI / 2, Math.PI), shellM, x, 2.6, 0, g); sh.rotation.z = Math.PI / 2;
    for (const ex of [x - len / 2, x + len / 2]) { const ring = add(new THREE.TorusGeometry(r, 0.09, 8, 28), steelD, ex, 2.6, 0, g, { cast: false }); ring.rotation.y = Math.PI / 2; }
  };
  const stage = (x, rDisc, rTip) => {
    seg(x, rDisc, 0.24, mat('#8fa9bd'));
    for (let k = 0; k < 12; k++) {
      const hold = new THREE.Group(); hold.position.set(x, 0, 0); hold.rotation.x = k * Math.PI / 6; shaft.add(hold);
      const bl = add(box(0.16, rTip - rDisc + 0.18, 0.34), k === 0 ? markerM : bladeM, 0, (rDisc + rTip) / 2, 0, hold, { cast: false }); bl.rotation.y = 0.5;
    }
  };
  const stator = (x, rDisc, rTip) => {
    for (let k = 0; k < 12; k++) {
      const hold = new THREE.Group(); hold.position.set(x, 2.6, 0); hold.rotation.x = k * Math.PI / 6 + 0.26; g.add(hold);
      const vn = add(box(0.1, rTip - rDisc + 0.1, 0.26), mat('#9fb2c2'), 0, (rDisc + rTip) / 2, 0, hold, { cast: false }); vn.rotation.y = -0.5;
    }
  };
  casing(-9.2, 1.28, 5.4, mat('#3d5a74')); casing(-3, 1.5, 5.4, mat('#466b87')); casing(3.4, 1.85, 6.4, mat('#527b99'));
  stage(-11, 0.55, 1.08); stage(-9.2, 0.58, 1.12); stage(-7.4, 0.62, 1.16); // HP rotor rows
  stage(-5, 0.66, 1.28); stage(-3, 0.7, 1.34); stage(-1, 0.74, 1.4); // IP rotor rows
  stage(1.2, 0.8, 1.58); stage(3.4, 0.85, 1.66); stage(5.6, 0.9, 1.74); // LP rotor rows
  stator(-10.1, 0.55, 1.08); stator(-8.3, 0.58, 1.12); stator(-4, 0.66, 1.28); stator(-2, 0.7, 1.34); stator(2.3, 0.8, 1.58); stator(4.5, 0.85, 1.66);
  seg(6.9, 0.85, 0.35, steelD); add(box(0.2, 0.35, 0.35), markerM, 6.9, 0.85, 0, shaft, { cast: false }); // coupling + rotation marker
  seg(9.5, 1.35, 6, mat('#e2574c')); // generator
  seg(14, 0.6, 2.4, steelD); // exciter
  add(tbox(2.2, 0.7, 1.2, 1), steelD, 9.5, 4.25, 0, g); // generator terminal box
  for (let i = 0; i < 3; i++) { const lamp = add(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#5a6672' }), 8.8 + i * 0.7, 4.7, 0.4, g, { cast: false }); lamp.userData.ndSkip = true; genLamps.push(lamp); }
  for (let i = 0; i < 8; i++) { const p = puff(); p.userData.seed = i / 8; steamJet.push(p); }
  add(tbox(9, 1.8, 4.5, 2), steelD, 2.5, 0.9, 0, g); // condenser under LP turbine
  add(tbox(5, 2.2, 3, 1.5), mat('#7fb3d5'), -13, 1.1, 3.5, g); // feedwater heaters
  pipe(-16, 6.5, 0, -9, 3.6, 0, 0.22, bluePipeM, g); // steam inlet from SGs
  pipe(2.5, 0.8, -2.2, -20, 0.8, -14, 0.3, greyPipeM, g); // circulating water toward tower (buried route shown low)
  pipe(2.5, 0.8, 2.2, -20, 0.8, -10, 0.3, greyPipeM, g);
  // switchyard beyond the hall
  const sy = new THREE.Group(); sy.position.set(19, 0, 15); g.add(sy);
  for (let i = 0; i < 3; i++) { add(tbox(2.4, 2.0, 1.6, 1), mat('#5b6672'), i * 4 - 4, 1.0, 0, sy); for (let k = 0; k < 3; k++) add(new THREE.CylinderGeometry(0.09, 0.13, 0.9, 7), mat('#d8dee6'), i * 4 - 4.7 + k * 0.7, 2.4, 0, sy, { cast: false }); }
  for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.position.set(i * 6 - 6, 0, -7); sy.add(p); add(box(0.25, 7, 0.25), steelD, 0, 3.5, 0, p); add(box(3.2, 0.18, 0.18), steelD, 0, 6.5, 0, p); const lamp = add(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: '#5a6672' }), 0, 6.9, 0, p, { cast: false }); lamp.userData.ndSkip = true; yardLamps.push(lamp); }
}

// ===== cooling tower (apart NW): hyperboloid shell, tallest structure =====
const plume = [];
{
  const g = new THREE.Group(); g.position.set(-28, 0, -34); env.add(g);
  const pts = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20, y = t * 34; const r = 7.6 + 3.8 * Math.pow(Math.abs(t - 0.62) / 0.62, 1.7) * (t < 0.62 ? 1 : 0.32); pts.push(new THREE.Vector2(Math.max(6.8, r), y)); }
  const shell = add(new THREE.LatheGeometry(pts, 36), concreteM, 0, 1.2, 0, g); shell.material.side = THREE.DoubleSide;
  add(new THREE.TorusGeometry(8.6, 0.3, 8, 36), steelD, 0, 35.2, 0, g).rotation.x = Math.PI / 2;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const col = add(box(0.35, 2.4, 0.35), concreteM, Math.cos(a) * 10.6, 0.9, Math.sin(a) * 10.6, g); col.rotation.y = -a; }
  const basin = add(new THREE.CylinderGeometry(10.4, 10.4, 0.25, 32), waterMat, 0, 0.45, 0, g, { cast: false }); basin.userData.ndSkip = true;
  pipe(8, 0.8, 8, 34, 0.8, 24, 0.32, greyPipeM, g); pipe(9, 0.8, 6, 35, 0.8, 22, 0.32, greyPipeM, g); // to condenser
  for (let i = 0; i < 8; i++) { const p = puff(); p.userData.seed = i / 8; plume.push(p); }
}

// ===== fuel building (west neighbor): deep pool + rack grid + crane =====
let poolWater; const poolAssemblies = [];
{
  const g = new THREE.Group(); g.position.set(-16, 0, 6); env.add(g);
  add(tbox(15, 0.35, 12, 3), concreteM, 0, 0.17, 0, g, { cast: false });
  add(tbox(15, 7, 0.5, 3), hallM, 0, 3.5, -6, g); add(tbox(0.5, 7, 12, 3), hallM, -7.5, 3.5, 0, g); add(tbox(0.5, 7, 12, 3), hallM, 7.5, 3.5, 0, g);
  add(tbox(15, 1.0, 0.5, 3), hallM, 0, 0.5, 6, g);
  add(tbox(15, 0.4, 6.5, 3), roofM, 0, 7.2, -2.8, g);
  add(tbox(6, 0.5, 2.2, 2), concreteM, 10.5, 0.4, -2, g); // transfer canal toward containment
  // pool pit: walls + deep water + rack grid
  add(tbox(9.6, 2.6, 0.4, 2), concreteM, 0, 1.3, 3.4, g); add(tbox(9.6, 2.6, 0.4, 2), concreteM, 0, 1.3, -3.4, g);
  add(tbox(0.4, 2.6, 7.2, 2), concreteM, -4.8, 1.3, 0, g); add(tbox(0.4, 2.6, 7.2, 2), concreteM, 4.8, 1.3, 0, g);
  poolWater = add(box(9.2, 0.14, 6.4), new THREE.MeshBasicMaterial({ color: '#2e7fc4', transparent: true, opacity: 0.55 }), 0, 2.35, 0, g, { cast: false }); poolWater.userData.ndSkip = true;
  for (let ix = -4; ix <= 4; ix++) for (let iz = -2; iz <= 2; iz++) {
    add(box(0.62, 1.7, 0.62), steelD, ix * 0.95, 0.95, iz * 1.15, g, { cast: false });
    const a = add(box(0.48, 1.55, 0.48), new THREE.MeshBasicMaterial({ color: '#7fd0ff' }), ix * 0.95, 1.0, iz * 1.15, g, { cast: false }); a.userData.ndSkip = true; poolAssemblies.push(a);
  }
  add(box(13, 0.3, 0.5), steelD, 0, 6.4, 0, g); add(box(0.3, 6.4, 0.3), steelD, -6.4, 3.2, 0, g); add(box(0.3, 6.4, 0.3), steelD, 6.4, 3.2, 0, g); // bridge crane
  add(box(0.08, 2.6, 0.08), steelD, 1.5, 5.0, 0, g, { cast: false });
}

// ===== diesel building + tanks (south yard) =====
const pumpImpellers = []; const radFans = []; const backupLamps = []; const backupFlowDots = []; const exhaust = [];
{
  const g = new THREE.Group(); g.position.set(9, 0, 17); env.add(g);
  add(tbox(13, 0.35, 8, 3), concreteM, 0, 0.17, 0, g, { cast: false });
  add(tbox(13, 4.6, 0.5, 3), hallM, 0, 2.3, -4, g); add(tbox(0.5, 4.6, 8, 3), hallM, -6.5, 2.3, 0, g); add(tbox(0.5, 4.6, 8, 3), hallM, 6.5, 2.3, 0, g);
  add(tbox(13, 0.35, 3.2, 3), roofM, 0, 4.8, -2.4, g); // partial roof: south side open so the sets read from the yard
  // Diesel generator skids: radiator + spinning fan (south face), engine, alternator, exhaust, panel lamps.
  for (const gx of [-3.6, 1.4]) {
    add(tbox(2.6, 0.25, 5.4, 1), steelD, gx, 0.32, 0.2, g);
    add(tbox(2.2, 2.2, 0.25, 1), mat('#4c5a66'), gx, 1.5, 2.6, g); // radiator
    const ring = add(new THREE.TorusGeometry(1.02, 0.07, 8, 24), steelD, gx, 1.5, 2.78, g, { cast: false });
    const fan = new THREE.Group(); fan.position.set(gx, 1.5, 2.8); g.add(fan);
    add(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 12), steelD, 0, 0, 0, fan, { cast: false }).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const hold = new THREE.Group(); hold.rotation.z = i * Math.PI / 3; fan.add(hold); const fb = add(box(0.3, 1.7, 0.08), i === 0 ? mat('#ff7b3b') : mat('#c8d4de'), 0, 0, 0, hold, { cast: false }); fb.rotation.y = 0.45; }
    radFans.push(fan);
    add(tbox(1.7, 1.4, 2.2, 1), mat('#f39c12'), gx, 1.1, 0.9, g); // engine block
    add(tbox(1.2, 0.35, 1.6, 1), mat('#d98a1f'), gx, 1.95, 0.9, g);
    const alt = add(new THREE.CylinderGeometry(0.75, 0.75, 1.6, 16), mat('#b8c6d4'), gx, 1.15, -1.5, g); alt.rotation.x = Math.PI / 2; // alternator
    add(new THREE.CylinderGeometry(0.14, 0.14, 2.4, 8), steelD, gx + 0.6, 3.1, -0.2, g); // exhaust stack
    const sil = add(new THREE.CylinderGeometry(0.22, 0.22, 1.1, 10), steelD, gx + 0.6, 2.1, -0.2, g); sil.rotation.z = Math.PI / 2;
    add(tbox(0.9, 1.2, 0.18, 1), steelD, gx + 1.3, 1.3, 1.9, g); // control panel
    for (let i = 0; i < 3; i++) { const lamp = add(new THREE.SphereGeometry(0.11, 8, 7), new THREE.MeshBasicMaterial({ color: '#5a6672' }), gx + 1.05 + i * 0.26, 1.65, 2.02, g, { cast: false }); lamp.userData.ndSkip = true; backupLamps.push(lamp); }
  }
  // Backup centrifugal pumps in the yard: cutaway volute, spinning impeller, motor, discharge toward containment.
  for (const px of [-5.0, 5.0]) {
    const pg = new THREE.Group(); pg.position.set(px, 0, 3.6); g.add(pg);
    add(tbox(2.2, 0.25, 1.7, 1), steelD, 0, 0.3, 0, pg);
    const vol = add(new THREE.TorusGeometry(0.78, 0.22, 10, 24), mat('#3a7bd5'), 0, 1.05, 0.35, pg);
    add(new THREE.CylinderGeometry(0.82, 0.82, 0.3, 20), mat('#2f6cb8'), 0, 1.05, 0.12, pg).rotation.x = Math.PI / 2;
    const imp = new THREE.Group(); imp.position.set(0, 1.05, 0.42); pg.add(imp);
    add(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 10), steelD, 0, 0, 0, imp, { cast: false }).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const hold = new THREE.Group(); hold.rotation.z = i * Math.PI / 3; imp.add(hold); const vn = add(box(0.15, 1.25, 0.1), i === 0 ? mat('#ff7b3b') : mat('#d7e3ee'), 0, 0.28, 0, hold, { cast: false }); vn.rotation.z = 0.35; }
    pumpImpellers.push(imp);
    const mot = add(new THREE.CylinderGeometry(0.55, 0.55, 1.3, 14), mat('#5b7a99'), 0, 1.05, -0.75, pg); mot.rotation.x = Math.PI / 2;
    pipe(px, 1.75, 3.9, -8, 0.8, -12, 0.16, bluePipeM, g); // discharge toward containment
    pipe(3.2, 0.8, 2.6, px, 0.8, 3.4, 0.14, bluePipeM, g); // suction from tanks
  }
  for (let i = 0; i < 6; i++) { const p = puff('#cfd6dd'); p.userData.seed = i / 6; exhaust.push(p); }
  for (let i = 0; i < 6; i++) { const d = puff('#7fd0ff'); d.userData.seed = i / 6; backupFlowDots.push(d); }
  for (const tx of [5.2, 7.6]) { add(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 16), mat('#7fb3d5'), tx - 2, 1.3, 2.6, g); }
  pipe(-3, 0.8, -1, -8, 0.8, -12, 0.16, bluePipeM, g); // backup feed toward containment
}

// ===== pellet vs coal balance (fuel-building yard, plant behind) =====
let scaleBeam, scalePellet;
{
  const g = new THREE.Group(); g.position.set(-16, 0, 18); env.add(g);
  add(tbox(10, 0.3, 7, 2), concreteM, 0, 0.15, 0, g, { cast: false });
  add(new THREE.CylinderGeometry(0.2, 0.3, 3.2, 10), steelD, 0, 1.6, 0, g);
  scaleBeam = new THREE.Group(); scaleBeam.position.set(0, 3.2, 0); g.add(scaleBeam);
  add(box(6.2, 0.14, 0.14), steelD, 0, 0, 0, scaleBeam);
  for (const sx of [-2.9, 2.9]) { add(box(0.05, 0.8, 0.05), steelD, sx, -0.45, 0, scaleBeam, { cast: false }); add(new THREE.CylinderGeometry(1.1, 0.8, 0.16, 14), mat('#c79f5c'), sx, -0.9, 0, scaleBeam); }
  scalePellet = add(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 12), new THREE.MeshBasicMaterial({ color: '#ffd93b' }), -2.9, -0.68, 0, scaleBeam, { cast: false }); scalePellet.userData.ndSkip = true;
  const coalM = mat('#23272c');
  for (let i = 0; i < 9; i++) { const s = 0.2 + (i % 3) * 0.09; const c = add(new THREE.DodecahedronGeometry(s, 0), coalM, 2.9 + ((i % 3) - 1) * 0.3, -0.72 + Math.floor(i / 3) * 0.16, ((i * 7) % 3 - 1) * 0.25, scaleBeam, { cast: false }); c.rotation.set(i, i * 2, 0); }
  for (let i = 0; i < 16; i++) { const s = 0.32 + (i % 4) * 0.13; const c = add(new THREE.DodecahedronGeometry(s, 0), coalM, 4.6 + ((i % 4) - 1.5) * 0.45, 0.3 + Math.floor(i / 4) * 0.24, -2.6 + ((i * 5) % 3 - 1) * 0.4, g); c.rotation.set(i * 1.3, i, 0); }
}

function worldState(S, f) {
  trees.forEach((t, i) => { t.userData.crown.rotation.z = Math.sin(f * 0.04 + i * 1.3) * 0.03; });
  coreGlow.material.opacity = (S.heat || 0) * (0.32 + 0.1 * Math.sin(f * 0.3));
  bubbles.forEach((b) => {
    const t = (f * 0.012 * (0.4 + (S.heat || 0)) + b.userData.seed) % 1;
    b.position.set(Math.sin(b.userData.seed * 40) * 0.6, 1.4 + t * 3.6, Math.cos(b.userData.seed * 31) * 0.6);
    b.scale.setScalar(0.06 + t * 0.09);
    b.material.opacity = (S.heat || 0) * (1 - t) * 0.85; b.visible = b.material.opacity > 0.03;
  });
  flowDots.forEach((d) => { // primary loop: vessel -> SG -> pump -> vessel (short legs)
    const t = (f * 0.01 + d.userData.seed) % 1;
    const pts = [[0.8, 5.0, -0.6], [3.2, 5.1, -1.7], [3.4, 2.2, -1.8], [1.8, 1.5, -1.0], [0.7, 2.2, -0.4]];
    const seg = Math.min(3, Math.floor(t * 4)), lt = t * 4 - seg;
    d.position.set(pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * lt, pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * lt, pts[seg][2] + (pts[seg + 1][2] - pts[seg][2]) * lt);
    d.scale.setScalar(0.14);
    d.material.opacity = (S.primaryFlow || 0) * 0.9; d.visible = d.material.opacity > 0.03;
  });
  iconFire.visible = (S.iconFire || 0) > 0.02; iconFire.scale.setScalar(0.5 + 0.85 * (S.iconFire || 0));
  iconSteam.visible = (S.iconSteam || 0) > 0.02; iconSteam.scale.setScalar(0.5 + 0.85 * (S.iconSteam || 0));
  iconMagnet.visible = (S.iconMagnet || 0) > 0.02; iconMagnet.scale.setScalar(0.5 + 0.85 * (S.iconMagnet || 0));
  sgPuffs.forEach((p) => {
    const t = (f * 0.02 + p.userData.seed) % 1;
    p.position.set(3.4 + t * 8, 9.2 - t * 1.6, -1.8 - t * 3);
    p.scale.setScalar(0.22 + t * 0.6);
    p.material.opacity = (S.steam || 0) * (1 - t) * 0.75; p.visible = p.material.opacity > 0.03;
  });
  shaft.rotation.x = S.turbineA || 0;
  steamJet.forEach((p) => {
    const t = (f * 0.03 + p.userData.seed) % 1;
    const pts = [[7, 6.5, -6], [14, 3.8, -6], [20, 2.6, -6], [27, 2.6, -6]];
    const seg = Math.min(2, Math.floor(t * 3)), lt = t * 3 - seg;
    p.position.set(pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * lt, pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * lt, pts[seg][2]);
    p.scale.setScalar(0.22 + t * 0.5);
    p.material.opacity = (S.steam || 0) * (1 - t * 0.5) * 0.8; p.visible = p.material.opacity > 0.03;
  });
  genLamps.forEach((w) => { w.material.color.set((S.powerOn || 0) > 0.5 ? '#ffd93b' : '#5a6672'); });
  yardLamps.forEach((w) => { w.material.color.set((S.powerOn || 0) > 0.5 ? '#ffd93b' : '#5a6672'); });
  plume.forEach((p) => {
    const t = (f * 0.014 + p.userData.seed) % 1;
    p.position.set(-28 + Math.sin(f * 0.05 + p.userData.seed * 8) * 0.8, 36 + t * 9, -34);
    p.scale.setScalar(1.6 + t * 3.4);
    p.material.opacity = (0.3 + 0.7 * (S.cool || 0)) * (1 - t) * 0.7; p.visible = p.material.opacity > 0.03;
  });
  rodGroup.position.y = 6.1 - (S.rodDrop || 0) * 1.7;
  beacon.material.color.set((S.rodDrop || 0) > 0.6 ? '#57d977' : ((f % 40) < 20 ? '#ff5544' : '#7a2018'));
  pumpImpellers.forEach((w) => { w.rotation.z = -(S.pumpA || 0); });
  radFans.forEach((w) => { w.rotation.z = S.fanA || 0; });
  backupLamps.forEach((w) => { w.material.color.set((S.backupOn || 0) > 0.5 ? '#57d977' : '#5a6672'); });
  backupFlowDots.forEach((d, i) => {
    const t = (f * 0.012 + d.userData.seed) % 1;
    const sx = i % 2 ? 14 : 4;
    const pts = [[sx, 1.75, 20.4], [sx * 0.4, 0.9, 12], [1, 0.8, 5]];
    const seg = Math.min(1, Math.floor(t * 2)), lt = t * 2 - seg;
    d.position.set(pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * lt, pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * lt, pts[seg][2] + (pts[seg + 1][2] - pts[seg][2]) * lt);
    d.scale.setScalar(0.16);
    d.material.opacity = (S.backupFlow || 0) * 0.95; d.visible = d.material.opacity > 0.03;
  });
  exhaust.forEach((p, i) => {
    const t = (f * 0.025 + p.userData.seed) % 1;
    p.position.set(6 + (i % 2) * 5, 4.4 + t * 2.2, 16.8);
    p.scale.setScalar(0.2 + t * 0.55);
    p.material.opacity = (S.backupOn || 0) * (1 - t) * 0.55; p.visible = p.material.opacity > 0.03;
  });
  poolWater.material.color.setHSL(0.58, 0.85, 0.22 + 0.18 * (S.poolGlow || 0));
  poolAssemblies.forEach((a) => { a.material.color.setHSL(0.56, 1, 0.5 + 0.16 * (S.poolGlow || 0)); });
  scaleBeam.rotation.z = S.scaleTilt || 0;
  scalePellet.material.color.setHSL(0.13, 1, 0.45 + 0.25 * (S.pelletGlow || 0));
  sunDisc.position.set(60, 55, S.sunZ ?? -180);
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
