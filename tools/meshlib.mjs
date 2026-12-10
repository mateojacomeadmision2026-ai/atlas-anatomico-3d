// Utilidades compartidas de mallas para las herramientas de empaquetado (CORPUS 3D).
// Las funciones de procesado de Z-Anatomy reproducen exactamente las de tools/z-pack.mjs.
import { MeshoptEncoder } from 'meshoptimizer';
import { gzipSync, gunzipSync } from 'fflate';

export function compact(P, I) { const map = new Map(); const out = []; const idx = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) { let v = map.get(I[i]); if (v === undefined) { v = map.size; map.set(I[i], v); out.push(P[3 * I[i]], P[3 * I[i] + 1], P[3 * I[i] + 2]); } idx[i] = v; } return { pos: new Float32Array(out), idx }; }
// soldadura (q = 1e5 en BodyParts3D, 2e4 en Z-Anatomy, igual que detail.mjs y z-pack.mjs)
export function weld(pos, idx, q, dropDegenerate) {
  const map = new Map(); const out = []; const remap = new Uint32Array(pos.length / 3);
  for (let v = 0; v < pos.length / 3; v++) { const k = `${Math.round(pos[3 * v] * q)},${Math.round(pos[3 * v + 1] * q)},${Math.round(pos[3 * v + 2] * q)}`; let j = map.get(k); if (j === undefined) { j = map.size; map.set(k, j); out.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]); } remap[v] = j; }
  const I = []; for (let i = 0; i < idx.length; i += 3) { const a = remap[idx[i]], b = remap[idx[i + 1]], c = remap[idx[i + 2]]; if (!dropDegenerate || (a !== b && b !== c && a !== c)) I.push(a, b, c); }
  return { pos: new Float32Array(out), idx: new Uint32Array(I) };
}
export function area(p) { let A = 0; const P = p.pos, I = p.idx; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; A += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; } return A; }
export function bbox(pos) { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i + k]); mx[k] = Math.max(mx[k], pos[i + k]); } return { mn, mx }; }
// triángulos degenerados (índices repetidos o área ~0), como tools/clean_packs.py
export function dropDegenerate(p, eps = 1e-11) {
  const P = p.pos, I = p.idx, out = [];
  for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (a === b || b === c || a === c) continue;
    const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2], vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < eps) continue; out.push(a, b, c); }
  return out.length === I.length ? p : compact(P, new Uint32Array(out));
}
export function dropDoubles(p) {
  const cs = 0.0012, grid = new Map(), out = [], C = [];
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
export function taubin(p, iters = 6, lam = 0.5, mu = -0.53) {
  const n = p.pos.length / 3, nb = Array.from({ length: n }, () => new Set()), edge = new Map();
  for (let t = 0; t < p.idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = p.idx[t + k], b = p.idx[t + (k + 1) % 3]; nb[a].add(b); nb[b].add(a); const e = a < b ? a * n + b : b * n + a; edge.set(e, (edge.get(e) || 0) + 1); }
  const fixed = new Uint8Array(n); for (const [e, c] of edge) if (c === 1) { fixed[Math.floor(e / n)] = 1; fixed[e % n] = 1; }
  const P = p.pos, T = new Float32Array(P.length);
  for (let it = 0; it < iters * 2; it++) { const f = it % 2 ? mu : lam;
    for (let v = 0; v < n; v++) { if (fixed[v] || !nb[v].size) { T[3 * v] = P[3 * v]; T[3 * v + 1] = P[3 * v + 1]; T[3 * v + 2] = P[3 * v + 2]; continue; }
      let x = 0, y = 0, z = 0; for (const u of nb[v]) { x += P[3 * u]; y += P[3 * u + 1]; z += P[3 * u + 2]; } const m = nb[v].size;
      T[3 * v] = P[3 * v] + f * (x / m - P[3 * v]); T[3 * v + 1] = P[3 * v + 1] + f * (y / m - P[3 * v + 1]); T[3 * v + 2] = P[3 * v + 2] + f * (z / m - P[3 * v + 2]); }
    P.set(T); }
  return p;
}
export function pushOut(p, d, HC) { const P = p.pos; for (let i = 0; i < P.length; i += 3) { const x = P[i] - HC[0], y = P[i + 1] - HC[1], z = P[i + 2] - HC[2]; const l = Math.hypot(x, y, z) || 1; P[i] += x / l * d; P[i + 1] += y / l * d; P[i + 2] += z / l * d; } }

// ---- formato antiguo (cuantizado + delta + gzip): lectura ----
export function decodeOld(u8gz) {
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
// ---- formato nuevo «MO1»: códec de meshoptimizer (posición cuantizada a 16 bit por pieza) + gzip ----
// gzip( "MO1\0" + u32 longitud de cabecera + cabecera JSON [{name,n,ni,mn,mx,vb,ib,lo?}] + búferes alineados a 4 )
export async function encodeMO(parts) {
  await MeshoptEncoder.ready;
  const hdr = [], blobs = [];
  for (const p of parts) {
    const idx = new Uint32Array(p.idx); const n0 = p.pos.length / 3;
    const [rm, n] = MeshoptEncoder.reorderMesh(idx, true, true);
    const { mn, mx } = bbox(p.pos); const Q = new Uint16Array(n * 4);
    for (let v = 0; v < n0; v++) { const j = rm[v]; if (j === 0xffffffff) continue; for (let k = 0; k < 3; k++) Q[4 * j + k] = Math.round((p.pos[3 * v + k] - mn[k]) / ((mx[k] - mn[k]) || 1) * 65535); }
    const vb = MeshoptEncoder.encodeVertexBuffer(new Uint8Array(Q.buffer), n, 8);
    const ib = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(idx.buffer), idx.length, 4);
    const h = { name: p.key ?? p.name, n, ni: idx.length, mn: mn.map(v => +v.toFixed(6)), mx: mx.map(v => +v.toFixed(6)), vb: vb.length, ib: ib.length }; if (p.lo) h.lo = p.lo;
    hdr.push(h); blobs.push(vb, ib);
  }
  const hb = new TextEncoder().encode(JSON.stringify(hdr)); const al = x => (x + 3) & ~3;
  let size = al(8 + hb.length); for (const b of blobs) size = al(size + b.length);
  const out = new Uint8Array(size); out.set([77, 79, 49, 0]); new DataView(out.buffer).setUint32(4, hb.length, true); out.set(hb, 8);
  let o = al(8 + hb.length); for (const b of blobs) { out.set(b, o); o = al(o + b.length); }
  return gzipSync(out, { level: 9 });
}

// fragmentos sueltos: componentes conexas diminutas (< 1 % de los triángulos y < 40) fuera de la caja de la pieza principal (+1 cm)
export function dropStrays(p) {
  const n = p.pos.length / 3, I = p.idx; const par = Int32Array.from({ length: n }, (_, i) => i); const f = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let t = 0; t < I.length; t += 3) { const a = f(I[t]), b = f(I[t + 1]), c = f(I[t + 2]); par[a] = c; par[b] = c; }
  const comp = new Map(); for (let t = 0; t < I.length; t += 3) { const r = f(I[t]); if (!comp.has(r)) comp.set(r, []); comp.get(r).push(t); }
  if (comp.size < 2) return { p, removed: 0 };
  const box = ts => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const t of ts) for (let j = 0; j < 3; j++) { const v = I[t + j]; for (let k = 0; k < 3; k++) { const x = p.pos[3 * v + k]; if (x < mn[k]) mn[k] = x; if (x > mx[k]) mx[k] = x; } } return { mn, mx }; };
  const main = [...comp.values()].sort((a, b) => b.length - a.length)[0]; const M = box(main); const tot = I.length / 3;
  const out = []; let removed = 0;
  for (const ts of comp.values()) {
    if (ts !== main && ts.length < 40 && ts.length < tot * 0.01) { const B = box(ts); const inside = [0, 1, 2].every(k => B.mn[k] >= M.mn[k] - 0.01 && B.mx[k] <= M.mx[k] + 0.01); if (!inside) { removed += ts.length; continue; } }
    for (const t of ts) out.push(I[t], I[t + 1], I[t + 2]);
  }
  return removed ? { p: compact(p.pos, new Uint32Array(out)), removed } : { p, removed: 0 };
}

// formato antiguo (para las auditorías en Python): cuantizado 16 bit + delta + gzip
export function encodeOld(list) {
  const enc = list.map(p => {
    const n = p.pos.length / 3; const { mn, mx } = bbox(p.pos);
    const D = new Uint16Array(n * 3); for (let k = 0; k < 3; k++) { let prev = 0; for (let i = 0; i < n; i++) { const r = mx[k] - mn[k] || 1; const v = Math.round((p.pos[3 * i + k] - mn[k]) / r * 65535); D[k * n + i] = (v - prev) & 0xffff; prev = v; } }
    const big = n > 65535; const ID = big ? new Uint32Array(p.idx.length) : new Uint16Array(p.idx.length); let prev = 0;
    for (let i = 0; i < p.idx.length; i++) { ID[i] = big ? (p.idx[i] - prev) >>> 0 : (p.idx[i] - prev) & 0xffff; prev = p.idx[i]; }
    return { name: p.key ?? p.name, n, ni: p.idx.length, big, mn: mn.map(v => +v.toFixed(5)), mx: mx.map(v => +v.toFixed(5)), D, ID };
  });
  const hb = new TextEncoder().encode(JSON.stringify(enc.map(({ D, ID, ...h }) => h)));
  let size = (4 + hb.length + 3) & ~3; for (const p of enc) { size = (size + p.D.byteLength + 3) & ~3; size = (size + p.ID.byteLength + 3) & ~3; }
  const out = new Uint8Array(size); new DataView(out.buffer).setUint32(0, hb.length, true); out.set(hb, 4); let o = (4 + hb.length + 3) & ~3;
  for (const p of enc) { out.set(new Uint8Array(p.D.buffer), o); o = (o + p.D.byteLength + 3) & ~3; out.set(new Uint8Array(p.ID.buffer), o); o = (o + p.ID.byteLength + 3) & ~3; }
  return gzipSync(out, { level: 9 });
}

// cuantiza como lo hará el empaquetado (16 bit por eje dentro de la caja de la pieza) para detectar degenerados reales
export function quantize(p) { const { mn, mx } = bbox(p.pos); const P = p.pos; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { const r = mx[k] - mn[k] || 1; P[i + k] = mn[k] + Math.round((P[i + k] - mn[k]) / r * 65535) / 65535 * r; } return p; }
