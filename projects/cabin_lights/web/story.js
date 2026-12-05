// Shot plan for "Why Flight Attendants Dim the Lights Before Landing".
// ONE continuous night-flight cutaway world, no cuts: wide aircraft -> hero
// passenger row -> crew light panel -> shades/trays -> eye-adaptation station
// -> exit station -> fire check through the open shade -> opening framing.
// Voice: Warm Pebble avocado_v2:chip speed 112, 46.27 s, 140 words (work/words.json).
export const FPS = 30, TOTAL = 1388, DECK = 6;
export const SHOTS = [
  { id: 'hook', a: 0, b: 185, light: 'night' },
  { id: 'cruise', a: 186, b: 316, light: 'night' },
  { id: 'descent', a: 317, b: 513, light: 'night' },
  { id: 'shades', a: 514, b: 688, light: 'night' },
  { id: 'annoyed', a: 689, b: 784, light: 'night' },
  { id: 'eyes', a: 785, b: 987, light: 'night' },
  { id: 'evac', a: 988, b: 1156, light: 'night' },
  { id: 'payoff', a: 1157, b: 1387, light: 'night' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// ---------- lights: night throughout; cabin brightness is a world driver ----------
export const LIGHTS = {
  night: { az: 30, el: 38, sky: '#33405e', ground: '#232936', hemi: 0.85, sun: '#9fb4d8', sunI: 0.85, fog: '#1d2637', fogNear: 45, fogFar: 460,
    skyTop: '#0e1526', skyHor: '#2c3a58', sat: 1.0, waterDeep: '#14243a', waterShal: '#1c3050', glint: '#3a5a80', vig: 0.26, shadowExt: 30, gain: '#dbe6f7', lift: '#0a0e18' },
};
export const lightFor = (S, f) => ({ ...LIGHTS.night });

// ---------- one continuous camera path (arrivals on spoken words) ----------
const OPEN = { pos: [-1, 1.6, 8.2], look: [-1, 0.98, -1], fov: 52 };
const KEYS = [
  { f: 0, ...OPEN },
  { f: 60, pos: [-3.8, 1.8, 7.0], look: [-4.8, 1.1, -1.1], fov: 50 },
  { f: 120, pos: [-5.6, 1.5, 4.4], look: [-5.7, 1.05, -1.2], fov: 46 },
  { f: 180, pos: [-5.7, 1.48, 4.3], look: [-5.7, 1.05, -1.2], fov: 45 },
  { f: 240, pos: [-1.5, 1.8, 8.4], look: [-1.5, 1.02, -1], fov: 51 },
  { f: 316, pos: [-1.5, 1.8, 8.4], look: [-1.5, 1.02, -1], fov: 51 },
  { f: 400, pos: [-9.0, 1.7, 6.0], look: [-11.0, 1.2, -1.2], fov: 48 },
  { f: 470, pos: [-11.8, 1.6, 4.4], look: [-12.7, 1.25, -1.3], fov: 45 },
  { f: 513, pos: [-11.8, 1.6, 4.4], look: [-12.7, 1.25, -1.3], fov: 45 },
  { f: 575, pos: [-5.6, 1.5, 4.4], look: [-5.6, 1.05, -1.25], fov: 44 },
  { f: 700, pos: [-5.6, 1.48, 4.3], look: [-5.6, 1.05, -1.25], fov: 43 },
  { f: 785, pos: [-5.5, 1.62, 4.8], look: [-5.4, 1.2, -1.2], fov: 44 },
  { f: 960, pos: [-5.5, 1.62, 4.8], look: [-5.4, 1.2, -1.2], fov: 44 },
  { f: 1030, pos: [4.8, 2.0, 11], look: [4.8, 1.05, -1.4], fov: 52 },
  { f: 1156, pos: [4.8, 2.0, 11], look: [4.8, 1.05, -1.4], fov: 52 },
  { f: 1240, pos: [0.8, 1.9, 8.2], look: [1.8, 1.1, -1.4], fov: 50 },
  { f: 1330, pos: [3.6, 2.05, 13], look: [3.6, 1.05, -1.4], fov: 54 },
  { f: 1387, ...OPEN },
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

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  if (f < 186) return { focus: dist(C.pos, [-5.6, 1.2, -1.2]), cinf: 4 };
  if (f < 317) return { focus: dist(C.pos, [-1.5, 1.2, -1]), cinf: 3 };
  if (f < 514) return { focus: dist(C.pos, [-12.7, 1.35, -1.3]), cinf: 5 };
  if (f < 988) return { focus: dist(C.pos, [-5.5, 1.2, -1.2]), cinf: 5 };
  if (f < 1157) return { focus: dist(C.pos, [3.4, 1.2, -1.4]), cinf: 5 };
  return { focus: dist(C.pos, [-1, 1.2, -1]), cinf: 4 };
};

// ---------- world state (hero animation drivers) ----------
export const worldAt = (f) => {
  let cabinLight = 1;
  if (f >= 83) cabinLight = lerp(1, 0.07, smooth(ramp(f, 83, 102)));
  if (f >= 186) cabinLight = lerp(0.07, 1, smooth(ramp(f, 186, 218)));
  if (f >= 469) cabinLight = lerp(1, 0.07, smooth(ramp(f, 469, 494)));
  const shadeHero = f >= 586 ? smooth(ramp(f, 586, 600)) * 0.45 + smooth(ramp(f, 602, 614)) * 0.55 : 0; // sticks mid-slide
  const shadeNb = f >= 600 ? smooth(ramp(f, 600, 642)) : 0;
  const trayK = f >= 630 ? smooth(ramp(f, 630, 654)) : 0;
  const eyeK = f >= 842 ? Math.min(1, Math.floor(ramp(f, 842, 906) * 8) / 8 + ramp(f, 842, 906) * 0.06) : 0;
  return {
    scene: 'plane', night: true, traffic: 0, collapse: 0, banner: 'gone', old: false, braceFall: 0, helmet: null,
    cabinLight, shadeHero, shadeNb, trayK, eyeK: clamp(eyeK),
    exitGlow: f >= 904 ? lerp(0.4, 1, smooth(ramp(f, 904, 950))) : 0.4,
    timerK: f >= 1048 ? ramp(f, 1048, 1135) : 0,
    blockedGlow: f >= 1098 ? smooth(ramp(f, 1098, 1130)) : 0,
    fireK: f >= 1240 ? smooth(ramp(f, 1240, 1339)) : 0,
    cloudPass: f >= 390 && f < 500 ? ramp(f, 390, 500) : 0,
    descend: f >= 403 ? smooth(ramp(f, 403, 470)) : 0,
  };
};

// ---------- cast (same base, told apart by clothes colour + hair/cap only) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const CREW = { jacket: '#274b73', pants: '#1d2c44', boots: '#191f2c', skin: '#f5c9a0', hair: '#241a14', cap: '#c0303a' };
const CREW2 = { jacket: '#274b73', pants: '#1d2c44', boots: '#191f2c', skin: '#c99067', hair: '#1e1714' };
const HERO = { jacket: '#e8b13a', pants: '#2e3448', boots: '#e8e4da', skin: '#ecd0b6', hair: '#3b2a20' };
const NB1 = { jacket: '#7b5ac9', pants: '#37414f', boots: '#4a3426', skin: '#f5c9a0', hair: '#241a14', cap: '#3f7a4a' };
const NB2 = { jacket: '#3f7a7a', pants: '#3b3f52', boots: '#3a3126', skin: '#ffe2c2', hair: '#5a3b2a' };
const BG1 = { jacket: '#8c3b4a', pants: '#3b3f52', boots: '#e8e4da', skin: '#ecd0b6', hair: '#2b211c' };
const BG2 = { jacket: '#3f6fb5', pants: '#2e3448', boots: '#4a3426', skin: '#c99067', hair: '#1e1714', cap: '#e86e78' };
const AISLE = { jacket: '#5d8a3a', pants: '#2a3440', boots: '#20262e', skin: '#f5c9a0', hair: '#241a14' };

// seated passenger staging: seatback behind, tray table in front (folds up)
const drawSeatTray = (p, seatY, trayK, trayCol = '#8d949c') => {
  // seatback behind sitter
  p.poly([[196, seatY + 30], [404, seatY + 30], [396, seatY - 330], [204, seatY - 330]], '#33546e', 5);
  p.poly([[196, seatY + 30], [404, seatY + 30], [400, seatY - 60], [200, seatY - 60]], '#2a465e', 0);
  // seatback stub in front (the seat ahead), tray hinged on it
  const hingeY = seatY - 120;
  p.poly([[212, 1000], [388, 1000], [388, hingeY + 60], [212, hingeY + 60]], '#2a465e', 5);
  const th = lerp(30, 168, trayK); // tray panel height: flat -> stowed tall
  const ty = hingeY + 60 - th;
  p.poly([[228, hingeY + 60], [372, hingeY + 60], [372, ty], [228, ty]], trayCol, 5);
  p.poly([[228, ty], [372, ty], [372, ty + 14], [228, ty + 14]], '#aab6c0', 0);
  if (trayK > 0.85) p.dot(300, ty + 26, 7, '#39424c'); // latch
};
const seated = (T, outfit, o) => (p) => {
  const SEAT = T.seatFor('adult', o.seed);
  const draw = (layers) => T.poseFront(p, outfit, { expr0: o.expr0, look: o.look, blink: o.blink, seed: o.seed, facing: o.facing ?? 1,
    sit: { seatY: SEAT, face: 1 }, layers, headTilt: o.headTilt ?? 0, tilt: o.tilt ?? 0, L: o.L, R: o.R });
  drawSeatTray(p, SEAT, o.trayK ?? 0);
  draw('all');
  draw('front');
};

export const actorsAt = (f, T) => {
  const out = [];
  const tint = '#e8eef7';
  const W = worldAt(f);

  // ---- crew member: aisle (hook) -> walks to panel -> dims -> directs ----
  {
    const walkK = smooth(ramp(f, 400, 462));
    const cx = lerp(-9.2, -12.55, walkK);
    const pressing = f >= 462 && f < 500;
    const directing = f >= 514 && f < 660;
    const expr0 = f >= 127 && f < 186 ? 'stern' : (f >= 988 ? 'stern' : 'smile');
    const arms = pressing
      ? { L: 'hang', R: 'up' }
      : directing
        ? { L: 'point', R: 'up' }
        : f >= 127 && f < 186
          ? { L: 'hip', R: 'wave' }
          : { L: 'hang', R: 'hang' };
    out.push({ key: 'crew' + expr0 + (pressing ? 'pr' : '') + (directing ? 'di' : '') + q(walkK, 2) + (blinkAt(f, 5) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, CREW, { expr0, look: pressing ? -0.5 : 0.3, blink: blinkAt(f, 5), seed: 5, facing: pressing ? -1 : 1, headTilt: pressing ? 4 : 0, ...arms }),
      x: cx, y: 0, z: pressing || walkK > 0.5 ? -0.85 : 0.15, s: 0.95, tint, order: 3, ground: 0.02 });
  }

  // ---- hero passenger (window seat, x=-5.5) ----
  {
    const dozing = f < 89;
    const wakeK = smooth(ramp(f, 89, 115));
    const shadeReach = f >= 580 && f < 640;
    const trayReach = f >= 624 && f < 680;
    const annoyed = f >= 726 && f < 790;
    const fireLook = f >= 1330;
    const expr0 = dozing ? 'dazed' : f < 186 ? 'shock' : f < 469 ? 'smile' : annoyed ? 'stern' : f >= 988 && f < 1157 ? 'nervous' : fireLook ? 'shock' : f >= 1157 ? 'relief' : 'neutral';
    const L = shadeReach ? { kind: 'reach', t: [150, 330 - W.shadeHero * 60] } : fireLook ? 'temple' : 'lap';
    const R = trayReach ? { kind: 'reach', t: [372, 560 - W.trayK * 120] } : dozing ? 'lap' : f >= 200 && f < 460 ? { kind: 'hold', prop: 'book', s: 1.7 } : 'rest';
    out.push({ key: 'hero' + expr0 + (dozing ? 'z' : '') + q(W.shadeHero, 2) + q(W.trayK, 2) + (blinkAt(f, 7) > 0 ? 'b' : ''),
      draw: seated(T, HERO, { seed: 7, expr0, look: shadeReach ? -0.6 : fireLook ? -0.7 : 0.15, blink: dozing ? 1 : blinkAt(f, 7),
        headTilt: dozing ? 14 : annoyed ? -6 : fireLook ? -8 : 0, tilt: annoyed ? -3 : 0, L, R, trayK: W.trayK }),
      x: -5.5, y: 0, z: -1.02, s: 0.8, tint, order: 3, ground: 0.02 });
  }

  // ---- neighbours (copy shade/tray a beat later) ----
  {
    const annoyed = f >= 726 && f < 790;
    const shadeReach = f >= 600 && f < 650;
    out.push({ key: 'nb1' + (annoyed ? 'a' : '') + q(W.shadeNb, 2) + q(W.trayK, 2) + (blinkAt(f, 11) > 0 ? 'b' : ''),
      draw: seated(T, NB1, { seed: 11, expr0: annoyed ? 'stern' : f < 469 ? 'smile' : 'neutral', look: shadeReach ? -0.5 : 0.2, blink: blinkAt(f, 11),
        headTilt: annoyed ? 5 : 0, L: shadeReach ? { kind: 'reach', t: [160, 330 - W.shadeNb * 55] } : 'lap', R: 'rest', trayK: W.trayK }),
      x: -6.65, y: 0, z: -1.02, s: 0.78, tint, order: 2, ground: 0.02 });
    out.push({ key: 'nb2' + (annoyed ? 'a' : '') + q(W.trayK, 2) + (blinkAt(f, 12) > 0 ? 'b' : ''),
      draw: seated(T, NB2, { seed: 12, expr0: annoyed ? 'pained' : f < 469 ? 'smile' : 'neutral', look: 0.3, blink: blinkAt(f, 12),
        headTilt: annoyed ? -7 : 2, L: 'cross', R: 'cross', trayK: W.trayK }),
      x: -4.35, y: 0, z: -1.02, s: 0.78, tint, order: 2, ground: 0.02 });
  }

  // ---- background seated passengers (cabin always alive) ----
  {
    const bob = Math.sin(f * 0.05) * 2;
    out.push({ key: 'bg1' + (blinkAt(f, 21) > 0 ? 'b' : ''),
      draw: seated(T, BG1, { seed: 21, expr0: f < 469 ? 'smile' : 'neutral', look: 0.2, blink: blinkAt(f, 21), headTilt: 6, L: { kind: 'hold', prop: 'book', s: 1.6 }, R: 'rest', trayK: W.trayK }),
      x: -9.6, y: 0, z: -1.02, s: 0.74, tint, order: 1, ground: 0.02 });
    out.push({ key: 'bg2' + (blinkAt(f, 22) > 0 ? 'b' : ''),
      draw: seated(T, BG2, { seed: 22, expr0: f >= 988 ? 'nervous' : 'neutral', look: f >= 988 ? 0.5 : -0.2, blink: blinkAt(f, 22), headTilt: bob, L: 'lap', R: 'lap', trayK: W.trayK }),
      x: -1.6, y: 0, z: -1.02, s: 0.74, tint, order: 1, ground: 0.02 });
  }

  // ---- exit crew + aisle passenger (evacuation beat) ----
  if (f >= 960) {
    out.push({ key: 'crew2' + (blinkAt(f, 31) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, CREW2, { expr0: 'stern', look: -0.4, blink: blinkAt(f, 31), seed: 31, facing: -1, L: 'point', R: 'up', tilt: -3 }),
      x: 3.3, y: 0, z: -0.55, s: 0.92, tint, order: 3, ground: 0.02 });
    const moveK = smooth(ramp(f, 1030, 1120));
    out.push({ key: 'aisle' + q(moveK, 2) + (blinkAt(f, 32) > 0 ? 'b' : ''),
      draw: (p) => T.poseFront(p, AISLE, { expr0: 'nervous', look: 0.5, blink: blinkAt(f, 32), seed: 32, facing: 1, headTilt: 4, tilt: 5 * moveK, L: 'hang', R: 'hang' }),
      x: lerp(0.6, 1.9, moveK), y: 0, z: 0.25, s: 0.9, tint, order: 3, ground: 0.02 });
  }
  return out;
};

// ---------- 2D effects ----------
const drawEye = (p, k) => {
  p.poly([[70, 330], [530, 330], [530, 640], [70, 640]], '#16202e', 6); // screen panel
  p.ell(300, 460, 150, 82, '#f4f6fa', 7);                                // eye white
  p.ell(300, 460, 62, 62, '#3f6fb5', 5);                                 // iris
  p.ell(300, 460, 14 + k * 30, 14 + k * 30, '#10141c', 0);               // pupil dilates
  p.dot(322, 438, 9, '#ffffff');
  p.poly([[110, 700], [490, 700], [490, 736], [110, 736]], '#2c3a48', 4); // bar track
  if (k > 0.01) p.poly([[114, 704], [114 + 372 * k, 704], [114 + 372 * k, 732], [114, 732]], '#ffd23c', 0);
  for (let i = 0; i <= 4; i++) p.stroke([[110 + i * 95, 748], [110 + i * 95, 768]], 5, '#8d949c');
};
const drawTimer = (p, k) => {
  p.poly([[150, 300], [450, 300], [450, 640], [150, 640]], '#16202e', 6);
  p.ell(300, 470, 120, 120, '#2c3a48', 6);
  const a0 = -Math.PI / 2, a1 = a0 + k * Math.PI * 2;
  const pts = [[300, 470]];
  for (let i = 0; i <= 24; i++) { const a = a0 + (a1 - a0) * i / 24; pts.push([300 + Math.cos(a) * 108, 470 + Math.sin(a) * 108]); }
  if (k > 0.01) p.poly(pts, '#e8321e', 0);
  p.dot(300, 470, 12, '#f4f6fa');
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; p.stroke([[300 + Math.cos(a) * 128, 470 + Math.sin(a) * 128], [300 + Math.cos(a) * 142, 470 + Math.sin(a) * 142]], 6, '#8d949c'); }
};
export const fxAt = (f, T) => {
  const out = [];
  const W = worldAt(f);
  if (f < 100) { // zzz over dozing hero
    const ph = (f % 60) / 60;
    out.push({ key: 'zzz' + q(ph, 2), draw: (p) => { p.stroke([[260, 420], [340, 420], [260, 500], [340, 500]], 16, '#cfe4ff'); },
      x: -5.15, y: 1.85 + ph * 0.5, z: -0.7, s: 0.07 + ph * 0.03, blob: false, shadow: false, alpha: 0.9 - ph * 0.4, order: 6 });
  }
  if (f >= 785 && f < 1180) { // eye-adaptation station screen
    out.push({ key: 'eye' + q(W.eyeK, 3), draw: (p) => drawEye(p, W.eyeK),
      x: -5.5, y: 1.18, z: -0.35, s: 0.44, blob: false, shadow: false, alpha: 1, order: 5 });
  }
  if (f >= 988 && f < 1240) { // 90-second timer
    out.push({ key: 'timer' + q(W.timerK, 3), draw: (p) => drawTimer(p, W.timerK),
      x: 4.9, y: 0.8, z: -0.4, s: 0.8, blob: false, shadow: false, alpha: 1, order: 5 });
  }
  if (f >= 390 && f < 510) { // cloud wisps sliding past the windows
    for (let i = 0; i < 3; i++) {
      const ph = ((f + i * 22) % 66) / 66;
      out.push({ key: 'cloud' + i + q(ph, 2), draw: (p) => { p.ell(300, 500, 190, 60, '#dfe9f4', 0); p.ell(230, 470, 90, 44, '#eef4fb', 0); p.ell(380, 478, 100, 40, '#eef4fb', 0); },
        x: -14 + ph * 26, y: 1.5 + i * 0.35, z: -2.6, s: 0.5, blob: false, shadow: false, alpha: 0.55, order: 4 });
    }
  }
  if (W.fireK > 0.02) { // flame glow cards outside the blocked exit
    for (let i = 0; i < 3; i++) {
      const ph = ((f * 2 + i * 5) % 14) / 14;
      out.push({ key: 'flame' + i + q(ph, 2), draw: (p) => { p.poly([[300, 330], [352, 520], [326, 640], [274, 640], [248, 520]], i % 2 ? '#ff9a3c' : '#ffd23c', 0); },
        x: 7.5 + (i - 1) * 0.45, y: 0.35 + ph * 0.25, z: -1.5, s: 0.32 * W.fireK, blob: false, shadow: false, alpha: 0.9 * W.fireK, order: 5 });
    }
  }
  return out;
};
