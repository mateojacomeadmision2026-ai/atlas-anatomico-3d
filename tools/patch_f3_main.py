# Fase 3 (app): regiones y catálogo con miniaturas reales, filtros, multiselección, deshacer/rehacer,
# vistas guardadas, pantalla completa, modo concentración y corte oblicuo.
p = '/home/user/atlas/src/main.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)

# iconos nuevos
rep("""  chart: '<svg""", """  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/></svg>',
  multi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
  full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  focusm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M3 12h3M18 12h3M12 3v3M12 18v3"/></svg>',
  chart: '<svg""")

# barra de herramientas
rep("""      <button class="iconbtn" data-t="panel" title="Capas y estructuras" aria-label="Capas y estructuras">${I.list}</button>
      <span class="sep"></span>""", """      <button class="iconbtn" data-t="catalog" title="Regiones del cuerpo (R)" aria-label="Regiones del cuerpo">${I.grid}</button>
      <button class="iconbtn" data-t="panel" title="Capas y estructuras" aria-label="Capas y estructuras">${I.list}</button>
      <span class="sep"></span>
      <button class="iconbtn" data-t="undo" title="Deshacer (Ctrl+Z)" aria-label="Deshacer">${I.undo}</button>
      <button class="iconbtn" data-t="redo" title="Rehacer (Ctrl+Mayús+Z)" aria-label="Rehacer">${I.redo}</button>
      <button class="iconbtn" data-t="multi" title="Selección múltiple (o Ctrl/⌘ + clic)" aria-label="Selección múltiple" aria-pressed="false">${I.multi}</button>
      <span class="sep"></span>""")
rep("""      <button class="iconbtn" data-t="reset" title="Restablecer vista">${I.home}</button>""",
    """      <button class="iconbtn" data-t="focusmode" title="Modo concentración (F)" aria-label="Modo concentración">${I.focusm}</button>
      <button class="iconbtn" data-t="fullscreen" title="Pantalla completa" aria-label="Pantalla completa">${I.full}</button>
      <button class="iconbtn" data-t="reset" title="Restablecer escena">${I.home}</button>""")
rep("""    <div id="hint" hidden>""", """    <div id="regionchip" hidden></div>
    <div id="multibar" hidden></div>
    <button id="exitfocus" hidden aria-label="Salir del modo concentración">Salir del modo concentración</button>
    <div id="hint" hidden>""")

# selección con evento (multiselección con Ctrl/⌘/Mayús o el botón)
rep("""  onPick: (hit) => onPick(hit),""", """  onPick: (hit, e) => onPick(hit, e),""")
rep("""function onPick(hit) {
  if (games.onPick(hit)) return;""", """function onPick(hit, e) {
  if (games.onPick(hit)) return;
  if (hit && (S.multiMode || e?.ctrlKey || e?.metaKey || e?.shiftKey)) { toggleMulti(hit.key); return; }""")

# herramientas nuevas en el manejador de la barra
rep("""  if (t === 'panel') {""", """  if (t === 'catalog') { openCatalog(); return; }
  if (t === 'undo') { undo(); return; } if (t === 'redo') { redo(); return; }
  if (t === 'multi') { S.multiMode = !S.multiMode; b.setAttribute('aria-pressed', S.multiMode); toast(S.multiMode ? 'Selección múltiple: toca varias estructuras' : 'Selección simple'); renderMulti(); return; }
  if (t === 'fullscreen') { toggleFullscreen(); return; }
  if (t === 'focusmode') { setFocusMode(true); return; }
  if (t === 'panel') {""")
rep("""  else if (t === 'labels') {""", """  else if (t === 'reset') { pushHist(); resetAll(); }
  else if (t === 'labels') {""")
rep("""  else if (t === 'reset') resetAll();""", """  else if (t === 'reset') { }""")

# corte: oblicuo + aviso de recorte visual
rep("""    p.innerHTML = `<h3>Plano de corte</h3><div class="chips" id="cax">${[['', 'Ninguno'], ['axial', 'Axial'], ['sagital', 'Sagital'], ['coronal', 'Coronal']].map(([a, n]) => `<button class="chip" data-a="${a}" aria-pressed="${(c.axis || '') === a}">${n}</button>`).join('')}</div>
      <div class="field"><label class="eyebrow" for="cpos">Posición del plano</label><input id="cpos" type="range" min="0" max="1" step="0.005" value="${c.pos}"></div>
      <label class="row" style="font-size:13px"><input id="cflip" type="checkbox" ${c.flip ? 'checked' : ''}> Invertir el lado visible</label>`;""",
    """    p.innerHTML = `<h3>Plano de corte</h3><div class="chips" id="cax">${[['', 'Ninguno'], ['axial', 'Transversal'], ['sagital', 'Sagital'], ['coronal', 'Coronal'], ['oblicuo', 'Oblicuo']].map(([a, n]) => `<button class="chip" data-a="${a}" aria-pressed="${(c.axis || '') === a}">${n}</button>`).join('')}</div>
      <div class="field"><label class="eyebrow" for="cpos">Posición del plano</label><input id="cpos" type="range" min="0" max="1" step="0.005" value="${c.pos}"></div>
      <div id="cobl" ${c.axis === 'oblicuo' ? '' : 'hidden'}><div class="field"><label class="eyebrow" for="caz">Giro horizontal: <span id="cazv">${c.az}°</span></label><input id="caz" type="range" min="-180" max="180" step="1" value="${c.az}"></div>
        <div class="field"><label class="eyebrow" for="cel">Inclinación: <span id="celv">${c.el}°</span></label><input id="cel" type="range" min="-89" max="89" step="1" value="${c.el}"></div></div>
      <label class="row" style="font-size:13px"><input id="cflip" type="checkbox" ${c.flip ? 'checked' : ''}> Invertir el lado visible</label>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Es un <b>recorte visual</b>: oculta lo que queda a un lado del plano y deja ver el interior de las mallas (que son superficies huecas). No es una sección anatómica con tejidos rellenos.</p>`;
    $('#caz', p).oninput = e => { $('#cazv', p).textContent = e.target.value + '°'; viewer.setClipOblique(+e.target.value, null); };
    $('#cel', p).oninput = e => { $('#celv', p).textContent = e.target.value + '°'; viewer.setClipOblique(null, +e.target.value); };
    $$('input[type=range]', p).forEach(r => r.addEventListener('pointerdown', () => pushHist()));""")
rep("""    $$('[data-a]', p).forEach(b => b.onclick = () => { viewer.setClip(b.dataset.a || null);""",
    """    $$('[data-a]', p).forEach(b => b.onclick = () => { pushHist(); $('#cobl', p).hidden = b.dataset.a !== 'oblicuo'; viewer.setClip(b.dataset.a || null);""")
# vistas guardadas
rep("""    $$('[data-v]', p).forEach(b => b.onclick = () => viewer.view(b.dataset.v));""",
    """    const saved = store.get('views', []);
    p.innerHTML += `<h3 style="margin-top:12px">Mis configuraciones</h3><div class="chips" id="svl">${saved.map((v, i) => `<span class="chip"><button class="linkish" data-sv="${i}">${esc(v.name)}</button><button class="linkish" data-del="${i}" aria-label="Borrar ${esc(v.name)}">✕</button></span>`).join('') || '<span class="muted" style="font-size:12px">Aún no has guardado ninguna.</span>'}</div>
      <div class="chatbox"><input id="svname" placeholder="Nombre (p. ej. «Tórax sin costillas»)" maxlength="60"><button class="btn pri" id="svsave">Guardar</button></div>`;
    $$('[data-v]', p).forEach(b => b.onclick = () => viewer.view(b.dataset.v));
    $$('[data-sv]', p).forEach(b => b.onclick = () => { pushHist(); viewer.restoreState(saved[+b.dataset.sv].st); afterStateChange(); });
    $$('[data-del]', p).forEach(b => b.onclick = () => { saved.splice(+b.dataset.del, 1); store.set('views', saved); closePop(); togglePop('views'); });
    $('#svsave', p).onclick = () => { const name = $('#svname', p).value.trim() || `Vista ${saved.length + 1}`; saved.push({ name, st: viewer.captureState(), sex: S.sex, at: Date.now() }); store.set('views', saved.slice(-30)); toast('Configuración guardada'); closePop(); togglePop('views'); };""")

rep("""// ---------------------------------------------------------------- experiencia: selector de capas, pista, bienvenida, ⌘K""",
    """// ---------------------------------------------------------------- deshacer / rehacer
const HIST = { u: [], r: [] };
function pushHist() { if (viewer.isNull) return; HIST.u.push(viewer.captureState()); if (HIST.u.length > 60) HIST.u.shift(); HIST.r.length = 0; syncHistBtns(); }
function undo() { if (!HIST.u.length) return toast('Nada que deshacer'); HIST.r.push(viewer.captureState()); viewer.restoreState(HIST.u.pop()); afterStateChange(); }
function redo() { if (!HIST.r.length) return toast('Nada que rehacer'); HIST.u.push(viewer.captureState()); viewer.restoreState(HIST.r.pop()); afterStateChange(); }
function syncHistBtns() { const u = $('#tools [data-t=undo]'), r = $('#tools [data-t=redo]'); if (u) u.disabled = !HIST.u.length; if (r) r.disabled = !HIST.r.length; }
function afterStateChange() { S.multi = new Set(viewer.state.multi); renderMulti(); renderRegionChip(); refreshLabels(); if (S.leftOpen) renderLeft(); syncHistBtns(); $('#tools [data-t=cut]')?.setAttribute('aria-pressed', !!viewer.state.clip.axis); }
// las acciones existentes que pasan por apply() quedan registradas
{ const ap = apply; window.__apply = ap; }

// ---------------------------------------------------------------- multiselección
S.multi = new Set();
function toggleMulti(k) { pushHist(); S.multi.has(k) ? S.multi.delete(k) : S.multi.add(k); viewer.setMulti([...S.multi]); renderMulti(); }
function renderMulti() {
  const el = $('#multibar'); const n = S.multi.size;
  if (!n && !S.multiMode) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<span><b>${n}</b> seleccionada${n === 1 ? '' : 's'}</span>${n ? `<button class="btn" data-m="iso">Aislar</button><button class="btn" data-m="hide">Ocultar</button><button class="btn" data-m="ghost">Transparentar</button><button class="btn" data-m="show">Opacas</button><button class="btn" data-m="clear">Limpiar</button>` : '<span class="muted">Toca estructuras para añadirlas</span>'}`;
  $$('[data-m]', el).forEach(b => b.onclick = () => {
    const ks = [...S.multi]; const m = b.dataset.m; if (m !== 'clear') pushHist();
    if (m === 'iso') viewer.isolate(ks); if (m === 'hide') { ks.forEach(k => viewer.state.hidden.add(k)); viewer.applyAll(); }
    if (m === 'ghost') { ks.forEach(k => viewer.state.opacity[k] = 0.25); viewer.applyAll(); } if (m === 'show') { ks.forEach(k => delete viewer.state.opacity[k]); viewer.applyAll(); }
    if (m === 'clear') { S.multi.clear(); viewer.setMulti([]); } refreshLabels(); renderMulti();
  });
}

// ---------------------------------------------------------------- regiones (asignación geométrica con referencias óseas del modelo cargado)
const REGION_DEF = [
  ['cabeza', 'Cabeza y cuello'], ['torax', 'Tórax'], ['abdomen', 'Abdomen'], ['pelvis', 'Pelvis y periné'],
  ['espalda', 'Espalda y columna'], ['msup', 'Miembros superiores'], ['minf', 'Miembros inferiores'], ['todo', 'Cuerpo completo'],
];
const BACK_RE = /spine|vertebr|spinal|sacr|cocc|intervertebral|trapez|latissimus|rhomboid|erector|iliocostal|longissim|spinalis|semispinal|multifid|rotatores|interspinal|intertransvers|levatores costarum|serratus posterior|splenius|thoracolumbar|back_muscles|suboccipital|nuchal|supraspinous|interspinous|flav|posterior longitudinal/i;
function computeRegions() {
  const box = k => { const s = viewer.S.get(k); return s?.mesh ? s.mesh.geometry.boundingBox : null; };
  const cl = [box('clavicle_l'), box('clavicle_r')].filter(Boolean), pel = box('pelvis'), lum = box('spine_lumbar'), rib = [box('ribs_l'), box('ribs_r')].filter(Boolean);
  if (!cl.length || !pel || !lum) return null;
  const neckY = Math.max(...cl.map(b => b.max.y)) + 0.005, thorY = lum.max.y, crestY = pel.max.y, pelLow = pel.min.y;
  const armX = Math.max(...rib.map(b => Math.max(Math.abs(b.min.x), Math.abs(b.max.x)))) + 0.012;
  const R = Object.fromEntries(REGION_DEF.map(([id]) => [id, new Set()]));
  for (const [k, s] of viewer.S) {
    if (!s.mesh || k === 'skin' || k.startsWith('preg_') || s.replaced) continue;
    const t = STRUCT[k]; if (!t) continue;
    const b = s.mesh.geometry.boundingBox; const c = b.getCenter(new (b.min.constructor)()); const ax = Math.abs(c.x);
    R.todo.add(k);
    if (BACK_RE.test(t.en || '') || BACK_RE.test(t.group || '') || BACK_RE.test(k)) R.espalda.add(k);
    if (c.y > neckY && ax < armX) R.cabeza.add(k);
    else if (ax > armX && c.y > pelLow - 0.02) R.msup.add(k);
    else if (c.y < pelLow - 0.01 || (c.y < pelLow + 0.06 && ax > 0.075)) R.minf.add(k);
    else if (c.y < crestY - 0.04) R.pelvis.add(k);
    else if (c.y < thorY) R.abdomen.add(k);
    else R.torax.add(k);
  }
  return { R, refs: { neckY, thorY, crestY, pelLow, armX } };
}
let REG = null; const THUMBS = {};
function regionKeys(id) { if (!REG) REG = computeRegions(); return REG ? [...REG.R[id]] : []; }
function catalogFilter(keys) {
  const f = S.catf || (S.catf = { sys: 'all', depth: 'all', detail: false });
  return keys.filter(k => { const t = STRUCT[k]; const s = viewer.S.get(k); if (!t || !s) return false;
    if (f.sys !== 'all' && t.sys !== f.sys) return false; if (f.depth !== 'all' && String(Math.min(3, t.layer)) !== f.depth) return false; if (f.detail && !t.detail) return false; return true; });
}
function openCatalog() {
  if (viewer.isNull) return toast('El catálogo 3D necesita WebGL');
  closePop(); REG = computeRegions(); if (!REG) return toast('Espera a que termine de cargar el modelo');
  let el = $('#catalog'); if (!el) { el = document.createElement('div'); el.id = 'catalog'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Regiones del cuerpo'); $('#main').appendChild(el); }
  const f = S.catf || (S.catf = { sys: 'all', depth: 'all', detail: false });
  el.hidden = false;
  el.innerHTML = `<div class="cat-head"><div><h2>Explorar por regiones</h2><p class="muted">Modelo ${S.sex === 'male' ? 'masculino' : 'femenino'} · ${viewer.detailLoaded ? 'detalle completo' : 'modelo base'} · miniaturas generadas a partir del propio modelo</p></div><button class="iconbtn" id="catx" aria-label="Cerrar">${I.x}</button></div>
    <div class="cat-filters">
      <label>Sistema <select id="cfsys"><option value="all">Todos</option>${SYSTEMS.filter(y => y.id !== 'emb').map(y => `<option value="${y.id}" ${f.sys === y.id ? 'selected' : ''}>${y.name}</option>`).join('')}</select></label>
      <label>Profundidad <select id="cfdep"><option value="all">Todas</option>${['Superficial (piel)', 'Músculo', 'Hueso y articulaciones', 'Órganos y vísceras'].map((n, i) => `<option value="${i}" ${f.depth === String(i) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="row"><input type="checkbox" id="cfdet" ${f.detail ? 'checked' : ''}> Solo geometría detallada</label>
      <div class="seg" role="group" aria-label="Sexo"><button data-sx="male" aria-pressed="${S.sex === 'male'}">Hombre</button><button data-sx="female" aria-pressed="${S.sex === 'female'}">Mujer</button></div>
    </div>
    <div class="cat-grid">${REGION_DEF.map(([id, name]) => { const n = catalogFilter(regionKeys(id)).length; return `<button class="cat-card" data-r="${id}" ${n ? '' : 'disabled'}><div class="cat-img" id="th-${id}">${THUMBS[S.sex + id] ? `<img src="${THUMBS[S.sex + id]}" alt="">` : '<span class="muted">…</span>'}</div><b>${name}</b><small>${n} estructuras</small></button>`; }).join('')}</div>
    <p class="muted cat-note">La pertenencia a cada región se calcula a partir de la posición de cada pieza respecto a referencias óseas del modelo (clavículas, columna lumbar, pelvis y parrilla costal). Es una aproximación topográfica: las estructuras que cruzan límites se asignan por su centro.</p>`;
  $('#catx', el).onclick = () => { el.hidden = true; };
  $('#cfsys', el).onchange = e => { f.sys = e.target.value; openCatalog(); };
  $('#cfdep', el).onchange = e => { f.depth = e.target.value; openCatalog(); };
  $('#cfdet', el).onchange = e => { f.detail = e.target.checked; openCatalog(); };
  $$('[data-sx]', el).forEach(b => b.onclick = () => { el.hidden = true; switchSex(b.dataset.sx); });
  $$('[data-r]', el).forEach(b => b.onclick = () => { el.hidden = true; openRegion(b.dataset.r); });
  // miniaturas reales (se generan una vez por sexo y región, de forma escalonada para no bloquear)
  const todo = REGION_DEF.map(([id]) => id).filter(id => !THUMBS[S.sex + id]);
  const step = () => { const id = todo.shift(); if (!id || el.hidden) return; const ks = regionKeys(id).filter(k => { const s = viewer.S.get(k); return s && STRUCT[k]?.layer >= 1; });
    THUMBS[S.sex + id] = viewer.thumbnail(ks.length ? ks : regionKeys(id)); const t = $('#th-' + id, el); if (t && THUMBS[S.sex + id]) t.innerHTML = `<img src="${THUMBS[S.sex + id]}" alt="Miniatura de ${REGION_DEF.find(r => r[0] === id)[1]}">`; setTimeout(step, 30); };
  setTimeout(step, 60);
}
function openRegion(id) {
  pushHist(); const ks = catalogFilter(regionKeys(id)); const f = S.catf;
  if (f.sys !== 'all') for (const y of SYSTEMS) viewer.state.sysOn[y.id] = y.id === f.sys || y.id === 'teg' && f.sys === 'teg';
  if (f.depth !== 'all') viewer.state.peel = Math.min(2.85, +f.depth);
  viewer.state.detailOnly = !!f.detail;
  S.region = id === 'todo' ? null : id; viewer.setRegion(id === 'todo' ? null : ks);
  if (id !== 'todo') viewer.focusKeys(ks.filter(k => viewer.S.get(k)?.vis)); else viewer.view('anterior');
  renderRegionChip(); refreshLabels(); if (S.leftOpen) renderLeft();
}
function renderRegionChip() {
  const el = $('#regionchip'); const st = viewer.state;
  if (!st.region && !st.detailOnly) { el.hidden = true; return; }
  const name = st.region ? (REGION_DEF.find(r => r[0] === S.region)?.[1] || 'Región') : 'Cuerpo completo';
  el.hidden = false; el.innerHTML = `<span>${esc(name)}${st.detailOnly ? ' · solo detalle' : ''}</span><button aria-label="Salir de la región" id="rgx">${I.x}</button>`;
  $('#rgx', el).onclick = () => { pushHist(); S.region = null; viewer.state.detailOnly = false; viewer.setRegion(null); renderRegionChip(); refreshLabels(); viewer.view('anterior'); };
}

// ---------------------------------------------------------------- pantalla completa y modo concentración
function toggleFullscreen() {
  const d = document; const el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else if (el.requestFullscreen || el.webkitRequestFullscreen) (el.requestFullscreen || el.webkitRequestFullscreen).call(el).catch?.(() => setFocusMode(true));
  else { toast('Este navegador no permite pantalla completa: se activa el modo concentración'); setFocusMode(true); }
}
function setFocusMode(on) {
  document.documentElement.classList.toggle('focusmode', on); $('#exitfocus').hidden = !on;
  if (on) { closeRight(); if (S.leftOpen) closeLeft(); closePop(); } viewer.setInsets(0, 0); setTimeout(() => viewer.resize(), 50);
}
$('#exitfocus').onclick = () => setFocusMode(false);

// ---------------------------------------------------------------- experiencia: selector de capas, pista, bienvenida, ⌘K""")
rep("""document.addEventListener('keydown', e => {
  if ((e.key === 'k' && (e.metaKey || e.ctrlKey))""", """document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
  if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
  if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (e.key === 'f' || e.key === 'F') { setFocusMode(!document.documentElement.classList.contains('focusmode')); return; }
    if (e.key === 'r' || e.key === 'R') { openCatalog(); return; }
    if (e.key === 'Escape') { if (document.documentElement.classList.contains('focusmode')) setFocusMode(false); const c = $('#catalog'); if (c && !c.hidden) c.hidden = true; }
  }
  if ((e.key === 'k' && (e.metaKey || e.ctrlKey))""")
# capas de un toque también entran en el historial
rep("""  const v = +b.dataset.peel; const st = viewer.state;""", """  pushHist(); const v = +b.dataset.peel; const st = viewer.state;""")
rep("""const apply = (fn) => { fn(); refreshLabels(); };""", """const apply = (fn) => { pushHist(); fn(); refreshLabels(); };""")
open(p, 'w').write(s)
print('ok')
