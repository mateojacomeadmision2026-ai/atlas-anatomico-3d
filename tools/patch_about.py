p = '/home/user/atlas/src/main.js'
s = open(p).read()
old = """      <label class="row" style="justify-content:space-between;padding:6px 0"><span>Modo ligero (móviles antiguos: modelo simplificado, menor resolución)</span><input type="checkbox" id="lightTg" ${S.light ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent)"></label>"""
new = """      <label class="row" style="justify-content:space-between;padding:6px 0"><span>Detalle completo: cada hueso, diente, músculo, vaso y parte de órgano (≈1650 piezas)</span><input type="checkbox" id="detailTg" ${store.get('detail', true) ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent)"></label>
      <label class="row" style="justify-content:space-between;padding:6px 0"><span>Modo ligero (móviles antiguos: modelo simplificado, sin detalle, menor resolución)</span><input type="checkbox" id="lightTg" ${S.light ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent)"></label>"""
assert old in s; s = s.replace(old, new)
old = """  $('#lightTg', R).onchange ="""
new = """  $('#detailTg', R).onchange = e => { store.set('detail', e.target.checked); loadModel(S.sex); toast(e.target.checked ? 'Cargando el detalle completo…' : 'Modelo simplificado por sistemas'); };
  $('#lightTg', R).onchange ="""
assert old in s; s = s.replace(old, new)
old = """Preparación como mallas glTF separadas: <b>open-anatomy-3d</b> 0.1.0 (CC BY 4.0).</p>"""
new = """Preparación como mallas glTF separadas: <b>open-anatomy-3d</b> 0.1.0 (CC BY 4.0). Modelo detallado pieza a pieza (≈1650 conceptos FMA de BodyParts3D 4.0, simplificados por el proyecto human-atlas y empaquetados por <b>A Bússola MED</b>, CC BY 4.0).</p>
      <p style="margin-top:6px"><b>Modelo detallado:</b> cada pieza conserva su identificador FMA y su nombre inglés; los nombres en español se tradujeron desde la terminología anatómica y el latín sigue la Terminologia Anatomica en huesos, dientes y músculos. La versión femenina del detalle se obtuvo ajustando cada pieza a la región correspondiente del cuerpo femenino; es una aproximación (BodyParts3D procede de un varón).</p>"""
assert old in s; s = s.replace(old, new)
open(p, 'w').write(s)
print('ok')
