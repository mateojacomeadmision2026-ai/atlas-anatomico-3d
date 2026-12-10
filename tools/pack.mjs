// Convierte los GLB (meshopt) a un binario propio cuantizado + gzip, decodificable sin WebAssembly.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { gzipSync } from 'fflate';
import fs from 'fs';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
export async function pack(file) {
  const doc = await io.read(file); const parts = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const prim = mesh.listPrimitives()[0]; const pa = prim.getAttribute('POSITION'); const ia = prim.getIndices();
    const m = node.getWorldMatrix(); const n = pa.getCount(); const P = new Float32Array(n * 3); const e = [];
    for (let i = 0; i < n; i++) { pa.getElement(i, e); P[3 * i] = m[0] * e[0] + m[4] * e[1] + m[8] * e[2] + m[12]; P[3 * i + 1] = m[1] * e[0] + m[5] * e[1] + m[9] * e[2] + m[13]; P[3 * i + 2] = m[2] * e[0] + m[6] * e[1] + m[10] * e[2] + m[14]; }
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[3 * i + k]); mx[k] = Math.max(mx[k], P[3 * i + k]); }
    const Q = new Uint16Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const r = mx[k] - mn[k] || 1; Q[3 * i + k] = Math.round((P[3 * i + k] - mn[k]) / r * 65535); }
    // codificación delta por componente (comprime mejor)
    const D = new Uint16Array(n * 3); for (let k = 0; k < 3; k++) { let prev = 0; for (let i = 0; i < n; i++) { const v = Q[3 * i + k]; D[k * n + i] = (v - prev) & 0xffff; prev = v; } }
    const I = ia.getArray(); const big = n > 65535; const ID = big ? new Uint32Array(I.length) : new Uint16Array(I.length);
    let prev = 0; for (let i = 0; i < I.length; i++) { ID[i] = big ? (I[i] - prev) >>> 0 : (I[i] - prev) & 0xffff; prev = I[i]; }
    parts.push({ name: node.getName(), n, ni: I.length, big, mn, mx, D, ID });
  }
  const header = JSON.stringify(parts.map(p => ({ name: p.name, n: p.n, ni: p.ni, big: p.big, mn: p.mn, mx: p.mx })));
  const hb = new TextEncoder().encode(header);
  let size = 4 + hb.length; size = (size + 3) & ~3; for (const p of parts) { size += p.D.byteLength; size = (size + 3) & ~3; size += p.ID.byteLength; size = (size + 3) & ~3; }
  const out = new Uint8Array(size); new DataView(out.buffer).setUint32(0, hb.length, true); out.set(hb, 4); let off = (4 + hb.length + 3) & ~3;
  for (const p of parts) { out.set(new Uint8Array(p.D.buffer), off); off = (off + p.D.byteLength + 3) & ~3; out.set(new Uint8Array(p.ID.buffer), off); off = (off + p.ID.byteLength + 3) & ~3; }
  return gzipSync(out, { level: 9 });
}
if (process.argv[2]) for (const n of ['male-lite', 'female-lite', 'male-full', 'female-full']) { const b = await pack(`assets/${n}.glb`); fs.writeFileSync(`assets/${n}.bin.gz`, b); console.log(n, (b.length / 1024).toFixed(0) + ' KB', 'glb', (fs.statSync(`assets/${n}.glb`).size / 1024).toFixed(0)); }
