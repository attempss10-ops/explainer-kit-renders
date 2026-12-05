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

// ---------- world: one continuous Mediterranean sea map ----------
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
      float n = noise(p) * .6 + noise(p*2.3 + 7.) * .4;
      vec3 c = mix(deep, shal, .35 + .4*n);
      float streak = smoothstep(.72, .78, noise(vW.xz*vec2(.8,.09) + vec2(0., -t*.6)));
      c = mix(c, glint, streak*.38);
      gl_FragColor = vec4(c,1.);
      #include <fog_fragment>
    }`,
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(1100, 650), waterMat); water.rotation.x = -Math.PI / 2; water.position.set(115, 0, -30);
water.userData.nd = waterNd; water.receiveShadow = false; world.add(water);

const rh = P.rng(47);
// far northern land + bright hills (natural far distance, never a dark band)
const landMat = texM(P.grass(6), 40, 40); landMat.emissive = new THREE.Color('#33512a');
add(tbox(1000, 1.4, 110, 5), landMat, 115, 0.45, -105, world, { cast: false });
add(tbox(1000, 0.6, 10, 3), texM(P.dirt(7), 40, 2), 115, 0.95, -52, world, { cast: false });
for (let i = 0; i < 16; i++) {
  const h = add(new THREE.SphereGeometry(45 + rh() * 55, 16, 10), i % 2 ? M.hill : M.hillFar, -180 + i * 42 + rh() * 18, -16, -170 - rh() * 120, world, { cast: false });
  h.scale.y = 0.42 + rh() * 0.25;
}
// island landforms on the same sea (Sicily / Sardinia / Greece / Spain coast)
const island = (x, z, sx, sz, mat) => { const m = add(new THREE.SphereGeometry(1, 20, 10), mat, x, -0.25, z, world, { cast: false }); m.scale.set(sx, 1.1, sz); return m; };
island(225, -30, 26, 15, M.grass); island(225, -31, 18, 9, M.hill);
island(178, -38, 10, 20, M.grass); island(205, -46, 24, 12, M.grass);
island(135, -28, 34, 8, texM(P.dirt(7), 8, 2)); island(60, -44, 16, 9, M.hillFar); island(20, -58, 22, 11, M.grass);
for (let i = 0; i < 22; i++) island(-120 + rh() * 520, -70 - rh() * 70, 7 + rh() * 14, 4 + rh() * 7, i % 2 ? M.grass : M.hillFar);

// continuous backshore so harbour houses sit on land, not water
add(tbox(1000, 1.2, 30, 5), landMat, 115, 0.65, -24, world, { cast: false });
add(tbox(1000, 0.35, 4, 3), texM(P.dirt(7), 40, 1), 115, 1.3, -10.5, world, { cast: false });
// quay platforms at the land stations (extend past every framing)
const quay = (x) => { add(tbox(22, 1.3, 12, 3), M.stone, x, 0.6, -1, world, { cast: false }); add(tbox(22, 0.25, 1.2, 1), M.plank, x, 1.28, 4.6, world); };
[0, 45, 135, 180].forEach(quay);
// harbour dressing: houses, lamps, crates along the back of the quays
for (let i = 0; i < 42; i++) {
  const x = -70 + i * 10 + rh() * 5, z = -17 - rh() * 10, w = 3.6 + rh() * 2.6, h = 2.4 + rh() * 2.2;
  const g = new THREE.Group(); g.position.set(x, 1.15, z); world.add(g);
  add(tbox(w, h, 3.2, 2), i % 3 ? M.plaster : M.plaster2, 0, h / 2, 0, g);
  const rf = add(new THREE.ConeGeometry(w * 0.72, 1.4, 4), M.roof, 0, h + 0.65, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.7;
}
for (const lx of [-8, 8, 37, 53, 127, 143, 172, 188]) {
  add(new THREE.CylinderGeometry(0.09, 0.12, 3.4, 6), M.iron, lx, 2.9, 3.8, world);
  add(new THREE.SphereGeometry(0.28, 8, 6), toon({ color: '#ffe9a8' }), lx, 4.7, 3.8, world, { cast: false });
}
for (let i = 0; i < 26; i++) add(tbox(0.9, 0.7, 0.9, 1), i % 2 ? M.wood : M.door, -60 + rh() * 340, 1.6, -6 - rh() * 4, world);

// map tables with painted island shapes (no text labels)
const mapTex = (() => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d');
  g.fillStyle = '#bcd8e8'; g.fillRect(0, 0, 512, 320);
  g.fillStyle = '#d9c58f';
  g.beginPath(); g.moveTo(230, 150); g.lineTo(300, 120); g.lineTo(330, 175); g.lineTo(260, 205); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(150, 110, 34, 58, 0.2, 0, 6.3); g.fill();
  g.beginPath(); g.moveTo(360, 60); g.lineTo(470, 80); g.lineTo(430, 150); g.lineTo(370, 130); g.closePath(); g.fill();
  g.fillRect(20, 20, 120, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const mkTable = (x, z) => {
  const g = new THREE.Group(); g.position.set(x, 1.25, z); world.add(g);
  add(tbox(3.4, 0.14, 1.7, 1), M.wood, 0, 0.8, 0, g);
  for (const [lx, lz] of [[-1.5, -0.65], [1.5, -0.65], [-1.5, 0.65], [1.5, 0.65]]) add(box(0.14, 0.8, 0.14), M.door, lx, 0.4, lz, g);
  const mp = add(new THREE.PlaneGeometry(3.1, 1.45), new THREE.MeshToonMaterial({ gradientMap: grad, map: mapTex }), 0, 0.88, 0, g, { cast: false });
  mp.rotation.x = -Math.PI / 2;
  return g;
};
mkTable(0, -0.5); mkTable(180, -0.5);
// identity table (plain, holds uniform and clues)
const idTable = new THREE.Group(); idTable.position.set(45, 1.25, -0.5); world.add(idTable);
add(tbox(3.4, 0.14, 1.7, 1), M.wood, 0, 0.8, 0, idTable);
for (const [lx, lz] of [[-1.5, -0.65], [1.5, -0.65], [-1.5, 0.65], [1.5, 0.65]]) add(box(0.14, 0.8, 0.14), M.door, lx, 0.4, lz, idTable);
const uniformMesh = add(tbox(1.5, 0.16, 1.0, 1), toon({ color: '#5d6b3a' }), 0, 0.95, 0, idTable);
add(new THREE.CylinderGeometry(0.34, 0.38, 0.16, 10), toon({ color: '#24365e' }), -0.9, 1.0, -0.3, idTable);
const photoMesh = add(new THREE.PlaneGeometry(0.34, 0.44), toon({ color: '#e8e0cc', side: THREE.DoubleSide }), 0.55, 1.12, 0.25, idTable, { cast: false });
const letterMesh = add(new THREE.PlaneGeometry(0.42, 0.55), toon({ color: '#f4ecd8', side: THREE.DoubleSide }), 0.95, 1.12, -0.2, idTable, { cast: false });
photoMesh.rotation.x = -0.5; letterMesh.rotation.x = -0.5;

// map markers (physical pins, moved by hand in the story)
const mkMarker = (x, y, z, col) => {
  const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
  add(new THREE.CylinderGeometry(0.14, 0.2, 0.5, 8), toon({ color: col }), 0, 0.25, 0, g);
  add(new THREE.SphereGeometry(0.2, 8, 6), toon({ color: col }), 0, 0.58, 0, g);
  return g;
};
const sicilyM = mkMarker(0.2, 2.14, 0.15, '#b8282b');
mkMarker(-1.5, 2.14, -0.2, '#2c5aa8'); mkMarker(1.7, 2.14, -0.25, '#2e8a7a');
const iSicily = mkMarker(180, 2.14, 0.15, '#b8282b');
const iGreece = mkMarker(178.6, 2.14, -0.1, '#2c5aa8');
const iSardinia = mkMarker(181.4, 2.14, -0.1, '#2e8a7a');

// briefcases (3D, chained; the card hands meet them)
const mkBriefcase = (x, y, z) => {
  const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
  add(tbox(0.95, 0.62, 0.24, 1), toon({ color: '#7a4a2a' }), 0, 0.31, 0, g);
  add(box(0.97, 0.08, 0.26), M.iron, 0, 0.45, 0, g);
  const hd = add(new THREE.TorusGeometry(0.2, 0.035, 6, 12, Math.PI), M.iron, 0, 0.62, 0, g);
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 8), toon({ color: '#d9a62e' }), 0, 0.45, 0.14, g).rotation.x = Math.PI / 2;
  return g;
};
const planCase = mkBriefcase(0, 2.13, 0.75);
const idCase = mkBriefcase(45, 2.13, 0.95);
const chainLinks = new THREE.Group(); chainLinks.position.set(45.55, 2.55, 0.95); world.add(chainLinks);
for (let i = 0; i < 5; i++) add(new THREE.TorusGeometry(0.07, 0.02, 5, 9), toon({ color: '#b8bcc4' }), i * 0.13, -i * 0.03, 0, chainLinks, { cast: false });
const floatCase = mkBriefcase(138.5, 0.12, 4.2);
const intelCase = mkBriefcase(180, 2.13, 0.95);
const intelLetter = add(new THREE.PlaneGeometry(0.5, 0.66), toon({ color: '#f4ecd8', side: THREE.DoubleSide }), 179.2, 2.35, 0.4, world, { cast: false });
intelLetter.rotation.x = -0.6;

// submarine HMS Seraph: casing, conning tower, canister, covered form lowered gently
const sub = new THREE.Group(); sub.position.set(90, 0, -2.5); world.add(sub);
const hull = add(new THREE.CylinderGeometry(1.25, 1.25, 17, 14), toon({ color: '#3a4356' }), 0, 0.75, 0, sub); hull.rotation.z = Math.PI / 2;
add(tbox(15, 0.35, 2.0, 1), toon({ color: '#2c3444' }), 0, 1.95, 0, sub);
add(tbox(3.2, 1.9, 1.7, 1), toon({ color: '#3a4356' }), -2.5, 3.0, 0, sub);
add(new THREE.CylinderGeometry(0.5, 0.55, 0.5, 10), M.iron, -2.5, 4.15, 0, sub);
add(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), M.iron, -2.2, 5.2, 0, sub);
const canister = new THREE.Group(); canister.position.set(91.5, 2.25, -0.6); world.add(canister);
const canBody = add(new THREE.CylinderGeometry(0.48, 0.48, 3.2, 12), toon({ color: '#5c5a57' }), 0, 0, 0, canister); canBody.rotation.z = Math.PI / 2;
const canLid = new THREE.Group(); canLid.position.set(-1.6, 0.3, 0); canister.add(canLid);
const lidMesh = add(new THREE.CylinderGeometry(0.5, 0.5, 3.2, 12, 1, false, 0, Math.PI), toon({ color: '#8a8f98', side: THREE.DoubleSide }), 1.6, 0, 0, canLid); lidMesh.rotation.z = Math.PI / 2;
const bundle = new THREE.Group(); world.add(bundle);
const bBody = add(new THREE.CylinderGeometry(0.42, 0.46, 2.4, 10), toon({ color: '#5d6b3a' }), 0, 0, 0, bundle); bBody.rotation.z = Math.PI / 2;
add(new THREE.SphereGeometry(0.42, 10, 8), toon({ color: '#5d6b3a' }), 1.2, 0, 0, bundle);
add(new THREE.TorusGeometry(0.5, 0.14, 7, 14), toon({ color: '#e86a2e' }), 0.4, 0.05, 0, bundle).rotation.y = Math.PI / 2;
const wake = add(new THREE.PlaneGeometry(16, 3), new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.35, depthWrite: false }), 90, 0.06, 1.5, world, { cast: false });
wake.rotation.x = -Math.PI / 2; wake.userData.ndSkip = true;

// Huelva fishing boat + shore crates
const boat = new THREE.Group(); boat.position.set(131, 0.15, 4.5); world.add(boat);
add(tbox(3.2, 0.7, 1.5, 1), M.wood, 0, 0.4, 0, boat);
add(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 6), M.wood, 0.3, 1.7, 0, boat);
add(tbox(0.8, 0.6, 0.8, 1), M.door, -0.8, 0.95, 0, boat);

// Allied ships approaching Sicily
const ships = [];
const mkShip = (x, z, s = 1) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  add(tbox(10, 1.5, 3.0, 1), toon({ color: '#3a4356' }), 0, 1.1, 0, g);
  const bow = add(new THREE.CylinderGeometry(0.05, 1.5, 3.0, 4), toon({ color: '#3a4356' }), 6.2, 1.25, 0, g); bow.rotation.z = Math.PI / 2; bow.rotation.y = Math.PI / 4;
  add(tbox(9.6, 0.22, 3.2, 1), M.plank, 0.2, 1.95, 0, g);
  add(tbox(2.6, 1.8, 2.6, 1), toon({ color: '#5c5a57' }), -3.4, 2.8, 0, g);
  add(new THREE.CylinderGeometry(0.1, 0.13, 6.5, 6), M.iron, 0.8, 5.2, 0, g);
  add(box(9.6, 0.09, 0.09), M.wood, 0.2, 2.75, 1.55, g); add(box(9.6, 0.09, 0.09), M.wood, 0.2, 2.75, -1.55, g);
  const J = { g, x, z, ph: rh() * 6.28 }; ships.push(J); return J;
};
mkShip(219, -6, 1); mkShip(226, -11, 1.1); mkShip(233, -5, 0.9); mkShip(212, -14, 0.85);
// distant harbour traffic (ambient, bobbing)
const boats = [];
for (let i = 0; i < 20; i++) {
  const g = new THREE.Group(); g.position.set(-70 + rh() * 360, 0.1, -18 - rh() * 45); world.add(g);
  add(tbox(3.4, 0.7, 1.4, 1), i % 2 ? M.wood : toon({ color: '#33546e' }), 0, 0.4, 0, g, { cast: false });
  add(new THREE.CylinderGeometry(0.05, 0.07, 3.2, 5), M.wood, 0.3, 2.0, 0, g, { cast: false });
  boats.push({ g, ph: rh() * 6.28 });
}
const clouds = [];
{ const r = P.rng(91);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(115 + Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

function worldState(S, f) {
  waterU.t.value = f / 30;
  sicilyM.position.y = 2.14 - (S.sicilyPress || 0) * 0.09;
  photoMesh.position.y = 1.12 - (S.clueK || 0) * 0.1;
  letterMesh.position.y = 1.12 - (S.clueK || 0) * 0.08;
  chainLinks.scale.setScalar(Math.max(0.05, S.chainK || 0));
  chainLinks.visible = (S.chainK || 0) > 0.05;
  canLid.rotation.x = -(S.lidK || 0) * 1.15;
  const lk = S.lowerK || 0;
  bundle.position.set(91.5 + lk * 1.5, 2.25 - lk * 1.95 + Math.sin(f * 0.06) * 0.03 * lk, -0.6 + lk * 3.0);
  bundle.rotation.z = Math.sin(f * 0.05) * 0.03 * lk;
  sub.position.y = Math.sin(f * 0.045) * 0.05;
  sub.rotation.z = Math.sin(f * 0.04) * 0.012;
  wake.material.opacity = 0.22 + lk * 0.2;
  floatCase.position.y = 0.12 + Math.sin(f * 0.07 + 1) * 0.05;
  floatCase.rotation.z = Math.sin(f * 0.06) * 0.05;
  boat.position.y = 0.15 + Math.sin(f * 0.055 + 2) * 0.05;
  boat.rotation.z = Math.sin(f * 0.05 + 2) * 0.03;
  iGreece.position.x = 178.6 + (S.markerK || 0) * 1.5;
  iGreece.position.z = -0.1 - (S.markerK || 0) * 0.35;
  iSardinia.position.x = 181.4 - (S.sardiniaK || 0) * 0.9;
  iSardinia.position.z = -0.1 - (S.sardiniaK || 0) * 0.3;
  for (const J of ships) {
    J.g.position.x = J.x + (S.shipK || 0) * 7;
    J.g.position.y = Math.sin(f * 0.05 + J.ph) * 0.06;
    J.g.rotation.z = Math.sin(f * 0.045 + J.ph) * 0.015;
  }
  for (const B of boats) { B.g.position.y = 0.1 + Math.sin(f * 0.06 + B.ph) * 0.06; B.g.rotation.z = Math.sin(f * 0.05 + B.ph) * 0.03; }
  planCase.rotation.y = Math.sin(f * 0.02) * 0.02;
  intelLetter.rotation.z = Math.sin(f * 0.03) * 0.04;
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
