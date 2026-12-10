# Fase 1 (motor): concepto ≠ malla (selección/foco/resaltado de conjuntos), etiquetas sin estructuras ocultas tras otras.
p = '/home/user/atlas/src/scene.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)

# --- conjuntos: un concepto sustituido por piezas detalladas se representa por todas sus piezas
rep("""  // vincula una estructura base/procedural""", """  // piezas que representan un concepto: él mismo o, si fue sustituido por el detalle, todas sus piezas
  members(key) { const s = this.S.get(key); if (!s) return []; if (s.replaced && this.groups?.has(key)) return this.groups.get(key).filter(k => this.S.has(k)); return [key]; }
  // vincula una estructura base/procedural""")
rep("""      if (st.spot && !st.isolate && !st.highlight && s.key !== st.spot && vis) op = Math.min(op, s.layer === 0 ? 0.06 : 0.2);""",
    """      if (st.spot && !st.isolate && !st.highlight && !st.spotSet?.has(s.key) && vis) op = Math.min(op, s.layer === 0 ? 0.06 : 0.2);""")
rep("""      s.special = s.key === st.selected || !!(st.highlight && st.highlight.keys.has(s.key)) || !!st.color[s.key];""",
    """      s.special = !!st.selSet?.has(s.key) || !!(st.highlight && st.highlight.keys.has(s.key)) || !!st.color[s.key];""")
rep("""    const prev = this.state.selected; this.state.selected = key;""",
    """    const prev = this.state.selected; const prevSet = this.state.selSet || new Set(); this.state.selected = key; this.state.selSet = new Set(key ? this.members(key) : []);""")
rep("""      for (const k of [prev, key]) { const s = this.S.get(k); if (s && s.mesh) { s.special = k === key || !!(this.state.highlight && this.state.highlight.keys.has(k)) || !!this.state.color[k]; s.mesh.visible = !!s.vis; } }""",
    """      for (const k of new Set([...prevSet, ...this.state.selSet, prev, key])) { const s = this.S.get(k); if (s && s.mesh) { s.special = this.state.selSet.has(k) || !!(this.state.highlight && this.state.highlight.keys.has(k)) || !!this.state.color[k]; s.mesh.visible = !!s.vis; } }""")
rep("""  spotlight(key) { if (this.state.spot === key) return; this.state.spot = key; this.applyAll(); }""",
    """  spotlight(key) { if (this.state.spot === key) return; this.state.spot = key; this.state.spotSet = new Set(key ? this.members(key) : []); this.applyAll(); }""")
rep("""      if (s.key === st.selected) m.emissive.set(""", """      if (st.selSet?.has(s.key)) m.emissive.set(""")
rep("""  focus(key, opts = {}) {
    const s = this.S.get(key); if (!s) return;""", """  focus(key, opts = {}) {
    const s = this.S.get(key); if (!s) return;
    if (s.replaced) { const m = this.members(key); if (m.length && m[0] !== key) return this.focusKeys(m); }""")

# --- etiquetas: concepto sustituido → ancla en su pieza visible mayor; ocultar etiquetas de estructuras tapadas
rep("""    for (const k of keys) {
      const s = this.S.get(k); if (!s || !s.vis) continue;
      const p = s.anchor.clone().add(s.mesh.position).project(this.camera);
      if (p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05) continue;
      if (this.clipPlanes.length && this.clipPlane.distanceToPoint(s.anchor) < 0) continue;
      cands.push({ k, x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h });
    }""", """    const occluders = [...this.S.values()].filter(o => o.vis && o.op >= 0.5).map(o => o.mesh);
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
      const dir = wp.clone().sub(this.camera.position); const dist = dir.length(); dir.normalize();
      this.raycaster.set(this.camera.position, dir); this.raycaster.far = dist - 0.004;
      const hit = this.raycaster.intersectObjects(occluders, false).find(h => !(this.clipPlanes.length && this.clipPlane.distanceToPoint(h.point) < 0));
      this.raycaster.far = Infinity;
      if (hit && !set.has(hit.object.userData.key) && k !== this.state.selected) continue;
      cands.push({ k, x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, behind: !!(hit && !set.has(hit.object.userData.key)) });
    }""")
rep("""      const cls = c.k === sel ? ' sel' : '';""", """      const cls = (c.k === sel ? ' sel' : '') + (c.behind ? ' behind' : '');""")
open(p, 'w').write(s)
print('ok')
