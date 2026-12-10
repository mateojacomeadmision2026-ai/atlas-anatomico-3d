p = '/home/user/atlas/src/main.js'
s = open(p).read()
i = s.index("function renderTree(el) {"); j = s.index("function highlightList()")
new = r"""function renderTree(el) {
  // sistema → grupo anatómico (p. ej. «Cráneo», «Corazón») → piezas
  const by = {}; let n = 0;
  for (const [k, vs] of viewer.S) {
    const s = STRUCT[k]; if (!s || vs.replaced) continue; n++;
    const grp = s.detail ? s.group : k; const sys = s.sys;
    ((by[sys] ||= {})[grp] ||= []).push(s);
  }
  const itemHTML = s => `<div class="item ${s.key === S.selected ? 'on' : ''}" data-k="${s.key}"><button class="eye ${viewer.state.hidden.has(s.key) ? 'off' : ''}" data-eye="${s.key}" aria-label="Mostrar u ocultar ${esc(s.es)}">${viewer.state.hidden.has(s.key) ? I.eyeoff : I.eye}</button><button class="nm" data-sel="${s.key}">${esc(s.es)}</button></div>`;
  const selS = STRUCT[S.selected];
  el.innerHTML = `<p class="muted" style="font-size:12.5px;margin:0 0 8px">${n} estructuras en el modelo ${S.sex === 'male' ? 'masculino' : 'femenino'}${viewer.detailLoaded ? ' (detalle completo: cada hueso, diente, músculo y parte de órgano)' : ''}. Toca un nombre para centrarlo; el ojo lo oculta.</p><div class="tree">${SYSTEMS.filter(sy => by[sy.id]).map(sy => {
    const groups = by[sy.id]; const total = Object.values(groups).reduce((a, l) => a + l.length, 0);
    const gs = Object.entries(groups).sort((a, b) => (STRUCT[a[0]]?.es || a[0]).localeCompare(STRUCT[b[0]]?.es || b[0], 'es'));
    return `<details ${selS?.sys === sy.id ? 'open' : ''}><summary><span class="sw" style="background:${sy.col}"></span>${sy.name}<span class="cnt">${total}</span></summary>${gs.map(([g, items]) => {
      if (items.length === 1 && !items[0].detail) return itemHTML(items[0]);
      const open = selS && (selS.group === g || S.selected === g);
      return `<details class="sub" data-g="${g}" data-sys="${sy.id}" ${open ? 'open' : ''}><summary style="padding-left:12px;font-weight:500">${esc(STRUCT[g]?.es || g)}<span class="cnt">${items.length}</span></summary><div class="subl">${open ? items.sort((a, b) => a.es.localeCompare(b.es, 'es')).map(itemHTML).join('') : ''}</div></details>`;
    }).join('')}</details>`;
  }).join('')}</div>`;
  const bind = root => {
    $$('[data-sel]', root).forEach(b => b.onclick = () => { if (isMobile()) closeLeft(); select(b.dataset.sel, { from: 'list' }); });
    $$('[data-eye]', root).forEach(b => b.onclick = () => { const k = b.dataset.eye; const h = !viewer.state.hidden.has(k); apply(() => viewer.setHidden(k, h)); b.classList.toggle('off', h); b.innerHTML = h ? I.eyeoff : I.eye; });
  };
  bind(el);
  $$('details.sub', el).forEach(d => d.addEventListener('toggle', () => {
    const box = $('.subl', d); if (!d.open || box.childElementCount) return;
    const items = (by[d.dataset.sys] || {})[d.dataset.g] || [];
    box.innerHTML = items.sort((a, b) => a.es.localeCompare(b.es, 'es')).map(itemHTML).join(''); bind(box);
  }));
}
"""
s = s[:i] + new + s[j:]
old = """      ${[['Función', d.fn], ['Irrigación', d.irr], ['Inervación', d.inerv], ['Relaciones', d.rel], ['Correlación clínica', d.clin]].filter(x => x[1] && x[1] !== '—').map(([h, t]) => `<div class="sec"><h4>${h}</h4><p>${esc(t)}</p></div>`).join('')}"""
new = """      ${d.detail ? `<div class="chips"><span class="chip">${esc(KIND_ES[d.kind] || 'Pieza')}</span>${d.parent ? `<button class="chip" id="aParent" title="Ver el conjunto">Forma parte de: ${esc(d.parent.es)}</button>` : ''}</div>` : ''}
      ${d.hy?.length ? `<div class="hy">${d.hy.map(([h, t]) => `<div class="hyr"><span>${esc(h)}</span><p>${esc(t)}</p></div>`).join('')}</div>` : ''}
      ${d.detail && d.note ? `<div class="sec"><h4>Dato clave</h4><p>${esc(d.note)}</p></div>` : ''}
      ${d.detail && d.parent ? `<div class="eyebrow" style="margin-top:14px">Del conjunto «${esc(d.parent.es)}»</div>` : ''}
      ${[['Función', d.detail ? d.parent?.fn : d.fn], ['Irrigación', d.irr], ['Inervación', d.inerv], ['Relaciones', d.rel], ['Correlación clínica', d.clin]].filter(x => x[1] && x[1] !== '—').map(([h, t]) => `<div class="sec"><h4>${h}</h4><p>${esc(t)}</p></div>`).join('')}"""
assert old in s; s = s.replace(old, new)
old = """    $('#aFocus', body).onclick = () => { reveal(k); viewer.focus(k); };"""
new = """    $('#aFocus', body).onclick = () => { reveal(k); viewer.focus(k); };
    $('#aParent', body) && ($('#aParent', body).onclick = () => { const keys = viewer.groups?.get(d.group) || []; apply(() => viewer.isolate(keys)); viewer.focusKeys(keys); toast(`Aislado: ${d.parent.es} (${keys.length} piezas)`); });"""
assert old in s; s = s.replace(old, new)
s = s.replace("function relatedDiseases(k) {\n  const base = STRUCT[k].base;", "function relatedDiseases(k) {\n  if (STRUCT[k].detail && STRUCT[k].group) k = STRUCT[k].group;\n  const base = STRUCT[k]?.base || k;")
open(p, 'w').write(s)
c = open('/home/user/atlas/src/ui.css').read()
c += """
/* tabla de alto rendimiento */
.hy { border: 1px solid var(--line); border-radius: var(--r); overflow: hidden; margin: 10px 0 4px; }
.hyr { display: grid; grid-template-columns: 112px 1fr; gap: 10px; padding: 8px 10px; border-top: 1px solid var(--line); font-size: 13px; }
.hyr:first-child { border-top: 0; }
.hyr span { font: 600 10.5px/1.3 var(--f-body); letter-spacing: .06em; text-transform: uppercase; color: var(--accent); padding-top: 2px; }
.hyr p { margin: 0; }
.tree details.sub { border-bottom: 0; }
@media (max-width: 420px) { .hyr { grid-template-columns: 1fr; gap: 2px; } }
"""
open('/home/user/atlas/src/ui.css', 'w').write(c)
print('ok')
