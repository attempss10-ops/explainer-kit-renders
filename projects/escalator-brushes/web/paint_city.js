// ======================================================================================
// paint_city.js — painted Canvas2D textures for the MODERN world: roads, pavers, facades (glass / brick / concrete / modern / apartment /
// tower), storefronts with signage, rooftops, and interior finishes (parquet, tiles, carpet, wallpaper), window views, posters, screens.
// All deterministic (seeded). Facade tiles are ONE BAY x ONE FLOOR (use K.fbox / batch.box tile:[bayW, floorH]) and are near-white or
// neutral so a per-building vertex colour tints them (windows keep their own colours).
// ======================================================================================
import { rng } from './paint.js';
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const noise = (g, w, h, r, n, a = 0.06, dark = true) => { for (let i = 0; i < n; i++) { g.fillStyle = dark ? `rgba(0,0,0,${a * r()})` : `rgba(255,255,255,${a * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } };

// ---------------------------------------------------------------- street
export function asphalt(seed = 1) {
  const [c, g] = cv(512, 512), r = rng(seed); g.fillStyle = '#4a4d54'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { const l = 36 + r() * 24; g.fillStyle = `hsl(220,6%,${l}%)`; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); }
  for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(20,20,24,.35)'; g.lineWidth = 1 + r() * 1.5; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); }
  for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(30,32,38,.35)'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 50, 14 + r() * 24, r() * 3, 0, 7); g.fill(); }
  return c;
}
export function pavers(seed = 2, hue = 40) {
  const [c, g] = cv(512, 512), r = rng(seed), n = 4, s = 512 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const l = 70 + r() * 8; g.fillStyle = hsl(hue, 8, l); g.fillRect(x * s, y * s, s, s); g.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.1})`; g.fillRect(x * s + 6, y * s + 6, s * 0.6, 8); }
  g.strokeStyle = 'rgba(60,56,50,.75)'; g.lineWidth = 4; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
  noise(g, 512, 512, r, 700, 0.12); return c;
}
export function zebra() {                     // crosswalk stripes (white on transparent), tile = 1 stripe pair
  const [c, g] = cv(256, 256); g.clearRect(0, 0, 256, 256); g.fillStyle = '#f2f0e8'; g.fillRect(0, 20, 256, 100); return c;
}
export function grassStrip(seed = 3) {
  const [c, g] = cv(256, 256), r = rng(seed); g.fillStyle = '#78a944'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.strokeStyle = hsl(90 + r() * 20, 40, 32 + r() * 22, 0.7); g.lineWidth = 1.5; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - 5 - r() * 7); g.stroke(); }
  return c;
}

// ---------------------------------------------------------------- facades (1 bay x 1 floor)
export function facade(kind = 'concrete', seed = 1) {
  const [c, g] = cv(256, 256), r = rng(seed), glassG = (x, y, w, h, a = '#7fb4d8', b = '#2d5f8a') => { const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(x, y, w, h); };
  const reflect = (x, y, w, h) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x + w * 0.1, y + h); g.lineTo(x + w * 0.45, y); g.lineTo(x + w * 0.6, y); g.lineTo(x + w * 0.25, y + h); g.fill(); g.restore(); };
  if (kind === 'glass') {                                              // curtain wall
    glassG(0, 0, 256, 256, '#8cc3e4', '#3a6e9a'); reflect(0, 0, 256, 256);
    g.fillStyle = 'rgba(12,30,50,.55)'; g.fillRect(0, 196, 256, 60); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 194, 256, 4);
    g.strokeStyle = '#d8e2ea'; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 196); g.stroke();
  } else if (kind === 'brick') {
    g.fillStyle = '#e9d9cc'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < 256; x += 32) { g.fillStyle = `rgba(150,80,60,${0.15 + r() * 0.2})`; g.fillRect(x + 1, y + 1, 30, 14); }
    g.fillStyle = '#f4f0ea'; g.fillRect(48, 40, 160, 150); glassG(56, 48, 144, 134); reflect(56, 48, 144, 134);
    g.strokeStyle = '#f4f0ea'; g.lineWidth = 6; g.strokeRect(56, 48, 144, 134); g.beginPath(); g.moveTo(128, 48); g.lineTo(128, 182); g.stroke(); g.fillStyle = '#c9c3bb'; g.fillRect(40, 190, 176, 14);
  } else if (kind === 'modern') {
    g.fillStyle = '#f1f1ee'; g.fillRect(0, 0, 256, 256); glassG(0, 52, 256, 122, '#6fa6c9', '#274f73'); reflect(0, 52, 256, 122);
    g.fillStyle = '#d9d9d4'; g.fillRect(0, 44, 256, 10); g.fillRect(0, 174, 256, 10); g.strokeStyle = '#e8eef2'; g.lineWidth = 5; for (const x of [0, 85, 170, 255]) { g.beginPath(); g.moveTo(x, 52); g.lineTo(x, 174); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, 196, 256, 60);
  } else if (kind === 'apt') {
    g.fillStyle = '#efe6d6'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, r, 200, 0.05);
    g.fillStyle = '#f9f6ee'; g.fillRect(70, 34, 116, 128); glassG(78, 42, 100, 112); reflect(78, 42, 100, 112);
    g.fillStyle = hsl(r() * 360, 40, 70, 0.8); g.fillRect(78, 42, 36, 112);            // curtain
    g.strokeStyle = '#f9f6ee'; g.lineWidth = 5; g.strokeRect(78, 42, 100, 112); g.beginPath(); g.moveTo(128, 42); g.lineTo(128, 154); g.stroke();
    g.fillStyle = '#b9b3a6'; g.fillRect(58, 162, 140, 12); g.fillStyle = 'rgba(90,70,50,.7)'; for (let i = 0; i < 12; i++) g.fillRect(60 + i * 12, 150, 3, 12);   // balcony rail
    if (r() < 0.5) { g.fillStyle = '#e8e8e8'; g.fillRect(196, 190, 44, 30); g.strokeStyle = '#999'; g.lineWidth = 2; g.strokeRect(196, 190, 44, 30); g.beginPath(); g.arc(218, 205, 9, 0, 7); g.stroke(); }   // AC unit
  } else if (kind === 'tower') {
    glassG(0, 0, 256, 256, '#3b6a96', '#13293f'); reflect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(200,225,245,.55)'; g.lineWidth = 3; for (let x = 0; x <= 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } g.beginPath(); g.moveTo(0, 8); g.lineTo(256, 8); g.stroke();
    for (let i = 0; i < 3; i++) if (r() < 0.5) { g.fillStyle = 'rgba(255,228,150,.55)'; g.fillRect(8 + ((r() * 3) | 0) * 64, 20, 54, 170); }
  } else {                                                                // concrete w/ ribbon windows
    g.fillStyle = '#e4e0d8'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, r, 260, 0.06);
    g.fillStyle = '#d6d1c7'; g.fillRect(0, 200, 256, 56); g.fillStyle = '#f7f5f0'; g.fillRect(0, 196, 256, 6);
    for (const x of [20, 140]) { g.fillStyle = '#f2efe8'; g.fillRect(x - 4, 36, 104, 126); glassG(x, 40, 96, 118); reflect(x, 40, 96, 118); g.strokeStyle = '#f2efe8'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 48, 40); g.lineTo(x + 48, 158); g.stroke(); }
  }
  return c;
}
export function storefront(name = 'CAFÉ', awning = '#c8442f', seed = 3) {        // 8 m x 4 m
  const [c, g] = cv(1024, 512), r = rng(seed); g.fillStyle = '#2f3138'; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#e9e5dc'; g.fillRect(0, 0, 1024, 118); g.fillStyle = awning; rr(g, 70, 14, 884, 92, 14); g.fill();
  g.fillStyle = '#fff'; g.font = '700 70px "DejaVu Sans", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 512, 62);
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.9)' : awning; g.beginPath(); g.moveTo(70 + i * 73.7, 118); g.lineTo(70 + (i + 1) * 73.7, 118); g.lineTo(70 + (i + 1) * 73.7, 156); g.arc(70 + (i + 0.5) * 73.7, 156, 36.8, 0, Math.PI); g.fill(); }
  const gr = g.createLinearGradient(0, 190, 1024, 480); gr.addColorStop(0, '#a9d4ea'); gr.addColorStop(1, '#4d7fa3');
  g.fillStyle = gr; g.fillRect(40, 200, 600, 270); g.fillRect(700, 200, 284, 300);                 // shop window + door glass
  g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(80, 470); g.lineTo(240, 200); g.lineTo(300, 200); g.lineTo(140, 470); g.fill();
  g.strokeStyle = '#1c1d22'; g.lineWidth = 10; g.strokeRect(40, 200, 600, 270); g.strokeRect(700, 200, 284, 300); g.beginPath(); g.moveTo(340, 200); g.lineTo(340, 470); g.moveTo(842, 200); g.lineTo(842, 500); g.stroke();
  g.fillStyle = 'rgba(40,30,20,.65)'; for (let i = 0; i < 7; i++) { g.fillRect(70 + i * 82, 360 + (i % 2) * 20, 50, 110); }   // goods silhouettes
  g.fillStyle = '#f6c84a'; rr(g, 740, 330, 56, 26, 6); g.fill(); g.fillStyle = '#222'; g.font = '700 16px sans-serif'; g.fillText('OPEN', 768, 344);
  return c;
}
export function roofTop(seed = 4) {
  const [c, g] = cv(256, 256), r = rng(seed); g.fillStyle = '#6a6d72'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, r, 900, 0.18); noise(g, 256, 256, r, 400, 0.12, false); return c;
}
export function signText(text, bg = '#1d4f91', fg = '#ffffff', w = 512, h = 128) {
  const [c, g] = cv(w, h); g.fillStyle = bg; rr(g, 4, 4, w - 8, h - 8, 18); g.fill(); g.strokeStyle = fg; g.lineWidth = 5; rr(g, 12, 12, w - 24, h - 24, 12); g.stroke();
  g.fillStyle = fg; g.font = `700 ${h * 0.5}px "DejaVu Sans", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3); return c;
}
export function billboardAd(seed = 5, text = 'FRESH') {
  const [c, g] = cv(512, 256), r = rng(seed), h = (r() * 360) | 0; const gr = g.createLinearGradient(0, 0, 512, 256); gr.addColorStop(0, hsl(h, 70, 55)); gr.addColorStop(1, hsl(h + 40, 75, 40)); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(120 + r() * 60, 130, 70, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '800 72px "DejaVu Sans", Arial'; g.textAlign = 'left'; g.fillText(text, 230, 130);
  g.strokeStyle = '#111'; g.lineWidth = 12; g.strokeRect(0, 0, 512, 256); return c;
}
export function skyline(seed = 6, far = false) {        // far-away city silhouettes (use on a big plane / window view)
  const [c, g] = cv(1024, 256), r = rng(seed); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#bfe0f5'); gr.addColorStop(1, '#eaf3f6'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 3; i++) { const l = 78 - i * 8; g.fillStyle = hsl(210, 22 - i * 4, far ? l + 8 : l); let x = -20; while (x < 1024) { const w = 30 + r() * 60, hgt = 60 + r() * (150 - i * 30); g.fillRect(x, 256 - hgt, w, hgt); if (r() < 0.25) g.fillRect(x + w * 0.4, 256 - hgt - 20, 4, 20); x += w + r() * 8; } }
  return c;
}

// ---------------------------------------------------------------- interiors
export function parquet(seed = 7, hue = 32) {
  const [c, g] = cv(512, 512), r = rng(seed), n = 8, w = 512 / n;
  for (let y = 0; y < 16; y++) for (let i = 0; i < n; i++) { const x = i * w + (y % 2 ? w / 2 : 0); g.fillStyle = hsl(hue + r() * 6, 46, 48 + r() * 10); g.fillRect(x % 512, y * 32, w - 2, 30); if (x + w > 512 && y % 2) g.fillRect(x - 512, y * 32, w - 2, 30); }
  g.strokeStyle = 'rgba(40,24,12,.5)'; g.lineWidth = 2; for (let y = 0; y <= 16; y++) { g.beginPath(); g.moveTo(0, y * 32); g.lineTo(512, y * 32); g.stroke(); } noise(g, 512, 512, r, 500, 0.1); return c;
}
export function floorTiles(seed = 8, a = '#e9e6df', b = '#b9b4aa') {
  const [c, g] = cv(512, 512), r = rng(seed), n = 4, s = 128; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? b : a; g.fillRect(x * s, y * s, s, s); }
  g.strokeStyle = 'rgba(70,66,60,.5)'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); } noise(g, 512, 512, r, 300, 0.08); return c;
}
export function carpet(seed = 9, col = '#6d7f96') { const [c, g] = cv(256, 256), r = rng(seed); g.fillStyle = col; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, r, 2200, 0.2); noise(g, 256, 256, r, 1200, 0.12, false); return c; }
export function wallpaper(col = '#e7dcc7', kind = 'stripe', seed = 10) {
  const [c, g] = cv(256, 256), r = rng(seed); g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  if (kind === 'stripe') { g.fillStyle = 'rgba(255,255,255,.22)'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 14, 256); }
  else if (kind === 'dots') { g.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 16; y < 256; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < 256; x += 32) { g.beginPath(); g.arc(x + 8, y, 4, 0, 7); g.fill(); } }
  noise(g, 256, 256, r, 300, 0.04); return c;
}
export function paintWall(col = '#efeae0', seed = 11) { const [c, g] = cv(256, 256), r = rng(seed); g.fillStyle = col; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, r, 420, 0.035); noise(g, 256, 256, r, 200, 0.05, false); return c; }
export function windowView(seed = 12, tod = 'day') {
  const c = skyline(seed, true), g = c.getContext('2d'); if (tod === 'dusk') { g.fillStyle = 'rgba(255,140,70,.25)'; g.fillRect(0, 0, 1024, 256); } return c;
}
export function poster(seed = 13) {
  const [c, g] = cv(256, 320), r = rng(seed), h = (r() * 360) | 0; g.fillStyle = hsl(h, 30, 90); g.fillRect(0, 0, 256, 320);
  for (let i = 0; i < 5; i++) { g.fillStyle = hsl(h + i * 45, 65, 50 + r() * 10); if (r() < 0.5) g.fillRect(20 + r() * 120, 20 + r() * 200, 40 + r() * 90, 40 + r() * 90); else { g.beginPath(); g.arc(60 + r() * 140, 60 + r() * 180, 20 + r() * 50, 0, 7); g.fill(); } }
  g.fillStyle = '#222'; g.fillRect(24, 268, 140, 10); g.fillRect(24, 286, 90, 8); return c;
}
export function screen(seed = 14, on = true) {
  const [c, g] = cv(512, 288), r = rng(seed); if (!on) { g.fillStyle = '#0d0f12'; g.fillRect(0, 0, 512, 288); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, 0, 512, 90); return c; }
  const gr = g.createLinearGradient(0, 0, 512, 288); gr.addColorStop(0, '#2e6bd0'); gr.addColorStop(1, '#10264f'); g.fillStyle = gr; g.fillRect(0, 0, 512, 288);
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.25})`; g.fillRect(24 + r() * 400, 24 + r() * 220, 60 + r() * 120, 20 + r() * 50); } return c;
}
export function menuBoard(lines = ['COFFEE  3', 'TEA  2', 'CAKE  4', 'JUICE  3']) {
  const [c, g] = cv(256, 320); g.fillStyle = '#23302a'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#8a6a44'; g.lineWidth = 14; g.strokeRect(0, 0, 256, 320);
  g.fillStyle = '#f3f1e6'; g.font = '700 28px "DejaVu Sans", Arial'; g.textAlign = 'center'; g.fillText('MENU', 128, 52); g.font = '600 22px "DejaVu Sans", Arial'; lines.forEach((l, i) => g.fillText(l, 128, 100 + i * 46)); return c;
}
export function clockFace() {
  const [c, g] = cv(256, 256); g.fillStyle = '#f7f4ec'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 10; g.stroke();
  g.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); g.lineTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108); g.stroke(); }
  g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 52, 128 - 30); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 20, 128 - 84); g.stroke(); return c;
}
export function bookSpines(seed = 15) {
  const [c, g] = cv(256, 128), r = rng(seed); g.fillStyle = '#3a2a1c'; g.fillRect(0, 0, 256, 128); let x = 4; while (x < 250) { const w = 10 + r() * 16, h = 90 + r() * 30; g.fillStyle = hsl((r() * 360) | 0, 45, 40 + r() * 20); g.fillRect(x, 124 - h, w, h); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 2, 124 - h + 10, w - 4, 4); x += w + 1; } return c;
}
