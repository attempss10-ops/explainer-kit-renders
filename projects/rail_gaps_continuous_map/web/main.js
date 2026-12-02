import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt, PHASE } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 6000);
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
const sky = new THREE.Mesh(new THREE.SphereGeometry(3500, 32, 16), new THREE.ShaderMaterial({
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
sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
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


// ===== environment: two-track railway (own builds) =====
const env = new THREE.Group(); world.add(env);
{
  // Real landscape first: terrain runs far beyond every camera framing in all directions.
  const groundTex = P.tex(P.grass(6), 150, 150); groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const g = add(new THREE.PlaneGeometry(14000, 14000), toon({ map: groundTex }), 0, -0.06, -900, env, { cast: false }); g.rotation.x = -Math.PI / 2; g.receiveShadow = true;
  const balM = texM(P.stone(4), 1, 1, '#d8cdb8');
  add(tbox(8.6, 0.22, 865, 3), balM, 0, 0.09, -112.5, env, { cast: false }); // near ballast z +320..-545
  add(tbox(8.6, 0.22, 1323, 3), balM, 0, 0.09, -1238.5, env, { cast: false }); // far ballast z -577..-1900
  const hillSpots = [[-42, -130, 16], [40, -140, 18], [-90, -420, 34], [95, -520, 40], [-130, -800, 55], [140, -950, 62], [-180, -1250, 80], [190, -1450, 90], [-260, -1750, 120], [270, -1900, 130], [-70, 180, 26], [80, 240, 30]];
  for (const [x, z, s] of hillSpots) { const h = add(new THREE.SphereGeometry(s, 18, 10), s > 70 ? M.mount : M.hillFar, x, -s * 0.62, z, env, { cast: false }); h.scale.y = 0.5; }
}
const trees = [];
for (let i = 0; i < 95; i++) {
  const z = 240 - i * 24;
  if (z < -530 && z > -590) continue; // keep the river clear
  const side = i % 2 ? 1 : -1, t = new THREE.Group();
  t.position.set(side * (13 + (i % 5) * 4), 0, z);
  add(new THREE.CylinderGeometry(0.14, 0.2, 1.6, 7), M.trunk, 0, 0.8, 0, t);
  const s = 0.9 + (i % 4) * 0.18;
  const c = add(new THREE.SphereGeometry(1.35 * s, 12, 8), M.pine, 0, 2.7 * s, 0, t); c.scale.y = 0.9; t.userData.crown = c;
  env.add(t); trees.push(t);
}
// station hut + signal (hut moved back-left so it never hides the GAP label)
{
  const hut = new THREE.Group(); hut.position.set(-9.5, 0, -34); env.add(hut);
  add(tbox(2.6, 1.9, 2.2, 1.5), M.plaster, 0, 0.95, 0, hut);
  const rf = add(tbox(3.0, 0.18, 2.6, 1), M.roof, 0, 2.0, 0, hut); rf.rotation.z = 0.06;
  add(box(0.6, 1.1, 0.06), M.door, 0.4, 0.55, 1.12, hut);
  add(box(0.7, 0.6, 0.06), M.window, -0.6, 1.2, 1.12, hut);
  add(box(0.34, 0.8, 0.34), M.stone, 0.85, 2.3, -0.4, hut);
  add(tbox(3.4, 0.14, 1.1, 1), M.plank, 0, 0.07, 1.9, hut);
  add(box(0.55, 0.55, 0.55), M.wood, -1.7, 0.28, 1.6, hut);
  add(box(0.45, 0.45, 0.45), M.beam, -1.7, 0.78, 1.6, hut);
  add(new THREE.CylinderGeometry(0.26, 0.3, 0.7, 10), M.beamDark, 1.7, 0.35, 1.7, hut);
}
// ---- bespoke density: ballast stones, grass tufts, rocks, cracks, poles, tower ----
{
  const rr = P.rng(4242);
  const stoneM = mat('#aaa69c'), stoneM2 = mat('#918c81');
  for (let i = 0; i < 420; i++) {
    const s = 0.05 + rr() * 0.11;
    const st = add(new THREE.DodecahedronGeometry(s, 0), rr() > 0.5 ? stoneM : stoneM2, (rr() - 0.5) * 8.2, 0.2, 300 - rr() * 2200, env, { cast: false });
    st.rotation.set(rr() * 3, rr() * 3, rr() * 3);
  }
  const tuftM = mat('#4e7d2e'), tuftM2 = mat('#6da344');
  for (let i = 0; i < 260; i++) {
    const side = rr() > 0.5 ? 1 : -1;
    const t = add(new THREE.ConeGeometry(0.16 + rr() * 0.14, 0.4 + rr() * 0.35, 6), rr() > 0.5 ? tuftM : tuftM2, side * (4.6 + rr() * 9), 0.18, 300 - rr() * 2200, env, { cast: false });
    t.rotation.z = (rr() - 0.5) * 0.3;
  }
  for (let i = 0; i < 70; i++) {
    const side = rr() > 0.5 ? 1 : -1, s = 0.25 + rr() * 0.7;
    const rk = add(new THREE.DodecahedronGeometry(s, 0), stoneM2, side * (5.5 + rr() * 14), s * 0.4, 300 - rr() * 2200, env);
    rk.rotation.set(rr() * 3, rr() * 3, 0); rk.scale.y = 0.65;
  }
  const crackM = mat('#3a2f22');
  for (let i = 0; i < 70; i++) {
    const side = rr() > 0.5 ? 1 : -1;
    const cr = add(box(0.05, 0.015, 0.7 + rr() * 1.6), crackM, side * (4.8 + rr() * 10), 0.02, 300 - rr() * 2200, env, { cast: false });
    cr.rotation.y = rr() * 3.1;
  }
  for (let i = 0; i < 95; i++) { // bushes
    const z = 220 - i * 24; if (z < -530 && z > -590) continue;
    const side = i % 2 ? 1 : -1;
    const b = add(new THREE.SphereGeometry(0.55 + (i % 3) * 0.16, 9, 7), i % 3 ? M.bush : tuftM, side * (6.2 + (i % 4) * 1.4), 0.42, z, env);
    b.scale.y = 0.72;
  }
  for (let i = 0; i < 90; i++) { // telegraph poles, left side
    const z = 240 - i * 24; if (z < -530 && z > -590) continue;
    const p = new THREE.Group(); p.position.set(-6.4, 0, z); env.add(p);
    add(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 7), M.beamDark, 0, 2.3, 0, p);
    add(box(1.5, 0.1, 0.1), M.beamDark, 0, 4.25, 0, p);
    add(box(1.1, 0.09, 0.09), M.beamDark, 0, 3.85, 0, p);
  }
  for (let i = 0; i < 230; i++) { const z = 300 - i * 9.5; if (z < -535 && z > -585) continue; add(box(0.12, 0.85, 0.12), M.wood, 5.6, 0.42, z, env); } // fence posts right
  add(box(0.06, 0.1, 865), M.wood, 5.6, 0.68, -112.5, env, { cast: false });
  add(box(0.06, 0.1, 1323), M.wood, 5.6, 0.68, -1238.5, env, { cast: false });
  const wt = new THREE.Group(); wt.position.set(13, 0, -300); env.add(wt); // water tower
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(box(0.22, 5.4, 0.22), M.beamDark, lx, 2.7, lz, wt);
  add(new THREE.CylinderGeometry(1.7, 1.7, 2.0, 12), M.beam, 0, 6.3, 0, wt);
  add(new THREE.ConeGeometry(2.0, 1.1, 12), M.roof, 0, 7.85, 0, wt);
  // distant peaks removed in pass 2 (read as white pyramids through fog)
}
const sigLight = (() => {
  const g = new THREE.Group(); g.position.set(4.6, 0, -8); env.add(g);
  add(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8), M.iron, 0, 1.7, 0, g);
  add(box(0.42, 0.95, 0.3), mat('#22303f'), 0, 3.5, 0, g);
  const lamp = add(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff5544' }), 0, 3.72, 0.18, g, { cast: false });
  lamp.userData.ndSkip = true;
  return lamp;
})();
// Double-track bridge (re-hook visual): the line crosses the river and continues into the distance.
const bridge = new THREE.Group(); bridge.position.set(0, 0, -560); bridge.rotation.y = Math.PI / 2; env.add(bridge);
{
  for (const sx of [-14, 14]) for (const sz of [-3, 3]) add(tbox(1.6, 9, 1.6, 2), M.stone, sx, 4.5, sz, bridge);
  add(tbox(34, 0.7, 8.6, 3), M.beam, 0, 9.2, 0, bridge);
  add(tbox(34, 0.5, 0.3, 3), M.beamDark, 0, 10.3, 4.0, bridge);
  add(tbox(34, 0.5, 0.3, 3), M.beamDark, 0, 10.3, -4.0, bridge);
  for (let i = 0; i < 7; i++) add(box(0.35, 2.2, 7.6), M.beamDark, -12 + i * 4, 8.0, 0, bridge);
  // deck expansion joint: two slabs with a visible clearance + finger plates, carrying both tracks
  const slabM = texM(P.stone(4), 4, 1, '#9aa0a4');
  add(tbox(16.7, 0.35, 8.6, 2), slabM, -8.55, 9.75, 0, bridge);
  window.__bridgeSlabR = add(tbox(16.7, 0.35, 8.6, 2), slabM, 8.55, 9.75, 0, bridge);
  for (const tz of [-1.7, 1.7]) {
    for (let i = 0; i < 5; i++) add(box(0.5, 0.08, 0.3), M.iron, -0.05, 9.96, tz - 0.6 + i * 0.3, bridge);
    for (const off of [-0.38, 0.38]) for (const sx of [-8.55, 8.55]) {
      add(box(16.7, 0.16, 0.11), M.iron, sx, 10.05, tz + off, bridge, { cast: false });
      add(box(16.7, 0.05, 0.16), M.iron, sx, 10.15, tz + off, bridge, { cast: false });
    }
    for (let i = 0; i < 17; i++) add(box(0.42, 0.1, 1.7), M.wood, -16 + i * 2, 9.95, tz, bridge, { cast: false });
  }
}
// Approach embankments: stepped earthworks carrying the line up to the deck and down the far bank.
{
  const embM = texM(P.dirt(7), 2, 10, '#b7a27e');
  const topY = (z) => (z >= -543 ? 0.24 + (9.95 - 0.24) * ((-430 - z) / 113) : 9.95 - (9.95 - 0.24) * ((-577 - z) / 123));
  for (let z = -432; z >= -542; z -= 5.65) { const h = Math.max(topY(z) - 0.1, 0.2); add(tbox(10.5, h, 5.8, 4), embM, 0, h / 2 - 0.06, z, env, { cast: false }); }
  for (let z = -579; z >= -699; z -= 6.15) { const h = Math.max(topY(z) - 0.1, 0.2); add(tbox(10.5, h, 6.3, 4), embM, 0, h / 2 - 0.06, z, env, { cast: false }); }
  const stripN = add(tbox(8.6, 0.18, 116, 3), texM(P.stone(4), 1, 1, '#d8cdb8'), 0, topY(-486) + 0.02, -486, env, { cast: false }); stripN.rotation.x = Math.atan2(9.71, 113);
  const stripF = add(tbox(8.6, 0.18, 126, 3), texM(P.stone(4), 1, 1, '#d8cdb8'), 0, topY(-638) + 0.02, -638, env, { cast: false }); stripF.rotation.x = -Math.atan2(9.71, 123);
}

{ const river = add(new THREE.PlaneGeometry(2400, 34), mat('#4fa8bf'), 0, 0.0, -560, env, { cast: false }); river.rotation.x = -Math.PI / 2; add(tbox(2400, 0.5, 3, 3), M.stone, 0, 0.25, -542, env, { cast: false }); add(tbox(2400, 0.5, 3, 3), M.stone, 0, 0.25, -578, env, { cast: false }); }
// ===== tracks =====
const railM = mat('#bcc5d1'), railTopM = toon({ color: '#f4f8fd', emissive: '#66727f' }), sleeperM = mat('#9c7550');
const LX = -1.7, RX = 1.7, GAUGE = 0.38;
function sleepers(x, parent) {
  const list = [];
  for (let z = 320; z >= -430; z -= 1.0) {
    const s = add(box(1.7, 0.12, 0.42), sleeperM, x, 0.24, z, parent, { cast: false }); list.push(s);
    if (z > -40 || (z < -200 && z > -240) || (z < -370 && z > -410)) for (const off of [-GAUGE, GAUGE]) { // baseplates + bolts near hero zones
      add(box(0.3, 0.04, 0.34), M.iron, x + off, 0.32, z, parent, { cast: false });
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 6), M.bronze, x + off - 0.1, 0.36, z - 0.1, parent, { cast: false });
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 6), M.bronze, x + off + 0.1, 0.36, z + 0.1, parent, { cast: false });
    }
  }
  return list;
}
// left: jointed track, segments with a hero joint at z=-2
const leftSegs = []; // {mesh, z0, len, side:-1 near side grows toward joint}
{
  sleepers(LX, env);
  const joints = [-20, -120, -220, -320, -420];
  for (const off of [-GAUGE, GAUGE]) {
    let zTop = 320;
    for (const j of [...joints, -430]) {
      const len = zTop - j - 0.42;
      const m = add(box(0.11, 0.16, len), railM, LX + off, 0.38, j + 0.42 + len / 2, env, { cast: false });
      add(box(0.16, 0.05, len), railTopM, 0, 0.10, 0, m, { cast: false }); // local: rail-top strip on the rail body
      leftSegs.push({ m, zc: j + 0.42 + len / 2, len, joint: j });
      zTop = j;
    }
  }
}
// right: continuous track built from short segments so it can buckle
const rightSegs = [];
{
  const sl = sleepers(RX, env);
  for (const off of [-GAUGE, GAUGE]) {
    for (let z = 320; z >= -430; z -= 3.0) {
      const m = add(box(0.11, 0.16, 3.02), railM, RX + off, 0.38, z - 1.5, env, { cast: false });
      add(box(0.16, 0.05, 3.02), railTopM, 0, 0.10, 0, m, { cast: false }); // local: rail-top strip on the rail body
      rightSegs.push({ m, z0: z - 1.5, off });
    }
  }
  rightSegs.sleepers = sl;
}
// Track extensions: approaches climb to the bridge deck and the line continues far beyond it.
{
  const sleeperY = (z) => {
    if (z >= -430) return 0.24;
    if (z >= -543) return 0.24 + (9.95 - 0.24) * ((-430 - z) / 113);
    if (z >= -700) return 9.95 - (9.95 - 0.24) * ((-577 - z) / 123);
    return 0.24;
  };
  const slopeRot = (z) => (z >= -430 || z < -700 ? 0 : (z >= -543 ? Math.atan2(9.71, 113) : -Math.atan2(9.71, 123)));
  for (const tx of [LX, RX]) {
    for (let z = -431; z >= -542; z -= 1.5) { const s = add(box(1.7, 0.12, 0.42), sleeperM, tx, sleeperY(z), z, env, { cast: false }); s.rotation.x = slopeRot(z); }
    for (let z = -578; z >= -1900; z -= 2.2) { const s = add(box(1.7, 0.12, 0.42), sleeperM, tx, sleeperY(z), z, env, { cast: false }); s.rotation.x = slopeRot(z); }
    for (const off of [-GAUGE, GAUGE]) {
      const railSeg = (z0, z1) => {
        const len = Math.abs(z1 - z0), zc = (z0 + z1) / 2, yc = sleeperY(zc) + 0.14;
        const m = add(box(0.11, 0.16, len + 0.05), railM, tx + off, yc, zc, env, { cast: false });
        m.rotation.x = slopeRot(zc);
        add(box(0.16, 0.05, len + 0.05), railTopM, 0, 0.10, 0, m, { cast: false });
      };
      for (let z = -430; z > -543; z -= 11.3) railSeg(z, Math.max(z - 11.3, -543));
      for (let z = -577; z > -700; z -= 12.3) railSeg(z, Math.max(z - 12.3, -700));
      for (let z = -700; z > -1900; z -= 100) railSeg(z, Math.max(z - 100, -1900));
    }
  }
}
const buckleOff = (z, amt) => amt * 0.95 * Math.exp(-((z + 390) ** 2) / 180) * Math.sin((z + 390) * 0.16);
// hero joint ring + push arrows + sun-kink label
const gapRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 28), new THREE.MeshBasicMaterial({ color: '#ffd93b', transparent: true, opacity: 0, depthWrite: false }));
gapRing.position.set(LX, 0.55, -220); gapRing.rotation.x = Math.PI / 2.4; gapRing.userData.ndSkip = true; env.add(gapRing);
const pushArrows = [];
for (const s of [-1, 1]) {
  const g = new THREE.Group(); g.position.set(LX, 0.95, -220 + s * 1.6); env.add(g);
  const shaft = add(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 8), new THREE.MeshBasicMaterial({ color: '#ff7b3b' }), 0, 0, 0, g, { cast: false });
  shaft.rotation.x = Math.PI / 2;
  const head = add(new THREE.ConeGeometry(0.2, 0.45, 10), new THREE.MeshBasicMaterial({ color: '#ff7b3b' }), 0, 0, -s * 0.6, g, { cast: false });
  head.rotation.x = s > 0 ? -Math.PI / 2 : Math.PI / 2;
  g.userData.ndSkip = true; g.traverse((o) => { o.userData.ndSkip = true; });
  g.visible = false; pushArrows.push(g);
}
const kinkLab = labelPlane(3.1, 1.0); kinkLab.position.set(RX + 0.3, 3.1, -390); kinkLab.userData.set('SUN KINK', '#e74c3c', '#ffffff', 240); kinkLab.visible = false; env.add(kinkLab);
const gapLab = labelPlane(1.35, 0.5); gapLab.position.set(LX + 0.55, 2.7, -20); gapLab.userData.set('GAP', '#2c3e50', '#ffd93b', 260); gapLab.visible = false; env.add(gapLab);
const gapLeader = add(box(0.035, 1.8, 0.035), new THREE.MeshBasicMaterial({ color: '#ffd93b' }), LX + 0.55, 1.55, -20, env, { cast: false });
gapLeader.userData.ndSkip = true; gapLeader.visible = false;
// heat shimmer waves above rails
const heatWaves = [];
for (let i = 0; i < 6; i++) {
  const w = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.035, 6, 24), new THREE.MeshBasicMaterial({ color: '#ffb46c', transparent: true, opacity: 0, depthWrite: false }));
  w.rotation.x = Math.PI / 2; w.userData.ndSkip = true; env.add(w); heatWaves.push(w);
}
// sun disc
const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffd93b', fog: false }));
sunDisc.userData.ndSkip = true; sunDisc.userData.sky = true; scene.add(sunDisc);

// ===== train =====
const train = new THREE.Group(); world.add(train);
const trainWheels = [];
{
  const bodyM = mat('#e2574c'), cabM = mat('#3d5a74'), wagM = mat('#3a7bd5'), wag2M = mat('#f39c12');
  const loco = new THREE.Group(); train.add(loco);
  add(tbox(1.5, 0.9, 3.4, 1.2), bodyM, 0, 1.05, 0, loco);
  add(tbox(1.4, 1.0, 1.1, 1), cabM, 0, 1.95, -1.05, loco);
  add(box(1.1, 0.5, 0.06), M.window, 0, 2.1, -0.48, loco);
  add(new THREE.CylinderGeometry(0.16, 0.22, 0.7, 10), cabM, 0, 1.85, 1.2, loco);
  add(box(1.3, 0.35, 0.5), cabM, 0, 0.62, 1.75, loco);
  for (const [wz, wm] of [[-3.6, wagM], [-6.4, wag2M]]) {
    const w = new THREE.Group(); w.position.z = wz; train.add(w);
    add(tbox(1.45, 1.1, 2.4, 1.2), wm, 0, 1.15, 0, w);
    add(box(1.2, 0.4, 0.06), M.window, 0, 1.35, 1.22, w);
  }
  for (const gz of [1.2, -0.2, -1.4, -3.6, -6.4]) for (const sx of [-0.42, 0.42]) {
    const wh = add(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14), toon({ color: '#565d66', emissive: '#23282e' }), sx, 0.3, gz, train);
    wh.rotation.z = Math.PI / 2; trainWheels.push(wh);
  }
}
const train2 = train.clone(true); train2.rotation.y = Math.PI; train2.position.set(RX, 0.505, -358.8); world.add(train2);
const smoke = [];
for (let i = 0; i < 7; i++) {
  const p = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#eef3f8', transparent: true, opacity: 0, depthWrite: false }));
  p.userData.ndSkip = true; world.add(p); smoke.push(p);
}
const dust = [];
for (let i = 0; i < 8; i++) {
  const p = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#cbb98f', transparent: true, opacity: 0, depthWrite: false }));
  p.userData.ndSkip = true; world.add(p); dust.push(p);
}
const trainBlob = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 11), new THREE.MeshBasicMaterial({ color: '#14100c', transparent: true, opacity: 0.32, depthWrite: false }));
trainBlob.rotation.x = -Math.PI / 2; trainBlob.position.y = 0.23; trainBlob.userData.ndSkip = true; trainBlob.renderOrder = 1; world.add(trainBlob);
const train2Blob = trainBlob.clone(); train2Blob.position.set(RX, 0.23, -356.4); world.add(train2Blob);
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 6; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    for (let k = 0; k < 5; k++) pen.poly(T.blobPts(150 + k * 80, 200 + (k % 2) * 30, { a: 95, b: 55, seed: i * 7 + k, noise: 0.1 }), '#ffffff', 0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.userData.x0 = m.position.x; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

function worldState(S, f) {
  trees.forEach((t, i) => { t.userData.crown.rotation.z = Math.sin(f * 0.04 + i * 1.3) * 0.03; });
  sigLight.material.color.set((f % 60) < 30 ? '#ff5544' : '#7a2018');
  // left gaps close: segments grow toward their joint
  const gc = S.gapClose || 0;
  for (const s of leftSegs) {
    const grow = gc * 0.38;
    s.m.scale.z = (s.len + grow) / s.len;
    s.m.position.z = s.zc - grow / 2;
  }
  // right track buckles
  const bk = S.buckle || 0;
  for (const s of rightSegs) { s.m.position.x = RX + s.off + buckleOff(s.z0, bk); s.m.rotation.y = 0.3 * (-buckleOff(s.z0 + 1, bk) + buckleOff(s.z0 - 1, bk)); }
  rightSegs.sleepers.forEach((s) => { s.position.x = RX + buckleOff(s.position.z, bk); s.rotation.y = 0.3 * (-buckleOff(s.position.z + 1, bk) + buckleOff(s.position.z - 1, bk)); });
  gapRing.material.opacity = (S.gapRing || 0) * (0.75 + 0.25 * Math.sin(f * 0.25));
  gapRing.visible = false;
  gapLab.visible = false; gapLeader.visible = false;
  pushArrows.forEach((g) => { g.visible = false; });
  kinkLab.visible = false;
  heatWaves.forEach((w, i) => {
    const t = ((f % 40) / 40 + i / 6) % 1;
    w.position.set(i % 2 ? RX : LX, 0.7 + t * 1.6, -220 - (i % 3) * 8);
    w.scale.setScalar(0.6 + t * 1.2);
    w.material.opacity = (S.heat || 0) * (1 - t) * 0.8; w.visible = w.material.opacity > 0.03;
  });
  sunDisc.position.set(26, 10 + (S.sunY || 0) * 22, S.sunZ ?? -160);
  sunDisc.scale.setScalar(1 + (S.heat || 0) * 0.25);
  // train
  train.position.set(LX, 0.505, S.trainZ ?? -70);
  train.rotation.y = Math.PI;
  train2.position.set(RX, 0.505, S.train2Z ?? -358.8);
  const spd = S.trainSpd || 0;
  trainWheels.forEach((w) => { w.rotation.x = (S.trainZ || 0) / 0.3; }); // wheel radius 0.3: rotation proportional to distance
  trainBlob.position.x = train.position.x; trainBlob.position.z = train.position.z + 2.4;
  dust.forEach((p, i) => {
    const t = (f * 0.03 + i / 8) % 1;
    p.position.set(train.position.x + (i % 2 ? 0.55 : -0.55), 0.35 + t * 0.5, train.position.z + t * 5 + (i % 3));
    p.scale.setScalar(0.18 + t * 0.5);
    p.material.opacity = spd > 0.02 ? (1 - t) * 0.5 : 0; p.visible = p.material.opacity > 0.03;
  });
  train.position.y = 0.505 + (S.click || 0) * 0.012 * Math.abs(Math.sin(f * 0.9));
  smoke.forEach((p, i) => {
    const t = (f * 0.02 + i / 7) % 1;
    p.position.set(train.position.x + Math.sin(f * 0.1 + i * 2) * 0.15, 2.6 + t * 2.2, train.position.z - 1.2 + t * 1.5);
    p.scale.setScalar(0.22 + t * 0.7);
    p.material.opacity = spd > 0.02 ? (1 - t) * 0.75 : 0; p.visible = p.material.opacity > 0.03;
  });
  clouds.forEach((c, i) => { c.position.x = c.userData.x0 + Math.sin(f * 0.002 + i) * 18; });
  if (window.__bridgeSlabR) window.__bridgeSlabR.position.x = 8.1 - (S.bridgeShift || 0) * 0.18;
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
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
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
    return e * (1. - smoothstep(28., 85., d)); // ink fades early with distance: far track/ground never merges into a dark band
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
  // Snap the shadow focus to a coarse world grid so shadows never swim/shimmer as the camera travels.
  const snapped = new THREE.Vector3(Math.round(focus.x / 16) * 16, 0, Math.round(focus.z / 16) * 16);
  sun.position.copy(snapped).addScaledVector(tmpV, 420); sun.target.position.copy(snapped);
  const ext = L.shadowExt || 500, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 1100; sc.updateProjectionMatrix();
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
