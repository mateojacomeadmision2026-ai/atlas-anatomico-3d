import { gunzipSync } from "fflate";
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
