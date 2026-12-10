# Todas las descargas pasan por un único ayudante: capacidad «downloads» dentro de claude.ai; descarga normal fuera.
p = '/home/user/atlas/src/notebook.js'
s = open(p).read()
a = """export function download(name, text, type = 'text/plain') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.hidden = true; }, 1500);
}"""
assert s.count(a) == 1
s = s.replace(a, """// Descarga de un archivo generado. Dentro de claude.ai usa la capacidad «downloads» (el visor pide confirmación);
// en el archivo local o la PWA usa la descarga normal del navegador. Devuelve 'saved' | 'declined' | 'browser'.
let dlNS;
export async function download(name, data, type = 'text/plain') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (window.claude?.use) {
    if (dlNS === undefined) { try { dlNS = await window.claude.use('downloads'); } catch { dlNS = null; } }
    if (dlNS) {
      try { await dlNS.save({ filename: name, data: blob }); return 'saved'; }
      catch (e) { if (e?.code === 'declined' || e?.code === 'rate_limited') return 'declined'; }
    }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.hidden = true; }, 1500);
  return 'browser';
}""")
open(p, 'w').write(s)
p = '/home/user/atlas/src/main.js'
s = open(p).read()
a = """  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'atlas-anatomico-3d.html';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.hidden = true; }, 2000);
  toast('Descargando el atlas completo para uso sin conexión');"""
assert s.count(a) == 1
s = s.replace(a, """  toast('Preparando el atlas completo para uso sin conexión…');
  download('atlas-anatomico-3d.html', html, 'text/html').then(r => toast(r === 'declined' ? 'Descarga cancelada' : 'Atlas guardado: ábrelo con doble clic, sin conexión'));""")
a = """  $$('[data-sd]', el).forEach(b => b.onclick = () => { const x = shots.find(y => y.id === b.dataset.sd); const a = document.createElement('a'); a.href = x.img; a.download = (x.title || 'captura').replace(/[^\\w\\-áéíóúñ ]/gi, '') + '.jpg'; a.click(); });"""
assert s.count(a) == 1
s = s.replace(a, """  $$('[data-sd]', el).forEach(b => b.onclick = async () => { const x = shots.find(y => y.id === b.dataset.sd); const blob = await (await fetch(x.img)).blob(); download((x.title || 'captura').replace(/[^\\w\\-áéíóúñ ]/gi, '').trim() + '.jpg', blob, 'image/jpeg'); });""")
open(p, 'w').write(s)
print('ok')
