# Fase 2: sombreado de fibras musculares, perfiles gráficos, resolución adaptativa medida y recuperación del contexto WebGL.
p = '/home/user/atlas/src/scene.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)

rep("export class Viewer {", r"""// ---------- fibras musculares (sombreado educativo) ----------
// Cada pieza muscular recibe por vértice la dirección de su eje principal (análisis de componentes principales de su malla).
// El sombreador dibuja estrías finas paralelas a ese eje perturbando la normal; se atenúan con la distancia (sin parpadeo).
// Es una representación visual aproximada: la dirección real de las fibras varía dentro de cada músculo (penniformes, abanico…).
export const FIBER = { value: 1 };
export function principalAxis(pos) {
  const n = pos.length / 3; let mx = 0, my = 0, mz = 0; for (let i = 0; i < pos.length; i += 3) { mx += pos[i]; my += pos[i + 1]; mz += pos[i + 2]; } mx /= n; my /= n; mz /= n;
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i] - mx, y = pos[i + 1] - my, z = pos[i + 2] - mz; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  let v = [0.3, 1, 0.2];
  for (let it = 0; it < 24; it++) { const w = [xx * v[0] + xy * v[1] + xz * v[2], xy * v[0] + yy * v[1] + yz * v[2], xz * v[0] + yz * v[1] + zz * v[2]]; const l = Math.hypot(...w) || 1; v = w.map(c => c / l); }
  return v;
}
function addFibers(mat) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uFiber = FIBER;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fiber;\nvarying vec3 vFibW;\nvarying vec3 vPosW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFibW = mat3(modelMatrix) * fiber;\nvPosW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFiber;\nvarying vec3 vFibW;\nvarying vec3 vPosW;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (uFiber > 0.0 && dot(vFibW, vFibW) > 0.25) {
    vec3 fW = normalize(vFibW);
    vec3 nW = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
    vec3 q = cross(nW, fW); float ql = length(q);
    if (ql > 0.05) {
      q /= ql;
      float ph = dot(vPosW, q) * 2600.0 + 1.6 * sin(dot(vPosW, fW) * 170.0) + 0.8 * sin(dot(vPosW, q) * 310.0);
      float fade = clamp(1.6 - fwidth(ph), 0.0, 1.0);
      float a = uFiber * 0.24 * fade;
      vec3 qV = normalize((viewMatrix * vec4(q, 0.0)).xyz);
      normal = normalize(normal + qV * a * cos(ph));
      diffuseColor.rgb *= 1.0 - a * 0.45 * (0.5 + 0.5 * sin(ph));
    }
  }`);
  };
  mat.customProgramCacheKey = () => 'fiber-v1';
}
// perfiles gráficos: solo se ofrecen los que los modelos disponibles justifican (no hay «Ultra»)
export const PROFILES = {
  ligero: { label: 'Ligero', dpr: 1, env: false, fibers: false },
  equilibrado: { label: 'Equilibrado', dpr: 1.5, env: true, fibers: true },
  alto: { label: 'Alto', dpr: 2, env: true, fibers: true },
};

export class Viewer {""")

# atributo de fibras para todas las piezas detalladas (los lotes exigen atributos iguales)
rep("""      g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g); mesh.name = part.name; this._register(part.name, mesh);""",
    """      g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
      const fib = new Float32Array(part.pos.length);
      if (meta.kind === 'muscle') { const ax = principalAxis(part.pos); for (let i = 0; i < fib.length; i += 3) { fib[i] = ax[0]; fib[i + 1] = ax[1]; fib[i + 2] = ax[2]; } }
      g.setAttribute('fiber', new THREE.BufferAttribute(fib, 3));
      const mesh = new THREE.Mesh(g); mesh.name = part.name; this._register(part.name, mesh);
      if (meta.kind === 'muscle') { addFibers(mesh.material); mesh.material.needsUpdate = true; }""")
rep("""        const bm = new THREE.BatchedMesh(b.list.length, b.nv, b.ni, mat); bm.userData.batch = k; bm.frustumCulled = false;""",
    """        if (bs === 'mus') addFibers(mat);
        const bm = new THREE.BatchedMesh(b.list.length, b.nv, b.ni, mat); bm.userData.batch = k; bm.frustumCulled = false;""")
rep("""      const k = s.sys + '|' + s.layer; let b = B.get(k);""", """      if (!g.attributes.fiber) continue;
      const k = s.sys + '|' + s.layer; let b = B.get(k);""")

# perfiles, resolución adaptativa y pérdida de contexto
rep("""    host.appendChild(this.renderer.domElement);""", """    host.appendChild(this.renderer.domElement);
    // pérdida/recuperación del contexto WebGL (p. ej. iOS al pasar a segundo plano o GPU reiniciada)
    this.renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); this.contextLost = true; this.opts.onContext?.('lost'); });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => { this.contextLost = false; this._applyProfile(); this.dirty(); this.opts.onContext?.('restored'); });""")
rep("""  dirty() { this._needs = true; }""", """  dirty() { this._needs = true; }
  // ---------- perfil gráfico y resolución adaptativa ----------
  setProfile(name) { this.profile = PROFILES[name] ? name : 'equilibrado'; this.dprScale = 1; this._applyProfile(); }
  _applyProfile() {
    const P = PROFILES[this.profile || 'equilibrado'];
    this.maxDpr = Math.min(window.devicePixelRatio || 1, P.dpr);
    this.renderer.setPixelRatio(Math.max(0.75, this.maxDpr * (this.dprScale || 1)));
    FIBER.value = P.fibers ? 1 : 0;
    if (this._env !== undefined) this.scene.environment = P.env ? this._env : null;
    this.resize();
  }
  // mide el tiempo real de cada fotograma; si es lento, baja la resolución por pasos (y la recupera cuando sobra margen)
  _adapt(ms) {
    const a = this._fa || (this._fa = { sum: 0, n: 0 }); a.sum += ms; a.n++;
    if (a.n < 12) return; const avg = a.sum / a.n; a.sum = 0; a.n = 0; this.lastFrameMs = avg;
    const sc = this.dprScale || 1;
    if (avg > 34 && sc > 0.5) { this.dprScale = Math.max(0.5, sc - 0.15); this._applyProfile(); }
    else if (avg < 12 && sc < 1) { this.dprScale = Math.min(1, sc + 0.1); this._applyProfile(); }
  }""")
rep("""    try { const pm = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.45; pm.dispose(); } catch (e) { }""",
    """    try { const pm = new THREE.PMREMGenerator(this.renderer); this._env = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environment = this._env; this.scene.environmentIntensity = 0.45; pm.dispose(); } catch (e) { this._env = null; }""")
rep("""    this.renderer.render(this.scene, this.camera);
    if (this._needs""", """    if (this.contextLost) return;
    const tr0 = performance.now();
    this.renderer.render(this.scene, this.camera);
    this.frameMs = performance.now() - tr0;
    if (this.controls._interacting || this._anim) this._adapt(this.frameMs);
    if (this._needs""")
rep("""    this.controls.addEventListener('change', () => this.dirty());""", """    this.controls.addEventListener('change', () => this.dirty());
    this.controls.addEventListener('start', () => { this.controls._interacting = true; });
    this.controls.addEventListener('end', () => { this.controls._interacting = false; });""")
open(p, 'w').write(s)
print('ok')
