# Fase 3 (motor): región activa, solo detalle, corte oblicuo, multiselección, estado para deshacer, miniaturas.
p = '/home/user/atlas/src/scene.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)

rep("""      clip: { axis: null, pos: 0.5, flip: false }, highlight: null, pregnancy: { on: false, week: 24 },""",
    """      clip: { axis: null, pos: 0.5, flip: false, az: 30, el: 20 }, highlight: null, pregnancy: { on: false, week: 24 },
      region: null, detailOnly: false, multi: new Set(),""")
rep("""      if (s.key.startsWith('preg_')) vis = vis && preg;""", """      if (s.key.startsWith('preg_')) vis = vis && preg;
      if (st.region && !st.region.has(s.key)) vis = false;
      if (st.detailOnly && !s.detail && !s.replaced) vis = false;""")
rep("""      s.special = !!st.selSet?.has(s.key) ||""", """      s.special = !!st.selSet?.has(s.key) || st.multi.has(s.key) ||""")
rep("""      && st.opacity.skin == null && !st.isolate && !st.highlight && !st.spot && !this.clipPlanes.length && !(st.explode > 0) && !preg;""",
    """      && st.opacity.skin == null && !st.isolate && !st.highlight && !st.spot && !this.clipPlanes.length && !(st.explode > 0) && !preg && !st.region && !st.detailOnly;""")
# emisivo suave fijo para la multiselección
rep("""      if (st.selSet?.has(s.key)) m.emissive.set(""", """      if (st.multi.has(s.key) && !st.selSet?.has(s.key)) m.emissive.set(this.opts.accent || '#3fb8a0').multiplyScalar(0.28);
      else if (st.selSet?.has(s.key)) m.emissive.set(""")
# corte oblicuo
rep("""      const b = this.bodyBox(); const n = axis === 'axial' ? V(0, -1, 0) : axis === 'sagital' ? V(-1, 0, 0) : V(0, 0, -1);
      if (c.flip) n.negate();
      const min = axis === 'axial' ? b.min.y : axis === 'sagital' ? b.min.x : b.min.z;
      const max = axis === 'axial' ? b.max.y : axis === 'sagital' ? b.max.x : b.max.z;
      const p = min + (max - min) * c.pos;
      this.clipPlane.normal.copy(n); this.clipPlane.constant = -n.dot(V(axis === 'sagital' ? p : 0, axis === 'axial' ? p : 0, axis === 'coronal' ? p : 0));""",
    """      const b = this.bodyBox();
      let n;
      if (axis === 'oblicuo') { const az = THREE.MathUtils.degToRad(c.az), el = THREE.MathUtils.degToRad(c.el); n = V(-Math.cos(el) * Math.sin(az), -Math.sin(el), -Math.cos(el) * Math.cos(az)).normalize(); }
      else n = axis === 'axial' ? V(0, -1, 0) : axis === 'sagital' ? V(-1, 0, 0) : V(0, 0, -1);
      if (c.flip) n.negate();
      // posición a lo largo de la normal, entre los extremos de la caja del cuerpo proyectados sobre ella
      let mn = Infinity, mx = -Infinity; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const d = -n.dot(V(x, y, z)); mn = Math.min(mn, d); mx = Math.max(mx, d); }
      const d = mn + (mx - mn) * (c.flip ? 1 - c.pos : c.pos);
      this.clipPlane.normal.copy(n); this.clipPlane.constant = d;""")
rep("""  setClip(axis, pos, flip) {
    const c = this.state.clip; c.axis = axis; if (pos != null) c.pos = pos; if (flip != null) c.flip = flip;""",
    """  setClipOblique(az, el) { const c = this.state.clip; if (az != null) c.az = az; if (el != null) c.el = el; this.setClip('oblicuo'); }
  setClip(axis, pos, flip) {
    const c = this.state.clip; c.axis = axis; if (pos != null) c.pos = pos; if (flip != null) c.flip = flip;""")
rep("""  isolate(keys) {""", """  setRegion(keys) { this.state.region = keys ? new Set(keys) : null; this.applyAll(); }
  setDetailOnly(on) { this.state.detailOnly = !!on; this.applyAll(); }
  setMulti(keys) { this.state.multi = new Set(keys || []); for (const s of this.S.values()) s.mesh && (s.mesh.visible = !!s.vis); this.applyAll(); }
  // estado restaurable (deshacer/rehacer, vistas guardadas)
  captureState() {
    const st = this.state;
    return { hidden: [...st.hidden], opacity: { ...st.opacity }, color: { ...st.color }, isolate: st.isolate ? [...st.isolate] : null, peel: st.peel, sysOn: { ...st.sysOn }, sysOpacity: { ...st.sysOpacity },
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
      const src = this.renderer.domElement; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
      const sa = src.width / src.height, da = w / h; let sw = src.width, sh = src.height; if (sa > da) sw = sh * da; else sh = sw / da;
      g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h); url = cv.toDataURL('image/jpeg', 0.82);
    }
    st.region = keep.region; st.spot = keep.spot; st.spotSet = keep.spotSet; if (keep.clip) this.clipPlanes.push(this.clipPlane);
    this.camera.position.copy(keep.cp); this.controls.target.copy(keep.ct); this.controls.update(); this.applyAll();
    return url;
  }
  isolate(keys) {""")
open(p, 'w').write(s)
print('ok')
