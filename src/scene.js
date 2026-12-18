import {Scale} from './renderer/performance.js';
// Motor 3D del atlas: carga de modelos, capas, selección, cortes, explosión,
// etiquetas, lesiones y embarazo. Three.js r170.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { gunzipSync } from 'fflate';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { MeshoptDecoder as RefDecoder } from '../node_modules/meshoptimizer/meshopt_decoder_reference.js';
import { buildProcedural, buildPregnancy, buildLesion } from './procedural.js';
import { tissueOf, TISSUE, makeMaterial, computeAux, MICRO, FIBERU } from './materials.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const JOINTS = {"ankle_l":[[0.0877,0.0658,-0.0368],[0.129,0.0691,-0.0252]],"ankle_r":[[-0.0867,0.0658,-0.0374],[-0.129,0.0691,-0.0252]],"elbow_l":[[0.2106,1.1238,-0.0315],[0.1899,1.0517,-0.0307]],"elbow_r":[[-0.2098,1.1239,-0.0319],[-0.1899,1.0519,-0.0307]],"hip_l":[[0.0966,0.8944,-0.024],[0.096,0.8304,-0.038]],"hip_r":[[-0.0948,0.8943,-0.0244],[-0.096,0.8305,-0.038]],"knee_l":[[0.0765,0.4495,-0.025],[0.1178,0.4544,-0.0071]],"knee_r":[[-0.074,0.4496,-0.025],[-0.1178,0.4544,-0.007]],"shoulder_l":[[0.1669,1.3958,-0.0212],[0.1563,1.2876,-0.0346]],"shoulder_r":[[-0.1648,1.394,-0.0181],[-0.1563,1.2878,-0.0346]],"wrist_l":[[0.2519,0.8912,0.0137],[0.2195,0.8405,-0.0155]],"wrist_r":[[-0.2533,0.8911,0.014],[-0.2194,0.8404,-0.0155]]};

// vasos, nervios y ganglios suelen ir pegados a otras superficies: se dibujan «por delante» para evitar parpadeos
const THIN = new Set(['cv', 'snp', 'sna', 'lin']);
// rugosidad, brillo húmedo y terciopelo por tejido: ver materials.js
// músculos ligeramente por delante del hueso que cubren (evita que asomen puntos del cráneo bajo el frontal)
const setOffset = (mat, sys) => { const u = THIN.has(sys) ? -2 : sys === 'mus' ? -1 : 0; if (u) { mat.polygonOffset = true; mat.polygonOffsetFactor = u / 2; mat.polygonOffsetUnits = u; } };
export const LAYER_NAMES = ['Piel', 'Músculo', 'Hueso', 'Órganos'];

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
// nivel de detalle: reduce una pieza al número de triángulos de la versión anterior (misma simplificación que el empaquetado)
export function simplifyTo(pos, idx, tris) {
  if (!SIMP || idx.length / 3 <= tris) return null;
  const I = idx instanceof Uint32Array ? idx : new Uint32Array(idx);
  let r = SIMP.simplify(I, pos, 3, tris * 3, 0.05); if (r[0].length / 3 > tris * 1.6) r = SIMP.simplify(I, pos, 3, tris * 3, 1.0);
  const map = new Map(), out = [], ni = new Uint32Array(r[0].length);
  for (let i = 0; i < ni.length; i++) { const v = r[0][i]; let j = map.get(v); if (j === undefined) { j = map.size; map.set(v, j); out.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]); } ni[i] = j; }
  return { pos: new Float32Array(out), idx: ni };
}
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
    try { return new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch (e) { }
  }
  return gunzipSync(z);
}
// devuelve las piezas de una en una (decodificación perezosa: el bucle de carga puede ceder el hilo entre piezas)
export function decodePack(b64) { return decodeBytes(gunzipSync(typeof b64 === 'string' ? b64ToU8(b64) : b64)); }
function decodeBytes(u8) {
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

// ---------- fibras musculares (sombreado educativo) ----------
// Cada pieza muscular recibe por vértice la dirección de su eje principal (análisis de componentes principales de su malla).
// El sombreador dibuja estrías finas paralelas a ese eje perturbando la normal; se atenúan con la distancia (sin parpadeo).
// Es una representación visual aproximada: la dirección real de las fibras varía dentro de cada músculo (penniformes, abanico…).
export const FIBER = FIBERU; // (compatibilidad) el sombreado de fibras vive ahora en materials.js
export function principalAxis(pos) {
  const n = pos.length / 3; let mx = 0, my = 0, mz = 0; for (let i = 0; i < pos.length; i += 3) { mx += pos[i]; my += pos[i + 1]; mz += pos[i + 2]; } mx /= n; my /= n; mz /= n;
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i] - mx, y = pos[i + 1] - my, z = pos[i + 2] - mz; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  let v = [0.3, 1, 0.2];
  for (let it = 0; it < 24; it++) { const w = [xx * v[0] + xy * v[1] + xz * v[2], xy * v[0] + yy * v[1] + yz * v[2], xz * v[0] + yz * v[1] + zz * v[2]]; const l = Math.hypot(...w) || 1; v = w.map(c => c / l); }
  return v;
}
// perfiles gráficos: solo se ofrecen los que los modelos disponibles justifican (no hay «Ultra»)
// ao: oclusión ambiental en pantalla (GTAO) que se calcula solo con la cámara quieta (mientras se gira, imagen directa)
export const PROFILES = {
  ligero: { label: 'Máxima fluidez', dpr: 1.25, env: false, fibers: false, ao: false },
  equilibrado: { label: 'Equilibrado', dpr: 1.65, env: true, fibers: true, ao: false },
  alto: { label: 'Máxima nitidez', dpr: 2, env: true, fibers: true, ao: true },
};
// GTAO de Three.js que ignora lo transparente (piel translúcida, medios del ojo) y los rótulos, y respeta los planos de corte
class AtlasGTAO extends GTAOPass {
  overrideVisibility() {
    super.overrideVisibility();
    this.scene.traverse(o => { if (o.isSprite || ((o.isMesh || o.isBatchedMesh) && o.material && (o.material.transparent || o.material.opacity < 0.98))) o.visible = false; });
  }
}

export class Viewer {
  constructor(host, overlay, opts) {
    this.host = host; this.overlay = overlay; this.opts = opts;
    this.meta = opts.meta; // key -> {sys, layer, col, name}
    this.light = !!opts.light;
    this.renderer = new THREE.WebGLRenderer({ antialias: !this.light, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.light ? 1 : 2));
    this.renderer.localClippingEnabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.0;
    host.appendChild(this.renderer.domElement);
    // pérdida/recuperación del contexto WebGL (p. ej. iOS al pasar a segundo plano o GPU reiniciada)
    this.renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); this.contextLost = true; this.opts.onContext?.('lost'); });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => { this.contextLost = false; this._applyProfile(); this.dirty(); this.opts.onContext?.('restored'); });
    this.scene = new THREE.Scene();
    // reflejo ambiental suave (estudio): da volumen y brillo «húmedo» sin texturas externas
    try { const pm = new THREE.PMREMGenerator(this.renderer); this._env = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environment = this._env; this.scene.environmentIntensity = 0.45; pm.dispose(); } catch (e) { this._env = null; }
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.01, 20);
    this.camera.position.set(0, 1.0, 3.6);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.95, 0);
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.12;
    this.controls.minDistance = 0.12; this.controls.maxDistance = 7;
    this.controls.screenSpacePanning = true;
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    this.controls.addEventListener('change', () => this.dirty());
    this.controls.addEventListener('start', () => { this.controls._interacting = true; this._anim = null; }); // tocar el modelo interrumpe el centrado animado
    this.controls.addEventListener('end', () => { this.controls._interacting = false; this.dirty(); });
    const hemi = new THREE.HemisphereLight(0xfff6ee, 0x404858, 1.1); this.scene.add(hemi);
    this.key = new THREE.DirectionalLight(0xffffff, 1.6); this.key.position.set(1.2, 2.2, 2.6); this.scene.add(this.key);
    const rim = new THREE.DirectionalLight(0xcfe4ff, 0.9); rim.position.set(-2, 1.5, -2.5); this.scene.add(rim);
    this.camLight = new THREE.DirectionalLight(0xffffff, 0.6); this.scene.add(this.camLight);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.lesionGroup = new THREE.Group(); this.scene.add(this.lesionGroup);
    this.S = new Map();
    this.state = {
      sysOn: {}, sysOpacity: {}, hidden: new Set(), opacity: {}, color: {},
      peel: 0, isolate: null, selected: null, explode: 0, labels: true,
      clip: { axis: null, pos: 0.5, flip: false, az: 30, el: 20 }, highlight: null, pregnancy: { on: false, week: 24 },
      region: null, detailOnly: false, multi: new Set(),
    };
    this.clipPlane = new THREE.Plane(V(0, -1, 0), 1);
    this.clipPlanes = [];
    this.raycaster = new THREE.Raycaster();
    this._needs = true; this._t0 = performance.now();
    this._resize = () => this._applyProfile(); window.addEventListener('resize', this._resize);
    this.observer=new ResizeObserver(()=>this._applyProfile());this.observer.observe(host);
    this._setupPointer();
    this.resize();
    this._loop = this._loop.bind(this); this.dirty();
  }
  schedule(){if(this._loop&&this.controls&&!this._raf&&!this.disposed)this._raf=requestAnimationFrame(t=>{this._raf=0;this._loop(t)})}
  dirty() { this.schedule();this._needs = true; if (this.aoOn) this._aoPending = true; }
  // superposiciones esquemáticas del laboratorio (planos anatómicos, líneas de regiones, rótulos)
  setHelpers(list) {
    if (!this.helperGroup) { this.helperGroup = new THREE.Group(); this.helperGroup.renderOrder = 50; this.scene.add(this.helperGroup); }
    const G = this.helperGroup;
    for (const o of [...G.children]) { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }
    G.clear();
    for (const h of list || []) {
      if (h.type === 'line') {
        const g = new THREE.BufferGeometry().setFromPoints([V(...h.a), V(...h.b)]);
        const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: h.color || '#ffd60a', depthTest: false, transparent: true, opacity: 0.95 }));
        l.renderOrder = 60; G.add(l);
      } else if (h.type === 'plane') {
        const g = new THREE.PlaneGeometry(h.w, h.h);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: h.color, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
        m.position.set(...h.point); m.lookAt(m.position.clone().add(V(...h.normal))); m.renderOrder = 55; G.add(m);
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: h.color, transparent: true, opacity: 0.8 }));
        e.position.copy(m.position); e.quaternion.copy(m.quaternion); e.renderOrder = 56; G.add(e);
      } else if (h.type === 'label') {
        const cv = document.createElement('canvas'); const fs = 44; const ctx = cv.getContext('2d'); ctx.font = `600 ${fs}px -apple-system,system-ui,sans-serif`;
        const w = Math.ceil(ctx.measureText(h.text).width) + 28; cv.width = w; cv.height = fs + 20;
        const c2 = cv.getContext('2d'); c2.fillStyle = 'rgba(0,0,0,.62)'; c2.beginPath(); c2.roundRect ? c2.roundRect(0, 0, w, fs + 20, 14) : c2.rect(0, 0, w, fs + 20); c2.fill();
        c2.font = `600 ${fs}px -apple-system,system-ui,sans-serif`; c2.fillStyle = '#fff'; c2.textBaseline = 'middle'; c2.fillText(h.text, 14, (fs + 20) / 2);
        const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true }));
        const hh = h.size || 0.022; sp.scale.set(hh * w / (fs + 20), hh, 1); sp.position.set(...h.p); sp.renderOrder = 70; G.add(sp);
      }
    }
    this.dirty();
  }
  // ---------- perfil gráfico y resolución adaptativa ----------
  setProfile(name){
    this.preference=name in PROFILES?name:'auto';
    this.profile=this.preference==='auto'?(this.light?'ligero':'equilibrado'):name;
    this.scale=new Scale();this.times=[];this._wasMoving=false;this._applyProfile();
  }
  _applyProfile(){
    const P=PROFILES[this.profile||'equilibrado'];
    const area=Math.max(1,this.host.clientWidth*this.host.clientHeight);
    this.maxDpr=Math.min(window.devicePixelRatio||1,P.dpr,Math.sqrt(6000000/area));
    this._setLowRes(false);
    this.aoOn=!!P.ao&&!this.light&&this.renderer.capabilities.isWebGL2&&!this.aoAutoOff;
    this._aoPending=this.aoOn;
    if(this._env!==undefined)this.scene.environment=P.env?this._env:null;
    this.resize();
  }
  _fullDpr(){return this.maxDpr||1}
  _setLowRes(on){
    const P=PROFILES[this.profile||'equilibrado'];
    this._lowRes=on;
    MICRO.value=FIBER.value=P.fibers&&!on?1:0;
    const full=this._fullDpr();
    const target=on?Math.min(full,Math.max(1,full*(this.scale?.scale||1))):full;
    if(Math.abs(target-this.renderer.getPixelRatio())>.001){
      this.renderer.setPixelRatio(target);this._needs=true;
    }
  }
  _adapt(dt){
    if(document.hidden||!this.scale)return;
    this.times.push(dt);if(this.times.length>600)this.times.shift();
    this.scale.sample(dt);this.lastFrameMs=this.scale.median;
  }
  resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); }
    const ins = this.insets || { l: 0, r: 0 };
    const dx = (ins.r - ins.l) / 2;
    if (Math.abs(dx) > 1) this.camera.setViewOffset(w, h, dx, 0, w, h); else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix(); this.dirty();
  }
  setInsets(l, r) { const o = this.insets || {}; if (o.l === l && o.r === r) return; this.insets = { l, r }; this.resize(); }

  // ---------- oclusión ambiental (GTAO) ----------
  _initAO() {
    if (this.composer || this._aoFailed) return !!this.composer;
    try {
      const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1, pr = this.renderer.getPixelRatio();
      const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(this.renderer, rt); this.composer.setPixelRatio(pr); this.composer.setSize(w, h);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      const ao = new AtlasGTAO(this.scene, this.camera, w * pr, h * pr);
      ao.normalMaterial.side = THREE.DoubleSide; ao.normalMaterial.clippingPlanes = this.clipPlanes;
      ao.blendIntensity = 0.85;
      ao.updateGtaoMaterial({ radius: 0.018, distanceExponent: 1.5, thickness: 1.0, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
      this.composer.addPass(ao); this.composer.addPass(new OutputPass()); this.aoPass = ao;
      return true;
    } catch (e) { console.warn('Oclusión ambiental no disponible', e); this._aoFailed = true;this.aoOn=false;this._aoPending=false; this.composer = null; return false; }
  }
  // ---------- carga ----------
  cancelLoad(){
    this._detailTok=(this._detailTok||0)+1;this.detailLoaded=false;this._workerCancel?.();
  }
  async load(sex, quality, b64, signal) {
    if(signal?.aborted)return;
    await meshReady();
    const parts = decodeBytes(await unpackAsync(b64));
    if(signal?.aborted)return;this.sex=sex;this.quality=quality;
    // limpiar
    for (const s of this.S.values()) { s.mesh.geometry.dispose(); s.mesh.material.dispose(); }
    this._clearBatches();
    this.root.clear(); this.S.clear(); this.lesionGroup.clear(); this._pregSig = undefined; this.groups = null; this.detailLoaded = false;
    for (const part of parts) {
      let key = part.name;
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(part.pos, 3)); g2.setIndex(new THREE.BufferAttribute(part.idx, 1));
      g2.computeBoundingBox(); const c = g2.boundingBox.getCenter(V());
      // corrige lateralidad invertida de algunas mallas (p. ej. mamas del modelo femenino)
      if (/_[lr]$/.test(key) && Math.abs(c.x) > 0.012) key = key.slice(0, -1) + (c.x > 0 ? 'l' : 'r');
      g2.computeVertexNormals(); g2.computeBoundingSphere();
      const mesh = new THREE.Mesh(g2); mesh.name = key;
      this._register(key, mesh);
    }
    // estructuras procedurales
    const ctx = this._ctx();
    for (const p of buildProcedural(ctx)) { p.mesh.name = p.key; this._register(p.key, p.mesh, true); }
    this._buildPregnancy();
    for (const s of this.S.values()) this.root.add(s.mesh);
    this.applyAll();
    return this;
  }
  _ctx() {
    const S = this.S, sex = this.sex;
    return {
      THREE, sex,
      box: (k) => { const s = S.get(k); return s ? s.mesh.geometry.boundingBox.clone() : null; },
      center: (k) => { const s = S.get(k); return s ? s.mesh.geometry.boundingBox.getCenter(V()) : null; },
      joint: (k) => { const j = JOINTS[k]; return j ? V(...j[sex === 'female' ? 1 : 0]) : null; },
      geo: (k) => S.get(k)?.mesh.geometry,
    };
  }
  _register(key, mesh, procedural = false) {
    const meta = this.meta(key);
    if (!meta) { console.warn('sin metadatos', key); }
    const m = meta || { sys: 'org', layer: 3, col: '#999' };
    // material por tejido (físico con capa húmeda y terciopelo; estándar en el perfil Ligero)
    const tissue = tissueOf({ ...m, key }); const T = TISSUE[tissue] || TISSUE.organ;
    const mat = makeMaterial(tissue, { color: T.col || m.col, physical: this.profile !== 'ligero' && !this.light, aux: !!mesh.geometry.attributes.fiber, clippingPlanes: this.clipPlanes });
    setOffset(mat, m.sys);
    if (procedural && mesh.material?.userData?.keep) { /* material propio */ }
    if (m.zo != null) { mat.polygonOffset = true; mat.polygonOffsetFactor = -1 - m.zo; mat.polygonOffsetUnits = -2 - 3 * m.zo; }
    mesh.material = mat;
    const g = mesh.geometry; g.computeBoundingBox(); g.computeBoundingSphere();
    const center = g.boundingBox.getCenter(V());
    const s = { key, mesh, zo: m.zo, sys: m.sys, layer: m.layer, tissue, baseColor: new THREE.Color(T.col || m.col), center, radius: g.boundingSphere.radius, procedural, basePos: mesh.position.clone(), baseOpacity: m.op ?? T.op ?? 1 };
    s.anchor = this._surfaceAnchor(g, center);
    mesh.userData.key = key;
    this.S.set(key, s);
  }
  _surfaceAnchor(g, c) {
    // vértice más cercano al centro, desplazado hacia afuera del eje del cuerpo: sirve de ancla visible
    const p = g.attributes.position; let best = 0, bd = Infinity;
    const out = V(c.x, 0, c.z + 0.05).normalize();
    const step = Math.max(1, Math.floor(p.count / 3000));
    for (let i = 0; i < p.count; i += step) {
      const dx = p.getX(i) - c.x, dy = p.getY(i) - c.y, dz = p.getZ(i) - c.z;
      const d = dx * dx + dy * dy + dz * dz - 0.6 * (dx * out.x + dz * out.z) * Math.sqrt(dx * dx + dz * dz + 1e-9);
      if (d < bd) { bd = d; best = i; }
    }
    return V(p.getX(best), p.getY(best), p.getZ(best));
  }
  _buildPregnancy() {
    if (this.sex !== 'female') return;
    const ctx = this._ctx();
    const preg = buildPregnancy(ctx);
    this.preg = preg;
    for (const p of preg.parts) { p.mesh.name = p.key; this._register(p.key, p.mesh, true); }
    for (const k of ['skin', 'abdominal_muscles']) { const m = this.S.get(k); if (m) m.origPos = m.mesh.geometry.attributes.position.array.slice(); }
  }

  // ---------- estado y visibilidad ----------
  layerOpacity(layer) { if (layer >= 3) return 1; return THREE.MathUtils.clamp(1 - (this.state.peel - layer), 0, 1); }
  applyAll() {
    const st = this.state;
    const preg = st.pregnancy.on && this.sex === 'female';
    // piel totalmente opaca y sin cortes/aislamiento: lo que está debajo no se ve, así que no se dibuja (evita que asomen piezas y acelera)
    const sk = this.S.get('skin');
    const skinOpaque = !!sk && !sk.replaced && st.sysOn[sk.sys] !== false && !st.hidden.has('skin') && (st.sysOpacity[sk.sys] ?? 1) >= 0.999 && this.layerOpacity(0) >= 0.999
      && st.opacity.skin == null && !st.isolate && !st.highlight && !st.spot && !this.clipPlanes.length && !(st.explode > 0) && !preg && !st.region && !st.detailOnly;
    for (const s of this.S.values()) {
      let vis = st.sysOn[s.sys] !== false && !st.hidden.has(s.key);
      if (skinOpaque && s.layer >= 1 && s.sys !== 'sen') vis = false;
      if (s.key.startsWith('preg_')) vis = vis && preg;
      if (st.region && !st.region.has(s.key)) vis = false;
      if (st.detailOnly && !s.detail && !s.replaced) vis = false;
      if (preg && (s.key === 'uterus')) vis = false;
      if (st.isolate) vis = st.isolate.has(s.key);
      // embarazo: la pared abdominal base se deforma con el vientre, así que sustituye a las piezas detalladas
      if (s.replaced && !(preg && s.key === 'abdominal_muscles')) vis = false;
      if (preg && s.detail && s.group === 'abdominal_muscles') vis = false;
      let op = vis ? (st.isolate ? 1 : Math.min(st.sysOpacity[s.sys] ?? 1, this.layerOpacity(s.layer))) : 0;
      if (st.opacity[s.key] != null) op = Math.min(op, st.opacity[s.key]);
      op *= s.baseOpacity;
      if (st.isolate && st.isolate.has(s.key) && st.opacity[s.key] != null) op = st.opacity[s.key];
      if (st.spot && !st.isolate && !st.highlight && !st.spotSet?.has(s.key) && vis) op = Math.min(op, s.layer === 0 ? 0.06 : !this._spotOcc ? 0.2 : this._spotOcc.has(s.key) ? 0.07 : 0.3);
      if (st.highlight && !st.isolate) {
        if (st.highlight.keys.has(s.key) && !s.replaced) { vis = true; op = Math.max(op, 0.95); }
        else if (vis) op = Math.min(op, s.layer === 0 ? 0.05 : 0.11);
      }
      const m = s.mesh.material;
      s.mesh.visible = vis && op > 0.02; s.vis = s.mesh.visible; s.op = op;
      s.special = !!st.selSet?.has(s.key) || st.multi.has(s.key) || !!(st.highlight && st.highlight.keys.has(s.key)) || !!st.color[s.key];
      const transparent = op < 0.999;
      if (m.transparent !== transparent) { m.transparent = transparent; m.needsUpdate = true; }
      m.opacity = op; m.depthWrite = op > 0.55;
      s.mesh.renderOrder = transparent ? (s.layer === 0 ? 10 : 5) : 0;
      const col = st.color[s.key] ? new THREE.Color(st.color[s.key]) : s.baseColor;
      m.color.copy(col);
      if (st.highlight && st.highlight.keys.has(s.key)) m.color.copy(new THREE.Color(st.highlight.color));
      m.emissive.setRGB(0, 0, 0);
    }
    this._applyExplode();
    this._applyPregnancy();
    this._syncBatches();
    this.dirty();
  }
  setSex() { }
  // transición suave al mostrar/ocultar un sistema (fundido de ~280 ms); si applyAll es lento en este equipo, cambio inmediato
  setSystem(sys, on) {
    const st = this.state; const W = (this._sysWant ||= {}), F = (this._sysFade ||= {});
    const was = sys in W ? W[sys] : st.sysOn[sys] !== false; if (was === on) return; W[sys] = on;
    // opacidad del usuario para ese sistema (se restaura al terminar)
    if (!F[sys]) F[sys] = { had: sys in st.sysOpacity, target: st.sysOpacity[sys] };
    const f = F[sys]; const base = f.target ?? 1; const from = st.sysOn[sys] === false ? 0 : (st.sysOpacity[sys] ?? 1) / base;
    const finish = () => { if (f.had) st.sysOpacity[sys] = f.target; else delete st.sysOpacity[sys]; st.sysOn[sys] = on; delete F[sys]; delete W[sys]; };
    if (this.instant || (this.applyMs || 0) > 40 || this.contextLost) { finish(); return this.applyAll(); }
    st.sysOn[sys] = true; const t0 = performance.now(), D = 280 * Math.abs((on ? 1 : 0) - from) + 1; f.tok = (f.tok || 0) + 1; const tok = f.tok;
    const step = () => {
      if (F[sys] !== f || f.tok !== tok) return;
      const k = Math.min(1, (performance.now() - t0) / D); const e = k * k * (3 - 2 * k);
      const v = from + ((on ? 1 : 0) - from) * e; st.sysOpacity[sys] = base * Math.max(0.03, v);
      if (k >= 1) finish();
      const a0 = performance.now(); this.applyAll(); this.applyMs = performance.now() - a0;
      if (k < 1) requestAnimationFrame(step);
    };
    step();
  }
  setSystemOpacity(sys, v) { this.state.sysOpacity[sys] = v; this.applyAll(); }
  setPeel(v) { this.state.peel = v; this.applyAll(); }
  setHidden(key, h) { h ? this.state.hidden.add(key) : this.state.hidden.delete(key); this.applyAll(); }
  setOpacity(key, v) { if (v == null) delete this.state.opacity[key]; else this.state.opacity[key] = v; this.applyAll(); }
  setColor(key, c) { if (!c) delete this.state.color[key]; else this.state.color[key] = c; this.applyAll(); }
  setRegion(keys) { this.state.region = keys ? new Set(keys) : null; this.applyAll(); }
  setDetailOnly(on) { this.state.detailOnly = !!on; this.applyAll(); }
  setMulti(keys) { this.state.multi = new Set(keys || []); for (const s of this.S.values()) s.mesh && (s.mesh.visible = !!s.vis); this.applyAll(); }
  // estado restaurable (deshacer/rehacer, vistas guardadas)
  captureState() {
    const st = this.state;
    return { hidden: [...st.hidden], opacity: { ...st.opacity }, color: { ...st.color }, isolate: st.isolate ? [...st.isolate] : null, peel: st.peel, sysOn: { ...st.sysOn, ...(this._sysWant || {}) }, sysOpacity: Object.fromEntries(Object.entries(st.sysOpacity).map(([k, v]) => [k, this._sysFade?.[k] ? this._sysFade[k].target : v]).filter(([, v]) => v != null)),
      clip: { ...st.clip }, explode: st.explode, region: st.region ? [...st.region] : null, detailOnly: st.detailOnly, multi: [...st.multi],
      cam: { p: this.camera.position.toArray(), t: this.controls.target.toArray() } };
  }
  restoreState(o, withCamera = true) {
    const st = this.state; st.hidden = new Set(o.hidden || []); st.opacity = { ...(o.opacity || {}) }; st.color = { ...(o.color || {}) }; st.isolate = o.isolate ? new Set(o.isolate) : null;
    st.peel = o.peel ?? st.peel; st.sysOn = { ...st.sysOn, ...(o.sysOn || {}) }; st.sysOpacity = { ...(o.sysOpacity || {}) }; st.explode = o.explode || 0;
    st.region = o.region ? new Set(o.region) : null; st.detailOnly = !!o.detailOnly; st.multi = new Set(o.multi || []);
    const c = o.clip || {}; st.clip.az = c.az ?? st.clip.az; st.clip.el = c.el ?? st.clip.el; this.setClip(c.axis || null, c.pos ?? 0.5, !!c.flip);
    if (withCamera && o.cam) this._animateTo(V(...o.cam.t), V(...o.cam.p), 500);
    this.applyAll();
  }
  // miniatura real del modelo: aísla las piezas, encuadra de frente y copia el fotograma
  thumbnail(keys, w = 320, h = 220) {
    const st = this.state; const keep = { region: st.region, spot: st.spot, spotSet: st.spotSet, labels: st.labels, cp: this.camera.position.clone(), ct: this.controls.target.clone(), clip: this.clipPlanes.length };
    st.region = new Set(keys); st.spot = null; st.spotSet = null; this.clipPlanes.length = 0; this.applyAll();
    const b = new THREE.Box3(); for (const k of keys) { const s = this.S.get(k); if (s && s.vis) b.union(this.worldBox(k)); }
    let url = null;
    if (!b.isEmpty()) {
      const c = b.getCenter(V()); const r = Math.max(0.05, b.getSize(V()).length() / 2); const dist = r / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 0.95;
      this.camera.position.copy(c.clone().add(V(0.25, 0.08, 1).normalize().multiplyScalar(dist))); this.controls.target.copy(c); this.camera.lookAt(c); this.camera.updateMatrixWorld();
      this.renderer.render(this.scene, this.camera);
      const src = this.renderer.domElement; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); const bg = g.createRadialGradient(w / 2, h * 0.35, 10, w / 2, h / 2, w * 0.75); bg.addColorStop(0, '#2a2a2e'); bg.addColorStop(1, '#0b0b0d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      const sa = src.width / src.height, da = w / h; let sw = src.width, sh = src.height; if (sa > da) sw = sh * da; else sh = sw / da;
      g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h); url = cv.toDataURL('image/jpeg', 0.82);
    }
    st.region = keep.region; st.spot = keep.spot; st.spotSet = keep.spotSet; if (keep.clip) this.clipPlanes.push(this.clipPlane);
    this.camera.position.copy(keep.cp); this.controls.target.copy(keep.ct); this.controls.update(); this.applyAll();
    return url;
  }
  isolate(keys) { this.state.isolate = keys && keys.length ? new Set(keys) : null; this.applyAll(); }
  resetView() {
    const st = this.state; st.hidden.clear(); st.opacity = {}; st.color = {}; st.isolate = null; st.highlight = null;
    this.lesionGroup.clear(); this.applyAll();
  }
  select(key) {
    const prev = this.state.selected; const prevSet = this.state.selSet || new Set(); this.state.selected = key; this.state.selSet = new Set(key ? this.members(key) : []);
    if (this.batches && prev !== key) {
      for (const k of new Set([...prevSet, ...this.state.selSet, prev, key])) { const s = this.S.get(k); if (s && s.mesh) { s.special = this.state.selSet.has(k) || !!(this.state.highlight && this.state.highlight.keys.has(k)) || !!this.state.color[k]; s.mesh.visible = !!s.vis; } }
      this._syncBatches();
    }
    this.dirty();
  }
  spotlight(key) { if (this.state.spot === key) return; this.state.spot = key; this.state.spotSet = new Set(key ? this.members(key) : []); this._spotOcc = null; this._spotSig = null; this.applyAll(); }
  // transparencia inteligente: con una estructura resaltada, solo se atenúan casi del todo las piezas que la TAPAN desde la vista actual;
  // el resto conserva más opacidad como contexto. Se recalcula al detener la cámara (no durante el giro).
  _smartSpot(camSig) {
    const st = this.state; if (!st.spot || st.isolate || st.highlight || this._spotSig === camSig) return false;
    this._spotSig = camSig; const B = new THREE.Box3(); for (const k of st.spotSet) { const wb = this.worldBox(k); if (wb) B.union(wb); } if (B.isEmpty()) return false;
    const cam = this.camera.position, c = B.getCenter(V()), dSel = cam.distanceTo(c); const rSel = B.getSize(V()).length() / 2;
    const fwd = c.clone().sub(cam).normalize(); const occ = new Set(); const w = V();
    for (const s of this.S.values()) {
      if (!s.vis || st.spotSet.has(s.key) || s.layer === 0) continue;
      w.copy(s.mesh.geometry.boundingSphere.center).add(s.mesh.position); const rr = s.mesh.geometry.boundingSphere.radius;
      const along = w.clone().sub(cam).dot(fwd); if (along - rr > dSel) continue; // está detrás
      const lateral = w.clone().sub(cam).addScaledVector(fwd, -along).length() * (dSel / Math.max(along, 0.05));
      if (lateral < rSel + rr * (dSel / Math.max(along, 0.05))) occ.add(s.key);
    }
    const prev = this._spotOcc; this._spotOcc = occ;
    return !prev || prev.size !== occ.size || [...occ].some(k => !prev.has(k));
  }

  // ---------- explosión ----------
  setExplode(v) { this.state.explode = v; this.applyAll(); }
  _applyExplode() {
    const e = this.state.explode;
    for (const s of this.S.values()) {
      if (s.key.startsWith('preg_')) continue;
      if (e <= 0) { s.mesh.position.set(0, 0, 0); continue; }
      const c = s.center; const ax = V(0, c.y, -0.02);
      const d = c.clone().sub(ax); d.y = (c.y - 1.0) * 0.18;
      const layerPush = [0.0, 0.10, 0.04, 0.0][s.layer] || 0;
      const r = Math.hypot(d.x, d.z) || 1e-3;
      const dir = V(d.x / r, 0, d.z / r);
      s.mesh.position.set(d.x * 1.6 * e + dir.x * layerPush * e, d.y * e, d.z * 2.2 * e + dir.z * layerPush * e + (s.layer === 3 ? 0.05 * e : 0));
    }
  }

  // ---------- cortes ----------
  setClipOblique(az, el) { const c = this.state.clip; if (az != null) c.az = az; if (el != null) c.el = el; this.setClip('oblicuo'); }
  setClip(axis, pos, flip) {
    const c = this.state.clip; c.axis = axis; if (pos != null) c.pos = pos; if (flip != null) c.flip = flip;
    this.clipPlanes.length = 0;
    if (axis) {
      const b = this.bodyBox();
      let n;
      if (axis === 'oblicuo') { const az = THREE.MathUtils.degToRad(c.az), el = THREE.MathUtils.degToRad(c.el); n = V(-Math.cos(el) * Math.sin(az), -Math.sin(el), -Math.cos(el) * Math.cos(az)).normalize(); }
      else n = axis === 'axial' ? V(0, -1, 0) : axis === 'sagital' ? V(-1, 0, 0) : V(0, 0, -1);
      if (c.flip) n.negate();
      // posición a lo largo de la normal, entre los extremos de la caja del cuerpo proyectados sobre ella
      let mn = Infinity, mx = -Infinity; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const d = -n.dot(V(x, y, z)); mn = Math.min(mn, d); mx = Math.max(mx, d); }
      const d = mn + (mx - mn) * (c.flip ? 1 - c.pos : c.pos);
      this.clipPlane.normal.copy(n); this.clipPlane.constant = d;
      this.clipPlanes.push(this.clipPlane);
    }
    for (const s of this.S.values()) { s.mesh.material.clippingPlanes = this.clipPlanes; s.mesh.material.needsUpdate = true; }
    for (const b of this.batches || []) { b.mat.clippingPlanes = this.clipPlanes; b.mat.needsUpdate = true; }
    this.dirty();
  }
  bodyBox() { const s = this.S.get('skin'); return s ? s.mesh.geometry.boundingBox : new THREE.Box3(V(-0.3, 0, -0.15), V(0.3, 1.75, 0.15)); }

  // ---------- cámara ----------
  focus(key, opts = {}) {
    const s = this.S.get(key); if (!s) return;
    if (s.replaced) { const m = this.members(key); if (m.length && m[0] !== key) return this.focusKeys(m); }
    const wb = this.worldBox(key); const c = wb.getCenter(V());
    const r = Math.max(wb.getSize(V()).length() / 2, 0.03);
    const dist = Math.min(3.2, Math.max(0.22, r / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2)) * (opts.tight ? 1.0 : 1.7)));
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    if (opts.front || dir.z < -0.2 && !opts.keepDir) { if (opts.front) dir.set(c.x * 0.6, 0.12, 1).normalize(); }
    this._animateTo(c, c.clone().add(dir.multiplyScalar(dist)));
  }
  worldBox(key) {
    const s = this.S.get(key); if (!s) return null;
    if (s.key.startsWith('preg_')) { s.mesh.updateMatrixWorld(true); return new THREE.Box3().setFromObject(s.mesh); }
    return s.mesh.geometry.boundingBox.clone().translate(s.mesh.position);
  }
  focusKeys(keys) {
    const b = new THREE.Box3(); for (const k of keys) { const wb = this.worldBox(k); if (wb) b.union(wb); }
    if (b.isEmpty()) return;
    const c = b.getCenter(V()); const r = Math.max(0.05, b.getSize(V()).length() / 2);
    const dist = Math.min(3.4, r / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 1.15);
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    if (dir.z < 0.2) dir.set(0.15, 0.1, 1).normalize();
    this._animateTo(c, c.clone().add(dir.multiplyScalar(dist)));
  }
  view(preset) {
    const b = this.bodyBox(); const c = b.getCenter(V()); const h = b.max.y - b.min.y;
    const d = h * 1.9;
    const P = { anterior: V(0, 0.05, 1), posterior: V(0, 0.05, -1), izquierda: V(1, 0.05, 0), derecha: V(-1, 0.05, 0), superior: V(0, 1, 0.02), inferior: V(0, -1, 0.02) }[preset] || V(0, 0.05, 1);
    this._animateTo(c, c.clone().add(P.normalize().multiplyScalar(d)));
  }
  zoom(f) { const t = this.controls.target, p = this.camera.position; const d = p.clone().sub(t).multiplyScalar(f); this._animateTo(t.clone(), t.clone().add(d), 250); }
  _animateTo(target, pos, ms) {
    const t0 = performance.now(), ft = this.controls.target.clone(), fp = this.camera.position.clone();
    // duración según el recorrido (450–900 ms) y trayectoria en órbita: la cámara gira alrededor del objetivo en vez de cruzar el modelo en línea recta
    const travel = ft.distanceTo(target) + fp.distanceTo(pos); if (ms == null) ms = Math.min(900, 450 + travel * 260); this.animMs = ms; this._animGoal = pos.clone();
    const d0 = fp.clone().sub(ft), d1 = pos.clone().sub(target); const r0 = d0.length(), r1 = d1.length(); d0.normalize(); d1.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(d0, d1); const qi = new THREE.Quaternion(); const dir = V();
    this.dirty();this._anim = (now) => {
      const k = Math.min(1, (now - t0) / ms); const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      this.controls.target.lerpVectors(ft, target, e);
      if (d0.dot(d1) > -0.999) { qi.identity().slerp(q, e); dir.copy(d0).applyQuaternion(qi); this.camera.position.copy(this.controls.target).addScaledVector(dir, r0 + (r1 - r0) * e); }
      else this.camera.position.lerpVectors(fp, pos, e);
      if (k >= 1) this._anim = null; this.dirty();
    };
  }

  // ---------- selección ----------
  _setupPointer() {
    const el = this.renderer.domElement; let down = null;
    el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    el.addEventListener('pointerup', e => {
      if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      // en pantallas táctiles el dedo cubre ~1 cm: más margen de movimiento y búsqueda alrededor del punto si no hay impacto directo
      const touch = e.pointerType === 'touch' || e.pointerType === 'pen';
      if (moved < (touch ? 12 : 6) && performance.now() - down.t < (touch ? 800 : 600)) { const t0 = performance.now(); const hit = this.pickAt(e.clientX, e.clientY, touch ? 16 : 5); this.lastPickMs = performance.now() - t0; this.opts.onPick?.(hit, e); }
      down = null;
    });
  }
  // tol: radio en píxeles para estructuras finas (vasos, nervios); se prueba primero el punto exacto y luego anillos alrededor
  pickAt(cx, cy, tol = 0) {
    const h0 = this._pick1(cx, cy); if (h0 || !tol) return h0;
    for (const rr of [tol * 0.5, tol]) for (let a = 0; a < 8; a++) { const h = this._pick1(cx + rr * Math.cos(a * Math.PI / 4), cy + rr * Math.sin(a * Math.PI / 4)); if (h) return { ...h, near: true }; }
    return null;
  }
  _pick1(cx, cy) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const objs = [...this.S.values()].filter(s => s.vis && s.op > 0.15).map(s => s.mesh);
    const hits = this.raycaster.intersectObjects(objs, false);
    for (const h of hits) {
      if (this.clipPlanes.length && this.clipPlane.distanceToPoint(h.point) < 0) continue;
      const s = this.S.get(h.object.userData.key);
      // atravesar capas muy transparentes
      if (s.op < 0.35 && hits.length > 1 && h !== hits[hits.length - 1]) continue;
      return { key: s.key, point: h.point };
    }
    return null;
  }

  // ---------- enfermedades ----------
  showDisease(spec) {
    this.lesionGroup.clear();
    if (!spec) { this.state.highlight = null; this.applyAll(); return; }
    const keys = new Set((spec.organs || []).flatMap(k => this.expandKey(k)));
    this.state.highlight = { keys, color: spec.color || '#d9480f' };
    const ctx = this._ctx();
    for (const L of spec.lesions || []) {
      for (const k of this.expandKey(L.at, true)) {
        const s = this.S.get(k); if (!s) continue;
        const m = buildLesion(ctx, s.mesh.geometry, L);
        if (m) { m.userData.key = k; this.lesionGroup.add(m); }
      }
    }
    this.applyAll();
  }
  expandKey(k, coarseOnly) {
    const out = [];
    const coarse = this.S.has(k) ? [k] : [...this.S.keys()].filter(key => !this.S.get(key).detail && (key === k + '_l' || key === k + '_r' || key.startsWith(k + '_')));
    for (const c of coarse) {
      const s = this.S.get(c);
      if (!s.replaced || coarseOnly) out.push(c);
      if (!coarseOnly && this.groups?.has(c)) out.push(...this.groups.get(c));
    }
    return out;
  }
  // ---------- modelo detallado (BodyParts3D pieza a pieza) ----------
  async loadDetail(packs, isGroupKeep, onProgress) {
    if (typeof packs === 'string') packs = [{ b64: packs }];
    const serial=this._detailTok;await meshReady();if(this._detailTok!==serial)return false;
    const lod = this.profile === 'ligero'; this.lodActive = lod; let nLod = 0;
    const tok = (this._detailTok = (this._detailTok || 0) + 1);
    this._clearBatches();
    for (const s of [...this.S.values()]) if (s.detail) { this.root.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh.material.dispose(); this.S.delete(s.key); }
    for (const s of this.S.values()) s.replaced = false;
    this.groups = new Map();
    let done = 0, t0 = performance.now();
    for (const pk of packs) for (const part of pk.b64 ? decodeBytes(await unpackAsync(pk.b64)) : []) {
      if(tok!==this._detailTok)return false;
      // cede el hilo principal cada ~12 ms para que la página siga respondiendo
      if (performance.now() - t0 > 12) { onProgress?.(done); await new Promise(r => setTimeout(r, 0)); t0 = performance.now(); if (tok !== this._detailTok) return false; }
      done++;
      if (pk.skip?.(part.name)) continue;
      const meta = this.meta(part.name); if (!meta) continue;
      // perfil Ligero: las piezas de alta resolución vuelven al número de triángulos de la versión anterior
      if (lod && part.lo) { const q = simplifyTo(part.pos, part.idx, part.lo); if (q) { part.pos = q.pos; part.idx = q.idx; nLod++; } }
      if (pk.xf) pk.xf(part.pos, part.name);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(part.pos, 3)); g.setIndex(new THREE.BufferAttribute(part.idx, 1));
      g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
      const tis = tissueOf({ ...meta, key: part.name });
      computeAux(g, tis, tis === 'muscle' ? principalAxis(part.pos) : null);
      const mesh = new THREE.Mesh(g); mesh.name = part.name; this._register(part.name, mesh);
      const s = this.S.get(part.name); s.detail = true; s.group = meta.group;
      if (!this.groups.has(meta.group)) this.groups.set(meta.group, []); this.groups.get(meta.group).push(part.name);
      this.root.add(mesh);
    }
    const NEVER = new Set(['skin', 'spinal_cord']);
    for (const [grp, keys] of this.groups) { const c = this.S.get(grp); if (c && !NEVER.has(grp) && !isGroupKeep(grp)) c.replaced = true; }
    if (tok !== this._detailTok) return false;
    await this._buildBatches(tok);
    if (tok !== this._detailTok) return false;
    // compila los sombreadores antes del primer dibujo (en paralelo si la GPU lo admite): evita un bloqueo largo al terminar la carga
    try { if (this.renderer.compileAsync) await Promise.race([this.renderer.compileAsync(this.scene, this.camera), new Promise(r => setTimeout(r, 8000))]); } catch (e) { }
    if (tok !== this._detailTok) return false;
    this.detailLoaded = true; this._pregSig = undefined; this.lodCount = nLod;
    this.applyAll(); return true;
    this.applyAll();
  }

  // piezas que representan un concepto: él mismo o, si fue sustituido por el detalle, todas sus piezas
  members(key) { const s = this.S.get(key); if (!s) return []; if (s.replaced && this.groups?.has(key)) return this.groups.get(key).filter(k => this.S.has(k)); return [key]; }
  // vincula una estructura base/procedural con sus piezas detalladas: la base se oculta y la búsqueda/enfermedades se expanden a las piezas
  linkGroup(key, keys) { const s = this.S.get(key); if (!s || !keys.length) return; s.replaced = true; this.groups.set(key, keys); }

  // ---------- lotes (BatchedMesh): miles de piezas detalladas en pocas llamadas de dibujo ----------
  // Cada pieza conserva su malla propia (selección, cortes, lesiones, explosión). Las piezas en estado «normal»
  // se dibujan desde un BatchedMesh por (sistema, capa); las resaltadas, seleccionadas o con opacidad propia se dibujan sueltas.
  _clearBatches() {
    for (const b of this.batches || []) { this.root.remove(b.bm); b.bm.dispose(); b.mat.dispose(); }
    this.batches = null;
    for (const s of this.S.values()) s.batch = null;
  }
  async _buildBatches(tok) {
    if (typeof THREE.BatchedMesh !== 'function') return;
    let t0 = performance.now();
    const B = new Map();
    for (const s of this.S.values()) {
      if (!s.detail || s.zo != null) continue; const g = s.mesh.geometry; if (!g.index || !g.attributes.normal) continue;
      if (!g.attributes.fiber) continue;
      const k = s.tissue + '|' + s.sys + '|' + s.layer; let b = B.get(k); if (!b) B.set(k, b = { list: [], nv: 0, ni: 0 });
      b.list.push(s); b.nv += g.attributes.position.count; b.ni += g.index.count;
    }
    this.batches = [];
    try {
      for (const [k, b] of B) {
        const [bt, bs] = k.split('|');
        const mat = makeMaterial(bt, { color: '#ffffff', physical: this.profile !== 'ligero' && !this.light, aux: true, clippingPlanes: this.clipPlanes });
        setOffset(mat, bs);
        const bm = new THREE.BatchedMesh(b.list.length, b.nv, b.ni, mat); bm.userData.batch = k; bm.frustumCulled = false;
        for (const s of b.list) {
          const gid = bm.addGeometry(s.mesh.geometry); const iid = bm.addInstance(gid); bm.setColorAt(iid, s.baseColor); s.batch = { bm, iid, on: true };
          // cede el hilo cada ~12 ms también al construir los lotes (antes era un bloqueo de varios cientos de ms)
          if (tok != null && performance.now() - t0 > 12) { await new Promise(r => setTimeout(r, 0)); t0 = performance.now(); if (tok !== this._detailTok) { bm.dispose(); mat.dispose(); return; } }
        }
        bm.computeBoundingSphere?.();
        this.root.add(bm); this.batches.push({ key: k, bm, list: b.list, mat });
      }
    } catch (e) { console.warn('BatchedMesh no disponible, se dibuja pieza a pieza', e); this._clearBatches(); }
  }
  _syncBatches() {
    if (!this.batches) return;
    const ex = this.state.explode > 0;
    for (const b of this.batches) {
      const cnt = new Map();
      if (!ex) for (const s of b.list) if (s.vis && !s.special) { const q = Math.round(s.op * 500); cnt.set(q, (cnt.get(q) || 0) + 1); }
      let best = null, bc = 0; for (const [q, c] of cnt) if (c > bc) { best = q; bc = c; }
      let any = false;
      for (const s of b.list) {
        const inB = best !== null && s.vis && !s.special && Math.round(s.op * 500) === best;
        if (inB !== s.batch.on) { b.bm.setVisibleAt(s.batch.iid, inB); s.batch.on = inB; }
        if (inB) { s.mesh.visible = false; any = true; }
      }
      b.bm.visible = any;
      const op = best === null ? 1 : best / 500; const m = b.mat; const tr = op < 0.999;
      if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
      m.opacity = op; m.depthWrite = op > 0.55; b.bm.renderOrder = tr ? 5 : 0;
    }
  }

  // ---------- embarazo ----------
  setPregnancy(on, week) { const p = this.state.pregnancy; p.on = on; if (week) p.week = week; this.applyAll(); }
  _applyPregnancy() {
    if (!this.preg) return;
    const p = this.state.pregnancy; const on = p.on;
    const sig = on ? p.week : 0; const changed = sig !== this._pregSig; this._pregSig = sig;
    const info = changed ? this.preg.update(on ? p.week : 0) : this._pregInfo; this._pregInfo = info;
    if (changed && on) for (const k of ['preg_uterus', 'preg_amnion', 'preg_placenta', 'preg_fetus', 'preg_cord']) { const s = this.S.get(k); if (s) { s.mesh.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(s.mesh); s.center = b.getCenter(V()).sub(s.mesh.position); s.radius = b.getSize(V()).length() / 2; s.anchor = b.getCenter(V()).sub(s.mesh.position).add(V(0, 0, b.max.z - b.getCenter(V()).z)); } }
    this.lastPregInfo = info;
    for (const [k, shrink] of [['skin', 0], ['abdominal_muscles', 0.009]]) {
      const skin = this.S.get(k);
      if (!(skin && skin.origPos && changed)) continue;
      const pos = skin.mesh.geometry.attributes.position; const arr = pos.array; arr.set(skin.origPos);
      if (on && info) {
        const { center, back } = info.belly; const radii = info.belly.radii.clone().subScalar(shrink);
        for (let i = 0; i < arr.length; i += 3) {
          const x = arr[i], y = arr[i + 1], z = arr[i + 2];
          if (z < back) continue;
          const dx = (x - center.x) / (radii.x * 1.25), dy = (y - center.y) / (radii.y * 1.12);
          const q = dx * dx + dy * dy; if (q >= 1) continue;
          const ex = (x - center.x) / radii.x, ey = (y - center.y) / radii.y; const e = 1 - ex * ex - ey * ey;
          const target = center.z + radii.z * Math.sqrt(Math.max(0, e));
          if (target <= z) continue;
          const t = Math.min(1, (1 - q) / 0.45); const wgt = t * t * (3 - 2 * t);
          arr[i + 2] = z + (target - z) * wgt;
        }
      }
      pos.needsUpdate = true; skin.mesh.geometry.computeVertexNormals(); skin.mesh.geometry.computeBoundingSphere();
    }
    // desplazar asas intestinales hacia arriba al crecer el útero
    const lift = on ? Math.max(0, (p.week - 16)) * 0.0028 : 0;
    for (const k of ['small_intestine', 'colon', 'appendix']) { const s = this.S.get(k); if (s) { s.mesh.position.y += lift; s.mesh.scale.setScalar(1); } }
  }

  // ---------- etiquetas ----------
  setLabels(on) { this.state.labels = on; this.overlay.hidden = !on; this.dirty(); }
  setLabelKeys(keys) { this.labelKeys = keys; this._occ = null; this.dirty(); }
  _drawLabels() {
    const ov = this.overlay; if (!this.state.labels) return;
    const w = this.host.clientWidth, h = this.host.clientHeight;
    const cands = [];
    const keys = this.labelKeys || [];
    // la prueba de oclusión (rayo cámara→ancla contra todas las mallas) cuesta ~20 ms: durante el giro se reutiliza
    // el último resultado y se recalcula al detener la cámara
    const fast = !!this._lowRes && this._occ; if (!fast) this._occ = new Map(); this._labStale = fast;
    const occluders = fast ? null : [...this.S.values()].filter(o => o.vis && o.op >= 0.5).map(o => o.mesh);
    for (const k of keys) {
      let s = this.S.get(k); if (!s) continue;
      const set = s.replaced ? new Set(this.members(k)) : new Set([k]);
      if (s.replaced) { s = [...set].map(m => this.S.get(m)).filter(m => m && m.vis).sort((a, b) => b.radius - a.radius)[0]; }
      if (!s || !s.vis) continue;
      const wp = s.anchor.clone().add(s.mesh.position);
      const p = wp.clone().project(this.camera);
      if (p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05) continue;
      if (this.clipPlanes.length && this.clipPlane.distanceToPoint(wp) < 0) continue;
      // ¿la tapa otra estructura opaca? (rayo cámara → ancla)
      let behind;
      if (fast) { if (!this._occ.has(k)) continue; behind = this._occ.get(k); }
      else {
        const dir = wp.clone().sub(this.camera.position); const dist = dir.length(); dir.normalize();
        this.raycaster.set(this.camera.position, dir); this.raycaster.far = dist - 0.004;
        const hit = this.raycaster.intersectObjects(occluders, false).find(h => !(this.clipPlanes.length && this.clipPlane.distanceToPoint(h.point) < 0));
        this.raycaster.far = Infinity;
        behind = !!(hit && !set.has(hit.object.userData.key));
        if (behind && k !== this.state.selected) continue;
        this._occ.set(k, behind);
      }
      cands.push({ k, x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, behind });
    }
    const narrow = w < 560;
    const maxN = narrow ? 8 : 16;
    const ins = this.insets || { l: 0, r: 0 };
    const x0 = ins.l, x1 = w - ins.r;
    for (let i = cands.length - 1; i >= 0; i--) if (cands[i].x < x0 + 4 || cands[i].x > x1 - 4) cands.splice(i, 1);
    cands.splice(maxN);
    const cx = (x0 + x1) / 2; const L = [], R = [];
    for (const c of cands) (c.x < cx ? L : R).push(c);
    const place = (arr, side) => {
      const gap = narrow ? 30 : 24; const cap = Math.max(1, Math.floor((h - 28) / gap));
      // si no caben todas en la altura disponible se conservan la seleccionada y las más cercanas al centro (nunca se superponen)
      if (arr.length > cap) { arr.sort((a, b) => (b.k === this.state.selected) - (a.k === this.state.selected) || Math.abs(a.y - h / 2) - Math.abs(b.y - h / 2)); arr.splice(cap); }
      arr.sort((a, b) => a.y - b.y); let last = -1e9;
      for (const c of arr) { c.ly = Math.max(c.y, last + gap); last = c.ly; }
      const over = last - (h - 14); if (over > 0) { for (const c of arr) c.ly -= over; let top = 14; for (const c of arr) { if (c.ly < top) c.ly = top; top = c.ly + gap; } }
      const half = (x1 - x0) / 2;
      for (const c of arr) c.lx = side === 'L' ? (narrow ? x0 + 8 : Math.max(x0 + 12, cx - Math.min(half - 20, 420))) : (narrow ? x1 - 8 : Math.min(x1 - 12, cx + Math.min(half - 20, 420)));
    };
    place(L, 'L'); place(R, 'R');
    let svg = '', html = '';
    const sel = this.state.selected;
    for (const c of [...L, ...R]) {
      const left = c.x < cx; const name = this.meta(c.k)?.name || c.k;
      const cls = (c.k === sel ? ' sel' : '') + (c.behind ? ' behind' : '');
      svg += `<polyline class="ll${cls}" points="${c.x.toFixed(1)},${c.y.toFixed(1)} ${(left ? c.lx + 6 : c.lx - 6).toFixed(1)},${c.ly.toFixed(1)} ${c.lx.toFixed(1)},${c.ly.toFixed(1)}"/><circle class="ld${cls}" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="2.6"/>`;
      html += `<button class="lab${cls} ${left ? 'l' : 'r'}" data-k="${c.k}" style="top:${c.ly.toFixed(1)}px;${left ? 'left' : 'right'}:${(left ? c.lx + 8 : w - c.lx + 8).toFixed(1)}px">${name}</button>`;
    }
    ov.innerHTML = `<svg width="${w}" height="${h}">${svg}</svg>${html}`;
  }

  // ---------- bucle ----------
  _loop(now) {
    if(this.disposed||this.contextLost)return;
    if (this._anim) this._anim(now);
    this.controls.update();
    const st = this.state;
    // el pulso dura unos segundos tras cada cambio de selección/enfermedad y luego queda fijo (no redibuja en bucle)
    const sig = (st.selected || '') + '|' + (st.highlight ? [...st.highlight.keys].length : 0) + '|' + this.lesionGroup.children.length;
    if (sig !== this._pulseSig) { this._pulseSig = sig; this._pulseT = now; }
    const pulse = (st.selected || st.highlight || this.lesionGroup.children.length) && now - this._pulseT < 900 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(pulse||this._aoPending||this._anim||this._spotPending)this.schedule();
    if (!this._needs && !pulse && !this._aoPending && !this._spotPending) return;
    if (!this._needs && now - (this._last || 0) < 60) return;
    this._last = now;
    // pulso de selección / enfermedad
    const t = (now - this._t0) / 1000; const k = pulse ? 0.5 + 0.5 * Math.sin(t * 3.2) : 0.6;
    const lights=new Set([...st.multi,...(st.selSet||[]),...(st.highlight?.keys||[])]);
    for(const id of new Set([...lights,...(this._lit||[])])){
      const s=this.S.get(id);if(!s)continue;
      const m = s.mesh.material;
      if (st.multi.has(s.key) && !st.selSet?.has(s.key)) m.emissive.set(this.opts.accent || '#3fb8a0').multiplyScalar(0.28);
      else if (st.selSet?.has(s.key)) m.emissive.set(this.opts.accent || '#3fb8a0').multiplyScalar(0.18 + 0.22 * k);
      else if (st.highlight && st.highlight.keys.has(s.key)) m.emissive.set(st.highlight.color).multiplyScalar(0.1 + 0.25 * k);
      else m.emissive.setRGB(0, 0, 0);
    }
    this._lit=lights;
    for (const l of this.lesionGroup.children) { const s = this.S.get(l.userData.key); l.position.copy(s ? s.mesh.position : V()); l.visible = !!s; if (l.material.emissive) l.material.emissive.setRGB(0.25 * k, 0.02, 0.02); l.material.clippingPlanes = this.clipPlanes; }
    this.camLight.position.copy(this.camera.position);
    if (this.contextLost) return;
    const tr0 = performance.now();
    // la oclusión ambiental se calcula en un único fotograma cuando la cámara se detiene (sin coste mientras se gira o anima)
    const cam = this.camera.position, tg = this.controls.target;
    const camSig = cam.x.toFixed(5) + cam.y.toFixed(5) + cam.z.toFixed(5) + tg.x.toFixed(5) + tg.y.toFixed(5) + tg.z.toFixed(5);
    const moving = camSig !== this._camSig || this.controls._interacting || !!this._anim || pulse; this._camSig = camSig;
    this._spotPending = !!st.spot && moving;
    const userMove = this.controls._interacting || !!this._anim;
    this._setLowRes(userMove);
    if(userMove||this._wasMoving)this.schedule();
    if (!userMove && this._labStale) this._needs = true;
    if (!moving && st.spot && this._smartSpot(camSig)) { this.applyAll(); return; }
    if (this.aoOn && !moving && this._initAO()) {
      this.aoPass.normalMaterial.clippingPlanes = this.clipPlanes;
      this.composer.render(); this._aoPending = false;
      // coste real medido (las 3 primeras veces se espera a la GPU con finish; la primera incluye compilar shaders y no cuenta); si un fotograma con AO supera 80 ms (tirón visible al soltar) el equipo no lo soporta bien y se desactiva
      if ((this._aoN = (this._aoN || 0) + 1) <= 3) this.renderer.getContext().finish();
      this.lastAoMs = performance.now() - tr0;
      if (this._aoN >= 2 && this._aoN <= 3 && this.lastAoMs > 80) { this.aoOn = false; this.aoAutoOff = Math.round(this.lastAoMs); }
    } else {
      this.renderer.render(this.scene, this.camera);
      if (this.aoOn) { this._aoPending = true; }
    }
    if(!this.aoOn||moving)this.visibleStats={calls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles};
    this.frameMs = performance.now() - tr0;
    // intervalo real entre fotogramas (incluye GPU) mientras el usuario mueve el modelo
    const dt = now - (this._prevRender || now); this._prevRender = now;
    if(userMove&&this._wasMoving&&dt>0)this._adapt(dt);
    this._wasMoving=userMove;
    if(this.refreshMonitor&&(!userMove||now-(this.lastMonitor||0)>350)){
      this.lastMonitor=now;this.refreshMonitor();
    }
    if (this._needs || this._labelTick++ % 4 === 0) this._drawLabels();
    this._needs = false;
  }
  _labelTick = 0;
  // cualquier cambio de la escena invalida la oclusión calculada
  dirtyAO() { this._aoPending = this.aoOn; }
  snapshot() { this.renderer.render(this.scene, this.camera); return this.renderer.domElement.toDataURL('image/jpeg', 0.8); }
}
