# Fase 5: ficha universitaria transparente, sinónimos y búsqueda ampliada, cuaderno, copias de seguridad, Anki,
# historial de exámenes, tiempo de estudio, visto/practicado/dominado, ámbitos de examen y modo sin etiquetas.
p = '/home/user/atlas/src/main.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)

rep("import { makeAI, AI_PROVIDERS } from './ai.js';", """import { makeAI, AI_PROVIDERS } from './ai.js';
import { shotsAll, shotPut, shotDel, makeBackup, validateBackup, restoreBackup, wipeAll, download, ankiCSV } from './notebook.js';""")

# ---------- sinónimos (epónimos y nombres alternativos de uso docente) ----------
rep("""const ZCOUNT = Object.keys(ZN).length""", """// sinónimos de uso docente (epónimos y nombres alternativos); se asignan por coincidencia con el nombre en español
const SYN_RULES = [
  [/^trompa auditiva/i, ['trompa de Eustaquio']], [/conducto parot[ií]deo/i, ['conducto de Stenon']], [/conducto submandibular/i, ['conducto de Wharton']],
  [/trompa uterina|tuba uterina/i, ['trompa de Falopio', 'salpinge']], [/r[oó]tula/i, ['patela']], [/peron[eé]/i, ['fíbula']], [/c[uú]bito/i, ['ulna']], [/astr[aá]galo/i, ['talus']],
  [/cisura lateral/i, ['cisura de Silvio']], [/^surco central/i, ['cisura de Rolando']], [/acueducto del mesenc[eé]falo/i, ['acueducto de Silvio']], [/^hip[oó]fisis/i, ['glándula pituitaria']],
  [/platisma/i, ['músculo cutáneo del cuello']], [/ligamento inguinal/i, ['ligamento de Poupart', 'arco crural']], [/epipl[oó]n/i, ['omento']], [/vejiga biliar|ves[ií]cula biliar/i, ['vesícula biliar']],
  [/n[uú]cleo pulposo/i, ['núcleo gelatinoso']], [/ap[eé]ndice vermiforme/i, ['apéndice cecal']], [/esternocleidomastoideo/i, ['ECM', 'SCM']], [/gastrocnemio/i, ['gemelos']],
  [/^ventr[ií]culo cuarto|cuarto ventr[ií]culo/i, ['IV ventrículo']], [/nervio vago/i, ['neumogástrico', 'par craneal X']], [/nervio facial/i, ['par craneal VII']], [/nervio trig[eé]mino/i, ['par craneal V']],
  [/nervio [oó]ptico/i, ['par craneal II']], [/oculomotor/i, ['motor ocular común', 'par craneal III']], [/nervio troclear/i, ['patético', 'par craneal IV']], [/nervio abducens/i, ['motor ocular externo', 'par craneal VI']],
  [/hipogloso/i, ['par craneal XII']], [/glosofar[ií]ngeo/i, ['par craneal IX']], [/nervio accesorio/i, ['espinal', 'par craneal XI']], [/vestibulococlear/i, ['estatoacústico', 'par craneal VIII']],
  [/nervio ci[aá]tico/i, ['nervio isquiático']], [/arteria femoral profunda|profunda del muslo/i, ['arteria femoral profunda']], [/v[aá]lvula tric[uú]spide|auriculoventricular derecha/i, ['válvula tricúspide']],
  [/v[aá]lvula mitral|auriculoventricular izquierda/i, ['válvula mitral', 'válvula bicúspide']], [/atrio/i, ['aurícula']], [/^estribo/i, ['stapes']], [/^martillo/i, ['malleus']], [/^yunque/i, ['incus']],
  [/sustancia negra/i, ['locus niger']], [/cuerpo amigdalino/i, ['amígdala cerebral']], [/glándula seminal/i, ['vesícula seminal']], [/cigom[aá]tico/i, ['malar']],
];
for (const t of Object.values(STRUCT)) { const sy = []; for (const [re, list] of SYN_RULES) if (re.test(t.es)) sy.push(...list); if (sy.length) t.syn = [...new Set(sy)]; }
const ZCOUNT = Object.keys(ZN).length""")

# ---------- búsqueda: sinónimos, región, sistema, lateralidad y función ----------
rep("""    const v = sc([s.es, s.la, s.en, ...(s.syn || [])]); if (v) st.push({ v: v + (vs.replaced ? 0.5 : 0), k, s, n: vs.replaced ? n : 0 });""",
    """    let v = sc([s.es, s.la, s.en, ...(s.syn || [])]);
    if (!v) { const extra = [SYS[s.sys]?.name, regionNames(k), s.side === 'l' ? 'izquierdo izquierda' : s.side === 'r' ? 'derecho derecha' : '', funcText(k)].join(' '); if (terms.every(x => norm(extra + ' ' + s.es).includes(x))) v = 0.4; }
    if (v) st.push({ v: v + (vs.replaced ? 0.5 : 0), k, s, n: vs.replaced ? n : 0, why: v === 0.4 ? 'coincide por región, sistema, lado o función' : (s.syn && !sc([s.es, s.la, s.en]) ? 'sinónimo: ' + s.syn.join(', ') : '') });""")
rep("""${x.n ? ` · conjunto de ${x.n} piezas` : ''}</small>`,""", """${x.n ? ` · conjunto de ${x.n} piezas` : ''}${x.why ? ` · ${esc(x.why)}` : ''}</small>`,""")
rep("""  st.sort((a, b) => b.v - a.v || a.s.es.length - b.s.es.length);""", """  st.sort((a, b) => b.v - a.v || a.s.es.length - b.s.es.length);
  if (st.length > 8 && st[0].v <= 0.4) { const more = st.length; acItems.push({ html: `<small>${more} estructuras coinciden; mostrando las 8 primeras</small>`, go: () => { }, g: 'Estructuras' }); }""")

# ---------- ficha universitaria ----------
rep("""      ${relatedDiseases(k)}`;
    $('#aFocus', body).onclick""", """      ${fichaHTML(k, d)}
      ${relatedDiseases(k)}`;
    bindFicha(k, d, body);
    $('#aFocus', body).onclick""")
rep("""function relatedDiseases(k) {""", """// ---------- ficha universitaria: cada campo con su origen; lo que no existe se marca como pendiente, nunca se inventa ----------
const PEND = '<span class="pend">Pendiente de revisión</span>';
function hyGet(d, label) { const r = (d.hy || []).find(([h]) => h === label); return r ? r[1] : null; }
function regionNames(k) { if (!REG) return ''; return REGION_DEF.filter(([id]) => id !== 'todo' && REG.R[id]?.has(k)).map(r => r[1]).join(', '); }
function funcText(k) { const t = STRUCT[k]; if (!t) return ''; if (t.detail) { const d = highYield(t); return (d.hy.find(([h]) => h === 'Acción') || [])[1] || ''; } return (CONTENT[t.base] || {}).fn || ''; }
function provenance(k) {
  const t = STRUCT[k]; const fem = S.sex === 'female';
  if (!t) return '';
  if (viewer.S.get(k)?.procedural || k.startsWith('p_') || k.startsWith('preg_')) return 'Geometría <b>esquemática</b> generada por el atlas (aproximación educativa, no modelo anatómico de referencia).';
  if (t.src === 'bp3d') return `Modelo de referencia <b>BodyParts3D</b> (DBCLS, CC BY 4.0), identificador FMA ${esc(k.replace('fma', ''))}; simplificado.${fem ? ' En el modelo femenino es una <b>adaptación geométrica</b> del modelo masculino (no es anatomía femenina original).' : ''}`;
  if (t.src === 'z') return `Modelo de referencia <b>Z-Anatomy</b> (CC BY-SA 4.0), alineado con el esqueleto del atlas y simplificado.${fem ? ' En el modelo femenino es una <b>adaptación geométrica</b> del modelo masculino.' : ''}`;
  return `Modelo base <b>open-anatomy-3d</b> (BodyParts3D, HRA y MakeHuman; CC BY 4.0 / CC0).${fem && /uterus|ovar|vagin|breast|mama|tuba|preg/i.test(k) ? ' Órgano femenino de <b>HRA 3D Reference Organs</b> (HuBMAP).' : ''}`;
}
function stableId(k) { const t = STRUCT[k]; if (t?.src === 'bp3d') return 'FMA:' + k.replace('fma', ''); if (t?.src === 'z') return 'Z-Anatomy:' + k.replace(/^z_/, ''); return 'atlas:' + k; }
function fichaHTML(k, d) {
  const own = !d.detail; const c = CONTENT[d.base] || {};
  const rows = [
    ['Nombre en español', d.es], ['Nombre en latín', d.la ? d.la + (d.laSrc === 'z' && d.src === 'bp3d' ? ' (Terminologia Anatomica vía Z-Anatomy)' : '') : null], ['Nombre en inglés', d.en],
    ['Sinónimos', d.syn?.join(', ') || null], ['Identificador estable', stableId(k)], ['Sistema', SYS[d.sys]?.name], ['Región', regionNames(k) || d.reg || null],
    ['Lateralidad', d.side === 'l' ? 'Izquierda' : d.side === 'r' ? 'Derecha' : null],
    ['Definición', own ? c.def || null : null], ['Función', hyGet(d, 'Acción') || (own ? d.fn : null)],
    ['Origen', hyGet(d, 'Origen')], ['Inserción', hyGet(d, 'Inserción')],
    ['Irrigación arterial', hyGet(d, 'Irrigación') || (own ? d.irr : null)], ['Drenaje venoso', own ? c.ven || null : null], ['Drenaje linfático', own ? c.lin || null : null],
    ['Inervación', hyGet(d, 'Inervación') || (own ? d.inerv : null)], ['Relaciones', own ? d.rel : null], ['Correlación clínica', hyGet(d, 'Clínica') || (own ? d.clin : null)],
    ['Variaciones anatómicas', own ? d.qx?.var || null : null],
  ];
  const kindLabel = d.kind === 'muscle' ? ['Origen', 'Inserción'] : [];
  const shown = rows.filter(([h, v]) => v || !['Origen', 'Inserción'].includes(h) || kindLabel.includes(h));
  const pend = shown.filter(([, v]) => !v || v === '—').length;
  return `<details class="ficha" ${store.get('fichaOpen', false) ? 'open' : ''}><summary><span>Ficha universitaria</span><small>${shown.length - pend}/${shown.length} campos con contenido</small></summary>
    <div class="hy">${shown.map(([h, v]) => `<div class="hyr"><span>${esc(h)}</span><p>${v && v !== '—' ? esc(v) : PEND}</p></div>`).join('')}</div>
    <div class="sec"><h4>Procedencia del modelo</h4><p>${provenance(k)}</p></div>
    ${d.review ? `<div class="disclaimer">${I.warn}<span><b>Lateralidad en revisión.</b> ${esc(d.review)}</span></div>` : ''}
    <div class="sec"><h4>Estado de revisión científica</h4><p>${d.detail && d.hy?.length ? 'Datos de alto rendimiento redactados con textos de referencia (Moore, Gray, Netter, Terminologia Anatomica). ' : own && d.fn ? 'Contenido redactado con fuentes académicas generales del atlas. ' : ''}Sin validación por profesionales: <b>pendiente de revisión</b>.${d.detail && !d.hy?.length ? ' Esta pieza aún no tiene datos específicos; los campos marcados están pendientes.' : ''}</p></div>
    <div class="sec"><h4>Bibliografía</h4><p>${d.detail && d.hy?.length ? 'Moore KL et al. <i>Anatomía con orientación clínica</i>; Drake RL et al. <i>Gray. Anatomía para estudiantes</i>; Netter FH. <i>Atlas de anatomía humana</i>; FIPAT. <i>Terminologia Anatomica</i>, 2.ª ed. (2019).' : 'Fuentes generales indicadas en «Acerca del atlas». Referencias específicas: pendiente de revisión.'}</p></div>
  </details>
  <div class="sec nb"><h4>Mi cuaderno</h4>
    <div class="actions"><button class="btn" id="nbFav" aria-pressed="${isFav(d.base)}">${isFav(d.base) ? '★ En favoritos' : '☆ Favorito'}</button><button class="btn" id="nbList">+ Lista</button><button class="btn" id="nbShot">Captura</button><button class="btn" id="nbFc">+ Flashcard</button></div>
    <textarea id="nbNote" placeholder="Escribe aquí tus apuntes sobre esta estructura (se guardan en este navegador)">${esc(notes()[d.base] || '')}</textarea></div>`;
}
const notes = () => store.get('notes', {});
const isFav = b => store.get('favs', []).includes(b);
function bindFicha(k, d, body) {
  const det = $('details.ficha', body); det && det.addEventListener('toggle', () => store.set('fichaOpen', det.open));
  $('#nbNote', body).oninput = e => { const n = notes(); if (e.target.value.trim()) n[d.base] = e.target.value; else delete n[d.base]; store.set('notes', n); };
  $('#nbFav', body).onclick = () => { const f = store.get('favs', []); const i = f.indexOf(d.base); i >= 0 ? f.splice(i, 1) : f.push(d.base); store.set('favs', f); renderRight(); };
  $('#nbFc', body).onclick = () => { const id = 's:' + d.base; if (!fc[id]) { fc[id] = { ef: 2.5, iv: 0, due: Date.now(), n: 0 }; saveProg(); } toast('Añadida a tus flashcards'); };
  $('#nbShot', body).onclick = () => captureShot(k);
  $('#nbList', body).onclick = () => {
    const L = store.get('lists', {}); const names = Object.keys(L);
    const name = prompt(`Añadir «${d.es}» a una lista.\\nEscribe el nombre de una lista${names.length ? ' (existentes: ' + names.join(', ') + ')' : ''}:`, names[0] || 'Repaso');
    if (!name) return; const nm = name.trim().slice(0, 60); (L[nm] ||= []); if (!L[nm].includes(d.base)) L[nm].push(d.base); store.set('lists', L); toast(`Añadida a «${nm}»`);
  };
}
async function captureShot(k) {
  if (viewer.isNull) return toast('Las capturas necesitan el modelo 3D');
  viewer.renderer.render(viewer.scene, viewer.camera); const src = viewer.renderer.domElement;
  const cv = document.createElement('canvas'); const sc = Math.min(1, 1280 / src.width); cv.width = Math.round(src.width * sc); cv.height = Math.round(src.height * sc);
  const g = cv.getContext('2d'); g.fillStyle = getComputedStyle(document.body).backgroundColor || '#000'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(src, 0, 0, cv.width, cv.height);
  const id = 'c' + Date.now(); await shotPut({ id, img: cv.toDataURL('image/jpeg', 0.85), title: STRUCT[k]?.es || 'Vista del atlas', key: k || '', at: Date.now() });
  toast('Captura guardada en tu Cuaderno'); annotateShot(id);
}
// anotación sobre la captura: trazos a mano alzada y texto, guardados en la propia imagen
async function annotateShot(id) {
  const s = (await shotsAll()).find(x => x.id === id); if (!s) return;
  const ov = document.createElement('div'); ov.id = 'annot'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Anotar captura');
  ov.innerHTML = `<div class="an-bar"><b>${esc(s.title)}</b><span class="muted">Dibuja sobre la imagen · toca «Texto» y luego un punto para escribir</span><div class="actions" style="margin:0"><input type="color" id="anCol" value="#ffcc00" aria-label="Color"><button class="btn" id="anTxt">Texto</button><button class="btn" id="anClr">Borrar trazos</button><button class="btn" id="anCancel">Cancelar</button><button class="btn pri" id="anSave">Guardar</button></div></div><canvas id="anCv"></canvas>`;
  document.body.appendChild(ov);
  const cv = $('#anCv', ov); const g = cv.getContext('2d'); const img = new Image();
  await new Promise(r => { img.onload = r; img.src = s.img; });
  cv.width = img.width; cv.height = img.height; const redraw = () => g.drawImage(img, 0, 0); redraw();
  let drawing = false, textMode = false; const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.onpointerdown = e => { const [x, y] = pt(e); g.strokeStyle = g.fillStyle = $('#anCol', ov).value; g.lineWidth = Math.max(3, cv.width / 300); g.lineCap = 'round';
    if (textMode) { const t = prompt('Texto de la anotación:'); if (t) { g.font = `600 ${Math.round(cv.width / 40)}px system-ui`; g.fillText(t.slice(0, 80), x, y); } textMode = false; return; }
    drawing = true; g.beginPath(); g.moveTo(x, y); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (!drawing) return; const [x, y] = pt(e); g.lineTo(x, y); g.stroke(); };
  cv.onpointerup = () => { drawing = false; };
  $('#anTxt', ov).onclick = () => { textMode = true; toast('Toca donde quieras escribir'); };
  $('#anClr', ov).onclick = redraw;
  const close = () => { ov.hidden = true; ov.innerHTML = ''; };
  $('#anCancel', ov).onclick = close;
  $('#anSave', ov).onclick = async () => { await shotPut({ ...s, img: cv.toDataURL('image/jpeg', 0.85) }); close(); toast('Anotación guardada'); if (S.mode === 'study' && S.study === 'notes') renderLeft(); };
}
function relatedDiseases(k) {""")

# ---------- seguimiento: historial, tiempo de estudio, exámenes ----------
rep("""  S.selected = key; viewer.select(key); mark(STRUCT[key].base);""", """  S.selected = key; viewer.select(key); mark(STRUCT[key].base);
  { const h = store.get('hist', []); if (h[0]?.k !== key) { h.unshift({ k: key, t: Date.now() }); store.set('hist', h.slice(0, 150)); } }""")
rep("""function startQuiz(cfg) { S.quiz = { ...cfg, i: 0, score: 0, log: [], cur: null }; nextQ(); }""",
    """function startQuiz(cfg) { S.quiz = { ...cfg, i: 0, score: 0, log: [], cur: null, t0: Date.now() }; if (cfg.nolabels) { S.quiz.labelsBefore = viewer.state.labels; viewer.setLabels(false); } nextQ(); }""")
rep("""  const z = S.quiz; if (z.i >= z.n) { z.cur = null; $('#quizbanner').hidden = true; renderLeft(); return; }""",
    """  const z = S.quiz; if (z.i >= z.n) {
    z.cur = null; $('#quizbanner').hidden = true;
    if (!z.saved) { z.saved = true; const ex = store.get('exams', []); ex.unshift({ t: Date.now(), type: z.type, scope: z.scope, n: z.n, score: z.score, secs: Math.round((Date.now() - z.t0) / 1000), nolabels: !!z.nolabels }); store.set('exams', ex.slice(0, 200)); }
    if (z.nolabels) viewer.setLabels(z.labelsBefore !== false);
    renderLeft(); return; }""")
# tiempo de estudio: minutos con la página visible y actividad en los últimos 2 minutos
rep("""// ---------------------------------------------------------------- deshacer / rehacer""", """// ---------------------------------------------------------------- tiempo de estudio (local)
{ let lastAct = Date.now(); ['pointerdown', 'keydown', 'wheel'].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true }));
  setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - lastAct < 120000) { const t = store.get('studyTime', {}); const d = new Date().toISOString().slice(0, 10); t[d] = (t[d] || 0) + 30; store.set('studyTime', t); } }, 30000); }

// ---------------------------------------------------------------- deshacer / rehacer""")

# ---------- ámbitos de examen: sistemas, regiones, errores, favoritos y listas; excluye lateralidad dudosa ----------
rep("""function structPool(scope) { const seen = new Set(); return presentKeys().filter(k => { const s = STRUCT[k]; if (scope !== 'all' && s.sys !== scope) return false;""",
    """function inScope(k, scope) {
  const s = STRUCT[k]; if (!s || s.review) return false; // no preguntar por estructuras con identidad o lateralidad no comprobada
  if (scope === 'all') return true;
  if (scope.startsWith('reg:')) { if (!REG) REG = computeRegions(); return !!REG?.R[scope.slice(4)]?.has(k); }
  if (scope === 'err') { const p = prog[s.base]; return !!(p && p.w > 0 && p.w >= p.c); }
  if (scope === 'fav') return store.get('favs', []).includes(s.base);
  if (scope.startsWith('list:')) return (store.get('lists', {})[scope.slice(5)] || []).includes(s.base);
  return s.sys === scope;
}
function structPool(scope) { const seen = new Set(); return presentKeys().filter(k => { const s = STRUCT[k]; if (!inScope(k, scope)) return false;""")
rep("""  const pool = presentKeys().filter(k => { const s = STRUCT[k]; return s.detail && (scope === 'all' || s.sys === scope); });""",
    """  const pool = presentKeys().filter(k => { const s = STRUCT[k]; return s.detail && inScope(k, scope); });""")
rep("""      <div class="field"><span class="eyebrow">Ámbito</span><select id="qs" style="height:34px;border-radius:8px;border:1px solid var(--line);background:var(--panel2);padding:0 8px"><option value="all">Todos los sistemas</option>${sysOpts.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</select></div>""",
    """      <div class="field"><span class="eyebrow">Ámbito</span><select id="qs" style="height:34px;border-radius:8px;border:1px solid var(--line);background:var(--panel2);padding:0 8px"><option value="all">Acumulativo (todo el atlas)</option>
        <optgroup label="Por sistema">${sysOpts.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</optgroup>
        <optgroup label="Por región">${REGION_DEF.filter(r => r[0] !== 'todo').map(([id, n]) => `<option value="reg:${id}">${n}</option>`).join('')}</optgroup>
        <optgroup label="Personal"><option value="err">Repaso de mis errores</option><option value="fav">Mis favoritos</option>${Object.keys(store.get('lists', {})).map(l => `<option value="list:${esc(l)}">Lista: ${esc(l)}</option>`).join('')}</optgroup></select></div>
      <label class="row" style="font-size:13px;margin:6px 0"><input type="checkbox" id="qnolab"> Modo sin etiquetas (simulación de examen práctico)</label>""")
rep("""    $('#qgo', el).onclick = () => startQuiz({ type, scope: $('#qs', el).value, n });""",
    """    $('#qgo', el).onclick = () => { const scope = $('#qs', el).value; const avail = type === 'det' ? presentKeys().filter(k => STRUCT[k].detail && inScope(k, scope)).length : structPool(scope).length;
      if (avail < 2 && scope !== 'all') return toast('No hay suficientes estructuras en este ámbito todavía'); startQuiz({ type, scope, n, nolabels: $('#qnolab', el).checked }); };""")

# ---------- estudio: Cuaderno ----------
rep("""  const items = [['learn', 'Aprender', I.route], ['quiz', 'Quiz', I.quiz], ['flash', 'Flashcards', I.cards], ['oral', 'Examen oral', I.mic], ['progress', 'Progreso', I.chart]];""",
    """  const items = [['learn', 'Aprender', I.route], ['quiz', 'Exámenes', I.quiz], ['flash', 'Flashcards', I.cards], ['oral', 'Oral', I.mic], ['progress', 'Progreso', I.chart], ['notes', 'Cuaderno', I.book]];""")
rep("""  ({ learn: renderLearn, quiz: renderQuiz, flash: renderFlash, oral: renderOral, progress: renderProgress })[S.study](sb);""",
    """  ({ learn: renderLearn, quiz: renderQuiz, flash: renderFlash, oral: renderOral, progress: renderProgress, notes: renderNotebook })[S.study](sb);""")
rep("""// ---------------------------------------------------------------- créditos y ajustes""", """// ---------------------------------------------------------------- cuaderno
async function renderNotebook(el) {
  const N = notes(), F = store.get('favs', []), L = store.get('lists', {}), H = store.get('hist', []); const shots = await shotsAll();
  const keyOf = b => keyForBase(b) || Object.keys(STRUCT).find(k => STRUCT[k].base === b);
  const chip = b => { const k = keyOf(b); return k ? `<button class="chip" data-k="${k}">${esc(STRUCT[k].es)}</button>` : ''; };
  el.innerHTML = `<div class="sec"><h4>Copia de seguridad</h4><p class="muted" style="font-size:12.5px">Tu progreso, notas, listas, exámenes y capturas se guardan solo en este navegador. Exporta una copia para llevarlos a otro navegador o dispositivo.</p>
      <div class="actions"><button class="btn pri" id="bkExp">Exportar copia (.json)</button><label class="btn" for="bkImp">Importar copia</label><input type="file" id="bkImp" accept="application/json,.json" hidden></div><div id="bkMsg"></div></div>
    <div class="sec"><h4>Exportar</h4><div class="actions"><button class="btn" id="exAnki">Flashcards para Anki (.csv)</button><button class="btn" id="exNotes">Mis apuntes (.md)</button></div></div>
    <div class="sec"><h4>Favoritos (${F.length})</h4>${F.length ? `<div class="chips">${F.map(chip).join('')}</div>` : '<p class="muted">Marca estructuras con ☆ en su ficha.</p>'}</div>
    <div class="sec"><h4>Listas y colecciones</h4>${Object.keys(L).length ? Object.entries(L).map(([n, bs]) => `<div class="nb-list"><b>${esc(n)}</b> <span class="muted">(${bs.length})</span> <button class="linkish" data-ql="${esc(n)}">Examinarme</button> · <button class="linkish" data-dl="${esc(n)}">Borrar lista</button><div class="chips">${bs.map(chip).join('')}</div></div>`).join('') : '<p class="muted">Crea listas con «+ Lista» en la ficha de una estructura.</p>'}</div>
    <div class="sec"><h4>Apuntes (${Object.keys(N).length})</h4>${Object.keys(N).length ? Object.entries(N).map(([b, t]) => { const k = keyOf(b); return `<div class="nb-note"><button class="linkish" data-k="${k || ''}"><b>${esc(STRUCT[k]?.es || b)}</b></button><p>${esc(t.slice(0, 280))}${t.length > 280 ? '…' : ''}</p></div>`; }).join('') : '<p class="muted">Escribe apuntes en «Mi cuaderno» dentro de la ficha de una estructura.</p>'}</div>
    <div class="sec"><h4>Capturas (${shots.length})</h4>${shots.length ? `<div class="nb-shots">${shots.map(x => `<figure><img src="${x.img}" alt="${esc(x.title)}"><figcaption>${esc(x.title)}<span><button class="linkish" data-an="${x.id}">Anotar</button> · <button class="linkish" data-sd="${x.id}">Descargar</button> · <button class="linkish" data-sx="${x.id}">Borrar</button></span></figcaption></figure>`).join('')}</div>` : '<p class="muted">Usa «Captura» en la ficha de una estructura.</p>'}</div>
    <div class="sec"><h4>Historial reciente</h4>${H.length ? `<div class="chips">${H.slice(0, 30).map(h => STRUCT[h.k] ? `<button class="chip" data-k="${h.k}">${esc(STRUCT[h.k].es)}</button>` : '').join('')}</div>` : '<p class="muted">Aún no has abierto ninguna ficha.</p>'}</div>
    <div class="sec"><h4>Privacidad</h4><p class="muted" style="font-size:12.5px">El atlas no envía tus datos a ningún servidor ni usa rastreadores. </p><div class="actions"><button class="btn" id="wipe" style="color:var(--bad)">Borrar todos mis datos locales…</button></div></div>`;
  $$('[data-k]', el).forEach(b => b.dataset.k && (b.onclick = () => select(b.dataset.k, { from: 'list' })));
  $$('[data-ql]', el).forEach(b => b.onclick = () => { S.study = 'quiz'; S.quiz = null; startQuiz({ type: 'mixed', scope: 'list:' + b.dataset.ql, n: 10 }); });
  $$('[data-dl]', el).forEach(b => b.onclick = () => { const L2 = store.get('lists', {}); delete L2[b.dataset.dl]; store.set('lists', L2); renderNotebook(el); });
  $$('[data-an]', el).forEach(b => b.onclick = () => annotateShot(b.dataset.an));
  $$('[data-sd]', el).forEach(b => b.onclick = () => { const x = shots.find(y => y.id === b.dataset.sd); const a = document.createElement('a'); a.href = x.img; a.download = (x.title || 'captura').replace(/[^\\w\\-áéíóúñ ]/gi, '') + '.jpg'; a.click(); });
  $$('[data-sx]', el).forEach(b => b.onclick = async () => { await shotDel(b.dataset.sx); renderNotebook(el); });
  $('#bkExp', el).onclick = async () => { const bk = await makeBackup(); download(`atlas-anatomico-copia-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(bk), 'application/json'); toast('Copia de seguridad exportada'); };
  $('#bkImp', el).onchange = async e => {
    const f = e.target.files[0]; if (!f) return; const msg = $('#bkMsg', el);
    if (f.size > 60e6) { msg.innerHTML = '<div class="disclaimer">El archivo es demasiado grande.</div>'; return; }
    let obj; try { obj = JSON.parse(await f.text()); } catch { msg.innerHTML = '<div class="disclaimer">El archivo no es un JSON válido.</div>'; return; }
    const v = validateBackup(obj);
    if (!v.ok) { msg.innerHTML = `<div class="disclaimer"><span><b>No se importó.</b> ${v.errors.slice(0, 4).map(esc).join(' ')}</span></div>`; return; }
    if (!confirm(`Se reemplazarán tus datos actuales por la copia: ${Object.entries(v.summary).map(([k, n]) => n + ' ' + k).join(', ')}. ¿Continuar?`)) return;
    await restoreBackup(obj); msg.innerHTML = '<p class="muted">Copia importada. Recargando…</p>'; setTimeout(() => location.reload(), 700);
  };
  $('#exAnki', el).onclick = () => {
    const bases = new Set([...Object.keys(fc).map(x => x.slice(2)), ...F, ...Object.values(L).flat()]);
    const rows = [...bases].map(b => { const k = keyOf(b); if (!k) return null; const d = info(k); const back = [d.la && `<i>${d.la}</i>`, d.en, ...((d.hy || []).map(([h, t]) => `<b>${h}:</b> ${t}`)), !d.detail && d.fn ? `<b>Función:</b> ${first(d.fn, 2)}` : '', N[b] ? `<b>Mis apuntes:</b> ${N[b]}` : ''].filter(Boolean).join('<br>');
      return { front: d.es, back, tags: ['atlas3d', SYS[d.sys]?.name.replace(/\\s+/g, '_')].join(' ') }; }).filter(Boolean);
    if (!rows.length) return toast('Añade flashcards, favoritos o listas primero');
    download('atlas-anatomico-flashcards-anki.csv', ankiCSV(rows), 'text/csv'); toast(`${rows.length} tarjetas exportadas`);
  };
  $('#exNotes', el).onclick = () => { const md = '# Mis apuntes — Atlas Anatómico 3D\\n\\n' + Object.entries(N).map(([b, t]) => { const k = keyOf(b); return `## ${STRUCT[k]?.es || b}\\n*${STRUCT[k]?.la || ''}*\\n\\n${t}\\n`; }).join('\\n'); download('atlas-anatomico-apuntes.md', md, 'text/markdown'); };
  $('#wipe', el).onclick = async () => { if (!confirm('Se borrarán progreso, notas, favoritos, listas, exámenes, capturas y ajustes de este navegador. No se puede deshacer. ¿Continuar?')) return; await wipeAll(); location.reload(); };
}

// ---------------------------------------------------------------- créditos y ajustes""")
open(p, 'w').write(s)
print('ok')
