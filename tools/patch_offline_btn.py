# Botón visible «Sin conexión» en la barra superior con explicación y descarga del atlas completo.
p = '/home/user/atlas/src/main.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
rep("""  grid: '<svg""", """  offline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
  grid: '<svg""")
rep("""    <button class="iconbtn" id="themeBtn" title="Tema claro / oscuro" aria-label="Cambiar tema">${I.moon}</button>""",
    """    <button class="offbtn" id="offBtn" title="Guardar el atlas para usarlo sin internet">${I.offline}<span>Sin conexión</span></button>
    <button class="iconbtn" id="themeBtn" title="Tema claro / oscuro" aria-label="Cambiar tema">${I.moon}</button>""")
rep("""window.atlas.offlineHTML = offlineHTML;""", """window.atlas.offlineHTML = offlineHTML;
const inClaude = () => !!window.claude?.use || /claude\\.ai|claudeusercontent/.test(location.hostname + document.referrer);
function offlineDialog() {
  const w = document.createElement('div'); w.id = 'welcome'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Usar sin conexión');
  w.innerHTML = `<div class="wcard" style="text-align:left">${I.logo}<h2 style="text-align:center">Usar sin conexión</h2>
    <p class="sub" style="text-align:center">El atlas completo cabe en un solo archivo (≈14 MB) con todos los modelos y el contenido.</p>
    <ul><li><div class="wi">${I.offline}</div><div><b>1. Guárdalo</b><span>Pulsa el botón de abajo y acepta la descarga.</span></div></li>
    <li><div class="wi">${I.focusm}</div><div><b>2. Ábrelo cuando quieras</b><span>En computadora: doble clic en el archivo. En iPhone/iPad: ábrelo desde la app Archivos (Safari). Funciona sin internet, sin cuenta y sin suscripción.</span></div></li>
    <li><div class="wi">${I.book}</div><div><b>3. Lleva tu progreso</b><span>El progreso no viaja dentro del archivo: expórtalo en Estudiar → Cuaderno → Exportar copia, e impórtalo en el archivo descargado.</span></div></li></ul>
    ${inClaude() ? '<p class="muted" style="font-size:12.5px">Este enlace de claude.ai siempre necesita internet para abrirse (lo sirve la plataforma). Una vez abierto, el atlas no usa la red; para usarlo sin conexión en el futuro, usa el archivo guardado.</p>' : '<p class="muted" style="font-size:12.5px">Ya estás usando una copia que funciona sin conexión. Puedes guardar otra copia para otro dispositivo.</p>'}
    <button class="btn pri" id="offGo">Guardar el atlas (≈14 MB)</button><button class="btn ghost" id="offX" style="width:100%;margin-top:8px">Cerrar</button></div>`;
  document.body.appendChild(w);
  const close = () => { w.hidden = true; w.innerHTML = ''; };
  $('#offX', w).onclick = close; w.addEventListener('click', e => { if (e.target === w) close(); });
  $('#offGo', w).onclick = () => { close(); downloadOffline(); };
}
$('#offBtn').onclick = offlineDialog;""")
open(p, 'w').write(s)
print('ok')
