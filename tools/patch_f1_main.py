# Fase 1 (app): lateralidad corregida, latín recuperado, búsqueda por concepto, progreso con denominadores estables,
# y modo sin WebGL (el contenido académico sigue accesible).
p = '/home/user/atlas/src/main.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)

rep("import SEXX from './data/sex-xform.js';", """import SEXX from './data/sex-xform.js';
import { SWAPS, REVIEW } from './data/laterality-fixes.js';
import BPLA from './data/bp3d-latin.js';
import { NullViewer } from './nullviewer.js';
// correcciones de lateralidad verificadas (tools/audit_laterality.py): se intercambian los nombres del par
for (const [a, b] of SWAPS) for (const T of [DN, ZN]) if (T[a] && T[b]) { const t = T[a]; T[a] = T[b]; T[b] = t; }""")
rep("""  STRUCT[k] = { key: k, base: k, es, la: la || '', en, sys, col, layer, reg: g?.reg, group, kind, keep, extra: extra || {}, detail: true, also: kind === 'tooth' ? ['dig'] : [], side: /\\bleft\\b/i.test(en) ? 'l' : /\\bright\\b/i.test(en) ? 'r' : null };""",
    """  STRUCT[k] = { key: k, base: k, es, la: la || BPLA[k] || '', laSrc: la ? 'bp3d' : BPLA[k] ? 'z' : null, en, sys, col, layer, reg: g?.reg, group, kind, keep, extra: extra || {}, detail: true, src: 'bp3d', review: REVIEW[k], also: kind === 'tooth' ? ['dig'] : [], side: /\\bleft\\b/i.test(en) ? 'l' : /\\bright\\b/i.test(en) ? 'r' : null };""")
rep("""  STRUCT[k] = { key: k, base: k, es, la: la || '', en, sys, col, layer, reg: g?.reg, group, kind, keep, extra, detail: true, z: true, also: [], side: /\\bleft\\b/i.test(en) ? 'l' : /\\bright\\b/i.test(en) ? 'r' : null };""",
    """  STRUCT[k] = { key: k, base: k, es, la: la || '', laSrc: la ? 'z' : null, en, sys, col, layer, reg: g?.reg, group, kind, keep, extra, detail: true, z: true, src: 'z', review: REVIEW[k], also: [], side: /\\bleft\\b/i.test(en) ? 'l' : /\\bright\\b/i.test(en) ? 'r' : null };""")

# --- visor con respaldo sin WebGL
rep("""const viewer = new Viewer($('#viewport'), $('#labels'), {
  meta: k => { const s = STRUCT[k]; return s && { sys: s.sys, layer: s.layer, col: s.col, op: s.op, name: shortName(s), group: s.group, zo: s.zo }; },
  onPick: (hit) => onPick(hit), accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#17705f',
  light: S.light,
});""", """const viewerOpts = {
  meta: k => { const s = STRUCT[k]; return s && { sys: s.sys, layer: s.layer, col: s.col, op: s.op, name: shortName(s), group: s.group, zo: s.zo }; },
  onPick: (hit) => onPick(hit), accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#17705f',
  light: S.light,
};
// si WebGL no está disponible, el atlas sigue funcionando sin el modelo 3D (fichas, búsqueda, enfermedades, estudio)
let viewer;
try { viewer = new Viewer($('#viewport'), $('#labels'), viewerOpts); }
catch (e) { console.warn('WebGL no disponible', e); viewer = new NullViewer(STRUCT, viewerOpts, String(e && e.message || e)); }""")
rep("""async function loadModel(sex) {
  const tok = ++loadToken;""", """async function loadModel(sex) {
  if (viewer.isNull) { S.sex = sex; store.set('sex', sex); $('#sexM').setAttribute('aria-pressed', sex === 'male'); $('#sexF').setAttribute('aria-pressed', sex === 'female'); $('#loader').hidden = true; viewer.showNotice($('#viewport')); afterLoad(false); return; }
  const tok = ++loadToken;""")

# --- búsqueda: los conceptos sustituidos por piezas detalladas siguen apareciendo (se seleccionan como conjunto)
rep("""  for (const [k, vs] of viewer.S) { const s = STRUCT[k]; if (!s || vs.replaced) continue; const v = sc([s.es, s.la, s.en]); if (v) st.push({ v, k, s }); }""",
    """  for (const [k, vs] of viewer.S) {
    const s = STRUCT[k]; if (!s) continue;
    const n = vs.replaced ? (viewer.members?.(k) || []).length : 1; if (vs.replaced && n < 2) continue;
    const v = sc([s.es, s.la, s.en, ...(s.syn || [])]); if (v) st.push({ v: v + (vs.replaced ? 0.5 : 0), k, s, n: vs.replaced ? n : 0 });
  }""")
rep("""  acItems = [...st.slice(0, 8).map(x => ({ html: `${esc(x.s.es)}<small><span class="latin">${esc(x.s.la || x.s.en)}</span> · ${esc(SYS[x.s.sys].name)}</small>`,""",
    """  acItems = [...st.slice(0, 8).map(x => ({ html: `${esc(x.s.es)}<small><span class="latin">${esc(x.s.la || x.s.en)}</span> · ${esc(SYS[x.s.sys].name)}${x.n ? ` · conjunto de ${x.n} piezas` : ''}</small>`,""")

# --- progreso: universo estable de conceptos (no depende de qué mallas estén cargadas)
rep("""function renderProgress(el) {
  const pool = structPool('all'); const st = { dom: 0, rep: 0, vis: 0, new: 0 }; const per = {};
  const doms = [], reps = [];
  for (const k of pool) { const b = STRUCT[k].base; const m = mastery(b); st[m]++; const p = per[STRUCT[k].sys] ||= { t: 0, d: 0 }; p.t++; if (m === 'dom') { p.d++; doms.push(k); } if (m === 'rep') reps.push(k); }""",
    """// universo de conceptos estudiables: una entrada por concepto (base), del sexo activo, independiente de las mallas cargadas
function studyUniverse() {
  const out = new Map();
  for (const [k, s] of Object.entries(STRUCT)) { if (s.sex && s.sex !== S.sex) continue; if (s.extra?.male && S.sex === 'female') continue; if (k.startsWith('preg_') && S.sex !== 'female') continue; if (!out.has(s.base)) out.set(s.base, k); }
  return out;
}
function renderProgress(el) {
  const U = studyUniverse(); const st = { dom: 0, rep: 0, vis: 0, new: 0 }; const per = {};
  const doms = [], reps = []; const pool = [...U.values()];
  for (const [b, k] of U) { const m = mastery(b); st[m]++; const p = per[STRUCT[k].sys] ||= { t: 0, d: 0 }; p.t++; if (m === 'dom') { p.d++; doms.push(k); } if (m === 'rep') reps.push(k); }""")
open(p, 'w').write(s)
print('ok')
