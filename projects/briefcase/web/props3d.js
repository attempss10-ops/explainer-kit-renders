// ======================================================================================
// props3d.js — real 3D props (toon-shaded, inked by the world ink pass) with GRIP POINTS.
// Story side:   propsAt(f, ctx) => [{ id:'glass1', type:'wineGlass', pos:[x,y,z], ry:0, s:1, color:'#7a1830' }, ...]
// To put a prop IN a native hand:  pos = holdAt('wineGlass', F.hands.R.pos)    (F = figure from T.figure / T.actorOf)
// Each prop's origin is its BASE / centre-bottom; PROPS[type].grip is the local point a hand closes on (metres, at s = 1).
// ======================================================================================
import * as THREE from './lib/three.module.js';

const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const glassMat = (K) => K.toon({ color: '#dcecf4', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });

export const PROPS = {
  wineGlass: { grip: [0, 0.075, 0], size: 0.18, build: (K, o) => {
    const g = new THREE.Group(), base = lathe([[0, 0], [0.04, 0], [0.04, 0.006], [0.012, 0.012], [0.005, 0.02], [0.005, 0.09]]);
    g.add(mesh(base, glassMat(K)));
    g.add(mesh(lathe([[0.005, 0.09], [0.026, 0.1], [0.042, 0.125], [0.044, 0.15], [0.037, 0.185], [0.034, 0.19]]), glassMat(K)));
    if (o.fill !== 0) g.add(mesh(lathe([[0, 0.1], [0.025, 0.104], [0.04, 0.124], [0.042, 0.146 * (o.fill ?? 1)], [0, 0.146 * (o.fill ?? 1)]]), K.toon({ color: o.color || '#8a1d36' })));
    return g; } },
  mug: { grip: [0.045, 0.045, 0], size: 0.09, build: (K, o) => {
    const g = new THREE.Group(), c = o.color || '#f4efe6';
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.09, 20), K.toon({ color: c })).translateY(0.045));
    g.add(mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.004, 20), K.toon({ color: '#3a2415' })).translateY(0.085));
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 14, Math.PI), K.toon({ color: c })); h.rotation.z = -Math.PI / 2; h.position.set(0.042, 0.045, 0); h.castShadow = true; g.add(h); return g; } },
  bottle: { grip: [0, 0.1, 0], size: 0.3, build: (K, o) => {
    const g = new THREE.Group(); g.add(mesh(lathe([[0, 0], [0.037, 0], [0.038, 0.02], [0.038, 0.17], [0.02, 0.2], [0.012, 0.24], [0.012, 0.3], [0, 0.3]]), K.toon({ color: o.color || '#274d2f' })));
    g.add(mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.03, 12), K.toon({ color: '#c9a24a' })).translateY(0.285)); g.add(mesh(new THREE.CylinderGeometry(0.0385, 0.0385, 0.07, 18), K.toon({ color: '#efe6cf' })).translateY(0.09)); return g; } },
  plate: { grip: [0.11, 0.01, 0], size: 0.02, build: (K, o) => { const g = new THREE.Group(); g.add(mesh(lathe([[0, 0], [0.07, 0.002], [0.11, 0.016], [0.108, 0.02], [0.07, 0.008], [0, 0.008]], 28), K.toon({ color: o.color || '#f6f3ec', side: THREE.DoubleSide }))); return g; } },
  phone: { grip: [0, 0.004, 0], size: 0.01, build: (K, o) => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.07, 0.008, 0.145), K.toon({ color: '#16181c' })).translateY(0.004));
    g.add(mesh(new THREE.BoxGeometry(0.062, 0.001, 0.13), K.toon({ color: o.screen || '#7fb8ff' })).translateY(0.0085)); return g; } },
  laptop: { grip: [0, 0.01, 0.1], size: 0.2, build: (K, o) => { const g = new THREE.Group(), c = o.color || '#b9bec5';
    g.add(mesh(new THREE.BoxGeometry(0.32, 0.015, 0.22), K.toon({ color: c })).translateY(0.0075));
    const lid = new THREE.Group(); lid.add(mesh(new THREE.BoxGeometry(0.32, 0.012, 0.22), K.toon({ color: c })).translateZ(-0.11)); lid.add(mesh(new THREE.BoxGeometry(0.29, 0.002, 0.19), K.toon({ color: o.screen || '#2a6fd6' }), 0, 0.007, -0.11));
    lid.position.set(0, 0.015, -0.11); lid.rotation.x = -(o.open ?? 1.95); g.add(lid); return g; } },
  book: { grip: [0, 0.015, 0], size: 0.03, build: (K, o) => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.15, 0.03, 0.21), K.toon({ color: o.color || '#a33a2f' })).translateY(0.015));
    g.add(mesh(new THREE.BoxGeometry(0.14, 0.024, 0.2), K.toon({ color: '#f1ead6' }), 0.004, 0.015, 0)); return g; } },
  briefcase: { grip: [0, 0.3, 0], size: 0.3, build: (K, o) => { const g = new THREE.Group(), c = o.color || '#5b3a24';
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.28, 0.4), K.toon({ color: c })).translateY(0.14)); const h = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 8, 16, Math.PI), K.toon({ color: '#2a1c10' })); h.rotation.y = Math.PI / 2; h.position.y = 0.28; g.add(h);
    g.add(mesh(new THREE.BoxGeometry(0.104, 0.02, 0.06), K.toon({ color: '#d6b45a' }), 0, 0.2, 0.14)); return g; } },
  box: { grip: [0, 0.15, 0], size: 0.3, build: (K, o) => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.4, 0.3, 0.3), K.toon({ color: o.color || '#b98d56' })).translateY(0.15)); g.add(mesh(new THREE.BoxGeometry(0.06, 0.302, 0.302), K.toon({ color: '#e8d8b8' })).translateY(0.15)); return g; } },
  rifle: { grip: [0, 0, 0.0], size: 0.95, build: (K, o) => { const g = new THREE.Group(), wood = K.toon({ color: '#7a5230' }), dark = K.toon({ color: '#2e3236' }), steel = K.toon({ color: '#5b6168' });
    g.add(mesh(new THREE.BoxGeometry(0.045, 0.1, 0.26), wood, 0, -0.01, -0.3)); g.add(mesh(new THREE.BoxGeometry(0.05, 0.065, 0.36), dark, 0, 0.012, -0.04)); g.add(mesh(new THREE.BoxGeometry(0.048, 0.06, 0.24), wood, 0, 0.008, 0.26));
    g.add(mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 10), steel, 0, 0.018, 0.46).rotateX(Math.PI / 2)); g.add(mesh(new THREE.BoxGeometry(0.03, 0.12, 0.05), dark, 0, -0.08, 0.04).rotateX(0.25)); return g; } },
  pistol: { grip: [0, -0.02, -0.02], size: 0.2, build: (K) => { const g = new THREE.Group(), dark = K.toon({ color: '#2e3236' }); g.add(mesh(new THREE.BoxGeometry(0.03, 0.04, 0.18), dark, 0, 0.02, 0.06)); g.add(mesh(new THREE.BoxGeometry(0.03, 0.1, 0.04), K.toon({ color: '#2a2018' }), 0, -0.03, -0.02).rotateX(-0.2)); return g; } },
  sword: { grip: [0, 0, 0], size: 1.0, build: (K) => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 8), K.toon({ color: '#4a3320' })).rotateX(Math.PI / 2));
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.025, 0.03), K.toon({ color: '#c9a24a' }), 0, 0, 0.07)); g.add(mesh(new THREE.BoxGeometry(0.04, 0.008, 0.8), K.toon({ color: '#cfd6dc' }), 0, 0, 0.47)); return g; } },
  coin: { grip: [0, 0, 0], size: 0.03, build: (K, o) => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.008, 28), K.toon({ color: o.color || '#e0b84a' })).translateY(0.004)); return g; } },
  top: { grip: [0, 0.02, 0], size: 0.1, build: (K, o) => { const g = new THREE.Group(); g.add(mesh(new THREE.ConeGeometry(0.05, 0.08, 20), K.toon({ color: o.color || '#d8472f' }), 0, 0.04, 0).rotateX(Math.PI));
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 20), K.toon({ color: '#f1d04a' }), 0, 0.088, 0)); g.add(mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 6), K.toon({ color: '#444' }), 0, 0.14, 0)); return g; } },
  globe: { grip: [0, 0.2, 0], size: 0.4, build: (K, o) => { const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#4f8fc7'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#7cb862'; [[80, 100, 60, 40], [230, 80, 80, 50], [330, 150, 70, 36], [440, 70, 40, 30], [150, 190, 50, 26]].forEach(([a, b, w, h]) => { x.beginPath(); x.ellipse(a, b, w, h, 0.3, 0, 7); x.fill(); });
    x.fillStyle = '#c33'; x.fillRect(250, 0, 12, 256);                       // red meridian stripe = rotation marker
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sph = mesh(new THREE.SphereGeometry(0.18, 28, 20), K.toon({ map: t })); sph.position.y = 0.26; sph.name = 'spinner'; g.add(sph);
    g.add(mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.02, 20), K.toon({ color: '#3a2a1c' }), 0, 0.01, 0)); g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), K.toon({ color: '#3a2a1c' }), 0, 0.07, 0)); return g; } },
  wheel: { grip: [0.2, 0, 0], size: 0.45, build: (K, o) => { const g = new THREE.Group(), sp = new THREE.Group(), c = K.toon({ color: o.color || '#8a5a2b' }); sp.name = 'spinner';
    sp.add(mesh(new THREE.TorusGeometry(0.22, 0.016, 8, 28), c)); for (let i = 0; i < 6; i++) { const s = mesh(new THREE.BoxGeometry(0.02, 0.44, 0.02), c); s.rotation.z = i * Math.PI / 6; sp.add(s); }
    sp.add(mesh(new THREE.SphereGeometry(0.04, 12, 10), K.toon({ color: '#c9a24a' }))); sp.position.y = 0.25; g.add(sp); g.add(mesh(new THREE.BoxGeometry(0.06, 0.25, 0.06), c, 0, 0.125, -0.04)); return g; } },
};
/** place a prop so its grip point lands on the hand: returns [x,y,z] for pos (ry: prop yaw; for tilted holds add rx/rz yourself) */
export const holdAt = (type, hand, s = 1, ry = 0) => { const gp = (PROPS[type] || {}).grip || [0, 0, 0], c = Math.cos(ry), n = Math.sin(ry); return [hand[0] - s * (gp[0] * c + gp[2] * n), hand[1] - s * gp[1], hand[2] - s * (-gp[0] * n + gp[2] * c)]; };

export function createProps(K) {
  const cache = new Map(), group = new THREE.Group(); K.world.add(group);
  const e = new THREE.Euler();
  return {
    holdAt, PROPS,
    update(list) {
      for (const c of cache.values()) c.seen = false;
      for (const it of list || []) {
        let c = cache.get(it.id);
        if (c && c.type !== it.type) { group.remove(c.obj); cache.delete(it.id); c = null; }
        if (!c) { const def = PROPS[it.type]; if (!def) continue; const obj = def.build(K, it); group.add(obj); c = { obj, type: it.type }; cache.set(it.id, c); }
        c.seen = true; const o = c.obj, s = it.s ?? 1;
        o.visible = it.visible !== false; o.position.set(...it.pos); o.scale.setScalar(s); e.set(it.rx || 0, it.ry || 0, it.rz || 0, 'YXZ'); o.quaternion.setFromEuler(e);
        if (it.spin !== undefined) { const sp = o.getObjectByName('spinner') || o; sp.rotation[it.spinAxis || 'y'] = it.spin; }
      }
      for (const c of cache.values()) if (!c.seen) c.obj.visible = false;
    },
  };
}
