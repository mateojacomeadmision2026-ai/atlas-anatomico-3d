// Empaqueta las estructuras nuevas de Z-Anatomy (ya alineadas por tools/z-merge.py): soldar, simplificar y cuantizar.
// Además genera la tabla de transformación hombre→mujer por grupo base (src/data/sex-xform.js) que se aplica en el navegador.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { gzipSync } from 'fflate';
import fs from 'fs';
await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const SCR = process.env.ATLAS_WORK || '/tmp/claude-0/-home-user/917cfe12-61c9-5eb8-ab3f-c2749934e9bb/scratchpad'; // carpeta de trabajo (z/zal.*)
const SCALE = +(process.argv[2] || 1);
const src = fs.readFileSync('src/data/z-names.js', 'utf8');
const ZN = JSON.parse(src.match(/ZN = (\{.*?\});\nexport/s)[1]);
const head = JSON.parse(fs.readFileSync(SCR + '/z/zal.json')); const buf = fs.readFileSync(SCR + '/z/zal.bin');
function compact(P, I) { const map = new Map(); const out = []; const idx = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) { let v = map.get(I[i]); if (v === undefined) { v = map.size; map.set(I[i], v); out.push(P[3 * I[i]], P[3 * I[i] + 1], P[3 * I[i] + 2]); } idx[i] = v; } return { pos: new Float32Array(out), idx }; }
function weld(pos, idx) { const map = new Map(); const out = []; const remap = new Uint32Array(pos.length / 3); for (let v = 0; v < pos.length / 3; v++) { const k = `${Math.round(pos[3 * v] * 2e4)},${Math.round(pos[3 * v + 1] * 2e4)},${Math.round(pos[3 * v + 2] * 2e4)}`; let j = map.get(k); if (j === undefined) { j = map.size; map.set(k, j); out.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]); } remap[v] = j; } const I = []; for (let i = 0; i < idx.length; i += 3) { const a = remap[idx[i]], b = remap[idx[i + 1]], c = remap[idx[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); } return { pos: new Float32Array(out), idx: new Uint32Array(I) }; }
// algunas mallas traen dos capas casi coincidentes (p. ej. oblicuo externo): se quita la segunda para evitar parpadeo
function dropDoubles(p) {
  // quita triángulos duplicados y la «cara trasera» de láminas muy finas (dos capas a < 1,2 mm con normales paralelas/opuestas)
  const cs = 0.0012, grid = new Map(), out = [], C = [], Nn = [];
  const tri = t => { const a = p.idx[t], b = p.idx[t + 1], c = p.idx[t + 2]; const P = p.pos;
    const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2], vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    return [(P[3 * a] + P[3 * b] + P[3 * c]) / 3, (P[3 * a + 1] + P[3 * b + 1] + P[3 * c + 1]) / 3, (P[3 * a + 2] + P[3 * b + 2] + P[3 * c + 2]) / 3, nx / l, ny / l, nz / l]; };
  for (let t = 0; t < p.idx.length; t += 3) {
    const [x, y, z, nx, ny, nz] = tri(t); const gx = Math.floor(x / cs), gy = Math.floor(y / cs), gz = Math.floor(z / cs); let dup = false;
    for (let a = -1; a <= 1 && !dup; a++) for (let b = -1; b <= 1 && !dup; b++) for (let c = -1; c <= 1 && !dup; c++) {
      const L = grid.get(`${gx + a},${gy + b},${gz + c}`); if (!L) continue;
      for (const j of L) { const q = C[j]; const dd = Math.hypot(q[0] - x, q[1] - y, q[2] - z), dt = q[3] * nx + q[4] * ny + q[5] * nz; if ((dd < 0.0003 && dt > 0.9) || (dd < cs && dt < -0.85 && Math.abs((x - q[0]) * q[3] + (y - q[1]) * q[4] + (z - q[2]) * q[5]) > 0.6 * dd)) { dup = true; break; } }
    }
    if (dup) continue;
    const k = `${gx},${gy},${gz}`; let L = grid.get(k); if (!L) grid.set(k, L = []); L.push(C.length); C.push([x, y, z, nx, ny, nz]);
    out.push(p.idx[t], p.idx[t + 1], p.idx[t + 2]);
  }
  return out.length === p.idx.length ? p : compact(p.pos, new Uint32Array(out));
}
// suavizado de Taubin (λ/μ): quita rugosidad sin encoger la pieza; los bordes abiertos quedan fijos
function taubin(p, iters = 6, lam = 0.5, mu = -0.53) {
  const n = p.pos.length / 3, nb = Array.from({ length: n }, () => new Set()), edge = new Map();
  for (let t = 0; t < p.idx.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = p.idx[t + k], b = p.idx[t + (k + 1) % 3]; nb[a].add(b); nb[b].add(a); const e = a < b ? a * n + b : b * n + a; edge.set(e, (edge.get(e) || 0) + 1);
  }
  const fixed = new Uint8Array(n); for (const [e, c] of edge) if (c === 1) { fixed[Math.floor(e / n)] = 1; fixed[e % n] = 1; }
  const P = p.pos, T = new Float32Array(P.length);
  for (let it = 0; it < iters * 2; it++) {
    const f = it % 2 ? mu : lam;
    for (let v = 0; v < n; v++) {
      if (fixed[v] || !nb[v].size) { T[3 * v] = P[3 * v]; T[3 * v + 1] = P[3 * v + 1]; T[3 * v + 2] = P[3 * v + 2]; continue; }
      let x = 0, y = 0, z = 0; for (const u of nb[v]) { x += P[3 * u]; y += P[3 * u + 1]; z += P[3 * u + 2]; } const m = nb[v].size;
      T[3 * v] = P[3 * v] + f * (x / m - P[3 * v]); T[3 * v + 1] = P[3 * v + 1] + f * (y / m - P[3 * v + 1]); T[3 * v + 2] = P[3 * v + 2] + f * (z / m - P[3 * v + 2]);
    }
    P.set(T);
  }
  return p;
}
// engrosa láminas finas a lo largo de la normal (los músculos de la cara cubren mejor el hueso)
function inflate(p, d) {
  const n = p.pos.length / 3, N = new Float32Array(n * 3), P = p.pos;
  for (let t = 0; t < p.idx.length; t += 3) {
    const a = p.idx[t], b = p.idx[t + 1], c = p.idx[t + 2];
    const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2], vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of [a, b, c]) { N[3 * v] += nx; N[3 * v + 1] += ny; N[3 * v + 2] += nz; }
  }
  for (let v = 0; v < n; v++) { const l = Math.hypot(N[3 * v], N[3 * v + 1], N[3 * v + 2]) || 1; for (let k = 0; k < 3; k++) P[3 * v + k] += N[3 * v + k] / l * d; }
}
// desplaza hacia fuera desde el centro del cráneo (músculos de la cara y del cuero cabelludo sobre el hueso)
const SKB = JSON.parse(fs.readFileSync('src/data/sex-xform.js', 'utf8').match(/export default (\{.*\});/s)[1]).skull;
const HC = [(SKB[0] + SKB[3]) / 2, (SKB[1] + SKB[4]) / 2 - 0.01, (SKB[2] + SKB[5]) / 2];
function pushOut(p, d) { const P = p.pos; for (let i = 0; i < P.length; i += 3) { const x = P[i] - HC[0], y = P[i + 1] - HC[1], z = P[i + 2] - HC[2]; const l = Math.hypot(x, y, z) || 1; P[i] += x / l * d; P[i + 1] += y / l * d; P[i + 2] += z / l * d; } }
const cap = { bone: 1300, tooth: 240, cartilage: 300, disk: 160, muscle: 1000, ligament: 150, fascia: 420, bursa: 90, organ: 800, brain: 520, artery: 260, vein: 260, nerve: 260, lymph: 70 };
let off = 0, tot0 = 0, tot = 0; const parts = [];
for (const h of head) {
  const P = new Float32Array(buf.buffer.slice(buf.byteOffset + off, buf.byteOffset + off + h.n * 12)); off += h.n * 12;
  const I = new Uint32Array(buf.buffer.slice(buf.byteOffset + off, buf.byteOffset + off + h.ni * 4)); off += h.ni * 4;
  const z = ZN[h.id]; if (!z) continue;
  let p = weld(P, I); tot0 += p.idx.length / 3; if (!p.idx.length) continue;
  if (ZN[h.id][3] !== 'muscle') p = dropDoubles(p);
  // tamaño: estructuras grandes (fascias, músculos anchos) reciben más triángulos
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.pos[i + k]); mx[k] = Math.max(mx[k], p.pos[i + k]); }
  const diag = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]);
  const thin = ['artery', 'vein', 'nerve'].includes(z[3]);
  const sz = thin ? Math.min(4, Math.max(0.8, diag / 0.12)) : Math.min(2.2, Math.max(0.6, Math.sqrt(diag / 0.12)));
  const headM = z[3] === 'muscle' && (z[4] === 'zg_muscles_of_head' || z[7].tg === 'zg_muscles_of_head');
  const target = Math.max(headM ? 1200 : 36, Math.round((cap[z[3]] || 300) * sz * SCALE * (headM ? 3 : 1)));
  if (p.idx.length / 3 > target) {
    let r = MeshoptSimplifier.simplify(p.idx, p.pos, 3, target * 3, 0.04);
    if (r[0].length / 3 > target * 1.6) r = MeshoptSimplifier.simplify(p.idx, p.pos, 3, target * 3, 0.1);
    if (r[0].length >= 3) p = compact(p.pos, r[0]);
  }
  if (['muscle', 'organ', 'fascia', 'brain'].includes(z[3])) p = taubin(p);
  if (z[3] === 'muscle' && (z[4] === 'zg_muscles_of_head' || z[7].tg === 'zg_muscles_of_head')) pushOut(p, 0.0025);
  tot += p.idx.length / 3; parts.push({ key: h.id, ...p });
}
console.log('z parts', parts.length, 'tris', tot0, '->', tot);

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
  const out = new Uint8Array(size); new DataView(out.buffer).setUint32(0, hb.length, true); out.set(hb, 4); let o = (4 + hb.length + 3) & ~3;
  for (const p of enc) { out.set(new Uint8Array(p.D.buffer), o); o = (o + p.D.byteLength + 3) & ~3; out.set(new Uint8Array(p.ID.buffer), o); o = (o + p.ID.byteLength + 3) & ~3; }
  return gzipSync(out, { level: 9 });
}
// ordenar por sistema mejora la compresión
parts.sort((a, b) => (ZN[a.key][3] + a.key).localeCompare(ZN[b.key][3] + b.key));
const b = packParts(parts); fs.writeFileSync('assets/z-male.bin.gz', b); console.log('z-male', (b.length / 1024).toFixed(0) + ' KB');

// ---------- tabla hombre → mujer por grupo base (cajas de open-anatomy-3d) ----------
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const OA = SCR + '/dl/oa3d/package/models';
async function boxes(path) {
  const doc = await io.read(path); const out = {};
  for (const node of doc.getRoot().listNodes().filter(n => n.getMesh())) {
    const pa = node.getMesh().listPrimitives()[0].getAttribute('POSITION'); const m = node.getWorldMatrix(); const e = []; const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < pa.getCount(); i++) { pa.getElement(i, e); const w = [0, 1, 2].map(k => m[k] * e[0] + m[4 + k] * e[1] + m[8 + k] * e[2] + m[12 + k]); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], w[k]); mx[k] = Math.max(mx[k], w[k]); } }
    out[node.getName()] = { mn, mx };
  }
  for (const k of Object.keys(out)) if (/_\d+$/.test(k)) out[k.replace(/_\d+$/, '')] = out[k];
  return out;
}
const bm = await boxes(`${OA}/anatomy-male.glb`), bf = await boxes(`${OA}/anatomy-female.glb`);
const X = {};
for (const g of Object.keys(bm)) if (bf[g] && !/_\d+$/.test(g)) X[g] = [...bm[g].mn, ...bm[g].mx, ...bf[g].mn, ...bf[g].mx].map(v => +v.toFixed(4));
fs.writeFileSync('src/data/sex-xform.js', '// Cajas por grupo base (hombre → mujer) de open-anatomy-3d: [mnH(3), mxH(3), mnM(3), mxM(3)]. Generado por tools/z-pack.mjs\nexport default ' + JSON.stringify(X) + ';\n');
console.log('xform groups', Object.keys(X).length);
