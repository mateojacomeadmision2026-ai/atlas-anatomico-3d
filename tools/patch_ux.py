# Rediseño de experiencia: selector de capas en un toque, pista inicial, bienvenida y atajo ⌘K.
p = '/home/user/atlas/src/main.js'
s = open(p).read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (a[:70], s.count(a)); s = s.replace(a, b)
rep('''<input id="q" type="search" placeholder="Buscar estructura, latín o enfermedad…" autocomplete="off" aria-label="Buscar">''',
    '''<input id="q" type="search" placeholder="Buscar estructura o enfermedad" autocomplete="off" aria-label="Buscar"><kbd>⌘K</kbd>''')
rep('''    <section class="dock" id="right" aria-label="Detalle" hidden></section>''', '''    <section class="dock" id="right" aria-label="Detalle" hidden></section>
    <div id="layerbar" role="group" aria-label="Capa visible">
      <button data-peel="0"><i style="background:#e2b18d"></i><span>Piel</span></button>
      <button data-peel="1"><i style="background:#c0574e"></i><span>Músculos</span></button>
      <button data-peel="2"><i style="background:#ebe3d0"></i><span>Huesos</span></button>
      <button data-peel="2.85"><i style="background:#e89aa2"></i><span>Órganos</span></button>
    </div>
    <div id="hint" hidden>Toca cualquier parte del cuerpo para ver su ficha</div>''')
rep('''function select(key, o = {}) {
  if (!key || !STRUCT[key]) return;''', '''function select(key, o = {}) {
  if (!key || !STRUCT[key]) return;
  hideHint();''')
rep('''renderLeft();
loadModel(S.sex);''', '''// ---------------------------------------------------------------- experiencia: selector de capas, pista, bienvenida, ⌘K
const PEELS = [0, 1, 2, 2.85];
function syncLayerbar() {
  const p = viewer.state.peel; let best = 0; PEELS.forEach((v, i) => { if (Math.abs(v - p) < Math.abs(PEELS[best] - p)) best = i; });
  $$('#layerbar button').forEach((b, i) => b.setAttribute('aria-pressed', i === best ? 'true' : 'false'));
  const r = $('#peel'); if (r && document.activeElement !== r) r.value = p;
}
$$('#layerbar button').forEach(b => b.onclick = () => {
  const v = +b.dataset.peel; const st = viewer.state;
  // un toque = ver esa capa (se reactivan los sistemas por si se habían apagado)
  if (v === 0) for (const s of SYSTEMS) if (s.id !== 'emb' && s.id !== 'art') st.sysOn[s.id] = true;
  viewer.setPeel(v); hideHint(); if (!isMobile() && S.leftOpen && S.leftTab === 'layers') renderLeft();
});
{ const aa = viewer.applyAll.bind(viewer); viewer.applyAll = (...a) => { aa(...a); syncLayerbar(); }; }
function hideHint() { const h = $('#hint'); if (h && !h.hidden) { h.style.transition = 'opacity .3s'; h.style.opacity = 0; setTimeout(() => { h.hidden = true; }, 300); } store.set('hinted', true); }
if (!store.get('hinted', false)) setTimeout(() => { if (!S.selected) $('#hint').hidden = false; }, 2500);
document.addEventListener('keydown', e => {
  if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || ''))) { e.preventDefault(); $('#q').focus(); $('#q').select(); }
  if (e.key === 'Escape' && document.activeElement === $('#q')) $('#q').blur();
});
if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) { const k = $('.search kbd'); if (k) k.textContent = 'Ctrl K'; }
function welcome() {
  if (store.get('welcomed', false) || document.getElementById('welcome')) return;
  const w = document.createElement('div'); w.id = 'welcome'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Bienvenida');
  w.innerHTML = `<div class="wcard">${I.logo}<h2>Atlas Anatómico</h2><p class="sub">Más de 3.000 estructuras del cuerpo humano, en 3D.</p>
    <ul><li><div class="wi">${I.views}</div><div><b>Gira y acerca</b><span>Arrastra para girar. Pellizca o usa la rueda para acercar.</span></div></li>
    <li><div class="wi">${I.tag}</div><div><b>Toca para aprender</b><span>Cada estructura tiene su ficha: origen, inserción, inervación y clínica.</span></div></li>
    <li><div class="wi">${I.layers}</div><div><b>Elige la capa</b><span>Piel, músculos, huesos u órganos con un solo toque, arriba.</span></div></li></ul>
    <button class="btn pri" id="wgo">Comenzar</button></div>`;
  document.body.appendChild(w);
  const close = () => { store.set('welcomed', true); w.style.transition = 'opacity .25s'; w.style.opacity = 0; setTimeout(() => { w.hidden = true; }, 250); };
  $('#wgo', w).onclick = close; w.addEventListener('click', e => { if (e.target === w) close(); }); $('#wgo', w).focus();
}
renderLeft();
loadModel(S.sex).then(() => { syncLayerbar(); welcome(); });''')
open(p, 'w').write(s)
print('ok')
