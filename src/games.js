// Juegos para aprender anatomía: Contrarreloj 3D, Parejas, ¿Quién soy?, Relámpago (verdadero/falso).
// Gamificación: puntos de experiencia (XP), niveles, racha diaria, récords y logros guardados en el navegador.
export function createGames(A) {
  const { viewer, STRUCT, info, presentKeys, reveal, mark, toast, store, esc, $, $$, shuffle, pick, isMobile, closeLeft, rerender, I, SYSTEMS } = A;
  const G = { cur: null, timer: null };
  const prof = store.get('games', { xp: 0, best: {}, streak: 0, last: '', played: 0, correct: 0, badges: [] });
  const save = () => store.set('games', prof);
  const level = xp => Math.floor(Math.sqrt(xp / 60)) + 1;
  const nextXp = lv => Math.pow(lv, 2) * 60;
  const today = () => new Date().toISOString().slice(0, 10);
  function award(game, score, correct) {
    const xp = Math.max(5, Math.round(score / 4)); prof.xp += xp; prof.played++; prof.correct += correct;
    const d = today(); if (prof.last !== d) { const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); prof.streak = prof.last === y ? prof.streak + 1 : 1; prof.last = d; }
    const rec = (prof.best[game] || 0) < score; if (rec) prof.best[game] = score;
    const add = (id, n) => { if (!prof.badges.includes(id)) { prof.badges.push(id); toast('Logro desbloqueado: ' + n); } };
    if (prof.played >= 1) add('first', 'Primera partida');
    if (prof.correct >= 100) add('c100', '100 aciertos');
    if (prof.correct >= 500) add('c500', '500 aciertos');
    if (prof.streak >= 3) add('s3', 'Racha de 3 días');
    if (prof.streak >= 7) add('s7', 'Racha de 7 días');
    if (level(prof.xp) >= 5) add('l5', 'Nivel 5');
    if (score >= 300) add('p300', '300 puntos en una partida');
    save(); return { xp, rec };
  }
  const BADGES = { first: 'Primera partida', c100: '100 aciertos', c500: '500 aciertos', s3: 'Racha de 3 días', s7: 'Racha de 7 días', l5: 'Nivel 5', p300: '300 puntos' };

  // ---------- banco de hechos (pieza → datos) ----------
  const CATS = [
    ['bones', 'Huesos y dientes', s => ['bone', 'tooth'].includes(s.kind) || (!s.detail && s.sys === 'esq')],
    ['muscles', 'Músculos', s => s.sys === 'mus' && (s.kind === 'muscle' || s.kind === 'organ' || !s.detail)],
    ['brain', 'Encéfalo y nervios', s => ['snc', 'snp', 'sna', 'sen'].includes(s.sys)],
    ['organs', 'Vísceras', s => ['dig', 'resp', 'uri', 'endo', 'rep', 'lin', 'cv'].includes(s.sys) && !['artery', 'vein'].includes(s.kind)],
    ['vessels', 'Arterias y venas', s => ['artery', 'vein'].includes(s.kind) || (!s.detail && s.sys === 'cv')],
    ['mix', 'Todo el cuerpo', () => true],
  ];
  const catFn = id => (CATS.find(c => c[0] === id) || CATS[5])[2];
  function pool(cat, opts = {}) {
    const f = catFn(cat); const seen = new Set();
    return presentKeys().filter(k => {
      const s = STRUCT[k]; if (s.review || !f(s) || k === 'skin' || k.startsWith('preg_')) return false;
      const vs = viewer.S.get(k); if (opts.tappable && vs.radius < 0.009) return false;
      const name = s.es.replace(/ (izquierd|derech)[oa]s?.*$/, '');
      if (opts.uniqueName) { if (seen.has(name)) return false; seen.add(name); }
      return true;
    });
  }
  function facts(k) {
    const d = info(k); const f = [];
    for (const [h, t] of d.hy || []) f.push([h, t]);
    if (d.note) f.push(['Dato clave', d.note]);
    if (!d.detail && d.fn) f.push(['Función', d.fn]);
    if (!d.detail && d.inerv && d.inerv !== '—') f.push(['Inervación', d.inerv]);
    if (!d.detail && d.irr && d.irr !== '—') f.push(['Irrigación', d.irr]);
    if (d.la) f.push(['Nombre en latín', d.la]);
    return f.filter(x => x[1] && x[1] !== '—');
  }
  const short = (t, n = 140) => { t = String(t); const c = t.indexOf('. '); t = c > 20 && c < n ? t.slice(0, c + 1) : t; return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  const plain = s => s.es;

  // ---------- interfaz ----------
  function header() {
    const lv = level(prof.xp); const a = nextXp(lv - 1), b = nextXp(lv);
    return `<div class="gprof"><div><span class="eyebrow">Nivel</span><b>${lv}</b></div><div style="flex:1"><div class="row" style="justify-content:space-between"><span class="mono muted" style="font-size:12px">${prof.xp} XP</span><span class="mono muted" style="font-size:12px">${b} XP</span></div><div class="bar"><i style="width:${Math.min(100, (prof.xp - a) / (b - a) * 100).toFixed(0)}%"></i></div></div><div><span class="eyebrow">Racha</span><b>${prof.streak} ${prof.streak === 1 ? 'día' : 'días'}</b></div></div>`;
  }
  function render(el) {
    if (G.cur) return G.cur.render(el);
    el.innerHTML = `${header()}
      <p class="muted" style="font-size:13px;margin:8px 0 12px">Aprende jugando. Cada partida suma experiencia y registra tus aciertos en el progreso.</p>
      <div class="field"><span class="eyebrow">Categoría</span><div class="chips" id="gcat">${CATS.map(([id, n], i) => `<button class="chip" data-c="${id}" aria-pressed="${(G.cat || 'bones') === id}">${n}</button>`).join('')}</div></div>
      <div class="games">
        ${[['time', 'Contrarreloj 3D', 'Toca en el modelo la estructura que se pide. 60 segundos, los aciertos seguidos multiplican.', I.focus],
           ['pairs', 'Parejas', 'Une cada estructura con su dato (inervación, latín, número FDI, función).', I.cards],
           ['who', '¿Quién soy?', 'Adivina la estructura con el menor número de pistas.', I.search],
           ['flash', 'Relámpago', '¿Verdadero o falso? Responde todas las afirmaciones que puedas en 60 segundos.', I.pulse]].map(([id, n, t, ic]) => `<button class="gcard" data-g="${id}"><span class="gic" aria-hidden="true">${ic}</span><b>${n}</b><small>${t}</small><span class="mono muted" style="font-size:11px">Récord: ${prof.best[id + ':' + (G.cat || 'bones')] || 0}</span></button>`).join('')}
      </div>
      <div class="sec"><h4>Logros</h4><div class="chips">${Object.entries(BADGES).map(([id, n]) => `<span class="chip" style="opacity:${prof.badges.includes(id) ? 1 : .45}">${prof.badges.includes(id) ? '★' : '☆'} ${n}</span>`).join('')}</div></div>`;
    $$('#gcat .chip', el).forEach(b => b.onclick = () => { G.cat = b.dataset.c; rerender(); });
    $$('[data-g]', el).forEach(b => b.onclick = () => start(b.dataset.g));
  }
  function start(id) {
    const cat = G.cat || 'bones';
    const g = { time: TimeAttack, pairs: Pairs, who: WhoAmI, flash: Lightning }[id](cat);
    if (!g) return; G.cur = g; g.id = id + ':' + cat; rerender();
  }
  function finish(g, score, correct, total) {
    clearInterval(G.timer); $('#quizbanner').hidden = true;
    const r = award(g.id, score, correct);
    g.render = el => {
      el.innerHTML = `${header()}<div class="score" style="margin-top:12px"><b>${score}</b><span class="muted">puntos · ${correct}/${total} aciertos</span></div>
      <p>${r.rec ? '¡Nuevo récord personal!' : `Récord: ${prof.best[g.id]}`} · +${r.xp} XP</p>
      ${g.review?.length ? `<div class="sec"><h4>Repasa</h4>${g.review.slice(0, 12).map(x => `<p style="margin:5px 0;font-size:13px"><span style="color:${x.ok ? 'var(--ok)' : 'var(--bad)'};font-weight:600">${x.ok ? '✓' : '✗'}</span> ${esc(x.t)}</p>`).join('')}</div>` : ''}
      <div class="actions"><button class="btn pri" id="gagain">Jugar otra vez</button><button class="btn" id="gback">Otros juegos</button></div>`;
      $('#gagain', el).onclick = () => { const id = g.id.split(':')[0]; G.cur = null; start(id); };
      $('#gback', el).onclick = () => { G.cur = null; restoreView(); rerender(); };
    };
    if (isMobile()) A.openLeft(); rerender();
  }
  // vista del modelo para la categoría
  let saved = null;
  function setupView(cat) {
    const st = viewer.state; saved = { sysOn: { ...st.sysOn }, peel: st.peel, isolate: st.isolate };
    const only = { bones: ['esq'], muscles: ['mus', 'esq'], brain: ['snc', 'snp', 'sna', 'sen', 'esq'], organs: ['dig', 'resp', 'uri', 'endo', 'rep', 'lin', 'cv'], vessels: ['cv'] }[cat];
    if (only) for (const s of SYSTEMS) st.sysOn[s.id] = only.includes(s.id);
    st.peel = { bones: 2, muscles: 1, brain: 2.85, organs: 2.85, vessels: 2.85, mix: 1.82 }[cat]; st.isolate = null; st.spot = null;
    if (cat === 'brain') { st.sysOn.esq = false; }
    viewer.select(null); viewer.applyAll(); A.refreshLabels(); viewer.view('anterior');
  }
  function restoreView() { if (!saved) return; const st = viewer.state; st.sysOn = saved.sysOn; st.peel = saved.peel; st.isolate = saved.isolate; saved = null; viewer.applyAll(); A.refreshLabels(); }

  // ---------- 1) Contrarreloj 3D ----------
  function TimeAttack(cat) {
    const P = shuffle(pool(cat, { tappable: true })); if (P.length < 4) { toast('No hay suficientes estructuras visibles en esta categoría'); return null; }
    setupView(cat); viewer.setLabels(false); $('#tools [data-t=labels]')?.setAttribute('aria-pressed', false);
    const g = { score: 0, combo: 1, ok: 0, n: 0, left: 60, i: 0, review: [], msg: '' };
    const next = () => { g.target = P[g.i++ % P.length]; const b = $('#quizbanner'); b.textContent = 'Toca: ' + STRUCT[g.target].es; b.hidden = false; };
    g.onPick = hit => {
      if (!hit) return; g.n++;
      const ok = hit.key === g.target || (STRUCT[hit.key]?.es === STRUCT[g.target].es);
      if (ok) { g.ok++; g.score += 10 * g.combo; g.combo = Math.min(5, g.combo + 1); g.msg = `✓ ${STRUCT[g.target].es}`; mark(STRUCT[g.target].base, true); viewer.select(g.target); setTimeout(() => viewer.select(null), 500); }
      else { g.combo = 1; g.msg = `✗ Tocaste: ${STRUCT[hit.key]?.es || '—'}`; mark(STRUCT[g.target].base, false); }
      g.review.push({ ok, t: STRUCT[g.target].es }); next(); rerender();
    };
    g.render = el => {
      el.innerHTML = `<div class="row" style="justify-content:space-between"><span class="eyebrow">Contrarreloj 3D</span><span class="mono" style="font-size:20px;font-weight:700">${g.left}s</span></div>
        <div class="stat" style="margin-top:8px"><div><b>${g.score}</b><span>Puntos</span></div><div><b>×${g.combo}</b><span>Combo</span></div><div><b>${g.ok}/${g.n}</b><span>Aciertos</span></div></div>
        <p class="q">Toca: ${esc(STRUCT[g.target].es)}</p><p class="muted" style="font-size:12.5px">${esc(g.msg || 'Rota y acerca el modelo si lo necesitas.')}</p>
        <div class="actions"><button class="btn" id="gskip">Saltar</button><button class="btn ghost" id="gstop">Terminar</button></div>`;
      $('#gskip', el).onclick = () => { g.combo = 1; g.review.push({ ok: false, t: STRUCT[g.target].es }); next(); rerender(); };
      $('#gstop', el).onclick = () => end();
    };
    const end = () => { viewer.setLabels(true); $('#tools [data-t=labels]')?.setAttribute('aria-pressed', true); finish(g, g.score, g.ok, g.n); };
    next(); clearInterval(G.timer); G.timer = setInterval(() => { g.left--; if (g.left <= 0) end(); else { const t = $('#left .mono[style*="20px"]'); if (t) t.textContent = g.left + 's'; } }, 1000);
    if (isMobile()) closeLeft();
    return g;
  }

  // ---------- 2) Parejas ----------
  function Pairs(cat) {
    const P = shuffle(pool(cat, { uniqueName: true })).filter(k => facts(k).length); if (P.length < 6) { toast('No hay suficientes datos en esta categoría'); return null; }
    const chosen = P.slice(0, 6).map((k, i) => { const fs = facts(k); const pref = fs.find(f => ['Inervación', 'Notación FDI', 'Nombre en latín', 'Acción', 'Dato clave', 'Función', 'Articulaciones'].includes(f[0])) || fs[0]; return { k, i, label: STRUCT[k].es.replace(/ \(pieza \d+\)/, ''), fact: `${pref[0]}: ${short(pref[1], 90)}` }; });
    const cards = shuffle(chosen.flatMap(c => [{ id: c.i, t: c.label, type: 'n' }, { id: c.i, t: c.fact, type: 'f' }]));
    const g = { cards, open: [], done: new Set(), moves: 0, t0: Date.now(), review: [] };
    g.render = el => {
      el.innerHTML = `<div class="row" style="justify-content:space-between"><span class="eyebrow">Parejas</span><span class="mono muted" style="font-size:12px">${g.moves} intentos · ${g.done.size}/6</span></div>
        <div class="pairs">${g.cards.map((c, i) => `<button class="pcard ${g.done.has(c.id) ? 'ok' : ''} ${g.open.includes(i) ? 'open' : ''}" data-i="${i}">${g.done.has(c.id) || g.open.includes(i) ? `<span class="${c.type === 'n' ? 'pn' : 'pf'}">${esc(c.t)}</span>` : '<span class="pq">?</span>'}</button>`).join('')}</div>
        <button class="btn ghost" id="gstop" style="margin-top:8px">Terminar</button>`;
      $$('[data-i]', el).forEach(b => b.onclick = () => {
        const i = +b.dataset.i; if (g.done.has(g.cards[i].id) || g.open.includes(i) || g.open.length >= 2) return;
        g.open.push(i); rerender();
        if (g.open.length === 2) {
          g.moves++; const [a, b2] = g.open.map(j => g.cards[j]);
          const ok = a.id === b2.id && a.type !== b2.type;
          setTimeout(() => { if (ok) { g.done.add(a.id); const c = chosen[a.id]; mark(STRUCT[c.k].base, true); g.review.push({ ok: true, t: `${c.label} — ${c.fact}` }); viewer.select(c.k); } g.open = []; if (g.done.size === 6) { const secs = (Date.now() - g.t0) / 1000; finish(g, Math.max(20, Math.round(300 - g.moves * 12 - secs)), 6, 6); } else rerender(); }, ok ? 350 : 900);
        }
      });
      $('#gstop', el).onclick = () => { G.cur = null; rerender(); };
    };
    return g;
  }

  // ---------- 3) ¿Quién soy? ----------
  function WhoAmI(cat) {
    const P = shuffle(pool(cat, { uniqueName: true })).filter(k => facts(k).length >= 1); if (P.length < 6) { toast('No hay suficientes datos en esta categoría'); return null; }
    const g = { round: 0, rounds: 8, score: 0, ok: 0, review: [] };
    const newRound = () => {
      g.k = P[g.round % P.length]; g.clues = 1; g.done = false;
      const s = STRUCT[g.k]; const fs = shuffle(facts(g.k)).filter(f => f[0] !== 'Nombre en latín');
      const sysName = SYSTEMS.find(x => x.id === s.sys)?.name || '';
      g.list = [`Soy ${({ bone: 'un hueso', tooth: 'un diente', muscle: 'un músculo', organ: 'una parte de un órgano', brain: 'una estructura del encéfalo', artery: 'una arteria', vein: 'una vena', nerve: 'un nervio', ligament: 'un ligamento o tendón', cartilage: 'un cartílago', disk: 'un disco intervertebral' })[s.kind] || 'una estructura'} del sistema ${sysName.toLowerCase()}${s.reg ? `, región: ${s.reg.toLowerCase()}` : ''}${s.side ? ` (lado ${s.side === 'l' ? 'izquierdo' : 'derecho'})` : ''}.`,
        ...fs.slice(0, 2).map(f => `${f[0]}: ${short(f[1], 160).replace(new RegExp(s.es.split(' ')[0], 'gi'), '▢▢▢')}`),
        `Mi nombre empieza por «${s.es[0]}» y tiene ${s.es.replace(/ \(.*\)/, '').split(' ').length} palabra(s).${s.la ? ` En latín: ${s.la}.` : ''}`];
      const others = shuffle(P.filter(x => x !== g.k && STRUCT[x].kind === s.kind)).slice(0, 5);
      const filler = shuffle(P.filter(x => x !== g.k && !others.includes(x))).slice(0, 5 - others.length);
      g.opts = shuffle([g.k, ...others, ...filler]);
    };
    g.render = el => {
      const s = STRUCT[g.k];
      el.innerHTML = `<div class="row" style="justify-content:space-between"><span class="eyebrow">¿Quién soy? · ronda ${g.round + 1}/${g.rounds}</span><span class="mono muted" style="font-size:12px">${g.score} pts</span></div>
        <div class="clues">${g.list.slice(0, g.clues).map((c, i) => `<p class="clue"><b>Pista ${i + 1}.</b> ${esc(c)}</p>`).join('')}</div>
        ${!g.done && g.clues < g.list.length ? `<button class="btn" id="gclue">Otra pista (−${[30, 30, 20][g.clues - 1] || 0} pts)</button>` : ''}
        <div class="opts" style="margin-top:10px">${g.opts.map(k => `<button class="opt ${g.done ? (k === g.k ? 'ok' : k === g.picked ? 'bad' : '') : ''}" data-k="${k}" ${g.done ? 'disabled' : ''}>${esc(STRUCT[k].es)}</button>`).join('')}</div>
        ${g.done ? `<div class="actions"><button class="btn pri" id="gnext">${g.round + 1 >= g.rounds ? 'Ver resultado' : 'Siguiente'}</button></div>` : ''}
        <button class="btn ghost" id="gstop" style="margin-top:6px">Terminar</button>`;
      $('#gclue', el) && ($('#gclue', el).onclick = () => { g.clues++; rerender(); });
      $$('[data-k]', el).forEach(b => b.onclick = () => {
        g.done = true; g.picked = b.dataset.k; const ok = g.picked === g.k; const pts = ok ? [100, 70, 40, 20][g.clues - 1] : 0;
        g.score += pts; g.ok += ok ? 1 : 0; g.review.push({ ok, t: s.es }); mark(s.base, ok);
        reveal(g.k); viewer.select(g.k); viewer.focus(g.k); A.refreshLabels(); rerender();
      });
      $('#gnext', el) && ($('#gnext', el).onclick = () => { g.round++; if (g.round >= g.rounds) finish(g, g.score, g.ok, g.rounds); else { newRound(); rerender(); } });
      $('#gstop', el).onclick = () => finish(g, g.score, g.ok, g.round + (g.done ? 1 : 0));
    };
    newRound(); return g;
  }

  // ---------- 4) Relámpago (verdadero / falso) ----------
  function Lightning(cat) {
    const P = shuffle(pool(cat, { uniqueName: true })).filter(k => facts(k).length); if (P.length < 6) { toast('No hay suficientes datos en esta categoría'); return null; }
    const g = { score: 0, combo: 1, ok: 0, n: 0, left: 60, review: [] };
    const make = () => {
      const k = pick(P); const fs = facts(k); const f = pick(fs);
      let truth = Math.random() < 0.5, text = f[1];
      if (!truth) { const alt = shuffle(P.filter(x => x !== k)).map(x => facts(x).find(y => y[0] === f[0])).find(y => y && y[1] !== f[1]); if (alt) text = alt[1]; else truth = true; }
      g.q = { k, h: f[0], text: short(text, 170), truth };
    };
    g.render = el => {
      el.innerHTML = `<div class="row" style="justify-content:space-between"><span class="eyebrow">Relámpago</span><span class="mono" style="font-size:20px;font-weight:700">${g.left}s</span></div>
        <div class="stat" style="margin-top:8px"><div><b>${g.score}</b><span>Puntos</span></div><div><b>×${g.combo}</b><span>Combo</span></div><div><b>${g.ok}/${g.n}</b><span>Aciertos</span></div></div>
        <div class="flash"><div class="eyebrow">${esc(STRUCT[g.q.k].es)}</div><div style="font-size:15px"><b>${esc(g.q.h)}:</b> ${esc(g.q.text)}</div></div>
        <div class="grade" style="grid-template-columns:1fr 1fr"><button data-v="1" style="font-size:15px">Verdadero</button><button data-v="0" style="font-size:15px">Falso</button></div>
        <p class="muted" style="font-size:12.5px">${esc(g.msg || '')}</p><button class="btn ghost" id="gstop">Terminar</button>`;
      $$('[data-v]', el).forEach(b => b.onclick = () => {
        const ans = b.dataset.v === '1'; const ok = ans === g.q.truth; g.n++;
        if (ok) { g.ok++; g.score += 5 * g.combo; g.combo = Math.min(5, g.combo + 1); g.msg = '✓ Correcto'; } else { g.combo = 1; g.score = Math.max(0, g.score - 3); g.msg = `✗ Era ${g.q.truth ? 'verdadero' : 'falso'}`; }
        g.review.push({ ok, t: `${STRUCT[g.q.k].es} — ${g.q.h}` }); mark(STRUCT[g.q.k].base, ok); make(); rerender();
      });
      $('#gstop', el).onclick = () => finish(g, g.score, g.ok, g.n);
    };
    make(); clearInterval(G.timer); G.timer = setInterval(() => { g.left--; if (g.left <= 0) finish(g, g.score, g.ok, g.n); else { const t = $('#left .mono[style*="20px"]'); if (t) t.textContent = g.left + 's'; } }, 1000);
    return g;
  }

  return {
    render, onPick: hit => { if (G.cur?.onPick) { G.cur.onPick(hit); return true; } return false; },
    active: () => !!G.cur, stop: () => { clearInterval(G.timer); $('#quizbanner').hidden = true; if (G.cur) { G.cur = null; restoreView(); viewer.setLabels(true); } },
    facts, pool,
  };
}
