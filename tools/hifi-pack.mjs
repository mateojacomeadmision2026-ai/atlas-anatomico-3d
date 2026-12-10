// CORPUS 3D · fase 4: recupera resolución REAL de las mallas de origen (BodyParts3D y Z-Anatomy) en las piezas
// que el empaquetado anterior simplificó en exceso, y reempaqueta todo con el códec de meshoptimizer.
// - Mismo conjunto de piezas, mismas claves y mismo procesado que tools/detail.mjs y tools/z-pack.mjs.
// - Sin subdivisión ni suavizado añadidos: solo se simplifica MENOS la malla original.
// - Objetivo por superficie: arista media ≈ EDGE mm en músculos, fascias, huesos y órganos (nunca más que la fuente).
// - Cada pieza mejorada guarda «lo» = triángulos de la versión anterior (nivel de detalle para el perfil Ligero).
// - Verificación de cajas contra la fuente y contra la versión anterior; si no coincide, se conserva la anterior.
// Uso: ATLAS_SOURCES=… ATLAS_WORK=… node tools/hifi-pack.mjs [EDGE_mm=3.5]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import fs from 'fs';
import { quantize, encodeOld, compact, weld, area, bbox, dropStrays, dropDegenerate, dropDoubles, taubin, pushOut, decodeOld, encodeMO } from './meshlib.mjs';
await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const SRC = process.env.ATLAS_SOURCES || '/tmp/claude-0/-home-user/917cfe12-61c9-5eb8-ab3f-c2749934e9bb/scratchpad/dl';
const WORK = process.env.ATLAS_WORK || '/tmp/claude-0/-home-user/917cfe12-61c9-5eb8-ab3f-c2749934e9bb/scratchpad';
const EDGE = +(process.argv[2] || 3.5) / 1000; const TRI_A = EDGE * EDGE * Math.sqrt(3) / 4;
const KINDS = new Set(['muscle', 'fascia', 'bone', 'organ']);
const BK = 'backup/packs-v4.1'; fs.mkdirSync(BK, { recursive: true });
for (const f of ['detail-male.bin.gz', 'z-male.bin.gz']) if (!fs.existsSync(`${BK}/${f}`)) fs.copyFileSync(`assets/${f}`, `${BK}/${f}`);

const simplify = (p, target) => {
  let r = MeshoptSimplifier.simplify(p.idx, p.pos, 3, target * 3, 0.05);
  if (r[0].length / 3 > target * 1.6) r = MeshoptSimplifier.simplify(p.idx, p.pos, 3, target * 3, 1.0); // sin «sloppy»
  return compact(p.pos, r[0]);
};
const boxOk = (a, b) => Math.max(...[0, 1, 2].flatMap(k => [Math.abs(a.mn[k] - b.mn[k]), Math.abs(a.mx[k] - b.mx[k])])) <= 0.003;
const boxD = (a, b) => Math.max(...[0, 1, 2].flatMap(k => [Math.abs(a.mn[k] - b.mn[k]), Math.abs(a.mx[k] - b.mx[k])]));
const log = { upgraded: 0, kept: 0, rejected: [], trisOld: 0, trisNew: 0 };

// ---------- BodyParts3D ----------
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
function upgrade(old, src, kind, post) {
  log.trisOld += old.idx.length / 3;
  if (!src || !KINDS.has(kind)) { log.kept++; log.trisNew += old.idx.length / 3; return old; }
  const srcTris = src.idx.length / 3, cur = old.idx.length / 3;
  const target = Math.min(srcTris, Math.round(area(src) / TRI_A));
  if (target < cur * 1.15) { log.kept++; log.trisNew += cur; return old; }
  let p = target >= srcTris ? { pos: src.pos.slice(), idx: src.idx.slice() } : simplify(src, target);
  if (post) p = post(p);
  p = dropDegenerate(p); { const r = dropStrays(p); if (r.removed) { p = r.p; log.strays = (log.strays || 0) + r.removed; (log.strayKeys ||= []).push(old.name); } }
  // la pieza nueva debe coincidir con su fuente o con la versión anterior (≤ 3 mm), o con ambas a ≤ 10 mm (láminas finas suavizadas igual que antes);
  // si la versión anterior se había corregido a mano y ya no coincide con la fuente, se conserva la anterior
  const dS = boxD(bbox(p.pos), bbox(src.pos)), dO = boxD(bbox(p.pos), bbox(old.pos));
  if (!(dS <= 0.003 || dO <= 0.003 || (dS <= 0.01 && dO <= 0.01))) { const d = (A, B) => Math.max(...[0, 1, 2].flatMap(k => [Math.abs(A.mn[k] - B.mn[k]), Math.abs(A.mx[k] - B.mx[k])])); log.rejected.push(old.name + ' src ' + (d(bbox(p.pos), bbox(src.pos)) * 1000).toFixed(1) + ' old ' + (d(bbox(p.pos), bbox(old.pos)) * 1000).toFixed(1) + ' mm'); log.kept++; log.trisNew += cur; return old; }
  p = dropDegenerate(quantize(p), 4e-10);
  log.upgraded++; log.trisNew += p.idx.length / 3;
  return { name: old.name, pos: p.pos, idx: p.idx, lo: cur };
}
const bpOld = decodeOld(fs.readFileSync(`${BK}/detail-male.bin.gz`));
const bpNew = bpOld.map(o => { const s = srcBP[o.name]; return upgrade(o, s && weld(s.pos, s.idx, 1e5, false), (cat[o.name] || {}).kind); });
console.log('BodyParts3D', JSON.stringify(log));

// ---------- Z-Anatomy ----------
const zs = fs.readFileSync('src/data/z-names.js', 'utf8'); const ZN = JSON.parse(zs.match(/ZN = (\{.*?\});\nexport/s)[1]);
const SKB = JSON.parse(fs.readFileSync('src/data/sex-xform.js', 'utf8').match(/export default (\{.*\});/s)[1]).skull;
const HC = [(SKB[0] + SKB[3]) / 2, (SKB[1] + SKB[4]) / 2 - 0.01, (SKB[2] + SKB[5]) / 2];
const head = JSON.parse(fs.readFileSync(WORK + '/z/zal.json')); const buf = fs.readFileSync(WORK + '/z/zal.bin'); const srcZ = {}; let off = 0;
for (const h of head) {
  const P = new Float32Array(buf.buffer.slice(buf.byteOffset + off, buf.byteOffset + off + h.n * 12)); off += h.n * 12;
  const I = new Uint32Array(buf.buffer.slice(buf.byteOffset + off, buf.byteOffset + off + h.ni * 4)); off += h.ni * 4;
  const z = ZN[h.id]; if (!z) continue; let p = weld(P, I, 2e4, true); if (!p.idx.length) continue;
  if (z[3] !== 'muscle') p = dropDoubles(p); srcZ[h.id] = p;
}
const zOld = decodeOld(fs.readFileSync(`${BK}/z-male.bin.gz`));
const zNew = zOld.map(o => { const z = ZN[o.name]; if (!z) return o; const headM = z[3] === 'muscle' && (z[4] === 'zg_muscles_of_head' || z[7].tg === 'zg_muscles_of_head');
  return upgrade(o, srcZ[o.name], z[3], p => { if (['muscle', 'organ', 'fascia', 'brain'].includes(z[3])) p = taubin(p); if (headM) pushOut(p, 0.0025, HC); return p; }); });
console.log('total', JSON.stringify({ ...log, rejected: log.rejected.length, rejectedKeys: log.rejected.slice(0, 20) }));

// limpieza final común (sin cambio visible): triángulos que la cuantización a 16 bit deja con área nula
for (const L of [bpNew, zNew]) for (let i = 0; i < L.length; i++) { const q = dropDegenerate(quantize({ pos: L[i].pos, idx: L[i].idx }), 4e-10); if (q.idx.length !== L[i].idx.length) L[i] = { ...L[i], pos: q.pos, idx: q.idx }; }
const a = await encodeMO(bpNew), b = await encodeMO(zNew);
fs.writeFileSync('assets/detail-male.mo.gz', a); fs.writeFileSync('assets/z-male.mo.gz', b);
// copia en el formato antiguo para las auditorías en Python (tools/audit_laterality.py)
fs.writeFileSync('assets/detail-male-hifi.bin.gz', encodeOld(bpNew)); fs.writeFileSync('assets/z-male-hifi.bin.gz', encodeOld(zNew));
// los paquetes base (modelo simple y completo) se recodifican sin cambiar su geometría
for (const f of ['male-lite', 'female-lite', 'male-full', 'female-full']) { if (!fs.existsSync(`${BK}/${f}.bin.gz`)) fs.copyFileSync(`assets/${f}.bin.gz`, `${BK}/${f}.bin.gz`); fs.writeFileSync(`assets/${f}.mo.gz`, await encodeMO(decodeOld(fs.readFileSync(`${BK}/${f}.bin.gz`)))); }
for (const f of fs.readdirSync('assets').filter(f => f.endsWith('.gz'))) console.log(f, (fs.statSync('assets/' + f).size / 1024).toFixed(0) + ' KB');
fs.writeFileSync('test-results/hifi-pack.json', JSON.stringify({ edgeMm: EDGE * 1000, ...log }, null, 1));
