import { gunzipSync } from 'fflate';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { MeshoptDecoder as RefDecoder } from '../../node_modules/meshoptimizer/meshopt_decoder_reference.js';
function b64ToU8(b64) {
  const bin = atob(b64); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
// Decodificador de meshoptimizer (WebAssembly). Si el navegador o la página bloquean WebAssembly,
// se usa el decodificador de referencia en JavaScript puro del mismo proyecto (más lento, mismo resultado).
let DEC = null, SIMP = null;
export async function meshReady() {
  if (DEC) return;
  const to = (p, ms) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error('tiempo agotado')), ms))]);
  try { await to(MeshoptDecoder.ready, 4000); if (!MeshoptDecoder.supported) throw new Error('sin soporte'); DEC = MeshoptDecoder; } catch (e) { DEC = RefDecoder; }
  try { await to(MeshoptSimplifier.ready, 4000); if (MeshoptSimplifier.supported === false) throw 0; SIMP = MeshoptSimplifier; } catch (e) { SIMP = null; }
}
export const meshInfo = () => ({ decoder: DEC === RefDecoder ? 'js' : DEC ? 'wasm' : null, simplifier: !!SIMP });
function *prepare(parts){
  for(const p of parts){
    // El empaquetador marca con lo las piezas ya evaluadas en v5.
    if(SIMP&&p.lo&&p.lo>160&&p.idx.length>p.lo*3){
      const [idx]=SIMP.simplify(new Uint32Array(p.idx),p.pos,3,p.lo*3,.008,['LockBorder']);
      if(idx.length>=p.lo*2.9&&idx.length<p.idx.length*.94)p.low=p.idx instanceof Uint16Array?new Uint16Array(idx):idx;
    }
    yield p;
  }
}
export async function unpackDetail(data){await meshReady();return prepare(decodeBytes(await unpackAsync(data)))}
function* decodeMO(u8) {
  const hl = new DataView(u8.buffer, u8.byteOffset).getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + hl))); const al = x => (x + 3) & ~3; let o = al(8 + hl); const out = [];
  for (const p of header) {
    const vb = u8.subarray(o, o + p.vb); o = al(o + p.vb); const ib = u8.subarray(o, o + p.ib); o = al(o + p.ib);
    const Q = new Uint16Array(p.n * 4); DEC.decodeVertexBuffer(new Uint8Array(Q.buffer), p.n, 8, vb);
    const idx = new Uint32Array(p.ni); DEC.decodeIndexBuffer(new Uint8Array(idx.buffer), p.ni, 4, ib);
    const pos = new Float32Array(p.n * 3);
    for (let k = 0; k < 3; k++) { const mn = p.mn[k], sc = (p.mx[k] - p.mn[k]) / 65535; for (let i = 0; i < p.n; i++) pos[3 * i + k] = mn + Q[4 * i + k] * sc; }
    yield { name: p.name, pos, idx: p.n > 65535 ? idx : new Uint16Array(idx), lo: p.lo };
  }
}
// Formatos: «MO1» (códec meshoptimizer + gzip) o el anterior: gzip( cabecera JSON + posiciones cuantizadas 16 bit con delta + índices con delta )
// descompresión fuera del hilo principal cuando el navegador tiene DecompressionStream (Chrome 80+, Safari 16.4+)
export async function unpackAsync(b64) {
  const z = typeof b64 === 'string' ? b64ToU8(b64) : b64;
  if (typeof DecompressionStream === 'function') {
    try { return new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch (e) {console.warn('Descompresión nativa no disponible',e)}
  }
  return gunzipSync(z);
}
// devuelve las piezas de una en una (decodificación perezosa: el bucle de carga puede ceder el hilo entre piezas)
export function decodePack(b64) { return decodeBytes(gunzipSync(typeof b64 === 'string' ? b64ToU8(b64) : b64)); }
export function decodeBytes(u8) {
  if (u8[0] === 77 && u8[1] === 79 && u8[2] === 49 && u8[3] === 0) { if (!DEC) throw new Error('decodificador no inicializado'); return decodeMO(u8); }
  const buf = u8.buffer; const base = u8.byteOffset;
  const hl = new DataView(buf, base).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + hl)));
  let off = (4 + hl + 3) & ~3; const out = [];
  for (const p of header) {
    const D = new Uint16Array(buf, base + off, p.n * 3); off = (off + p.n * 6 + 3) & ~3;
    const ID = p.big ? new Uint32Array(buf, base + off, p.ni) : new Uint16Array(buf, base + off, p.ni); off = (off + p.ni * (p.big ? 4 : 2) + 3) & ~3;
    const pos = new Float32Array(p.n * 3);
    for (let k = 0; k < 3; k++) { const mn = p.mn[k], sc = (p.mx[k] - p.mn[k]) / 65535; let v = 0; for (let i = 0; i < p.n; i++) { v = (v + D[k * p.n + i]) & 0xffff; pos[3 * i + k] = mn + v * sc; } }
    const idx = p.big ? new Uint32Array(p.ni) : new Uint16Array(p.ni); let prev = 0;
    for (let i = 0; i < p.ni; i++) { prev = p.big ? (prev + ID[i]) >>> 0 : (prev + ID[i]) & 0xffff; idx[i] = prev; }
    out.push({ name: p.name, pos, idx });
  }
  return out;
}

