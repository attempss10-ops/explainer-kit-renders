import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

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

// ---------- world: Mary Celeste at sea ----------
const DECK = 2;
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#1f5f7a') }, shal: { value: new THREE.Color('#4fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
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
    void main(){ vec2 p = vW.xz*vec2(.3,.12) + vec2(0., -t*.3);
      float n = noise(p) * .6 + noise(p*2.3 + 7.) * .4;
      vec3 c = mix(deep, shal, .3 + .45*n);
      float streak = smoothstep(.72, .78, noise(vW.xz*vec2(.8,.09) + vec2(0., -t*.6)));
      c = mix(c, glint, streak*.7);
      gl_FragColor = vec4(c,1.);
      #include <fog_fragment>
    }`,
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = 0;
water.userData.nd = waterNd; water.receiveShadow = false; scene.add(water);
const world = new THREE.Group(); scene.add(world);
const ship = new THREE.Group(); world.add(ship);
const hullM = toon({ color: '#5d4037' }), hullDark = toon({ color: '#3e2723' }), sailM = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#f5efe0', side: THREE.DoubleSide });
const brassM = toon({ color: '#b08a4a' }), sealM = toon({ color: '#c0392b' }), creamM = toon({ color: '#f9e8c9' });
// hull + deck + bulwarks
add(tbox(9.5, 1.25, 2.7, 2), hullM, 0, 1.38, 0, ship);
const bow = add(new THREE.CylinderGeometry(1.35, 1.35, 1.25, 3), hullM, 5.2, 1.38, 0, ship); bow.rotation.y = Math.PI / 2; bow.scale.set(1, 1, 1.4);
add(tbox(10.2, 0.22, 3.0, 1), M.plank, 0, DECK - 0.11, 0, ship);
add(tbox(10.2, 0.55, 0.14, 2), M.beam, 0, DECK + 0.28, -1.42, ship);
add(tbox(10.2, 0.16, 0.14, 2), M.beam, 0, DECK + 0.08, 1.42, ship);
for (let x = -4.8; x <= 4.8; x += 1.2) { add(tbox(0.12, 0.55, 0.12, 1), M.beam, x, DECK + 0.28, -1.42, ship); add(tbox(0.12, 0.16, 0.12, 1), M.beam, x, DECK + 0.08, 1.42, ship); }
// stern cabin with door + windows
const cabin = new THREE.Group(); cabin.position.set(-3.9, DECK, 0); ship.add(cabin);
add(tbox(1.9, 1.5, 2.4, 2), M.plaster, 0, 0.75, 0, cabin);
add(tbox(2.1, 0.18, 2.6, 2), M.roof, 0, 1.59, 0, cabin);
add(box(0.7, 1.15, 0.08), M.door, 0.97, 0.58, 0, cabin);
for (const z of [-0.7, 0.7]) add(box(0.08, 0.45, 0.5), M.window, 0.97, 0.95, z, cabin);
const curtain = add(new THREE.PlaneGeometry(0.44, 0.4, 6, 1), creamM, 1.02, 0.95, -0.7, cabin); curtain.rotation.y = Math.PI / 2; curtain.userData.base = curtain.geometry.attributes.position.array.slice();
// ship wheel (turns with nobody holding it)
const wheel = new THREE.Group(); wheel.position.set(-2.6, DECK + 0.95, 0); ship.add(wheel);
const wheelRim = add(new THREE.TorusGeometry(0.62, 0.07, 8, 24), M.wood, 0, 0, 0, wheel);
for (let i = 0; i < 6; i++) { const sp = add(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6), M.wood, 0, 0, 0, wheel); sp.rotation.z = i * Math.PI / 3; }
add(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 10), brassM, 0, 0, 0, wheel).rotation.x = Math.PI / 2;
add(tbox(0.18, 0.95, 0.18, 1), M.beam, -2.6, DECK + 0.45, 0, ship);
// mast, sails, flag, ropes, lantern
add(new THREE.CylinderGeometry(0.09, 0.13, 7.2, 8), M.wood, 0.3, DECK + 3.6, 0, ship);
add(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), M.wood, 0.3, DECK + 5.6, 0, ship).rotation.z = Math.PI / 2;
const sails = [];
for (const [x, y, w, h] of [[0.3, DECK + 4.1, 2.2, 1.7], [0.3, DECK + 5.9, 1.7, 1.1]]) {
  const s = add(new THREE.PlaneGeometry(w, h, 8, 6), sailM, x, y, -0.5, ship); s.userData.base = s.geometry.attributes.position.array.slice(); sails.push(s);
}
const flag = add(new THREE.PlaneGeometry(1.1, 0.55, 6, 2), M.red, 0.9, DECK + 7.0, 0, ship); flag.userData.base = flag.geometry.attributes.position.array.slice();
const rope = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0); const r = add(new THREE.CylinderGeometry(0.025, 0.025, L, 5), hullDark, (x0 + x1) / 2, (y0 + y1) / 2, 0, ship); r.rotation.z = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2; };
rope(0.3, DECK + 7.1, 5.6, DECK + 0.4); rope(0.3, DECK + 7.1, -4.6, DECK + 1.6);
const lantern = new THREE.Group(); lantern.position.set(1.8, DECK + 5.6, 0); ship.add(lantern);
add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), M.iron, 0, -0.25, 0, lantern);
add(box(0.22, 0.3, 0.22), M.iron, 0, -0.65, 0, lantern);
add(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), 0, -0.65, 0, lantern, { cast: false });
// hatch + cargo (alcohol barrels, food sacks, water cask, belongings case)
add(tbox(2.2, 0.25, 1.8, 1), hullDark, 1.3, DECK + 0.02, 0, ship);
const holdGlow = add(box(2.0, 0.06, 1.6), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), 1.3, DECK + 0.16, 0, ship, { cast: false }); holdGlow.userData.ndSkip = true;
const hatchLid = new THREE.Group(); hatchLid.position.set(0.25, DECK + 0.16, 0); ship.add(hatchLid);
add(tbox(2.1, 0.12, 1.7, 1), M.plank, 1.05, 0, 0, hatchLid);
add(new THREE.TorusGeometry(0.12, 0.03, 6, 12), M.iron, 1.95, 0.1, 0, hatchLid);
const barrel = (x, z, col) => { const b = add(new THREE.CylinderGeometry(0.5, 0.5, 1.0, 12), toon({ color: col }), x, DECK + 0.5, z, ship); add(new THREE.TorusGeometry(0.51, 0.04, 6, 16), M.iron, x, DECK + 0.72, z, ship).rotation.x = Math.PI / 2; return b; };
barrel(0.35, 0.35, '#8a5a34'); barrel(1.3, 0.3, '#7a4a2a'); barrel(2.25, 0.35, '#8a5a34');
const sack = (x, z) => { const s = add(new THREE.SphereGeometry(0.46, 10, 8), creamM, x, DECK + 0.38, z, ship); s.scale.set(1, 0.9, 1); };
sack(-0.55, 0.5); sack(0.15, 0.55);
barrel(3.15, 0.4, '#4a7a9b');
const caseM = add(tbox(1.0, 0.5, 0.6, 1), toon({ color: '#6c3483' }), -1.35, DECK + 0.25, 0.9, ship);
add(tbox(1.02, 0.1, 0.62, 1), brassM, -1.35, DECK + 0.52, 0.9, ship);
const ringM = () => new THREE.MeshBasicMaterial({ color: '#ffd93b', transparent: true, opacity: 0, depthWrite: false });
const mkRing = (x, y, z, r) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 6, 28), ringM()); m.position.set(x, y, z); m.rotation.x = Math.PI / 2; m.userData.ndSkip = true; m.renderOrder = 4; ship.add(m); return m; };
const rings = { alc: mkRing(1.3, DECK + 0.55, 0.32, 1.15), food: mkRing(-0.2, DECK + 0.42, 0.52, 0.85), water: mkRing(3.15, DECK + 0.55, 0.4, 0.7), bel: mkRing(-1.35, DECK + 0.3, 0.9, 0.7) };
// wax seals + lock (intact: no foul play)
const seals = [];
for (const [x, y, z] of [[-2.9, DECK + 0.9, 0.4], [1.3, DECK + 0.85, 0.85], [-1.35, DECK + 0.55, 1.22]]) {
  const s = add(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 12), sealM, x, y, z, ship); s.rotation.x = Math.PI / 2; seals.push(s);
}
const lockMesh = add(box(0.22, 0.28, 0.08), brassM, -2.9, DECK + 0.62, 0.4, ship);
// davits + ghost longboat (gone in S5)
const hooks = [];
for (const x of [3.1, 4.3]) {
  add(tbox(0.14, 1.5, 0.14, 1), M.beam, x, DECK + 0.75, 1.1, ship);
  const hk = add(new THREE.TorusGeometry(0.14, 0.03, 6, 12, Math.PI * 1.3), M.iron, x, DECK + 1.35, 1.1, ship); hooks.push(hk);
}
const boatM = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#aeb6bf', transparent: true, opacity: 1 });
const boat = new THREE.Group(); boat.position.set(3.7, DECK + 0.85, 1.1); ship.add(boat);
add(new THREE.CylinderGeometry(0.55, 0.35, 1.5, 10, 1, false, 0, Math.PI), boatM, 0, 0, 0, boat).rotation.z = Math.PI / 2;
add(box(1.4, 0.08, 0.7), boatM, 0, 0.28, 0, boat);
// pump (taken apart in S5) + gauge
add(new THREE.CylinderGeometry(0.22, 0.26, 0.7, 10), M.iron, -1.2, DECK + 0.35, 0.85, ship);
const pumpParts = [];
const pp = (geo, mat, x, y, z, dx, dy, dz) => { const m = add(geo, mat, x, y, z, ship); m.userData.p0 = [x, y, z]; m.userData.d = [dx, dy, dz]; pumpParts.push(m); return m; };
pp(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), M.wood, -1.2, DECK + 0.85, 0.85, 0.5, 0.25, 0.3);
pp(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 8), brassM, -1.05, DECK + 0.62, 0.85, -0.55, 0.1, 0.35);
pp(new THREE.TorusGeometry(0.16, 0.04, 6, 14), M.iron, -1.35, DECK + 0.55, 0.85, 0.2, -0.05, 0.6);
add(tbox(0.14, 1.0, 0.14, 1), M.beam, 2.9, DECK + 0.5, -0.9, ship);
add(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18), creamM, 2.9, DECK + 1.15, -0.9, ship).rotation.x = Math.PI / 2;
const needle = add(box(0.05, 0.28, 0.04), M.red, 2.9, DECK + 1.22, -0.82, ship); needle.geometry.translate(0, 0.1, 0);
// Gibraltar: rock + dock + harbor boats (S7)
const gib = new THREE.Group(); gib.position.set(9, 0, -3.5); world.add(gib);
add(new THREE.ConeGeometry(5.5, 8, 7), toon({ color: '#8d9aa5' }), 0, 4, 0, gib, { cast: false });
add(tbox(8, 0.4, 2.2, 2), M.beam, -2, 0.4, 3.5, gib, { cast: false });
const harbor = [];
for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.position.set(-4 + i * 3, 0.3, 5.5 + (i % 2)); gib.add(b); add(box(1.6, 0.4, 0.7), hullM, 0, 0.2, 0, b); add(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 5), M.wood, 0, 0.9, 0, b); harbor.push(b); }
for (let i = 0; i < 4; i++) add(tbox(1.2, 0.9, 1.0, 2), M.plaster, -3 + i * 1.8, 0.9, 2.2, gib, { cast: false });
// clouds: painted billboards, drifting
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 10; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.userData.x0 = m.position.x; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

function worldState(S, f) {
  ship.position.y = Math.sin(f * 0.06) * 0.08; ship.rotation.z = Math.sin(f * 0.045) * 0.02; ship.position.x = S.shipX || 0;
  wheel.rotation.z = f * 0.03 * (S.wheelFast ? 1.7 : 0.7) + Math.sin(f * 0.05) * 0.2;
  hatchLid.rotation.x = -1.85 * (S.hatch || 0); holdGlow.visible = (S.hatch || 0) > 0.05;
  const setRing = (m, g) => { m.visible = g > 0.04; m.material.opacity = Math.min(1, g); const s = 1 + 0.12 * Math.sin(f * 0.3); m.scale.set(s, s, 1); };
  setRing(rings.alc, S.gAlc || 0); setRing(rings.food, S.gFood || 0); setRing(rings.water, S.gWater || 0); setRing(rings.bel, S.gBel || 0);
  seals.forEach((s) => { const k = 1 + 0.35 * (S.seal || 0); s.scale.set(k, k, 1); });
  lockMesh.position.y = DECK + 0.62 - 0.45 * (S.lockDrop || 0); lockMesh.rotation.z = 1.2 * (S.lockDrop || 0);
  boat.visible = (S.boat ?? 1) > 0.02; boatM.opacity = S.boat ?? 1;
  hooks.forEach((h, i) => { h.rotation.z = Math.sin(f * 0.08 + i * 1.7) * 0.25; });
  pumpParts.forEach((m) => { const k = S.pumpApart || 0; m.position.set(m.userData.p0[0] + m.userData.d[0] * k, m.userData.p0[1] + m.userData.d[1] * k, m.userData.p0[2] + m.userData.d[2] * k); m.rotation.z = k * 0.8; });
  needle.rotation.z = -(S.needle || 0);
  lantern.rotation.z = Math.sin(f * 0.07) * 0.18;
  for (const s of sails) { const pa = s.geometry.attributes.position, base = s.userData.base; for (let i = 0; i < pa.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; pa.setZ(i, Math.sin(f * 0.12 + x * 2 + y) * 0.12); } pa.needsUpdate = true; }
  { const pa = flag.geometry.attributes.position, base = flag.userData.base; for (let i = 0; i < pa.count; i++) { const x = base[i * 3]; pa.setZ(i, Math.sin(f * 0.25 + x * 4) * 0.08 * (x + 0.55)); } pa.needsUpdate = true; }
  { const pa = curtain.geometry.attributes.position, base = curtain.userData.base; for (let i = 0; i < pa.count; i++) { const x = base[i * 3]; pa.setZ(i, Math.sin(f * 0.15 + x * 5) * 0.03); } pa.needsUpdate = true; }
  gib.visible = (S.gib || 0) > 0.02; gib.position.x = 9 - 1.2 * (S.gib || 0);
  harbor.forEach((b, i) => { b.position.y = 0.3 + Math.sin(f * 0.07 + i * 2) * 0.08; b.rotation.z = Math.sin(f * 0.05 + i) * 0.04; });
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
