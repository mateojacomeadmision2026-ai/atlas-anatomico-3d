// Extrae las estructuras de Z-Anatomy (calidad "economy"), las separa por malla y guarda un volcado intermedio.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import fs from 'fs';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const R = process.argv[2], OUT = process.argv[3];
const m = JSON.parse(fs.readFileSync(`${R}/manifest.json`));
const SKIP = new Set(['regions', 'insertions']);
const meshToStruct = new Map();
for (const s of m.structures) if (s.meshes) for (const i of s.meshes) meshToStruct.set(i, s.id);
const meshes = new Map(); // meshIndex -> {pos[], idx[]}
for (const ch of m.chunks) {
  if (SKIP.has(ch.system)) continue;
  const doc = await io.read(`${R}/${ch.files.economy.path}`);
  for (const node of doc.getRoot().listNodes().filter(n => n.getMesh())) {
    const prim = node.getMesh().listPrimitives()[0]; const pa = prim.getAttribute('POSITION'), ia = prim.getAttribute('_ID');
    const mtx = node.getWorldMatrix(); const n = pa.getCount(); const P = new Float32Array(n * 3); const M = new Uint32Array(n); const e = [];
    for (let i = 0; i < n; i++) { pa.getElement(i, e); P[3 * i] = mtx[0] * e[0] + mtx[4] * e[1] + mtx[8] * e[2] + mtx[12]; P[3 * i + 1] = mtx[1] * e[0] + mtx[5] * e[1] + mtx[9] * e[2] + mtx[13]; P[3 * i + 2] = mtx[2] * e[0] + mtx[6] * e[1] + mtx[10] * e[2] + mtx[14]; ia.getElement(i, e); M[i] = e[0]; }
    const I = prim.getIndices().getArray();
    for (let t = 0; t < I.length; t += 3) {
      const mi = M[I[t]]; let g = meshes.get(mi); if (!g) meshes.set(mi, g = { map: new Map(), pos: [], idx: [] });
      for (let k = 0; k < 3; k++) { const v = I[t + k]; let j = g.map.get(v); if (j === undefined) { j = g.map.size; g.map.set(v, j); g.pos.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]); } g.idx.push(j); }
    }
  }
}
// agrupa mallas por estructura
const structs = {};
for (const [mi, g] of meshes) {
  const sid = meshToStruct.get(mi); if (!sid) continue;
  const s = structs[sid] ||= { pos: [], idx: [] }; const off = s.pos.length / 3;
  for (const v of g.pos) s.pos.push(v); for (const i of g.idx) s.idx.push(i + off);
}
const ids = Object.keys(structs); let tri = 0; for (const k of ids) tri += structs[k].idx.length / 3;
console.log('structures', ids.length, 'triangles', tri);
// volcado binario simple: JSON de cabecera + Float32/Uint32
const head = []; const bufs = [];
for (const k of ids) { const s = structs[k]; const p = new Float32Array(s.pos), i = new Uint32Array(s.idx); head.push({ id: k, n: p.length / 3, ni: i.length }); bufs.push(Buffer.from(p.buffer), Buffer.from(i.buffer)); }
fs.writeFileSync(OUT + '.json', JSON.stringify(head)); fs.writeFileSync(OUT + '.bin', Buffer.concat(bufs));
