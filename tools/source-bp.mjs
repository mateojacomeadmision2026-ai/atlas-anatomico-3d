import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import fs from 'fs';
import {compact} from './meshlib.mjs';
export async function bodySource(SRC){
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const DD = SRC + '/bussola/package/detail'; const cat = {}; const srcBP = {};
for (const f of ['skeleton', 'skeleton-extra', 'muscles', 'organs', 'vessels', 'nerves', 'joints']) {
  for (const it of JSON.parse(fs.readFileSync(`${DD}/${f}-catalog.json`))) cat[it.key] = it;
  const doc = await io.read(`${DD}/${f}-male.glb`);
  for (const node of doc.getRoot().listNodes().filter(n => n.getMesh())) {
    const prim = node.getMesh().listPrimitives()[0]; const pa = prim.getAttribute('POSITION'); const m = node.getWorldMatrix(); const n = pa.getCount(); const P = new Float32Array(n * 3); const e = [];
    for (let i = 0; i < n; i++) { pa.getElement(i, e); for (let k = 0; k < 3; k++) P[3 * i + k] = m[k] * e[0] + m[4 + k] * e[1] + m[8 + k] * e[2] + m[12 + k]; }
    const I = prim.getIndices().getArray(); const part = prim.getAttribute('_PART');
    if (!part) { srcBP[node.getName()] = compact(P, I); continue; }
    const names = node.getExtras().parts; const pv = new Uint32Array(n); for (let i = 0; i < n; i++) { part.getElement(i, e); pv[i] = Math.round(e[0]); }
    const tris = names.map(() => []); for (let t = 0; t < I.length; t += 3) tris[pv[I[t]]].push(I[t], I[t + 1], I[t + 2]);
    names.forEach((k, j) => { if (tris[j].length) srcBP[k] = compact(P, tris[j]); });
  }
}
return {srcBP,cat};
}
