# Fase 4 (app): IA opcional conmutable (sin dependencia de Claude) y descarga del atlas completo para uso sin conexión.
p = '/home/user/atlas/src/main.js'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
rep("import { NullViewer } from './nullviewer.js';", "import { NullViewer } from './nullviewer.js';\nimport { makeAI, AI_PROVIDERS } from './ai.js';")
# proveedor: por defecto 'claude' solo si estamos dentro de claude.ai; si no, desactivado
rep("""function getSample() {""", """const aiCfg = () => store.get('ai', { provider: window.claude?.use ? 'claude' : 'none', url: '', model: '' });
const AI = makeAI(aiCfg);
function getSample() {""")
rep("""  getSample().then(fn => { $('#aistate', el).textContent = fn ? 'Respuestas generadas por Claude con tu cuenta. Verifica siempre con fuentes; es material educativo.' : 'El chat con IA funciona al abrir este atlas dentro de Claude (claude.ai). Aquí puedes seguir usando las fichas y el tutor cirujano.'; });""",
    """  AI.available().then(ok => { const c = aiCfg(); $('#aistate', el).textContent = ok ? `Tutor de IA opcional: ${AI_PROVIDERS[c.provider]}${c.model ? ' · ' + c.model : ''}. Verifica siempre con fuentes; es material educativo.` : 'El tutor de IA es opcional y está desactivado. Puedes configurarlo en Ajustes (Ollama local, un servidor compatible con OpenAI, o Claude dentro de claude.ai). El resto del atlas funciona sin IA.'; });""")
rep("""    const fn = await getSample();
    chat.turns.push({ role: 'user', content: txt }); inp.value = '';
    if (!fn) { chat.turns.push({ role: 'assistant', content: 'El chat con IA solo está disponible cuando abres el atlas dentro de Claude. Mientras tanto, revisa las pestañas Ficha y Tutor cirujano, que contienen la información de esta estructura.' }); paint(); return; }
    chat.busy = true; chat.turns.push({ role: 'assistant', content: 'Pensando…' }); paint(); log.lastElementChild?.scrollIntoView({ block: 'nearest' });
    const msgs = [{ role: 'user', content: AI_RULES + '\\n\\n' + contextFor(id) }, { role: 'assistant', content: 'Entendido. ¿Cuál es tu pregunta?' }, ...chat.turns.slice(0, -1).slice(-10)];
    if (msgs[2]?.role === 'assistant') msgs.splice(2, 1);
    try {
      const { text } = await fn(msgs, { cache: false, onText: ({ text }) => { chat.turns[chat.turns.length - 1].content = text; const last = log.lastElementChild; if (last) last.textContent = text; } });
      chat.turns[chat.turns.length - 1].content = text;
    } catch (e) {
      chat.turns[chat.turns.length - 1].content = e?.text || ({ not_granted: 'No se autorizó el uso de Claude en este atlas.', rate_limited: 'Demasiadas preguntas seguidas; espera un momento e inténtalo de nuevo.', sampling_disabled: 'Claude no está disponible para esta cuenta.' }[e?.code] || 'No se pudo obtener respuesta. Inténtalo de nuevo.');
    }""", """    const okAI = await AI.available();
    chat.turns.push({ role: 'user', content: txt }); inp.value = '';
    if (!okAI) { chat.turns.push({ role: 'assistant', content: 'El tutor de IA está desactivado. Actívalo en Ajustes con un modelo local (Ollama o un servidor compatible con OpenAI) o abre el atlas dentro de claude.ai. Mientras tanto, la Ficha y el Tutor cirujano contienen la información de esta estructura.' }); paint(); return; }
    chat.busy = true; chat.turns.push({ role: 'assistant', content: 'Pensando…' }); paint(); log.lastElementChild?.scrollIntoView({ block: 'nearest' });
    const hist = chat.turns.slice(0, -1).slice(-10); while (hist[0]?.role === 'assistant') hist.shift();
    try {
      const text = await AI.chat(AI_RULES + '\\n\\n' + contextFor(id), hist, t => { chat.turns[chat.turns.length - 1].content = t; const last = log.lastElementChild; if (last) last.textContent = t; });
      chat.turns[chat.turns.length - 1].content = text;
    } catch (e) {
      chat.turns[chat.turns.length - 1].content = e?.text || ({ not_granted: 'No se autorizó el uso de Claude en este atlas.', rate_limited: 'Demasiadas preguntas seguidas; espera un momento e inténtalo de nuevo.', sampling_disabled: 'Claude no está disponible para esta cuenta.', unavailable: 'Claude solo está disponible dentro de claude.ai.' }[e?.code] || (e instanceof TypeError ? 'No se pudo conectar con el servidor de IA local. ¿Está en marcha y permite peticiones desde este origen (CORS; en Ollama: variable OLLAMA_ORIGINS)?' : 'No se pudo obtener respuesta. Inténtalo de nuevo.'));
    }""")

# ajustes: IA + descarga sin conexión
rep("""      <div class="actions"><button class="btn" id="themeBtn2">${I.moon}Cambiar tema claro / oscuro</button>""",
    """      <div class="field"><span class="eyebrow">Tutor de IA (opcional)</span>
        <select id="aiProv">${Object.entries(AI_PROVIDERS).map(([k, l]) => `<option value="${k}" ${aiCfg().provider === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <div class="row" id="aiExtra" ${['ollama', 'openai'].includes(aiCfg().provider) ? '' : 'hidden'}><input id="aiUrl" placeholder="URL (p. ej. http://localhost:11434)" value="${esc(aiCfg().url || '')}"><input id="aiModel" placeholder="Modelo (p. ej. llama3.1)" value="${esc(aiCfg().model || '')}"></div>
        <small class="muted">Nada del atlas depende de la IA. Para Ollama, ejecútalo con <span class="mono">OLLAMA_ORIGINS=*</span> para permitir las peticiones del navegador. Algunos navegadores (Safari) bloquean conexiones a servidores locales desde páginas https: en ese caso usa la versión descargada.</small></div>
      <div class="field"><span class="eyebrow">Uso sin conexión</span><div class="actions" style="margin:4px 0"><button class="btn pri" id="dlOffline">Descargar el atlas completo (≈14 MB)</button></div>
        <small class="muted">Guarda un único archivo HTML con todos los modelos y el contenido. Ábrelo con doble clic en cualquier navegador moderno, sin conexión, sin cuenta y sin suscripción. Tu progreso de esta página no viaja dentro del archivo: usa «Exportar copia de seguridad» del Cuaderno para llevarlo.</small></div>
      <div class="actions"><button class="btn" id="themeBtn2">${I.moon}Cambiar tema claro / oscuro</button>""")
rep("""  $('#lightTg', R).onchange""", """  $('#aiProv', R).onchange = e => { const c = { ...aiCfg(), provider: e.target.value }; store.set('ai', c); $('#aiExtra', R).hidden = !['ollama', 'openai'].includes(c.provider); };
  $('#aiUrl', R).onchange = e => store.set('ai', { ...aiCfg(), url: e.target.value.trim() });
  $('#aiModel', R).onchange = e => store.set('ai', { ...aiCfg(), model: e.target.value.trim() });
  $('#dlOffline', R).onclick = () => downloadOffline();
  $('#lightTg', R).onchange""")
rep("""// ---------------------------------------------------------------- deshacer / rehacer""", """// ---------------------------------------------------------------- descarga para uso sin conexión
// Reconstruye el HTML autocontenido a partir de lo que ya está en esta página (estilos, modelos embebidos y código),
// así funciona igual desde el artefacto publicado que desde el archivo local.
function offlineHTML() {
  const css = [...document.querySelectorAll('style')].map(x => x.textContent).find(t => t.includes('--accent')) || '';
  const glbs = [...document.querySelectorAll('script[id^="glb-"]')].map(x => `<script type="text/plain" id="${x.id}">${x.textContent.trim()}</` + 'script>').join('\\n');
  const js = [...document.querySelectorAll('script:not([type]),script[type="text/javascript"]')].map(x => x.textContent).find(t => t.includes('atlas3d.')) || '';
  if (!css || !js || glbs.length < 1e6) return null;
  const credit = '<!-- Atlas Anatómico 3D. Modelos: BodyParts3D © DBCLS (CC BY 4.0); HRA 3D Reference Organs, HuBMAP (CC BY 4.0); MakeHuman (CC0); open-anatomy-3d (CC BY 4.0); Z-Anatomy (CC BY-SA 4.0). Three.js, meshoptimizer, fflate: MIT. -->';
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Atlas Anatómico 3D</title><style>${css}</style></head><body>${credit}\\n${glbs}\\n<script>${js.replace(/<\\/script/gi, '<\\\\/script')}</` + 'script></body></html>';
}
function downloadOffline() {
  const html = offlineHTML(); if (!html) return toast('No se pudo preparar el archivo en esta página');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'atlas-anatomico-3d.html';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.hidden = true; }, 2000);
  toast('Descargando el atlas completo para uso sin conexión');
}
window.atlas.offlineHTML = offlineHTML;

// ---------------------------------------------------------------- deshacer / rehacer""")
open(p, 'w').write(s)
print('ok')
