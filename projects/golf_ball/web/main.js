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
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ============================================================================
// MODERN CITY WORLD (the always-on default environment — SKILL.md §6.6).
// Ground at y = 0; road runs along X; camera stages from +Z. Toggle via
// worldAt(f) = { scene: 'city' | 'bridge' | 'room', night, traffic, ... }.
// ============================================================================
const city = new THREE.Group(); scene.add(city); city.visible = false;
const Mcity = {
  asphalt: toon({ color: '#3a3d44' }), line: toon({ color: '#e8e4d8' }), walk: texM(P.stone(9), 4, 60),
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
      const cxb = x + w / 2;
      // hero gap on the north row: tank / railway / cafe stations sit there (molasses short)
      if (!(zb < 0 && cxb > -98 && cxb < 108)) bld(cxb, zb > 0 ? zb + d / 2 : zb - d / 2, w, d, h, [Mcity.bA, Mcity.bB, Mcity.bC][Math.floor(r() * 3)], zb > 0 ? 1 : -1);
      x += w + 1.5 + r() * 3;
    }
  }
  // far skyline silhouettes
  for (let i = 0; i < 26; i++) { const bw = 8 + r() * 14, bh = 14 + r() * 30; add(tbox(bw, bh, bw, 4), Mcity.bC, -150 + r() * 300, bh / 2, (r() < 0.5 ? -1 : 1) * (55 + r() * 70), city, { cast: false }); }
  // street trees on the sidewalks
  for (let i = 0; i < 10; i++) { const sx = -110 + i * 24, s = i % 2 ? 1 : -1; if (s < 0 && sx > -95 && sx < 105) continue; if (s > 0 && (sx === -38 || sx === 10)) continue; const tr = add(new THREE.CylinderGeometry(0.12, 0.16, 1.6, 8), Mcity.bark, sx, 0.9, s * 9.6, city); const cr = add(new THREE.SphereGeometry(1.15, 10, 8), Mcity.green, sx, 2.5, s * 9.6, city); cr.scale.set(1.2, 0.9, 1.2); }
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
for (let i = 0; i < 5; i++) { const x = -80 + i * 38, s = i % 2 ? 1 : -1; // benches + bins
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
// HERO WORLD (molasses short): 1919 Boston North End — riveted molasses tank,
// elevated railway + streetcar, brick houses, molasses wave + pool, breakfast
// station. Driven by worldAt fields: waveX, waveH, burst, crush, slam, snap,
// lift, thick, trap, scaleWave, period.
// ============================================================================
const Mhero = {
  tankSteel: toon({ color: '#7d8894' }), tankRust: toon({ color: '#9a7a5c' }), seam: toon({ color: '#5d6873' }),
  molasses: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#4a2c14', emissive: '#2a1808', emissiveIntensity: 0.35 }),
  molassesL: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#6b4423', emissive: '#3a2410', emissiveIntensity: 0.3 }),
  brick: texM(P.plaster(31, 24), 1, 1), brick2: texM(P.plaster(17, 12), 1, 1),
  stoneF: texM(P.stone(21), 1, 1), railSteel: toon({ color: '#5d6873' }), railTop: toon({ color: '#c8ccd2' }),
  tie: toon({ color: '#5a4230' }), tram: toon({ color: '#b83a30' }), tramCream: toon({ color: '#e8dcc0' }),
  barrel: toon({ color: '#7a5434' }), crate: toon({ color: '#c9a15e' }), debris: toon({ color: '#8a6a4a' }),
  awning: toon({ color: '#3f7a4a' }), cafeWall: texM(P.plaster(10), 1, 1),
};
const hero = new THREE.Group(); city.add(hero);
// ---- tank (x=-72, z=-20): riveted cylinder r13 h15, panels peel at burst ----
const tank = new THREE.Group(); tank.position.set(-72, 0, -20); hero.add(tank);
add(new THREE.CylinderGeometry(14, 14.6, 0.9, 24), Mhero.stoneF, 0, 0.45, 0, tank);
const molassesCore = add(new THREE.CylinderGeometry(12.5, 12.5, 14.2, 24), Mhero.molasses, 0, 7.6, 0, tank);
const tankPanels = [];
for (let i = 0; i < 6; i++) {
  const a0 = i * Math.PI / 3;
  const geo = new THREE.CylinderGeometry(13, 13, 15, 10, 1, true, a0, Math.PI / 3 + 0.03);
  const m = add(geo, Mhero.tankSteel, 0, 8.4, 0, tank);
  m.material = m.material.clone(); m.material.side = THREE.DoubleSide;
  m.userData.ang = a0 + Math.PI / 6; tankPanels.push(m);
}
const seamRings = [];
for (const ry of [4.5, 8.5, 12.5]) { const ring = add(new THREE.TorusGeometry(13.08, 0.14, 6, 40), Mhero.seam, 0, ry, 0, tank, { cast: false }); ring.rotation.x = Math.PI / 2; ring.userData.baseY = ry; seamRings.push(ring); }
const tankRoof = add(new THREE.CylinderGeometry(4, 13.3, 2.2, 24), Mhero.tankSteel, 0, 16.9, 0, tank);
const rivets = [];
{ const rr = P.rng(4);
  for (let i = 0; i < 30; i++) {
    const a = -0.4 + (i % 10) * 0.32, y = 4.5 + Math.floor(i / 10) * 4;
    const m = add(new THREE.SphereGeometry(0.2, 8, 6), Mhero.railTop, Math.sin(a) * 13.15, y, Math.cos(a) * 13.15, tank, { cast: false });
    m.userData = { base: m.position.clone(), dir: new THREE.Vector3(Math.sin(a), 0.35 + rr() * 0.4, Math.cos(a)).normalize(), ph: rr() * 14 };
    rivets.push(m);
  } }
// barrels + crates by the tank
for (const [bx, bz] of [[-54, -8], [-52.4, -9.2], [-55.5, -10]]) add(new THREE.CylinderGeometry(0.55, 0.5, 1.1, 10), Mhero.barrel, bx, 0.55, bz, hero);
for (const [bx, bz, r_] of [[-50, -7, 0.3], [-49, -8.4, -0.2]]) { const c = add(tbox(1.2, 1.2, 1.2, 1), Mhero.crate, bx, 0.6, bz, hero); c.rotation.y = r_; }
// ---- molasses wave wall + trailing pool ----
const waveG = new THREE.Group(); hero.add(waveG);
add(tbox(3.2, 7.6, 17, 2), Mhero.molasses, 0, 3.8, -3.5, waveG);
{ const rw2 = P.rng(8);
  for (let i = 0; i < 8; i++) { const s = add(new THREE.SphereGeometry(1.1 + rw2() * 0.5, 10, 8), Mhero.molassesL, 0.6, 7.3, -10 + i * 2.0, waveG); s.scale.set(1.1, 0.7, 1.2); }
  for (let i = 0; i < 6; i++) { const s = add(new THREE.SphereGeometry(0.85 + rw2() * 0.4, 10, 8), Mhero.molasses, 1.9, 2 + rw2() * 3.4, -9 + i * 2.6, waveG); s.scale.set(0.8, 1, 1.2); } }
const pool = add(tbox(1, 0.55, 23, 2), Mhero.molasses, 0, 0.28, -0.5, hero, { cast: false });
const gooMounds = [];
{ const rg = P.rng(15);
  for (let i = 0; i < 7; i++) { const m = add(new THREE.SphereGeometry(1 + rg() * 0.8, 10, 8), Mhero.molassesL, 47 + rg() * 8, 0.2, 6 + rg() * 5, hero, { cast: false }); m.scale.set(1.3, 0.3, 1.1); gooMounds.push(m); } }
// ---- elevated railway along z=-11, snap segment at x=2 ----
const railG = new THREE.Group(); hero.add(railG);
for (let x = -84; x <= 84; x += 12) for (const z of [-12.8, -9.2]) add(new THREE.CylinderGeometry(0.28, 0.32, 6.2, 8), Mhero.railSteel, x, 3.1, z, railG);
for (const [x0, x1] of [[-90, -2], [6, 90]]) {
  const len = x1 - x0, cx = (x0 + x1) / 2;
  add(tbox(len, 0.7, 4.2, 2), Mhero.railSteel, cx, 6.2, -11, railG);
  for (const z of [-11.7, -10.3]) add(tbox(len, 0.18, 0.16, 1), Mhero.railTop, cx, 6.95, z, railG, { cast: false });
  for (let x = x0 + 1; x < x1; x += 2.2) add(tbox(0.5, 0.12, 3.2, 1), Mhero.tie, x, 6.62, -11, railG, { cast: false });
}
const snapL = new THREE.Group(); snapL.position.set(-2, 6.4, -11); railG.add(snapL);
const snapR = new THREE.Group(); snapR.position.set(6, 6.4, -11); railG.add(snapR);
for (const [g, s] of [[snapL, 1], [snapR, -1]]) {
  add(tbox(4, 0.7, 4.2, 2), Mhero.railSteel, s * 2, -0.2, 0, g);
  for (const z of [-0.7, 0.7]) add(tbox(4, 0.18, 0.16, 1), Mhero.railTop, s * 2, 0.55, z, g, { cast: false });
  for (let i = 0; i < 2; i++) add(tbox(0.5, 0.12, 3.2, 1), Mhero.tie, s * (1 + i * 2), 0.22, 0, g, { cast: false });
}
const tram = new THREE.Group(); tram.position.set(18, 7.05, -11); railG.add(tram);
add(tbox(6.4, 2.0, 2.5, 1), Mhero.tram, 0, 1.2, 0, tram);
add(tbox(6.6, 0.5, 2.6, 1), Mhero.tramCream, 0, 2.4, 0, tram);
for (let i = 0; i < 4; i++) add(box(1.0, 0.8, 0.1), Mcity.win, -2.2 + i * 1.5, 1.5, 1.28, tram, { cast: false });
// ---- preview crush facade (x=-18) + firehouse (x=14) ----
const crushB = new THREE.Group(); crushB.position.set(-18, 0, -18); hero.add(crushB);
add(tbox(14, 11, 6, 3), Mhero.brick, 0, 5.5, 0, crushB);
add(tbox(14.6, 0.5, 6.6, 2), Mhero.stoneF, 0, 11.2, 0, crushB);
for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) add(box(1.4, 1.8, 0.12), Mcity.win, -5 + i * 3.3, 3 + j * 3, 3.06, crushB, { cast: false });
const debris = [];
for (let i = 0; i < 5; i++) { const d = add(tbox(1.4 + i * 0.3, 0.7, 1, 1), Mhero.debris, -23 + i * 2.6, 0.35, -13.5, hero, { cast: false }); d.visible = false; debris.push(d); }
const firehouse = new THREE.Group(); firehouse.position.set(14, 0, -18); hero.add(firehouse);
add(tbox(12, 7, 6, 3), Mhero.brick2, 0, 3.5, 0, firehouse);
for (const dx of [-3, 0.5]) add(box(2.6, 3.6, 0.14), M.door, dx, 1.8, 3.06, firehouse, { cast: false });
for (let i = 0; i < 3; i++) add(box(1.3, 1.5, 0.12), Mcity.win, -3.5 + i * 3.5, 5.4, 3.06, firehouse, { cast: false });
// ---- houses that lift off foundations (x=28, 40; south side) ----
const liftHouses = [];
for (const [hx, hz, mat] of [[28, 13, Mhero.brick], [40, 13.8, Mhero.brick2]]) {
  add(tbox(9.4, 1.0, 7.4, 2), Mhero.stoneF, hx, 0.5, hz, hero);
  const g = new THREE.Group(); g.position.set(hx, 1, hz); hero.add(g);
  add(tbox(8.4, 6, 6.4, 3), mat, 0, 3, 0, g);
  const rf = add(new THREE.ConeGeometry(6.4, 2.2, 4), M.roof, 0, 7.1, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.set(1.05, 1, 0.8);
  add(box(1.1, 2.2, 0.12), M.door, 0, 1.1, -3.26, g, { cast: false });
  for (const dx of [-2.6, 2.6]) add(box(1.2, 1.4, 0.12), Mcity.win, dx, 4, -3.26, g, { cast: false });
  liftHouses.push(g);
}
// distant north skyline behind the hero gap (bright far distance)
{ const rs = P.rng(21); const skyM = [Mhero.brick, Mhero.brickD, Mhero.brick2, Mhero.brick];
  for (let i = 0; i < 9; i++) { const w = 16 + rs() * 10, h = 9 + rs() * 7; add(tbox(w, h, 8, 1), skyM[i % 4], -95 + i * 24, h / 2, -34, hero, { cast: false }); } }

// ---- breakfast station (x=82): cafe frontage + giant scale wave behind ----
const cafe = new THREE.Group(); cafe.position.set(82, 0, -17); hero.add(cafe);
add(tbox(17, 6.4, 0.7, 3), Mhero.cafeWall, 0, 3.2, 0, cafe);
add(box(12, 2.6, 0.14), Mcity.glass, 0, 1.6, 0.42, cafe, { cast: false });
{ const aw = add(box(13, 0.16, 1.9), Mhero.awning, 0, 3.2, 1.1, cafe); aw.rotation.x = -0.16; }
for (const dx of [-5, 0, 5]) add(box(1.7, 1.5, 0.14), Mcity.win, dx, 5.2, 0.4, cafe, { cast: false });
const scaleWave = new THREE.Group(); scaleWave.position.set(91, 0, -6); hero.add(scaleWave);
add(tbox(3.4, 13, 26, 2), Mhero.molasses, 0, 6.5, 0, scaleWave);
for (let i = 0; i < 6; i++) { const s = add(new THREE.SphereGeometry(2, 10, 8), Mhero.molassesL, 0.5, 12.4, -10 + i * 4, scaleWave); s.scale.set(1.1, 0.7, 1.2); }
scaleWave.scale.y = 0.01;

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
// GOLF WORLD (golf ball short): one continuous fairway along X. Stations:
// tee -70 (opening/loop-back), history -30, common-sense -5, comparison 20,
// aero smooth 60, aero dimpled 85, final tee 105, green 150.
// Driven by worldAt fields: b1, bShiny, bScuff, bFinal ([x,y,z,vis]),
// wake, chute, hug, dimples, wake2, teeHist (0 featherie / 1 gutty).
// ============================================================================
const golf = new THREE.Group(); scene.add(golf); golf.visible = false;
const Mgolf = {
  rough: toon({ color: '#5da244' }), fairA: toon({ color: '#79c25a' }), fairB: toon({ color: '#6db54f' }),
  fringe: toon({ color: '#6db54f' }), tee: toon({ color: '#86cc66' }), green: toon({ color: '#8fd06a' }),
  sand: toon({ color: '#e8d9a8' }), trunk: toon({ color: '#6a4a32' }), leaf: toon({ color: '#3f7a36' }),
  leaf2: toon({ color: '#4c8a3e' }), hill: toon({ color: '#7aa64c' }), white: toon({ color: '#f4f6fa' }),
  flagRed: toon({ color: '#c0303a' }), post: toon({ color: '#e8e4da' }), board: toon({ color: '#33546e' }),
  clubhouse: texM(P.plaster(8), 1, 1), roof: texM(P.roof(9), 2, 2),
  wake: new THREE.MeshBasicMaterial({ color: '#9fc4e8', transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }),
  ribbon: new THREE.MeshBasicMaterial({ color: '#dff2ff', transparent: true, opacity: 0.85, depthWrite: false }),
  chute: toon({ color: '#e87a3a' }), line: toon({ color: '#3a3f46' }),
};
const ballTex = (kind) => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = kind === 'featherie' ? '#c9a15e' : '#f7f5ee'; g.fillRect(0, 0, 256, 128);
  if (kind === 'featherie') {
    g.strokeStyle = '#7a5434'; g.lineWidth = 3;
    for (const x of [42, 128, 214]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
    g.lineWidth = 1.6; for (let y = 6; y < 128; y += 9) for (const x of [42, 128, 214]) { g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y + 4); g.stroke(); }
  } else if (kind === 'scuffed') {
    g.strokeStyle = '#8a7a5c'; g.lineWidth = 2.4;
    const r = P.rng(7); for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12 + r() * 22, y + (r() - 0.5) * 10); g.stroke(); }
    g.fillStyle = '#a08a64'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(r() * 256, r() * 128, 3 + r() * 4, 0, 7); g.fill(); }
  } else if (kind === 'dimpled') {
    g.fillStyle = '#cfd4d8';
    for (let row = 0; row < 9; row++) for (let col = 0; col < 18; col++) { const x = col * 14.5 + (row % 2) * 7, y = 8 + row * 14; g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const ballMat = (kind) => new THREE.MeshToonMaterial({ gradientMap: grad, map: ballTex(kind) });
{
  const ground = add(new THREE.PlaneGeometry(700, 420), Mgolf.rough, 40, -0.03, 0, golf, { cast: false }); ground.rotation.x = -Math.PI / 2;
  for (let x = -104; x < 180; x += 10) add(box(10, 0.05, 18), (x / 10) % 2 ? Mgolf.fairA : Mgolf.fairB, x + 5, 0.0, 0, golf, { cast: false });
  for (const s of [-1, 1]) add(box(290, 0.04, 6), Mgolf.fringe, 40, -0.01, s * 12, golf, { cast: false });
  for (const tx of [-70, -30, -5, 20, 105]) {
    add(box(9, 0.09, 7), Mgolf.tee, tx, 0.03, 1.5, golf, { cast: false });
    for (const dx of [-3.4, 3.4]) add(new THREE.SphereGeometry(0.14, 10, 8), Mgolf.white, tx + dx, 0.16, -1.6, golf);
  }
  const green = add(new THREE.CircleGeometry(7.5, 28), Mgolf.green, 150, 0.06, 0, golf, { cast: false }); green.rotation.x = -Math.PI / 2;
  const hole = add(new THREE.CircleGeometry(0.32, 16), toon({ color: '#1e2a1a' }), 150, 0.08, 0, golf, { cast: false }); hole.rotation.x = -Math.PI / 2;
  for (const [bx, bz, br] of [[58, -13, 5], [128, 11, 6], [-52, 12, 4]]) {
    const bk = add(new THREE.CircleGeometry(br, 20), Mgolf.sand, bx, 0.05, bz, golf, { cast: false }); bk.rotation.x = -Math.PI / 2; bk.scale.y = 0.55;
  }
  const marker = (x, z) => { add(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 8), Mgolf.post, x, 0.75, z, golf); add(box(1.5, 0.55, 0.1), Mgolf.board, x, 1.45, z, golf); };
  marker(-45, -6.5); marker(32, -6.5); marker(48, -6.5); marker(120, -6.5);
  // clubhouse far behind the opening tee
  const ch = new THREE.Group(); ch.position.set(-92, 0, -26); golf.add(ch);
  add(tbox(14, 5, 7, 2), Mgolf.clubhouse, 0, 2.5, 0, ch);
  const chr = add(new THREE.ConeGeometry(9.5, 3.4, 4), Mgolf.roof, 0, 6.7, 0, ch); chr.rotation.y = Math.PI / 4; chr.scale.set(1, 1, 0.55);
  for (let i = -2; i <= 2; i++) add(box(1.2, 1.6, 0.12), toon({ color: '#2b3a4a' }), i * 2.6, 2.6, 3.56, ch, { cast: false });
  // trees lining the fairway + far hills
  const rt2 = P.rng(55);
  const tree = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); golf.add(g); add(new THREE.CylinderGeometry(0.16, 0.24, 1.8, 7), Mgolf.trunk, 0, 0.9, 0, g); const c1 = add(new THREE.SphereGeometry(1.5, 10, 8), Mgolf.leaf, 0, 2.8, 0, g); c1.scale.set(1.2, 0.95, 1.2); const c2 = add(new THREE.SphereGeometry(1.05, 10, 8), Mgolf.leaf2, 0.8, 3.6, 0.3, g); g.scale.setScalar(s); };
  for (let x = -105; x < 185; x += 7) { if (rt2() < 0.82) tree(x + rt2() * 4, -(15 + rt2() * 12), 0.9 + rt2() * 0.7); if (rt2() < 0.7) tree(x + rt2() * 4, 16 + rt2() * 12, 0.9 + rt2() * 0.7); }
  for (let i = 0; i < 10; i++) { const h = add(new THREE.SphereGeometry(45 + rt2() * 35, 18, 10), Mgolf.hill, -120 + i * 38 + rt2() * 15, -14, -95 - rt2() * 40, golf, { cast: false }); h.scale.y = 0.42; }
}
// flagstick (flutters)
const flagG = new THREE.Group(); flagG.position.set(150, 0, 0); golf.add(flagG);
add(new THREE.CylinderGeometry(0.045, 0.045, 2.3, 8), Mgolf.white, 0, 1.15, 0, flagG);
const flagCloth = add(new THREE.PlaneGeometry(0.95, 0.5), Mgolf.flagRed, 0.5, 2.05, 0, flagG, { cast: false }); flagCloth.material.side = THREE.DoubleSide;
// flight balls
const mkBall = (kind, r = 0.11) => { const b = add(new THREE.SphereGeometry(r, 20, 14), ballMat(kind), 0, -5, 0, golf); b.visible = false; return b; };
const b1 = mkBall('smooth'), bShiny = mkBall('smooth'), bScuff = mkBall('scuffed'), bFinal = mkBall('dimpled');
// static tee balls at history station (featherie <-> gutty)
const teeFeather = add(new THREE.SphereGeometry(0.11, 20, 14), ballMat('featherie'), -31.4, 0.11, 2.8, golf);
const teeGutty = add(new THREE.SphereGeometry(0.11, 20, 14), ballMat('smooth'), -29.6, 0.2, 2, golf);
add(new THREE.CylinderGeometry(0.03, 0.05, 0.12, 8), Mgolf.flagRed, -29.6, 0.08, 2, golf);
// ---- aerodynamics rigs ----
const ribbonCurve = (pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, 0.045, 6);
const mkAero = (cx, dimpled) => {
  const g = new THREE.Group(); g.position.set(cx, 3.2, 0); golf.add(g);
  const base = add(new THREE.SphereGeometry(1.1, 28, 20), ballMat('smooth'), 0, 0, 0, g);
  let dimpleBall = null;
  if (dimpled) { dimpleBall = add(new THREE.SphereGeometry(1.12, 28, 20), ballMat('dimpled'), 0, 0, 0, g); dimpleBall.visible = false; }
  const sep = new THREE.Group(), hug = new THREE.Group(); g.add(sep); g.add(hug);
  for (const [dy, dz] of [[0.75, 0], [0.4, 0.55], [0.4, -0.55], [-0.4, 0.55], [-0.4, -0.55], [-0.75, 0]]) {
    const sgn = dy >= 0 ? 1 : -1;
    const sepR = new THREE.Mesh(ribbonCurve([[7, dy * 1.7, dz], [2.5, dy * 1.45, dz], [0.6, dy * 1.3, dz], [-0.7, dy * 1.9, dz], [-3.2, dy * 2.5, dz], [-6.5, dy * 2.6, dz]]), Mgolf.ribbon); sep.add(sepR);
    const hugR = new THREE.Mesh(ribbonCurve([[7, dy * 1.7, dz], [2.5, dy * 1.4, dz], [0.8, dy * 1.18, dz], [-0.4, dy * 1.12, dz], [-1.7, dy * 1.05, dz], [-3.4, dy * 1.2, dz], [-6.5, dy * 1.45, dz]]), Mgolf.ribbon); hug.add(hugR);
  }
  hug.visible = false;
  const wake = new THREE.Mesh(new THREE.ConeGeometry(1.9, 7.5, 20, 1, true), Mgolf.wake); wake.rotation.z = -Math.PI / 2; wake.position.set(-4.8, 0, 0); wake.scale.set(0.01, 1, 1); g.add(wake);
  const chute = new THREE.Group(); chute.position.set(-4.4, 0, 0); g.add(chute);
  const canopy = add(new THREE.SphereGeometry(2.0, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), Mgolf.chute, 0, 0, 0, chute); canopy.rotation.z = Math.PI / 2;
  for (const [ly, lz] of [[0.8, 0.5], [0.8, -0.5], [-0.8, 0.5], [-0.8, -0.5]]) {
    const ln = new THREE.Mesh(ribbonCurve([[0, ly, lz], [1.6, ly * 0.55, lz * 0.6], [3.1, ly * 0.3, lz * 0.3]]), Mgolf.line); chute.add(ln);
  }
  chute.visible = false;
  const parts = [];
  for (let i = 0; i < 20; i++) { const p = add(box(0.4, 0.04, 0.04), Mgolf.ribbon, 0, 0, 0, g, { cast: false }); parts.push(p); }
  return { g, base, dimpleBall, sep, hug, wake, chute, parts };
};
const aeroS = mkAero(60, false), aeroD = mkAero(85, true);
const placeBall = (b, v) => { if (!v || !v[3]) { b.visible = false; return; } b.visible = true; b.position.set(v[0], v[1], v[2]); };
function golfState(S, f) {
  golf.visible = (S.scene ?? 'golf') === 'golf';
  if (!golf.visible) return;
  placeBall(b1, S.b1); placeBall(bShiny, S.bShiny); placeBall(bScuff, S.bScuff); placeBall(bFinal, S.bFinal);
  teeFeather.visible = (S.featherDown || 0) >= 0.5; teeGutty.visible = (S.teeHist || 0) >= 0.5;
  flagCloth.rotation.y = Math.sin(f * 0.16) * 0.35;
  const wk = S.wake || 0;
  aeroS.wake.scale.set(0.5 + wk * 1.1, 0.3 + wk * 0.9, 0.5 + wk * 1.1); aeroS.wake.visible = wk > 0.02;
  const ch = S.chute || 0; aeroS.chute.visible = ch > 0.02; aeroS.chute.scale.setScalar(Math.max(0.01, ch));
  aeroS.g.position.x = 60 - ch * 0.7;
  const dm = S.dimples || 0; if (aeroD.dimpleBall) aeroD.dimpleBall.visible = dm > 0.05;
  const hg = S.hug || 0; aeroD.hug.visible = hg > 0.05; aeroD.sep.visible = hg <= 0.95;
  const wk2 = S.wake2 ?? 1; aeroD.wake.scale.set(0.5 + wk2 * 1.1, 0.3 + wk2 * 0.85, 0.5 + wk2 * 1.1); aeroD.wake.visible = wk2 > 0.02;
  for (const [rig, cx] of [[aeroS, 60], [aeroD, 85]]) {
    rig.parts.forEach((p, i) => {
      const t = ((f * 0.55 + i * 2.7) % 17) - 8.5;
      const dy = ((i * 37) % 5 - 2) * 0.4, dz = ((i * 53) % 5 - 2) * 0.4;
      const bend = Math.exp(-(t * t) / 6) * (dy >= 0 ? 1 : -1) * 0.5;
      p.position.set(t, dy * 1.2 + bend, dz); p.visible = Math.abs(t) < 8 && (Math.abs(t) > 1.25 || Math.abs(dy) > 0.6);
    });
  }
}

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

function worldState(S, f) {
  // ---- scene switch: bridge | city | room (city is the default modern layer) ----
  const sc = S.scene ?? 'city';
  const bridgeOn = sc === 'bridge';
  world.visible = bridgeOn; city.visible = sc === 'city'; room.visible = sc === 'room';
  golfState(S, f);
  for (const c of clouds) c.visible = sc !== 'room';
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
  // ---- hero world (molasses short) ----
  const period = !!S.period;
  for (const c of cars) c.g.visible = !period;
  for (const c of parked) c.g.visible = !period;
  const burst = S.burst || 0;
  tankPanels.forEach((m, i) => {
    const t = Math.min(1, Math.max(0, burst * 1.5 - i * 0.09)), e = t * t;
    const a = m.userData.ang;
    m.position.set(Math.sin(a) * e * 7, 8.4 - e * 3.6, Math.cos(a) * e * 7);
    m.rotation.set(Math.cos(a) * e * 0.85, 0, -Math.sin(a) * e * 0.85);
  });
  for (const ring of seamRings) { ring.position.y = ring.userData.baseY - burst * burst * (ring.userData.baseY - 0.5); ring.rotation.x = Math.PI / 2 + burst * 0.35; }
  tankRoof.position.set(burst * 9, 16.9 - burst * burst * 15.2, burst * 5);
  tankRoof.rotation.z = burst * 0.22; tankRoof.rotation.x = burst * 0.12;
  molassesCore.scale.y = 1 - burst * 0.6; molassesCore.position.y = 7.6 - burst * 4.2;
  for (const r of rivets) {
    const t = f >= 490 ? Math.min(1, Math.max(0, (f - 490 - r.userData.ph) / 20)) : 0;
    r.position.copy(r.userData.base).addScaledVector(r.userData.dir, t * 9);
    r.position.y += t * 3 - t * t * 7;
    r.visible = t < 1;
  }
  const wx = S.waveX ?? -58, wh = S.waveH ?? 0;
  waveG.position.x = wx; waveG.scale.y = Math.max(0.01, wh / 7.6); waveG.visible = wh > 0.05;
  const poolLen = Math.max(0.01, wx + 64);
  pool.position.x = -58 + poolLen / 2; pool.scale.set(poolLen, 1 + (S.thick || 0) * 1.6, 1); pool.visible = (f < 282 && wh > 0.05) || f >= 507;
  const trapK = S.trap || 0;
  gooMounds.forEach((m, i) => { m.scale.y = 0.3 + trapK * (0.9 + (i % 3) * 0.25); m.position.y = 0.2 + trapK * 0.35; });
  const crushK = S.crush || 0;
  crushB.scale.y = 1 - crushK * 0.42; crushB.rotation.z = crushK * 0.07;
  for (const d of debris) d.visible = crushK > 0.35;
  const snapK = S.snap || 0;
  snapL.rotation.z = -snapK * 0.42; snapR.rotation.z = snapK * 0.42;
  snapL.position.y = 6.4 - snapK * 0.5; snapR.position.y = 6.4 - snapK * 0.5;
  tram.rotation.z = (S.slam || 0) * 0.16 * Math.sin(Math.min(1, (S.slam || 0)) * 3.14);
  firehouse.rotation.z = (S.lift || 0) * 0.03;
  liftHouses.forEach((g, i) => { const k = S.lift || 0; g.position.y = 1 + k * 1.35; g.rotation.z = k * (i ? -0.1 : 0.12); });
  scaleWave.scale.y = Math.max(0.01, S.scaleWave || 0);
  waterU.t.value = f / 30;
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
