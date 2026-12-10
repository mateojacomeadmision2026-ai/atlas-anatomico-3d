# Carga del detalle por tandas (no bloquea la interfaz) e informe de progreso.
p = '/home/user/atlas/src/scene.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
rep("""  loadDetail(packs, isGroupKeep) {
    if (typeof packs === 'string') packs = [{ b64: packs }];""", """  async loadDetail(packs, isGroupKeep, onProgress) {
    if (typeof packs === 'string') packs = [{ b64: packs }];
    const tok = (this._detailTok = (this._detailTok || 0) + 1);""")
rep("""    for (const pk of packs) for (const part of pk.b64 ? decodePack(pk.b64) : []) {
      if (pk.skip?.(part.name)) continue;""", """    let done = 0, t0 = performance.now();
    for (const pk of packs) for (const part of pk.b64 ? decodePack(pk.b64) : []) {
      // cede el hilo principal cada ~12 ms para que la página siga respondiendo
      if (performance.now() - t0 > 12) { onProgress?.(done); await new Promise(r => setTimeout(r, 0)); t0 = performance.now(); if (tok !== this._detailTok) return false; }
      done++;
      if (pk.skip?.(part.name)) continue;""")
rep("""    this._buildBatches();
    this.detailLoaded = true; this._pregSig = undefined;""", """    this._buildBatches();
    this.detailLoaded = true; this._pregSig = undefined;
    this.applyAll(); return true;""")
open(p, 'w').write(s)
p = '/home/user/atlas/src/main.js'
s = open(p).read()
rep("""        viewer.loadDetail([{ b64: GLB('detail-male'), xf, skip: k => fem && maleOnly(k) }, { b64: GLB('z-male'), xf, skip: k => fem && maleOnly(k) }], g => GROUP_KEEP.has(g));""",
    """        const okD = await viewer.loadDetail([{ b64: GLB('detail-male'), xf, skip: k => fem && maleOnly(k) }, { b64: GLB('z-male'), xf, skip: k => fem && maleOnly(k) }], g => GROUP_KEEP.has(g),
          n => status(`Cargando piezas anatómicas detalladas… ${Math.min(99, Math.round(n / DCOUNT * 100))} %`));
        if (!okD || tok !== loadToken) return;""")
open(p, 'w').write(s)
print('ok')
