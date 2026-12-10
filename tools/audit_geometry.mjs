// Auditoría de geometría (CORPUS 3D · fase 1): compara cada pieza empaquetada con su malla de origen
// y mide defectos topológicos. Salida: docs/AUDITORIA_GEOMETRIA.md y test-results/geometry-audit.json
// Uso: ATLAS_SOURCES=… ATLAS_WORK=… node tools/audit_geometry.mjs
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { gunzipSync } from 'fflate';
import fs from 'fs';
await MeshoptDecoder.ready;
const SRC = process.env.ATLAS_SOURCES || '/tmp/claude-0/-home-user/917cfe12-61c9-5eb8-ab3f-c2749934e9bb/scratchpad/dl';
const WORK = process.env.ATLAS_WORK || '/tmp/claude-0/-home-user/917cfe12-61c9-5eb8-ab3f-c2749934e9bb/scratchpad';
const OUT_JSON = process.argv[2] || 'test-results/geometry-audit.json';
const OUT_MD = process.argv[3] || 'docs/AUDITORIA_GEOMETRIA.md';

export function decodePack(u8gz) {
  const u8 = gunzipSync(u8gz); const buf = u8.buffer; const base = u8.byteOffset;
  const hl = new DataView(buf, base).getUint32(0, true); const header = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + hl)));
  let off = (4 + hl + 3) & ~3; const out = [];
  for (const p of header) {
    const D = new Uint16Array(buf.slice(base + off, base + off + p.n * 6)); off = (off + p.n * 6 + 3) & ~3;
    const IB = buf.slice(base + off, base + off + p.ni * (p.big ? 4 : 2)); const ID = p.big ? new Uint32Array(IB) : new Uint16Array(IB); off = (off + p.ni * (p.big ? 4 : 2) + 3) & ~3;
    const pos = new Float32Array(p.n * 3);
    for (let k = 0; k < 3; k++) { const mn = p.mn[k], sc = (p.mx[k] - p.mn[k]) / 65535; let v = 0; for (let i = 0; i < p.n; i++) { v = (v + D[k * p.n + i]) & 0xffff; pos[3 * i + k] = mn + v * sc; } }
    const idx = new Uint32Array(p.ni); let prev = 0; for (let i = 0; i < p.ni; i++) { prev = p.big ? (prev + ID[i]) >>> 0 : (prev + ID[i]) & 0xffff; idx[i] = prev; }
    out.push({ name: p.name, pos, idx });
  }
  return out;
}
// topología: bordes abiertos, aristas no-manifold, aristas con orientación incoherente, longitud media de arista
function topo(pos, idx) {
  const n = pos.length / 3; const E = new Map(); let L = 0;
  for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = idx[t + k], b = idx[t + (k + 1) % 3]; const key = a < b ? a * n + b : b * n + a; const e = E.get(key) || [0, 0]; e[a < b ? 0 : 1]++; E.set(key, e);
    L += Math.hypot(pos[3 * a] - pos[3 * b], pos[3 * a + 1] - pos[3 * b + 1], pos[3 * a + 2] - pos[3 * b + 2]);
  }
  let open = 0, nonman = 0, flip = 0; for (const [, [f, r]] of E) { const c = f + r; if (c === 1) open++; else if (c > 2) nonman++; else if (f === 2 || r === 2) flip++; }
  return { tris: idx.length / 3, open, nonman, flip, edgeMm: +(L / idx.length * 1000).toFixed(2) };
}
const bbox = pos => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i + k]); mx[k] = Math.max(mx[k], pos[i + k]); } return { mn, mx, c: mn.map((v, k) => (v + mx[k]) / 2) }; };

// ---- fuentes: BodyParts3D (A Bússola MED) y Z-Anatomy (zal) ----
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const srcTris = {}; const kindOf = {}; const DD = SRC + '/bussola/package/detail';
for (const f of ['skeleton', 'skeleton-extra', 'muscles', 'organs', 'vessels', 'nerves', 'joints']) {
  for (const it of JSON.parse(fs.readFileSync(`${DD}/${f}-catalog.json`))) kindOf[it.key] = it.kind;
  const doc = await io.read(`${DD}/${f}-male.glb`);
  for (const node of doc.getRoot().listNodes().filter(n => n.getMesh())) {
    const prim = node.getMesh().listPrimitives()[0]; const I = prim.getIndices().getArray(); const pa = prim.getAttribute('_PART');
    if (!pa) { srcTris[node.getName()] = I.length / 3; continue; }
    const names = node.getExtras().parts; const e = []; const cnt = new Array(names.length).fill(0);
    for (let t = 0; t < I.length; t += 3) { pa.getElement(I[t], e); cnt[Math.round(e[0])]++; }
    names.forEach((k, j) => srcTris[k] = (srcTris[k] || 0) + cnt[j]);
  }
}
const zs = fs.readFileSync('src/data/z-names.js', 'utf8'); const ZN = JSON.parse(zs.match(/ZN = (\{.*?\});\nexport/s)[1]);
for (const h of JSON.parse(fs.readFileSync(WORK + '/z/zal.json'))) { srcTris[h.id] = h.ni / 3; if (ZN[h.id]) kindOf[h.id] = ZN[h.id][3]; }

// ---- regiones por referencias del cuerpo (hombre, metros; mismas articulaciones que scene.js) ----
const J = { wristY: 0.891, ankleY: 0.066, neckY: 1.44, chinY: 1.52, shoulderX: 0.165, crestY: 1.036, thorLow: 1.157 };
function region(c, mn, mx) {
  const ax = Math.abs(c[0]);
  if (c[1] < J.ankleY + 0.02) return 'pies';
  if (ax > 0.17 && c[1] < J.wristY + 0.01 && c[1] > 0.6) return 'manos';
  if (c[1] > J.chinY) return 'cabeza';
  if (c[1] > J.neckY && ax < 0.09) return 'cuello';
  if (ax > J.shoulderX || c[1] < 0.85) return 'extremidades';
  if (c[1] > J.thorLow) return 'tórax';
  if (c[1] > 0.88) return 'abdomen y pelvis';
  return 'extremidades';
}
const SUF = process.env.PACK_SUFFIX || ''; // «-hifi» audita los paquetes v5
const packs = [['BodyParts3D', `assets/detail-male${SUF}.bin.gz`], ['Z-Anatomy', `assets/z-male${SUF}.bin.gz`]];
const rows = [];
for (const [src, f] of packs) for (const p of decodePack(fs.readFileSync(f))) {
  const t = topo(p.pos, p.idx); const b = bbox(p.pos); const st = srcTris[p.name];
  rows.push({ key: p.name, src, kind: kindOf[p.name] || '?', region: region(b.c, b.mn, b.mx), ...t, srcTris: st ?? null, ratio: st ? +(t.tris / st).toFixed(3) : null, sizeMm: +(Math.hypot(...b.mx.map((v, k) => v - b.mn[k])) * 1000).toFixed(0) });
}
fs.mkdirSync('test-results', { recursive: true }); fs.writeFileSync(OUT_JSON, JSON.stringify(rows));

// ---- informe ----
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const REG = ['cabeza', 'cuello', 'tórax', 'abdomen y pelvis', 'extremidades', 'manos', 'pies'];
const KINDS = ['muscle', 'bone', 'artery', 'vein', 'nerve', 'organ', 'ligament', 'fascia'];
let md = `# Auditoría de geometría (generada por \`tools/audit_geometry.mjs\`)\n\nModelo masculino detallado. «Fuente» = triángulos de la malla de origen disponible (BodyParts3D vía A Bússola MED; Z‑Anatomy vía Svitylo). «Conservado» = triángulos empaquetados / triángulos de la fuente. Bordes abiertos = aristas usadas por un solo triángulo (láminas o mallas no cerradas); orientación incoherente = aristas recorridas dos veces en el mismo sentido (normales invertidas en parte de la malla).\n\n`;
md += `| Región | Piezas | Músculos (mediana conservado) | Huesos (mediana conservado) | Vasos/nervios (mediana conservado) | Piezas con < 25 % conservado | Arista media (mm) |\n|---|---|---|---|---|---|---|\n`;
for (const r of REG) {
  const R = rows.filter(x => x.region === r); const g = ks => R.filter(x => ks.includes(x.kind) && x.ratio != null);
  const pc = a => a.length ? `${Math.round(med(a.map(x => x.ratio)) * 100)} % (${a.length})` : '—';
  md += `| ${r} | ${R.length} | ${pc(g(['muscle']))} | ${pc(g(['bone']))} | ${pc(g(['artery', 'vein', 'nerve']))} | ${R.filter(x => x.ratio != null && x.ratio < 0.25).length} | ${med(R.map(x => x.edgeMm)).toFixed(1)} |\n`;
}
md += `\n## Por tipo de tejido\n| Tipo | Piezas | Triángulos fuente (mediana) | Empaquetados (mediana) | Conservado | Con bordes abiertos | Con orientación incoherente |\n|---|---|---|---|---|---|---|\n`;
for (const k of KINDS) { const R = rows.filter(x => x.kind === k); if (!R.length) continue; const S = R.filter(x => x.srcTris);
  md += `| ${k} | ${R.length} | ${med(S.map(x => x.srcTris))} | ${med(R.map(x => x.tris))} | ${Math.round(med(S.map(x => x.ratio)) * 100)} % | ${R.filter(x => x.open > 0).length} | ${R.filter(x => x.flip > 0).length} |\n`; }
const worst = rows.filter(x => x.ratio != null && x.srcTris > 1500 && ['cabeza', 'cuello', 'manos', 'pies'].includes(x.region) && x.kind === 'muscle').sort((a, b) => a.ratio - b.ratio).slice(0, 15);
md += `\n## Músculos de cabeza, cuello, manos y pies más simplificados\n| Clave | Región | Fuente | Empaquetado | Conservado |\n|---|---|---|---|---|\n` + worst.map(x => `| ${x.key} | ${x.region} | ${x.srcTris} | ${x.tris} | ${Math.round(x.ratio * 100)} % |`).join('\n') + '\n';
md += `\nTotal: ${rows.length} piezas · ${rows.reduce((a, x) => a + x.tris, 0).toLocaleString('es')} triángulos empaquetados de ${rows.reduce((a, x) => a + (x.srcTris || 0), 0).toLocaleString('es')} en las fuentes.\n`;
fs.writeFileSync(OUT_MD, md); console.log(md);
