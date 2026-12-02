import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, PH, smooth, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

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


// ===== ISLAND WORLD (own builds, researched layout — see REFERENCE_RESEARCH.md) =====
// One continuous sea-and-island world: elongated rocky island (steep shore, no sand),
// Atlantic forest on lower slopes, bare rock + grass on high ground, 1909 lighthouse,
// restriction buoys, tourist boat offshore, Navy patrol boat, research landing.
const groundY = (x, z) => {
  const dx = x / 58, dz = (z + 48) / 18, r2 = dx * dx + dz * dz;
  const m = Math.max(0, 1 - r2);
  let h = Math.pow(m, 0.7) * 6.5;
  const px = x - 26, pz = z + 50;
  h += 3.5 * Math.exp(-(px * px + pz * pz) / 160);
  h += (Math.sin(x * 0.35) * Math.cos(z * 0.3) * 0.4 + Math.sin(x * 0.11 + z * 0.07) * 0.5) * m;
  return h - 0.6;
};
// ocean to the horizon
const ocean = add(new THREE.PlaneGeometry(1700, 1700), new THREE.MeshBasicMaterial({ color: '#3590b8', fog: true }), 0, -0.12, -120, world, { cast: false }); ocean.userData.ndSkip = true; ocean.rotation.x = -Math.PI / 2;
const foam = [];
for (let i = 0; i < 16; i++) { const w = add(box(2.2 + (i % 3) * 0.7, 0.06, 0.22), mat('#dff4fb'), -30 + i * 4.1, 0.02, -26.5 - (i % 4) * 1.1, world, { cast: false }); w.userData.x0 = w.position.x; w.userData.ndSkip = true; foam.push(w); }
for (let i = 0; i < 10; i++) { const w = add(box(3 + (i % 3), 0.06, 0.25), mat('#bfe9f7'), -40 + i * 8.5, 0.0, 14 + (i % 3) * 7, world, { cast: false }); w.userData.x0 = w.position.x; w.userData.ndSkip = true; foam.push(w); }
// island terrain
{
  const g = new THREE.PlaneGeometry(190, 95, 110, 55); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i) - 48));
  g.computeVertexNormals();
  add(g, M.grass, 0, 0, -48, world, { cast: false });
}
// distant mainland silhouette (north, across the sea gap) + smaller western islet
{
  const mg = new THREE.Group(); mg.position.set(-30, 0, -335); world.add(mg);
  for (const [x, s] of [[-140, 90], [-60, 120], [30, 100], [110, 80]]) { const h = add(new THREE.SphereGeometry(s, 12, 8), mat('#7fae7a'), x, -s * 0.3, 0, mg, { cast: false }); h.scale.y = 0.5; }
  const islet = add(new THREE.SphereGeometry(9, 12, 8), mat('#6f9a52'), -105, -2.2, -60, world, { cast: false }); islet.scale.set(1.5, 0.42, 0.8);
  const isletRock = add(new THREE.SphereGeometry(4, 10, 7), mat('#8a8f96'), -101, -0.6, -58, world, { cast: false }); isletRock.scale.set(1.2, 0.5, 0.8);
}
// rocks (shore boulders + outcrops)
{
  const r = P.rng(42);
  for (let i = 0; i < 80; i++) {
    const x = -60 + r() * 120, z = -64 + r() * 36, y = groundY(x, z);
    if (y < -0.7) continue;
    const s = 0.4 + r() * 1.2;
    const rock = add(new THREE.DodecahedronGeometry(s, 0), mat(i % 3 ? '#8a8f96' : '#7d838c'), x, y + s * 0.25, z, world);
    rock.scale.y = 0.62; rock.rotation.set(r() * 0.6, r() * 3, r() * 0.4);
  }
  for (let i = 0; i < 14; i++) { const x = -34 + i * 5.2, z = -29.6 - (i % 3) * 0.7; const rock = add(new THREE.DodecahedronGeometry(1.1 + (i % 3) * 0.35, 0), mat('#868d96'), x, 0.05, z, world); rock.scale.y = 0.55; rock.rotation.y = i * 0.7; }
}
// forest (lower slopes) + grass tufts + banana clump
const crowns = [], tufts = [];
{
  const r = P.rng(7);
  let placed = 0;
  for (let i = 0; i < 320 && placed < 60; i++) {
    const x = -58 + r() * 116, z = -62 + r() * 30, y = groundY(x, z);
    if (y < 0.5 || y > 5.8) continue;
    if (Math.hypot(x + 5, z + 30) < 8 || Math.hypot(x - 10, z + 34) < 4.5 || Math.hypot(x - 26, z + 50) < 9) continue;
    const s = 0.8 + r() * 0.55, t = new THREE.Group(); t.position.set(x, y - 0.15, z); world.add(t);
    add(new THREE.CylinderGeometry(0.13, 0.22, 2.2 * s, 6), M.trunk, 0, 1.1 * s, 0, t);
    const c = add(new THREE.SphereGeometry(1.35 * s, 11, 8), M.pine, 0, 2.9 * s, 0, t); c.scale.y = 0.85; crowns.push(c);
    const c2 = add(new THREE.SphereGeometry(0.85 * s, 10, 7), M.bush, 0.6 * s, 2.3 * s, 0.25, t); crowns.push(c2);
    placed++;
  }
  for (let i = 0; i < 70; i++) {
    const x = -56 + r() * 112, z = -63 + r() * 33, y = groundY(x, z);
    if (y < 0.1) continue;
    const t = add(new THREE.ConeGeometry(0.2, 0.55, 5), mat('#5c9440'), x, y + 0.22, z, world, { cast: false }); tufts.push(t);
  }
  for (const [x, z] of [[-11, -34.5], [-10.2, -33.6], [-12, -33.8]]) {
    const y = groundY(x, z); const b = new THREE.Group(); b.position.set(x, y, z); world.add(b);
    add(new THREE.CylinderGeometry(0.09, 0.13, 1.7, 6), mat('#7a9a4a'), 0, 0.85, 0, b);
    for (let k = 0; k < 4; k++) { const leaf = add(box(1.5, 0.05, 0.34), mat('#4e8a3c'), Math.cos(k * 1.7) * 0.6, 1.85, Math.sin(k * 1.7) * 0.6, b, { cast: false }); leaf.rotation.y = -k * 1.7; leaf.rotation.z = 0.35; crowns.push(leaf); }
  }
}
// hero branch tree (forest edge)
const branchY = groundY(10, -34) + 1.7;
{
  const y = groundY(9.4, -34.4);
  add(new THREE.CylinderGeometry(0.17, 0.26, 3.6, 7), M.trunk, 9.4, y + 1.8, -34.4, world);
  const branch = add(new THREE.CylinderGeometry(0.09, 0.13, 3.4, 6), M.trunk, 10.4, branchY, -34, world); branch.rotation.z = Math.PI / 2 - 0.12;
  const c = add(new THREE.SphereGeometry(1.5, 11, 8), M.pine, 9.4, y + 4.3, -34.4, world); c.scale.y = 0.85; crowns.push(c);
  const c2 = add(new THREE.SphereGeometry(0.95, 10, 7), M.bush, 12.8, branchY + 1.1, -35.4, world); crowns.push(c2);
}
// lighthouse (1909, high ground) + keeper ruin + solar panel
const lampMat = new THREE.MeshBasicMaterial({ color: '#ffe9a0' });
const beamPivot = new THREE.Group();
{
  const y = groundY(26, -50);
  const lh = new THREE.Group(); lh.position.set(26, y - 0.2, -50); world.add(lh);
  add(new THREE.CylinderGeometry(0.72, 1.05, 6.2, 12), mat('#f4f1ea'), 0, 3.1, 0, lh);
  add(new THREE.CylinderGeometry(1.02, 1.02, 0.32, 12), mat('#2c3e50'), 0, 6.35, 0, lh);
  const lamp = add(new THREE.CylinderGeometry(0.56, 0.56, 0.85, 10), lampMat, 0, 6.95, 0, lh, { cast: false }); lamp.userData.ndSkip = true;
  add(new THREE.ConeGeometry(0.85, 0.7, 10), mat('#2c3e50'), 0, 7.7, 0, lh);
  beamPivot.position.set(0, 6.95, 0); lh.add(beamPivot);
  const beam = add(new THREE.ConeGeometry(1.6, 15, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, beamPivot, { cast: false });
  beam.geometry.translate(0, -7.5, 0); beam.rotation.z = Math.PI / 2.15; beam.userData.ndSkip = true; beam.renderOrder = 2;
  const panel = add(box(1.5, 0.08, 1.0), mat('#24466e'), 1.9, 1.0, 1.2, lh); panel.rotation.x = -0.5;
  add(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), M.iron, 1.9, 0.5, 1.2, lh);
  const ruin = new THREE.Group(); ruin.position.set(-3.6, 0.1, 2.6); lh.add(ruin);
  add(tbox(2.6, 1.15, 0.25, 1), M.stone, 0, 0.58, -1.1, ruin); add(tbox(2.6, 0.8, 0.25, 1), M.stone, 0, 0.4, 1.1, ruin);
  add(tbox(0.25, 1.0, 2.4, 1), M.stone, -1.3, 0.5, 0, ruin); add(tbox(0.25, 0.65, 2.4, 1), M.stone, 1.3, 0.33, 0, ruin);
}
// signs at the rocky landing
{
  add(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), M.beam, -8.2, 0.8, -30.8, world); add(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), M.beam, -3.8, 0.8, -30.8, world);
  const nameBoard = labelPlane(5.4, 1.05); nameBoard.position.set(-6, 1.85, -30.8); world.add(nameBoard); nameBoard.userData.set('ILHA DA QUEIMADA GRANDE', '#2c3e50', '#ffffff', 54);
  add(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), M.beam, -2.6, 0.7, -29.9, world);
  const noLanding = labelPlane(2.0, 1.0); noLanding.position.set(-2.6, 1.65, -29.9); world.add(noLanding); noLanding.userData.set('NO LANDING', '#b8282b', '#ffffff', 72);
}
// research landing: slabs, cone-marked path, medical case, snake hook
{
  for (let i = 0; i < 6; i++) { const s = add(box(1.7, 0.3, 1.5), mat('#8f959e'), -7 + i * 0.95, 0.22, -30 + (i % 2) * 0.35, world); s.rotation.y = i * 0.14; }
  for (let i = 0; i < 5; i++) { const x = -6.6 + i * 0.55, z = -29.8 - i * 0.8; add(new THREE.ConeGeometry(0.2, 0.52, 8), mat('#e67e22'), x, 0.55, z, world); add(box(0.46, 0.06, 0.46), mat('#d35400'), x, 0.3, z, world); }
  const med = add(box(0.72, 0.46, 0.26), mat('#f4f1ea'), -4.5, 0.62, -30.2, world); med.rotation.y = 0.3;
  add(box(0.3, 0.1, 0.03), mat('#b8282b'), -4.42, 0.62, -30.05, world, { cast: false }); add(box(0.1, 0.3, 0.03), mat('#b8282b'), -4.42, 0.62, -30.05, world, { cast: false });
  const hook = add(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), M.iron, -5.3, 0.85, -30.8, world); hook.rotation.z = 0.5;
  const hookTip = add(new THREE.TorusGeometry(0.09, 0.025, 6, 10, Math.PI), M.iron, -4.95, 1.55, -30.8, world, { cast: false }); hookTip.rotation.z = -0.6;
}
// restriction buoys
const buoys = [];
for (let i = 0; i < 7; i++) {
  const b = new THREE.Group(); b.position.set(-18 + i * 6, 0, -20 + Math.sin(i * 1.2) * 1.2); world.add(b);
  add(new THREE.SphereGeometry(0.36, 10, 8), mat('#e67e22'), 0, 0.05, 0, b); add(new THREE.ConeGeometry(0.16, 0.4, 7), mat('#f4f1ea'), 0, 0.48, 0, b);
  buoys.push(b);
}
// tourist boat (stays offshore)
const boatG = new THREE.Group(); boatG.position.set(-3, 0, 2); world.add(boatG);
{
  add(tbox(6.4, 0.25, 3.0, 2), M.plank, 0, 0.35, 0, boatG, { cast: false });
  add(tbox(6.4, 0.65, 0.18, 2), mat('#b03a2e'), 0, 0.55, 1.45, boatG); add(tbox(6.4, 0.65, 0.18, 2), mat('#b03a2e'), 0, 0.55, -1.45, boatG);
  add(tbox(0.18, 0.65, 3.0, 2), mat('#b03a2e'), -3.15, 0.55, 0, boatG); add(tbox(0.18, 0.65, 3.0, 2), mat('#b03a2e'), 3.15, 0.55, 0, boatG);
  add(new THREE.CylinderGeometry(0.05, 0.07, 2.2, 6), M.beam, -2.6, 1.5, -0.6, boatG);
  add(box(0.5, 0.3, 0.05), mat('#e74c3c'), -2.85, 2.45, -0.6, boatG);
}
// Navy patrol boat
const patrolG = new THREE.Group(); world.add(patrolG);
const patrolLightMat = new THREE.MeshBasicMaterial({ color: '#ff5252' });
{
  add(box(5.4, 0.7, 1.9), mat('#5d6d7e'), 0, 0.35, 0, patrolG);
  const bow = add(new THREE.ConeGeometry(0.95, 1.4, 4), mat('#5d6d7e'), 3.2, 0.35, 0, patrolG); bow.rotation.z = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.72);
  add(box(1.8, 1.0, 1.5), mat('#f4f1ea'), -0.3, 1.2, 0, patrolG);
  add(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), M.iron, -0.3, 2.4, 0, patrolG);
  const pl = add(new THREE.SphereGeometry(0.16, 10, 8), patrolLightMat, -0.3, 3.25, 0, patrolG, { cast: false }); pl.userData.ndSkip = true;
}
// poacher dinghy
const dinghyG = new THREE.Group(); world.add(dinghyG);
{
  const hull = add(new THREE.CylinderGeometry(1.25, 1.05, 0.38, 12), mat('#2c3e50'), 0, 0.12, 0, dinghyG); hull.scale.set(1.45, 1, 0.85);
  add(box(2.2, 0.1, 1.1), mat('#3d5266'), 0, 0.32, 0, dinghyG, { cast: false });
}
// golden lanceheads (golden body, darker dorsal blotches, lance head)
const goldM = mat('#d9a441'), goldD = mat('#b07d2a'), blotchM = mat('#6e4f1d');
const makeSnake = (n = 9, sc = 1) => {
  const g = new THREE.Group(); world.add(g);
  const segs = [], blotches = [];
  for (let i = 0; i < n; i++) {
    const s = add(new THREE.SphereGeometry((0.17 - i * 0.008) * sc, 10, 8), i % 2 ? goldD : goldM, 0, 0, 0, g); s.scale.y = 0.72; segs.push(s);
    if (i % 2 === 0) { const b = add(new THREE.SphereGeometry(0.085 * sc, 7, 5), blotchM, 0, 0, 0, g, { cast: false }); b.scale.set(1.25, 0.4, 0.8); blotches.push(b); }
  }
  const head = new THREE.Group(); g.add(head);
  const hs = add(new THREE.SphereGeometry(0.18 * sc, 12, 8), goldM, 0, 0, 0, head); hs.scale.set(1.5, 0.72, 0.95);
  const snout = add(new THREE.ConeGeometry(0.1, 0.22, 7), goldM, 0.3, -0.02, 0, head, { cast: false }); snout.rotation.z = -Math.PI / 2;
  add(new THREE.SphereGeometry(0.04, 6, 5), mat('#1a1a1a'), 0.1, 0.06, 0.1, head, { cast: false });
  add(new THREE.SphereGeometry(0.04, 6, 5), mat('#1a1a1a'), 0.1, 0.06, -0.1, head, { cast: false });
  const tongue = add(box(0.3, 0.025, 0.045), mat('#e74c3c'), 0.48, -0.03, 0, head, { cast: false });
  return { g, segs, blotches, head, tongue };
};
const heroSnake = makeSnake(9, 1.55), shoreSnake = makeSnake(10, 1.25), forestSnake = makeSnake(8);
const shoreHeadX = (f) => {
  const K = [[0, 4], [118, 2.2], [142, 2.2], [400, 9], [700, -1], [800, -1], [885, -7.5], [1000, -12], [1061, 4]];
  for (let i = 0; i < K.length - 1; i++) if (f <= K[i + 1][0]) { const t = smooth((f - K[i][0]) / (K[i + 1][0] - K[i][0])); return K[i][1] + (K[i + 1][1] - K[i][1]) * t; }
  return 4;
};
const placeSnake = (sn, headFn, f, raise = 0, tongueOn = false) => {
  const hp = headFn(f);
  sn.head.position.set(hp[0], hp[1] + raise * 0.5, hp[2]);
  const hp2 = headFn(Math.min(TOTAL - 1, f + 3));
  sn.head.rotation.y = Math.atan2(-(hp2[2] - hp[2]), hp2[0] - hp[0] + 0.0001);
  sn.head.rotation.z = raise * 0.35;
  sn.tongue.visible = tongueOn && (f % 24) < 7;
  sn.segs.forEach((s, i) => {
    const p = headFn(Math.max(0, f - (i + 1) * 3));
    s.position.set(p[0], p[1] + raise * Math.max(0, 0.28 - i * 0.07), p[2]);
    if (sn.blotches[i >> 1] && i % 2 === 0) sn.blotches[i >> 1].position.set(p[0], p[1] + 0.1 + raise * Math.max(0, 0.28 - i * 0.07), p[2]);
  });
};
// birds
const makeBird = (col) => {
  const g = new THREE.Group(); world.add(g);
  const body = add(new THREE.SphereGeometry(0.17, 10, 8), mat(col), 0, 0, 0, g); body.scale.set(1.4, 0.85, 0.85);
  add(new THREE.SphereGeometry(0.11, 8, 6), mat('#dcebf8'), 0.24, 0.06, 0, g);
  const beak = add(new THREE.ConeGeometry(0.05, 0.16, 5), mat('#f39c12'), 0.38, 0.04, 0, g); beak.rotation.z = -Math.PI / 2;
  const wl = add(box(0.34, 0.03, 0.22), mat('#2e86c1'), -0.02, 0.08, 0.2, g); wl.geometry.translate(0, 0, 0.11);
  const wr = add(box(0.34, 0.03, 0.22), mat('#2e86c1'), -0.02, 0.08, -0.2, g); wr.geometry.translate(0, 0, -0.11);
  return { g, wl, wr };
};
const heroBird = makeBird('#5fa8bf'), ambBird1 = makeBird('#7fb6c9'), ambBird2 = makeBird('#5fa8bf');
// clouds: painted billboards, drifting (loop-safe)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 10; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.userData.x0 = m.position.x; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

function worldState(W, f) {
  const ph = PH(f);
  foam.forEach((w, i) => { w.position.x = w.userData.x0 + Math.sin(ph * 8 + i * 1.7) * 0.4; w.position.y = 0.0 + Math.sin(ph * 10 + i) * 0.03; });
  crowns.forEach((c, i) => { c.rotation.z = Math.sin(ph * 3 + i * 1.3) * 0.025; });
  tufts.forEach((t, i) => { t.rotation.z = Math.sin(ph * 4 + i * 0.9) * 0.08; });
  buoys.forEach((b, i) => { b.position.y = Math.sin(ph * 6 + i * 1.1) * 0.09; b.rotation.z = Math.sin(ph * 6 + i) * 0.06; });
  beamPivot.rotation.y = ph * 2;
  lampMat.color.setHex(Math.sin(ph * 12) > 0.55 ? 0xfff6c8 : 0xffe9a0);
  boatG.position.y = W.boatY; boatG.rotation.z = W.boatRoll; boatG.rotation.y = W.touristYaw;
  patrolG.position.set(W.patrol.x, Math.sin(ph * 6 + 2.1) * 0.05, W.patrol.z); patrolG.rotation.y = W.patrolYaw; patrolG.rotation.z = Math.sin(ph * 6 + 2.8) * 0.008;
  patrolLightMat.color.setHex(Math.sin(ph * 24) > 0 ? 0xff5252 : 0x4a7dff);
  dinghyG.position.set(W.dinghy.x, W.dinghy.y, W.dinghy.z); dinghyG.rotation.y = 0.5; dinghyG.rotation.z = Math.sin(ph * 6 + 1.9) * 0.012;
  // hero snake: coiled on the branch, tracks and strikes the bird
  {
    const cx = 10.4, cy = branchY + 0.12, cz = -34;
    heroSnake.segs.forEach((s, i) => {
      const a = i * 0.85 + 0.6;
      s.position.set(cx + Math.cos(a) * 0.58, cy + i * 0.016, cz + Math.sin(a) * 0.4);
      if (heroSnake.blotches[i >> 1] && i % 2 === 0) heroSnake.blotches[i >> 1].position.set(s.position.x, s.position.y + 0.1, s.position.z);
    });
    const trackSway = W.heroTrack ? Math.sin(ph * 30) * 0.06 : 0;
    heroSnake.head.position.set(cx + 0.3 - W.heroStrike * 0.62 - W.heroRecoil * 0.1, cy + 0.42 + W.heroStrike * 0.24, cz + trackSway);
    heroSnake.head.rotation.y = Math.PI + trackSway * 2; heroSnake.head.rotation.z = -W.heroStrike * 0.2;
    heroSnake.tongue.visible = (W.heroTrack > 0 || (f >= 400 && f < 520)) && (f % 24) < 7;
  }
  placeSnake(shoreSnake, (ff) => { const x = shoreHeadX(ff); return [x, 0.42, -29.6 + Math.sin(x * 0.8) * 0.3]; }, f, W.shoreRaise, f < 160 || (f >= 800 && f < 900));
  placeSnake(forestSnake, (ff) => { const a = PH(ff) * 2; const x = -16 + Math.cos(a) * 3.2, z = -40 + Math.sin(a) * 2.2; return [x, groundY(x, z) + 0.22, z]; }, f, 0, false);
  // birds
  heroBird.g.visible = W.bird.vis > 0;
  heroBird.g.position.set(W.bird.x, W.bird.y, W.bird.z);
  heroBird.g.rotation.y = f >= 575 && f < 880 ? 0 : 0.5;
  const flapH = Math.sin(ph * 42) * 0.6 * W.bird.flap; heroBird.wl.rotation.x = flapH; heroBird.wr.rotation.x = -flapH;
  for (const [b, r, hgt, cyc, off] of [[ambBird1, 34, 17, 2, 0], [ambBird2, 26, 14, 3, 2.1]]) {
    const a = ph * cyc + off;
    b.g.position.set(Math.cos(a) * r, hgt + Math.sin(ph * 5 + off) * 0.8, -48 + Math.sin(a) * r * 0.55);
    b.g.rotation.y = -a;
    const fl = Math.sin(ph * 36 + off * 3) * 0.5; b.wl.rotation.x = fl; b.wr.rotation.x = -fl;
  }
  clouds.forEach((c, i) => { c.position.x = c.userData.x0 + Math.sin(ph + i) * 18; });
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
    if (a.blob !== false) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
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
