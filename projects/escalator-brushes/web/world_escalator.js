// ======================================================================================
// world_escalator.js — freestanding mall escalator on the NORTH sidewalk of the city.
// Runs +X: bottom comb x=2.0, incline 30 deg from (3.0, tread 0.35) to (15.1, tread 7.35),
// rise 7.0 m, run 12.1 m, step 1.0 m wide, 0.5 m/s. Top deck x 16.1-27.7, floor y 7.15.
// Research (REFERENCE_RESEARCH.md): step 1000 mm wide / 400 mm deep / 200 mm rise,
// EN 115 gap <=4 mm/side, balustrade 1000 mm above step nose line, skirt deflector
// (fire-resistant nylon bristles, 33-50 mm projection) along the step nose line,
// step chain + return sprocket (bottom) + drive gear + motor (top) inside the truss.
// The step loop is a closed path (top edge + two semicircular turnarounds + return
// edge); steps, chain links and the hero all ride the same loop function, so the
// hero's feet stay exactly on his step. The near (south) skirt panel + glass phase
// out during the macro cutaway (f620-1030) to reveal the chain and sprocket.
// ======================================================================================
import * as THREE from './lib/three.module.js';

export const ESC = {
  z: -8.3,            // escalator centreline (north sidewalk)
  width: 1.0,
  bottomX: 2.0,       // bottom comb (start of loop)
  inclineX0: 3.0, inclineX1: 15.1,
  treadBottom: 0.35, treadTop: 7.35,
  deckY: 7.15, deckX0: 16.1, deckX1: 27.7,
  speed: 0.5,         // m/s
  boardFrame: 560,    // hero boards
  rise: 7.0,
};
const COS30 = Math.cos(Math.PI / 6), SIN30 = 0.5;
const L_TOP = 16.0, L_ARC = Math.PI * 0.5, L_LOOP = 2 * L_TOP + 2 * L_ARC; // 35.1416 m
const T_BOARD = ESC.boardFrame / 30;

/** Position on the step loop. s = metres along the loop from the bottom comb.
 *  Returns { x, y, flip (step orientation: 0 level, PI upside-down), tx, ty (tangent),
 *  nx, ny (inward normal, toward the loop interior) }. */
export function loopPos(s) {
  s = ((s % L_LOOP) + L_LOOP) % L_LOOP;
  if (s < 1) return { x: 2.0 + s, y: 0.35, flip: 0, tx: 1, ty: 0, nx: 0, ny: -1 };
  if (s < 15) { const d = s - 1; return { x: 3.0 + d * COS30, y: 0.35 + d * SIN30, flip: 0, tx: COS30, ty: SIN30, nx: 0, ny: -1 }; }
  if (s < 16) return { x: 15.1 + (s - 15), y: 7.35, flip: 0, tx: 1, ty: 0, nx: 0, ny: -1 };
  if (s < 16 + L_ARC) {
    const th = Math.PI / 2 - (s - 16) / 0.5;
    return { x: 16.1 + 0.5 * Math.cos(th), y: 6.85 + 0.5 * Math.sin(th), flip: Math.PI / 2 - th, tx: Math.sin(th), ty: -Math.cos(th), nx: -Math.cos(th), ny: -Math.sin(th) };
  }
  const u = s - 16 - L_ARC;
  if (u < 1) return { x: 16.1 - u, y: 6.35, flip: Math.PI, tx: -1, ty: 0, nx: 0, ny: 1 };
  if (u < 15) { const d = u - 1; return { x: 15.1 - d * COS30, y: 6.35 - d * SIN30, flip: Math.PI, tx: -COS30, ty: -SIN30, nx: 0, ny: 1 }; }
  if (u < 16) return { x: 3.0 - (u - 15), y: -0.65, flip: Math.PI, tx: -1, ty: 0, nx: 0, ny: 1 };
  const th = -Math.PI / 2 - (u - 16) / 0.5;
  return { x: 2.0 + 0.5 * Math.cos(th), y: -0.15 + 0.5 * Math.sin(th), flip: Math.PI / 2 - th, tx: Math.sin(th), ty: -Math.cos(th), nx: -Math.cos(th), ny: -Math.sin(th) };
}

/** Metres the hero has travelled along the loop at frame f (0 before boarding). */
export const heroDist = (f) => Math.max(0, ESC.speed * (f / 30 - T_BOARD));
/** Hero's step position at frame f: { x, y } (tread top). z is set by the story. */
export const heroPos = (f) => { const p = loopPos(heroDist(f)); return { x: p.x, y: p.y }; };

const N_STEPS = 76, PITCH = L_LOOP / N_STEPS, N_LINKS = 76; // one chain link per step pitch so the chain reads as a chain in the macro

export default function build(K, opts = {}) {
  const { toon } = K, root = new THREE.Group(); K.world.add(root);
  const B = K.batch(toon({ color: '#ffffff' }));
  const steel = '#8a8f96', darkSteel = '#6a6e75', skirtCol = '#b9bec4', yellow = '#e6b422', black = '#1b1c1f'; // darkSteel lightened so the truss interior reads in the macro
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  const setInst = (mesh, i, x, y, z, rz) => { e.set(0, 0, rz); q.setFromEuler(e); v.set(x, y, z); m4.compose(v, q, sc); mesh.setMatrixAt(i, m4); };

  // ---------------------------------------------------------------- truss + skirt (static batch)
  // Incline direction unit vector (x,y): (cos30, sin30). Truss beams run under the steps.
  const ix = COS30, iy = SIN30;
  // Side truss beams: long thin boxes rotated 30 deg, centred on the incline mid-point.
  const midX = (3.0 + 15.1) / 2, midY = (0.35 + 7.35) / 2;
  for (const dz of [-0.48, 0.48]) {
    B.box(14.6, 0.5, 0.08, midX, midY - 0.55, ESC.z + dz, { color: darkSteel, rz: Math.PI / 6 });
    B.box(14.6, 0.12, 0.1, midX, midY - 0.28, ESC.z + dz, { color: steel, rz: Math.PI / 6 });
  }
  // Landing trusses (bottom + top flats)
  B.box(1.6, 0.5, 1.04, 2.3, 0.1, ESC.z, { color: darkSteel });
  B.box(1.6, 0.5, 1.04, 15.6, 7.1, ESC.z, { color: darkSteel });
  // Far (north) skirt panel: vertical plate along the incline from nose line down 0.5 m.
  B.box(14.6, 0.55, 0.04, midX, midY - 0.28, ESC.z - 0.52, { color: skirtCol, rz: Math.PI / 6 });
  B.box(1.1, 0.55, 0.04, 2.5, 0.08, ESC.z - 0.52, { color: skirtCol });
  B.box(1.1, 0.55, 0.04, 15.6, 7.08, ESC.z - 0.52, { color: skirtCol });
  // Far balustrade glass + handrail (static; near side is a separate phased mesh below)
  const glassMatFar = toon({ color: '#cfe4f2', transparent: true, opacity: 0.32, depthWrite: false });
  const glassFar = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.95, 0.03), glassMatFar);
  glassFar.position.set(midX, midY + 0.55, ESC.z - 0.52); glassFar.rotation.z = Math.PI / 6; root.add(glassFar);
  for (const dz of [-0.52]) { // far rail only; the near rail is a separate phased mesh below
    const rail = new THREE.Mesh(new THREE.BoxGeometry(14.9, 0.09, 0.12), toon({ color: black }));
    rail.position.set(midX, midY + 1.06, ESC.z + dz); rail.rotation.z = Math.PI / 6; rail.castShadow = true; root.add(rail);
    // newel caps at both ends
    for (const [nx, ny] of [[2.6, 0.9], [15.5, 7.9]]) {
      const nw = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 16), toon({ color: black }));
      nw.rotation.x = Math.PI / 2; nw.position.set(nx, ny, ESC.z + dz); root.add(nw);
    }
  }
  // Comb plates (toothed look faked by a thin angled plate + grooves)
  for (const [cx, cy] of [[2.1, 0.36], [15.9, 7.36]]) {
    B.box(0.7, 0.03, 1.0, cx, cy, ESC.z, { color: yellow });
    for (let k = 0; k < 5; k++) B.box(0.7, 0.035, 0.03, cx, cy + 0.005, ESC.z - 0.4 + k * 0.2, { color: darkSteel });
  }
  // Bristle strips: base strip + merged bristle tufts along BOTH skirt panels at the nose line.
  // Bristles angle out from the skirt toward the step, ~25 deg from vertical, 0.035 m long.
  const bristleB = K.batch(toon({ color: '#141518' }));
  const tuft = (x, y, z, rx) => {
    // thin box, long axis vertical, tilted in the y-z plane so the tip points toward the step
    bristleB.box(0.006, 0.04, 0.003, x, y, z, { color: '#141518', rx });
  };
  for (let d = 0; d < 14.0; d += 0.03) {
    const x = 3.0 + d * COS30, y = 0.35 + d * SIN30 + 0.03;
    tuft(x, y, ESC.z + 0.5, 0.9); tuft(x, y, ESC.z - 0.5, -0.9);
  }
  for (let d = 0; d < 1.0; d += 0.03) { tuft(2.0 + d, 0.38, ESC.z + 0.5, 0.9); tuft(2.0 + d, 0.38, ESC.z - 0.5, -0.9); tuft(15.1 + d, 7.38, ESC.z + 0.5, 0.9); tuft(15.1 + d, 7.38, ESC.z - 0.5, -0.9); }
  bristleB.done(root);
  // Bristle base strips (black, along the nose line on both skirts)
  for (const dz of [-0.5, 0.5]) B.box(14.6, 0.05, 0.03, midX, midY + 0.06, ESC.z + dz, { color: black, rz: Math.PI / 6 });
  B.done(root);

  // ---------------------------------------------------------------- near (south) skirt + glass: phased out in the macro
  const nearSkirtMat = toon({ color: skirtCol, transparent: true, opacity: 1 });
  const nearSkirt = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.55, 0.04), nearSkirtMat);
  nearSkirt.position.set(midX, midY - 0.28, ESC.z + 0.52); nearSkirt.rotation.z = Math.PI / 6; root.add(nearSkirt);
  const nearGlassMat = toon({ color: '#cfe4f2', transparent: true, opacity: 0.32, depthWrite: false });
  const nearGlass = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.95, 0.03), nearGlassMat);
  nearGlass.position.set(midX, midY + 0.55, ESC.z + 0.52); nearGlass.rotation.z = Math.PI / 6; root.add(nearGlass);
  const nearRailMat = toon({ color: black, transparent: true, opacity: 1 });
  const nearRail = new THREE.Mesh(new THREE.BoxGeometry(14.9, 0.09, 0.12), nearRailMat);
  nearRail.position.set(midX, midY + 1.06, ESC.z + 0.52); nearRail.rotation.z = Math.PI / 6; root.add(nearRail);

  // ---------------------------------------------------------------- steps (instanced) + nosing strips
  const stepGeo = new THREE.BoxGeometry(0.42, 0.16, 1.0);
  const stepMesh = new THREE.InstancedMesh(stepGeo, toon({ color: steel }), N_STEPS);
  stepMesh.receiveShadow = true; stepMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(stepMesh);
  const noseMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.43, 0.025, 1.0), toon({ color: yellow }), N_STEPS);
  noseMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(noseMesh);
  // chain links (instanced, dark steel) — run inside the truss, 0.35 m in from the step line
  const linkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.05, 0.09), toon({ color: '#a8adb4' }), N_LINKS); // bright steel so the chain reads in the macro
  linkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(linkMesh);
  // handrail studs (small light markers riding the handrail line, so its motion reads)
  const studMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.03, 0.02), toon({ color: '#f4f6f8' }), 8);
  studMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(studMesh);

  // ---------------------------------------------------------------- gears: return sprocket (bottom) + drive gear + motor (top)
  const gearGroup = (cx, cy, r, teeth) => {
    // gears sit in the skirt plane (z -7.78), flush with the skirt so they are hidden in
    // normal shots and fully exposed when the near skirt phases out in the macro; the
    // step chain runs in the same plane and wraps them
    const g = new THREE.Group(); g.position.set(cx, cy, ESC.z + 0.52);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 24), toon({ color: '#6a7076' }));
    disc.rotation.x = Math.PI / 2; disc.castShadow = true; g.add(disc);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.11), toon({ color: i === 0 ? '#c8442f' : '#b0b5bc' }));
      tooth.position.set(Math.cos(a) * (r + 0.02), Math.sin(a) * (r + 0.02), 0); tooth.rotation.z = a; g.add(tooth);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 12), toon({ color: '#2e3136' }));
    hub.rotation.x = Math.PI / 2; g.add(hub);
    root.add(g); return g;
  };
  const sprocket = gearGroup(2.0, -0.15, 0.45, 10);
  const driveGear = gearGroup(16.1, 6.85, 0.45, 12);
  // motor + gearbox beside the drive gear (static)
  const motorB = K.batch(toon({ color: '#ffffff' }));
  motorB.box(0.55, 0.42, 0.42, 17.1, 6.9, ESC.z, { color: '#3d5a80' });
  motorB.box(0.3, 0.3, 0.3, 16.7, 6.9, ESC.z, { color: '#2e3136' });
  motorB.geo(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 12), 17.1, 6.9, ESC.z, { color: '#5b6168', rx: Math.PI / 2 });
  motorB.done(root);

  // ---------------------------------------------------------------- top deck + columns + canopy
  const deckB = K.batch(toon({ color: '#ffffff' }));
  deckB.box(11.6, 0.25, 4.0, 21.9, 7.02, -8.5, { color: '#9a9588' });            // deck slab (top y 7.15)
  deckB.box(11.6, 0.06, 0.3, 21.9, 7.17, -6.65, { color: yellow });               // deck edge line
  for (const [cx, cz] of [[20, -6.9], [20, -10.2], [25, -6.9], [25, -10.2]]) {
    deckB.geo(new THREE.CylinderGeometry(0.14, 0.18, 7.0, 10), cx, 3.65, cz, { color: '#8f969e' });
  }
  deckB.box(11.6, 0.1, 0.12, 21.9, 10.55, -6.6, { color: '#3b3f46' });            // canopy beams
  deckB.box(11.6, 0.1, 0.12, 21.9, 10.55, -10.4, { color: '#3b3f46' });
  deckB.done(root);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.04, 4.0), toon({ color: '#cfe4f2', transparent: true, opacity: 0.28, depthWrite: false }));
  canopy.position.set(21.9, 10.62, -8.5); root.add(canopy);
  // glass railing on the deck's south + east edges
  const railMat = toon({ color: '#cfe4f2', transparent: true, opacity: 0.35, depthWrite: false });
  const railS = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.1, 0.03), railMat); railS.position.set(21.9, 7.7, -6.55); root.add(railS);
  const railE = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.1, 4.0), railMat); railE.position.set(27.65, 7.7, -8.5); root.add(railE);

  // ---------------------------------------------------------------- live bristles (bend at the hero's ankle) + shoelace
  // work light inside the truss: the mechanism sits in the steps' shadow and reads as a
  // black void without it — a small point light just south of the step band, on only during
  // the macro cutaway (f620-1014), following the hero's step so the chain/gears stay lit
  const workLight = new THREE.PointLight(0xcfe0f0, 0, 7, 1.5);
  root.add(workLight);
  const liveBristles = new THREE.Group(); root.add(liveBristles);
  const liveTufts = [];
  for (let i = 0; i < 12; i++) {
    const tuftM = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.045, 0.004), toon({ color: '#141518' }));
    tuftM.position.set(-0.16 + i * 0.03, 0, 0); tuftM.geometry.translate(0, -0.022, 0);
    liveBristles.add(tuftM); liveTufts.push(tuftM);
  }
  const lace = new THREE.Group(); root.add(lace);
  const laceMat = toon({ color: '#f2efe6' });
  const laceSegs = [];
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6), laceMat);
    lace.add(seg); laceSegs.push(seg);
  }

  // ---------------------------------------------------------------- per-frame update
  const noseOff = new THREE.Matrix4().makeTranslation(0.19, 0.085, 0);
  const tmpM = new THREE.Matrix4();
  // chain offset from the step line: 0.35 m inside the truss on the straights, but the
  // chain WRAPS the sprockets (radius 0.45 vs loop radius 0.5), so the offset shrinks
  // to 0.02 at the middle of each turnaround arc (smooth sine blend).
  const chainOff = (s) => {
    let d = -1;
    if (s >= 16 && s < 16 + L_ARC) d = Math.sin(Math.PI * (s - 16) / L_ARC);
    else if (s >= 16 + L_ARC + 16 && s < L_LOOP) d = Math.sin(Math.PI * (s - (16 + L_ARC + 16)) / L_ARC);
    return d < 0 ? 0.35 : 0.35 + (0.02 - 0.35) * d;
  };
  function update(S, f, cam) {
    const t = f / 30, phase = ESC.speed * (t - T_BOARD); // steps anchored: a step sits at the comb at boarding
    for (let i = 0; i < N_STEPS; i++) {
      const p = loopPos(i * PITCH + phase);
      setInst(stepMesh, i, p.x, p.y - 0.08, ESC.z, p.flip);
      tmpM.copy(m4).multiply(noseOff); noseMesh.setMatrixAt(i, tmpM);
    }
    stepMesh.instanceMatrix.needsUpdate = true; noseMesh.instanceMatrix.needsUpdate = true;
    for (let j = 0; j < N_LINKS; j++) {
      const s = j * (L_LOOP / N_LINKS) + phase, p = loopPos(s), off = chainOff(((s % L_LOOP) + L_LOOP) % L_LOOP);
      const ang = Math.atan2(p.ty, p.tx);
      setInst(linkMesh, j, p.x + p.nx * off, p.y + p.ny * off, ESC.z + 0.52, ang); // chain in the skirt plane, wraps the gears
    }
    linkMesh.instanceMatrix.needsUpdate = true;
    // work light: on during the macro, following the hero's step so the chain/gears stay lit
    const hp0 = heroPos(f);
    const wl = f >= 620 && f < 1015 ? Math.min(1, (f - 620) / 15, (1015 - f) / 15) : 0;
    workLight.intensity = 3.0 * wl;
    workLight.position.set(hp0.x, hp0.y + 0.4, ESC.z + 1.5);
    for (let j = 0; j < 8; j++) {
      const d = (j * 2.0 + phase) % 16;
      let x, y;
      if (d < 1) { x = 2.0 + d; y = 0.35; } else if (d < 15) { x = 3.0 + (d - 1) * COS30; y = 0.35 + (d - 1) * SIN30; } else { x = 15.1 + (d - 15); y = 7.35; }
      setInst(studMesh, j, x, y + 1.06, ESC.z + 0.52, 0);
    }
    studMesh.instanceMatrix.needsUpdate = true;
    // gears rotate with the chain: v/r = 0.5/0.45 rad/s
    const ga = (ESC.speed * t) / 0.45;
    sprocket.rotation.z = -ga; driveGear.rotation.z = -ga;
    // near skirt + glass + rail phase out for the macro cutaway (f620-635 out fast so the
    // macro frames are fully clear, f1000-1015 back)
    let op = 1;
    if (f >= 620 && f < 635) op = 1 - (f - 620) / 15;
    else if (f >= 635 && f < 1000) op = 0;
    else if (f >= 1000 && f < 1015) op = (f - 1000) / 15;
    nearSkirtMat.opacity = op; nearSkirt.visible = op > 0.01;
    nearGlassMat.opacity = 0.32 * op; nearGlass.visible = op > 0.01;
    nearRailMat.opacity = op; nearRail.visible = op > 0.01;
    // live bristles follow the hero's step edge (south skirt, z -7.78)
    const hp = heroPos(f), hd = heroDist(f);
    const onEsc = hd > 0.2 && hd < 15.0;
    liveBristles.visible = onEsc || (f >= 30 && f <= 560);
    if (liveBristles.visible) {
      let bx, by;
      if (f < 300) { bx = 2.51 + (f >= 30 && f <= 260 ? 0.05 * Math.sin(t * 9) : 0); by = 0.38; } // right shoe rubbing at the bottom landing
      else if (f <= 560) { bx = 2.6; by = 0.38; } // hero rubbing at the bottom landing
      else { bx = hp.x; by = hp.y + 0.03; }
      liveBristles.position.set(bx, by, ESC.z + 0.52);
      liveBristles.rotation.z = Math.PI / 6 * (hd > 1 && hd < 15 ? 1 : 0);
      let bend = 0.12;
      if (f >= 30 && f <= 560) bend = 0.55 + 0.3 * Math.sin(t * 9);       // rubbing
      else if (f >= 1050 && f <= 1154) bend = 0.45 + 0.25 * Math.sin(t * 7); // toe prodding
      else if (f >= 1329 && f <= 1345) bend = 1.0;                          // tickle
      else if (f > 1345 && f < 1380) bend = Math.max(0.12, 1.0 - (f - 1345) / 35);
      for (const tu of liveTufts) tu.rotation.x = 0.9 + bend * 0.4;
    }
    // shoelace: dangles from the hero's shoe toward the gap f900-1014, tip slips in f950-970, yank f1001
    lace.visible = f >= 900 && f <= 1014 && onEsc;
    if (lace.visible) {
      const drop = f >= 950 && f < 970 ? (f - 950) / 20 : (f >= 970 ? 1 : 0);
      const yank = f >= 1001 ? -0.06 : 0;
      lace.position.set(hp.x + 0.05 + yank, hp.y - 0.02, ESC.z + 0.32);
      for (let i = 0; i < 3; i++) {
        laceSegs[i].position.set(0, -0.045 - i * 0.085, 0.02 + i * 0.03 + drop * 0.05);
        laceSegs[i].rotation.x = 0.3 + drop * 0.9;
        laceSegs[i].rotation.z = 0.15 * (i - 1);
      }
    }
  }

  K.escalator = { ESC, loopPos, heroDist, heroPos, L_LOOP };
  return { update };
}
