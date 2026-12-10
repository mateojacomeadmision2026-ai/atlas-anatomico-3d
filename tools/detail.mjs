// Prepara el modelo detallado (BodyParts3D, ~1650 piezas) para hombre y mujer.
// 1) separa cada pieza, 2) simplifica con meshoptimizer según su tipo, 3) genera la versión femenina
// deformando cada vértice con el campo de desplazamiento entre el cuerpo masculino y el femenino de open-anatomy-3d
// (mismas mallas y misma topología en ambos sexos), 4) empaqueta (cuantizado + delta + gzip).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { gzipSync } from 'fflate';
import fs from 'fs';
await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const SCR = process.env.ATLAS_SOURCES || '/tmp/claude-0/-home-user/917cfe12-61c9-5eb8-ab3f-c2749934e9bb/scratchpad/dl'; // carpeta con los paquetes de origen descargados
const DD = SCR + '/bussola/package/detail', OA = SCR + '/oa3d/package/models';
const cat = {}; for (const f of ['skeleton', 'skeleton-extra', 'muscles', 'organs', 'vessels', 'nerves', 'joints']) for (const it of JSON.parse(fs.readFileSync(`${DD}/${f}-catalog.json`))) cat[it.key] = it;
const SCALE = +(process.argv[2] || 1);

function worldPos(node) {
  const prim = node.getMesh().listPrimitives()[0]; const pa = prim.getAttribute('POSITION'); const m = node.getWorldMatrix(); const n = pa.getCount(); const P = new Float32Array(n * 3); const e = [];
  for (let i = 0; i < n; i++) { pa.getElement(i, e); P[3 * i] = m[0] * e[0] + m[4] * e[1] + m[8] * e[2] + m[12]; P[3 * i + 1] = m[1] * e[0] + m[5] * e[1] + m[9] * e[2] + m[13]; P[3 * i + 2] = m[2] * e[0] + m[6] * e[1] + m[10] * e[2] + m[14]; }
  return { P, prim, n };
}
function compact(P, I) { const map = new Map(); const out = []; const idx = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) { let v = map.get(I[i]); if (v === undefined) { v = map.size; map.set(I[i], v); out.push(P[3 * I[i]], P[3 * I[i] + 1], P[3 * I[i] + 2]); } idx[i] = v; } return { pos: new Float32Array(out), idx }; }
function weld(pos, idx) { const map = new Map(); const out = []; const remap = new Uint32Array(pos.length / 3); for (let v = 0; v < pos.length / 3; v++) { const k = `${Math.round(pos[3 * v] * 1e5)},${Math.round(pos[3 * v + 1] * 1e5)},${Math.round(pos[3 * v + 2] * 1e5)}`; let j = map.get(k); if (j === undefined) { j = map.size; map.set(k, j); out.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]); } remap[v] = j; } const I = new Uint32Array(idx.length); for (let i = 0; i < idx.length; i++) I[i] = remap[idx[i]]; return { pos: new Float32Array(out), idx: I }; }

const parts = [];
for (const f of ['skeleton', 'skeleton-extra', 'muscles', 'organs', 'vessels', 'nerves', 'joints']) {
  const doc = await io.read(`${DD}/${f}-male.glb`);
  for (const node of doc.getRoot().listNodes().filter(n => n.getMesh())) {
    const { P, prim, n } = worldPos(node); const I = prim.getIndices().getArray();
    const pa = prim.getAttribute('_PART');
    if (!pa) { parts.push({ key: node.getName(), ...compact(P, I) }); continue; }
    const names = node.getExtras().parts; const pv = new Uint32Array(n); const e = [];
    for (let i = 0; i < n; i++) { pa.getElement(i, e); pv[i] = Math.round(e[0]); }
    const tris = names.map(() => []);
    for (let t = 0; t < I.length; t += 3) tris[pv[I[t]]].push(I[t], I[t + 1], I[t + 2]);
    names.forEach((k, j) => { if (tris[j].length) parts.push({ key: k, ...compact(P, tris[j]) }); });
  }
}
// presupuesto de triángulos por tipo
const cap = { bone: 1600, tooth: 260, cartilage: 260, disk: 220, muscle: 900, organ: 1100, brain: 900, artery: 420, vein: 420, nerve: 420, ligament: 300 };
const special = { fma52734: 2.2, fma52788: 2, fma52789: 2, fma52735: 2.2, fma52737: 2, fma52738: 2, fma52736: 2, fma52748: 2.5, fma53672: 2.5, fma53673: 2.5, fma7088: 3, fma7197: 2 };
let tot0 = 0, tot = 0;
for (const p of parts) {
  const c = cat[p.key] || { kind: 'organ' }; const w = weld(p.pos, p.idx); p.pos = w.pos; p.idx = w.idx;
  const tris = p.idx.length / 3; tot0 += tris;
  // vasos y nervios: el presupuesto crece con la longitud para no aplanar los tubos largos
  let lenF = 1; if (['artery', 'vein', 'nerve'].includes(c.kind)) { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.pos[i + k]); mx[k] = Math.max(mx[k], p.pos[i + k]); } lenF = Math.min(4, Math.max(1, Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 0.12)); }
  const target = Math.max(40, Math.round((cap[c.kind] || 600) * (special[p.key] || 1) * SCALE * lenF));
  if (tris > target) {
    let r = MeshoptSimplifier.simplify(p.idx, p.pos, 3, target * 3, 0.05, ['LockBorder'].filter(() => false));
    if (r[0].length / 3 > target * 1.6) r = MeshoptSimplifier.simplify(p.idx, p.pos, 3, target * 3, 1.0); // sin «sloppy»: evita picos y grietas
    const cc = compact(p.pos, r[0]); p.pos = cc.pos; p.idx = cc.idx;
  }
  tot += p.idx.length / 3; if (p.idx.length / 3 > target * 2) (globalThis.BIG ||= []).push([p.key, c.kind, tris, target, p.idx.length / 3]);
}
if (globalThis.BIG) { BIG.sort((a, b) => b[4] - a[4]); console.log('over', BIG.length, JSON.stringify(BIG.slice(0, 12))); }
console.log('parts', parts.length, 'tris', tot0, '->', tot);

// ---------- ajuste hombre → mujer por región ----------
// Cada pieza detallada pertenece a un grupo del modelo base (p. ej. "skull", "femur_l").
// Se aplica la transformación afín por ejes que lleva la caja del grupo masculino a la del grupo femenino.
async function boxes(file) { const doc = await io.read(file); const out = {}; for (const node of doc.getRoot().listNodes().filter(n => n.getMesh())) { const { P } = worldPos(node); const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); } out[node.getName()] = { mn, mx }; } return out; }
const bm = await boxes(`${OA}/anatomy-male.glb`), bf = await boxes(`${OA}/anatomy-female.glb`);
// corrige mamas con lateralidad invertida (no afecta a piezas masculinas) y nombres duplicados
for (const b of [bm, bf]) for (const k of Object.keys(b)) if (/_\d+$/.test(k)) b[k.replace(/_\d+$/, '')] = b[k];
function xform(group) {
  const a = bm[group], b = bf[group]; if (!a || !b) return null;
  const sc = [0, 1, 2].map(k => { const ma = a.mx[k] - a.mn[k], fb = b.mx[k] - b.mn[k]; return ma > 0.004 ? fb / ma : 1; });
  return (x, k) => b.mn[k] + (x - a.mn[k]) * sc[k];
}
const MALE_ONLY = /\btestic|\btestis|penis|scrot|seminal|deferen|epididym|prostat|corpus cavernosum|corpus spongiosum|glans|bulbourethral/i;
const female = [];
for (const p of parts) {
  const c = cat[p.key] || {}; if (MALE_ONLY.test(c.label || '') || ['reproductive', 'prostate'].includes(c.group)) continue;
  const f = xform(c.group); if (!f) { console.log('sin grupo femenino', p.key, c.group); continue; }
  const pos = new Float32Array(p.pos.length);
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) pos[i + k] = f(p.pos[i + k], k);
  female.push({ key: p.key, pos, idx: p.idx });
}
console.log('female parts', female.length);

function packParts(list) {
  const enc = list.map(p => {
    const n = p.pos.length / 3; const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.pos[3 * i + k]); mx[k] = Math.max(mx[k], p.pos[3 * i + k]); }
    const D = new Uint16Array(n * 3); for (let k = 0; k < 3; k++) { let prev = 0; for (let i = 0; i < n; i++) { const r = mx[k] - mn[k] || 1; const v = Math.round((p.pos[3 * i + k] - mn[k]) / r * 65535); D[k * n + i] = (v - prev) & 0xffff; prev = v; } }
    const big = n > 65535; const ID = big ? new Uint32Array(p.idx.length) : new Uint16Array(p.idx.length); let prev = 0;
    for (let i = 0; i < p.idx.length; i++) { ID[i] = big ? (p.idx[i] - prev) >>> 0 : (p.idx[i] - prev) & 0xffff; prev = p.idx[i]; }
    return { name: p.key, n, ni: p.idx.length, big, mn: mn.map(v => +v.toFixed(5)), mx: mx.map(v => +v.toFixed(5)), D, ID };
  });
  const hb = new TextEncoder().encode(JSON.stringify(enc.map(({ D, ID, ...h }) => h)));
  let size = (4 + hb.length + 3) & ~3; for (const p of enc) { size = (size + p.D.byteLength + 3) & ~3; size = (size + p.ID.byteLength + 3) & ~3; }
  const out = new Uint8Array(size); new DataView(out.buffer).setUint32(0, hb.length, true); out.set(hb, 4); let off = (4 + hb.length + 3) & ~3;
  for (const p of enc) { out.set(new Uint8Array(p.D.buffer), off); off = (off + p.D.byteLength + 3) & ~3; out.set(new Uint8Array(p.ID.buffer), off); off = (off + p.ID.byteLength + 3) & ~3; }
  return gzipSync(out, { level: 9 });
}
for (const [n, l] of [['male', parts], ['female', female]]) { const b = packParts(l); fs.writeFileSync(`assets/detail-${n}.bin.gz`, b); console.log(n, (b.length / 1024).toFixed(0) + ' KB'); }

// ---------- cobertura: qué grupos del modelo base quedan cubiertos por las piezas detalladas ----------
{
  const OAm = `${OA}/anatomy-male.glb`; const doc = await io.read(OAm); const coarseP = {};
  for (const node of doc.getRoot().listNodes().filter(n => n.getMesh())) coarseP[node.getName().replace(/_\d+$/, '')] = worldPos(node).P;
  const byGroup = {}; for (const p of parts) { const g = (cat[p.key] || {}).group; if (g) (byGroup[g] ||= []).push(p); }
  const res = {};
  for (const [g, ps] of Object.entries(byGroup)) {
    const C = coarseP[g]; if (!C) continue;
    const cs = 0.006; const grid = new Set();
    for (const p of ps) for (let i = 0; i < p.pos.length; i += 3) grid.add(`${Math.floor(p.pos[i] / cs)},${Math.floor(p.pos[i + 1] / cs)},${Math.floor(p.pos[i + 2] / cs)}`);
    let hit = 0, tot = 0;
    for (let i = 0; i < C.length; i += 15) { tot++; const x = Math.floor(C[i] / cs), y = Math.floor(C[i + 1] / cs), z = Math.floor(C[i + 2] / cs); let ok = false; for (let a = -1; a <= 1 && !ok; a++) for (let b = -1; b <= 1 && !ok; b++) for (let c = -1; c <= 1 && !ok; c++) if (grid.has(`${x + a},${y + b},${z + c}`)) ok = true; if (ok) hit++; }
    res[g] = +(hit / tot).toFixed(3);
  }
  fs.writeFileSync('src/data/detail-cover.js', '// Fracción de la superficie de cada grupo base cubierta por piezas detalladas (generado por tools/detail.mjs)\nexport default ' + JSON.stringify(res) + ';\n');
  console.log('coverage', JSON.stringify(res));
}
