p = '/home/user/atlas/src/main.js'
s = open(p).read()
s = s.replace("  if (type === 'mixed') type = pick(['fn', 'fn', 'inerv', 'irr', 'latin', 'point', 'point', 'case']);",
"""  if (type === 'mixed') type = pick(['fn', 'inerv', 'irr', 'latin', 'point', 'point', 'case', 'det', 'det', 'det']);
  if (type === 'det' || (type === 'point' && viewer.detailLoaded && Math.random() < 0.7)) {
    const q = detailQuestion(type, scope); if (q) return q;
  }""")
old = "  if (type === 'point') {\n    const t = `Señala en el modelo: ${d.es}`;"
assert old in s
s = s.replace("function makeQuestion(type, scope) {", r"""// Preguntas sobre piezas detalladas: inervación, inserción, acción, articulaciones, número FDI, función cortical…
function detailQuestion(type, scope) {
  const pool = presentKeys().filter(k => { const s = STRUCT[k]; return s.detail && (scope === 'all' || s.sys === scope); });
  if (type === 'point') {
    const P = pool.filter(k => viewer.S.get(k).radius > 0.01 && !['artery', 'vein'].includes(STRUCT[k].kind)); if (!P.length) return null;
    const k = pick(P); const d = info(k);
    return { type: 'point', q: `Señala en el modelo: ${d.es}`, ask: 'Toca la pieza en el modelo 3D (puedes rotar y acercar).', ans: k, explain: d.hy?.[0] ? `${d.hy[0][0]}: ${first(d.hy[0][1], 1)}` : (d.note || '') };
  }
  const withHy = pool.filter(k => highYield(STRUCT[k]).hy.length || highYield(STRUCT[k]).note); if (withHy.length < 4) return null;
  const k = pick(withHy); const d = info(k);
  const facts = [...(d.hy || [])]; if (d.note) facts.push(['Dato clave', d.note]);
  const [h, t] = pick(facts.filter(f => !['Tipo', 'Clínica'].includes(f[0])) .length ? facts.filter(f => !['Tipo', 'Clínica'].includes(f[0])) : facts);
  const others = shuffle(withHy.filter(x => x !== k && STRUCT[x].kind === d.kind)).map(x => { const dd = info(x); const f = [...(dd.hy || []), ...(dd.note ? [['Dato clave', dd.note]] : [])].find(f => f[0] === h); return f && f[1] !== t ? { id: x, t: first(f[1], 1) } : null; }).filter(Boolean);
  const uniq = []; for (const o of others) if (!uniq.some(u => u.t === o.t)) uniq.push(o);
  if (uniq.length < 3) return null;
  const label = { 'Origen': 'el origen', 'Inserción': 'la inserción', 'Inervación': 'la inervación', 'Acción': 'la acción', 'Irrigación': 'la irrigación', 'Articulaciones': 'las articulaciones', 'Accidentes y referencias': 'los accidentes óseos', 'Notación FDI': 'la notación FDI', 'Características': 'las características', 'Dato clave': 'el dato clave', 'Nivel': 'el nivel', 'Estructura': 'la estructura', 'Une': 'la unión' }[h] || h.toLowerCase();
  return { type: 'det', q: `¿Cuál es ${label} de «${d.es}»?`, opts: shuffle([{ id: k, t: first(t, 1) }, ...uniq.slice(0, 3)]), ans: k, explain: `${h}: ${t}`, k };
}
function makeQuestion(type, scope) {""")
s = s.replace("[['mixed', 'Mixto'], ['fn', 'Opción múltiple'], ['point', 'Señala en 3D'], ['case', 'Casos clínicos'], ['latin', 'Nomenclatura latina']]",
              "[['mixed', 'Mixto'], ['det', 'Detalle (músculos, huesos, dientes, encéfalo)'], ['fn', 'Opción múltiple'], ['point', 'Señala en 3D'], ['case', 'Casos clínicos'], ['latin', 'Nomenclatura latina']]")
# quiz answer handler: 'det' answers are structure keys -> mark & focus handled (type !== 'case') fine.
open(p, 'w').write(s)

# build: include detail packs
b = open('/home/user/atlas/tools/build.mjs').read()
b = b.replace("['male-lite', 'female-lite', 'male-full', 'female-full'].map(glb)", "['male-lite', 'female-lite', 'male-full', 'female-full', 'detail-male', 'detail-female'].map(glb)")
b = b.replace("fs.readFileSync(path.join(root, 'assets', n + '.bin.gz'))", "fs.readFileSync(path.join(root, 'assets', n + (n.startsWith('detail') ? '' : '') + '.bin.gz'))")
open('/home/user/atlas/tools/build.mjs', 'w').write(b)
print('ok')
