// Shot plan for "Ching Shih — The Pirate Queen an Empire Couldn't Defeat".
// ONE continuous South China Sea water map along X, no cuts: harbour -> storm ->
// anchorage ring -> code deck -> fleet scale -> Qing capture -> shore amnesty ->
// opening harbour framing (visual loop-back).
// Voice: Warm Pebble avocado_v2:chip speed 112, 56.62 s, 141 words, 1698 frames.
export const FPS = 30, TOTAL = 1698, DECK = 0;
export const SHOTS = [
  { id: 'harbour', a: 0, b: 334, light: 'day' },
  { id: 'storm', a: 335, b: 534, light: 'storm' },
  { id: 'ring', a: 535, b: 836, light: 'day' },
  { id: 'code', a: 837, b: 1000, light: 'day' },
  { id: 'fleet', a: 1001, b: 1107, light: 'day' },
  { id: 'qing', a: 1108, b: 1327, light: 'day' },
  { id: 'shore', a: 1328, b: 1697, light: 'gold' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// contact-word frames (from words.json): married 44, command 110, large 186,
// crush 298, died 439, storm 496, split 593, Guess 639, comment 684,
// secured 787, code 871, stealing 903, death 966, Estimates 1001,
// vessels 1056, failed 1130, captured 1193, recruited 1250, amnesty 1372,
// loot 1455, retired 1499, Send 1557, trusted 1668.
export const LIGHTS = {
  day: { az: 140, el: 50, sky: '#c4d6f2', ground: '#5d7a52', hemi: 1.25, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 70, fogFar: 800,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 60 },
  storm: { az: 120, el: 38, sky: '#9db2c4', ground: '#4c5a50', hemi: 1.0, sun: '#dfe6ea', sunI: 1.5, fog: '#b8c8d4', fogNear: 50, fogFar: 620,
    skyTop: '#5d7d9c', skyHor: '#b9cbd9', sat: 0.94, waterDeep: '#274f63', waterShal: '#4d8296', glint: '#dfeeF6', vig: 0.26, shadowExt: 60 },
  gold: { az: 155, el: 30, sky: '#f2d9b8', ground: '#7a6a4c', hemi: 1.15, sun: '#ffd9a0', sunI: 2.2, fog: '#ecd9bd', fogNear: 70, fogFar: 800,
    skyTop: '#5d8fd0', skyHor: '#f2d9b8', sat: 1.1, waterDeep: '#2c6c8c', waterShal: '#63b3c4', glint: '#fff3d9', vig: 0.2, shadowExt: 60 },
};
export const lightFor = (S, f) => {
  if (f >= 1560) { const k = ramp(f, 1560, 1697); return { ...LIGHTS.gold, ...Object.fromEntries(Object.entries(LIGHTS.day).map(([kk, v]) => [kk, typeof v === 'number' ? lerp(LIGHTS.gold[kk], v, k) : (k > 0.5 ? v : LIGHTS.gold[kk])])) }; }
  const base = LIGHTS[S.light] || LIGHTS.day;
  if (S.id === 'storm') { const k = ramp(f, 335, 470) * (1 - ramp(f, 520, 560)); return { ...LIGHTS.day, ...Object.fromEntries(Object.entries(LIGHTS.storm).map(([kk, v]) => [kk, typeof v === 'number' ? lerp(LIGHTS.day[kk], v, k) : (k > 0.5 ? v : LIGHTS.day[kk])])) }; }
  return { ...base };
};

// ---------- one continuous camera path ----------
const OPEN = { pos: [-9, 4.4, 11.5], look: [0.5, 3.1, 0], fov: 52 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 44, pos: [-7, 4.1, 9.8], look: [0.5, 3.2, 0.5], fov: 51 },
  { f: 110, pos: [-6.5, 4.1, 10.5], look: [1.5, 3.5, -1], fov: 51 },
  { f: 186, pos: [-5, 5.5, 14], look: [3, 3.2, -3], fov: 53 },
  { f: 298, pos: [-4.5, 5.5, 14], look: [4, 3.2, -4], fov: 53 },
  { f: 340, pos: [14, 6.5, 15], look: [32, 3.4, -2], fov: 52 },
  { f: 439, pos: [37.5, 4.4, 10.5], look: [45, 3.2, 0.5], fov: 51 },
  { f: 496, pos: [38, 4.2, 10], look: [45.5, 3.1, 0.5], fov: 50 },
  { f: 545, pos: [60, 7, 16], look: [80, 3.4, -2], fov: 53 },
  { f: 593, pos: [82.5, 4.4, 11], look: [90, 3.2, 0], fov: 51 },
  { f: 639, pos: [86, 3.9, 9.2], look: [90.5, 3.3, 0.8], fov: 50 },
  { f: 787, pos: [84.5, 4.1, 10.2], look: [90, 3.2, 0.4], fov: 50 },
  { f: 845, pos: [112, 6.5, 15], look: [128, 3.2, 0], fov: 52 },
  { f: 903, pos: [129.5, 3.8, 8.6], look: [135, 3, 0.8], fov: 50 },
  { f: 966, pos: [129, 3.9, 9], look: [135.5, 3, 0.6], fov: 50 },
  { f: 1001, pos: [162, 13, 27], look: [186, 2.5, -10], fov: 55 },
  { f: 1056, pos: [166, 15, 30], look: [188, 2.5, -12], fov: 55 },
  { f: 1110, pos: [205, 8, 19], look: [226, 3.2, -2], fov: 53 },
  { f: 1193, pos: [229, 4.4, 11], look: [234, 3.1, 0], fov: 51 },
  { f: 1250, pos: [229, 4.2, 10.5], look: [236, 3, 0.4], fov: 50 },
  { f: 1310, pos: [240, 5, 13], look: [238, 3, 0], fov: 52 },
  { f: 1345, pos: [258, 6, 15], look: [278, 2.8, -1], fov: 52 },
  { f: 1372, pos: [279.5, 3.8, 8.8], look: [285, 2.5, 0.6], fov: 50 },
  { f: 1455, pos: [279.5, 3.8, 9.6], look: [285.5, 2.3, 0.6], fov: 50 },
  { f: 1499, pos: [278, 4.2, 11], look: [285, 2.6, 0], fov: 51 },
  { f: 1545, pos: [278, 4.2, 11], look: [285, 2.6, 0], fov: 51 },
  { f: 1560, pos: [270, 5.5, 14], look: [262, 3, -2], fov: 53 },
  { f: 1620, pos: [150, 12, 26], look: [60, 3.4, -4], fov: 55 },
  { f: 1697, ...OPEN },
];
export const camAt = (f) => {
  let c;
  if (f <= KEYS[0].f) c = { ...KEYS[0] };
  else if (f >= KEYS[KEYS.length - 1].f) c = { ...KEYS[KEYS.length - 1] };
  else for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  const focusPt = f < 335 ? [0, 3.2, 0] : f < 535 ? [45, 3.2, 0] : f < 837 ? [90, 3.2, 0] : f < 1001 ? [135, 3, 0] : f < 1108 ? [185, 3, -6] : f < 1328 ? [235, 3.1, 0] : f < 1557 ? [285, 2.5, 0] : [0, 3.2, 0];
  return { focus: dist(C.pos, focusPt), cinf: 0 };
};

export const worldAt = (f) => ({
  scene: 'sea',
  stormK: ramp(f, 360, 470) * (1 - ramp(f, 525, 575)),
  sailDown: ramp(f, 430, 500) * (1 - ramp(f, 540, 600)),
  chestOpen: ramp(f, 850, 890) * (1 - ramp(f, 903, 918)) + 0 * f,
  chestClose: ramp(f, 903, 920),
  flagDown: ramp(f, 1193, 1230),
  plankK: ramp(f, 1180, 1200),
  paperK: ramp(f, 1355, 1372),
  lootClose: ramp(f, 1440, 1455),
});

// ---------- cast ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const CHING = { jacket: '#a8232e', pants: '#23232e', boots: '#191920', skin: '#f5c9a0', hair: '#1c1410', cap: '#d9a62e' };
const ZHENG = { jacket: '#1f4d4a', pants: '#2c2c34', boots: '#191920', skin: '#e8b98a', hair: '#241a14', cap: '#3a6a64' };
const CAP1 = { jacket: '#2c3e70', pants: '#33333c', boots: '#191920', skin: '#c99067', hair: '#1e1714', cap: '#b8482e' };
const CAP2 = { jacket: '#8a6a24', pants: '#2c2c34', boots: '#e8e4da', skin: '#ffe2c2', hair: '#3b2a20', cap: '#5d7a3a' };
const CAP3 = { jacket: '#5d5d68', pants: '#23232e', boots: '#191920', skin: '#e8b98a', hair: '#241a14', cap: '#7b5ac9' };
const THIEF = { jacket: '#3f6b4a', pants: '#2c2c34', boots: '#191920', skin: '#c99067', hair: '#1e1714', cap: '#c96a2c' };
const QING = { jacket: '#7d9bb8', pants: '#3a4356', boots: '#23232e', skin: '#f5c9a0', hair: '#1c1410', cap: '#d9d9e2' };
const OFFICIAL = { jacket: '#33546e', pants: '#2c2c34', boots: '#191920', skin: '#ffe2c2', hair: '#3b2a20', cap: '#a8232e' };
const CREW = { jacket: '#6b543a', pants: '#33333c', boots: '#191920', skin: '#c99067', hair: '#241a14', cap: '#8a6a4a' };

// chest drawn in card space (design 600x1000) for legible contact at the code beat
const drawChest = (p, x, y, lid) => {
  p.poly([[x - 95, y], [x + 95, y], [x + 85, y + 78], [x - 85, y + 78]], '#7a5434', 5);
  p.stroke([[x - 95, y + 26], [x + 95, y + 26]], 7, '#3a3f46');
  p.stroke([[x - 95, y + 56], [x + 95, y + 56]], 7, '#3a3f46');
  if (lid < 0.9) { p.dot(x - 40, y + 4, 13, '#e8c33a'); p.dot(x, y - 2, 15, '#f2d24a'); p.dot(x + 42, y + 4, 12, '#e8c33a'); }
  const ly = y - 8 - (1 - lid) * 52;
  p.poly([[x - 98, y - 4], [x + 98, y - 4], [x + 92, ly], [x - 92, ly]], '#8a643c', 5);
  p.stroke([[x - 92, ly + 10], [x + 92, ly + 10]], 6, '#3a3f46');
};
const drawPaper = (p, x, y, a = 0) => {
  p.poly([[x - 42, y - 56], [x + 42, y - 56], [x + 42, y + 56], [x - 42, y + 56]], '#f4ecd8', 4);
  p.stroke([[x - 28, y - 30], [x + 28, y - 30]], 4, '#8a7a5c');
  p.stroke([[x - 28, y - 8], [x + 20, y - 8]], 4, '#8a7a5c');
  p.dot(x + 16, y + 26, 13, '#a8232e');
};

export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#ffffff';
  const DECKY = 2.35;

  // ---- Ching Shih across stations ----
  if (f < 340) { // harbour: marry -> command
    const cmd = f >= 110;
    out.push({ key: 'chingH' + (cmd ? 'c' : 'm') + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, CHING, {
      expr0: cmd ? 'grin' : 'neutral', look: cmd ? 0.45 : 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1,
      tilt: cmd ? 2 : 0, L: 'hang', R: cmd ? 'point' : { kind: 'grab', t: [430, 640] } }),
      x: 0, y: DECKY, z: 1.6, s: 1.05, tint, order: 3, ground: DECKY });
    out.push({ key: 'zheng' + (blinkAt(f, 11) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, ZHENG, {
      expr0: 'neutral', look: 0.25, blink: blinkAt(f, 11), seed: 11, facing: 1, L: { kind: 'grab', t: [180, 640] }, R: 'hang' }),
      x: -2.6, y: DECKY, z: 0.6, s: 1.03, tint, order: 3, ground: DECKY });
  }
  if (f >= 340 && f < 545) { // storm: bracing on rope/rail
    const roll = Math.sin(f * 0.11) * 3;
    out.push({ key: 'chingS' + q(roll, 0) + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, CHING, {
      expr0: f >= 439 ? 'nervous' : 'stern', look: 0.4, blink: blinkAt(f, 7), seed: 7, facing: 1,
      tilt: roll, headTilt: -roll, L: { kind: 'grab', t: [185, 600] }, R: { kind: 'grab', t: [420, 615] } }),
      x: 45, y: DECKY, z: 1.6, s: 1.05, tint, order: 3, ground: DECKY });
    out.push({ key: 'crewS' + q(-roll, 0) + (blinkAt(f, 21) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, CREW, {
      expr0: 'nervous', look: 0.35, blink: blinkAt(f, 21), seed: 21, facing: 1, tilt: -roll,
      L: { kind: 'grab', t: [185, 610] }, R: { kind: 'grab', t: [415, 600] } }),
      x: 42.4, y: DECKY, z: 0.4, s: 1.0, tint, order: 3, ground: DECKY });
  }
  if (f >= 545 && f < 845) { // anchorage ring: split -> guess -> secured
    const secured = f >= 784, guess = f >= 639 && !secured;
    out.push({ key: 'chingR' + (secured ? 's' : guess ? 'g' : 'n') + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, CHING, {
      expr0: secured ? 'grin' : guess ? 'neutral' : 'stern', look: guess ? 0.55 : 0.4, blink: blinkAt(f, 7), seed: 7, facing: 1,
      tilt: secured ? 2 : 0, L: 'hang', R: guess ? 'up' : secured ? { kind: 'grab', t: [430, 620] } : 'point' }),
      x: 90, y: DECKY, z: 1.6, s: 1.05, tint, order: 3, ground: DECKY });
    const caps = [[CAP1, 86.2, -1.8, 31], [CAP2, 94.2, -2.2, 32], [CAP3, 90.4, -5.4, 33]];
    caps.forEach(([o, x, z, sd], i) => {
      const settle = secured && f >= 787 + i * 12;
      out.push({ key: 'cap' + i + (settle ? 's' : 'a') + (blinkAt(f, sd) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, o, {
        expr0: settle ? 'neutral' : 'stern', look: 0.35, blink: blinkAt(f, sd), seed: sd, facing: 1,
        tilt: settle ? 0 : (i - 1) * 4, L: settle ? 'hang' : { kind: 'grab', t: [180, 630] }, R: 'hang' }),
        x, y: DECKY, z, s: 1.0, tint, order: 3, ground: DECKY });
    });
  }
  if (f >= 845 && f < 1005) { // code deck: thief hand in chest, Ching stops the lid
    const lid = f < 903 ? 0 : f < 908 ? 0.15 : Math.min(1, 0.15 + (f - 908) / 12);
    const caught = f >= 900;
    out.push({ key: 'code' + q(lid, 1) + (caught ? 'c' : 'o') + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, THIEF, { at: [-150, 0], expr0: caught ? 'shock' : 'grin', look: 0.35, blink: blinkAt(f, 41), seed: 41, facing: 1,
        tilt: caught ? -4 : 3, L: 'hang', R: { kind: 'grab', t: [415, 700] } });
      drawChest(p, 300, 690, lid);
      T.poseFront(p, CHING, { at: [150, 0], expr0: caught ? 'stern' : 'neutral', look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1,
        tilt: caught ? 3 : 0, L: { kind: 'grab', t: [185, 660] }, R: 'hang' });
    }, x: 135, y: DECKY, z: 1.6, s: 1.12, tint, order: 3, ground: DECKY });
    out.push({ key: 'capC' + (blinkAt(f, 31) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, CAP1, {
      expr0: f >= 903 ? 'shock' : 'neutral', look: 0.35, blink: blinkAt(f, 31), seed: 31, facing: 1, L: 'hang', R: 'hang' }),
      x: 131.2, y: DECKY, z: -0.6, s: 1.0, tint, order: 3, ground: DECKY });
  }
  if (f >= 1005 && f < 1110) { // fleet scale: Ching at flag line, wide
    out.push({ key: 'chingF' + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, CHING, {
      expr0: 'grin', look: 0.5, blink: blinkAt(f, 7), seed: 7, facing: 1, L: 'hang', R: { kind: 'grab', t: [430, 560] } }),
      x: 180, y: DECKY, z: 2, s: 1.05, tint, order: 3, ground: DECKY });
  }
  if (f >= 1110 && f < 1330) { // Qing capture: flags down, sailors cross plank
    out.push({ key: 'chingQ' + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, CHING, {
      expr0: f >= 1190 ? 'grin' : 'stern', look: 0.45, blink: blinkAt(f, 7), seed: 7, facing: 1,
      L: 'hang', R: f >= 1193 ? 'point' : { kind: 'grab', t: [430, 640] } }),
      x: 238.5, y: DECKY, z: 1.8, s: 1.05, tint, order: 3, ground: DECKY });
    for (let i = 0; i < 3; i++) {
      const t0 = 1195 + i * 32, t = clamp((f - t0) / 70);
      const x = lerp(230.3 + i * 0.9, 237.2, t), walking = t > 0 && t < 1;
      out.push({ key: 'qing' + i + q(t, 1) + (walking ? 'w' : 's'), draw: (p) => T.poseSide(p, QING, {
        mode: walking ? 'walk' : 'stand', phase: q((f / 13 + i * 0.37) % 1, 2), expr0: t >= 1 ? 'grin' : 'neutral',
        blink: blinkAt(f, 51 + i), seed: 51 + i, L: 'swing', R: 'swing' }),
        x, y: DECKY + 0.05, z: 0.4 + i * 0.55, s: 1.0, tint, order: 3, ground: DECKY + 0.05 });
    }
  }
  if (f >= 1330 && f < 1565) { // shore: amnesty paper, chest kept, retire
    const paper = f >= 1369, loot = f >= 1452;
    out.push({ key: 'shore' + (loot ? 'l' : paper ? 'p' : 'n') + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => {
      T.poseFront(p, OFFICIAL, { at: [-150, 0], expr0: paper ? 'neutral' : 'stern', look: 0.35, blink: blinkAt(f, 61), seed: 61, facing: 1,
        L: 'hang', R: { kind: 'grab', t: [415, 620] } });
      if (f >= 1372) drawPaper(p, 300, 600);
      T.poseFront(p, CHING, { at: [150, 0], expr0: loot ? 'laugh' : paper ? 'grin' : 'neutral', look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1,
        tilt: loot ? 2 : 0, L: { kind: 'grab', t: [185, 620] }, R: 'hang' });
      if (f >= 1455) drawChest(p, 430, 800, 1);
    }, x: 285, y: 1.25, z: 1.6, s: 1.12, tint, order: 3, ground: 1.25 });
  }
  if (f >= 1560) { // loop-back: identical opening harbour state
    out.push({ key: 'chingL' + (blinkAt(f, 7) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, CHING, {
      expr0: 'neutral', look: 0.3, blink: blinkAt(f, 7), seed: 7, facing: 1, L: 'hang', R: { kind: 'grab', t: [430, 640] } }),
      x: 0, y: DECKY, z: 1.6, s: 1.05, tint, order: 3, ground: DECKY });
    out.push({ key: 'zhengL' + (blinkAt(f, 11) > 0 ? 'b' : ''), draw: (p) => T.poseFront(p, ZHENG, {
      expr0: 'neutral', look: 0.25, blink: blinkAt(f, 11), seed: 11, facing: 1, L: { kind: 'grab', t: [180, 640] }, R: 'hang' }),
      x: -2.6, y: DECKY, z: 0.6, s: 1.03, tint, order: 3, ground: DECKY });
  }

  // ambient harbour crew on distant decks (whole world in motion)
  out.push(...T.crowdWalk(3, { f, f0: 0, from: [-30, -8], to: [320, -8], speed: 0.7, zSpread: 0.6, head: 0.2 + (f % 900) / 4000, outfits: [CREW, CAP2, QING], groundY: 1.25, tint }));
  return out;
};

export const fxAt = (f, T) => {
  const out = [];
  // birds over the water (ambient life)
  for (const [dx, dy, ph0] of [[0, 0, 0], [3, 1, 0.4], [-2.5, 1.6, 0.8]]) {
    const t = q(((f * 0.008 + ph0) % 1), 2);
    out.push({ key: 'bird' + dx + t, draw: (p) => T.fxNote(p, 0, '#e8e4da'), x: -60 + t * 400 + dx, y: 19 + dy + Math.sin(t * 6.28) * 0.8, z: -14 + dx, s: 0.07, blob: false, shadow: false, order: 5 });
  }
  // sparkle on the chest coins at the code beat
  if (f >= 871 && f < 903 && (f % 24) < 8) {
    out.push({ key: 'spark' + q(f / 24, 0), draw: (p) => T.fxNote(p, 0, '#fff6c8'), x: 135, y: 3.6, z: 2.2, s: 0.1, blob: false, shadow: false, order: 5 });
  }
  return out;
};
