# Inicio más claro: vista «Músculos», panel lateral cerrado en escritorio y botón para abrirlo.
p = '/home/user/atlas/src/main.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("viewer.state.peel = 1.82;", "viewer.state.peel = 1;", 2)
rep("study: 'learn', dFilter: { sys: 'all', sex: 'all', q: '', tag: 'all' }, leftOpen: true,", "study: 'learn', dFilter: { sys: 'all', sex: 'all', q: '', tag: 'all' }, leftOpen: false,")
rep('''      <button class="iconbtn" data-t="views" title="Vistas">${I.views}</button>''',
    '''      <button class="iconbtn" data-t="panel" title="Capas y estructuras" aria-label="Capas y estructuras">${I.list}</button>
      <span class="sep"></span>
      <button class="iconbtn" data-t="views" title="Vistas">${I.views}</button>''')
rep('''  if (t === 'zin') viewer.zoom(0.75); else if (t === 'zout') viewer.zoom(1.33);''',
    '''  if (t === 'panel') { if (S.leftOpen && !$('#left').hidden) closeLeft(); else { S.mode = 'explore'; S.leftOpen = true; renderLeft(); } updateNav?.(); return; }
  if (t === 'zin') viewer.zoom(0.75); else if (t === 'zout') viewer.zoom(1.33);''')
open(p, 'w').write(s)
print('ok')
