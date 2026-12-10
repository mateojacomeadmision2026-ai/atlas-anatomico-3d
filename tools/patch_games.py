p = '/home/user/atlas/src/games.js'
g = open(p).read()
g = g.replace("""['time', 'Contrarreloj 3D', 'Toca en el modelo la estructura que se pide. 60 segundos, los aciertos seguidos multiplican.', '⏱'],
           ['pairs', 'Parejas', 'Une cada estructura con su dato (inervación, latín, número FDI, función).', '🃏'],
           ['who', '¿Quién soy?', 'Adivina la estructura con el menor número de pistas.', '🔎'],
           ['flash', 'Relámpago', '¿Verdadero o falso? Responde todas las afirmaciones que puedas en 60 segundos.', '⚡']]""",
"""['time', 'Contrarreloj 3D', 'Toca en el modelo la estructura que se pide. 60 segundos, los aciertos seguidos multiplican.', I.focus],
           ['pairs', 'Parejas', 'Une cada estructura con su dato (inervación, latín, número FDI, función).', I.cards],
           ['who', '¿Quién soy?', 'Adivina la estructura con el menor número de pistas.', I.search],
           ['flash', 'Relámpago', '¿Verdadero o falso? Responde todas las afirmaciones que puedas en 60 segundos.', I.pulse]]""")
g = g.replace("<div><span class=\"eyebrow\">Racha</span><b>${prof.streak}🔥</b></div>", "<div><span class=\"eyebrow\">Racha</span><b>${prof.streak} ${prof.streak === 1 ? 'día' : 'días'}</b></div>")
open(p, 'w').write(g)

p = '/home/user/atlas/src/main.js'
s = open(p).read()
s = s.replace("import { MUSCLES, BONES, ORGAN_PARTS, VESSELS, TOOTH_INFO } from './data/detail-info.js';",
              "import { MUSCLES, BONES, ORGAN_PARTS, VESSELS, TOOTH_INFO } from './data/detail-info.js';\nimport { createGames } from './games.js';")
# nav buttons
s = s.replace('<button data-mode="study">Estudiar</button></nav>', '<button data-mode="study">Estudiar</button><button data-mode="games">Juegos</button></nav>')
s = s.replace("""    <button data-m="ia">${I.chat}<span>Tutor IA</span></button>""", """    <button data-m="games">${I.trophy}<span>Juegos</span></button>""")
s = s.replace("  chart: '<svg", "  trophy: '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"><path d=\"M7 4h10v5a5 5 0 0 1-10 0V4Z\"/><path d=\"M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6\"/></svg>',\n  chart: '<svg", 1)
# pick routing
s = s.replace("function onPick(hit) {\n", "function onPick(hit) {\n  if (games.onPick(hit)) return;\n", 1)
# leaving modes
s = s.replace("function leaveMode(m) {\n", "function leaveMode(m) {\n  if (m !== 'games') games.stop();\n", 1)
# render left for games
old = """  } else {
    L.innerHTML = `${grip}<div class="dhead"><h2>Estudiar</h2>"""
new = """  } else if (S.mode === 'games') {
    L.innerHTML = `${grip}<div class="dhead"><h2>Juegos</h2><button class="iconbtn" style="width:30px;height:30px" id="lclose" aria-label="Cerrar">${I.x}</button></div><div class="dbody" id="lbody"></div>`;
    games.render($('#lbody'));
  } else {
    L.innerHTML = `${grip}<div class="dhead"><h2>Estudiar</h2>"""
assert old in s; s = s.replace(old, new)
# create games instance before first render (just before arranque)
old = "// ---------------------------------------------------------------- arranque"
new = """// ---------------------------------------------------------------- juegos
const games = createGames({ viewer, STRUCT, info, presentKeys, reveal, mark, toast, store, esc, $, $$, shuffle, pick, isMobile, closeLeft, I, SYSTEMS,
  rerender: () => renderLeft(), refreshLabels: () => refreshLabels(), openLeft: () => { S.leftOpen = true; renderLeft(); } });

// ---------------------------------------------------------------- arranque"""
assert old in s; s = s.replace(old, new)
# Tutor IA access in study panel (since mobile nav item replaced)
old = """  el.innerHTML = `<div class="studynav">"""
new = """  el.innerHTML = `<button class="btn" id="iaOpen" style="width:100%;margin-bottom:10px">${I.chat}Preguntar al tutor IA</button><div class="studynav">"""
assert old in s; s = s.replace(old, new)
old = """  $$('[data-st]', el).forEach(b => b.onclick = () => { if (S.study !== b.dataset.st)"""
new = """  $('#iaOpen', el).onclick = () => { if (isMobile()) closeLeft(); S.rightTab = 'ia'; openRight(S.selected ? 'struct' : 'iaonly'); };
  $$('[data-st]', el).forEach(b => b.onclick = () => { if (S.study !== b.dataset.st)"""
assert old in s; s = s.replace(old, new)
open(p, 'w').write(s)

c = open('/home/user/atlas/src/ui.css').read()
c += """
/* juegos */
.gprof { display: flex; align-items: center; gap: 14px; padding: 10px 12px; border: 1px solid var(--line); border-radius: var(--r); background: var(--panel2); }
.gprof b { display: block; font: 700 20px/1.1 var(--f-head); }
.games { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.gcard { display: grid; gap: 4px; text-align: left; border: 1px solid var(--line); background: var(--panel2); border-radius: 12px; padding: 12px; align-content: start; }
.gcard:hover { border-color: var(--accent); }
.gcard .gic { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 8px; background: var(--accent-soft); color: var(--accent); }
.gcard .gic svg { width: 18px; height: 18px; }
.gcard b { font: 600 14px/1.2 var(--f-head); }
.gcard small { color: var(--muted); font-size: 12px; line-height: 1.35; }
.pairs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: 8px; }
.pcard { min-height: 84px; border: 1px solid var(--line); background: var(--panel2); border-radius: 10px; padding: 6px; font-size: 11.5px; line-height: 1.25; display: grid; place-items: center; text-align: center; overflow: hidden; }
.pcard.open { border-color: var(--accent); background: var(--accent-soft); }
.pcard.ok { border-color: var(--ok); background: var(--panel); background: color-mix(in srgb, var(--ok) 14%, var(--panel)); }
.pcard .pq { font: 700 20px var(--f-head); color: var(--muted); }
.pcard .pn { font-weight: 600; }
.clues { display: grid; gap: 6px; margin: 8px 0; }
.clue { margin: 0; padding: 8px 10px; background: var(--panel2); border: 1px solid var(--line); border-radius: 9px; font-size: 13px; }
@media (max-width: 380px) { .games { grid-template-columns: 1fr; } }
"""
open('/home/user/atlas/src/ui.css', 'w').write(c)
print('ok')
