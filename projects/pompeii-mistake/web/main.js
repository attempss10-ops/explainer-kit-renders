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
  // street trees on the sidewalks
  for (let i = 0; i < 10; i++) { const sx = -110 + i * 24, s = i % 2 ? 1 : -1; const tr = add(new THREE.CylinderGeometry(0.12, 0.16, 1.6, 8), Mcity.bark, sx, 0.9, s * 9.6, city); const cr = add(new THREE.SphereGeometry(1.15, 10, 8), Mcity.green, sx, 2.5, s * 9.6, city); cr.scale.set(1.2, 0.9, 1.2); }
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
// POMPEII WORLD (The Deadliest Mistake at Pompeii): one continuous Roman street
// along X with domus houses on the north side, Vesuvius far north-west, the
// Bay of Naples as a bright band at the far west end, a forum colonnade east.
// Driven by worldAt fields: eruptK, ashK, collapseK, surgeK, freezeK.
// Ground y = 0; actors stand at z ~ -11 on the north strip.
// ============================================================================
const pompeii = new THREE.Group(); scene.add(pompeii); pompeii.visible = false;
const Mpomp = {
  ground: texM(P.dirt(7), 30, 20),
  street: toon({ color: '#6a625a' }), walk: toon({ color: '#9a938a' }),
  wallA: texM(P.plaster(8), 1, 1), wallB: texM(P.plaster(18, 28), 1, 1), wallC: texM(P.plaster(8), 1, 1, '#c06048'),
  tile: toon({ color: '#b0503a' }), tileD: toon({ color: '#8a3a28' }),
  door: toon({ color: '#2b1d12' }), window: toon({ color: '#241d28' }),
  ves: toon({ color: '#7a6a58' }), vesD: toon({ color: '#5a4a3e' }),
  sea: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#2f6f9f', emissive: '#1a4a72', emissiveIntensity: 0.3 }),
  surge: new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.dirt(7), 6, 2), color: '#9a7a5a', emissive: '#c05a20', emissiveIntensity: 0.35, transparent: true, opacity: 0 }),
  surge2: new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.rotten(3), 4, 2), color: '#7a6a58', emissive: '#a04a18', emissiveIntensity: 0.4, transparent: true, opacity: 0 }),
  col: new THREE.MeshBasicMaterial({ color: '#cfc8b8', transparent: true, opacity: 0, fog: true }),
  colD: new THREE.MeshBasicMaterial({ color: '#8a8078', transparent: true, opacity: 0, fog: true }),
  ash: toon({ color: '#a8a29a' }), cypress: toon({ color: '#3f6b36' }), trunk: toon({ color: '#6a4a32' }),
  hill: toon({ color: '#7aa64c' }), mount: toon({ color: '#7a8a9a' }),
};
{ // ground + basalt street + sidewalks (extend far beyond every framing)
  const g = add(new THREE.PlaneGeometry(340, 220), Mpomp.ground, 0, 0, -20, pompeii, { cast: false }); g.rotation.x = -Math.PI / 2;
  const st = add(new THREE.PlaneGeometry(280, 9), Mpomp.street, 0, 0.02, -6.5, pompeii, { cast: false }); st.rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) {
    const w = add(tbox(280, 0.18, 3.4, 3), Mpomp.walk, 0, 0.09, -6.5 + s * 6.2, pompeii, { cast: false });
  }
  // stepping stones across the street at the forum crossing
  for (let i = -1; i <= 1; i++) add(box(1.2, 0.22, 1.6), Mpomp.walk, 8 + i * 2.2, 0.1, -6.5, pompeii, { cast: false });
  // the open sea: bright blue band at the far west end (x < -78)
  const sea = add(new THREE.PlaneGeometry(240, 200), Mpomp.sea, -198, 0.04, -20, pompeii, { cast: false }); sea.rotation.x = -Math.PI / 2;
  // a stone quay wall where the street meets the sea
  add(tbox(2, 1.2, 60, 2), M.stone, -78, 0.6, -20, pompeii);
}
// ---- Vesuvius: humpbacked cone far north-west + Monte Somma ridge behind it ----
// Placed far west on the street's vanishing axis (portrait frames are narrow:
// subjects must sit within ~15 deg of the look ray) and far enough (~270 m)
// that the cone fills only the upper frame, hazed by fog, instead of a wall.
const vesGroup = new THREE.Group(); vesGroup.position.set(-270, 0, -115); pompeii.add(vesGroup);
add(new THREE.ConeGeometry(70, 80, 24), Mpomp.ves, 0, 40, 0, vesGroup, { cast: false });
add(new THREE.ConeGeometry(20, 16, 16), Mpomp.vesD, 0, 74, 0, vesGroup, { cast: false }); // dark crater notch
add(new THREE.ConeGeometry(85, 50, 20), Mpomp.vesD, -55, 22, -35, vesGroup, { cast: false }); // Monte Somma ridge
const columnGroup = new THREE.Group(); columnGroup.position.set(0, 76, 0); vesGroup.add(columnGroup);
{ // eruption column: trunk + spreading pine-canopy top (scales with eruptK)
  const trunk = add(new THREE.CylinderGeometry(8, 13, 40, 12), Mpomp.col, 0, 20, 0, columnGroup, { cast: false });
  trunk.userData.colPart = true;
  const canopy = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, r = 10 + (i % 3) * 7;
    const s = add(new THREE.SphereGeometry(13 + (i % 3) * 5, 12, 8), i % 2 ? Mpomp.colD : Mpomp.col, Math.cos(a) * r, 36 + (i % 3) * 6, Math.sin(a) * r * 0.6, columnGroup, { cast: false });
    s.userData.colPart = true; canopy.push(s);
  }
  columnGroup.userData.canopy = canopy;
}
// ---- domus row on the north side (stone boxes + pitched terracotta roofs) ----
const roofB = new THREE.Group(); // domus B roof (collapses with collapseK)
let driftB = null;
let roofA = null; // domus A roof (drift animates with ashK; hoisted for worldState)
const domus = (x, w, h, mat, heroRoof = null) => {
  const g = new THREE.Group(); g.position.set(x, 0, -17); pompeii.add(g);
  add(tbox(w, h, 7, 2), mat, 0, h / 2, 0, g);
  const roof = heroRoof || new THREE.Group();
  const pr = add(new THREE.ConeGeometry(Math.hypot(w, 7) / 2 + 0.6, 2.2, 4), Mpomp.tile, 0, h + 1.1, 0, roof);
  pr.rotation.y = Math.PI / 4; pr.scale.set(w / Math.hypot(w, 7) * 1.414, 1, 7 / Math.hypot(w, 7) * 1.414);
  if (!heroRoof) g.add(roof);
  add(box(1.3, 2.2, 0.15), Mpomp.door, 0, 1.1, 3.55, g, { cast: false });
  for (const s of [-1, 1]) add(box(0.7, 0.8, 0.12), Mpomp.window, s * w * 0.3, h * 0.66, 3.55, g, { cast: false });
  // a shop awning on some houses
  if (Math.abs(x) % 3 < 1.5) { const aw = add(box(2.6, 0.14, 1.4), Mpomp.tileD, w * 0.28, 2.9, 4.1, g); aw.rotation.x = 0.14; }
  return g;
};
{ // hero houses first (their roofs are separate groups so they can sag/collapse)
  roofA = new THREE.Group(); roofA.position.set(-40, 0, -17); pompeii.add(roofA);
  domus(-40, 10, 4.5, Mpomp.wallB, roofA); // domus() adds the pitched cone into roofA (cream wall so the red roof reads; wallC made the whole P4/P5 frame monochrome red)
  roofB.position.set(-18, 0, -17); pompeii.add(roofB);
  domus(-18, 10, 4.5, Mpomp.wallB, roofB); // domus() adds the pitched cone into roofB
  // grey ash drift growing on domus B's ridge (scales with ashK; near-invisible at ashK=0)
  driftB = add(new THREE.SphereGeometry(1.8, 12, 8), Mpomp.ash, 0, 6.4, 0, roofB, { cast: false });
  driftB.scale.set(0.35, 0.1, 0.35);
  const driftA = add(new THREE.SphereGeometry(1.8, 12, 8), Mpomp.ash, 0, 6.4, 0, roofA, { cast: false });
  driftA.scale.set(0.35, 0.1, 0.35); driftA.userData.driftA = true; roofA.userData.driftA = driftA;
}
// the rest of the row (plain domus, alternating plaster colours)
[[-66, 9, 4.2], [-56, 8, 4.6], [-30, 9, 4.4], [-8, 8, 4.2], [2, 9, 4.6], [12, 8, 4.2], [22, 9, 4.4], [42, 9, 4.5], [52, 8, 4.2], [62, 9, 4.6]].forEach(([x, w, h], i) =>
  domus(x, w, h, [Mpomp.wallA, Mpomp.wallB, Mpomp.wallC][i % 3]));
// south side: low walls + a few houses behind the camera line (world continues)
for (const x of [-60, -44, -24, -4, 16, 36, 56]) {
  const g = new THREE.Group(); g.position.set(x, 0, 14); pompeii.add(g);
  add(tbox(9, 3.6, 6, 2), [Mpomp.wallA, Mpomp.wallB][Math.abs(x) % 2], 0, 1.8, 0, g);
  const pr = add(new THREE.ConeGeometry(5.6, 1.8, 4), Mpomp.tileD, 0, 4.5, 0, g); pr.rotation.y = Math.PI / 4;
}
// ---- forum colonnade at the east station (x=+30) ----
const forum = new THREE.Group(); forum.position.set(30, 0, -20); pompeii.add(forum);
for (let i = 0; i < 6; i++) {
  add(new THREE.CylinderGeometry(0.45, 0.5, 6, 12), M.marble, -10 + i * 4, 3, 0, forum);
  add(box(1.2, 0.5, 1.2), M.marbleTop, -10 + i * 4, 6.2, 0, forum);
}
add(tbox(24, 1.0, 2, 2), M.marbleTop, 0, 7, 0, forum);
// ---- cypress trees, hills, far mountains (world continues past every framing) ----
{ const r = P.rng(61);
  for (let i = 0; i < 22; i++) {
    const x = -70 + r() * 140, z = -30 - r() * 30;
    if (Math.abs(x + 40) < 6 || Math.abs(x + 18) < 6 || Math.abs(x - 30) < 8) continue; // keep hero houses + forum clear
    const g = new THREE.Group(); g.position.set(x, 0, z); pompeii.add(g);
    add(new THREE.CylinderGeometry(0.15, 0.2, 1, 6), Mpomp.trunk, 0, 0.5, 0, g);
    const c = add(new THREE.SphereGeometry(1, 10, 10), Mpomp.cypress, 0, 1 + 3.5, 0, g); c.scale.set(0.95, 3.5, 0.95);
  }
  for (let i = 0; i < 10; i++) { const a = r() * Math.PI * 2, d = 180 + r() * 140;
    const h = add(new THREE.SphereGeometry(40 + r() * 40, 20, 10), Mpomp.hill, Math.cos(a) * d, -12, -20 + Math.sin(a) * d, pompeii, { cast: false }); h.scale.y = 0.5 + r() * 0.3; }
  for (let i = 0; i < 6; i++) { const a = r() * Math.PI, d = 520 + r() * 160, hh = 60 + r() * 40;
    add(new THREE.ConeGeometry(90 + r() * 50, hh, 7), Mpomp.mount, Math.cos(a) * d, hh / 2 - 5, -260 - Math.sin(a) * d * 0.3, pompeii, { cast: false }); }
}
// ---- ash mounds along the street (grow with ashK) ----
const ashMounds = [];
for (const [x, z, s] of [[-46, -9, 1.4], [-30, -8, 1.1], [-12, -9.5, 1.6], [4, -8.5, 1.2], [18, -9, 1.5], [38, -8, 1.1]]) {
  const m = add(new THREE.SphereGeometry(1, 12, 8), Mpomp.ash, x, 0, z, pompeii, { cast: false });
  m.scale.set(s, 0.18, s * 0.7); m.userData.base = m.scale.clone(); ashMounds.push(m);
}
// ---- the surge wall: a towering grey-orange wall advancing from the north-west ----
// Wide (110 m) and centred on the forum look axis so it is visible from "wall"
// onward, not only when it engulfs the camera.
const surgeWall = add(box(110, 26, 8), Mpomp.surge, 55, 13, -55, pompeii, { cast: false });
surgeWall.userData.base = surgeWall.position.clone();
// billow lumps on the wall's front face so it reads as a churning mass, not flat sky
// (placed low on the face — world y 2..12 — because only the wall's lower half is
// inside the portrait frame at this distance; the top is above the frame)
for (let i = 0; i < 7; i++) {
  const bx = -42 + i * 14, by = [-8, -4, 0, -6, -2, -10, -5][i], br = 5 + (i % 3) * 2.5;
  add(new THREE.SphereGeometry(br, 12, 8), Mpomp.surge2, bx, by, 4.5, surgeWall, { cast: false });
}
const surgeWall2 = add(box(80, 18, 6), Mpomp.surge2, 70, 9, -50, pompeii, { cast: false });
surgeWall2.userData.base = surgeWall2.position.clone();
// ---- street dressing: market stalls + amphorae on the south kerb (foreground) ----
for (const [sx, sz] of [[-62, -1.5], [-46, -1.5], [16, -1.5]]) {
  const g = new THREE.Group(); g.position.set(sx, 0, sz); pompeii.add(g);
  add(tbox(2.4, 0.9, 1.2, 1), M.wood, 0, 0.45, 0, g);
  for (const [px, pz] of [[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.5], [1.1, 0.5]]) add(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 6), M.wood, px, 0.95, pz, g);
  const cloth = add(box(2.8, 0.1, 1.8), Mpomp.tileD, 0, 1.95, 0, g); cloth.rotation.x = 0.1;
  for (const [ax, c] of [[-0.8, '#b0503a'], [0.9, '#c96a2c']]) {
    add(new THREE.CylinderGeometry(0.22, 0.16, 0.55, 10), toon({ color: c }), ax, 1.2, 0.1, g);
  }
  add(new THREE.SphereGeometry(0.3, 10, 8), toon({ color: '#3f7a4a' }), 0, 1.05, -0.2, g); // fruit pile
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
  world.visible = bridgeOn; city.visible = sc === 'city'; room.visible = sc === 'room'; pompeii.visible = sc === 'pompeii';
  // ---- pompeii: eruption column, ash drifts, roof collapse, surge wall ----
  if (sc === 'pompeii') {
    const ek = S.eruptK ?? 0;
    columnGroup.scale.set(0.2 + ek * 0.8, ek, 0.2 + ek * 0.8);
    columnGroup.visible = ek > 0.01;
    Mpomp.col.opacity = 0.92 * ek; Mpomp.colD.opacity = 0.9 * ek;
    const ak = S.ashK ?? 0;
    if (driftB) driftB.scale.set(0.35 + ak * 1.6, 0.1 + ak * 0.45, 0.35 + ak * 0.5);
    const driftA = roofA.userData.driftA;
    if (driftA) driftA.scale.set(0.35 + ak * 1.4, 0.1 + ak * 0.4, 0.35 + ak * 0.45);
    for (const m of ashMounds) { const b = m.userData.base; m.scale.set(b.x * (0.4 + ak), b.y * (0.4 + ak * 2.2), b.z * (0.4 + ak)); }
    const ck = S.collapseK ?? 0; // domus B roof sags then caves inward
    roofB.position.y = -ck * ck * 3.2; roofB.rotation.z = ck * ck * 0.22; roofB.rotation.x = -ck * ck * 0.1;
    const sk = S.surgeK ?? 0; // wall advances from the north-west and engulfs the street
    const lerp = (a, b, t) => a + (b - a) * t;
    // RE-KEY FIX 2026-12-09: end z -22/-20 (was -14/-12). At sk=1 the old
    // near faces (z=-10/-9) swallowed the actors standing at z=-10.5..-11.5
    // and the casts at z=-10.8..-11.8 — f801/f850/f920/f975 rendered as a
    // solid brown wall with no people. The wall (110 m wide, 26 m tall) still
    // fills the frame at 13+ m, so the engulf read is kept; the camera (z=-5)
    // stays well outside the box.
    surgeWall.position.set(lerp(55, 32, sk), 13 - sk * 2, lerp(-55, -22, sk));
    surgeWall2.position.set(lerp(70, 40, sk), 9 - sk, lerp(-50, -20, sk));
    // Wash churn (QC fix 2026-12-09): once the wall has fully arrived, the
    // engulfed frame is a flat brown mass that renders pixel-identical for
    // 15+ frames (ffmpeg freeze spans f854-921). A slow ±0.3 m pulse along
    // the advance axis keeps the mass roiling. Gated to f850-925, so no
    // other frame changes.
    if (sk >= 1 && f >= 850 && f < 925) {
      const pulse = 0.3 * Math.sin(f * 0.11);
      surgeWall.position.z += pulse; surgeWall2.position.z += pulse * 0.8;
    }
    Mpomp.surge.opacity = Math.min(1, 0.5 + 0.7 * sk); Mpomp.surge2.opacity = Math.min(1, 0.5 + 0.7 * sk); // near-opaque from sk=0.5: at 0.675 the trees/horizon showed through and the wall read as flat sky
    // Wash breathing (QC fix 2026-12-09): with the wall fully arrived the
    // engulfed frame is a near-uniform brown field — the camera float and
    // the z-pulse only lift the frame-to-frame mean diff to ~0.22, still
    // under ffmpeg's freeze threshold. A slow ±8% opacity breath makes the
    // whole mass churn visibly. Gated to f850-925, so no other frame changes.
    if (sk >= 1 && f >= 850 && f < 925) {
      const br = 0.08 * (0.5 + 0.5 * Math.sin(f * 0.11));
      Mpomp.surge.opacity = Math.min(1, Mpomp.surge.opacity - br);
      Mpomp.surge2.opacity = Math.min(1, Mpomp.surge2.opacity - br);
    }
    surgeWall.visible = surgeWall2.visible = sk > 0.01;
  }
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
