import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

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

// ---------- world: one South China Sea water map ----------
const DECK = 0;
const world = new THREE.Group(); scene.add(world);
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#2f6f8f') }, shal: { value: new THREE.Color('#5fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
const waterMat = new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waterU }, fog: true,
  vertexShader: `#include <fog_pars_vertex>
    varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `#include <fog_pars_fragment>
    uniform float t; uniform vec3 deep, shal, glint; varying vec3 vW;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){ vec2 p = vW.xz*vec2(.35,.12) + vec2(0., -t*.25);
      float n = noise(p) * .6 + noise(p*2.3 + 7.) * .4; float edge = smoothstep(10., 17., abs(vW.x));
      vec3 c = mix(deep, shal, .35 + .4*n + .4*edge);
      float streak = smoothstep(.72, .78, noise(vW.xz*vec2(.8,.09) + vec2(0., -t*.6))) * (1.-edge*.5);
      c = mix(c, glint, streak*.75);
      gl_FragColor = vec4(c,1.);
      #include <fog_fragment>
    }`,
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 2300), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = 0;
water.userData.nd = waterNd; water.receiveShadow = false; world.add(water);
// banks: flat top at DECK, slope to the water
water.scale.set(14, 1, 1); water.position.set(130, 0, -40);

// shoreline land strip behind (z < -13), bright to horizon
const land = add(tbox(900, 1.2, 90, 4), M.grass, 130, 0.55, -58, world, { cast: false });
const shoreSand = add(tbox(900, 0.5, 6, 3), texM(P.dirt(7), 30, 2), 130, 0.9, -12.5, world, { cast: false });
// jetty at shore station
const jetty = add(tbox(16, 0.3, 5, 1), M.plank, 135, 1.1, 0.5, world);
for (const px of [129, 135, 141]) add(new THREE.CylinderGeometry(0.18, 0.18, 1.4, 6), M.wood, px, 0.6, 2.4, world);
// negotiation table on jetty
const table = new THREE.Group(); table.position.set(135, 1.25, -0.4); world.add(table);
add(tbox(2.6, 0.12, 1.1, 1), M.wood, 0, 0.78, 0, table);
for (const [lx, lz] of [[-1.1, -0.4], [1.1, -0.4], [-1.1, 0.4], [1.1, 0.4]]) add(box(0.12, 0.78, 0.12), M.door, lx, 0.39, lz, table);
const paperMesh = add(new THREE.PlaneGeometry(0.5, 0.7), toon({ color: '#f4ecd8', side: THREE.DoubleSide }), 135, 2.12, -0.4, world);
paperMesh.rotation.x = -Math.PI / 2; paperMesh.visible = false;
// kept chest beside table
const keepChest = new THREE.Group(); keepChest.position.set(137.6, 1.25, 1.2); world.add(keepChest);
add(tbox(1.1, 0.55, 0.7, 1), M.wood, 0, 0.28, 0, keepChest);
add(tbox(1.14, 0.18, 0.74, 1), M.door, 0, 0.64, 0, keepChest);

// harbour buildings + trees along shore (ambient dressing, extends past frames)
const rh = P.rng(31);
for (let i = 0; i < 46; i++) {
  const x = -120 + i * 12 + rh() * 6, z = -22 - rh() * 16, w = 4 + rh() * 3, h = 2.6 + rh() * 2.4;
  const g = new THREE.Group(); g.position.set(x, 1.15, z); world.add(g);
  add(tbox(w, h, 3.4, 2), i % 3 ? M.plaster : M.plaster2, 0, h / 2, 0, g);
  const rf = add(new THREE.ConeGeometry(w * 0.75, 1.5, 4), M.roof, 0, h + 0.7, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.7;
  add(box(0.7, 1.1, 0.1), M.door, (rh() - 0.5) * w * 0.5, 0.55, 1.72, g);
}
for (let i = 0; i < 60; i++) {
  const x = -140 + rh() * 560, z = -18 - rh() * 30;
  const g = new THREE.Group(); g.position.set(x, 1.15, z); world.add(g);
  add(new THREE.CylinderGeometry(0.16, 0.24, 2.2, 6), M.trunk, 0, 1.1, 0, g);
  const c = add(new THREE.SphereGeometry(1.6 + rh(), 10, 8), i % 2 ? M.pine : M.cypress, 0, 3.2, 0, g); c.scale.y = 0.75;
}
// distant bright hills
for (let i = 0; i < 14; i++) {
  const a = rh() * Math.PI, d = 260 + rh() * 220;
  const h = add(new THREE.SphereGeometry(50 + rh() * 50, 16, 10), i % 2 ? M.hill : M.hillFar, 130 + Math.cos(a) * d, -14, -Math.abs(Math.sin(a)) * d - 60, world, { cast: false });
  h.scale.y = 0.45 + rh() * 0.25;
}
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ============================================================================
// MODERN CITY WORLD (the always-on default environment — SKILL.md §6.6).
// Ground at y = 0; road runs along X; camera stages from +Z. Toggle via
// worldAt(f) = { scene: 'city' | 'bridge' | 'room', night, traffic, ... }.

// ---------- junks ----------
const sailTex = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e6d3a8'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#8a6a3c'; g.lineWidth = 7;
  for (let y = 24; y < 256; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.strokeStyle = '#a8845a'; g.lineWidth = 3;
  for (let x = 32; x < 256; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const sailMat = new THREE.MeshToonMaterial({ gradientMap: grad, map: sailTex, side: THREE.DoubleSide });
const hullMat = texM(P.planks(1), 2, 1);
const junks = [];
const mkJunk = (x, z, flagCol, opts = {}) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = opts.rot || 0; world.add(g);
  const s = opts.s || 1; g.scale.setScalar(s);
  // hull: planked box + bow wedge + high stern castle
  add(tbox(11, 1.6, 3.4, 1), hullMat, 0, 1.15, 0, g);
  const bow = add(new THREE.CylinderGeometry(0.05, 1.7, 3.2, 4), hullMat, 6.4, 1.3, 0, g); bow.rotation.z = Math.PI / 2; bow.rotation.y = Math.PI / 4;
  add(tbox(3.2, 2.2, 3.2, 1), M.wood, -4.2, 2.6, 0, g); // stern castle
  add(tbox(3.6, 0.3, 3.5, 1), M.door, -4.2, 3.85, 0, g);
  add(tbox(10.6, 0.22, 3.6, 1), M.plank, 0.2, 2.06, 0, g); // deck
  // rails
  add(box(10.6, 0.09, 0.09), M.wood, 0.2, 2.95, 1.72, g);
  add(box(10.6, 0.09, 0.09), M.wood, 0.2, 2.95, -1.72, g);
  for (let i = -4; i <= 4; i++) { add(box(0.09, 0.8, 0.09), M.wood, 0.2 + i * 1.25, 2.55, 1.72, g); add(box(0.09, 0.8, 0.09), M.wood, 0.2 + i * 1.25, 2.55, -1.72, g); }
  // mast + battened sail
  const mast = add(new THREE.CylinderGeometry(0.12, 0.16, 10.5, 7), M.wood, 0.6, 7.2, 0, g);
  const sail = new THREE.Group(); sail.position.set(0.6, 7.6, 0); g.add(sail);
  const sqMat = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#f2e7cf', side: THREE.DoubleSide });
  for (const [sy, sw] of [[2.6, 5.6], [0.4, 6.4], [-1.9, 5.2]]) {
    const sp = add(new THREE.PlaneGeometry(sw, 1.9), sqMat, 0, sy, 0, sail, { cast: false }); sp.rotation.y = Math.PI / 2;
    const yard = add(new THREE.CylinderGeometry(0.05, 0.05, sw + 0.5, 5), M.wood, 0, sy + 0.95, 0, sail); yard.rotation.x = Math.PI / 2;
  }
  // gun ports + cannon barrels along the broadside
  for (let gi = 0; gi < 6; gi++) {
    add(box(0.7, 0.55, 0.08), M.door, -3.4 + gi * 1.45, 1.45, 1.72, g);
    const cb = add(new THREE.CylinderGeometry(0.09, 0.11, 0.9, 6), M.iron, -3.4 + gi * 1.45, 1.5, 2.0, g); cb.rotation.x = Math.PI / 2;
  }
  // stern rudder + tiller
  const rud = add(box(0.16, 2.2, 0.9), M.door, -6.1, 1.2, 0, g);
  add(box(2.2, 0.1, 0.1), M.wood, -5.2, 2.4, 0, g);
  // fleet flag on stern pole (waves)
  const flagG = new THREE.Group(); flagG.position.set(-5.6, 4.0, 0); g.add(flagG);
  add(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 5), M.wood, 0, 1.7, 0, flagG);
  const flag = add(new THREE.PlaneGeometry(1.7, 1.0, 6, 1), toon({ color: flagCol, side: THREE.DoubleSide }), -0.88, 2.9, 0, flagG, { cast: false });
  flag.userData.base = flag.geometry.attributes.position.array.slice();
  // barrels + rope coils (deck dressing)
  add(new THREE.CylinderGeometry(0.34, 0.38, 0.8, 8), M.wood, 3.6, 2.55, -1.1, g);
  add(new THREE.TorusGeometry(0.42, 0.09, 6, 14), toon({ color: '#b09a6a' }), -1.8, 2.2, 1.2, g).rotation.x = Math.PI / 2;
  if (!opts.hero) g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  const J = { g, sail, flag, flagG, rud, x, z, ph: rh() * 6.28, hero: !!opts.hero, qing: !!opts.qing, storm: !!opts.storm, sailBaseY: 7.6, sailBaseScaleY: 1 };
  junks.push(J); return J;
};
// hero ships per station (flagship, capture, hostage deck, medicine, release)
mkJunk(0, -1.5, '#14141c', { hero: true });
mkJunk(-9, -7, '#14141c'); mkJunk(10, -8, '#14141c'); // sloops on blockade line
mkJunk(45, -1.5, '#14141c', { hero: true });
mkJunk(52, -6, '#33546e'); // captured merchantman
mkJunk(90, -1.5, '#14141c', { hero: true });
mkJunk(135, -14, '#33546e'); // town-side anchored ship
mkJunk(185, -1.5, '#14141c', { hero: true });
mkJunk(225, -1.5, '#14141c', { hero: true });
// merchant ships stopped at the bar + distant harbour traffic
for (let i = 0; i < 26; i++) {
  const x = -60 + rh() * 360, z = -16 - rh() * 55;
  mkJunk(x, z, i % 3 ? '#33546e' : '#7b2e2e', { s: 0.8 + rh() * 0.35, rot: (rh() - 0.5) * 0.5 });
}
// boarding plank Qing -> hero junk
const plank = add(tbox(6.4, 0.14, 0.9, 1), M.plank, 48.6, 2.42, 0.6, world);
plank.rotation.z = 0.03; plank.visible = false;
// storm waves (animated scale)
const waves = [];
for (let i = 0; i < 16; i++) {
  const w = add(new THREE.SphereGeometry(1.1 + rh() * 1.1, 10, 6), toon({ color: '#7fb6c9' }), 34 + rh() * 24, -0.6, -9 + rh() * 10, world, { cast: false });
  w.scale.y = 0.35; w.userData.ph = rh() * 6.28; waves.push(w);
}
// code-deck chest (3D, beside the card action)
const codeChest = new THREE.Group(); codeChest.position.set(187.8, 2.17, 0.2); world.add(codeChest);
add(tbox(1.3, 0.6, 0.8, 1), M.wood, 0, 0.3, 0, codeChest);
const codeLid = new THREE.Group(); codeLid.position.set(0, 0.6, -0.4); codeChest.add(codeLid);
add(tbox(1.34, 0.16, 0.84, 1), M.door, 0, 0.08, 0.4, codeLid);
for (const cx of [-0.35, 0, 0.35]) add(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 10), toon({ color: '#e8c33a' }), cx, 0.62, 0, codeChest);


// medicine boat (rows in with the chest) and release boat
const medBoat = new THREE.Group(); world.add(medBoat);
add(tbox(2.8, 0.6, 1.3, 1), M.wood, 0, 0.4, 0, medBoat);
const medChestBoat = new THREE.Group(); medChestBoat.position.set(0.4, 0.8, 0); medBoat.add(medChestBoat);
add(tbox(1.1, 0.55, 0.7, 1), M.wood, 0, 0.28, 0, medChestBoat);
add(tbox(1.14, 0.16, 0.74, 1), M.door, 0, 0.62, 0, medChestBoat);
const relBoat = new THREE.Group(); world.add(relBoat);
add(tbox(2.8, 0.6, 1.3, 1), M.wood, 0, 0.4, 0, relBoat);
const sackMesh = add(new THREE.SphereGeometry(0.42, 8, 6), toon({ color: '#d8c9a6' }), 222.5, 2.6, 0.8, world);
sackMesh.scale.y = 0.8;

function worldState(S, f) {
  waterU.t.value = f / 30;
  const stormK = S.stormK || 0;
  for (const J of junks) {
    const amp = J.storm ? 0.02 + stormK * 0.075 : 0.018;
    J.g.rotation.z = Math.sin(f * 0.045 + J.ph) * amp;
    J.g.rotation.x = Math.sin(f * 0.037 + J.ph * 1.7) * amp * 0.6;
    J.g.position.y = Math.sin(f * 0.05 + J.ph) * (0.05 + stormK * (J.storm ? 0.22 : 0.03));
    // flag wave (vertex)
    const pa = J.flag.geometry.attributes.position, base = J.flag.userData.base;
    for (let i = 0; i < pa.count; i++) { const x = base[i * 3]; pa.setZ(i, Math.sin(f * 0.22 + J.ph + x * 2.4) * 0.09 * (0.85 - x)); }
    pa.needsUpdate = true;
    // sail: storm junk lowers its sail
    if (J.storm) { const d = S.sailDown || 0; J.sail.scale.y = 1 - d * 0.72; J.sail.position.y = J.sailBaseY - d * 2.4; }
    // Qing flags lower at capture
    if (J.qing) J.flagG.rotation.z = -(S.flagDown || 0) * 1.15;
    // rudders sway gently (mechanism life)
    J.rud.rotation.y = Math.sin(f * 0.03 + J.ph) * 0.12;
  }
  for (const w of waves) { const k = 0.35 + stormK * (0.5 + 0.35 * Math.sin(f * 0.09 + w.userData.ph)); w.scale.y = k; w.position.y = -0.6 + stormK * 0.2 * Math.sin(f * 0.07 + w.userData.ph); w.visible = stormK > 0.03; }
  plank.visible = (S.plankK || 0) > 0.05;
  plank.scale.x = Math.max(0.05, S.plankK || 0);
  paperMesh.visible = (S.paperK || 0) > 0.5;
  codeLid.rotation.x = -(S.chestOpen || 0) * 1.15;
  const bk = S.boatK || 0; medBoat.position.set(152 + bk * 28, Math.sin(f * 0.06) * 0.05, 0.1);
  medChestBoat.visible = bk < 0.98;
  codeChest.visible = false;
  const rk = S.relK || 0; relBoat.position.set(222 + rk * 8, Math.sin(f * 0.055 + 2) * 0.05, 1.6 - rk * 1.2);
  sackMesh.position.y = 2.6 - (S.sackK || 0) * 0.35;
  const hero225 = junks.find((J) => J.x === 225); if (hero225) hero225.g.position.x = 225 + (S.sailK || 0) * 26;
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
    if (a.blob !== false) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? 0) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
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
