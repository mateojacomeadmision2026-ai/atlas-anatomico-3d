p = '/home/user/atlas/src/main.js'
s = open(p).read()
i = s.index('function renderProgress(el) {'); j = s.index('\n}\n', i) + 3
new = r'''function progState(b) {
  const p = prog[b]; const f = fc['s:' + b]; const att = p ? p.c + p.w : 0;
  if (mastery(b) === 'dom') return 'dom';
  if (att > 0 || (f && f.n > 0)) return 'prac';
  if (p && p.s) return 'vis';
  return 'new';
}
function renderProgress(el) {
  const U = studyUniverse(); const cnt = { dom: 0, prac: 0, vis: 0, new: 0 }; const per = {}; const perR = {};
  if (!REG && !viewer.isNull) REG = computeRegions();
  let c = 0, w = 0; const errs = [];
  for (const [b, k] of U) {
    const st = progState(b); cnt[st]++;
    const t = STRUCT[k]; const P = per[t.sys] ||= { t: 0, d: 0, c: 0, w: 0 }; P.t++; if (st === 'dom') P.d++;
    const pr = prog[b]; if (pr) { c += pr.c; w += pr.w; P.c += pr.c; P.w += pr.w; if (pr.w > 0) errs.push([k, pr.w, pr.c]); }
    if (REG) for (const [id] of REGION_DEF) if (id !== 'todo' && REG.R[id].has(k)) { const Q = perR[id] ||= { t: 0, d: 0 }; Q.t++; if (st === 'dom') Q.d++; }
  }
  errs.sort((a, b) => b[1] - a[1]);
  const weak = Object.entries(per).filter(([, P]) => P.c + P.w >= 3).map(([sy, P]) => [sy, P.c / (P.c + P.w)]).sort((a, b) => a[1] - b[1]).slice(0, 3);
  const ex = store.get('exams', []); const tm = store.get('studyTime', {}); const today = new Date().toISOString().slice(0, 10);
  const week = Object.entries(tm).filter(([d]) => Date.now() - new Date(d).getTime() < 7 * 864e5).reduce((a, [, v]) => a + v, 0);
  const due = Object.entries(fc).filter(([, f]) => f.n > 0).map(([id, f]) => [id, f.due]).sort((a, b) => a[1] - b[1]);
  const dueNow = due.filter(([, t]) => t <= Date.now()).length, dueWeek = due.filter(([, t]) => t <= Date.now() + 7 * 864e5).length;
  const goal = store.get('goal', { daily: 10 });
  const todayPrac = Object.values(prog).filter(p => p.t && new Date(p.t).toISOString().slice(0, 10) === today && (p.c + p.w) > 0).length;
  const fmtMin = s => s < 3600 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1).replace('.', ',') + ' h';
  const bar = (d, t, col) => `<div class="bar"><i style="width:${t ? (d / t * 100).toFixed(1) : 0}%;background:${col}"></i></div>`;
  el.innerHTML = `<div class="stat stat4"><div><b>${cnt.dom}</b><span>Dominadas</span></div><div><b>${cnt.prac}</b><span>Practicadas</span></div><div><b>${cnt.vis}</b><span>Solo vistas</span></div><div><b>${cnt.new}</b><span>Pendientes</span></div></div>
    <p class="muted" style="font-size:12px;margin:-4px 0 10px">Total: ${U.size} conceptos del modelo ${S.sex === 'male' ? 'masculino' : 'femenino'}. <b>Abrir una ficha no cuenta como dominada</b>: hacen falta ≥ 2 respuestas con ≥ 80 % de aciertos, o una flashcard con intervalo ≥ 6 días.</p>
    <div class="stat"><div><b>${c + w ? Math.round(c / (c + w) * 100) + ' %' : '—'}</b><span>Precisión (${c + w} respuestas)</span></div><div><b>${fmtMin(tm[today] || 0)}</b><span>Estudio hoy · ${fmtMin(week)} en 7 días</span></div><div><b>${dueNow}</b><span>Repasos pendientes · ${dueWeek} esta semana</span></div></div>
    <div class="sec"><h4>Objetivo diario</h4><div class="row"><span>${todayPrac} / ${goal.daily} estructuras practicadas hoy</span><input type="number" id="goalIn" min="1" max="200" value="${goal.daily}" style="width:70px" aria-label="Objetivo diario"></div>${bar(Math.min(todayPrac, goal.daily), goal.daily, 'var(--accent)')}</div>
    <div class="sec"><h4>Dominio por sistema</h4>${SYSTEMS.filter(y => per[y.id]).map(y => `<div class="prog-row"><span>${y.name}</span>${bar(per[y.id].d, per[y.id].t, y.col)}<span class="mono muted">${per[y.id].d}/${per[y.id].t}</span></div>`).join('')}</div>
    ${REG ? `<div class="sec"><h4>Dominio por región</h4>${REGION_DEF.filter(r => perR[r[0]]).map(([id, n]) => `<div class="prog-row"><span>${n}</span>${bar(perR[id].d, perR[id].t, 'var(--accent)')}<span class="mono muted">${perR[id].d}/${perR[id].t}</span></div>`).join('')}</div>` : ''}
    <div class="sec"><h4>Temas débiles</h4>${weak.length ? weak.map(([sy, a]) => `<span class="chip">${esc(SYS[sy].name)} · ${Math.round(a * 100)} %</span>`).join(' ') : '<p class="muted">Necesitas al menos 3 respuestas en un sistema.</p>'}</div>
    <div class="sec"><h4>Errores frecuentes</h4>${errs.length ? `<div class="chips">${errs.slice(0, 15).map(([k, nw, nc]) => `<button class="chip" data-k="${k}">${esc(STRUCT[k].es)} · ${nw}✗ ${nc}✓</button>`).join('')}</div><div class="actions"><button class="btn" id="errQuiz">Examen de repaso de errores</button></div>` : '<p class="muted">Sin errores registrados.</p>'}</div>
    <div class="sec"><h4>Historial de exámenes</h4>${ex.length ? `<div class="exams">${ex.slice(0, 12).map(x => `<div><span>${new Date(x.t).toLocaleDateString('es')} · ${esc(x.scope === 'all' ? 'Acumulativo' : x.scope.startsWith('reg:') ? (REGION_DEF.find(r => r[0] === x.scope.slice(4))?.[1] || '') : x.scope === 'err' ? 'Errores' : SYS[x.scope]?.name || x.scope)}${x.nolabels ? ' · sin etiquetas' : ''}</span><b>${x.score}/${x.n}</b></div>`).join('')}</div>` : '<p class="muted">Aún no has completado ningún examen.</p>'}</div>
    <p class="muted" style="font-size:11.5px;margin-top:14px">El progreso se guarda solo en este navegador. Exporta una copia de seguridad desde el Cuaderno.</p>`;
  $$('[data-k]', el).forEach(b => b.onclick = () => select(b.dataset.k, { from: 'list' }));
  $('#goalIn', el).onchange = e => { store.set('goal', { daily: Math.max(1, Math.min(200, +e.target.value || 10)) }); renderProgress(el); };
  $('#errQuiz', el) && ($('#errQuiz', el).onclick = () => { S.study = 'quiz'; S.quiz = null; startQuiz({ type: 'mixed', scope: 'err', n: 10 }); });
}
'''
s = s[:i] + new + s[j:]
open(p, 'w').write(s)
print('ok')
