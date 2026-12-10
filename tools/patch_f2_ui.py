p = '/home/user/atlas/src/main.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
rep("""      <div class="actions"><button class="btn" id="themeBtn2">${I.moon}Cambiar tema claro / oscuro</button>""",
    """      <div class="field"><span class="eyebrow">Calidad gráfica</span><div class="seg" role="radiogroup" aria-label="Calidad gráfica" id="gfxSeg">${Object.entries({ ligero: 'Ligero', equilibrado: 'Equilibrado', alto: 'Alto' }).map(([k, l]) => `<button role="radio" data-g="${k}" aria-pressed="${(viewer.profile || '') === k}">${l}</button>`).join('')}</div>
        <small class="muted">Ligero: resolución 1×, sin reflejos ni fibras. Equilibrado: hasta 1,5×, reflejo ambiental y fibras musculares. Alto: hasta 2×. Recomendado para este equipo: <b>${esc(viewer.autoProfile || 'equilibrado')}</b>. Si el movimiento se vuelve lento, la resolución baja sola y se recupera al haber margen${viewer.lastFrameMs ? ` (último promedio medido: ${viewer.lastFrameMs.toFixed(0)} ms por fotograma)` : ''}. No se ofrece «Ultra»: los modelos disponibles no tienen más detalle que justifique ese coste.</small></div>
      <div class="actions"><button class="btn" id="themeBtn2">${I.moon}Cambiar tema claro / oscuro</button>""")
rep("""  $('#lightTg', R).onchange""", """  $$('#gfxSeg button', R).forEach(b => b.onclick = () => { store.set('gfx', b.dataset.g); viewer.setProfile?.(b.dataset.g); $$('#gfxSeg button', R).forEach(x => x.setAttribute('aria-pressed', x === b)); toast('Calidad gráfica: ' + b.textContent); });
  $('#lightTg', R).onchange""")
open(p, 'w').write(s)
print('ok')
