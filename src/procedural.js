// Estructuras generadas por código para completar lo que la base BodyParts3D no trae:
// tiroides, paratiroides, pineal, hipotálamo, sistema linfático, nervios periféricos,
// sistema autónomo, oído interno, olfato, pelo, ligamentos, vías biliares, uretra,
// médula espinal completa y embarazo. Todo se coloca a partir de las cajas
// envolventes y los centros articulares de cada modelo (hombre / mujer).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a.clone().lerp(b, t);

function tube(pts, r, seg) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const g = new THREE.TubeGeometry(curve, seg || Math.max(12, pts.length * 10), r, 7, false);
  return g;
}
// tubo con radio variable (r0 -> r1)
function taper(pts, r0, r1, seg) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const n = seg || Math.max(16, pts.length * 10); const rs = 7;
  const frames = curve.computeFrenetFrames(n, false);
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n; const p = curve.getPointAt(t); const r = r0 + (r1 - r0) * t;
    const N = frames.normals[i], B = frames.binormals[i];
    for (let j = 0; j < rs; j++) { const a = j / rs * Math.PI * 2; const c = Math.cos(a), s = Math.sin(a); pos.push(p.x + r * (c * N.x + s * B.x), p.y + r * (c * N.y + s * B.y), p.z + r * (c * N.z + s * B.z)); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < rs; j++) { const a = i * rs + j, b = i * rs + (j + 1) % rs, c = (i + 1) * rs + j, d = (i + 1) * rs + (j + 1) % rs; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}
function ell(c, rx, ry, rz, w = 14, h = 10) {
  const g = new THREE.SphereGeometry(1, w, h); g.scale(rx, ry ?? rx, rz ?? rx); g.translate(c.x, c.y, c.z); return g;
}
function clean(g) { const n = new THREE.BufferGeometry(); n.setAttribute('position', g.attributes.position); if (g.index) n.setIndex(g.index); return n; }
function merge(gs) { const m = mergeGeometries(gs.filter(Boolean).map(g => clean(g.index ? g : g)), false); m.computeVertexNormals(); return m; }
function mesh(g) { return new THREE.Mesh(g); }
function beads(pts, r, jitter = 0, seed = 1) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5;
  return pts.map(p => ell(V(p.x + rnd() * jitter, p.y + rnd() * jitter, p.z + rnd() * jitter), r * (0.7 + 0.6 * (rnd() + 0.5)), r * (0.8 + 0.5 * (rnd() + 0.5)), r * 0.8, 8, 6));
}
function along(a, b, n) { const out = []; for (let i = 0; i < n; i++) out.push(lerp(a, b, n === 1 ? 0.5 : i / (n - 1))); return out; }
function cluster(c, spread, n, seed) { let s = seed; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647 - 0.5; const out = []; for (let i = 0; i < n; i++) out.push(V(c.x + rnd() * spread.x, c.y + rnd() * spread.y, c.z + rnd() * spread.z)); return out; }

export function buildProcedural(ctx) {
  const { box, center, joint, sex } = ctx;
  const out = []; const add = (key, g) => { if (g) out.push({ key, mesh: mesh(g) }); };
  const F = sex === 'female';
  const tra = box('trachea'), lar = box('larynx'), brs = box('brainstem'), pit = center('pituitary');
  const eyeL = center('eye_l'), eyeR = center('eye_r'), skull = box('skull'), sc = box('spinal_cord');
  const spC = box('spine_cervical'), spT = box('spine_thoracic'), spL = box('spine_lumbar'), pel = box('pelvis');
  const aor = box('aorta'), heart = box('heart'), kidL = box('kidney_l'), bron = box('bronchi'), eso = box('esophagus');
  const si = box('small_intestine'), cla = box('clavicle_l'), car = { l: box('carotid_l'), r: box('carotid_r') };
  const pha = box('pharynx'), dia = box('diaphragm'), ribs = { l: box('ribs_l'), r: box('ribs_r') };
  const traC = tra.getCenter(V()); const traTop = tra.max.y;
  const scale = F ? 0.94 : 1; // la mujer del modelo mide ~1,62 m frente a ~1,72 m

  // ---------- ENDOCRINO ----------
  {
    const y = traTop - 0.03 * scale, z = traC.z + 0.013;
    const lobes = [-1, 1].map(s => ell(V(traC.x + s * 0.017 * scale, y, z), 0.0085 * scale, 0.024 * scale, 0.009 * scale));
    const isth = ell(V(traC.x, y - 0.008, z + 0.006), 0.012 * scale, 0.006 * scale, 0.004 * scale);
    add('p_thyroid', merge([...lobes, isth]));
    const pts = []; for (const s of [-1, 1]) for (const dy of [0.012, -0.016]) pts.push(V(traC.x + s * 0.017 * scale, y + dy * scale, traC.z + 0.002));
    add('p_parathyroid', merge(pts.map(p => ell(p, 0.0032, 0.0042, 0.0028, 8, 6))));
  }
  {
    const bc = brs.getCenter(V());
    add('p_pineal', merge([ell(V(bc.x, brs.max.y + 0.006, bc.z - 0.006), 0.0045, 0.0035, 0.006, 10, 8)]));
    add('p_hypothalamus', merge([ell(V(pit.x, pit.y + 0.014, pit.z - 0.004), 0.009, 0.0065, 0.01, 12, 8)]));
  }

  // ---------- SENTIDOS ----------
  const eyeC = lerp(eyeL, eyeR, 0.5);
  {
    const ob = [-1, 1].map(s => taper([V(s * 0.006, pit.y + 0.008, pit.z + 0.052), V(s * 0.0065, pit.y + 0.009, pit.z + 0.035), V(s * 0.01, pit.y + 0.008, pit.z + 0.012)], 0.0038, 0.0018, 24));
    add('p_olfactory', merge(ob));
    add('p_nasal_cavity', merge([ell(V(eyeC.x, eyeC.y - 0.03 * scale, eyeC.z + 0.005), 0.012, 0.024 * scale, 0.034 * scale, 14, 10)]));
    const skC = skull.getCenter(V()); const bc = brs.getCenter(V());
    for (const [side, s] of [['l', 1], ['r', -1]]) {
      const c = V(s * (skull.max.x - skull.min.x) * 0.31, eyeC.y - 0.012, bc.z - 0.002);
      const gs = [];
      // cóclea: espiral de 2,5 vueltas
      const sp = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 5, r = 0.0055 * (1 - 0.65 * t); sp.push(V(c.x - s * 0.006 + s * 0.001 * t * 4, c.y - 0.004 + r * Math.sin(a), c.z + 0.009 + r * Math.cos(a))); }
      gs.push(taper(sp, 0.0016, 0.0007, 60));
      // conductos semicirculares (anterior, posterior, lateral)
      const canal = (n, u) => { const g = new THREE.TorusGeometry(0.0045, 0.0006, 6, 24); g.lookAt(n); g.translate(c.x + u.x, c.y + u.y, c.z + u.z); return g; };
      gs.push(canal(V(0.6 * s, 0, 1), V(s * 0.001, 0.005, 0.002)), canal(V(0.6 * s, 0, -1).normalize(), V(s * 0.003, 0.004, -0.006)), canal(V(0, 1, 0), V(s * 0.006, 0, -0.002)));
      gs.push(ell(V(c.x, c.y, c.z), 0.003, 0.003, 0.004, 8, 6)); // vestíbulo
      add('p_inner_ear_' + side, merge(gs));
      // cadena de huesecillos / oído medio
      add('p_middle_ear_' + side, merge([ell(V(c.x + s * 0.012, c.y + 0.001, c.z + 0.003), 0.0035, 0.004, 0.0035, 8, 6), ell(V(c.x + s * 0.009, c.y - 0.001, c.z + 0.002), 0.0016, 0.003, 0.0016, 6, 5)]));
    }
  }

  // ---------- TEGUMENTARIO: pelo del cuero cabelludo ----------
  {
    const c = skull.getCenter(V()); const rx = (skull.max.x - skull.min.x) / 2 + 0.013, ry = (skull.max.y - skull.min.y) / 2 + 0.012, rz = (skull.max.z - skull.min.z) / 2 + 0.013;
    const g = new THREE.SphereGeometry(1, 28, 18, 0, Math.PI * 2, 0, F ? Math.PI * 0.62 : Math.PI * 0.46);
    // ligera inclinación: más bajo por detrás
    g.rotateX(-0.42); g.scale(rx, ry, rz); g.translate(c.x, c.y + 0.012, c.z - 0.006);
    add('p_hair', g);
  }

  // ---------- NERVIOSO: médula espinal completa ----------
  const canalZ = (y) => {
    if (y > spC.min.y) return sc ? sc.getCenter(V()).z : (spC.min.z + spC.max.z) / 2;
    if (y > spT.min.y) return spT.max.z - (spT.max.z - spT.min.z) * 0.47;
    return spL.max.z - (spL.max.z - spL.min.z) * 0.6;
  };
  const yTop = brs.min.y + 0.004, yConus = spL.max.y - 0.03 * scale;
  {
    const pts = []; for (let i = 0; i <= 14; i++) { const y = yTop + (yConus - yTop) * i / 14; pts.push(V(0, y, canalZ(y))); }
    const cord = taper(pts, 0.0062, 0.0035, 120);
    const sac = pel.max.y - 0.07 * scale; const tail = [];
    for (let k = -2; k <= 2; k++) tail.push(tube([V(0, yConus, canalZ(yConus)), V(k * 0.002, (yConus + sac) / 2, canalZ((yConus + sac) / 2)), V(k * 0.004, sac, pel.min.z + 0.03 + (F ? 0.0 : 0))], 0.0011, 20));
    add('spinal_cord', merge([cord, ...tail]));
  }

  // ---------- SISTEMA NERVIOSO AUTÓNOMO ----------
  {
    const chains = []; const gang = [];
    for (const s of [-1, 1]) {
      const pts = []; const y0 = brs.min.y - 0.035, y1 = pel.max.y - 0.1 * scale;
      for (let i = 0; i <= 18; i++) {
        const y = y0 + (y1 - y0) * i / 18; const zA = (y > spC.min.y ? (spC.max.z) : y > spT.min.y ? spT.max.z : spL.max.z);
        pts.push(V(s * (y > spT.min.y ? 0.022 : 0.026) * scale, y, zA - 0.01));
      }
      chains.push(tube(pts, 0.0011, 120));
      pts.forEach((p, i) => { if (i % 2 === 0 || i < 3) gang.push(ell(p, i === 0 ? 0.0035 : 0.0022, i === 0 ? 0.008 : 0.003, 0.0022, 8, 6)); });
    }
    add('p_sympathetic', merge([...chains, ...gang]));
    const ac = aor.getCenter(V());
    const yCel = kidL.max.y + 0.005;
    add('p_celiac', merge(cluster(V(ac.x, yCel, aor.max.z + 0.004), V(0.03, 0.012, 0.01), 9, 7).map(p => ell(p, 0.0035, 0.0028, 0.003, 8, 6))));
  }

  // ---------- NERVIOS: vago y frénico ----------
  {
    const bc = brs.getCenter(V()); const hc = heart.getCenter(V()); const ec = eso.getCenter(V()); const brc = bron.getCenter(V());
    const g = [];
    for (const [side, s] of [['l', 1], ['r', -1]]) {
      const cc = car[side] ? car[side].getCenter(V()) : V(s * 0.025, traTop, traC.z);
      g.push(tube([V(s * 0.022, brs.min.y + 0.008, bc.z), V(cc.x + s * 0.004, cc.y + 0.03, cc.z - 0.008), V(cc.x + s * 0.003, cc.y - 0.02, cc.z - 0.01), V(s * 0.02, brc.y + 0.02, brc.z - 0.012), V(ec.x + s * 0.009, brc.y - 0.04, ec.z + (s > 0 ? 0.008 : -0.008)), V(ec.x + s * 0.006, dia.max.y - 0.03, ec.z + (s > 0 ? 0.01 : -0.006)), V(ec.x + s * 0.01 + 0.02, dia.max.y - 0.06, ec.z + 0.03)], 0.0014, 110));
    }
    add('p_vagus', merge(g));
    const ph = [];
    for (const s of [-1, 1]) {
      const xH = s > 0 ? heart.max.x + 0.004 : heart.min.x - 0.004;
      ph.push(tube([V(s * 0.03, spC.getCenter(V()).y + 0.01, spC.max.z + 0.01), V(s * 0.04, traTop - 0.05, traC.z + 0.01), V(s * 0.03, tra.min.y - 0.01, traC.z + 0.02), V(xH, hc.y + 0.02, hc.z), V(xH - s * 0.005, dia.max.y - 0.005, hc.z - 0.005)], 0.0011, 80));
    }
    add('p_phrenic', merge(ph));
  }

  // ---------- NERVIOS DE LOS MIEMBROS ----------
  for (const [side, s] of [['l', 1], ['r', -1]]) {
    const SH = joint('shoulder_' + side), EL = joint('elbow_' + side), WR = joint('wrist_' + side);
    const med = V(-s, 0, 0); // hacia la línea media
    const axilla = SH.clone().add(V(-s * 0.03, -0.05, 0.01));
    const hand = WR.clone().add(WR.clone().sub(EL).multiplyScalar(0.32));
    const midArm = lerp(axilla, EL, 0.5), midFore = lerp(EL, WR, 0.5);
    const roots = [];
    for (let i = 0; i < 5; i++) { const y = spC.min.y + 0.045 - i * 0.012; roots.push(tube([V(s * 0.018, y, spC.getCenter(V()).z), V(s * 0.045, y - 0.012, spC.max.z), lerp(V(s * 0.06, cla.max.y - 0.005, cla.getCenter(V()).z - 0.02), axilla, 0.3), axilla], 0.0018, 40)); }
    add('p_brachial_plexus_' + side, merge(roots));
    add('p_median_' + side, merge([tube([axilla, midArm.clone().add(V(-s * 0.012, 0, 0.012)), EL.clone().add(V(-s * 0.012, 0.01, 0.016)), midFore.clone().add(V(0, 0, 0.012)), WR.clone().add(V(0, 0, 0.01)), hand.clone().add(V(0, 0, 0.008))], 0.0019, 70)]));
    add('p_ulnar_' + side, merge([tube([axilla, midArm.clone().add(V(-s * 0.016, 0, -0.004)), EL.clone().add(V(-s * 0.026, 0.008, -0.016)), midFore.clone().add(V(-s * 0.02, 0, 0.002)), WR.clone().add(V(-s * 0.02, 0, 0.006)), hand.clone().add(V(-s * 0.025, 0, 0.004))], 0.0017, 70)]));
    add('p_radial_' + side, merge([tube([axilla, lerp(axilla, EL, 0.3).add(V(0, 0, -0.024)), midArm.clone().add(V(s * 0.012, 0, -0.02)), EL.clone().add(V(s * 0.016, 0.03, 0.006)), EL.clone().add(V(s * 0.022, -0.01, 0.012)), midFore.clone().add(V(s * 0.022, 0, 0.008)), WR.clone().add(V(s * 0.022, 0, 0.004)), hand.clone().add(V(s * 0.02, 0.02, 0.0))], 0.0019, 80)]));

    const HP = joint('hip_' + side), KN = joint('knee_' + side), AN = joint('ankle_' + side);
    const plexL = V(s * 0.03, spL.getCenter(V()).y, spL.max.z - 0.02);
    const midTh = lerp(HP, KN, 0.5), midLeg = lerp(KN, AN, 0.5);
    add('p_femoral_' + side, merge([
      tube([plexL, V(s * 0.06, HP.y + 0.06, HP.z + 0.02), HP.clone().add(V(-s * 0.012, 0.012, 0.06)), HP.clone().add(V(-s * 0.01, -0.05, 0.065)), lerp(HP, KN, 0.45).add(V(-s * 0.02, 0, 0.055))], 0.0022, 60),
      // nervio safeno
      tube([lerp(HP, KN, 0.45).add(V(-s * 0.02, 0, 0.055)), KN.clone().add(V(-s * 0.045, 0.02, 0.0)), midLeg.clone().add(V(-s * 0.035, 0, 0.01)), AN.clone().add(V(-s * 0.03, 0.01, 0.02))], 0.0011, 60)]));
    const sacral = V(s * 0.03, pel.max.y - 0.08 * scale, pel.min.z + 0.04);
    const glut = HP.clone().add(V(-s * 0.012, -0.03, -0.075));
    const apex = KN.clone().add(V(0, 0.09, -0.04));
    add('p_sciatic_' + side, merge([tube([sacral, V(s * 0.06, HP.y + 0.03, HP.z - 0.07), glut, midTh.clone().add(V(0, 0, -0.055)), apex], 0.0032, 70)]));
    add('p_tibial_' + side, merge([tube([apex, KN.clone().add(V(0, 0, -0.05)), midLeg.clone().add(V(-s * 0.006, 0, -0.04)), AN.clone().add(V(-s * 0.025, 0.02, -0.025)), AN.clone().add(V(-s * 0.02, -0.035, 0.02))], 0.0022, 60)]));
    add('p_fibular_' + side, merge([tube([apex, KN.clone().add(V(s * 0.04, -0.02, -0.03)), KN.clone().add(V(s * 0.045, -0.06, 0.0)), midLeg.clone().add(V(s * 0.02, 0, 0.02)), AN.clone().add(V(s * 0.006, 0.01, 0.04)), AN.clone().add(V(s * 0.004, -0.03, 0.08))], 0.0017, 60)]));
  }
  // nervios intercostales
  {
    const g = []; const rb = new THREE.Box3().union(ribs.l).union(ribs.r); const rc = rb.getCenter(V());
    const rx = (rb.max.x - rb.min.x) / 2 * 0.96, rz = (rb.max.z - rb.min.z) / 2 * 0.96;
    for (let i = 0; i < 8; i++) {
      const y = rb.max.y - 0.045 - i * (rb.max.y - rb.min.y - 0.07) / 8;
      for (const s of [-1, 1]) { const pts = []; for (let a = 0; a <= 8; a++) { const th = -Math.PI / 2 + a / 8 * Math.PI * 0.92; pts.push(V(s * Math.cos(th) * rx * (0.55 + 0.45 * Math.min(1, a / 3)), y - a * 0.006, rc.z + Math.sin(th) * rz)); } g.push(tube(pts, 0.0009, 30)); }
    }
    add('p_intercostal', merge(g));
  }

  // ---------- LINFÁTICO ----------
  {
    const ln = (key, pts, r, seed) => add(key, merge(beads(pts, r, 0.004, seed)));
    const mand = box('mandible');
    for (const [side, s] of [['l', 1], ['r', -1]]) {
      const cc = car[side] ? car[side].getCenter(V()) : V(s * 0.025, traTop, traC.z);
      ln('p_ln_cervical_' + side, [...along(V(s * 0.04, mand.min.y + 0.004, cc.z - 0.004), V(cc.x + s * 0.02, cla.max.y + 0.012, cc.z), 6), V(s * 0.05, mand.min.y + 0.01, mand.max.z - 0.03), V(s * 0.03, mand.min.y + 0.008, mand.max.z - 0.02), V(s * 0.045, cla.max.y + 0.01, cc.z + 0.01)], 0.0042, s > 0 ? 3 : 5);
      const SH = joint('shoulder_' + side);
      ln('p_ln_axillary_' + side, cluster(SH.clone().add(V(-s * 0.035, -0.05, 0.0)), V(0.025, 0.04, 0.035), 9, s > 0 ? 11 : 13), 0.0045, s > 0 ? 11 : 13);
      const HP = joint('hip_' + side);
      ln('p_ln_inguinal_' + side, [...along(HP.clone().add(V(s * 0.03, 0.035, 0.05)), HP.clone().add(V(-s * 0.035, 0.0, 0.065)), 5), ...cluster(HP.clone().add(V(-s * 0.01, -0.035, 0.06)), V(0.02, 0.03, 0.015), 4, s > 0 ? 17 : 19)], 0.0042, 21);
    }
    const brc = bron.getCenter(V());
    ln('p_ln_mediastinal', [...cluster(V(brc.x, brc.y + 0.01, brc.z + 0.005), V(0.07, 0.05, 0.025), 10, 23), ...along(V(0.0, traTop - 0.06, traC.z), V(0.0, brc.y + 0.03, traC.z), 3)], 0.0045, 25);
    const ac = aor.getCenter(V()); const yb = aor.min.y + 0.01;
    const pa = []; for (const s of [-1, 1]) for (const p of along(V(ac.x + s * 0.018, kidL.max.y, aor.max.z - 0.01), V(ac.x + s * 0.016, yb, aor.max.z - 0.005), 6)) pa.push(p);
    // ilíacos
    for (const s of [-1, 1]) for (const p of along(V(s * 0.02, yb - 0.01, aor.max.z), V(s * 0.07, pel.min.y + 0.12 * scale, pel.max.z - 0.05), 4)) pa.push(p);
    ln('p_ln_abdominal', pa, 0.0045, 29);
    const sic = si.getCenter(V());
    ln('p_ln_mesenteric', cluster(V(sic.x - 0.005, sic.y + 0.03, (si.min.z + sic.z) / 2), V(0.06, 0.07, 0.02), 14, 31), 0.0036, 31);
    // conducto torácico y cisterna del quilo
    const yc = kidL.max.y - 0.01;
    const pts = [V(ac.x - 0.008, yc, aor.min.z + 0.004), V(-0.006, (yc + spT.max.y) / 2 - 0.08, spT.max.z - 0.01), V(0.004, brc.y - 0.01, spT.max.z - 0.006), V(0.012, traTop - 0.03, spT.max.z - 0.004), V(0.028, cla.max.y + 0.03, traC.z), V(0.036, cla.max.y + 0.012, traC.z + 0.01), V(0.04, cla.max.y - 0.002, traC.z + 0.016)];
    add('p_thoracic_duct', merge([tube(pts, 0.0016, 120), ell(V(ac.x - 0.008, yc - 0.01, aor.min.z + 0.004), 0.005, 0.018, 0.004, 10, 8)]));
    const pc = pha.getCenter(V());
    add('p_tonsils', merge([-1, 1].map(s => ell(V(pc.x + s * 0.013, pc.y - 0.002, pha.max.z - 0.004), 0.0045, 0.009, 0.004, 10, 8)).concat([ell(V(pc.x, pha.max.y - 0.01, pha.min.z + 0.006), 0.012, 0.006, 0.005, 10, 8)])));
  }

  // ---------- ARTICULAR: cápsulas y ligamentos ----------
  for (const j of ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle']) for (const side of ['l', 'r']) {
    const c = joint(j + '_' + side); const r = { shoulder: 0.03, elbow: 0.024, wrist: 0.02, hip: 0.035, knee: 0.032, ankle: 0.022 }[j] * scale;
    add(j + '_' + side, ell(c, r, r * (j === 'knee' ? 1.15 : 1), r * 0.95, 18, 14));
  }
  for (const [side, s] of [['l', 1], ['r', -1]]) {
    const K = joint('knee_' + side); const r = 0.0026;
    add('p_knee_lig_' + side, merge([
      tube([K.clone().add(V(-s * 0.04, 0.035, -0.008)), K.clone().add(V(-s * 0.045, 0, -0.004)), K.clone().add(V(-s * 0.04, -0.055, 0.004))], r * 1.2, 16), // LCM
      tube([K.clone().add(V(s * 0.04, 0.03, -0.012)), K.clone().add(V(s * 0.045, -0.01, -0.016)), K.clone().add(V(s * 0.038, -0.045, -0.022))], r, 16), // LCL
      tube([K.clone().add(V(s * 0.01, 0.014, -0.016)), K.clone().add(V(-s * 0.002, -0.012, 0.016))], r * 1.3, 8), // LCA
      tube([K.clone().add(V(-s * 0.01, 0.014, 0.004)), K.clone().add(V(s * 0.0, -0.016, -0.024))], r * 1.4, 8), // LCP
      tube([K.clone().add(V(0, -0.025, 0.04)), K.clone().add(V(0, -0.075, 0.035))], r * 2.2, 8), // ligamento rotuliano
    ]));
    const asis = V(s * (pel.max.x - 0.03 * scale), pel.max.y - 0.075 * scale, pel.max.z - 0.012);
    const tub = V(s * 0.022 * scale, pel.min.y + 0.075 * scale, pel.max.z - 0.004);
    add('p_inguinal_lig_' + side, merge([tube([asis, lerp(asis, tub, 0.5).add(V(0, -0.012, 0.008)), tub], 0.0022, 30)]));
  }

  // ---------- DIGESTIVO: vías biliares y conducto pancreático ----------
  {
    const gb = box('gallbladder'), pan = box('pancreas'), liv = box('liver');
    if (gb && pan) {
      const gc = gb.getCenter(V()); const head = V(pan.min.x + 0.018, pan.getCenter(V()).y - 0.006, pan.getCenter(V()).z);
      const hil = V(gc.x + 0.018, gb.max.y + 0.006, gc.z - 0.018);
      const amp = V(pan.min.x + 0.004, head.y - 0.022, head.z + 0.004);
      const g = [
        tube([hil.clone().add(V(-0.016, 0.012, 0.004)), hil], 0.0018, 10), tube([hil.clone().add(V(0.016, 0.014, -0.004)), hil], 0.0018, 10), // hepáticos
        tube([hil, lerp(hil, head, 0.45).add(V(0, 0, -0.004)), head, amp], 0.0024, 40), // colédoco
        tube([gb.max.y > 0 ? V(gc.x + 0.006, gb.max.y - 0.004, gc.z - 0.008) : gc, lerp(gc, hil, 0.6).add(V(0, -0.012, 0)), lerp(hil, head, 0.3)], 0.0015, 20), // cístico
      ];
      add('p_bile_ducts', merge(g));
      add('p_pancreatic_duct', merge([tube([V(pan.max.x - 0.012, pan.getCenter(V()).y + 0.008, pan.getCenter(V()).z), pan.getCenter(V()).add(V(0, 0.002, 0.004)), head.clone().add(V(0.006, -0.004, 0.004)), amp], 0.0013, 50)]));
    }
  }

  // ---------- URINARIO: uretra ----------
  {
    const bl = box('bladder'); const bc = bl.getCenter(V());
    const neck = V(bc.x, bl.min.y + 0.004, bc.z - 0.008);
    let pts;
    if (!F) { const pr = box('prostate').getCenter(V()); const rep = box('reproductive');
      pts = [neck, pr, V(0, pr.y - 0.035, pr.z + 0.012), V(0, pr.y - 0.045, pr.z + 0.05), V(0, rep.min.y + 0.05, rep.max.z - 0.03), V(0, rep.min.y + 0.035, rep.max.z - 0.005)]; }
    else pts = [neck, V(0, neck.y - 0.02, neck.z + 0.01), V(0, neck.y - 0.04, neck.z + 0.022)];
    add('p_urethra', merge([tube(pts, F ? 0.0028 : 0.0024, 50)]));
  }
  return out;
}

// ---------- EMBARAZO ----------
export function buildPregnancy(ctx) {
  const { box, center } = ctx;
  const pel = box('pelvis'), ut = box('uterus') || pel, spL = box('spine_lumbar');
  const sym = V(0, pel.min.y + 0.075, pel.max.z - 0.012);
  const cervix = V(0, ut.min.y - 0.004, (ut.min.z + ut.max.z) / 2 - 0.004);
  const parts = [];
  const mk = (key, g) => { const m = new THREE.Mesh(g); parts.push({ key, mesh: m }); return m; };
  const unitSphere = () => new THREE.SphereGeometry(1, 32, 22);
  const uterus = mk('preg_uterus', unitSphere());
  const sac = mk('preg_amnion', unitSphere());
  const placenta = mk('preg_placenta', (() => { const g = new THREE.CylinderGeometry(1, 0.92, 0.22, 28, 1); return g; })());
  const fetus = mk('preg_fetus', fetusGeometry());
  const cordMesh = mk('preg_cord', tube([V(0, 0, 0), V(0.01, 0.01, 0), V(0.02, 0, 0)], 0.002, 8));
  function update(week) {
    if (!week) return null;
    const w = Math.max(6, Math.min(40, week));
    // altura uterina (regla de McDonald): ~1 cm por semana sobre la sínfisis entre las 20 y 36 sem
    const fundal = w <= 12 ? 0.02 + (w - 6) * 0.004 : w <= 20 ? 0.044 + (w - 12) * 0.0145 : Math.min(0.30, 0.16 + (w - 20) * 0.0095);
    const top = sym.y + fundal;
    const h = top - cervix.y; const ry = h / 2;
    const rx = ry * (w < 14 ? 0.85 : 0.64), rz = ry * (w < 14 ? 0.8 : 0.56);
    const back = spL ? spL.max.z + 0.022 : cervix.z - 0.03; // pared posterior por delante de los cuerpos vertebrales
    const c = V(0, cervix.y + ry, w < 14 ? cervix.z + 0.005 : Math.max(cervix.z, back + rz));
    uterus.scale.set(rx, ry, rz); uterus.position.copy(c);
    const wall = Math.max(0.004, 0.012 - w * 0.0002);
    sac.scale.set(rx - wall, ry - wall, rz - wall); sac.position.copy(c);
    // placenta en la pared posterior/fúndica
    const pr = Math.max(0.012, rx * 0.62);
    placenta.scale.set(pr, Math.max(0.012, 0.03 * ry / 0.15), pr);
    placenta.position.set(c.x + rx * 0.1, c.y + ry * 0.38, c.z - rz * 0.62);
    placenta.rotation.set(-1.05, 0, 0.15);
    // feto: longitud aproximada por semana, cefálico desde la semana 32
    const k = Math.min(1, (ry - wall) * 1.55);
    fetus.scale.setScalar(k * (w < 12 ? 0.55 : 0.82));
    fetus.position.set(c.x, c.y - ry * 0.05, c.z + rz * 0.05);
    fetus.rotation.set(0.15, 0.6, w >= 32 ? Math.PI : Math.PI * 0.55);
    // cordón umbilical (hélice) de la placenta al abdomen fetal
    const a = placenta.position.clone(), b = fetus.position.clone().add(V(0, 0, rz * 0.12));
    const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; const p = lerp(a, b, t); const tw = Math.sin(t * Math.PI) * rx * 0.25; p.x += Math.cos(t * 14) * tw * 0.4; p.z += Math.sin(t * 14) * tw * 0.4 + Math.sin(t * Math.PI) * rz * 0.25; pts.push(p); }
    cordMesh.geometry.dispose(); cordMesh.geometry = tube(pts, Math.max(0.002, 0.0055 * k), 80);
    for (const p of parts) { p.mesh.updateMatrix(); }
    return { belly: { center: c.clone(), radii: V(rx + 0.01, ry + 0.012, rz + 0.016), back: (spL ? spL.max.z : c.z - rz) + 0.015 }, week: w, fundalCm: Math.round(fundal * 100) };
  }
  return { parts, update };
}

function fetusGeometry() {
  // feto en posición fetal, unidades ~1 = longitud total; la cabeza mira hacia +y antes de rotar
  const gs = [];
  gs.push(ell(V(0, 0.32, 0.03), 0.2, 0.22, 0.19, 20, 14)); // cabeza
  gs.push(ell(V(0, 0.02, -0.02), 0.19, 0.27, 0.17, 18, 12)); // tronco
  const limb = (pts, r) => gs.push(tube(pts.map(p => V(...p)), r, 20));
  limb([[0.12, 0.15, 0.04], [0.16, 0.0, 0.12], [0.06, 0.08, 0.2]], 0.045);
  limb([[-0.12, 0.15, 0.04], [-0.16, 0.0, 0.12], [-0.06, 0.08, 0.2]], 0.045);
  limb([[0.1, -0.18, 0.0], [0.14, -0.05, 0.2], [0.08, -0.26, 0.2]], 0.06);
  limb([[-0.1, -0.18, 0.0], [-0.14, -0.05, 0.2], [-0.08, -0.26, 0.2]], 0.06);
  return merge(gs);
}

// ---------- LESIONES ----------
// L: {at, kind: 'nodule'|'infarct'|'stone'|'clot'|'bulge'|'swelling'|'patch'|'plaque'|'cyst', u:[0..1,0..1,0..1] posición relativa en la caja, r: radio relativo, color}
export function buildLesion(ctx, geo, L) {
  const b = geo.boundingBox; const size = b.getSize(V()); const u = L.u || [0.5, 0.5, 0.5];
  const target = V(b.min.x + size.x * u[0], b.min.y + size.y * u[1], b.min.z + size.z * u[2]);
  // fija la lesión sobre la superficie: vértice más cercano al punto pedido
  const p = geo.attributes.position; let best = null, bd = Infinity;
  for (let i = 0; i < p.count; i += 2) { const d = (p.getX(i) - target.x) ** 2 + (p.getY(i) - target.y) ** 2 + (p.getZ(i) - target.z) ** 2; if (d < bd) { bd = d; best = i; } }
  const at = L.inside ? target : V(p.getX(best), p.getY(best), p.getZ(best));
  const R = Math.max(0.0035, (L.r || 0.12) * Math.max(size.x, size.y, size.z) * 0.5);
  let g;
  switch (L.kind) {
    case 'stone': g = merge(cluster(at, V(R, R, R), 3, 5).map(c => new THREE.DodecahedronGeometry(R * 0.45).translate(c.x, c.y, c.z))); break;
    case 'clot': g = ell(at, R * 0.6, R * 1.6, R * 0.6); break;
    case 'plaque': g = ell(at, R, R * 0.5, R * 0.8); break;
    case 'patch': case 'infarct': { const s = new THREE.SphereGeometry(R, 18, 12); const pp = s.attributes.position; for (let i = 0; i < pp.count; i++) { const k = 1 + 0.25 * Math.sin(pp.getX(i) * 90) * Math.cos(pp.getY(i) * 80); pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * k * 0.8, pp.getZ(i) * k); } s.translate(at.x, at.y, at.z); g = s; break; }
    case 'bulge': g = ell(at, R * 1.1, R * 1.4, R * 1.1, 20, 14); break;
    case 'cyst': g = merge(cluster(at, V(R * 1.5, R * 1.5, R * 1.2), L.n || 4, 9).map(c => ell(c, R * 0.5, R * 0.5, R * 0.5, 12, 8))); break;
    default: { // nódulo/tumor irregular
      const s = new THREE.IcosahedronGeometry(R, 3); const pp = s.attributes.position;
      for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i); const k = 1 + 0.22 * Math.sin(x / R * 5.1) * Math.sin(y / R * 4.3 + 1) * Math.cos(z / R * 3.7); pp.setXYZ(i, x * k, y * k, z * k); }
      s.translate(at.x, at.y, at.z); s.computeVertexNormals(); g = s;
    }
  }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color(L.color || '#5a1a1a'), roughness: 0.45, emissive: new THREE.Color(0, 0, 0), transparent: !!(L.op || L.xray), opacity: L.op || (L.xray ? 0.92 : 1), depthTest: !L.xray, depthWrite: !L.xray }));
  m.renderOrder = 20;
  return m;
}
