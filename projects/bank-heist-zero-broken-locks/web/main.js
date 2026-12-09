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
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world ----------
const DECK = 6, HALF = 26, BW = 2.3; // deck top height, half length, half width
const world = new THREE.Group(); scene.add(world);
// river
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
const bankGeo = (s) => { // s=-1 near (x<0), +1 far
  const shape = new THREE.Shape(); shape.moveTo(14.5 * s, -1.2); shape.lineTo(20.5 * s, DECK - 0.02); shape.lineTo(1150 * s, DECK - 0.02); shape.lineTo(1150 * s, -1.2);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 2300, bevelEnabled: false }); g.translate(0, 0, -1150); return g;
};
const bankMat = M.grass.clone(); bankMat.map = M.grass.map.clone(); bankMat.map.repeat.set(0.25, 0.25); bankMat.map.needsUpdate = true;
for (const s of [-1, 1]) add(bankGeo(s), [M.dirt, bankMat], 0, 0, 0, world, { cast: false });
// path from the gate to the village (near bank)
const road = add(new THREE.PlaneGeometry(40, 4.2), M.dirt, -46, DECK + 0.01, 0, world, { cast: false }); road.rotation.x = -Math.PI / 2;
const road2 = add(new THREE.PlaneGeometry(40, 4.2), M.dirt, 46, DECK + 0.01, 0, world, { cast: false }); road2.rotation.x = -Math.PI / 2;
// stone abutments
for (const s of [-1, 1]) add(tbox(7, DECK + 1.5, 6.4, 2.4), M.stone, s * 21.2, (DECK - 1.5) / 2 - 0.25, 0, world);
// deck
const deck = add(tbox(HALF * 2 - 2, 0.28, BW * 2, 1), M.plank, 0, DECK - 0.14, 0, world);
{ const uv = deck.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i)); }
M.plank.map.rotation = Math.PI / 2;
// stringers and cap beams
for (const z of [-1.6, 0, 1.6]) add(tbox(HALF * 2 - 4, 0.45, 0.35, 2), M.beam, 0, DECK - 0.5, z, world);
const PILES_X = [-12, -6, 0, 6, 12], piles = [];
for (const x of PILES_X) {
  add(tbox(0.5, 0.45, BW * 2 + 0.6, 2), M.beam, x, DECK - 0.95, 0, world);
  for (const z of [-1.8, 0, 1.8]) {
    const g = new THREE.CylinderGeometry(0.3, 0.34, DECK + 1.2, 12, 1); const pm = add(g, z === 0 ? M.rotB : M.rot, x, (DECK - 1.2) / 2 - 0.6, z, world);
    piles.push(pm);
  }
  // X braces across the bent
  for (const s of [-1, 1]) { const b = add(tbox(0.18, 6.0, 0.22, 2), M.beamDark, x + 0.32, 2.8, 0, world); b.rotation.x = s * Math.atan2(3.6, 5.6); }
}
// longitudinal diagonal braces between bents (one breaks in shot 8)
const braces = [];
for (let i = 0; i < PILES_X.length - 1; i++) for (const z of [-1.8, 1.8]) {
  const x0 = PILES_X[i], x1 = PILES_X[i + 1], L = Math.hypot(6, 3.4);
  const b = add(tbox(L, 0.22, 0.18, 2), M.beamDark, (x0 + x1) / 2, 3.2, z + Math.sign(z) * 0.36, world); b.rotation.z = (i % 2 ? 1 : -1) * Math.atan2(3.4, 6);
  braces.push(b);
}
// bracket fungus + hanging moss on piles (3D, inked)
const fung = toon({ color: '#e9dcb8' }), mossM = toon({ color: '#557a2e' });
{ const r = P.rng(31); for (const pm of piles) for (let k = 0; k < 4; k++) {
  const y = 1 + r() * 3.5, a = r() * 6.28, f = add(new THREE.SphereGeometry(0.22 + r() * 0.12, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), fung, pm.position.x + Math.cos(a) * 0.3, y, pm.position.z + Math.sin(a) * 0.3, world);
  f.scale.set(1, 0.35, 1); f.rotation.y = a;
  if (k < 2) { const mo = add(new THREE.ConeGeometry(0.12, 0.6 + r() * 0.5, 5), mossM, pm.position.x + Math.cos(a + 2) * 0.32, DECK - 1.4 - r() * 0.4, pm.position.z + Math.sin(a + 2) * 0.32, world); mo.rotation.x = Math.PI; }
} }
// railings
for (let x = -HALF + 2; x <= HALF - 2; x += 2.5) for (const z of [-BW + 0.12, BW - 0.12]) add(tbox(0.16, 1.15, 0.16, 1), M.beam, x, DECK + 0.57, z, world);
for (const z of [-BW + 0.12, BW - 0.12]) { add(tbox(HALF * 2 - 4, 0.16, 0.2, 2), M.beam, 0, DECK + 1.12, z, world); add(tbox(HALF * 2 - 4, 0.1, 0.12, 2), M.beam, 0, DECK + 0.6, z, world); }
// gate at the near end (x=-20.2)
const gate = new THREE.Group(); world.add(gate);
const gateStone = [];
for (const z of [-2.95, 2.95]) { gateStone.push(add(tbox(1.1, 5.2, 1.1, 1.6), M.stone, -20.2, DECK + 2.6, z, gate)); gateStone.push(add(tbox(1.4, 0.4, 1.4, 1.6), M.stone, -20.2, DECK + 5.3, z, gate)); }
gateStone.push(add(tbox(1.2, 0.9, 7.2, 1.6), M.stone, -20.2, DECK + 5.9, 0, gate));
const eagle = add(new THREE.ConeGeometry(0.35, 0.9, 4), M.bronze, -20.2, DECK + 6.8, 0, gate);
// banner pole + banner
const bannerG = new THREE.Group(); bannerG.position.set(-22.6, DECK, -3.3); world.add(bannerG);
add(new THREE.CylinderGeometry(0.07, 0.07, 6.2, 8), M.wood, 0, 3.1, 0, bannerG);
add(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), M.wood, 0, 5.9, 0, bannerG).rotation.x = Math.PI / 2;
const bannerCloth = add(new THREE.PlaneGeometry(1.4, 2.8, 8, 8), M.banner, 0.06, 4.4, 0, bannerG); bannerCloth.rotation.y = Math.PI / 2;
bannerCloth.userData.cloth = bannerCloth.geometry.attributes.position.array.slice();
// guard hut next to the gate
const hut = new THREE.Group(); hut.position.set(-25.5, DECK, -6.2); world.add(hut);
add(tbox(4, 3.2, 3.4, 2), M.stone, 0, 1.6, 0, hut);
const hr = add(new THREE.ConeGeometry(3.2, 1.6, 4), M.roof, 0, 4.0, 0, hut); hr.rotation.y = Math.PI / 4; hr.scale.set(1, 1, 0.85);
add(box(1, 1.9, 0.1), M.door, 0.6, 0.95, 1.72, hut);
// temple on the far hill
const TEMPLE = new THREE.Vector3(62, 0, -16);
const hill = add(new THREE.SphereGeometry(30, 32, 16), M.hill, TEMPLE.x + 4, -10, TEMPLE.z - 4, world, { cast: false }); hill.scale.set(1, 0.85, 0.8);
const temple = new THREE.Group(); temple.position.set(TEMPLE.x, 15.2, TEMPLE.z); temple.rotation.y = rx(-80); world.add(temple);
add(tbox(14, 1.6, 22, 2), M.marbleTop, 0, 0.8, 0, temple);
for (let i = 0; i < 4; i++) add(tbox(14 - i * 0.0, 0.3, 1.4, 2), M.marbleTop, 0, 0.15 + i * 0.3, 11.3 + i * -0.0 + 0.7 - i * 0.35, temple);
const cella = add(tbox(9, 7, 13, 2), M.plaster, 0, 5.1, -3.5, temple);
const columns = [];
const colGeo = new THREE.CylinderGeometry(0.55, 0.62, 7, 14); colGeo.translate(0, 3.5, 0);
const colPos = [];
for (let i = 0; i < 6; i++) colPos.push([-5.6 + i * 2.24, 9.5]);
for (let i = 0; i < 5; i++) { colPos.push([-5.6, 7 - i * 3.6]); colPos.push([5.6, 7 - i * 3.6]); }
for (const [x, z] of colPos) { const c = add(colGeo, M.marble, x, 1.6, z, temple); c.userData.base = c.position.clone(); columns.push(c); }
const entab = add(tbox(13, 1.1, 21, 2), M.marbleTop, 0, 9.15, -0.5, temple);
const pedShape = new THREE.Shape(); pedShape.moveTo(-6.8, 0); pedShape.lineTo(6.8, 0); pedShape.lineTo(0, 2.6); pedShape.closePath();
const roofG = new THREE.Group(); roofG.position.set(0, 9.7, -0.5); temple.add(roofG);
const ped = add(new THREE.ExtrudeGeometry(pedShape, { depth: 21.6, bevelEnabled: false }), M.marbleTop, 0, 0, -10.8, roofG);
for (const s of [-1, 1]) { const rf = add(tbox(7.4, 0.35, 22.2, 2), M.roof, s * 3.35, 1.3, 0, roofG); rf.rotation.z = -s * Math.atan2(2.6, 6.8); }
entab.userData.base = entab.position.clone(); roofG.userData.base = roofG.position.clone();
// village houses (near bank) + a few far ones
const houses = [];
const house = (x, z, w, d, h, rot, mat = M.plaster) => {
  const g = new THREE.Group(); g.position.set(x, DECK, z); g.rotation.y = rot; world.add(g);
  add(tbox(w, h, d, 2), mat, 0, h / 2, 0, g);
  const rf = add(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.5, 1.8, 4), M.roof, 0, h + 0.9, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
  add(box(0.9, 1.8, 0.1), M.door, 0, 0.9, d / 2 + 0.03, g, { cast: false });
  for (const s of [-1, 1]) add(box(0.6, 0.7, 0.1), M.window, s * w * 0.3, h * 0.62, d / 2 + 0.03, g, { cast: false });
  houses.push(g); return g;
};
const rh = P.rng(12);
[[-34, -12], [-41, 9], [-48, -14], [-56, 6], [-63, -20], [-70, 0], [-52, 24], [-75, 18]].forEach(([x, z], i) =>
  house(x, z, 4 + rh() * 3, 4 + rh() * 2.5, 3.2 + rh() * 2.4, rh() * 0.6 - 0.3 + (z > 0 ? Math.PI : 0), i % 2 ? M.plaster : M.plaster2));
[[34, 14], [42, 24], [36, -30], [48, 32], [30, 30]].forEach(([x, z], i) => house(x, z, 4 + rh() * 3, 4 + rh() * 2, 3 + rh() * 2, rh() * 3, i % 2 ? M.plaster2 : M.plaster));
// trees
const cypress = (x, z, h = 7, y = DECK) => { const g = new THREE.Group(); g.position.set(x, y, z); world.add(g); add(new THREE.CylinderGeometry(0.15, 0.2, 1, 6), M.trunk, 0, 0.5, 0, g); const c = add(new THREE.SphereGeometry(1, 10, 10), M.cypress, 0, 0.9 + h / 2, 0, g); c.scale.set(0.95, h / 2, 0.95); return g; };
const pine = (x, z, h = 6, y = DECK) => { const g = new THREE.Group(); g.position.set(x, y, z); world.add(g); const t = add(new THREE.CylinderGeometry(0.2, 0.3, h, 6), M.trunk, 0, h / 2, 0, g); t.rotation.z = 0.08; const c = add(new THREE.SphereGeometry(1, 12, 8), M.pine, 0.3, h + 0.3, 0, g); c.scale.set(3.2, 1.1, 3.2); return g; };
const rt = P.rng(44);
for (let i = 0; i < 34; i++) { const x = -(24 + rt() * 70), z = (rt() - 0.5) * 120; if (Math.abs(z) < 5 && x > -60) continue; (i % 3 ? cypress : pine)(x, z, 5 + rt() * 4); }
for (let i = 0; i < 30; i++) { const x = 24 + rt() * 70, z = (rt() - 0.5) * 140; if (Math.abs(z) < 5 && x < 60) continue; if (Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 22) continue; (i % 3 ? cypress : pine)(x, z, 5 + rt() * 4); }
for (let i = 0; i < 8; i++) { const a = rt() * 6.28; cypress(TEMPLE.x + Math.cos(a) * 16, TEMPLE.z + Math.sin(a) * 14, 6 + rt() * 3, 13); }
for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; if (s < 0) { rt(); rt(); rt(); continue; } add(new THREE.SphereGeometry(0.9 + rt() * 0.8, 10, 8), M.bush, s * (21.5 + rt() * 12), DECK + 0.3, (rt() - 0.5) * 60, world).scale.y = 0.7; }
// rolling hills + mountains (far)
for (let i = 0; i < 16; i++) { const a = rt() * Math.PI * 2, d = 160 + rt() * 160; const h = add(new THREE.SphereGeometry(40 + rt() * 40, 20, 10), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d, -12, Math.sin(a) * d, world, { cast: false }); h.scale.y = 0.5 + rt() * 0.3; }
for (let i = 0; i < 14; i++) { const a = rt() * Math.PI * 2, d = 520 + rt() * 200, hh = 120 + rt() * 120, r_ = 110 + rt() * 70; const g = new THREE.Group(); g.position.set(Math.cos(a) * d, -5, Math.sin(a) * d); world.add(g); add(new THREE.ConeGeometry(r_, hh, 7), M.mount, 0, hh / 2, 0, g, { cast: false }); add(new THREE.ConeGeometry(r_ * 0.3, hh * 0.3, 7), M.snow, 0, hh * 0.86, 0, g, { cast: false }); }

// clouds: painted billboards far away (no fog, no ink)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 280 + r() * 200, Math.sin(a) * d); m.scale.setScalar(140 + r() * 80);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ============================================================================
// MODERN CITY WORLD (the always-on default environment — SKILL.md §6.6).
// Ground at y = 0; road runs along X; camera stages from +Z. Toggle via
// worldAt(f) = { scene: 'city' | 'bridge' | 'room', night, traffic, ... }.
// ============================================================================
const city = new THREE.Group(); scene.add(city); city.visible = false;
const Mcity = {
  asphalt: toon({ color: '#3a3d44' }), line: toon({ color: '#e8e4d8' }), walk: texM(P.stone(9), 24, 24),
  kerb: toon({ color: '#9a978e' }), bA: texM(P.plaster(7), 1, 1), bB: texM(P.plaster(16, 30), 1, 1), bC: texM(P.stone(6), 1, 1),
  win: toon({ color: '#26303e' }), winLit: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#3a4a5e', emissive: '#e8c878', emissiveIntensity: 0.85 }),
  glass: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#a8c9d6', emissive: '#cfe4ee', emissiveIntensity: 0.12 }),
  awn: toon({ color: '#c0303a' }), awnG: toon({ color: '#3f7a4a' }), sign: (c) => new THREE.MeshToonMaterial({ gradientMap: grad, color: c, emissive: c, emissiveIntensity: 0.8 }),
  carA: toon({ color: '#c0303a' }), carB: toon({ color: '#3f6fb5' }), carC: toon({ color: '#e8b13a' }), carD: toon({ color: '#e8e4da' }),
  tyre: toon({ color: '#1d1f24' }), head: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#fff6d8', emissive: '#fff6d8', emissiveIntensity: 1.4 }),
  tail: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#7d1d22', emissive: '#ff5040', emissiveIntensity: 1.2 }),
  pole: toon({ color: '#4a4e56' }), lamp: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#fff2c8', emissive: '#ffe9a8', emissiveIntensity: 1.5 }),
  green: toon({ color: '#5d8a3a' }), bark: toon({ color: '#6a4a32' }), metal: toon({ color: '#8d949c' }),
};
{ // ground under everything, road surface + markings + sidewalks + crossings
  const lot = add(new THREE.PlaneGeometry(300, 240), Mcity.walk, 0, 0, 0, city, { cast: false }); lot.rotation.x = -Math.PI / 2;
  const road = add(new THREE.PlaneGeometry(260, 13), Mcity.asphalt, 0, 0.02, 0, city, { cast: false }); road.rotation.x = -Math.PI / 2;
  for (let x = -128; x < 128; x += 4.2) { const d = add(box(2.0, 0.03, 0.16), Mcity.line, x, 0.045, 0, city, { cast: false }); }
  for (let z = -5.4; z <= 5.4; z += 0.9) { add(box(0.5, 0.03, 1.3), Mcity.line, -9, 0.05, z, city, { cast: false }); add(box(0.5, 0.03, 1.3), Mcity.line, 9, 0.05, z, city, { cast: false }); }
  for (const s of [-1, 1]) {
    add(tbox(260, 0.16, 4.6, 3), Mcity.walk, 0, 0.08, s * 8.9, city, { cast: false });
    add(tbox(260, 0.2, 0.35, 2), Mcity.kerb, 0, 0.09, s * 6.7, city);
    for (let x = -126; x < 126; x += 3.0) add(box(0.14, 0.1, 0.14), Mcity.kerb, x, 0.24, s * 6.62, city); // kerb ticks
  }
}
// buildings (two rows) with shopfronts, awnings, signs, lit windows
const cityWindows = [];
{
  const r = P.rng(77);
  const bld = (x0, z, w, d, h, mat, sgn) => {
    const g = new THREE.Group(); g.position.set(x0, 0, z); city.add(g);
    add(tbox(w, h, d, 3), mat, 0, h / 2, 0, g);
    add(tbox(w + 0.5, 0.4, d + 0.5, 2), Mcity.kerb, 0, h + 0.1, 0, g);            // roof lip
    const fz = z > 0 ? -d / 2 - 0.06 : d / 2 + 0.06;                              // street-side face
    const cols = Math.max(2, Math.round(w / 2.4)), rows = Math.max(2, Math.round(h / 3.0));
    for (let i = 0; i < cols; i++) for (let j = 1; j < rows; j++) {
      const lit = r() < 0.22;
      const win = add(box(1.0, 1.35, 0.12), lit ? Mcity.winLit : Mcity.win, -w / 2 + (i + 0.5) * w / cols, 3.1 + j * (h - 3.6) / rows, fz, g, { cast: false });
      if (lit) cityWindows.push(win);
    }
    // ground floor: shopfront glass + awning + sign (2 shops on wide buildings, 1 door otherwise)
    const shops = w > 11 ? 2 : 1;
    for (let k = 0; k < shops; k++) {
      const cx = -w / 2 + (k + 0.5) * w / shops, sw = w / shops - 1.2;
      add(box(sw, 2.5, 0.14), Mcity.glass, cx, 1.35, fz, g, { cast: false });
      const aw = add(box(sw + 0.6, 0.14, 1.5), k % 2 ? Mcity.awn : Mcity.awnG, cx, 2.85, fz + (z > 0 ? 0.7 : -0.7), g); aw.rotation.x = (z > 0 ? 1 : -1) * 0.16;
      const col = ['#e8b13a', '#c0303a', '#3f7a4a', '#e86e78'][Math.floor(r() * 4)];
      const sign = add(box(sw * 0.8, 0.6, 0.12), Mcity.sign(col), cx, 3.7, fz, g, { cast: false });
      cityWindows.push(sign);
    }
    add(box(1.1, 2.4, 0.14), M.door, shops === 1 ? 0 : w / 2 - 0.9, 1.2, fz, g, { cast: false });
    // facade dressing: AC boxes
    for (let k = 0; k < 3; k++) add(box(0.8, 0.5, 0.5), Mcity.metal, (r() - 0.5) * w * 0.8, 3 + r() * (h - 4), fz + (z > 0 ? -0.2 : 0.2), g, { cast: false });
    return g;
  };
  // two rows of buildings facing the street
  for (const zb of [17.5, -17.5]) {
    let x = -118;
    while (x < 118) {
      const w = 10 + r() * 7, h = 8 + r() * 12, d = 9 + r() * 4;
      bld(x + w / 2, zb > 0 ? zb + d / 2 : zb - d / 2, w, d, h, [Mcity.bA, Mcity.bB, Mcity.bC][Math.floor(r() * 3)], zb > 0 ? 1 : -1);
      x += w + 1.5 + r() * 3;
    }
  }
  // far skyline silhouettes
  for (let i = 0; i < 26; i++) { const bw = 8 + r() * 14, bh = 14 + r() * 30; add(tbox(bw, bh, bw, 4), i % 2 ? Mcity.bC : Mcity.bB, -150 + r() * 300, bh / 2, (r() < 0.5 ? -1 : 1) * (55 + r() * 70), city, { cast: false }); }
  // street trees on the sidewalks — VOICE short: north-side trees REMOVED (they stood
  // at z=-9.6 right in the S4/S8 framings: x=-14 beside the truth-mic hero, x=34
  // overlapping FRIEND2). South-side trees stay (behind the camera in this short).
  for (let i = 0; i < 10; i++) { const sx = -110 + i * 24, s = i % 2 ? 1 : -1; if (s < 0) continue; const tr = add(new THREE.CylinderGeometry(0.12, 0.16, 1.6, 8), Mcity.bark, sx, 0.9, s * 9.6, city); const cr = add(new THREE.SphereGeometry(1.15, 10, 8), Mcity.green, sx, 2.5, s * 9.6, city); cr.scale.set(1.2, 0.9, 1.2); }
}
// streetlights, traffic lights, benches, bins
for (let i = 0; i < 8; i++) {
  const x = -105 + i * 30, s = i % 2 ? 1 : -1;
  add(new THREE.CylinderGeometry(0.09, 0.12, 5.6, 8), Mcity.pole, x, 2.8, s * 7.9, city);
  const arm = add(box(1.6, 0.12, 0.12), Mcity.pole, x + (s > 0 ? -0.8 : 0.8), 5.5, s * 7.9, city); arm.rotation.y = Math.PI / 2;
  const head = add(box(0.5, 0.16, 0.3), Mcity.pole, x + (s > 0 ? -1.5 : 1.5), 5.45, s * 7.9, city);
  add(box(0.36, 0.08, 0.22), Mcity.lamp, x + (s > 0 ? -1.5 : 1.5), 5.36, s * 7.9, city, { cast: false });
}
{ // traffic light at the crossing
  add(new THREE.CylinderGeometry(0.09, 0.11, 3.4, 8), Mcity.pole, -10.8, 1.7, 8.6, city);
  add(box(0.4, 1.1, 0.3), Mcity.pole, -10.8, 3.6, 8.6, city);
  [['#c0303a', 3.95], ['#e8b13a', 3.6], ['#3f7a4a', 3.25]].forEach(([c, y]) => add(box(0.22, 0.22, 0.1), Mcity.sign(c), -10.8, y, 8.44, city, { cast: false }));
}
for (let i = 0; i < 5; i++) { const x = -80 + i * 38, s = i % 2 ? 1 : -1; if (s < 0) continue; // VOICE short: north-side benches removed — x=-4 sat directly behind the fork hero, x=34 occluded FRIEND2's legs
  add(tbox(1.8, 0.08, 0.5, 1), M.wood, x, 0.55, s * 10.4, city); add(tbox(1.8, 0.5, 0.08, 1), M.wood, x, 0.5, s * 10.65, city);
  add(new THREE.CylinderGeometry(0.26, 0.22, 0.8, 10), Mcity.metal, x + 2.2, 0.5, s * 10.3, city);
}
// ---------- cars: parked + moving (animated in worldState) ----------
const mkCar = (col) => {
  const g = new THREE.Group();
  const body = add(tbox(2.3, 0.52, 1.06, 1), col, 0, 0.56, 0, g);
  const cab = add(tbox(1.25, 0.5, 0.98, 1), col, -0.12, 1.05, 0, g);
  add(box(1.0, 0.36, 0.86), Mcity.win, -0.12, 1.06, 0, g, { cast: false });
  const wheels = [];
  for (const [wx, wz] of [[-0.78, 0.56], [-0.78, -0.56], [0.78, 0.56], [0.78, -0.56]]) {
    const wgeo = new THREE.CylinderGeometry(0.26, 0.26, 0.18, 12); wgeo.rotateX(Math.PI / 2);
    wheels.push(add(wgeo, Mcity.tyre, wx, 0.27, wz, g));
  }
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.09, 8, 6), Mcity.head, 1.16, 0.6, s * 0.36, g, { cast: false });
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.07, 8, 6), Mcity.tail, -1.16, 0.62, s * 0.36, g, { cast: false });
  return { g, wheels };
};
const cars = [];      // moving: { g, wheels, x0, z, speed, dir }
const parked = [];    // parked: { g, wheels }
{
  const cols = [Mcity.carA, Mcity.carB, Mcity.carC, Mcity.carD];
  const r = P.rng(31);
  const specs = [[-70, 5.6, 8, 1], [-30, 5.6, 6, 1], [25, 5.6, 9, 1], [60, 5.6, 7, 1], [-55, -5.6, 7, -1], [5, -5.6, 8, -1], [75, -5.6, 6, -1]];
  for (const [x, z, sp, dir] of specs) {
    const c = mkCar(cols[Math.floor(r() * 4)]); c.g.position.set(x, 0, z); if (dir < 0) c.g.rotation.y = Math.PI; city.add(c.g);
    cars.push({ ...c, x0: x, z, speed: sp, dir, span: 260 });
  }
  for (const [x, z] of [[-90, 9.4], [-12, 9.4], [40, 9.4], [95, -9.4], [-45, -9.4]]) {
    const c = mkCar(cols[Math.floor(r() * 4)]); c.g.position.set(x, 0, z); c.g.rotation.y = (z > 0 ? 0 : Math.PI) + (r() - 0.5) * 0.06; city.add(c.g);
    parked.push(c);
  }
}

// ============================================================================
// MODERN ROOM WORLD (interior default — SKILL.md §6.6): floor, walls, window,
// sofa, coffee table, TV, shelf, lamp, rug, plant, wall art. Ground y = 0.
// ============================================================================
const room = new THREE.Group(); scene.add(room); room.visible = false;
const Mroom = {
  floor: texM(P.planks(1), 1, 8), wall: texM(P.plaster(10), 1, 1), wall2: texM(P.plaster(20, 26), 1, 1),
  sofa: toon({ color: '#7a8a6a' }), sofaD: toon({ color: '#66755a' }), table: toon({ color: '#8a5a34' }),
  rug: toon({ color: '#c26a4a' }), tv: toon({ color: '#191d24' }), screen: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#9fd4ff', emissive: '#9fd4ff', emissiveIntensity: 0.9 }),
  shadeL: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#fff2c8', emissive: '#ffe9a8', emissiveIntensity: 1.2 }),
  book: (c) => toon({ color: c }), white: toon({ color: '#f2ede2' }),
};
{
  const fl = add(new THREE.PlaneGeometry(18, 18), Mroom.floor, 0, 0.01, 0, room, { cast: false }); fl.rotation.x = -Math.PI / 2;
  add(tbox(18, 4.6, 0.3, 3), Mroom.wall, 0, 2.3, -6.5, room);                       // back wall
  add(tbox(0.3, 4.6, 18, 3), Mroom.wall2, -8.8, 2.3, 0, room);                      // side wall
  for (const [w, x, z, ry] of [[18, 0, -6.3, 0], [18, -8.6, 0, Math.PI / 2]]) add(tbox(w, 0.18, 0.06, 1), Mroom.white, x, 0.12, z, room).rotation.y = ry; // skirting
  // window on the back wall (city glow behind)
  add(tbox(3.4, 2.2, 0.14, 2), Mroom.white, 2.2, 2.6, -6.32, room);
  add(box(3.1, 1.9, 0.1), new THREE.MeshToonMaterial({ gradientMap: grad, color: '#cfe6f2', emissive: '#cfe6f2', emissiveIntensity: 0.55 }), 2.2, 2.6, -6.26, room, { cast: false });
  add(box(0.08, 1.9, 0.12), Mroom.white, 2.2, 2.6, -6.24, room, { cast: false });
  add(box(3.1, 0.08, 0.12), Mroom.white, 2.2, 2.6, -6.24, room, { cast: false });
  // sofa + cushions
  add(tbox(4.2, 0.5, 1.5, 1), Mroom.sofa, -3.4, 0.45, -4.4, room);
  add(tbox(4.2, 1.3, 0.4, 1), Mroom.sofa, -3.4, 1.0, -5.05, room);
  for (const s of [-1, 1]) add(tbox(0.4, 0.75, 1.5, 1), Mroom.sofa, -3.4 + s * 2.3, 0.6, -4.4, room);
  for (const s of [-1, 0]) add(tbox(1.7, 0.28, 1.2, 1), Mroom.sofaD, -3.4 + s * 1.85, 0.82, -4.35, room);
  // coffee table + mug + book
  add(tbox(2.0, 0.1, 1.0, 1), Mroom.table, -3.2, 0.62, -2.6, room);
  for (const [dx, dz] of [[-0.85, -0.4], [0.85, -0.4], [-0.85, 0.4], [0.85, 0.4]]) add(box(0.1, 0.55, 0.1), Mroom.table, -3.2 + dx, 0.3, -2.6 + dz, room);
  add(new THREE.CylinderGeometry(0.14, 0.12, 0.22, 12), Mcity.glass, -2.8, 0.78, -2.55, room);
  add(tbox(0.4, 0.08, 0.3, 1), Mroom.book('#3f6fb5'), -3.6, 0.72, -2.6, room);
  // TV on stand (screen emissive; flickers via worldState)
  add(tbox(1.8, 0.5, 0.5, 1), Mroom.table, 2.4, 0.3, -5.6, room);
  add(tbox(2.4, 1.4, 0.14, 1), Mroom.tv, 2.4, 1.35, -5.7, room);
  const scr = add(box(2.2, 1.2, 0.04), Mroom.screen, 2.4, 1.35, -5.6, room, { cast: false });
  // shelf + books + plant
  add(tbox(2.6, 0.08, 0.4, 1), Mroom.table, -6.2, 2.5, -6.1, room);
  const bc = ['#c0303a', '#3f7a4a', '#e8b13a', '#3f6fb5', '#8c3b4a'];
  for (let i = 0; i < 7; i++) add(box(0.09, 0.42, 0.3), Mroom.book(bc[i % 5]), -7.2 + i * 0.14, 2.78, -6.1, room, { cast: false });
  add(new THREE.CylinderGeometry(0.18, 0.14, 0.3, 10), Mroom.sofaD, -5.5, 2.7, -6.1, room);
  add(new THREE.SphereGeometry(0.28, 8, 8), Mcity.green, -5.5, 3.05, -6.1, room);
  // floor lamp + rug + wall art
  add(new THREE.CylinderGeometry(0.05, 0.16, 1.7, 8), Mcity.pole, 5.6, 0.85, -4.6, room);
  add(new THREE.ConeGeometry(0.45, 0.5, 12, 1, true), Mroom.shadeL, 5.6, 1.85, -4.6, room);
  const rug = add(new THREE.CircleGeometry(2.4, 24), Mroom.rug, -2.6, 0.03, -1.2, room, { cast: false }); rug.rotation.x = -Math.PI / 2; rug.scale.y = 0.72;
  for (const [x, y, c] of [[-4.5, 2.9, '#e8b13a'], [0.5, 3.0, '#3f7a4a']]) { add(tbox(1.1, 1.4, 0.08, 1), Mroom.white, x, y, -6.3, room, { cast: false }); add(box(0.9, 1.2, 0.05), Mroom.book(c), x, y, -6.26, room, { cast: false }); }
}



// ============================================================================
// GLASS WORLD (The Planet Where It Rains Glass): one continuous observatory
// ridge along X with stations in narration order — observatory dome + telescope,
// globe stands, lander ramp, sea panel, particle display, wind rail, rain
// contrast, glass storm. The deep-blue planet disc hangs in the sky north-west;
// the parent star glows low on the eastern horizon.
// Driven by worldAt fields: planetK, heatK, seaK, particleK, windK, dropK,
// steamK, glassK. Ground y = 0; actors stand at z ~ -11 on the north strip.
// ============================================================================
const glass = new THREE.Group(); scene.add(glass); glass.visible = false;
// painted canvas textures (own, deterministic)
const paintPlanet = () => { // deep-blue banded planet: cobalt body, bright equatorial haze band, dark poles
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#0a1a5a'); grd.addColorStop(0.25, '#1a4ad8'); grd.addColorStop(0.42, '#3a7af0');
  grd.addColorStop(0.5, '#7ab8f8'); grd.addColorStop(0.58, '#3a7af0'); grd.addColorStop(0.75, '#1a4ad8'); grd.addColorStop(1, '#0a1a5a');
  g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
  const r = P.rng(7);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.12})`;
    g.beginPath(); g.ellipse(r() * 512, 90 + r() * 76, 20 + r() * 50, 3 + r() * 6, 0, 0, 7); g.fill(); }
  return c;
};
const paintEarth = () => { // blue oceans, green-brown continents, white cloud swirls
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#2a6ab8'; g.fillRect(0, 0, 256, 128);
  const r = P.rng(11);
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#3f7a4a' : '#7a8a4a';
    g.beginPath(); g.ellipse(r() * 256, r() * 128, 12 + r() * 22, 8 + r() * 14, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.4})`;
    g.beginPath(); g.ellipse(r() * 256, r() * 128, 10 + r() * 26, 2 + r() * 4, 0, 0, 7); g.fill(); }
  return c;
};
const paintSea = () => { // calm blue ocean vista with a sun glint path
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#a8d0f0'); grd.addColorStop(0.35, '#5a9ad8'); grd.addColorStop(1, '#1a4a8a');
  g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
  const r = P.rng(21);
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.25})`;
    g.beginPath(); g.ellipse(r() * 512, 40 + r() * 200, 14 + r() * 40, 2 + r() * 3, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,244,214,0.85)'; g.beginPath(); g.ellipse(256, 128, 60, 10, 0, 0, 7); g.fill(); // sun glint
  g.fillStyle = 'rgba(255,244,214,0.5)'; g.beginPath(); g.ellipse(256, 150, 90, 7, 0, 0, 7); g.fill();
  return c;
};
const Mglass = {
  ground: texM(P.dirt(7), 30, 20, '#6a6a78'),
  walk: toon({ color: '#8a8a96' }),
  rock: toon({ color: '#4a4a58' }),
  rockFar: toon({ color: '#8a9ab8' }),
  dome: toon({ color: '#e8e8ee' }),
  drum: texM(P.plaster(8), 1, 1, '#c8c8d2'),
  tube: toon({ color: '#8a94a8' }),
  tubeDark: toon({ color: '#3a3a4a' }),
  pedestal: toon({ color: '#9a94a8' }),
  planetMat: new THREE.MeshBasicMaterial({ map: P.tex(paintPlanet()), fog: false }),
  planetHalo: new THREE.MeshBasicMaterial({ color: '#6aa8f0', transparent: true, opacity: 0.28, fog: false }),
  earthMat: new THREE.MeshBasicMaterial({ map: P.tex(paintEarth()), fog: false }),
  planetGlobeMat: new THREE.MeshBasicMaterial({ map: P.tex(paintPlanet()), fog: false }),
  lander: toon({ color: '#c8c8c8' }),
  landerDark: toon({ color: '#5a5a64' }),
  scorch: new THREE.MeshBasicMaterial({ color: '#1a1210', transparent: true, opacity: 0.9 }),
  heatGlow: new THREE.MeshBasicMaterial({ color: '#ff7a30', transparent: true, opacity: 0 }),
  seaMat: new THREE.MeshBasicMaterial({ map: P.tex(paintSea()), transparent: true, opacity: 1 }),
  hazeMat: new THREE.MeshBasicMaterial({ color: '#c8d8e8', transparent: true, opacity: 0 }), // pale haze: the dissolve must read as different from the sea
  frame: toon({ color: '#3a3f4a' }),
  column: new THREE.MeshBasicMaterial({ color: '#b8d8f0', transparent: true, opacity: 0.28 }),
  columnBase: toon({ color: '#7a8494' }),
  shard: new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.95 }),
  shardHot: new THREE.MeshBasicMaterial({ color: '#ff9a50', transparent: true, opacity: 0.9 }),
  particle: new THREE.MeshBasicMaterial({ color: '#e8f4ff', transparent: true, opacity: 0.95 }),
  rail: toon({ color: '#8a94a8' }),
  post: toon({ color: '#6a4a32' }),
  puff: new THREE.MeshBasicMaterial({ color: '#d8e0e8', transparent: true, opacity: 0.95, fog: false }), // grey-blue cloud, not a white balloon
  drop: new THREE.MeshBasicMaterial({ color: '#7ab8e8', transparent: true, opacity: 0.95 }),
  steam: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 }),
};
{ // ground + walkway (extend far beyond every framing)
  const g = add(new THREE.PlaneGeometry(800, 900), Mglass.ground, 0, 0, -300, glass, { cast: false }); g.rotation.x = -Math.PI / 2; g.receiveShadow = false; // spans x -400..+400, z -750..+150; receiveShadow OFF: the sun's shadow camera covers only +/-38 m around the focus, so ground beyond it fell into false shadow and rendered as a black band at the horizon (pixel-sampled: (30,25,31) at 42-67 m vs brown (52,39,28) inside the frustum)
  const w = add(new THREE.PlaneGeometry(280, 4.2), Mglass.walk, 0, 0.02, -6.5, glass, { cast: false }); w.rotation.x = -Math.PI / 2;
  // scattered rocks along the ridge (kept clear of the hero stations)
  const r = P.rng(31);
  for (let i = 0; i < 26; i++) {
    const x = -75 + r() * 150, z = -4 - r() * 26;
    if (Math.abs(x + 52) < 5 || Math.abs(x + 40) < 4 || Math.abs(x + 28) < 5 || Math.abs(x + 16) < 4 || Math.abs(x + 4) < 4 || Math.abs(x - 8) < 4 || Math.abs(x - 20) < 4 || Math.abs(x - 32) < 5) continue;
    const s = 0.3 + r() * 0.9;
    const rock = add(new THREE.DodecahedronGeometry(s, 0), Mglass.rock, x, s * 0.4, z, glass, { cast: false });
    rock.rotation.set(r() * 3, r() * 3, r() * 3); rock.scale.y = 0.6;
  }
  // two dressing rocks near the sparse S7 rain station (the scatter skips |x-20|<4)
  for (const [rx, rz, rs] of [[17, -13, 0.55], [23, -9, 0.4]]) {
    const rock = add(new THREE.DodecahedronGeometry(rs, 0), Mglass.rock, rx, rs * 0.4, rz, glass, { cast: false });
    rock.rotation.set(1, 2, 0.5); rock.scale.y = 0.6;
  }
  for (let i = 0; i < 10; i++) { const a = r() * Math.PI * 2, d = 240 + r() * 140;
    const h = add(new THREE.SphereGeometry(40 + r() * 40, 20, 10), Mglass.rockFar, Math.cos(a) * d, -12, -20 + Math.sin(a) * d, glass, { cast: false }); h.scale.y = 0.35 + r() * 0.2; }
  for (let i = 0; i < 6; i++) { const a = r() * Math.PI, d = 520 + r() * 160, hh = 60 + r() * 40;
    add(new THREE.ConeGeometry(90 + r() * 50, hh, 7), M.mount, Math.cos(a) * d, hh / 2 - 5, -260 - Math.sin(a) * d * 0.3, glass, { cast: false }); }
}
// ---- the planet disc in the sky (north-west, on the P1 look axis) ----
const planetDisc = new THREE.Group(); planetDisc.position.set(-124, 24, -95); glass.add(planetDisc);
const planetBall = add(new THREE.SphereGeometry(16, 32, 24), Mglass.planetMat, 0, 0, 0, planetDisc, { cast: false });
const planetHalo = add(new THREE.SphereGeometry(17.2, 32, 24), Mglass.planetHalo, 0, 0, 0, planetDisc, { cast: false });
planetHalo.userData.ndSkip = true;
// stars: small white points parented to the sky sphere (visible in this night scene)
{
  const n = 400, pos = new Float32Array(n * 3), r = P.rng(41);
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, e = r() * Math.PI * 0.45 + 0.05;
    pos[i * 3] = Math.cos(a) * Math.cos(e) * 1150; pos[i * 3 + 1] = Math.sin(e) * 1150; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 1150; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 3.2, sizeAttenuation: false, transparent: true, opacity: 1.0, fog: false }));
  stars.userData.ndSkip = true; sky.add(stars);
}
// ---- S1 observatory: white dome + drum + telescope tube on a mount ----
{
  const g = new THREE.Group(); g.position.set(-52, 0, -17); glass.add(g);
  add(new THREE.CylinderGeometry(3.2, 3.4, 2.2, 16), Mglass.drum, 0, 1.1, 0, g);
  const dome = add(new THREE.SphereGeometry(3.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), Mglass.dome, 0, 2.2, 0, g);
  add(box(0.6, 1.6, 0.2), Mglass.tubeDark, 0.8, 3.6, 3.1, g, { cast: false }); // dome slit (narrow — a wide black slab read as a monolith)
  add(box(1.2, 1.6, 0.15), Mglass.tubeDark, 0, 0.8, 3.45, g, { cast: false }); // door
}
const telescope = new THREE.Group(); telescope.position.set(-52, 1.2, -13.2); telescope.rotation.z = 0.7; glass.add(telescope);
// (No 3D tube and no mount post: the hero's card-drawn tube IS the telescope at
// this station — a 3D tube doubled it, and the post read as a stray grey pillar.)
// ---- S2 globe stands: Earth globe + HD 189733b globe on pedestals, flanking the hero (not behind his head) ----
for (const [x, mat] of [[-41.3, Mglass.earthMat], [-38.7, Mglass.planetGlobeMat]]) {
  add(new THREE.CylinderGeometry(0.22, 0.3, 1.0, 10), Mglass.pedestal, x, 0.5, -11.3, glass);
  const gl = add(new THREE.SphereGeometry(0.38, 24, 18), mat, x, 1.45, -11.3, glass, { cast: false });
  gl.userData.spin = true;
}
// ---- S3 lander: body + legs + ramp down to the ridge + scorched patch ----
const lander = new THREE.Group(); lander.position.set(-28, 0, -14.5); glass.add(lander);
add(tbox(1.8, 1.3, 1.8, 1), Mglass.lander, 0, 1.35, 0, lander);
add(tbox(1.2, 0.5, 1.2, 1), Mglass.landerDark, 0, 0.55, 0, lander);
add(box(1.4, 0.4, 0.06), Mglass.tubeDark, 0, 1.6, 0.93, lander, { cast: false }); // window strip (the plain box read as cardboard)
add(box(0.5, 0.08, 0.5), Mglass.rail, -0.5, 2.05, -0.3, lander, { cast: false }); // roof dish base
add(new THREE.CylinderGeometry(0.02, 0.3, 0.25, 12), Mglass.tubeDark, -0.5, 2.2, -0.3, lander, { cast: false }); // dish
for (const [sx, sz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) {
  const leg = add(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), Mglass.rail, sx, 0.45, sz, lander); leg.rotation.z = sx > 0 ? -0.25 : 0.25;
}
const ramp = add(new THREE.PlaneGeometry(1.1, 2.6), Mglass.landerDark, -28, 0.35, -12.2, glass, { cast: false });
ramp.rotation.x = -Math.PI / 2 + 0.35; ramp.rotation.z = 0;
const scorch = add(new THREE.CircleGeometry(2.6, 24), Mglass.scorch, -28, 0.03, -12.5, glass, { cast: false });
scorch.rotation.x = -Math.PI / 2;
const heatGlow = add(new THREE.CircleGeometry(2.0, 24), Mglass.heatGlow, -28, 0.05, -12.5, glass, { cast: false });
heatGlow.rotation.x = -Math.PI / 2; heatGlow.userData.ndSkip = true;
// ---- S4 sea panel: framed calm-ocean vista that dissolves into haze (smaller + further back so it stops filling the frame like a billboard) ----
const seaFrame = new THREE.Group(); seaFrame.position.set(-16, 0, -15); glass.add(seaFrame);
add(tbox(3.8, 2.5, 0.18, 1), Mglass.frame, 0, 1.45, 0, seaFrame);
const seaPanel = add(new THREE.PlaneGeometry(3.4, 2.1), Mglass.seaMat, -16, 1.45, -14.88, glass, { cast: false });
seaPanel.userData.ndSkip = true;
const seaHaze = add(new THREE.PlaneGeometry(3.4, 2.1), Mglass.hazeMat, -16, 1.45, -14.86, glass, { cast: false });
seaHaze.userData.ndSkip = true;
// ---- S5 particle display: glass column with swirling silicate particles + shard on the stand ----
const particleGroup = new THREE.Group(); particleGroup.position.set(-4, 0, -13.2); glass.add(particleGroup);
add(new THREE.CylinderGeometry(0.35, 0.45, 0.8, 12), Mglass.columnBase, 0, 0.4, 0, particleGroup); // slim base: the wide one read as a giant grey bin
const particleColumn = add(new THREE.CylinderGeometry(0.5, 0.5, 1.9, 16, 1, true), Mglass.column, 0, 2.05, 0, particleGroup, { cast: false });
particleColumn.userData.ndSkip = true;
const particleSwirl = new THREE.Group(); particleSwirl.position.set(0, 2.05, 0); particleGroup.add(particleSwirl);
{
  const r = P.rng(51);
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, rr = 0.1 + r() * 0.28, y = (r() - 0.5) * 1.6;
    const pt = add(new THREE.TetrahedronGeometry(0.07 + r() * 0.05), Mglass.particle, Math.cos(a) * rr, y, Math.sin(a) * rr, particleSwirl, { cast: false });
    pt.userData.ndSkip = true;
  }
}
const shardStand = add(new THREE.OctahedronGeometry(0.22), Mglass.shard, -4, 1.35, -11.9, glass, { cast: false });
shardStand.scale.set(1, 1.8, 0.5); shardStand.userData.ndSkip = true;
// ---- S6 wind rail + anemometer ----
{
  const g = new THREE.Group(); g.position.set(8, 0, -12.2); glass.add(g);
  add(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), Mglass.rail, -1.1, 1.0, 0, g);
  add(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), Mglass.rail, 1.1, 1.0, 0, g);
  // (No 3D rail bar: the hero's card-drawn rail IS the grip surface — the 3D bar
  // ran diagonally across the frame behind him and read as a stray pipe. Posts stay.)
  // const bar = add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), Mglass.rail, 0, 1.05, 0, g); bar.rotation.z = Math.PI / 2;
}
const anemometer = new THREE.Group(); anemometer.position.set(10.5, 0, -12.5); glass.add(anemometer);
add(new THREE.CylinderGeometry(0.07, 0.09, 2.2, 8), Mglass.rail, 0, 1.1, 0, anemometer);
const anemoCups = new THREE.Group(); anemoCups.position.set(0, 2.3, 0); anemometer.add(anemoCups);
for (let i = 0; i < 3; i++) {
  const a = (i / 3) * Math.PI * 2;
  const arm = add(box(0.7, 0.04, 0.04), Mglass.rail, Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35, anemoCups, { cast: false });
  arm.rotation.y = -a;
  add(new THREE.SphereGeometry(0.12, 10, 8), Mglass.tubeDark, Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7, anemoCups, { cast: false });
}
// ---- S7 rain contrast: small cloud puff overhead + falling drop + steam (puff shrunk: it read as a giant white balloon) ----
const puffGroup = new THREE.Group(); puffGroup.position.set(19.5, 4.8, -12.8); glass.add(puffGroup); // above the hero, on the P8 look axis (at 22,5.2,-15 it fell outside the frame)
for (const [dx, dy, s] of [[-0.3, 0, 0.4], [0, 0.15, 0.5], [0.32, 0, 0.36]]) {
  const puff = add(new THREE.SphereGeometry(s, 12, 8), Mglass.puff, dx, dy, 0, puffGroup, { cast: false });
  puff.userData.ndSkip = true;
}
const dropMesh = add(new THREE.SphereGeometry(0.09, 10, 8), Mglass.drop, 20.5, 4.8, -12.6, glass, { cast: false });
dropMesh.scale.set(1, 1.6, 1); dropMesh.visible = false; dropMesh.userData.ndSkip = true;
const steamMesh = add(new THREE.SphereGeometry(0.16, 10, 8), Mglass.steam, 20, 1.1, -11.6, glass, { cast: false });
steamMesh.userData.ndSkip = true;
// ---- S8 glass storm: wooden post with shards stuck quivering in it ----
const stormPost = new THREE.Group(); stormPost.position.set(34.5, 0, -12.3); glass.add(stormPost);
add(tbox(0.35, 2.2, 0.35, 1), Mglass.post, 0, 1.1, 0, stormPost);
const stuckShards = [];
for (const [dx, dy, rz] of [[-0.1, 1.7, 0.5], [0.12, 1.35, -0.4], [0, 1.0, 0.35]]) {
  const sh = add(new THREE.OctahedronGeometry(0.16), Mglass.shard, dx, dy, 0.22, stormPost, { cast: false });
  sh.scale.set(2.2, 0.5, 0.5); sh.rotation.z = rz; sh.userData.baseRz = rz; sh.userData.ndSkip = true; stuckShards.push(sh);
}
// wind sock near the storm station, moved east out of the P9 framing's left edge (it read as a stray red arrow) + shrunk
const windSock = new THREE.Group(); windSock.position.set(38.5, 0, -14); glass.add(windSock);
add(new THREE.CylinderGeometry(0.06, 0.08, 3.0, 8), Mglass.rail, 0, 1.5, 0, windSock);
const sockCone = add(new THREE.ConeGeometry(0.22, 1.1, 10, 1, true), toon({ color: '#c06048' }), 0.65, 3.0, 0, windSock, { cast: false });
sockCone.rotation.z = -Math.PI / 2;

// ============================================================================
// VOICE WORLD ("Why You Hate the Sound of Your Own Voice"): props layered onto
// the kit's city street — the street itself is the continuous map; these props
// are the stations in narration order along the north sidewalk (z ≈ -10):
// bench (S1) -> handheld mic (S2) -> cheap speaker on a crate (S3) ->
// studio "truth" mic + green check board (S4) -> AIR/BONE signpost (S5) ->
// ear display panel (S6) -> skull display panel (S7) -> Earth globe (S9).
// The two-paths mechanism is colour-coded throughout: AIR = thin fast BLUE
// rings travelling OUTSIDE the head; BONE = thick slow ORANGE rings travelling
// INSIDE the skull panel. Driven by worldAt fields: playK, cringeK, micK,
// shakeK, truthK, forkK, airK, boneK, listenK, globeK.
// ============================================================================
const voice = new THREE.Group(); scene.add(voice); voice.visible = false;
const tubeBetween = (a, b, r, mat, parent) => { // thin cylinder stretched between two points
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = add(new THREE.CylinderGeometry(r, r, len, 8), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, parent, { cast: false });
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
};
const paintLabel = (text, bg, fg) => { // arrow-board label, e.g. "AIR ->"
  const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 80); g.fillStyle = fg; g.font = 'bold 44px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 42); return c;
};
const paintEar = () => { // side-view ear, sound entering from the LEFT: pinna -> canal -> eardrum -> ossicles -> cochlea
  // ROUND 2 (f575): the canal + cochlea sat at canvas x 300-460 — off-frame right in the narrow portrait framing. Everything now fits in canvas x 40-380.
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e8f0f8'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#2a2a34'; g.fillStyle = '#f5c9a0'; g.lineWidth = 6; g.lineCap = 'round';
  // pinna: outer helix + inner ridge + lobe (BIG — fills the left 60% of the canvas)
  g.beginPath(); g.ellipse(170, 125, 70, 92, -0.15, Math.PI * 0.15, Math.PI * 1.85); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(170, 125, 48, 66, -0.15, Math.PI * 0.2, Math.PI * 1.8); g.stroke();
  g.beginPath(); g.ellipse(155, 200, 28, 22, 0, 0, 7); g.fill(); g.stroke(); // earlobe
  // concha bowl + SHORT canal stub running right to the eardrum
  g.beginPath(); g.ellipse(200, 128, 24, 28, 0, 0, 7); g.fillStyle = '#e8b88a'; g.fill(); g.stroke();
  g.fillStyle = '#f5c9a0';
  g.beginPath(); g.moveTo(218, 115); g.lineTo(298, 122); g.lineTo(298, 142); g.lineTo(218, 148); g.closePath(); g.fill(); g.stroke();
  // eardrum disc
  g.beginPath(); g.ellipse(304, 132, 9, 20, 0, 0, 7); g.fillStyle = '#d8a878'; g.fill(); g.stroke();
  // ossicles: three tiny bones (malleus, incus, stapes)
  g.fillStyle = '#8a6a4a';
  g.beginPath(); g.arc(326, 126, 6, 0, 7); g.fill();
  g.beginPath(); g.arc(342, 136, 5, 0, 7); g.fill();
  g.beginPath(); g.arc(356, 128, 4, 0, 7); g.fill();
  // cochlea: small 2.5-turn snail spiral BELOW the canal (inside the visible zone)
  g.strokeStyle = '#3a6ab8'; g.lineWidth = 6;
  g.beginPath();
  for (let a = 0; a <= Math.PI * 5; a += 0.25) { const r = 20 - a * 2; const x = 330 + Math.cos(a) * r, y = 200 + Math.sin(a) * r * 0.85; a === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke();
  g.fillStyle = '#2a2a34'; g.font = 'bold 26px sans-serif'; g.textAlign = 'left';
  g.fillText('AIR', 20, 36); g.fillText('cochlea', 300, 240);
  return c;
};
const paintSkull = () => { // side-profile skull, facing LEFT: cranium dome, eye socket, teeth, jaw, cochlea
  // ROUND 2 (f650): the skull sat at canvas x 150-396 — its face/teeth/jaw were off-frame right. Redrawn smaller, centred at canvas x 180 (spans 60-320, inside the visible zone).
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#f0e8d8'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#2a2a34'; g.fillStyle = '#f8f4ea'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
  // cranium dome + face profile
  g.beginPath(); g.moveTo(110, 235); g.lineTo(110, 150);
  g.arc(185, 135, 75, Math.PI * 0.95, Math.PI * 1.98); // dome
  g.lineTo(255, 60); g.lineTo(280, 75); g.lineTo(275, 105); // brow -> nose bridge
  g.lineTo(283, 122); g.lineTo(270, 135); // nose tip -> under nose
  g.lineTo(280, 160); g.lineTo(262, 170); // upper lip -> mouth
  g.lineTo(270, 195); g.lineTo(240, 208); g.lineTo(210, 228); g.closePath(); g.fill(); g.stroke();
  // eye socket
  g.beginPath(); g.ellipse(235, 115, 18, 14, 0, 0, 7); g.fillStyle = '#2a2a34'; g.fill();
  // teeth row
  g.fillStyle = '#ffffff'; g.strokeStyle = '#2a2a34'; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) g.fillRect(228 + i * 8, 178, 7, 11);
  // mandible (lower jaw) hinged at the ear
  g.beginPath(); g.moveTo(210, 228); g.lineTo(125, 228); g.lineTo(118, 205); g.lineTo(170, 195); g.lineTo(210, 205); g.closePath();
  g.fillStyle = '#efe6d0'; g.fill(); g.strokeStyle = '#2a2a34'; g.lineWidth = 5; g.stroke();
  // temporal bone + cochlea (where the bone route ends)
  g.beginPath(); g.ellipse(165, 145, 12, 9, 0, 0, 7); g.fillStyle = '#d8c8a8'; g.fill(); g.stroke();
  g.strokeStyle = '#e06a1a'; g.lineWidth = 5;
  g.beginPath();
  for (let a = 0; a <= Math.PI * 5; a += 0.25) { const r = 16 - a * 1.6, x = 165 + Math.cos(a) * r, y = 145 + Math.sin(a) * r * 0.85; a === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke();
  g.fillStyle = '#2a2a34'; g.font = 'bold 26px sans-serif'; g.textAlign = 'left';
  g.fillText('BONE', 20, 36); g.fillText('cochlea', 250, 242);
  return c;
};
const Mvoice = {
  micBody: toon({ color: '#3a3f4a' }), micGrille: toon({ color: '#8a94a8' }), stand: toon({ color: '#2a2d34' }),
  crate: toon({ color: '#8a6a42' }), speaker: toon({ color: '#3a3f4a' }), speakerDark: toon({ color: '#1a1d24' }),
  frame: toon({ color: '#3a3f4a' }), benchWood: toon({ color: '#7a5434' }),
  earMat: new THREE.MeshBasicMaterial({ map: P.tex(paintEar()), transparent: false }),
  skullMat: new THREE.MeshBasicMaterial({ map: P.tex(paintSkull()), transparent: false }),
  checkMat: new THREE.MeshBasicMaterial({ color: '#2a8a3a', transparent: true, opacity: 0 }), // green check: lights on "truth."
  checkBoard: toon({ color: '#2a2d34' }),
  airRing: new THREE.MeshBasicMaterial({ color: '#3a7ad8', transparent: true, opacity: 0 }),
  boneRing: new THREE.MeshBasicMaterial({ color: '#e06a1a', transparent: true, opacity: 0 }),
  airLabel: new THREE.MeshBasicMaterial({ map: P.tex(paintLabel('←  AIR', '#2a5aa8', '#ffffff')) }), // ROUND 2: arrows pointed INWARD (AIR ->, <- BONE) — swapped to point outward from the fork
  boneLabel: new THREE.MeshBasicMaterial({ map: P.tex(paintLabel('BONE  →', '#c85a10', '#ffffff')) }),
};
// ---- S1 bench (hero sits/stands by it while listening) ----
{
  const g = new THREE.Group(); g.position.set(-54.5, 0, -12.8); voice.add(g);
  add(tbox(1.8, 0.08, 0.5, 1), Mvoice.benchWood, 0, 0.55, 0, g);
  add(tbox(1.8, 0.5, 0.08, 1), Mvoice.benchWood, 0, 0.5, -0.25, g);
  for (const dx of [-0.8, 0.8]) add(box(0.1, 0.55, 0.45), Mvoice.stand, dx, 0.28, 0, g);
}
// ---- S2 handheld mic on a straight stand (pole at x=-39.7 so the hero's R grab [433,486] lands on it) ----
const micStand2 = new THREE.Group(); micStand2.position.set(-39.7, 0, -10.4); voice.add(micStand2);
add(new THREE.CylinderGeometry(0.22, 0.26, 0.06, 12), Mvoice.stand, 0, 0.03, 0, micStand2);
add(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), Mvoice.stand, 0, 0.78, 0, micStand2);
tubeBetween(new THREE.Vector3(-39.7, 1.5, -10.4), new THREE.Vector3(-39.45, 1.5, -9.55), 0.025, Mvoice.stand, voice);
add(new THREE.CylinderGeometry(0.05, 0.06, 0.34, 10), Mvoice.micBody, -39.45, 1.45, -9.55, voice); // ROUND 2 (f220): the mic head sat ON the hero's face — moved 0.55 m right of his mouth, vertical
const micGrille2 = add(new THREE.SphereGeometry(0.085, 14, 10), Mvoice.micGrille, -39.45, 1.66, -9.55, voice, { cast: false });
// ---- S3 cheap speaker on a wooden crate (3D speaker hides while the hero holds the card-drawn one, f311-362) ----
const crate3 = new THREE.Group(); crate3.position.set(-28, 0, -9.3); voice.add(crate3);
add(tbox(0.45, 0.45, 0.45, 1), Mvoice.crate, 0, 0.225, 0, crate3);
const speaker3 = new THREE.Group(); speaker3.position.set(-28, 0.53, -9.3); voice.add(speaker3);
add(tbox(0.24, 0.17, 0.15, 1), Mvoice.speaker, 0, 0.085, 0, speaker3);
add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), Mvoice.speakerDark, 0, 0.085, 0.08, speaker3, { cast: false }).rotation.x = Math.PI / 2;
add(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: '#c0303a' }), 0.09, 0.14, 0.08, speaker3, { cast: false });
// ---- S4 studio condenser mic on a boom + pop filter + green check board ----
const micStand4 = new THREE.Group(); micStand4.position.set(-17.2, 0, -11); voice.add(micStand4);
add(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 12), Mvoice.stand, 0, 0.03, 0, micStand4);
add(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 8), Mvoice.stand, 0, 0.88, 0, micStand4);
tubeBetween(new THREE.Vector3(-17.2, 1.68, -11), new THREE.Vector3(-16.2, 1.55, -9.7), 0.03, Mvoice.stand, voice);
add(new THREE.CylinderGeometry(0.09, 0.1, 0.36, 12), Mvoice.micBody, -16.2, 1.45, -9.7, voice);
const micGrille4 = add(new THREE.SphereGeometry(0.12, 16, 12), Mvoice.micGrille, -16.2, 1.68, -9.7, voice, { cast: false });
const shockRing = add(new THREE.TorusGeometry(0.13, 0.015, 8, 20), Mvoice.stand, -16.2, 1.45, -9.7, voice, { cast: false });
shockRing.rotation.x = Math.PI / 2;
const popFilter = add(new THREE.CircleGeometry(0.16, 20), new THREE.MeshBasicMaterial({ color: '#1a1d24', transparent: true, opacity: 0.55, side: THREE.DoubleSide }), -16.2, 1.5, -9.42, voice, { cast: false });
popFilter.userData.ndSkip = true;
const checkBoard = new THREE.Group(); checkBoard.position.set(-16.5, 0, -12.8); voice.add(checkBoard); // ROUND 2 (f437): the board at (-13.8,-12.6) was 26deg off-axis — outside the narrow portrait frame; moved onto the look axis above the hero. ROUND 3: the 1.1 m board at x=-16 was still cut off at the right edge — shrunk to 0.9 and moved to -16.5
add(tbox(0.9, 0.9, 0.08, 1), Mvoice.checkBoard, 0, 2.0, 0, checkBoard);
const checkFace = add(new THREE.PlaneGeometry(0.8, 0.8), Mvoice.checkMat, -16.5, 2.0, -12.75, voice, { cast: false });
checkFace.userData.ndSkip = true;
// (the check mark itself is painted by the green face + a white tick drawn on a canvas below)
{
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.strokeStyle = '#ffffff'; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(28, 66); g.lineTo(54, 92); g.lineTo(102, 34); g.stroke();
  const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, opacity: 0 }));
  tick.position.set(-16.5, 2.0, -12.74); tick.userData.ndSkip = true; voice.add(tick); Mvoice.checkTick = tick.material;
}
// ---- S5 signpost: blue AIR arrow left, orange BONE arrow right ----
const signpost = new THREE.Group(); signpost.position.set(-4.6, 0, -11.0); voice.add(signpost); // ROUND 2 (f530): BONE arrow was 14.8deg off-axis — cut off; arrows shrunk 1.7->1.2 m and pulled to +/-0.65 so both fit the narrow frame
add(new THREE.CylinderGeometry(0.06, 0.08, 2.7, 8), Mvoice.stand, 0, 1.35, 0, signpost);
const airArrow = add(box(1.2, 0.5, 0.08), Mvoice.airLabel, -0.65, 2.2, 0, signpost, { cast: false });
const boneArrow = add(box(1.2, 0.5, 0.08), Mvoice.boneLabel, 0.65, 1.65, 0, signpost, { cast: false });
airArrow.userData.baseY = 2.2; boneArrow.userData.baseY = 1.65;
// ---- S6 ear display panel (framed board, painted ear) ----
const earFrame = new THREE.Group(); earFrame.position.set(8, 0, -15); voice.add(earFrame);
add(tbox(3.8, 2.5, 0.18, 1), Mvoice.frame, 0, 1.45, 0, earFrame);
const earPanel = add(new THREE.PlaneGeometry(3.4, 2.1), Mvoice.earMat, 8, 1.45, -14.88, voice, { cast: false });
earPanel.userData.ndSkip = true;
// ---- S7 skull display panel (framed board, painted skull cross-section) ----
const skullFrame = new THREE.Group(); skullFrame.position.set(19, 0, -15); voice.add(skullFrame); // ROUND 2 (f650): panel was +2.78 m off the look ray — the skull's face/teeth were off-frame; moved to x=19
add(tbox(3.8, 2.5, 0.18, 1), Mvoice.frame, 0, 1.45, 0, skullFrame);
const skullPanel = add(new THREE.PlaneGeometry(3.4, 2.1), Mvoice.skullMat, 19, 1.45, -14.88, voice, { cast: false });
skullPanel.userData.ndSkip = true;
// ---- S9 Earth globe on a stand (reuses the glass world's Earth texture) ----
const globeStand = new THREE.Group(); globeStand.position.set(44, 0, -12); voice.add(globeStand);
add(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 10), Mglass.pedestal, 0, 0.45, 0, globeStand); // ROUND 2 (f865): the 0.22/0.3 pedestal read as a big grey traffic cone — slimmed
const globeBall = add(new THREE.SphereGeometry(0.38, 24, 18), Mglass.earthMat, 44, 1.32, -12, voice, { cast: false });
globeBall.userData.ndSkip = true;
// ---- wave rings: AIR = thin fast blue tori travelling mouth -> panel (S6) and hero -> friends (S8); BONE = thick slow orange tori pulsing at the skull panel (S7) ----
const airRings = [], airRingsF = [], boneRings = [];
for (let i = 0; i < 3; i++) {
  const r = add(new THREE.TorusGeometry(0.35, 0.028, 8, 32), Mvoice.airRing.clone(), 8, 1.45, -9.8, voice, { cast: false });
  r.userData.ndSkip = true; airRings.push(r);
  const rf = add(new THREE.TorusGeometry(0.35, 0.028, 8, 32), Mvoice.airRing.clone(), 32, 1.45, -10.2, voice, { cast: false });
  rf.userData.ndSkip = true; airRingsF.push(rf);
  const rb = add(new THREE.TorusGeometry(0.5, 0.06, 8, 32), Mvoice.boneRing.clone(), 18.5, 1.5, -14.7, voice, { cast: false }); // ROUND 2 (f650): the orange rings sat at x=20, off-frame — moved onto the skull drawing
  rb.userData.ndSkip = true; boneRings.push(rb);
}

// ============================================================================
// BATTERY layer for short #6 (this short's own props on the city street):
// bench (S1) -> live % board (S2) -> battery-bar diagram panel (S3) ->
// fuel-tank panel + voltmeter dial with a LIVE 3D needle (S5) -> Li-ion
// cutaway cell with slowing ions + voltage bar (S6) -> trapped-charge panel
// with a pulsing orange core (S8). Driven by worldAt fields: pct, pctDark,
// needleDeg, ionSpeed, trapK. #5's voice props are hidden via voiceProps:false.
// ============================================================================
const batt = new THREE.Group(); scene.add(batt); batt.visible = false;
const paintBar = () => { // big battery outline + small green fill + mini dial + "?" (P3: the bar that is NOT a fuel gauge)
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e8f0f8'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#2a2a34'; g.fillStyle = '#f5f5f5'; g.lineWidth = 8; g.lineJoin = 'round';
  g.beginPath(); g.roundRect(40, 70, 300, 120, 18); g.fill(); g.stroke(); // battery body
  g.fillStyle = '#2a2a34'; g.fillRect(340, 108, 22, 44); // terminal nub
  g.fillStyle = '#3fae5a'; g.fillRect(52, 82, 52, 96); // small green fill — the "percentage" the phone reports
  g.fillStyle = '#2a2a34'; g.font = 'bold 84px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('?', 355, 130); // the guess, made visible — ROUND 2 (f367): was at canvas x=430, off-frame right; moved into the visible zone
  g.font = 'bold 26px sans-serif'; g.textAlign = 'left'; g.fillText('BATTERY', 44, 226);
  return c;
};
const paintFuel = () => { // jerrycan / fuel tank with a float gauge, crossed out in red (P5: the WRONG idea)
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e8f0f8'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#2a2a34'; g.fillStyle = '#c8b898'; g.lineWidth = 7; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(70, 60); g.lineTo(150, 60); g.lineTo(186, 96); g.lineTo(186, 196); g.lineTo(70, 196); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(96, 60); g.lineTo(110, 34); g.lineTo(140, 34); g.lineTo(140, 60); g.closePath(); g.fill(); g.stroke(); // spout
  g.strokeStyle = '#2a2a34'; g.lineWidth = 5; // float gauge: needle near EMPTY
  g.beginPath(); g.arc(128, 150, 34, Math.PI, 0); g.stroke();
  g.beginPath(); g.moveTo(128, 150); g.lineTo(104, 128); g.stroke();
  g.strokeStyle = '#c03030'; g.lineWidth = 14; g.lineCap = 'round'; // the red X: not a fuel tank
  g.beginPath(); g.moveTo(28, 28); g.lineTo(228, 228); g.moveTo(228, 28); g.lineTo(28, 228); g.stroke();
  return c;
};
const paintVoltDial = () => { // semicircular voltmeter dial: green left, amber middle, red right (P5: the REAL mechanism)
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e8f0f8'; g.fillRect(0, 0, 256, 256);
  g.lineWidth = 26; g.lineCap = 'butt';
  g.strokeStyle = '#3fae5a'; g.beginPath(); g.arc(128, 150, 82, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
  g.strokeStyle = '#e8b13a'; g.beginPath(); g.arc(128, 150, 82, Math.PI * 1.42, Math.PI * 1.58); g.stroke();
  g.strokeStyle = '#c03030'; g.beginPath(); g.arc(128, 150, 82, Math.PI * 1.58, Math.PI * 1.92); g.stroke();
  g.strokeStyle = '#2a2a34'; g.lineWidth = 4;
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.08 + i * 0.105); g.beginPath();
    g.moveTo(128 + Math.cos(a) * 66, 150 + Math.sin(a) * 66); g.lineTo(128 + Math.cos(a) * 56, 150 + Math.sin(a) * 56); g.stroke(); }
  g.fillStyle = '#2a2a34'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('V', 128, 216);
  return c;
};
const paintTrap = () => { // dark cell shell, glowing orange core, frozen ions (P8: the power was in there all along)
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#141a24'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#5a6270'; g.lineWidth = 8; g.lineJoin = 'round';
  g.beginPath(); g.roundRect(56, 48, 400, 160, 18); g.stroke(); // dark shell
  const core = g.createRadialGradient(256, 128, 8, 256, 128, 92);
  core.addColorStop(0, '#ffd890'); core.addColorStop(0.45, '#e07a20'); core.addColorStop(1, 'rgba(224,122,32,0)');
  g.fillStyle = core; g.beginPath(); g.arc(256, 128, 92, 0, 7); g.fill(); // trapped charge, glowing
  g.fillStyle = '#ffb060'; // frozen ion dots, stalled mid-cell
  for (const [x, y] of [[140, 92], [180, 168], [330, 88], [372, 166], [256, 200]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  return c;
};
const pctCanvas = document.createElement('canvas'); pctCanvas.width = 512; pctCanvas.height = 256;
const pctCtx = pctCanvas.getContext('2d');
const paintPct = (v, dark) => { // the live % board (P2): huge digits + a bar that drains as the number plunges
  const g = pctCtx;
  g.fillStyle = dark ? '#0a0c10' : '#1a2030'; g.fillRect(0, 0, 512, 256);
  g.fillStyle = dark ? '#3a4152' : v > 10 ? '#7dd8a0' : '#e8b13a';
  g.font = '900 150px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(v + '%', 256, 108);
  g.fillStyle = '#3a4152'; g.fillRect(56, 208, 400, 18); // track (max = 20%)
  g.fillStyle = dark ? '#2a2f3a' : '#7dd8a0'; g.fillRect(56, 208, 400 * (v / 20), 18);
};
paintPct(20, 0);
const Mbat = {
  frame: toon({ color: '#3a3f4a' }),
  barMat: new THREE.MeshBasicMaterial({ map: P.tex(paintBar()) }),
  fuelMat: new THREE.MeshBasicMaterial({ map: P.tex(paintFuel()) }),
  voltMat: new THREE.MeshBasicMaterial({ map: P.tex(paintVoltDial()) }),
  trapMat: new THREE.MeshBasicMaterial({ map: P.tex(paintTrap()) }),
  pctMat: new THREE.MeshBasicMaterial({ map: P.tex(pctCanvas) }),
  anode: toon({ color: '#3a3f4a' }), separator: toon({ color: '#e8e8e8' }), cathode: toon({ color: '#8a5a2a' }),
  cellBack: toon({ color: '#22262e' }), benchWood: toon({ color: '#7a5434' }),
  needleMat: new THREE.MeshBasicMaterial({ color: '#c03030' }),
  ionMat: new THREE.MeshBasicMaterial({ color: '#7db8ff' }),
  electroMat: new THREE.MeshBasicMaterial({ color: '#3a7ad8', transparent: true, opacity: 0.4 }),
  voltBarBg: toon({ color: '#22262e' }),
  voltFillMat: new THREE.MeshBasicMaterial({ color: '#3fae5a' }),
  trapGlowMat: new THREE.MeshBasicMaterial({ map: P.tex(P.radial('230,120,40', 0.55)), transparent: true, opacity: 0, depthWrite: false }),
};
Mbat.barMat.map.colorSpace = THREE.SRGBColorSpace; Mbat.pctMat.map.colorSpace = THREE.SRGBColorSpace;
// ---- S1 bench (hero stands by it while scrolling) ----
{
  const g = new THREE.Group(); g.position.set(-54.5, 0, -12.8); batt.add(g);
  add(tbox(1.8, 0.08, 0.5, 1), Mbat.benchWood, 0, 0.55, 0, g);
  add(tbox(1.8, 0.5, 0.08, 1), Mbat.benchWood, 0, 0.5, -0.25, g);
  for (const dx of [-0.8, 0.8]) add(box(0.1, 0.55, 0.45), Mvoice.stand, dx, 0.28, 0, g);
}
// ---- S2 live % board on a stand (frame + dynamic canvas) ----
const pctFrame = new THREE.Group(); pctFrame.position.set(-41.6, 0, -12.8); batt.add(pctFrame);
add(tbox(1.9, 1.3, 0.15, 1), Mbat.frame, 0, 1.85, 0, pctFrame);
add(new THREE.PlaneGeometry(1.75, 1.15), Mbat.pctMat, -41.6, 1.85, -12.7, batt, { cast: false }).userData.ndSkip = true;
for (const dx of [-0.7, 0.7]) add(box(0.1, 1.2, 0.1), Mbat.frame, -41.6 + dx, 0.6, -12.8, batt); // ROUND 2 (f240): the 2.4 m board at x=-40 was cut off at the frame's right edge — shrunk to 1.9 m and moved to x=-41.6, fully in frame
// ---- S3 battery-bar diagram panel (same frame as #5's ear/skull panels) ----
const barFrame = new THREE.Group(); barFrame.position.set(-29.9, 0, -15); batt.add(barFrame);
add(tbox(2.6, 1.75, 0.18, 1), Mbat.frame, 0, 1.5, 0, barFrame);
add(new THREE.PlaneGeometry(2.4, 1.55), Mbat.barMat, -29.9, 1.5, -14.88, batt, { cast: false }).userData.ndSkip = true; // ROUND 2 (f367): the 3.8 m panel at x=-28 showed only its left 40% — shrunk to 2.6 m at x=-29.9, ~79% visible
// ---- S5 fuel-tank panel (red X) vs voltmeter dial (live needle), side by side ----
const fuelFrame = new THREE.Group(); fuelFrame.position.set(-7.9, 0, -15); batt.add(fuelFrame);
add(tbox(1.7, 1.7, 0.15, 1), Mbat.frame, 0, 1.45, 0, fuelFrame);
add(new THREE.PlaneGeometry(1.5, 1.5), Mbat.fuelMat, -7.9, 1.45, -14.9, batt, { cast: false }).userData.ndSkip = true; // ROUND 2: fuel was at x=-5.9 (right edge cut) — moved to x=-7.9, fully visible, screen-left of the hero for the L offer
const voltFrame = new THREE.Group(); voltFrame.position.set(-6.2, 0, -15); batt.add(voltFrame);
add(tbox(1.7, 1.7, 0.15, 1), Mbat.frame, 0, 1.45, 0, voltFrame);
add(new THREE.PlaneGeometry(1.5, 1.5), Mbat.voltMat, -6.2, 1.45, -14.9, batt, { cast: false }).userData.ndSkip = true; // ROUND 2: the voltmeter at x=-2.1 was ENTIRELY off-frame — moved to x=-6.2, fully visible, screen-right of the hero for the R offer
const voltNeedleGeo = new THREE.BoxGeometry(0.03, 0.5, 0.02); voltNeedleGeo.translate(0, 0.22, 0);
const voltNeedle = new THREE.Mesh(voltNeedleGeo, Mbat.needleMat);
voltNeedle.position.set(-6.2, 1.32, -14.84); voltNeedle.userData.ndSkip = true; batt.add(voltNeedle); // pivot at the dial's arc centre (canvas (128,150) -> world y 1.32)
// ---- S6 Li-ion cutaway cell: back board + cathode / separator / anode layers + electrolyte glow + 6 ion dots ----
const cellG = new THREE.Group(); cellG.position.set(7.3, 0, -12.5); batt.add(cellG);
add(tbox(1.5, 2.1, 0.1, 1), Mbat.cellBack, 0, 1.5, -0.2, cellG); // ROUND 2: the cell at x=8 showed only 46% — moved to x=7.3, ~92% visible, screen-right of the hero for the R point
const electroGlow = add(new THREE.PlaneGeometry(1.1, 1.1), Mbat.electroMat, 7.3, 1.72, -12.62, batt, { cast: false });
electroGlow.userData.ndSkip = true;
add(tbox(1.1, 0.32, 0.08, 1), Mbat.cathode, 7.3, 2.05, -12.55, batt); // cathode (top, brown-orange)
add(tbox(1.1, 0.14, 0.08, 1), Mbat.separator, 7.3, 1.72, -12.55, batt); // separator (white)
add(tbox(1.1, 0.32, 0.08, 1), Mbat.anode, 7.3, 1.38, -12.55, batt); // anode (bottom, dark grey)
const ions = [];
for (let i = 0; i < 6; i++) {
  const s = add(new THREE.SphereGeometry(0.05, 10, 8), Mbat.ionMat, 6.95 + (i % 3) * 0.35, 1.9, -12.5, batt, { cast: false });
  s.userData.ndSkip = true; ions.push(s);
}
// ---- S6 voltage bar (vertical gauge beside the cell: drains green -> red as the needle drops) ----
add(tbox(0.22, 1.3, 0.06, 1), Mbat.voltBarBg, 6.4, 1.55, -12.55, batt); // ROUND 2: was at x=9.15, off-frame — moved to the cell's left edge; ROUND 3: widened 0.16->0.22 so the gauge reads
const voltFillGeo = new THREE.BoxGeometry(0.18, 1.3, 0.04); voltFillGeo.translate(0, 0.65, 0);
const voltFill = new THREE.Mesh(voltFillGeo, Mbat.voltFillMat);
voltFill.position.set(6.4, 0.9, -12.51); voltFill.userData.ndSkip = true; batt.add(voltFill);
// ---- S8 trapped-charge panel + pulsing glow ----
const trapFrame = new THREE.Group(); trapFrame.position.set(29.0, 0, -15); batt.add(trapFrame);
add(tbox(2.6, 1.4, 0.18, 1), Mbat.frame, 0, 1.5, 0, trapFrame);
add(new THREE.PlaneGeometry(2.4, 1.2), Mbat.trapMat, 29.0, 1.5, -14.88, batt, { cast: false }).userData.ndSkip = true; // ROUND 2: the 3.8 m panel at x=32 showed only 18% — shrunk to 2.6 m at x=29.0, fully visible
const trapGlow = add(new THREE.PlaneGeometry(2.4, 1.2), Mbat.trapGlowMat, 29.0, 1.5, -14.84, batt, { cast: false });
trapGlow.userData.ndSkip = true;
let battLastPct = 20, battLastDark = 0;

// ---------- helmet prop (3D) ----------
const helmet = new THREE.Group(); scene.add(helmet); helmet.visible = false;
{
  const inGeo = new THREE.SphereGeometry(0.98, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const uv = inGeo.attributes.uv, pos = inGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 - pos.getX(i) / 2.1, 0.5 - pos.getZ(i) / 2.1);
  add(inGeo, M.helmIn, 0, 0, 0, helmet);
  add(new THREE.SphereGeometry(1.0, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.helmOut, 0, 0, 0, helmet);
  const band = add(new THREE.TorusGeometry(1.0, 0.07, 8, 48), toon({ color: '#a88a4a' }), 0, 0.02, 0, helmet); band.rotation.x = Math.PI / 2;
  const crest = add(new THREE.CylinderGeometry(1.3, 1.3, 0.22, 32, 1, false, 0, Math.PI), toon({ color: '#8d4b3f' }), 0, 0.95, 0, helmet);
  crest.rotation.z = Math.PI / 2; crest.rotation.y = Math.PI / 2; crest.scale.set(1, 1, 0.6);
}

// ============================================================================
// MARKET layer for short #7 (this short's own world: one continuous supermarket
// interior, entrance x=-64 to dairy wall x=+36, power aisle at z=-10):
// floor + ceiling with troffers, north wall with entrance doors + fridge runs,
// gondola rows with bright pack facings, hanging aisle signs, footstep trail,
// path panel, bread section, "$" panel + gold-coin pile.
// Driven by worldAt fields: footK, doorK, coinK. #5's voice props and #6's
// battery layer stay hidden: worldAt sets scene 'market' + voiceProps:false.
// Structural planes use receiveShadow=false + cast=false: the sun's shadow
// camera covers only +/-40 m around the focus, so a 100 m floor/wall inside it
// would fall into false shadow and render as a black band at the horizon
// (the #4 ink-pass lesson: smoothstep(.06,.15) + ground receiveShadow=false).
// ============================================================================
const market = new THREE.Group(); scene.add(market); market.visible = false;
const paintShelf = (seed, palette) => { // dense rows of bright packs, 5 shelf levels
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const r = P.rng(seed);
  g.fillStyle = '#e8e4da'; g.fillRect(0, 0, 512, 256); // shelf backing
  for (let row = 0; row < 5; row++) {
    const y0 = 8 + row * 50;
    let x = 4;
    while (x < 508) {
      const w = 18 + r() * 26, h = 34 + r() * 8, col = palette[Math.floor(r() * palette.length)];
      g.fillStyle = col; g.fillRect(x, y0 + (42 - h), w, h);
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(x + 3, y0 + (42 - h) + 4, w - 6, 7); // label flash
      x += w + 3;
    }
    g.fillStyle = '#8a8578'; g.fillRect(0, y0 + 42, 512, 4); // shelf edge
    if (row === 2) { g.fillStyle = '#ffd23a'; g.fillRect(0, y0 + 42, 512, 10); g.fillStyle = '#c03030'; // yellow DEAL ticket strip at eye level
      g.font = 'bold 13px sans-serif'; g.textAlign = 'left'; g.fillText('DEAL  DEAL  DEAL', 12, y0 + 51); }
  }
  return c;
};
const paintSign = (text, bg, fg) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 160);
  g.fillStyle = fg; g.font = '900 84px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 84); return c;
};
const paintFridge = () => { // glass-door dairy case: mullions + lit milk rows + cold blue glow
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#1a2a3a'; g.fillRect(0, 0, 512, 256);
  for (let d = 0; d < 4; d++) {
    const x0 = 8 + d * 126;
    g.fillStyle = '#bfe0f8'; g.fillRect(x0, 8, 112, 240); // lit interior
    for (let s = 0; s < 4; s++) { // milk cartons on 4 shelves
      for (let k = 0; k < 5; k++) {
        g.fillStyle = k % 2 ? '#f5f5f5' : '#d8e8f8'; g.fillRect(x0 + 10 + k * 20, 44 + s * 52, 15, 34);
        g.fillStyle = '#2a6ab8'; g.fillRect(x0 + 10 + k * 20, 44 + s * 52, 15, 8);
      }
      g.fillStyle = '#8a94a8'; g.fillRect(x0, 80 + s * 52, 112, 4);
    }
    g.fillStyle = '#3a3f4a'; g.fillRect(x0 + 106, 8, 8, 240); // mullion + handle
    g.fillStyle = '#c8ccd4'; g.fillRect(x0 + 108, 100, 4, 48);
  }
  return c;
};
const paintBread = () => { // golden loaves on 3 shelves
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e8e4da'; g.fillRect(0, 0, 512, 256);
  const r = P.rng(55);
  for (let row = 0; row < 3; row++) {
    const y0 = 20 + row * 80;
    for (let k = 0; k < 7; k++) {
      const x = 12 + k * 70, w = 56, h = 52;
      g.fillStyle = '#d8a860'; g.beginPath(); g.ellipse(x + w / 2, y0 + h - 6, w / 2, h / 2, 0, Math.PI, 0); g.fill();
      g.fillRect(x, y0 + h - 6, w, 10);
      g.fillStyle = '#b8873a'; g.beginPath(); g.ellipse(x + w / 2, y0 + h - 6, w / 2 - 6, h / 2 - 8, 0, Math.PI, 0); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 8, y0 + h - 2, w - 16, 3);
    }
    g.fillStyle = '#8a8578'; g.fillRect(0, y0 + 62, 512, 4);
  }
  return c;
};
const paintDollar = () => { // big gold "$" on dark green (P8: the billions)
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d');
  g.fillStyle = '#1a4a2a'; g.fillRect(0, 0, 256, 192);
  g.strokeStyle = '#e8b13a'; g.lineWidth = 6; g.strokeRect(8, 8, 240, 176);
  g.fillStyle = '#ffd23a'; g.font = '900 120px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('$', 128, 100); return c;
};
const paintTrail = () => { // dotted footprints marching east + amber heat blobs (P5)
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
  g.clearRect(0, 0, 1024, 128);
  for (let i = 0; i < 3; i++) { // heat blobs where shoppers linger
    const hx = 180 + i * 330, hy = 64;
    const grd = g.createRadialGradient(hx, hy, 4, hx, hy, 60); // ROUND 2 (f483): was r=90 — a 1.2 m amber wash
    grd.addColorStop(0, 'rgba(255,160,40,0.5)'); grd.addColorStop(1, 'rgba(255,160,40,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(hx, hy, 60, 0, 7); g.fill();
  }
  for (let i = 0; i < 22; i++) { // footprint pairs marching east
    const x = 24 + i * 45, y = 44 + (i % 2 ? 34 : 0);
    g.fillStyle = 'rgba(42,106,184,0.75)'; // ROUND 2 (f483): was 0.9 alpha at 10x16 — read as blue puddles, not feet
    g.beginPath(); g.ellipse(x, y, 7, 12, (i % 2 ? -1 : 1) * 0.25, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x + 3, y - 15, 5, 7, 0, 0, 7); g.fill();
  }
  return c;
};
const paintPath = () => { // "YOUR PATH" diagram panel (P5)
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d');
  g.fillStyle = '#f5f2ea'; g.fillRect(0, 0, 256, 192);
  g.fillStyle = '#2a2a34'; g.font = '900 30px Arial'; g.textAlign = 'center'; g.fillText('YOUR PATH', 128, 36);
  g.strokeStyle = '#2a6ab8'; g.lineWidth = 4; g.setLineDash([8, 8]);
  g.beginPath(); g.moveTo(20, 150); g.bezierCurveTo(80, 90, 170, 160, 236, 80); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#c03030'; g.beginPath(); g.arc(20, 150, 9, 0, 7); g.fill(); // entrance dot
  g.fillStyle = '#2a6ab8'; g.beginPath(); g.arc(236, 80, 9, 0, 7); g.fill(); // dairy dot
  g.fillStyle = '#2a2a34'; g.font = 'bold 20px Arial'; g.fillText('IN', 20, 178); g.fillText('MILK', 222, 52);
  return c;
};
const Mmarket = {
  floor: texM(P.stone(9), 26, 8, '#d8d2c2'),
  ceil: new THREE.MeshBasicMaterial({ color: '#f0ece2' }),
  troffer: new THREE.MeshBasicMaterial({ color: '#fff8e0' }),
  wall: texM(P.plaster(8), 26, 2, '#e8e2d2'),
  wallGreen: texM(P.plaster(18, 30), 26, 2, '#dce8d8'),
  gondola: toon({ color: '#5a5a60' }),
  shelfSnack: new THREE.MeshBasicMaterial({ map: P.tex(paintShelf(11, ['#e83030', '#ffd23a', '#ff7a20', '#2a6ab8', '#3fae5a', '#e86e78'])) }),
  shelfGen: new THREE.MeshBasicMaterial({ map: P.tex(paintShelf(23, ['#3f6fb5', '#3fae5a', '#e8b13a', '#8c6a4a', '#c8ccd4', '#7a5a8a'])) }),
  shelfBread: new THREE.MeshBasicMaterial({ map: P.tex(paintBread()) }),
  fridgeMat: new THREE.MeshBasicMaterial({ map: P.tex(paintFridge()) }),
  signProduce: new THREE.MeshBasicMaterial({ map: P.tex(paintSign('PRODUCE', '#3f7a4a', '#ffffff')) }),
  signEntrance: new THREE.MeshBasicMaterial({ map: P.tex(paintSign('ENTRANCE', '#2a2a34', '#ffffff')) }),
  signBakery: new THREE.MeshBasicMaterial({ map: P.tex(paintSign('BAKERY', '#c89a5a', '#ffffff')) }),
  signDairy: new THREE.MeshBasicMaterial({ map: P.tex(paintSign('DAIRY', '#2a6ab8', '#ffffff')) }),
  signSnacks: new THREE.MeshBasicMaterial({ map: P.tex(paintSign('SNACKS', '#c03030', '#ffffff')) }),
  signBread: new THREE.MeshBasicMaterial({ map: P.tex(paintSign('BREAD', '#c89a5a', '#ffffff')) }),
  dollarMat: new THREE.MeshBasicMaterial({ map: P.tex(paintDollar()) }),
  pathMat: new THREE.MeshBasicMaterial({ map: P.tex(paintPath()) }),
  trailMat: new THREE.MeshBasicMaterial({ map: P.tex(paintTrail()), transparent: true, opacity: 0, depthWrite: false }),
  coinMat: new THREE.MeshBasicMaterial({ color: '#e8b13a' }),
  coinGlowMat: new THREE.MeshBasicMaterial({ map: P.tex(P.radial('255,210,58', 0.55)), transparent: true, opacity: 0, depthWrite: false }),
  glassDoor: new THREE.MeshBasicMaterial({ color: '#bfe0f8', transparent: true, opacity: 0.55 }),
  doorFrame: toon({ color: '#3a3f4a' }),
  cartWire: toon({ color: '#8d949c' }),
  cartBasket: toon({ color: '#4a6a8a' }),
  produce: toon({ color: '#3f7a4a' }),
  produceO: toon({ color: '#e07a20' }),
  basketRed: toon({ color: '#c03030' }),
};
for (const k of ['shelfSnack', 'shelfGen', 'shelfBread', 'fridgeMat', 'signProduce', 'signBakery', 'signDairy', 'signSnacks', 'signBread', 'signEntrance', 'dollarMat', 'pathMat', 'trailMat']) Mmarket[k].map.colorSpace = THREE.SRGBColorSpace;
// ---- structure: floor, ceiling + troffers, walls (receiveShadow OFF — see header) ----
{
  const fl = add(new THREE.PlaneGeometry(104, 28), Mmarket.floor, -14, 0, -4, market, { cast: false });
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = false; // spans x -66..+38, z -18..+10
  const ce = add(new THREE.PlaneGeometry(104, 28), Mmarket.ceil, -14, 4.6, -4, market, { cast: false });
  ce.rotation.x = Math.PI / 2; ce.receiveShadow = false;
  for (let x = -60; x <= 34; x += 6) { // fluorescent troffers over the aisle
    const tr = add(box(1.4, 0.06, 0.5), Mmarket.troffer, x, 4.55, -10, market, { cast: false }); tr.receiveShadow = false;
    const tr2 = add(box(1.4, 0.06, 0.5), Mmarket.troffer, x, 4.55, -14, market, { cast: false }); tr2.receiveShadow = false;
  }
  const nw = add(tbox(104, 4.6, 0.3, 4), Mmarket.wall, -14, 2.3, -16, market, { cast: false }); nw.receiveShadow = false; // north wall
  const sw = add(tbox(104, 4.6, 0.3, 4), Mmarket.wallGreen, -14, 2.3, 10, market, { cast: false }); sw.receiveShadow = false; // south wall (behind camera)
  const ww = add(tbox(0.3, 4.6, 28, 4), Mmarket.wall, -66, 2.3, -4, market, { cast: false }); ww.receiveShadow = false; // west wall
  const ew = add(tbox(0.3, 4.6, 28, 4), Mmarket.wall, 38, 2.3, -4, market, { cast: false }); ew.receiveShadow = false; // east wall (dairy end)
}
// ---- entrance: glass auto-doors on the north wall (west end) + ENTRANCE sign ----
const entL = add(box(1.0, 2.6, 0.08), Mmarket.glassDoor, -56.5, 1.3, -15.8, market, { cast: false });
const entR = add(box(1.0, 2.6, 0.08), Mmarket.glassDoor, -55.5, 1.3, -15.8, market, { cast: false });
entL.userData.ndSkip = true; entR.userData.ndSkip = true;
add(tbox(4.4, 0.3, 0.2, 1), Mmarket.doorFrame, -56, 2.75, -15.8, market, { cast: false });
{
  const s = add(new THREE.PlaneGeometry(2.2, 0.7), Mmarket.signEntrance, -56, 3.4, -15.7, market, { cast: false });
  s.userData.ndSkip = true;
}
// ---- gondola runs (north row, front face z=-12.72 toward the aisle) ----
const gondolaRun = (x0, x1, mat) => {
  const w = x1 - x0, cx = (x0 + x1) / 2;
  add(tbox(w, 1.5, 0.9, 2), Mmarket.gondola, cx, 0.75, -13.2, market);
  const face = add(new THREE.PlaneGeometry(w, 1.4), mat, cx, 0.78, -12.72, market, { cast: false });
  face.userData.ndSkip = true;
  add(tbox(w, 0.08, 1.0, 2), Mmarket.gondola, cx, 1.54, -13.2, market); // top cap
};
gondolaRun(-60, -46, Mmarket.shelfGen);   // produce/bakery run
gondolaRun(-44, -34, Mmarket.shelfGen);   // general run
gondolaRun(-22, -10, Mmarket.shelfGen);   // general run
gondolaRun(-8, 4, Mmarket.shelfSnack);    // snack run (P5 trail station)
gondolaRun(6, 18, Mmarket.shelfSnack);    // snack gauntlet (P6)
gondolaRun(18, 22, Mmarket.shelfBread);   // bread section
// ---- fridge runs: P3 glass-door cases (x -33..-23) + dairy wall cases (x +22..+34) ----
const fridgeRun = (x0, x1) => {
  const w = x1 - x0, cx = (x0 + x1) / 2;
  add(tbox(w, 2.2, 0.8, 2), Mmarket.doorFrame, cx, 1.1, -14.6, market);
  const face = add(new THREE.PlaneGeometry(w, 2.0), Mmarket.fridgeMat, cx, 1.15, -14.18, market, { cast: false });
  face.userData.ndSkip = true;
};
fridgeRun(-33, -23);
fridgeRun(22, 34);
// swinging fridge door at the dairy wall (x=+24, the door the hero opens for the grab)
const fridgeDoorGeo = new THREE.BoxGeometry(0.65, 2.0, 0.05); fridgeDoorGeo.translate(0.325, 0, 0); // pivot at the left edge
const fridgeDoor = add(fridgeDoorGeo, Mmarket.glassDoor, 23.7, 1.15, -14.12, market, { cast: false });
fridgeDoor.userData.ndSkip = true;
{ // ROUND 2 (f687): the bare glass door swung open but read as nothing edge-on — rails + handle make the swing visible
  add(box(0.65, 0.08, 0.06), Mmarket.doorFrame, 0.325, 0.96, 0, fridgeDoor, { cast: false });
  add(box(0.65, 0.08, 0.06), Mmarket.doorFrame, 0.325, -0.96, 0, fridgeDoor, { cast: false });
  add(box(0.04, 0.5, 0.05), Mmarket.doorFrame, 0.58, 0, 0.05, fridgeDoor, { cast: false });
}
add(box(0.05, 2.0, 0.06), Mmarket.doorFrame, 23.7, 1.15, -14.12, market, { cast: false });
// ---- hanging aisle signs (centred on each station's visible window at z=-11.5) ----
const hangSign = (mat, x, y = 3.2) => {
  const s = add(new THREE.PlaneGeometry(1.8, 0.56), mat, x, y, -11.5, market, { cast: false });
  s.userData.ndSkip = true;
  const wl = 4.6 - (y + 0.28), wy = (4.6 + y + 0.28) / 2; // wires from the ceiling to the sign top
  add(box(0.04, wl, 0.04), Mmarket.doorFrame, x - 0.7, wy, -11.5, market, { cast: false });
  add(box(0.04, wl, 0.04), Mmarket.doorFrame, x + 0.7, wy, -11.5, market, { cast: false });
};
hangSign(Mmarket.signProduce, -53, 2.7); // ROUND 1 (f0): at y=3.2 it stacked directly over the ENTRANCE sign and read as one sign — dropped to 2.7, over the produce stand
hangSign(Mmarket.signBakery, -41);
hangSign(Mmarket.signDairy, -29);
hangSign(Mmarket.signSnacks, 9);
hangSign(Mmarket.signBread, 21);
hangSign(Mmarket.signDairy, 27);
// ---- produce stand + basket stack at the entrance (S1 dressing) ----
{
  const g = new THREE.Group(); g.position.set(-55, 0, -12.5); market.add(g); // ROUND 1 (f0): was at x=-54, directly behind the hero's head — the produce spheres read as growing from his head
  add(tbox(2.2, 0.9, 1.0, 1), Mmarket.gondola, 0, 0.45, 0, g);
  const r = P.rng(41);
  for (let i = 0; i < 14; i++) add(new THREE.SphereGeometry(0.11 + r() * 0.04, 8, 6), i % 3 ? Mmarket.produce : Mmarket.produceO, -0.9 + (i % 7) * 0.3, 0.95, (Math.floor(i / 7) - 0.5) * 0.5, g);
  for (let i = 0; i < 3; i++) add(tbox(0.5, 0.28, 0.36, 1), Mmarket.basketRed, -53.5, 0.14 + i * 0.3, -12.8, market); // ROUND 1 (f0): was at x=-55.5, half off-frame left
}
// ---- parked shopping carts near the entrance ----
const mkCart = (x, z, ry) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; market.add(g);
  add(tbox(0.85, 0.5, 0.55, 1), Mmarket.cartBasket, 0, 0.75, 0, g);
  add(box(0.05, 0.05, 0.6), Mmarket.cartWire, -0.45, 1.0, 0, g); // handle
  for (const [dx, dz] of [[-0.35, 0.24], [-0.35, -0.24], [0.35, 0.24], [0.35, -0.24]])
    add(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 8), Mmarket.cartWire, dx, 0.45, dz, g);
};
mkCart(-58, -8.5, 0.3); mkCart(-59.2, -8.5, -0.2);
// ---- footstep trail decal (P5) + path-diagram panel ----
const trail = add(new THREE.PlaneGeometry(14, 1.4), Mmarket.trailMat, -3, 0.02, -10, market, { cast: false });
trail.rotation.x = -Math.PI / 2; trail.userData.ndSkip = true; trail.receiveShadow = false;
{
  const pf = add(tbox(1.3, 1.0, 0.1, 1), Mmarket.doorFrame, -5.2, 1.6, -13.1, market);
  const pp = add(new THREE.PlaneGeometry(1.2, 0.9), Mmarket.pathMat, -5.2, 1.6, -13.03, market, { cast: false });
  pp.userData.ndSkip = true;
}
// ---- "$" panel + gold-coin pile (P8, left of the hero in the visible window) ----
{
  const df = add(tbox(1.8, 1.3, 0.12, 1), Mmarket.doorFrame, 24, 2.9, -14.9, market); // ROUND 2 (f816): was (25.5, 2.0) — behind the 2.2 m dairy cases, only the gold border showed
  const dp = add(new THREE.PlaneGeometry(1.6, 1.2), Mmarket.dollarMat, 24, 2.9, -14.82, market, { cast: false });
  dp.userData.ndSkip = true;
}
const coinPile = new THREE.Group(); coinPile.position.set(25.5, 0, -12.3); market.add(coinPile);
{
  const r = P.rng(77);
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16);
    const coin = add(cg, Mmarket.coinMat, (r() - 0.5) * 0.9, 0.03 + Math.floor(i / 5) * 0.055, (r() - 0.5) * 0.5, coinPile);
    coin.rotation.y = r() * 3;
  }
}
const coinGlow = add(new THREE.PlaneGeometry(2.2, 1.4), Mmarket.coinGlowMat, 25.5, 0.9, -12.3, market, { cast: false });
coinGlow.userData.ndSkip = true;

// ---------- ocean layer (short #8 "Why Sharks Never Stop Swimming") ----------
// One continuous underwater world: sandy seafloor at y=-13, reef pinnacle at
// the P1 station (x=-52), a 3D great white (~5.8 m) that swims the whole
// short, a reef-fish school, fleeing fish, ram-flow streaks/jets/chevrons,
// regulator bubbles, marine snow, god rays. Inserted before the cards section;
// animated in worldState (ocean block). Reconstructed 2026-12-10 after a VM
// restart wiped the /tmp staging dir — see PREP_STATUS.md.
const Mocean = {
  sand: texM(P.dirt(7), 300, 300, '#8fa8a0'), // speckled sand (Round 2: bluer sand, disc not plane)
  rock: toon({ color: '#5a6a68' }),
  rockDark: toon({ color: '#3a4a48' }),
  kelp: toon({ color: '#2a6a3a' }),
  kelpLight: toon({ color: '#3a8a4a' }),
  coral: toon({ color: '#e87a7a' }),
  coralY: toon({ color: '#e8b13a' }),
  sharkGrey: toon({ color: '#6a7a8a' }),
  sharkDark: toon({ color: '#3a4a58' }),
  sharkBelly: toon({ color: '#e8ecee' }),
  slit: toon({ color: '#2a3a48', side: THREE.DoubleSide }),
  eye: toon({ color: '#11151f' }),
  tooth: toon({ color: '#f5f5f0' }),
  fishOrange: toon({ color: '#e88a3a' }),
  fishBlue: toon({ color: '#3a6a8a' }),
  farFish: toon({ color: '#2a4a6a' }),
  ray: new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.08, depthWrite: false, fog: false, side: THREE.DoubleSide }),
  flow: new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.85, fog: true }),
  flowChev: new THREE.MeshBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.9, fog: true }),
  bubble: new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.5, fog: true }),
  snow: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, fog: true }),
};
const ocean = new THREE.Group(); scene.add(ocean); ocean.visible = false;
const kelpBlades = []; // hoisted above the pinnacle block (the pinnacle kelp pushes into it)

// seafloor: a huge disc, not a plane — the disc edge meets the sky sphere with
// a <6% depth step, so the ink pass no longer draws a horizon line (Round 2).
const seafloor = add(new THREE.CircleGeometry(1150, 48), Mocean.sand, 0, -13, 0, ocean, { cast: false });
seafloor.rotation.x = -Math.PI / 2; seafloor.receiveShadow = false;

// seafloor rocks + station kelp (rooted 15 m below the action — they never
// enter the frame; the P1 reef reads from the pinnacle instead)
{ const r = P.rng(41);
  for (let i = 0; i < 14; i++) {
    const rk = add(new THREE.DodecahedronGeometry(0.8 + r() * 1.6, 0), Mocean.rock, -70 + r() * 110, -13 + 0.3, -11 - r() * 4, ocean, { cast: false });
    rk.scale.set(1, 0.6 + r() * 0.3, 0.9); rk.rotation.y = r() * 3;
  }
  for (let i = 0; i < 10; i++) {
    const h = 3.2 + r() * 1.2;
    const k = add(new THREE.ConeGeometry(0.16, h, 5), i % 2 ? Mocean.kelp : Mocean.kelpLight, -68 + r() * 105, -13 + h / 2, -12.5 - r() * 2, ocean, { cast: false });
    k.userData.baseRz = (r() - 0.5) * 0.2; k.userData.ph = r() * 6; kelpBlades.push(k);
  }
}
// reef pinnacle at S1 (Round 3: pushed back to x=-57.5, z=-14.5 and lowered,
// kelp stubbier — the 3 m cones read as green stakes)
{ const r = P.rng(31);
  const pin = [[-57.5, -4.5, -14.5, 2.6], [-56.0, -2.5, -14.0, 2.2], [-58.0, -2.0, -15.0, 1.9], [-55.5, -3.5, -15.5, 2.0], [-57.0, -1.0, -14.6, 1.4]];
  for (const [x, y, z, rad] of pin) {
    const rk = add(new THREE.DodecahedronGeometry(rad, 0), Mocean.rockDark, x, y, z, ocean, { cast: false });
    rk.scale.set(1, 0.8, 0.9); rk.rotation.y = r() * 3;
  }
  for (let i = 0; i < 2; i++) {
    const k = add(new THREE.ConeGeometry(0.3, 1.8, 5), i % 2 ? Mocean.kelp : Mocean.kelpLight, -57 + i * 1.2, 0.2, -14.3 + i * 0.5, ocean, { cast: false });
    k.userData.baseRz = (r() - 0.5) * 0.3; k.userData.ph = 20 + i * 1.3; kelpBlades.push(k);
  }
  for (let i = 0; i < 2; i++) add(new THREE.ConeGeometry(0.26, 1.0, 6), i ? Mocean.coralY : Mocean.coral, -56.5 + i * 1.0, -0.2, -14.2 - i * 0.7, ocean, { cast: false });
}
// god rays: tall slanted pale bands from the surface (Round 4: opacity 0.08 —
// the hard plane edge still shows faintly; disclosed in the audit)
const godRays = [];
{ const r = P.rng(17);
  for (let i = 0; i < 5; i++) {
    const ray = add(new THREE.PlaneGeometry(1.2 + r() * 1.5, 30), Mocean.ray.clone(), -60 + i * 18 + r() * 4, 2, -14, ocean, { cast: false });
    ray.rotation.z = 0.35; ray.userData.ndSkip = true; ray.userData.ph = r() * 6; godRays.push(ray);
  }
}
// marine snow: tiny drifting points (Round 1: size 0.07 -> 0.03, box z -28..-12)
const snowPts = [];
{ const r = P.rng(23);
  const snowGeo = new THREE.SphereGeometry(0.03, 4, 3);
  for (let i = 0; i < 120; i++) {
    const s = add(snowGeo, Mocean.snow, -70 + r() * 120, -12 + r() * 16, -28 + r() * 16, ocean, { cast: false });
    s.userData.ndSkip = true; s.userData.ph = r() * 6; s.userData.baseY = s.position.y; snowPts.push(s);
  }
}
// ---------- the great white (~5.8 m: torpedo body, grey top / white belly,
// 5 gill slits per side, crescent tail, dorsal + pectoral fins, open mouth) ----------
const shark = new THREE.Group(); ocean.add(shark);
const sharkBody = new THREE.Group(); shark.add(sharkBody);
const sharkTail = new THREE.Group(); shark.add(sharkTail);
{ // body: lathe (tail -> head base, x -2.65..+1.5) + head cone (x 1.5..2.65)
  const prof = [[0.02, 0], [0.1, 0.3], [0.25, 1.0], [0.45, 1.8], [0.55, 2.6], [0.52, 3.2], [0.45, 3.8], [0.32, 4.15]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const body = add(new THREE.LatheGeometry(prof, 16), Mocean.sharkGrey, -2.65, 0, 0, sharkBody);
  body.rotation.z = -Math.PI / 2;
  const head = add(new THREE.ConeGeometry(0.32, 1.15, 12), Mocean.sharkGrey, 2.075, 0, 0, sharkBody);
  head.rotation.z = -Math.PI / 2; // apex points +X (forward)
  // white belly: a flattened ellipsoid under the body (smooth grey-white border)
  const belly = add(new THREE.SphereGeometry(1, 16, 12), Mocean.sharkBelly, -0.5, -0.3, 0, sharkBody, { cast: false });
  belly.scale.set(2.2, 0.3, 0.4);
  // dorsal fin (swept back) + second dorsal + anal fin
  const dorsal = add(new THREE.ConeGeometry(0.45, 1.1, 4), Mocean.sharkDark, -0.3, 0.85, 0, sharkBody);
  dorsal.scale.set(1, 1, 0.22); dorsal.rotation.z = 0.35;
  const dorsal2 = add(new THREE.ConeGeometry(0.18, 0.45, 4), Mocean.sharkDark, -1.9, 0.6, 0, sharkBody);
  dorsal2.scale.set(1, 1, 0.25); dorsal2.rotation.z = 0.3;
  const anal = add(new THREE.ConeGeometry(0.15, 0.4, 4), Mocean.sharkDark, -1.9, -0.6, 0, sharkBody);
  anal.scale.set(1, 1, 0.25); anal.rotation.z = Math.PI - 0.4;
  // pectoral fins: flattened cones pointing down-back-out (the flat planes
  // read as dark planks jutting at the camera — rebuilt 2026-12-10)
  const pecL = add(new THREE.ConeGeometry(0.2, 0.85, 4), Mocean.sharkDark, 0.9, -0.35, 0.45, sharkBody);
  pecL.scale.set(1, 1, 0.25); pecL.rotation.set(-0.8, 0, 2.2);
  const pecR = add(new THREE.ConeGeometry(0.2, 0.85, 4), Mocean.sharkDark, 0.9, -0.35, -0.45, sharkBody);
  pecR.scale.set(1, 1, 0.25); pecR.rotation.set(0.8, 0, 2.2);
  // 5 gill slits per side (vertical dark bars on the flank, slanted back)
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const slit = add(new THREE.PlaneGeometry(0.05, 0.32), Mocean.slit, 1.55 - i * 0.09, 0.05, s * 0.30, sharkBody, { cast: false });
    slit.rotation.y = s * 0.25; slit.rotation.z = -0.15;
  }
  // eyes (black beads) + open mouth (dark line + white tooth strip)
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.05, 8, 6), Mocean.eye, 2.05, 0.12, s * 0.27, sharkBody, { cast: false });
  const mouth = add(box(0.7, 0.04, 0.3), Mocean.slit, 2.35, -0.16, 0, sharkBody, { cast: false });
  mouth.rotation.z = -0.15;
  const teeth = add(box(0.6, 0.02, 0.32), Mocean.tooth, 2.35, -0.12, 0, sharkBody, { cast: false });
  teeth.rotation.z = -0.15;
  // crescent tail (upper lobe tall, lower lobe short) + lateral keels on the stock
  const up = add(new THREE.ConeGeometry(0.2, 1.1, 4), Mocean.sharkGrey, -2.7, 0.5, 0, sharkTail);
  up.scale.set(1, 1, 0.25); up.rotation.z = 0.6;
  const lo = add(new THREE.ConeGeometry(0.16, 0.55, 4), Mocean.sharkGrey, -2.7, -0.28, 0, sharkTail);
  lo.scale.set(1, 1, 0.25); lo.rotation.z = Math.PI - 0.7;
  for (const s of [-1, 1]) add(box(0.5, 0.02, 0.18), Mocean.sharkGrey, -2.25, 0, s * 0.22, sharkTail, { cast: false });
}
// ---------- ram-flow streaks (parented to the shark; stream mouth -> gills -> slits) ----------
const flowStreaks = [];
for (let i = 0; i < 18; i++) {
  const st = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.09), Mocean.flow.clone());
  st.userData.ndSkip = true; st.userData.phase = i / 18; shark.add(st); flowStreaks.push(st);
}
const slitJets = [];
for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
  const j = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.04), Mocean.flow.clone());
  j.userData.ndSkip = true; j.userData.phase = i / 5; j.userData.side = s; shark.add(j); slitJets.push(j);
}
const flowChevrons = [];
for (let i = 0; i < 3; i++) {
  const ch = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 4), Mocean.flowChev.clone());
  ch.rotation.z = Math.PI / 2; // cone points -X: water flows backward along the shark
  ch.userData.ndSkip = true; ch.userData.phase = i / 3; shark.add(ch); flowChevrons.push(ch);
}
// ---------- reef-fish school (P1) + fleeing fish (P3) + distant silhouettes ----------
const buildFish = (mat) => {
  const g = new THREE.Group();
  const body = add(new THREE.SphereGeometry(1, 12, 8), mat, 0, 0, 0, g, { cast: false });
  body.scale.set(0.14, 0.06, 0.05);
  const tail = add(new THREE.ConeGeometry(0.05, 0.09, 4), mat, -0.16, 0, 0, g, { cast: false });
  tail.rotation.z = Math.PI / 2; tail.scale.set(1, 1, 0.4);
  const operc = add(new THREE.PlaneGeometry(0.04, 0.03), Mocean.sharkDark, 0.05, 0, 0.05, g, { cast: false });
  operc.userData.operculum = true;
  const eye = add(new THREE.SphereGeometry(0.012, 6, 4), Mocean.eye, 0.1, 0.015, 0.04, g, { cast: false });
  g.userData.operculum = operc; g.userData.tail = tail;
  return g;
};
const school = new THREE.Group(); ocean.add(school);
const schoolFish = [];
{ const r = P.rng(53);
  for (let i = 0; i < 8; i++) {
    const fsh = buildFish(i % 2 ? Mocean.fishOrange : Mocean.fishBlue);
    fsh.position.set(-52.5 + (r() - 0.5) * 2.4, 1.2 + r() * 1.6, -10 + (r() - 0.5) * 1.6);
    fsh.userData.baseY = fsh.position.y; fsh.userData.ph = r() * 6;
    fsh.rotation.y = (r() - 0.5) * 0.8;
    school.add(fsh); schoolFish.push(fsh);
  }
}
const fleeFish = [];
{ const r = P.rng(59);
  for (let i = 0; i < 3; i++) {
    const fsh = buildFish(Mocean.fishBlue);
    fsh.position.set(-30 + i * 1.6, 1.6 + r() * 1.0, -10 + (r() - 0.5) * 1.2);
    fsh.userData.baseX = fsh.position.x; fsh.userData.baseY = fsh.position.y; fsh.userData.ph = r() * 6;
    ocean.add(fsh); fleeFish.push(fsh);
  }
}
const farFish = [];
{ const r = P.rng(61);
  for (let i = 0; i < 5; i++) {
    const fsh = buildFish(Mocean.farFish);
    fsh.scale.setScalar(2.2);
    fsh.position.set(-60 + i * 18 + r() * 4, 1 + r() * 3, -20 - r() * 8);
    fsh.userData.baseX = fsh.position.x; fsh.userData.ph = r() * 6;
    ocean.add(fsh); farFish.push(fsh);
  }
}
// ---------- regulator bubbles (rise 3 m from the diver's mouth, looping) ----------
const bubbles = [];
{ const r = P.rng(29);
  for (let i = 0; i < 24; i++) {
    const b = add(new THREE.SphereGeometry(0.012 + r() * 0.018, 6, 4), Mocean.bubble, 0, 0, 0, ocean, { cast: false });
    b.userData.ndSkip = true; b.userData.ph = i / 24; bubbles.push(b);
  }
}

// ============================================================================
// AIRFIELD layer for short #9 ("Why Airplane Windows Are Round"): one
// continuous airport apron along X, ground y = 0, stations in narration order:
// modern jet parked (S1 x=-52, nose east) -> house + car (S2 x=-40) ->
// jet nose (S3 x=-28) -> open apron (S4 x=-16) -> silver Comet (S5a x=-2) ->
// two Comets in the sky (S5b, above the apron) -> square-window demo rig
// (S6 x=+8) -> rounded-window demo rig (S7 x=+20) + departing jet in the sky.
// Driven by worldAt fields: crackK, splitK, breakK, departK, squareK, roundK.
// Ground planes use receiveShadow=false (the #4 ink-pass lesson: the sun's
// shadow camera covers only +/-40 m, so a big ground plane inside it would
// fall into false shadow and render as a black band at the horizon).
// Inserted before the cards section; animated in worldState (airfield block).
// ============================================================================
const airfield = new THREE.Group(); scene.add(airfield); airfield.visible = false;
const rrectShape = (w, h, r) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};
const Mair = {
  concrete: texM(P.plaster(8), 100, 100, '#a3a3a0'), // round 1: stone read as dark giant slabs; plaster is light fine concrete
  grass: texM(P.grass(6), 40, 40),
  lineY: toon({ color: '#e8b13a' }), lineW: toon({ color: '#e8e8e8' }),
  fusWhite: toon({ color: '#eef0f2' }), fusSilver: toon({ color: '#c8ccd2' }),
  cheat: toon({ color: '#2a5aa8' }), finBlue: toon({ color: '#2a5aa8' }), finRed: toon({ color: '#b8282b' }),
  glassDark: toon({ color: '#1d2a3a' }),
  glassSky: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#2a4a6a', emissive: '#7ab8e8', emissiveIntensity: 0.35 }),
  engine: toon({ color: '#9a9ea6' }), tyre: toon({ color: '#1d1f24' }),
  panelAlu: toon({ color: '#b8bcc4', side: THREE.DoubleSide }),
  frameDark: toon({ color: '#3a3f4a' }),
  stand: toon({ color: '#4a4e56' }),
  brick: toon({ color: '#b98a68' }), roofRed: toon({ color: '#8a4a3a' }), // round 4: flat light toon — plaster blotches still read near-black
  winFrame: toon({ color: '#f2ede2' }),
  terminal: texM(P.plaster(8), 4, 2, '#c8c4b8'), termGlass: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#5a7a9a', emissive: '#9fc8e8', emissiveIntensity: 0.3 }),
  tower: toon({ color: '#e8e4da' }),
  cone: toon({ color: '#e06a1a' }),
  arrowRed: new THREE.MeshBasicMaterial({ color: '#ff4030', transparent: true, opacity: 0.85 }),
  arrowBlue: new THREE.MeshBasicMaterial({ color: '#3a8ad8', transparent: true, opacity: 0.85 }),
  arrowGreen: new THREE.MeshBasicMaterial({ color: '#3fae5a', transparent: true, opacity: 0.85 }),
  crackMat: new THREE.MeshBasicMaterial({ color: '#14141a' }),
  contrailMat: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }),
  cartBody: toon({ color: '#e8e4da' }),
};
{ // ground: grass disc far below the apron plane, apron plane on top (both receiveShadow OFF)
  const gr = add(new THREE.CircleGeometry(1150, 48), Mair.grass, 0, -0.06, 0, airfield, { cast: false });
  gr.rotation.x = -Math.PI / 2; gr.receiveShadow = false;
  const ap = add(new THREE.PlaneGeometry(800, 900), Mair.concrete, 0, 0, -300, airfield, { cast: false });
  ap.rotation.x = -Math.PI / 2; ap.receiveShadow = false; // spans x -400..+400, z -750..+150
  // taxi lines: yellow lead-in lines + white dashes along the apron
  for (const z of [-6, 2]) { const yl = add(new THREE.PlaneGeometry(120, 0.18), Mair.lineY, -14, 0.02, z, airfield, { cast: false }); yl.rotation.x = -Math.PI / 2; yl.receiveShadow = false; }
  for (let x = -70; x <= 40; x += 6) { const d = add(new THREE.PlaneGeometry(2.5, 0.15), Mair.lineW, x, 0.02, -16, airfield, { cast: false }); d.rotation.x = -Math.PI / 2; d.receiveShadow = false; }
  // orange traffic cones: scale markers near the jets and the rigs
  for (const [x, z] of [[-58, -8], [-46, -8], [-8, -8], [4, -8], [5, -8], [17, -8], [23, -8]]) {
    add(new THREE.ConeGeometry(0.18, 0.55, 10), Mair.cone, x, 0.28, z, airfield, { cast: false });
  }
  // rolling hills + mountains far away (never a dark band: bright haze colours)
  const rh = P.rng(44);
  for (let i = 0; i < 16; i++) { const a = rh() * Math.PI * 2, d = 220 + rh() * 180;
    const h = add(new THREE.SphereGeometry(50 + rh() * 50, 20, 10), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d, -14, Math.sin(a) * d, airfield, { cast: false }); h.scale.y = 0.4 + rh() * 0.25; }
  for (let i = 0; i < 12; i++) { const a = rh() * Math.PI * 2, d = 560 + rh() * 180, hh = 120 + rh() * 100, r_ = 110 + rh() * 60;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * d, -5, Math.sin(a) * d); airfield.add(g);
    add(new THREE.ConeGeometry(r_, hh, 7), M.mount, 0, hh / 2, 0, g, { cast: false });
    add(new THREE.ConeGeometry(r_ * 0.3, hh * 0.3, 7), M.snow, 0, hh * 0.86, 0, g, { cast: false }); }
  // terminal building + control tower far east (depth + scale)
  add(tbox(40, 12, 15, 4), Mair.terminal, 110, 6, -70, airfield, { cast: false });
  add(new THREE.PlaneGeometry(36, 8), Mair.termGlass, 110, 6, -62.4, airfield, { cast: false }).userData.ndSkip = true;
  add(tbox(24, 8, 12, 3), Mair.terminal, 78, 4, -78, airfield, { cast: false });
  add(new THREE.CylinderGeometry(2, 2.4, 28, 12), Mair.tower, 88, 14, -88, airfield, { cast: false });
  add(tbox(7, 4, 7, 2), Mair.termGlass, 88, 30, -88, airfield, { cast: false });
  add(new THREE.CylinderGeometry(0.06, 0.06, 5, 6), Mair.stand, 88, 34, -88, airfield, { cast: false });
}
// ---------- jet builder (fuselage along X, nose +X) ----------
// opts: len, rad, fuselage, cheat (or null), fin, windows 'round'|'square',
// nWin, engines 2|4, wingX, breakable (tail separates for the P5b breakup).
const mkJet = (opts) => {
  const g = new THREE.Group();
  const R = opts.rad, L = opts.len;
  const fusLen = opts.breakable ? L - 5 : L;
  const fusC = opts.breakable ? 2.5 : 0;
  const fus = add(new THREE.CylinderGeometry(R, R, fusLen, 24), opts.fuselage, fusC, 0, 0, g);
  fus.rotation.z = Math.PI / 2;
  const nose = add(new THREE.ConeGeometry(R, R * 1.6, 24), opts.fuselage, fusC + fusLen / 2 + R * 0.8, 0, 0, g);
  nose.rotation.z = -Math.PI / 2;
  // cockpit windows: dark panes on the nose cone
  for (const s of [-1, 1]) {
    const cw = add(new THREE.PlaneGeometry(0.5, 0.32), Mair.glassDark, fusC + fusLen / 2 + R * 0.95, 0.45, s * 0.72, g, { cast: false });
    cw.rotation.y = s * 0.55; cw.rotation.x = -0.25;
  }
  // cheatline stripe along the fuselage side (both sides)
  if (opts.cheat) for (const s of [-1, 1]) {
    const ch = add(new THREE.PlaneGeometry(fusLen * 0.92, 0.28), opts.cheat, fusC, 0.15, s * (R * 0.995), g, { cast: false });
    ch.rotation.y = s > 0 ? 0 : Math.PI;
  }
  // passenger windows along the +Z side (the camera side)
  const winY = R * 0.22, winZ = Math.sqrt(R * R - winY * winY) + 0.02;
  // ROUND 1 FIX: the old flat pane sat at constant z and the fuselage curve
  // buried its bottom half inside the skin (only top-half domes showed).
  // Tilt the pane to the surface normal so the whole pane sits proud.
  const winTilt = -Math.asin(winY / R);
  const nW = opts.nWin || 12;
  for (let i = 0; i < nW; i++) {
    const wx = fusC - fusLen / 2 + 3 + i * 0.55; // real window pitch ~0.55 m
    if (opts.windows === 'round') {
      const w = new THREE.Mesh(new THREE.ShapeGeometry(rrectShape(0.25, 0.35, 0.1)), Mair.glassSky);
      w.position.set(wx, winY, winZ); w.rotation.x = winTilt; w.userData.ndSkip = true; g.add(w);
    } else {
      const w = add(new THREE.PlaneGeometry(0.3, 0.4), Mair.glassDark, wx, winY, winZ, g, { cast: false });
      w.rotation.x = winTilt; w.userData.ndSkip = true;
    }
  }
  // wing: swept box at wingX, extending both sides (low wing)
  const wing = add(box(L * 0.22, 0.18, R * 2.0), opts.fuselage, opts.wingX || 0, -R * 0.55, 0, g); // round 5: straight + short — the swept tip crossed the house front and read as a white shelf in P2
  // engines: under the wing (2) or buried in the wing roots (4, Comet)
  const engR = opts.engines === 4 ? 0.32 : 0.55, engL = opts.engines === 4 ? 1.0 : 2.2;
  const engZ = opts.engines === 4 ? [0.7, 1.4] : [1.9];
  for (const s of [-1, 1]) for (const ez of engZ) {
    const e = add(new THREE.CylinderGeometry(engR, engR * 0.9, engL, 12), Mair.engine, (opts.wingX || 0) + 1.2, -R * 0.95, s * ez, g);
    e.rotation.z = Math.PI / 2;
    const intake = add(new THREE.CircleGeometry(engR * 0.92, 12), Mair.glassDark, (opts.wingX || 0) + 1.2 + engL / 2 + 0.01, -R * 0.95, s * ez, g, { cast: false });
    intake.rotation.y = Math.PI / 2; intake.userData.ndSkip = true;
  }
  // landing gear: nose wheel + two mains
  const gear = (x, z) => {
    add(new THREE.CylinderGeometry(0.05, 0.05, R * 0.8, 6), Mair.stand, x, -R - 0.4, z, g, { cast: false });
    const wgeo = new THREE.CylinderGeometry(0.32, 0.32, 0.18, 12); wgeo.rotateX(Math.PI / 2);
    add(wgeo, Mair.tyre, x, -R - 0.75, z, g, { cast: false });
  };
  if (opts.gear !== false) { // flying jets (sky + departing) retract the gear
    gear(fusC + fusLen / 2 - 2, 0);
    gear((opts.wingX || 0) - 1, 1.1); gear((opts.wingX || 0) - 1, -1.1);
  }
  // tail section (separate group when breakable, so it can separate mid-air)
  const tailG = new THREE.Group(); g.add(tailG);
  if (opts.breakable) {
    tailG.position.set(fusC - fusLen / 2, 0, 0); // joint at the rear of the front fuselage
    const rear = add(new THREE.CylinderGeometry(R, R, 5, 24), opts.fuselage, -2.5, 0, 0, tailG);
    rear.rotation.z = Math.PI / 2;
    const tc = add(new THREE.ConeGeometry(R * 0.9, R * 1.8, 24), opts.fuselage, -5 - R * 0.9, 0, 0, tailG);
    tc.rotation.z = Math.PI / 2;
    const fin = add(box(0.25, R * 2.2, R * 1.6), opts.fin || opts.fuselage, -5.5, R * 1.2, 0, tailG);
    fin.rotation.z = 0.35;
    for (const s of [-1, 1]) { const hs = add(box(R * 1.8, 0.15, R * 1.1), opts.fuselage, -5.5, R * 0.5, s * R * 1.0, tailG); hs.rotation.y = s * 0.3; }
  } else {
    const tc = add(new THREE.ConeGeometry(R * 0.9, R * 1.8, 24), opts.fuselage, -L / 2 - R * 0.9, 0, 0, tailG);
    tc.rotation.z = Math.PI / 2;
    const fin = add(box(0.25, R * 2.2, R * 1.6), opts.fin || opts.fuselage, -L / 2 - R * 0.6, R * 1.2, 0, tailG);
    fin.rotation.z = 0.35;
    for (const s of [-1, 1]) { const hs = add(box(R * 1.8, 0.15, R * 1.1), opts.fuselage, -L / 2 - R * 0.5, R * 0.5, s * R * 1.0, tailG); hs.rotation.y = s * 0.3; }
  }
  return { g, tailG };
};
// ---- S1/S3 modern jet parked (centre -44, nose east; wing at -44, ahead of the S1 window station) ----
const jetModern = mkJet({ len: 34, rad: 1.95, fuselage: Mair.fusWhite, cheat: Mair.cheat, fin: Mair.finBlue, windows: 'round', nWin: 48, engines: 2, wingX: 0 });
jetModern.g.position.set(-44, 2.9, -13); airfield.add(jetModern.g);
// ---- S5a silver Comet parked (centre -4; wing at -7, ahead of the hero's S5a station at -2) ----
const jetComet = mkJet({ len: 28, rad: 1.5, fuselage: Mair.fusSilver, cheat: null, fin: Mair.finRed, windows: 'square', nWin: 40, engines: 4, wingX: -3 });
jetComet.g.position.set(-4, 2.3, -13); airfield.add(jetComet.g);
// ---- S2 house + car (square windows, at the hero's eye level) ----
{
  const house = new THREE.Group(); house.position.set(-41.5, 0, -13); airfield.add(house);
  add(tbox(5, 3.2, 4.5, 2), Mair.brick, 0, 1.6, 0, house);
  const rf = add(new THREE.ConeGeometry(3.9, 1.7, 4), Mair.roofRed, 0, 4.05, 0, house); rf.rotation.y = Math.PI / 4; rf.scale.set(1.35, 1, 1.2);
  add(box(1.35, 1.65, 0.08), Mair.winFrame, -0.9, 1.9, 2.28, house, { cast: false }); // square window frame
  add(box(1.15, 1.45, 0.06), Mair.glassDark, -0.9, 1.9, 2.3, house, { cast: false }); // square window glass (true 90 deg corners)
  add(box(0.9, 1.9, 0.1), Mair.frameDark, 1.4, 0.95, 2.28, house, { cast: false }); // door
  const car = mkCar(Mcity.carB); car.g.position.set(-39, 0, -11.5); car.g.rotation.y = -0.35; airfield.add(car.g); // round 2/4: beside the house so window + car fit one portrait frame
}
// ---- windsock (S1 dressing, turns with the wind) ----
const sockPole = add(new THREE.CylinderGeometry(0.06, 0.08, 4, 8), Mair.stand, -58, 2, -16, airfield);
const sockGroup = new THREE.Group(); sockGroup.position.set(-58, 4, -16); airfield.add(sockGroup);
const airSockCone = add(new THREE.ConeGeometry(0.2, 1.1, 10, 1, true), Mair.cone, 0.6, 0, 0, sockGroup, { cast: false });
airSockCone.rotation.z = -Math.PI / 2;
// ---- ground-crew cart (ambient motion along the apron, far behind the hero) ----
const cart = new THREE.Group(); airfield.add(cart);
add(tbox(1.4, 0.5, 0.9, 1), Mair.cartBody, 0, 0.55, 0, cart);
add(tbox(0.9, 0.4, 0.8, 1), Mair.termGlass, 0.15, 1.0, 0, cart, { cast: false });
for (const [dx, dz] of [[-0.5, 0.45], [-0.5, -0.45], [0.5, 0.45], [0.5, -0.45]]) {
  const wgeo = new THREE.CylinderGeometry(0.18, 0.18, 0.12, 10); wgeo.rotateX(Math.PI / 2);
  add(wgeo, Mair.tyre, dx, 0.18, dz, cart, { cast: false });
}
cart.position.set(-70, 0, -20);
// ---- taxiing jet far behind (ambient motion, z=-45) ----
const taxiJet = mkJet({ len: 34, rad: 1.95, fuselage: Mair.fusWhite, cheat: Mair.cheat, fin: Mair.finBlue, windows: 'round', nWin: 16, engines: 2, wingX: 0 });
taxiJet.g.scale.setScalar(0.8); taxiJet.g.position.set(-60, 2.3, -45); airfield.add(taxiJet.g);
// ---- distant parked jets (depth, far east) ----
for (const [x, z, ry] of [[70, -45, 0.15], [96, -52, -0.1]]) {
  const dj = mkJet({ len: 34, rad: 1.95, fuselage: Mair.fusWhite, cheat: Mair.cheat, fin: Mair.finBlue, windows: 'round', nWin: 16, engines: 2, wingX: 0 });
  dj.g.position.set(x, 2.9, z); dj.g.rotation.y = ry; airfield.add(dj.g);
}
// ---------- demo rigs: fuselage-skin test panels on stands ----------
// The panel is a curved cylinder segment (radius 1.95, the real fuselage
// radius) facing +Z; the window sits on its surface at hero height. The
// square rig's panel is built in two halves so the right half can split off
// on "cracks" (f718). The rounded rig's panel is one piece (it never breaks).
const mkArrow = (mat) => {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.32, 8), mat);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 10), mat);
  head.position.y = 0.24; g.add(shaft); g.add(head);
  shaft.userData.ndSkip = true; head.userData.ndSkip = true;
  g.userData.mat = mat; // the arrow is a Group — its material lives here
  // ROUND 3: no rotation — the arrow lies flat in the panel plane pointing
  // +Y; each placement sets rotation.z so it points at the window centre.
  return g;
};
const mkRig = (x, shape) => {
  const g = new THREE.Group(); g.position.set(x, 0, -13); airfield.add(g);
  // stand: two legs + base bar
  for (const s of [-1, 1]) add(box(0.12, 0.75, 0.12), Mair.stand, s * 0.7, 0.38, 0, g);
  add(box(1.7, 0.1, 0.5), Mair.stand, 0, 0.05, 0, g);
  // panel halves: left (theta -0.45..0.15) and right (theta 0.15..0.45) — the
  // split line at theta 0.15 (x≈+0.29) is where the crack starts, at the
  // square window's top-right corner.
  const panelL = add(new THREE.CylinderGeometry(1.95, 1.95, 1.6, 24, 1, true, -0.45, 0.6), Mair.panelAlu, 0, 1.5, 0, g, { cast: false });
  const panelR = add(new THREE.CylinderGeometry(1.95, 1.95, 1.6, 24, 1, true, 0.15, 0.3), Mair.panelAlu, 0, 1.5, 0, g, { cast: false });
  // window: dark glass on the panel surface (z local 1.97, just proud of the skin at 1.95)
  let win;
  if (shape === 'square') {
    add(new THREE.PlaneGeometry(0.68, 0.78), Mair.frameDark, 0, 1.55, 1.96, g, { cast: false });
    win = add(new THREE.PlaneGeometry(0.55, 0.65), Mair.glassDark, 0, 1.55, 1.98, g, { cast: false });
  } else {
    const frame = new THREE.Mesh(new THREE.ShapeGeometry(rrectShape(0.68, 0.78, 0.3)), Mair.frameDark);
    frame.position.set(0, 1.55, 1.96); g.add(frame);
    win = new THREE.Mesh(new THREE.ShapeGeometry(rrectShape(0.55, 0.65, 0.24)), Mair.glassSky);
    win.position.set(0, 1.55, 1.98); win.userData.ndSkip = true; g.add(win);
  }
  win.userData.ndSkip = true;
  return { g, panelL, panelR, win };
};
const rigSquare = mkRig(8, 'square');
const rigRound = mkRig(20, 'round');
// ---- square-rig crack: 5 jagged segments from the window's top-right corner,
// appearing one by one as crackK grows f637-718 ----
const crackSegs = [];
{
  const path = [[0.34, 1.92, -0.5], [0.48, 2.02, -0.9], [0.62, 2.1, -0.4], [0.76, 2.18, -0.8], [0.88, 2.24, -0.5]];
  for (const [cx, cy, rz] of path) {
    const s = add(box(0.03, 0.3, 0.012), Mair.crackMat, cx, cy, 2.0, rigSquare.g, { cast: false });
    s.rotation.z = rz; s.userData.ndSkip = true; s.visible = false; crackSegs.push(s);
  }
}
// ---- square-rig fragment: a shard of skin that falls when the panel splits ----
const fragment = add(box(0.22, 0.3, 0.02), Mair.panelAlu, 0.42, 1.98, 2.02, rigSquare.g, { cast: false });
fragment.visible = false;
// ---- pressure arrows: RED, bunching at the square corners (P6) ----
const sqArrows = [];
{
  const spots = [[-0.48, 1.12], [0.48, 1.12], [-0.48, 1.98], [0.48, 1.98], [-0.62, 1.55], [0.62, 1.55], [0, 1.02], [0, 2.08]];
  for (const [ax, ay] of spots) {
    const a = mkArrow(Mair.arrowRed.clone());
    a.position.set(ax, ay, 2.06); a.rotation.z = Math.atan2(1.55 - ay, 0 - ax) - Math.PI / 2; // point at the window centre (0, 1.55)
    a.userData.ph = Math.random() * 6; rigSquare.g.add(a); sqArrows.push(a);
  }
}
// ---- stress arrows: BLUE/GREEN, flowing evenly around the rounded rim (P7) ----
const rdArrows = [];
for (let i = 0; i < 8; i++) {
  const a = mkArrow(i % 2 ? Mair.arrowGreen.clone() : Mair.arrowBlue.clone());
  a.userData.phase = i / 8; rigRound.g.add(a); rdArrows.push(a);
}
// ---------- sky jets (P5b): two silver Comets at ~110 m, one breaking apart ----------
const skyLevel = mkJet({ len: 28, rad: 1.5, fuselage: Mair.fusSilver, cheat: null, fin: Mair.finRed, windows: 'square', nWin: 12, engines: 4, wingX: -3, gear: false });
skyLevel.g.position.set(-32, 48, -150); airfield.add(skyLevel.g); // round 5: far + high; the breaker flies lower + closer — two distinct jets
const skyBreak = mkJet({ len: 28, rad: 1.5, fuselage: Mair.fusSilver, cheat: null, fin: Mair.finRed, windows: 'square', nWin: 12, engines: 4, wingX: -3, breakable: true, gear: false });
skyBreak.g.position.set(4, 38, -135); airfield.add(skyBreak.g);
// crack ring at the break joint (visible once the fuselage starts to split)
const breakRing = add(new THREE.TorusGeometry(1.52, 0.06, 8, 24), Mair.crackMat, -9, 0, 0, skyBreak.g, { cast: false });
breakRing.rotation.y = Math.PI / 2; breakRing.userData.ndSkip = true; breakRing.visible = false;
// debris: 3 fragments that fall as the tail separates
const debris = [];
for (let i = 0; i < 3; i++) {
  const d = add(box(0.5 - i * 0.1, 0.3, 0.2), Mair.fusSilver, -10 - i * 2, 38, -110, airfield, { cast: false });
  d.visible = false; debris.push(d);
}
// ---------- departing jet (P7 payoff): modern jet climbing away + contrail ----------
const departJet = mkJet({ len: 34, rad: 1.95, fuselage: Mair.fusWhite, cheat: Mair.cheat, fin: Mair.finBlue, windows: 'round', nWin: 16, engines: 2, wingX: 0, gear: false });
departJet.g.position.set(26, 18, -80); airfield.add(departJet.g);
const contrail = add(new THREE.PlaneGeometry(20, 0.5), Mair.contrailMat, 21, 18, -80, airfield, { cast: false });
contrail.userData.ndSkip = true; contrail.visible = false;

// ============================================================================
// DIAMOND layer for short #10 ("The Bank Heist With Zero Broken Locks"): one
// continuous building section along X, ground y = 0, stations in narration
// order: street outside the Diamond Centre (S1 x=-56) -> vault corridor +
// steel door with ten sensor fixtures (S2 x=-30) -> vault interior, box
// walls (S3 x=-18) -> police room (S4 x=-6) -> office upstairs on a raised
// platform y=3 (S6 x=+8) -> back to the vault door for the watch (S7) and
// the night copy (S8, same door, different framing/light).
// Driven by worldAt fields: doorK, dialK, keyK, calK, camOn, keysOn, signK.
// Ground planes use receiveShadow=false (the #4 ink-pass lesson: the sun's
// shadow camera covers only +/-40 m, so a big ground plane inside it would
// fall into false shadow and render as a black band at the horizon).
// Inserted before the cards section; animated in worldState (diamond block).
// ============================================================================
const diamond = new THREE.Group(); scene.add(diamond); diamond.visible = false;
const Md = {
  pave: texM(P.stone(9), 160, 100, '#a8a094'),
  road: toon({ color: '#6a6560' }),
  facade: texM(P.stone(9), 4, 2, '#c8b8a0'),
  facadeFar: texM(P.stone(9), 3, 2, '#a89a88'),
  winDark: toon({ color: '#232c3a' }),
  canopy: toon({ color: '#3a3f4a' }),
  gold: toon({ color: '#c8a04a' }),
  wallCream: texM(P.plaster(8), 2, 1, '#ddd5c2'),
  wallGreen: texM(P.plaster(8), 2, 1, '#7a8a72'),
  carpet: toon({ color: '#5a3a42' }),
  steel: toon({ color: '#8a9098' }),
  steelDark: toon({ color: '#4a4e56' }),
  brass: toon({ color: '#c8a04a' }),
  boxSteel: toon({ color: '#a8adb4' }),
  boxOpen: toon({ color: '#6a6f76' }),
  woodDark: toon({ color: '#5a3a24' }),
  deskWood: toon({ color: '#7a5434' }),
  paperWhite: toon({ color: '#f2ede2' }),
  dayGate: toon({ color: '#2a4a3a' }),
  bagDark: toon({ color: '#23202a' }),
  greenLight: new THREE.MeshBasicMaterial({ color: '#39d353' }),
  redDot: new THREE.MeshBasicMaterial({ color: '#ff3020', transparent: true, opacity: 1 }),
  diamondMat: new THREE.MeshBasicMaterial({ color: '#dff4ff' }),
  vaultLight: new THREE.MeshBasicMaterial({ color: '#fff8e0', transparent: true, opacity: 1 }),
  corridorLight: new THREE.MeshBasicMaterial({ color: '#fff2d0' }), // ceiling light panels (always on, incl. night)
  moteMat: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 }),
};
// ---- sign textures (paintLabel helper from main.js) ----
// paintLabel's canvas is 256x80 — "DIAMOND CENTRE" at bold 44px overflows it
// (f0 still: "MOND CENT"). The facade sign gets a wide canvas of its own.
const signTex = (text, bg, fg) => { const t = new THREE.CanvasTexture(paintLabel(text, bg, fg)); t.colorSpace = THREE.SRGBColorSpace; return t; };
const signMat = (text, bg, fg) => new THREE.MeshBasicMaterial({ map: signTex(text, bg, fg) });
const paintSignWide = (text, bg, fg) => {
  const c = document.createElement('canvas'); c.width = 640; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 640, 96); g.fillStyle = fg; g.font = 'bold 48px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 320, 50); return c;
};
const signMatWide = (text, bg, fg) => { const t = new THREE.CanvasTexture(paintSignWide(text, bg, fg)); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t }); };

// ---- ground: one big pave plane + a darker road strip along the street ----
{
  const gr = add(new THREE.PlaneGeometry(260, 160), Md.pave, -20, 0, -20, diamond, { cast: false });
  gr.rotation.x = -Math.PI / 2; gr.receiveShadow = false;
  const rd = add(new THREE.PlaneGeometry(200, 5), Md.road, -20, 0.01, -2, diamond, { cast: false });
  rd.rotation.x = -Math.PI / 2; rd.receiveShadow = false;
  // distant skyline: pale building silhouettes far north + far west/east (never a dark band)
  for (const [x, z, w, h] of [[-95, -42, 18, 14], [-70, -48, 22, 18], [-40, -52, 16, 12], [-10, -48, 20, 15], [20, -46, 18, 13], [45, -44, 22, 17]]) {
    add(tbox(w, h, 8, 2), Md.facadeFar, x, h / 2, z, diamond, { cast: false });
  }
}

// ---- S1 street: Diamond Centre facade, entrance, canopy, sign, flag, bollards ----
const flagGroup = new THREE.Group(); flagGroup.position.set(-50, 9.5, -13); diamond.add(flagGroup);
{
  add(tbox(40, 12, 6, 3), Md.facade, -56, 6, -16, diamond); // main facade, front face at z=-13
  // window rows on the facade front (z=-12.98)
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
    if (r === 0 && c >= 3 && c <= 4) continue; // the entrance bay has no windows
    add(new THREE.PlaneGeometry(1.4, 1.7), Md.winDark, -72 + c * 4.6, 2.2 + r * 2.6, -12.97, diamond, { cast: false });
  }
  // entrance: glass double doors in a gold frame (not a black monolith) + canopy + gold nameplate
  add(box(3.4, 3.7, 0.12), Md.gold, -56, 1.85, -12.98, diamond, { cast: false }); // door frame
  add(box(1.5, 3.5, 0.1), new THREE.MeshToonMaterial({ gradientMap: grad, color: '#3a4a5a', emissive: '#5a7a9a', emissiveIntensity: 0.25 }), -56.8, 1.78, -12.94, diamond, { cast: false });
  add(box(1.5, 3.5, 0.1), new THREE.MeshToonMaterial({ gradientMap: grad, color: '#3a4a5a', emissive: '#5a7a9a', emissiveIntensity: 0.25 }), -55.2, 1.78, -12.94, diamond, { cast: false });
  add(box(0.06, 1.0, 0.06), Md.gold, -56.8, 1.6, -12.88, diamond, { cast: false }); // door handles
  add(box(0.06, 1.0, 0.06), Md.gold, -55.2, 1.6, -12.88, diamond, { cast: false });
  add(tbox(4.6, 0.18, 1.6, 1), Md.canopy, -56, 3.7, -12.3, diamond);
  const sign = add(new THREE.PlaneGeometry(5.2, 1.0), signMatWide('DIAMOND CENTRE', '#232c3a', '#e8c85a'), -56, 4.6, -12.96, diamond, { cast: false });
  sign.userData.ndSkip = true;
  // flag pole + waving flag on the facade
  add(new THREE.CylinderGeometry(0.05, 0.06, 3.4, 8), Md.steelDark, -50, 8.2, -13, diamond, { cast: false });
  const fl = add(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshBasicMaterial({ color: '#c0303a', side: THREE.DoubleSide }), 0.8, 0, 0, flagGroup, { cast: false });
  fl.userData.ndSkip = true;
  // bollards along the pavement edge (none dead-centre in front of the entrance)
  for (let i = 0; i < 5; i++) { if (i === 2) continue; add(new THREE.CylinderGeometry(0.14, 0.16, 0.7, 10), Md.steelDark, -64 + i * 4, 0.35, -8, diamond, { cast: false }); }
  // neighbour buildings flanking the facade (frames never end on a void)
  add(tbox(16, 9, 6, 3), Md.facadeFar, -82, 4.5, -17, diamond);
  add(tbox(16, 10, 6, 3), Md.facadeFar, -28, 5, -17, diamond);
}

// ---- corridor shell (S2/S7/S8): back wall, side walls, ceiling, carpet ----
// Back wall spans x -38..-24 (the vault interior's back wall continues from
// -24 east; the corridor's east side wall at x=-24 is shared with the vault).
{
  add(tbox(14, 2.8, 0.4, 1), Md.wallGreen, -31, 1.4, -13.2, diamond); // back wall
  // side walls / ceiling / carpet run to z=-2 (past every corridor camera) so
  // no near edge looms in frame (f209: the ceiling's near edge filled the top third)
  add(tbox(0.3, 2.8, 11, 1), Md.wallGreen, -38, 1.4, -7.5, diamond); // west side wall
  add(tbox(0.3, 2.8, 11, 1), Md.wallGreen, -24, 1.4, -7.5, diamond); // east side wall (shared with the vault)
  const ceil = add(new THREE.PlaneGeometry(14, 11), Md.wallCream, -31, 2.8, -7.5, diamond, { cast: false });
  ceil.rotation.x = Math.PI / 2; ceil.receiveShadow = false;
  const fl = add(new THREE.PlaneGeometry(14, 11), Md.carpet, -31, 0.01, -7.5, diamond, { cast: false });
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = false;
  // runner rug down the corridor centre + a VAULT nameplate on the door frame + ceiling light panels
  const rug = add(new THREE.PlaneGeometry(1.6, 7), toon({ color: '#6a4a3a' }), -30, 0.02, -9.5, diamond, { cast: false });
  rug.rotation.x = -Math.PI / 2; rug.receiveShadow = false;
  const vaultSign = add(new THREE.PlaneGeometry(1.2, 0.22), signMatWide('VAULT', '#232c3a', '#e8c85a'), -30, 2.38, -12.86, diamond, { cast: false });
  vaultSign.userData.ndSkip = true;
  for (const px of [-32, -28]) {
    const pl = add(new THREE.PlaneGeometry(0.6, 0.3), Md.corridorLight, px, 2.78, -10, diamond, { cast: false });
    pl.rotation.x = Math.PI / 2; pl.userData.ndSkip = true;
  }
}

// ---- the vault door (hinged group; swings on doorK) + frame ----
const doorGroup = new THREE.Group(); doorGroup.position.set(-30.62, 0, -12.95); diamond.add(doorGroup);
{
  add(tbox(1.7, 2.5, 0.35, 1), Md.steelDark, -30, 1.25, -13.05, diamond); // door frame
  const slab = add(box(1.25, 2.25, 0.3), Md.steel, 0.62, 1.12, 0, doorGroup);
  // spoked wheel handle on the door front
  const wheel = add(new THREE.TorusGeometry(0.22, 0.03, 8, 24), Md.steelDark, 0.62, 1.25, 0.17, doorGroup, { cast: false });
  for (let i = 0; i < 3; i++) {
    const sp = add(box(0.4, 0.035, 0.035), Md.steelDark, 0.62, 1.25, 0.17, doorGroup, { cast: false });
    sp.rotation.z = i * Math.PI / 3;
  }
  // the same wheel on the door's back face, so the swung-open door still reads as a door (f209)
  add(new THREE.TorusGeometry(0.22, 0.03, 8, 24), Md.steelDark, 0.62, 1.25, -0.17, doorGroup, { cast: false });
  for (let i = 0; i < 3; i++) {
    const sp = add(box(0.4, 0.035, 0.035), Md.steelDark, 0.62, 1.25, -0.17, doorGroup, { cast: false });
    sp.rotation.z = i * Math.PI / 3;
  }
  // warm glow inside the doorway (1.2 wide: hidden behind the closed 1.25 slab,
  // revealed when the door swings open — reads as the lit vault interior)
  const glow = add(new THREE.PlaneGeometry(1.2, 2.2), new THREE.MeshBasicMaterial({ color: '#ffb45a', transparent: true, opacity: 0.55 }), -30, 1.25, -12.86, diamond, { cast: false });
  glow.userData.ndSkip = true;
  // keyhole on the door
  add(box(0.09, 0.14, 0.04), Md.steelDark, 0.95, 1.1, 0.16, doorGroup, { cast: false });
  // magnetic plates: one on the door edge, one on the frame, green field line between
  add(box(0.06, 0.18, 0.06), Md.brass, 1.22, 2.0, 0.17, doorGroup, { cast: false });
  add(box(0.06, 0.18, 0.06), Md.brass, -30 + 0.72, 2.0, -12.85, diamond, { cast: false });
  const gl1 = add(new THREE.SphereGeometry(0.025, 8, 8), Md.greenLight, -29.28, 2.0, -12.8, diamond, { cast: false });
  gl1.userData.ndSkip = true;
  // the long key: child of the door group, slides into the keyhole on keyK (P8)
  // and swings with the door once inserted
}
const keyGroup = new THREE.Group(); keyGroup.position.set(0.95, 1.1, 0.35); doorGroup.add(keyGroup);
{
  add(box(0.03, 0.03, 0.3), Md.brass, 0, 0, 0, keyGroup, { cast: false }); // blade (points -Z into the hole)
  add(box(0.03, 0.09, 0.05), Md.brass, 0, 0, 0.16, keyGroup, { cast: false }); // bow
  add(box(0.03, 0.05, 0.03), Md.brass, 0, -0.03, -0.08, keyGroup, { cast: false }); // teeth
  add(box(0.03, 0.05, 0.03), Md.brass, 0, -0.03, -0.02, keyGroup, { cast: false });
  keyGroup.visible = false;
}
// ---- control panel right of the door: dial (rotates on dialK) + keypad + hidden camera ----
const camGroup = new THREE.Group(); camGroup.position.set(-28.9, 1.98, -12.85); diamond.add(camGroup);
const redDotMesh = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), Md.redDot);
let dialMesh;
{
  add(tbox(0.55, 0.95, 0.08, 1), Md.steelDark, -28.9, 1.45, -12.98, diamond); // panel
  // the combination dial: ribbed cylinder facing +Z; rotation.z spins its face
  dialMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 20), Md.brass);
  dialMesh.rotation.x = Math.PI / 2; dialMesh.position.set(-28.9, 1.62, -12.9); diamond.add(dialMesh);
  // a dark notch on the dial face so its turns read on screen (a plain brass cylinder shows no rotation)
  add(box(0.02, 0.05, 0.02), Md.steelDark, 0.08, 0.04, 0, dialMesh, { cast: false });
  // keypad buttons: 3x3 tiny dark squares below the dial
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
    add(box(0.07, 0.07, 0.02), Md.winDark, -29.08 + c * 0.18, 1.28 - r * 0.14, -12.93, diamond, { cast: false });
  // hidden camera above the keypad (appears on camOn, f>=728)
  add(box(0.09, 0.06, 0.06), Md.steelDark, 0, 0, 0, camGroup, { cast: false });
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 10), Md.winDark);
  lens.rotation.x = Math.PI / 2; lens.position.set(0, -0.005, 0.045); camGroup.add(lens);
  redDotMesh.position.set(0.035, 0.02, 0.035); camGroup.add(redDotMesh);
  camGroup.visible = false;
}
// ---- the other eight sensor fixtures (each with a green status light) ----
const sensorDots = [];
const mkDot = (x, y, z) => { const d = add(new THREE.SphereGeometry(0.025, 8, 8), Md.greenLight, x, y, z, diamond, { cast: false }); d.userData.ndSkip = true; sensorDots.push(d); return d; };
{
  // seismic box, low on the west wall
  add(tbox(0.3, 0.22, 0.08, 1), Md.steelDark, -36, 0.5, -12.95, diamond);
  mkDot(-36, 0.66, -12.9);
  // heat dome on the corridor ceiling (DoubleSide: seen from below)
  const hd = add(new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ gradientMap: grad, color: '#a03028', side: THREE.DoubleSide }), -30, 2.78, -10, diamond, { cast: false });
  mkDot(-30, 2.7, -10);
  // Doppler radar box, on the back wall east of the door
  add(tbox(0.3, 0.22, 0.08, 1), Md.steelDark, -25.5, 1.8, -12.95, diamond);
  mkDot(-25.5, 1.96, -12.9);
  // light sensor on the ceiling near the door
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12), Md.steelDark, -28, 2.76, -12, diamond, { cast: false });
  mkDot(-28, 2.72, -12);
  // CCTV high on the west wall, aimed at the door
  const cctv = new THREE.Group(); cctv.position.set(-34, 2.4, -12.9); diamond.add(cctv);
  add(box(0.22, 0.14, 0.3), Md.steelDark, 0, 0, 0, cctv, { cast: false });
  const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 10), Md.winDark);
  cl.rotation.x = Math.PI / 2; cl.position.set(0.05, -0.02, 0.16); cctv.add(cl);
  cctv.rotation.y = -0.5;
  mkDot(-34, 2.28, -12.85);
  // day gate: barred steel gate swung open beside the door
  const gate = new THREE.Group(); gate.position.set(-31.6, 0, -12.6); gate.rotation.y = 1.2; diamond.add(gate);
  for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6), Md.dayGate, -0.5 + i * 0.25, 1.1, 0, gate, { cast: false });
  add(box(1.25, 0.06, 0.05), Md.dayGate, 0, 2.2, 0, gate, { cast: false });
  add(box(1.25, 0.06, 0.05), Md.dayGate, 0, 0.08, 0, gate, { cast: false });
  mkDot(-31.6, 2.3, -12.6);
}

// ---- S3 vault interior: box walls, open doors, table, bags, diamonds, light ----
const openDoors = [];
const vaultLightMat = Md.vaultLight;
const motes = []; // scattered diamonds (spin to glint)
const dust = []; // dust motes (drift)
{
  add(tbox(12, 2.8, 0.4, 1), Md.wallCream, -18, 1.4, -13.2, diamond); // back wall
  // west wall is the corridor's east side wall at x=-24 (shared, not duplicated)
  add(tbox(0.3, 2.8, 11, 1), Md.wallCream, -12, 1.4, -7.5, diamond); // east wall (runs to z=-2)
  const ceil = add(new THREE.PlaneGeometry(12, 11), Md.wallCream, -18, 2.8, -7.5, diamond, { cast: false });
  ceil.rotation.x = Math.PI / 2; ceil.receiveShadow = false;
  // box grid on the back wall: 10 cols x 5 rows of small steel doors
  const openSet = new Set([3, 8, 14, 21, 27, 33, 38, 44]); // 8 doors hang open
  let idx = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++, idx++) {
    const x = -22.8 + c * 1.06, y = 0.55 + r * 0.45;
    if (openSet.has(idx)) {
      const hg = new THREE.Group(); hg.position.set(x - 0.28, y, -12.92); diamond.add(hg);
      const d = add(box(0.56, 0.4, 0.03), Md.boxOpen, 0.28, 0, 0, hg, { cast: false });
      hg.rotation.y = -1.1; hg.userData.base = -1.1; hg.userData.ph = idx; openDoors.push(hg);
      add(box(0.04, 0.04, 0.02), Md.steelDark, 0.5, 0, 0.02, hg, { cast: false }); // keyhole on the open door
    } else {
      add(box(0.56, 0.4, 0.03), Md.boxSteel, x, y, -12.92, diamond, { cast: false });
      add(box(0.04, 0.04, 0.02), Md.steelDark, x + 0.2, y, -12.9, diamond, { cast: false });
    }
  }
  // table + bags in the middle
  add(tbox(1.6, 0.07, 0.8, 1), Md.deskWood, -18, 0.78, -11, diamond);
  for (const [dx, dz] of [[-0.7, -0.3], [-0.7, 0.3], [0.7, -0.3], [0.7, 0.3]])
    add(box(0.07, 0.78, 0.07), Md.woodDark, -18 + dx, 0.39, -11 + dz, diamond, { cast: false });
  add(tbox(0.45, 0.3, 0.35, 1), Md.bagDark, -18.3, 0.97, -11, diamond);
  add(tbox(0.4, 0.26, 0.32, 1), Md.bagDark, -17.6, 0.95, -10.9, diamond);
  // scattered diamonds glinting on the floor
  const drng = P.rng(7);
  for (let i = 0; i < 12; i++) {
    const d = add(new THREE.OctahedronGeometry(0.035), Md.diamondMat, -19.5 + drng() * 3, 0.05, -11.8 + drng() * 1.8, diamond, { cast: false });
    d.userData.ph = i * 1.3; motes.push(d);
  }
  // ceiling light panel
  add(new THREE.PlaneGeometry(1.2, 0.5), vaultLightMat, -18, 2.78, -10, diamond, { cast: false }).rotation.x = Math.PI / 2;
  // dust motes drifting in the light
  for (let i = 0; i < 6; i++) {
    const m = add(new THREE.SphereGeometry(0.015, 6, 6), Md.moteMat, -19 + i * 0.5, 1.5 + (i % 3) * 0.3, -10.5, diamond, { cast: false });
    m.userData.ph = i * 2.1; m.userData.baseY = 1.5 + (i % 3) * 0.3; dust.push(m);
  }
}

// ---- S4 police room: table, chairs, wall map, clock, keys + code sheet (appear f490) ----
const keysGroup = new THREE.Group(); keysGroup.position.set(-6.3, 0.79, -10.8); diamond.add(keysGroup);
const sheetMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), new THREE.MeshBasicMaterial({ color: '#f2ede2', side: THREE.DoubleSide }));
const clockMin = new THREE.Group(); const clockHr = new THREE.Group();
{
  add(tbox(10, 2.8, 0.4, 1), Md.wallCream, -6, 1.4, -13.2, diamond); // back wall
  add(tbox(0.3, 2.8, 11, 1), Md.wallCream, -11, 1.4, -7.5, diamond);
  add(tbox(0.3, 2.8, 11, 1), Md.wallCream, -1, 1.4, -7.5, diamond);
  // ceiling (was missing entirely — open sky + a skyline box showed above the back wall, f453/f509)
  const ceil = add(new THREE.PlaneGeometry(10, 11), Md.wallCream, -6, 2.8, -7.5, diamond, { cast: false });
  ceil.rotation.x = Math.PI / 2; ceil.receiveShadow = false;
  // one ceiling light panel (the ceiling was a bare beige field in f453/f509)
  const ppl = add(new THREE.PlaneGeometry(0.6, 0.3), Md.corridorLight, -6, 2.78, -10, diamond, { cast: false });
  ppl.rotation.x = Math.PI / 2; ppl.userData.ndSkip = true;
  // table + chairs
  add(tbox(1.8, 0.07, 0.9, 1), Md.deskWood, -6, 0.75, -11, diamond);
  for (const [dx, dz] of [[-0.8, -0.35], [-0.8, 0.35], [0.8, -0.35], [0.8, 0.35]])
    add(box(0.07, 0.75, 0.07), Md.woodDark, -6 + dx, 0.37, -11 + dz, diamond, { cast: false });
  // one chair only (the officer's, behind the table): the hero's chair hid his
  // whole torso behind its back in f453/f509, so it is removed — the hero stands clear
  for (const [cx, cz, ry] of [[-5.2, -11.9, Math.PI]]) {
    add(tbox(0.45, 0.05, 0.45, 1), Md.woodDark, cx, 0.45, cz, diamond);
    add(tbox(0.45, 0.6, 0.05, 1), Md.woodDark, cx, 0.78, cz + (ry ? -0.22 : 0.22), diamond);
    for (const [dx, dz] of [[-0.18, -0.18], [-0.18, 0.18], [0.18, -0.18], [0.18, 0.18]])
      add(box(0.04, 0.45, 0.04), Md.woodDark, cx + dx, 0.22, cz + dz, diamond, { cast: false });
  }
  // wall map of the district (painted canvas: streets + a red dot on the Diamond Centre)
  const mc = document.createElement('canvas'); mc.width = 256; mc.height = 192; const mg = mc.getContext('2d');
  mg.fillStyle = '#e8e0c8'; mg.fillRect(0, 0, 256, 192);
  mg.strokeStyle = '#8a8078'; mg.lineWidth = 5;
  for (const [x1, y1, x2, y2] of [[20, 40, 236, 40], [20, 100, 236, 100], [20, 160, 236, 160], [60, 10, 60, 182], [140, 10, 140, 182], [210, 10, 210, 182]]) { mg.beginPath(); mg.moveTo(x1, y1); mg.lineTo(x2, y2); mg.stroke(); }
  mg.fillStyle = '#c0303a'; mg.beginPath(); mg.arc(140, 100, 9, 0, 7); mg.fill();
  const mapTex = new THREE.CanvasTexture(mc); mapTex.colorSpace = THREE.SRGBColorSpace;
  add(box(1.3, 1.0, 0.05), Md.woodDark, -6, 1.75, -12.95, diamond, { cast: false });
  const map = add(new THREE.PlaneGeometry(1.15, 0.85), new THREE.MeshBasicMaterial({ map: mapTex }), -6, 1.75, -12.92, diamond, { cast: false });
  map.userData.ndSkip = true;
  // wall clock (in frame right of the map)
  add(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 20), Md.paperWhite, -4.2, 2.2, -12.92, diamond, { cast: false }).rotation.x = Math.PI / 2;
  clockMin.position.set(-4.2, 2.2, -12.89); diamond.add(clockMin);
  clockHr.position.set(-4.2, 2.2, -12.88); diamond.add(clockHr);
  const minHand = add(box(0.02, 0.15, 0.01), Md.steelDark, 0, 0.06, 0, clockMin, { cast: false });
  const hrHand = add(box(0.025, 0.1, 0.01), Md.steelDark, 0, 0.04, 0, clockHr, { cast: false });
  // keys + code sheet (slapped onto the table on "handed" f490)
  const ring = add(new THREE.TorusGeometry(0.06, 0.012, 8, 20), Md.brass, 0, 0.02, 0, keysGroup, { cast: false });
  ring.rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) add(box(0.02, 0.02, 0.12), Md.brass, -0.04 + i * 0.04, 0.02, 0.08, keysGroup, { cast: false });
  keysGroup.visible = false;
  sheetMesh.rotation.x = -Math.PI / 2; sheetMesh.position.set(-5.7, 0.8, -10.9); sheetMesh.visible = false; diamond.add(sheetMesh);
}

// ---- S6 office upstairs: platform y=3, stairs, desk, calendar, window, door + signs ----
const calPages = [];
const toLetSign = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), signMat('TO LET', '#f2ede2', '#2a2a34'));
const coSign = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), signMat('DIAMONDS', '#232c3a', '#e8c85a'));
{
  add(tbox(10, 0.3, 7, 1), Md.wallCream, 8, 2.85, -10.5, diamond); // platform slab (top y=3.0; light, not dark steel — f560 was unreadably dark)
  // stairs up from the ground at x=+1.5..+3
  for (let i = 0; i < 10; i++) add(tbox(0.18, 0.3, 1.4, 1), Md.steelDark, 1.6 + i * 0.16, 0.15 + i * 0.3, -10.5, diamond, { cast: false });
  // office walls run to y=9 and the ceiling runs to z=-1 (past the camera), so no
  // sky shows above the back wall in the wide P6 framing (f560)
  add(tbox(10, 6, 0.4, 1), Md.wallCream, 8, 6, -13.2, diamond);
  add(tbox(0.3, 6, 7, 1), Md.wallCream, 3, 6, -9.5, diamond);
  add(tbox(0.3, 6, 7, 1), Md.wallCream, 13, 6, -9.5, diamond);
  const ceil = add(new THREE.PlaneGeometry(10, 12), Md.wallCream, 8, 6, -7, diamond, { cast: false });
  ceil.rotation.x = Math.PI / 2; ceil.receiveShadow = false;
  // two warm ceiling light panels (the office was too dark, f560)
  for (const px of [6.5, 9.5]) {
    const pl = add(new THREE.PlaneGeometry(0.8, 0.4), Md.corridorLight, px, 5.98, -10.5, diamond, { cast: false });
    pl.rotation.x = Math.PI / 2; pl.userData.ndSkip = true;
  }
  // desk (standing height) + chair behind it
  add(tbox(1.6, 0.07, 0.8, 1), Md.deskWood, 8, 3.78, -11.5, diamond);
  for (const [dx, dz] of [[-0.7, -0.3], [-0.7, 0.3], [0.7, -0.3], [0.7, 0.3]])
    add(box(0.07, 0.78, 0.07), Md.woodDark, 8 + dx, 3.39, -11.5 + dz, diamond, { cast: false });
  add(tbox(0.45, 0.05, 0.45, 1), Md.woodDark, 8, 3.45, -12.3, diamond);
  add(tbox(0.45, 0.6, 0.05, 1), Md.woodDark, 8, 3.78, -12.52, diamond);
  // lease papers + loupe + sample tray on the desk
  add(new THREE.PlaneGeometry(0.3, 0.4), Md.paperWhite, 7.8, 3.82, -11.4, diamond, { cast: false }).rotation.x = -Math.PI / 2;
  add(new THREE.PlaneGeometry(0.3, 0.4), Md.paperWhite, 8.2, 3.82, -11.6, diamond, { cast: false }).rotation.x = -Math.PI / 2;
  add(new THREE.TorusGeometry(0.07, 0.015, 8, 20), Md.brass, 8.5, 3.83, -11.3, diamond, { cast: false }).rotation.x = Math.PI / 2;
  add(tbox(0.35, 0.05, 0.25, 1), Md.brass, 7.5, 3.84, -11.7, diamond);
  for (let i = 0; i < 4; i++) add(new THREE.OctahedronGeometry(0.025), Md.diamondMat, 7.4 + i * 0.07, 3.88, -11.7, diamond, { cast: false });
  // wall calendar: board + 12 pages hinged at the top (flip on calK)
  // Board sits left of the desk (x=6.6); the office door is right of the desk
  // (x=9.8) so the calendar, desk, door and window all fit one wide framing.
  // Pages carry a real month-grid texture (red header + date grid) so the flip
  // reads as a calendar, not blank paper (f560).
  const calTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#f2ede2'; g.fillRect(0, 0, 128, 160);
    g.fillStyle = '#c0303a'; g.fillRect(0, 0, 128, 24);
    g.strokeStyle = '#8a8078'; g.lineWidth = 2;
    for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo(8 + i * 16, 28); g.lineTo(8 + i * 16, 152); g.stroke(); }
    for (let j = 0; j <= 5; j++) { g.beginPath(); g.moveTo(8, 28 + j * 25); g.lineTo(120, 28 + j * 25); g.stroke(); }
    g.fillStyle = '#2a2a34'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center';
    for (let d = 1; d <= 28; d++) g.fillText(String(d), 16 + ((d - 1) % 7) * 16, 44 + Math.floor((d - 1) / 7) * 25);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  add(box(0.75, 0.95, 0.04), Md.woodDark, 6.6, 4.6, -12.95, diamond, { cast: false });
  for (let i = 0; i < 12; i++) {
    const geo = new THREE.PlaneGeometry(0.62, 0.82); geo.translate(0, -0.41, 0);
    const pg = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: calTex, side: THREE.DoubleSide }));
    pg.position.set(6.6, 5.02, -12.92 + i * 0.001); pg.userData.ndSkip = true; diamond.add(pg); calPages.push(pg);
  }
  // window on the back wall: dark glass + a lit corridor sliver behind it
  add(box(1.0, 1.2, 0.06), Md.woodDark, 10.5, 4.5, -12.95, diamond, { cast: false });
  add(new THREE.PlaneGeometry(0.85, 1.05), new THREE.MeshBasicMaterial({ color: '#2a3542' }), 10.5, 4.5, -12.91, diamond, { cast: false }).userData.ndSkip = true;
  add(new THREE.PlaneGeometry(0.3, 0.5), new THREE.MeshBasicMaterial({ color: '#e8d9a0' }), 10.5, 4.35, -12.9, diamond, { cast: false }).userData.ndSkip = true;
  // office door on the back wall (right of the desk) + signs (TO LET -> DIAMONDS on signK)
  add(box(0.95, 2.1, 0.08), Md.woodDark, 9.8, 4.05, -12.95, diamond, { cast: false });
  toLetSign.position.set(9.8, 4.9, -12.9); toLetSign.userData.ndSkip = true; diamond.add(toLetSign);
  coSign.position.set(9.8, 4.9, -12.9); coSign.userData.ndSkip = true; coSign.visible = false; diamond.add(coSign);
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
      e = max(e, smoothstep(.06, .15, (ds - d)/d));                           // depth jump, near side only — thresholds raised from (.006,.02): a flat ground plane receding to the horizon has a smooth depth gradient of 4-12% per sample near the horizon, which the old thresholds read as an occluding edge and painted as a 60px black band; real object edges jump 100%+ and still fire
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

function worldState(S, f) {
  // ---- scene switch: bridge | city | room (city is the default modern layer) ----
  const sc = S.scene ?? 'city';
  const bridgeOn = sc === 'bridge';
  world.visible = bridgeOn; city.visible = sc === 'city'; room.visible = sc === 'room'; glass.visible = sc === 'glass'; market.visible = sc === 'market';
  voice.visible = sc === 'city' && S.voiceProps !== false; // the voice props layer onto the city street (#6 hides them via voiceProps:false)
  airfield.visible = sc === 'airfield';
  diamond.visible = sc === 'diamond';
  batt.visible = sc === 'city'; // the battery props layer onto the city street
  ocean.visible = sc === 'ocean';
  // ---- voice: globe spin, speaker shake/hide, check light, fork pulse, air/bone rings ----
  if (sc === 'city') {
    globeBall.rotation.y = f * 0.01; // exactly one slow turn over the short
    // ---- batt (#6): % board repaint, voltmeter needle, cell ions, voltage bar, trapped glow ----
    const bk = S.pct ?? 20, bd = S.pctDark ?? 0;
    if (bk !== battLastPct || bd !== battLastDark) { battLastPct = bk; battLastDark = bd; paintPct(bk, bd); Mbat.pctMat.map.needsUpdate = true; }
    const nd = S.needleDeg ?? -0.7; // voltmeter needle: negative = green/left, positive = red/right
    voltNeedle.rotation.z = -nd;
    const vf = Math.max(0, Math.min(1, (0.85 - nd) / 1.55)); // ROUND 3c (f680): the needle convention is negative=green/full, positive=red/dead (see story.js needleDegAt) — so vf=1 at nd=-0.7 and vf=0 at nd=+0.85. The 3b rewrite (nd+0.7) inverted the HEIGHT (90% full while the needle sat in the red). Height restored; the ROUND 3 colour fix (green at vf=1, red at vf=0) stays.
    voltFill.scale.y = Math.max(0.02, vf); // bottom-pivot geometry: position stays at the bar's foot (y 0.9)
    Mbat.voltFillMat.color.setRGB(0.25 + 0.5 * (1 - vf), 0.68 - 0.49 * (1 - vf), 0.35 - 0.16 * (1 - vf)); // ROUND 3 (f680): the lerp was inverted (red at full, green at dead) — green = full, red = empty
    const sp = S.ionSpeed ?? 1; // ions drift cathode -> anode; near-still when frozen
    for (let i = 0; i < ions.length; i++) {
      const p = ((f * 0.02 * sp + i / 6) % 1);
      ions[i].position.y = 2.05 - p * 0.67;
    }
    Mbat.electroMat.opacity = 0.12 + 0.35 * sp; // electrolyte glow dims as it thickens
    const trapk = S.trapK ?? 0;
    Mbat.trapGlowMat.opacity = trapk * (0.4 + 0.18 * Math.sin(f * 0.21)); // trapped core pulses slowly
    const sk = S.shakeK ?? 0; // ROUND 2 (f330): the card-drawn speaker was hidden behind the torso — the 3D speaker now LIFTS into the hands f311-362 (hands at card [220,660]/[380,660] = world y 0.73, x -28 +/- 0.14)
    if (f >= 311 && f < 362) { speaker3.position.set(-27.78, 0.78, -9.6); speaker3.rotation.z = Math.sin(f * 1.2) * 0.12 * sk; speaker3.rotation.x = Math.sin(f * 1.7) * 0.06 * sk; } // ROUND 3 (f330): the lifted speaker projected 0.22 m left of the hero's centre, so the R hand missed its edge — shifted right to meet the card hands
    else { speaker3.position.set(-28, 0.53, -9.3); speaker3.rotation.z = f >= 362 ? 0.12 : 0; speaker3.rotation.x = 0; } // crooked set-down after f362 (ROUND 4: the -27.62 shift floated the speaker BESIDE the crate — it must sit at the crate's x=-28; the on-screen off-centre is natural perspective)
    const tk = S.truthK ?? 0; // the green check lights on "truth." (f433)
    Mvoice.checkMat.opacity = tk; Mvoice.checkTick.opacity = tk;
    airArrow.position.y = airArrow.userData.baseY + ((f >= 520 && f < 535) ? Math.sin(f * 0.5) * 0.05 : 0); // blue arrow pulses on "two"
    boneArrow.position.y = boneArrow.userData.baseY + ((f >= 535 && f < 550) ? Math.sin(f * 0.5) * 0.05 : 0); // orange arrow pulses on "paths:"
    const ak = S.airK ?? 0;
    for (let i = 0; i < 3; i++) { // S6: thin fast blue rings race mouth -> ear panel (z -9.8 -> -14.5)
      const ph = ((f * 0.03 + i / 3) % 1);
      airRings[i].position.z = -9.8 - ph * 4.7; airRings[i].scale.setScalar(0.4 + ph * 1.2);
      airRings[i].material.opacity = (f < 596 ? ak : 0) * (1 - ph) * 0.9; airRings[i].visible = f < 596 && ak > 0.01;
      const phf = ((f * 0.025 + i / 3) % 1); // S8: blue rings drift hero -> friends (z -10.2 -> -12)
      airRingsF[i].position.z = -10.2 - phf * 1.8; airRingsF[i].scale.setScalar(0.4 + phf * 0.9);
      airRingsF[i].material.opacity = (f >= 698 ? ak : 0) * (1 - phf) * 0.8; airRingsF[i].visible = f >= 698 && ak > 0.01;
      const pb = ((f * 0.008 + i / 3) % 1); // S7: thick slow orange rings pulse INSIDE the skull panel
      boneRings[i].scale.setScalar(0.3 + pb * 1.0);
      boneRings[i].material.opacity = (S.boneK ?? 0) * (1 - pb) * 0.95; boneRings[i].visible = (S.boneK ?? 0) > 0.01;
    }
    micGrille2.rotation.y = f * 0.02; micGrille4.rotation.y = f * 0.02;
  }
  // ---- glass: planet spin, particle swirl, anemometer, sea dissolve, heat glow, drop, storm ----
  if (sc === 'glass') {
    planetDisc.rotation.y = (f * Math.PI * 2) / 904; // exactly one turn over the short: f904 matches f0, so the loop-back is exact
    const pk = S.particleK ?? 0;
    particleSwirl.rotation.y = f * 0.06 * (0.2 + pk);
    particleSwirl.visible = pk > 0.01;
    const wk = S.windK ?? 0;
    anemoCups.rotation.y = f * (0.06 + 0.7 * wk);
    sockCone.rotation.z = -Math.PI / 2 + Math.sin(f * 0.11) * 0.06 * (0.3 + wk);
    const sk = S.seaK ?? 1; // sea panel dissolves into haze on "Not even close."
    Mglass.seaMat.opacity = sk;
    Mglass.hazeMat.opacity = (1 - sk) * 0.85;
    seaPanel.visible = sk > 0.01; seaHaze.visible = sk < 0.99;
    const hk = S.heatK ?? 0;
    Mglass.heatGlow.opacity = 0.55 * hk;
    const dk = S.dropK ?? 0; // single drop falls from the puff into the palm (y 4.8 -> 0.9)
    dropMesh.visible = dk > 0 && dk < 1;
    dropMesh.position.y = 4.8 - dk * 3.9;
    Mglass.steam.opacity = S.steamK ?? 0;
    steamMesh.scale.setScalar(1 + (1 - (S.steamK ?? 0)) * 0.8);
    const gk = S.glassK ?? 0; // stuck shards quiver in the post while the storm blows
    for (let i = 0; i < stuckShards.length; i++) {
      const sh = stuckShards[i];
      sh.rotation.z = sh.userData.baseRz + Math.sin(f * 0.9 + i * 2.1) * 0.05 * gk;
    }
    glass.traverse((o) => { if (o.userData.spin) o.rotation.y = f * 0.01; });
  }
  for (const c of clouds) c.visible = sc === 'city' || sc === 'bridge' || sc === 'glass' || sc === 'airfield' || sc === 'diamond'; // the bridge-scene cloud billboards are giant white blobs over the planet in the night sky
  // moving traffic: wrap along the road, spin the wheels
  if (S.traffic !== 0) {
    for (const c of cars) {
      const d = (c.x0 + c.dir * c.speed * f / 30 + 130 + 260) % 260 - 130;
      c.g.position.x = d;
      for (const w of c.wheels) w.rotation.y = -c.dir * (c.x0 + c.speed * f / 30) / 0.26;
    }
  } else for (const c of cars) c.g.position.x = c.x0;
  // room TV flicker
  Mroom.screen.emissiveIntensity = 0.75 + 0.25 * Math.sin(f * 0.9) * Math.sin(f * 0.23 + 1);
  // night: windows/signs/lamps breathe slightly
  const nightK = S.night ? 1 : 0.25;
  for (const w of cityWindows) if (w.material.emissiveIntensity !== undefined) w.material.emissiveIntensity = (w.material === Mcity.winLit ? 0.85 : 0.8) * nightK + 0.08;
  // temple collapse
  const k = S.collapse; // 0..1+
  columns.forEach((c, i) => {
    const ord = (i * 7) % columns.length, t = Math.min(1, Math.max(0, (k * 1.6 - ord / columns.length * 0.6)));
    const e = t * t; c.rotation.set(0, 0, 0); c.position.copy(c.userData.base);
    if (t > 0) { const dir = (i % 3) - 1 || 1; c.rotation.z = dir * e * 1.45; c.rotation.x = ((i % 2) * 2 - 1) * e * 0.35; c.position.y -= e * 0.4; }
  });
  const kr = Math.min(1, Math.max(0, k * 1.4 - 0.15)), er = kr * kr;
  entab.position.copy(entab.userData.base); entab.position.y -= er * 7.6; entab.rotation.set(er * 0.1, 0, er * 0.22);
  roofG.position.copy(roofG.userData.base); roofG.position.y -= er * 8.2; roofG.rotation.set(-er * 0.12, 0, -er * 0.38);
  cella.scale.y = 1 - er * 0.45; cella.position.y = 5.1 - er * 1.6;
  // banner: waves, falls in the collapse, gone later
  bannerG.visible = S.banner !== 'gone';
  bannerG.rotation.x = S.banner === 'fall' ? -Math.min(1.45, Math.pow(Math.max(0, S.bannerFall), 2) * 1.45) : 0;
  const pa = bannerCloth.geometry.attributes.position, base = bannerCloth.userData.cloth;
  for (let i = 0; i < pa.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; const amp = (1.4 - (y + 1.4)) * 0; pa.setZ(i, Math.sin(f * 0.18 + x * 3.2 + y * 1.3) * 0.08 * (x + 0.7)); }
  pa.needsUpdate = true;
  // age: moss / ivy on the gate and the hut
  for (const m of gateStone) m.material = S.old ? M.stoneMoss : M.stone;
  eagle.visible = !S.old;
  // broken brace in shot 8
  const br = braces[2]; br.userData.p0 = br.userData.p0 || br.position.clone(); br.userData.r0 = br.userData.r0 ?? br.rotation.z;
  br.position.copy(br.userData.p0); br.rotation.set(0, 0, br.userData.r0);
  if (S.braceFall > 0) { const t = S.braceFall; br.position.y -= 0.5 * 9.8 * t * t * 0.55; br.position.x += t * 0.6; br.rotation.z = br.userData.r0 + t * 1.3; br.rotation.x = t * 0.5; br.visible = br.position.y > -0.4; }
  else br.visible = true;
  waterU.t.value = f / 30;
  // ---- market layer animation (short #7): footstep trail, fridge door, entrance doors, coin glint ----
  if (typeof Mmarket !== 'undefined') {
    Mmarket.trailMat.opacity = (S.footK ?? 0) * 0.8; // footprints light up f454-497 (P6) — ROUND 2: full opacity read as puddles
    coinPile.visible = f >= 888; // re-keyed 2026-12-10: the pile belongs to the P10 reveal only (was f790)
    coinPile.scale.setScalar(f < 888 ? 0.001 : f < 914 ? 0.001 + (f - 888) / 26 * 0.999 : 1); // grows in f888-914, full size on "that" f914
    fridgeDoor.rotation.y = -(S.doorK ?? 0) * 1.9; // dairy case door swings open f830-850 (P9)
    const entK = f < 24 ? f / 24 : f < 150 ? 1 : f < 180 ? 1 - (f - 150) / 30 : 0; // re-keyed 2026-12-10: auto-doors open f0-24, close f150-180 (was open f6-30 / close f180-219)
    entL.position.x = -56.5 - entK * 0.95; entR.position.x = -55.5 + entK * 0.95;
    Mmarket.coinGlowMat.opacity = (S.coinK ?? 0) * (0.45 + 0.4 * Math.sin(f * 0.3)); // coins glint f920-940 (P10b)
  }

  // ---- ocean layer animation (short #8): shark swim/sink, ram flow, school, bubbles ----
  if (sc === 'ocean') {
    const cf = f >= 902 ? 0 : f; // LOOP-BACK FREEZE: every ambient-motion driver uses cf, so f944 is pixel-identical to f0
    const SH = S.shark || { x: -18, y: 2.5, z: -16, swimK: 0.5, flowK: 0, sinkK: 0, pitch: 0 };
    shark.position.set(SH.x, SH.y, SH.z);
    shark.rotation.z = SH.pitch || 0;
    // REBUILD NOTE: the tail phase and streak speed use CONSTANT rates (cf * 0.4 /
    // 0.117) — the original sketch multiplied the rate by swimK, which snaps the
    // tail/streak phase by ~40 rad in one frame at the f310->f311 swimK jump
    // (1.0 -> 1.4). The lunge still reads via forward speed + flow opacity.
    const ph = cf * 0.4;
    const amp = 0.25 * Math.min(1, SH.swimK + 0.15);
    sharkTail.rotation.y = Math.sin(ph) * amp;
    sharkBody.rotation.y = Math.sin(ph) * 0.03 * Math.min(1, SH.swimK + 0.15); // stiff body, slight sway
    // ram flow: streaks stream mouth -> gills while swimming, freeze + fade when stopped
    const fl = SH.flowK ?? 0, spd = 0.117;
    for (const st of flowStreaks) {
      const prog = ((cf * spd + st.userData.phase) % 1);
      st.position.set(2.5 - prog * 3.4, -0.05 + Math.sin(st.userData.phase * 20) * 0.12, (st.userData.phase % 2 ? 0.38 : -0.38));
      st.material.opacity = fl * 1.0 * (1 - prog * 0.6);
      st.visible = fl > 0.01;
    }
    for (const j of slitJets) {
      const prog = ((cf * spd + j.userData.phase) % 1);
      j.position.set(1.35 - prog * 0.5, 0.05, j.userData.side * (0.5 + prog * 0.35));
      j.rotation.x = j.userData.side * 0.5;
      j.material.opacity = fl * 0.85 * (1 - prog * 0.5);
      j.visible = fl > 0.01;
    }
    for (const ch of flowChevrons) {
      const prog = ((cf * spd + ch.userData.phase) % 1);
      ch.position.set(3.2 - prog * 1.2, 0.35, 0);
      ch.material.opacity = fl * 0.9 * (1 - prog * 0.5);
      ch.visible = fl > 0.5;
    }
    // reef school: hover in place, mouths + opercula pulsing (~1.7 Hz), tails barely moving
    school.visible = (S.schoolK ?? 0) > 0.02;
    for (const fsh of schoolFish) {
      fsh.position.y = fsh.userData.baseY + Math.sin(cf * 0.05 + fsh.userData.ph) * 0.05;
      fsh.userData.operculum.rotation.y = Math.sin(cf * 0.35 + fsh.userData.ph) * 0.25;
      fsh.userData.tail.rotation.y = Math.sin(cf * 0.15 + fsh.userData.ph) * 0.15;
    }
    // fleeing fish: bolt east on the P3 lunge, tails wagging fast; parked otherwise
    const flee = S.fleeK ?? 0;
    for (const fsh of fleeFish) {
      const bolt = flee * Math.min(1, Math.max(0, (f - 311) / 40));
      fsh.position.x = fsh.userData.baseX + bolt * 12;
      fsh.userData.tail.rotation.y = Math.sin(cf * (0.15 + flee * 0.75) + fsh.userData.ph) * (0.15 + flee * 0.25);
    }
    // distant silhouettes: slow drift
    for (const fsh of farFish) fsh.position.x = fsh.userData.baseX + Math.sin(cf * 0.01 + fsh.userData.ph) * 2;
    // regulator bubbles: rise 3 m from the diver's mouth, looping
    const DV = S.diver || { x: -52, y: 0.9, z: -10 };
    for (const b of bubbles) {
      const prog = ((cf * 0.02 + b.userData.ph) % 1);
      b.position.set(DV.x + 0.1 + Math.sin(b.userData.ph * 20) * 0.1, 1.9 + prog * 3, DV.z + 0.3);
      b.visible = (S.bubbleK ?? 0) > 0.01;
    }
    // kelp sway + god-ray shimmer + marine snow drift
    for (const k of kelpBlades) k.rotation.z = k.userData.baseRz + Math.sin(cf * 0.11 + k.userData.ph) * 0.08;
    for (const ry of godRays) ry.material.opacity = 0.08 * (0.8 + 0.2 * Math.sin(cf * 0.05 + ry.userData.ph));
    for (const s of snowPts) s.position.y = s.userData.baseY - ((cf * 0.01 + s.userData.ph) % 1) * 2;
  }

  // ---- airfield layer animation (short #9): windsock, cart, taxiing jet,
  // square-rig crack + split, sky-jet breakup, departing jet + contrail ----
  if (sc === 'airfield') {
    // ROUND 1 FIX: the sky jets (y~40) and departing jet were visible in the
    // P1 framing — a jet in the sky during the opening confused the story.
    skyLevel.g.visible = f >= 540 && f < 620;
    skyBreak.g.visible = f >= 540 && f < 620;
    departJet.g.visible = f >= 745;
    const cf = f >= 871 ? 0 : f; // LOOP-BACK FREEZE: every ambient-motion driver uses cf, so f913 is pixel-identical to f0
    sockGroup.rotation.y = 0.6 + Math.sin(cf * 0.05) * 0.15; // windsock turns slowly
    cart.position.x = -70 + ((cf * 0.5) % 110); // ground-crew cart rolls east along the apron
    taxiJet.g.position.x = -60 + ((cf * 0.3) % 140); // a jet taxis far behind the hero
    // square rig: red arrows bunch at the corners and brighten as the crack grows
    const ck = S.crackK ?? 0, sk = S.splitK ?? 0, sqK = S.squareK ?? 0;
    for (let i = 0; i < sqArrows.length; i++) {
      const a = sqArrows[i];
      a.visible = sqK > 0;
      const pulse = 1 + 0.25 * Math.sin(cf * 0.25 + a.userData.ph) * (0.5 + ck);
      a.scale.setScalar(pulse);
      a.userData.mat.opacity = sqK * (0.55 + 0.45 * (0.3 + ck * 0.7));
    }
    // the crack creeps: one segment per fifth of crackK
    for (let i = 0; i < crackSegs.length; i++) crackSegs[i].visible = ck > (i + 0.5) / 5;
    // the panel splits on "cracks": the right half shifts, drops and tilts; a shard falls
    rigSquare.panelR.position.x = sk * 0.18;
    rigSquare.panelR.position.y = -sk * 0.1;
    rigSquare.panelR.rotation.z = -sk * 0.08;
    fragment.visible = sk > 0.02;
    fragment.position.y = 1.98 - sk * sk * 1.5;
    fragment.rotation.z = sk * 1.2;
    // rounded rig: blue/green arrows travel evenly around the rim at constant brightness
    const rdK = S.roundK ?? 0;
    for (const a of rdArrows) {
      const ang = a.userData.phase * Math.PI * 2 + cf * 0.015;
      a.position.set(Math.cos(ang) * 0.62, 1.55 + Math.sin(ang) * 0.55, 2.06);
      a.rotation.z = ang; // tangential: the arrows flow AROUND the rim
      a.userData.mat.opacity = rdK * 0.85;
      a.visible = rdK > 0.01;
    }
    // sky jets: the level jet flies on east; the breaking jet slows, cracks, sheds its tail
    const bk = S.breakK ?? 0;
    skyLevel.g.position.x = -32 + Math.max(0, cf - 540) * 0.35;
    skyBreak.g.position.x = 4 + Math.max(0, cf - 540) * 0.3 * (1 - bk * 0.8);
    breakRing.visible = bk > 0.02;
    breakRing.material.opacity = Math.min(1, bk * 3);
    skyBreak.tailG.position.y = -bk * bk * 25;
    skyBreak.tailG.position.x = -bk * 8;
    skyBreak.tailG.rotation.z = -bk * 0.6;
    skyBreak.tailG.rotation.x = bk * 0.3;
    for (let i = 0; i < debris.length; i++) {
      const d = debris[i];
      d.visible = bk > 0.15 + i * 0.1;
      d.position.y = 38 - bk * bk * 30 - i * 3;
      d.position.x = -10 - bk * 10 - i * 2;
      d.rotation.z = bk * (1 + i);
    }
    // departing jet: climbs away east as departK grows; the contrail stretches behind it
    const dk = S.departK ?? 0;
    departJet.g.position.set(26 + dk * 16, 18 + dk * 14, -80);
    departJet.g.rotation.z = dk * 0.25;
    contrail.visible = dk > 0.01;
    contrail.position.x = 21 + dk * 8;
    contrail.position.y = 18 + dk * 7;
    contrail.scale.x = Math.max(0.01, (10 + dk * 16) / 20);
    contrail.material.opacity = 0.4 * dk;
  }

  // ---- diamond layer animation (short #10): door swing, dial turns, key slide,
  // calendar flip, hidden-camera dot, police keys, sign swap, flag, box doors ----
  if (sc === 'diamond') {
    const cf = f >= 936 ? 0 : f; // LOOP-BACK FREEZE: ambient drivers use cf, so f954 matches f0
    // vault door swings open into the corridor on doorK (hinge at the left edge)
    // 1.2 rad (69 deg): at 1.9 the open door turned edge-on and read as a flat grey slab (f209)
    doorGroup.rotation.y = -(S.doorK ?? 0) * 1.2;
    // combination dial spins on dialK (signed turns, ~120 deg per turn)
    dialMesh.rotation.z = -(S.dialK ?? 0) * 2.1;
    // the long key slides into the keyhole on keyK (child of the door group)
    const kk = S.keyK ?? 0;
    keyGroup.visible = kk > 0.01;
    keyGroup.position.z = 0.35 - kk * 0.19;
    // calendar pages flip one by one as calK grows (12 pages = 24 months)
    const ck = S.calK ?? 0;
    for (let i = 0; i < calPages.length; i++) calPages[i].rotation.x = -2.8 * Math.max(0, Math.min(1, ck * 12 - i));
    // hidden camera appears on camOn; its red dot blinks once per second
    camGroup.visible = !!S.camOn;
    Md.redDot.opacity = S.camOn ? ((f % 30 < 15) ? 1 : 0.25) : 0;
    // police keys + code sheet land on the table on keysOn
    keysGroup.visible = !!S.keysOn;
    sheetMesh.visible = !!S.keysOn;
    // office sign swaps TO LET -> DIAMONDS on signK
    toLetSign.visible = !(S.signK > 0);
    coSign.visible = S.signK > 0;
    // street flag waves slowly
    flagGroup.rotation.y = Math.sin(cf * 0.15) * 0.15;
    // open box doors sway in the vault
    for (const d of openDoors) d.rotation.y = d.userData.base + Math.sin(cf * 0.1 + d.userData.ph) * 0.02;
    // scattered diamonds glint (slow spin); dust motes drift
    for (const m of motes) m.rotation.y = cf * 0.05 + m.userData.ph;
    for (const m of dust) m.position.y = m.userData.baseY + Math.sin(cf * 0.05 + m.userData.ph) * 0.1;
    // vault ceiling light flickers once on "impossible" (f362-367)
    vaultLightMat.opacity = (f >= 362 && f < 367) ? 0.4 : 1;
    // police-room clock ticks
    clockMin.rotation.z = -f * 0.002;
    clockHr.rotation.z = -f * 0.0002;
  }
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

const helmetState = (h) => {
  helmet.visible = !!h; if (!h) return;
  helmet.position.set(h.x, h.y, h.z); helmet.rotation.set(h.rx || 0, h.ry || 0, h.rz || 0); helmet.scale.setScalar(h.s || 0.17);
};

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


