// Button million short: ONE continuous residential street, NO cuts. 47.592 s, 30 fps, TOTAL 1428, 148 words.
// Layout per REFERENCE_RESEARCH.md: House A room x=0, distant house x=42, House B room x=64; street along X.
// Camera travels the street; arrivals land on spoken words (frames from work/words.json).
export const FPS = 30, TOTAL = 1428, DECK = 0;
export const SHOTS = [{ id: 'street', a: 0, b: 1427, light: 'day' }];
export const shotAt = (f) => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// ---------- light worlds: late-day street -> warm lamp night -> opening light in House B ----------
const DAY = { az: 125, el: 42, sky: '#d8efff', ground: '#9cc873', hemi: 1.25, sun: '#fff3d6', sunI: 3.2, fog: '#e3f2fb', fogNear: 60, fogFar: 420, skyTop: '#4a97e6', skyHor: '#eef8ff', sat: 1.22, vig: 0.06, lift: '#161310', shadowExt: 40, lamp: 0, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff' };
const NIGHT = { az: 125, el: 42, sky: '#5a6ea8', ground: '#4a5a48', hemi: 0.85, sun: '#a8bde8', sunI: 0.7, fog: '#7a8fc0', fogNear: 40, fogFar: 380, skyTop: '#2c3e6e', skyHor: '#8fa8d8', sat: 1.05, vig: 0.18, lift: '#100e14', shadowExt: 40, lamp: 1, waterDeep: '#1f5f7a', waterShal: '#4fa8bf', glint: '#e9f6ff' };
const hexL = (a, b, t) => { const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, '0')).join(''); };
const blendL = (a, b, t) => { const o = {}; for (const k in a) o[k] = typeof a[k] === 'string' && a[k][0] === '#' ? hexL(a[k], b[k], t) : lerp(a[k], b[k], t); return o; };
export const LIGHTS = { day: DAY, night: NIGHT };
export const lightFor = (S, f) => {
  const toNight = smooth(ramp(f, 655, 700)), toDay = smooth(ramp(f, 1290, 1360));
  return blendL(blendL(DAY, NIGHT, toNight), DAY, toDay);
};

// ---------- camera: one path, travel legs rise, arrivals settle on words ----------
const CAMK = [
  { f: 0, pos: [0, 1.95, 5.8], look: [0.2, 1.05, -1.8], fov: 47 },
  { f: 61, pos: [0, 1.8, 4.4], look: [0.05, 1.0, -1.8], fov: 46 },
  { f: 96, pos: [0.1, 1.5, 2.7], look: [0.1, 1.0, -1.75], fov: 46 },
  { f: 190, pos: [0.2, 1.65, 3.2], look: [0, 1.05, -1.8], fov: 46 },
  { f: 237, pos: [8, 3.4, 7.5], look: [20, 1.2, 2], fov: 50 },
  { f: 293, pos: [38.5, 2.4, 6.2], look: [42, 1.7, -1.5], fov: 46 },
  { f: 386, pos: [40.5, 2.0, 5.4], look: [42, 1.65, -1.2], fov: 44 },
  { f: 426, pos: [18, 3.4, 7.5], look: [6, 1.2, 1], fov: 50 },
  { f: 451, pos: [0, 1.75, 3.6], look: [0, 1.05, -1.8], fov: 46 },
  { f: 514, pos: [0.4, 1.7, 3.4], look: [0.4, 1.05, -1.6], fov: 46 },
  { f: 579, pos: [1.0, 1.75, 4.4], look: [1.7, 1.1, -0.6], fov: 47 },
  { f: 628, pos: [1.5, 1.7, 4.8], look: [1.9, 1.05, 0], fov: 47 },
  { f: 649, pos: [-2.2, 1.6, 13.4], look: [-0.3, 0.9, 7.9], fov: 47 },
  { f: 690, pos: [-2, 2.8, 8.5], look: [0, 1.2, -1], fov: 49 },
  { f: 735, pos: [0.1, 1.65, 3.0], look: [0, 1.02, -1.8], fov: 45 },
  { f: 907, pos: [0.1, 1.7, 2.6], look: [0.2, 1.15, -1.9], fov: 45 },
  { f: 939, pos: [-0.35, 1.45, 1.1], look: [0.35, 1.02, -1.95], fov: 43 },
  { f: 985, pos: [-0.35, 1.45, 1.1], look: [0.35, 1.02, -1.95], fov: 43 },
  { f: 1000, pos: [0.6, 1.6, 2.2], look: [1.2, 1.0, -1.2], fov: 45 },
  { f: 1040, pos: [2.9, 1.55, 3.8], look: [2.2, 0.75, 0.5], fov: 46 },
  { f: 1075, pos: [2.9, 1.55, 3.8], look: [2.2, 0.75, 0.5], fov: 46 },
  { f: 1130, pos: [0.4, 1.75, 4.2], look: [0.3, 1.05, -1.7], fov: 46 },
  { f: 1188, pos: [1.4, 1.7, 4.4], look: [2.0, 1.1, -0.2], fov: 46 },
  { f: 1259, pos: [2.5, 1.6, 3.6], look: [2.8, 1.2, 0.2], fov: 45 },
  { f: 1317, pos: [30, 3.2, 8.2], look: [52, 1.2, 1], fov: 50 },
  { f: 1343, pos: [57, 2.4, 6.8], look: [64, 1.05, -1.8], fov: 48 },
  { f: 1360, pos: [64, 1.95, 5.8], look: [64.2, 1.05, -1.8], fov: 47 },
  { f: 1427, pos: [64, 1.95, 5.8], look: [64.2, 1.05, -1.8], fov: 47 },
];
export const camAt = (f) => {
  let c;
  if (f <= CAMK[0].f) c = { pos: [...CAMK[0].pos], look: [...CAMK[0].look], fov: CAMK[0].fov };
  else if (f >= CAMK[CAMK.length - 1].f) { const L = CAMK[CAMK.length - 1]; c = { pos: [...L.pos], look: [...L.look], fov: L.fov }; }
  else for (let i = 0; i < CAMK.length - 1; i++) if (f >= CAMK[i].f && f <= CAMK[i + 1].f) {
    const t = smooth((f - CAMK[i].f) / (CAMK[i + 1].f - CAMK[i].f)), a = CAMK[i], b = CAMK[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t) };
  }
  c.roll = 0; c.flash = 0; c.shadowAt = [...c.look];
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => { const c = camAt(f); return { focus: dist(c.pos, c.look), cinf: 0 }; };
export const PHASE = (f) => f / 30;

// ---------- hand geometry (mirrors toon.js modernFront design space) ----------
const HAND = { hang: [105, 660], carry: [40, 616], press: [31, 480], hover: [36, 443], pinch: [27, 558], palmout: [296, 478], hood: [45, 547], wipe: [35, 257], ask: [277, 512], suit: [36, 633], table: [55, 640], point: [244, 434], chest: [9, 547], shrug: [211, 389], up: [44, 150], wheel: [55, 607], belly: [22, 591], cover: [65, 429] };
const handWorld = (f, pos, pose, side, off = [0, 0], s = 1) => {
  const pz = pos.length === 2 ? pos[1] : pos[2];
  const c = camAt(f), yaw = Math.atan2(c.pos[0] - pos[0], c.pos[2] - pz);
  const [hx, hy] = HAND[pose] || HAND.hang;
  const dx = (side * hx + off[0]) * 0.00225 * s, dy = (975 - (hy + off[1])) * 0.00225 * s;
  return [pos[0] + Math.cos(yaw) * dx, dy, pz - Math.sin(yaw) * dx];
};

// ---------- character position tracks ----------
const track = (keys, f) => {
  if (f <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 0; i < keys.length - 1; i++) if (f >= keys[i][0] && f <= keys[i + 1][0]) {
    const t = smooth((f - keys[i][0]) / Math.max(1, keys[i + 1][0] - keys[i][0]));
    return [lerp(keys[i][1], keys[i + 1][1], t), lerp(keys[i][2], keys[i + 1][2], t)];
  }
  const L = keys[keys.length - 1]; return [L[1], L[2]];
};
const moving = (keys, f) => { const a = track(keys, f), b = track(keys, f + 3); return Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.02 ? 1 : 0; };

const P_POS = [[0, -1.05, -1.75], [190, -1.05, -1.75], [451, -0.75, -1.7], [500, -0.55, -1.55], [514, -0.3, -1.2], [545, 0.5, -0.7], [598, 1.2, -0.5], [628, 1.25, -0.45], [640, -0.2, 5.2], [649, -0.35, 8.75], [680, -0.35, 8.75], [700, 0.21, -1.8], [1000, 0.21, -1.8], [1020, 1.9, 0.2], [1040, 2.25, 0.9], [1075, 2.25, 0.9], [1095, 1.2, -0.9], [1130, 0.2, -1.0], [1160, 1.6, -0.5], [1228, 2.3, 0.3], [1427, 2.3, 0.3]];
const S_POS = [[0, 1.5, -1.05], [20, 0.28, -1.75], [540, 0.28, -1.75], [565, 1.5, -1.1], [590, 1.95, -0.55], [612, 3.6, 1.6], [640, 6.5, 3.5], [1000, 6.5, 3.5], [1040, 3.4, 1.2], [1070, 2.35, -0.55], [1095, 1.0, -1.4], [1119, 0.28, -1.75], [1155, 1.6, -0.9], [1188, 2.7, 0.5], [1259, 3.3, 0.7], [1317, 34, 3.2], [1340, 63.2, -1.2], [1343, 64.28, -1.75], [1427, 64.28, -1.75]];
const L_POS = [[0, 8, 3.2], [590, 8, 3.2], [605, 2.15, 0.35], [640, 2.15, 0.35], [665, 9, 3.4], [1427, 9, 3.4]];
const B_POS = [[0, 62.95, -1.75], [1427, 62.95, -1.75]];
const D_POS = [[0, 41.7, -1.4], [300, 41.9, -1.4], [386, 41.9, -1.4], [1427, 41.9, -1.4]];

// hand offset beats (design px): set-down lowers hands, hood lift raises, suitcase reach lowers
const sOff = (f) => {
  let dy = 0;
  if (f >= 40 && f < 70) dy = 27 * smooth(ramp(f, 40, 59)) * (1 - smooth(ramp(f, 64, 72)));
  if (f >= 1320 && f < 1360) dy = 27 * smooth(ramp(f, 1320, 1343)) * (1 - smooth(ramp(f, 1348, 1358)));
  return [0, dy];
};
const pOffR = (f) => {
  let dy = 0;
  if (f >= 955 && f < 990) dy += -9 * smooth(ramp(f, 960, 972)) * (1 - smooth(ramp(f, 976, 986)));
  if (f >= 643 && f < 695) dy = -80 * smooth(ramp(f, 649, 668)) * (1 - smooth(ramp(f, 676, 692)));
  if (f >= 1030 && f < 1075) dy = 185 * smooth(ramp(f, 1035, 1040)) * (1 - smooth(ramp(f, 1044, 1052)));
  return [0, dy];
};
const pOffL = (f) => {
  let dy = 0;
  if (f >= 643 && f < 695) dy = -80 * smooth(ramp(f, 649, 668)) * (1 - smooth(ramp(f, 676, 692)));
  return [0, dy];
};

// ---- fix pass (2026-12-02): scoped protagonist offsets + overlay-hand tracks ----
// Offsets ramp inside their fix ranges only, so boundary frames render unchanged.
const seg = (f, a, b, c, d) => smooth(ramp(f, a, b)) * (1 - smooth(ramp(f, c, d)));
const pFixOff = (f) => {
  const suit = seg(f, 1030, 1040, 1072, 1082); // step back-left: feet plant behind the suitcase
  const aside = seg(f, 1108, 1119, 1170, 1180); // step aside: box lift unoccluded
  return [-0.38 * suit + 0.9 * aside, -0.5 * suit];
};
const boxAt = (f) => {
  if (f < 59) { const h = handWorld(f, track(S_POS, f), 'carry', 1, sOff(f)); return [h[0] - 0.09, h[1] + 0.11, h[2]]; }
  if (f < 1119) return [0.28, 0.86, -1.75];
  if (f < 1343) { const h = handWorld(f, track(S_POS, f), 'carry', 1, sOff(f)); return [h[0] - 0.09, h[1] + 0.11, h[2]]; }
  return [64.28, 0.86, -1.75];
};
const liftAt = (f) => smooth(ramp(f, 1044, 1052)) * 0.12 * (1 - smooth(ramp(f, 1056, 1064)));
const dropAt = (f) => (f >= 1028 ? 0.3 * (1 - smooth(ramp(f, 1028, 1033))) : 0);

// ---------- world state (props, mechanisms) ----------
export const worldAt = (f) => {
  const W = {};
  const sPos = track(S_POS, f), pPos = track(P_POS, f), lPos = track(L_POS, f);
  // box: carried by S hands -> rests table A -> carried -> rests table B
  if (f < 59) { const h = handWorld(f, sPos, 'carry', 1, sOff(f)); W.box = [h[0] - 0.09, h[1] + 0.11, h[2]]; W.boxHeld = 1; }
  else if (f < 1119) { W.box = [0.28, 0.86, -1.75]; W.boxHeld = 0; }
  else if (f < 1343) { const h = handWorld(f, sPos, 'carry', 1, sOff(f)); W.box = [h[0] - 0.09, h[1] + 0.11, h[2]]; W.boxHeld = 1; }
  else { W.box = [64.28, 0.86, -1.75]; W.boxHeld = 0; }
  W.boxContact = (f >= 57 && f <= 66) || (f >= 1341 && f <= 1350) ? 1 : 0;
  // button press travel + glow
  W.btn = (f >= 972 && f <= 976) ? 1 : 0;
  W.btnGlow = 0.35 + 0.2 * Math.sin(f * 0.11) + (f >= 672 ? 0.35 : 0) + ((f >= 972 && f <= 990) ? 1.2 * (1 - ramp(f, 972, 990)) : 0);
  // door A swing (hinge arc): exits/entries
  const doorSeg = (a, b, c, d) => smooth(ramp(f, a, b)) * (1 - smooth(ramp(f, c, d)));
  W.door = Math.max(doorSeg(590, 612, 618, 630), doorSeg(1068, 1090, 1096, 1108), doorSeg(1152, 1172, 1180, 1192));
  // rent paper: L hand -> P hand f610 -> porch step after f660
  if (f < 598) W.paper = null;
  else if (f < 610) { const h = handWorld(f, lPos, 'pinch', -1); W.paper = [h[0], h[1] - 0.1, h[2]]; }
  else if (f < 660) { const hp = handWorld(f, pPos, 'pinch', 1); const hl = handWorld(f, lPos, 'pinch', -1); const tt = smooth(ramp(f, 610, 616)); W.paper = [lerp(hl[0], hp[0], tt), lerp(hl[1], hp[1], tt) - 0.1, lerp(hl[2], hp[2], tt)]; }
  else W.paper = [2.0, 0.17, 0.9];
  W.paperFlutter = (f >= 610 && f <= 622) ? Math.sin((f - 610) * 1.4) * 0.25 : 0;
  // car hood + steam
  W.hood = smooth(ramp(f, 649, 668)) * (1 - 0.12 * Math.sin(clamp((f - 656) / 6) * Math.PI));
  W.steam = ramp(f, 656, 664);
  // clock: sweep during night, hour hand lands on 3 at f907
  W.clockMin = ramp(f, 672, 920) * Math.PI * 4 + Math.max(0, f - 920) * 0.004;
  W.clockHour = (2.2 + 0.8 * smooth(ramp(f, 672, 907))) / 12 * Math.PI * 2;
  // suitcase: appears f1028, lid opens f1048-1062
  W.suit = f >= 1028 ? 1 : 0;
  W.suitDrop = f >= 1028 ? 0.3 * (1 - smooth(ramp(f, 1028, 1033))) : 0;
  W.suitLift = smooth(ramp(f, 1044, 1052)) * 0.12 * (1 - smooth(ramp(f, 1056, 1064)));
  W.lid = smooth(ramp(f, 1048, 1062));
  // distant window: silhouette falls f386, light out at press f973
  W.distFall = smooth(ramp(f, 386, 399));
  W.distLight = f >= 973 ? 0 : (f >= 386 && f <= 399 ? 0.55 : 1);
  W.lamp = lightFor(null, f).lamp;
  W.sunZ = camAt(f).look[2] - 160;
  // ---- fix pass: overlay acting hands (skill__2 §11.1) ----
  const pFo = pFixOff(f), pF = [pPos[0] + pFo[0], pPos[1] + pFo[1]];
  W.ov = { press: null, suitR: null, suitL: null, boxR: null, boxL: null };
  if (f >= 933 && f <= 996) {
    const dome = [0.28, 1.045, -1.72], hover = [0.31, 1.2, -1.72], start = [0.36, 1.14, -1.7], tableEnd = [0.5, 0.82, -1.6];
    let tip;
    if (f < 939) tip = lerp3(start, hover, smooth(ramp(f, 933, 939)));
    else if (f < 972) tip = lerp3(hover, dome, smooth(ramp(f, 939, 972)));
    else if (f <= 976) tip = dome;
    else if (f < 984) tip = lerp3(dome, hover, smooth(ramp(f, 976, 984)));
    else tip = lerp3(hover, tableEnd, smooth(ramp(f, 984, 996)));
    W.ov.press = { tip, elbow: [0.58, 1.13, -1.66], shoulder: [pF[0] + 0.21, 1.3, pF[1] + 0.08], patch: (f >= 972 && f <= 980) ? dome : null, kind: 'press' };
  }
  if (f >= 1030 && f <= 1082) {
    const syLag = 0.15 + dropAt(f - 1) + liftAt(f - 1);
    const handle = [2.2, syLag + 0.19, 1.29];
    const la = -W.lid * 1.9, ey = 0.1 * Math.cos(la) - 0.4 * Math.sin(la), ez = 0.1 * Math.sin(la) + 0.4 * Math.cos(la);
    const lidEdge = [2.2, syLag + 0.13 + ey, 0.85 + ez];
    const startR = [2.1, 0.74, 0.62], hangR = [2.06, 0.62, 0.55];
    let tipR;
    if (f < 1040) tipR = lerp3(startR, handle, smooth(ramp(f, 1035, 1040)));
    else if (f < 1048) tipR = handle;
    else if (f <= 1062) tipR = lerp3(handle, lidEdge, W.lid);
    else if (f < 1070) tipR = lerp3(lidEdge, hangR, smooth(ramp(f, 1062, 1070)));
    else tipR = hangR;
    const cradle = [1.96, syLag + 0.07, 1.26], startL = [1.74, 0.72, 0.6], hangL = [1.72, 0.6, 0.53];
    let tipL;
    if (f < 1043) tipL = lerp3(startL, cradle, smooth(ramp(f, 1038, 1043)));
    else if (f <= 1062) tipL = cradle;
    else if (f < 1070) tipL = lerp3(cradle, hangL, smooth(ramp(f, 1062, 1070)));
    else tipL = hangL;
    W.ov.suitR = { tip: tipR, elbow: [2.3, 0.86, 0.95], shoulder: [pF[0] + 0.19, 1.26, pF[1] + 0.08], patch: (f >= 1040 && f <= 1062) ? handle : null, kind: 'wrap' };
    W.ov.suitL = { tip: tipL, elbow: [1.7, 0.84, 0.95], shoulder: [pF[0] - 0.19, 1.26, pF[1] + 0.08], patch: (f >= 1043 && f <= 1062) ? cradle : null, kind: 'cradle' };
  }
  if (f >= 1113 && f <= 1180) {
    const lb = boxAt(f - 1);
    const tR = [lb[0] + 0.15, lb[1] - 0.13, lb[2] + 0.17], tL = [lb[0] - 0.15, lb[1] - 0.13, lb[2] + 0.17];
    const sR = [sPos[0] + 0.3, 0.8, sPos[1] + 0.12], sL = [sPos[0] - 0.3, 0.8, sPos[1] + 0.12];
    const cR = [sPos[0] + 0.22, 0.98, sPos[1] + 0.12], cL = [sPos[0] - 0.22, 0.98, sPos[1] + 0.12];
    let tipR = f < 1119 ? lerp3(sR, tR, smooth(ramp(f, 1113, 1119))) : tR;
    let tipL = f < 1121 ? lerp3(sL, tL, smooth(ramp(f, 1115, 1121))) : tL;
    if (f >= 1170) { const k = smooth(ramp(f, 1170, 1180)); tipR = lerp3(tipR, cR, k); tipL = lerp3(tipL, cL, k); }
    W.ov.boxR = { tip: tipR, elbow: [sPos[0] + 0.42, 1.02, sPos[1] + 0.05], shoulder: [sPos[0] + 0.2, 1.3, sPos[1] + 0.08], patch: (f >= 1119 && f <= 1170) ? tR : null, kind: 'palm' };
    W.ov.boxL = { tip: tipL, elbow: [sPos[0] - 0.42, 1.02, sPos[1] + 0.05], shoulder: [sPos[0] - 0.2, 1.3, sPos[1] + 0.08], patch: (f >= 1121 && f <= 1170) ? tL : null, kind: 'palm' };
  }
  return W;
};

const blinkAt = (f, seed, suppress = null) => {
  if (suppress && f >= suppress[0] && f <= suppress[1]) return 0;
  const per = 84 + (seed * 17) % 51, ph = (f + seed * 13) % per;
  return ph < 2 ? 0.5 : ph < 4 ? 1 : 0;
};
const R = (T, who, o, pos, extra = {}) => { const p3 = pos.length === 2 ? [pos[0], 0, pos[1]] : pos; return { key: who + JSON.stringify(o), draw: (p) => T.modernFront(p, who, o), x: p3[0], y: p3[1] ?? 0, z: p3[2], ground: 0, blob: true, shadow: true, ...extra }; };
const bob = (f, a = 0.012) => q(a * Math.sin(f * 0.14), 3);
const CS = 1.0;

export const actorsAt = (f, T) => {
  const out = [];
  const pTr = track(P_POS, f), pFo = pFixOff(f);
  const pPos = [pTr[0] + pFo[0], pTr[1] + pFo[1]], sPos = track(S_POS, f), lPos = track(L_POS, f), bPos = track(B_POS, f), dPos = track(D_POS, f);
  const pWalk = moving(P_POS, f), sWalk = moving(S_POS, f), lWalk = moving(L_POS, f);
  // ---- protagonist ----
  let P = { expr: 'curious', look: 0.6, facing: 1, headTilt: 4, L: 'hang', R: 'hang' };
  if (f < 61) P = { expr: f >= 57 ? 'surprise' : 'curious', look: 0.6, facing: 1, headTilt: 4 };
  else if (f < 117) P = { expr: 'squint', look: 0.5, facing: 1, headTilt: 6, stoop: 0.25 };
  else if (f < 208) P = { expr: f >= 160 ? 'surprise' : 'squint', look: f >= 164 ? 0.7 : 0.4, facing: 1, headTilt: 4 };
  else if (f < 426) P = { expr: 'worried', look: 0.5, facing: 1, headTilt: 5 };
  else if (f < 465) P = { expr: 'curious', look: 0, facing: 0, headTilt: 5, R: 'ask' };
  else if (f < 500) P = { expr: 'strain', look: 0.3, facing: 1, headTilt: 7, stoop: 0.3, R: 'hover' };
  else if (f < 545) P = { expr: 'relief', look: 0.5, facing: 1, headTilt: 3 };
  else if (f < 598) P = { expr: 'stern', look: 0.7, facing: 1, headTilt: 2, R: 'palmout', tilt: -2 };
  else if (f < 640) P = { expr: f >= 610 ? 'worried' : 'attentive', look: 0.4, facing: 1, headTilt: 8, R: f >= 606 ? 'pinch' : 'hang', stoop: f >= 617 ? 0.35 : 0.1 };
  else if (f < 672) P = { expr: f >= 656 ? 'shock' : 'strain', look: -0.2, facing: -1, headTilt: 8, L: 'hood', R: f >= 662 ? 'wipe' : 'hood', stoop: 0.3 };
  else if (f < 735) P = { expr: 'strain', look: 0.2, facing: 0, headTilt: 9, stoop: 0.45, L: 'table', R: 'table' };
  else if (f < 772) P = { expr: 'worried', look: 0.2, facing: 0, headTilt: 9, stoop: 0.45, L: 'table', R: f >= 753 ? 'table' : 'hover' };
  else if (f < 849) P = { expr: 'squint', look: f >= 801 ? -0.3 : 0.2, facing: 0, headTilt: 8, stoop: 0.4, L: 'table', R: 'table' };
  else if (f < 902) P = { expr: f >= 867 && f < 880 ? 'realization' : 'strain', look: 0.2, facing: 0, headTilt: 9, stoop: 0.45, L: 'table', R: f >= 875 ? 'table' : 'hover' };
  else if (f < 933) P = { expr: 'surprise', look: -0.4, facing: -1, headTilt: 3, stoop: 0.2, L: 'table', R: 'table' };
  else if (f < 1000) P = { expr: f >= 980 ? 'relief' : 'strain', look: f >= 980 ? 0.5 : 0.2, facing: f >= 980 ? 1 : 0, headTilt: 8, stoop: 0.45, L: 'table', R: f >= 976 ? 'table' : 'press' };
  else if (f < 1040) P = { expr: 'attentive', look: 0.4, facing: 1, headTilt: 6, R: 'suit', stoop: 0.3 };
  else if (f < 1080) P = { expr: f >= 1064 ? 'worried' : 'delighted', look: f >= 1064 ? 0.6 : 0.2, facing: 1, headTilt: 6, L: 'suit', R: 'suit', stoop: 0.45 };
  else if (f < 1155) P = { expr: 'worried', look: 0.6, facing: 1, headTilt: 4 };
  else if (f < 1252) P = { expr: 'curious', look: 0.6, facing: 1, headTilt: 6, R: 'ask' };
  else P = { expr: 'worried', look: 0.5, facing: 1, headTilt: 5 };
  if (f >= 933 && f <= 996) P.R = 'hide';
  if (f >= 1030 && f <= 1082) { P.L = 'hide'; P.R = 'hide'; }
  out.push(R(T, 'hero', { seed: 5, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 5, [672, 735]), bob: bob(f), walk: pWalk, phase: f / 18, hR: pOffR(f), hL: pOffL(f), ...P }, pPos, { s: CS }));
  // ---- stranger ----
  let S = { expr: 'smug', look: -0.5, facing: -1, headTilt: 3, L: 'carry', R: 'carry' };
  if (f < 64) S = { expr: 'smug', look: -0.4, facing: -1, headTilt: 5, L: 'carry', R: 'carry', stoop: 0.2 };
  else if (f < 117) S = { expr: 'smug', look: -0.5, facing: -1, headTilt: 4, R: 'point' };
  else if (f < 190) S = { expr: 'smug', look: -0.5, facing: -1, headTilt: 4, R: f >= 128 && f < 145 ? 'hover' : 'point' };
  else if (f < 545) S = { expr: 'attentive', look: -0.5, facing: -1, headTilt: 3 };
  else if (f < 598) S = { expr: 'squint', look: -0.6, facing: -1, headTilt: 3, R: f >= 586 ? 'pinch' : 'hang' };
  else if (f < 1069) S = { expr: 'attentive', look: -0.3, facing: -1, headTilt: 3 };
  else if (f < 1119) S = { expr: 'smug', look: -0.5, facing: -1, headTilt: 4 };
  else if (f < 1252) S = { expr: 'smug', look: -0.5, facing: -1, headTilt: 4, L: 'carry', R: 'carry', stoop: 0.15 };
  else if (f < 1285) S = { expr: 'smug', look: -0.6, facing: -1, headTilt: 6, L: 'carry', R: 'carry' };
  else if (f < 1348) S = { expr: 'attentive', look: 0.4, facing: 1, headTilt: 4, L: 'carry', R: 'carry', stoop: 0.15 };
  else S = { expr: 'smug', look: -0.5, facing: -1, headTilt: 4, R: 'point' };
  if (f >= 1113 && f <= 1180) { S.L = 'hide'; S.R = 'hide'; }
  if (f < 640 || f >= 1000) out.push(R(T, 'stranger', { seed: 9, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 9), bob: bob(f + 7), walk: sWalk, phase: f / 18 + 0.4, hR: sOff(f), hL: sOff(f), ...S }, sPos, { s: CS }));
  // ---- landlord (rent beat only) ----
  if (f >= 590 && f < 670) out.push(R(T, 'landlord', { seed: 13, expr: f >= 617 ? 'stern' : 'attentive', look: -0.5, facing: -1, headTilt: 4, L: f < 612 ? 'pinch' : 'hang', R: 'hang', blink: blinkAt(f, 13), bob: bob(f + 3), walk: lWalk, phase: f / 18 }, lPos, { s: CS * 0.97 }));
  // ---- House B resident (loop-back) ----
  let B = { expr: 'curious', look: 0.6, facing: 1, headTilt: 4 };
  if (f >= 1340) B = { expr: f >= 1360 ? 'curious' : 'surprise', look: 0.5, facing: 1, headTilt: 5, R: f >= 1390 ? 'hover' : 'hang', stoop: 0.2 };
  out.push(R(T, 'residentB', { seed: 17, L: 'hang', R: 'hang', facing: 0, blink: blinkAt(f, 17), bob: bob(f + 11), ...B }, bPos, { s: CS }));
  // ---- distant silhouette ----
  const dY = -0.85 * smooth(ramp(f, 386, 399));
  out.push(R(T, 'neighbour', { seed: 21, expr: f >= 386 ? 'exhausted' : 'attentive', look: 0.3, facing: 1, headTilt: f >= 386 ? 14 : 4, blink: blinkAt(f, 21), bob: bob(f + 5) }, [dPos[0], dY, dPos[1]], { s: CS * 1.0, tint: '#454a63', blob: false }));
  // ---- ambient neighbours (street life, always present) ----
  const n1x = -14 + ((f * 0.012) % 30), n2x = 24 - ((f * 0.009) % 26);
  out.push(R(T, 'neighbour', { seed: 23, expr: 'attentive', look: 0.3, facing: 1, headTilt: 3, blink: blinkAt(f, 23), bob: bob(f + 2), walk: 1, phase: f / 18 }, [n1x, 0, 5.1], { s: CS * 0.94 }));
  out.push(R(T, 'landlord', { seed: 27, expr: 'duty', look: -0.3, facing: -1, headTilt: 6, stoop: 0.25, R: 'point', blink: blinkAt(f, 27), bob: bob(f + 8) }, [n2x, 0, 5.3], { s: CS * 0.92 }));
  return out;
};
export const fxAt = (f, T) => [];
