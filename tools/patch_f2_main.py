p = '/home/user/atlas/src/scene.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
rep("""    if (this.controls._interacting || this._anim) this._adapt(this.frameMs);""",
    """    // intervalo real entre fotogramas (incluye GPU) mientras el usuario mueve el modelo
    const dt = now - (this._prevRender || now); this._prevRender = now;
    if ((this.controls._interacting || this._anim) && dt > 0 && dt < 500) this._adapt(dt); else this._fa = null;""")
open(p, 'w').write(s)

p = '/home/user/atlas/src/main.js'
s = open(p).read()
rep("""  meta: k => { const s = STRUCT[k]; return s && { sys: s.sys, layer: s.layer, col: s.col, op: s.op, name: shortName(s), group: s.group, zo: s.zo }; },""",
    """  meta: k => { const s = STRUCT[k]; return s && { sys: s.sys, layer: s.layer, col: s.col, op: s.op, name: shortName(s), group: s.group, zo: s.zo, kind: s.kind }; },""")
# perfil automático: software → ligero; móvil → equilibrado; escritorio → alto
rep("""  if (soft) { viewer.scene.environment = null; viewer.scene.children.forEach(o => { if (o.isHemisphereLight) o.intensity = 1.6; }); }""",
    """  const auto = soft ? 'ligero' : (isMobile() || (navigator.deviceMemory && navigator.deviceMemory <= 4)) ? 'equilibrado' : 'alto';
  viewer.setProfile?.(store.get('gfx', null) || auto); viewer.autoProfile = auto;
  if (soft) viewer.scene.children.forEach(o => { if (o.isHemisphereLight) o.intensity = 1.6; });""")
open(p, 'w').write(s)
print('ok')
