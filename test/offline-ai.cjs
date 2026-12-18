// Pruebas de funcionamiento sin conexión (PWA y archivo descargado) y del tutor de IA opcional contra servidores simulados.
// No se prueba un Ollama real: se simula su API (/api/chat) y la de OpenAI (/v1/chat/completions) para verificar el cliente.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const ROOT = path.resolve(__dirname, '..'); const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'test-shots')); fs.mkdirSync(OUT, { recursive: true });
const results = []; const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail }); console.log((pass ? 'PASA ' : 'FALLA') + ' · ' + name + (detail ? ' — ' + detail : '')); };
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
function serve(dir, port) {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
  return new Promise(r => { const s = http.createServer((q, res) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; const p = path.join(dir, f);
    if (!p.startsWith(dir) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); }).listen(port, () => r(s)); });
}
function mockAI(port) {
  const seen = []; const s = http.createServer((q, res) => {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
    if (q.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    let body = ''; q.on('data', d => body += d); q.on('end', () => { const j = JSON.parse(body || '{}'); seen.push({ url: q.url, body: j });
      res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
      if (q.url === '/api/chat') res.end(JSON.stringify({ model: j.model, message: { role: 'assistant', content: 'RESPUESTA-OLLAMA: el masetero eleva la mandíbula.' }, done: true }));
      else if (q.url === '/v1/chat/completions') res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'RESPUESTA-OPENAI: inervado por el V3.' } }] }));
      else res.end('{}'); });
  }).listen(port); s.seen = seen; return s;
}
const ready = p => p.waitForFunction(() => window.atlas && atlas.viewer.S.size > 100 && !document.querySelector('#loader:not([hidden])'), null, { timeout: 300000 });
const full = p => p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
(async () => {
  const b = await chromium.launch({ args: GL });
  // ---------- PWA: primera visita en línea, segunda sin conexión ----------
  const srv = await serve(path.join(ROOT, 'dist/pwa'), 8765);
  const ctx = await b.newContext({ serviceWorkers: 'allow' }); const p = await ctx.newPage();
  await p.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); });
  await p.goto('http://localhost:8765/index.html'); await ready(p);
  const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; await new Promise(res => setTimeout(res, 1500)); const c = await caches.keys(); const k = c[0] ? await (await caches.open(c[0])).keys() : []; return { active: !!r.active, cache: c[0], entries: k.map(x => new URL(x.url).pathname) }; });
  ok('PWA: service worker activo y aplicación precacheada', sw.active && sw.entries.includes('/index.html'), JSON.stringify(sw));
  srv.close(); await ctx.setOffline(true);
  await p.reload(); await ready(p).catch(() => { });
  const off = await p.evaluate(() => ({ n: window.atlas?.viewer.S.size || 0, title: document.title }));
  ok('PWA: se vuelve a abrir sin conexión (servidor apagado y red desactivada)', off.n > 100, JSON.stringify(off));
  await ctx.close();

  // ---------- descarga desde la app y apertura sin red ----------
  const ctx2 = await b.newContext({ acceptDownloads: true }); const p2 = await ctx2.newPage();p2.on('pageerror',e=>console.error(e));p2.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,180))});
  await p2.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); });
  await p2.goto('file://' + path.join(ROOT, 'dist/atlas-anatomico-3d.html')); console.log(await p2.evaluate(()=>[document.title,window.atlas?.viewer.isNull,document.querySelectorAll('script[id^=glb-]').length]));await ready(p2);
  await p2.click('#aboutBtn'); const [dl] = await Promise.all([p2.waitForEvent('download'), p2.click('#dlOffline')]);
  const saved = path.join(OUT, 'descargado-desde-la-app.html'); await dl.saveAs(saved); const size = fs.statSync(saved).size;
  await ctx2.close();
  const ctx3 = await b.newContext(); await ctx3.route(/^https?:/, r => r.abort()); const p3 = await ctx3.newPage(); const e3 = []; p3.on('pageerror', e => e3.push(e.message));
  await p3.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); });
  await p3.goto('file://' + saved); await ready(p3);
  const d3 = await p3.evaluate(() => ({ n: atlas.viewer.S.size, glb: document.querySelectorAll('script[id^=glb-]').length }));
  ok('Descarga desde la app: archivo completo que abre sin red', size > 10e6 && d3.n > 100 && d3.glb >= 6 && !e3.length, `${(size / 1048576).toFixed(1)} MB · ${d3.n} estructuras · ${d3.glb} paquetes de modelos`);
  await ctx3.close();

  // ---------- tutor de IA opcional ----------
  const ai = mockAI(18434);
  for (const [prov, expect, url] of [['ollama', 'RESPUESTA-OLLAMA', '/api/chat'], ['openai', 'RESPUESTA-OPENAI', '/v1/chat/completions']]) {
    const c = await b.newContext(); const q = await c.newPage();
    await q.addInitScript(pr => { localStorage.setItem('atlas3d.welcomed', 'true'); localStorage.setItem('atlas3d.ai', JSON.stringify({ provider: pr, url: 'http://localhost:18434', model: 'modelo-de-prueba' })); }, prov);
    await q.goto('file://' + path.join(ROOT, 'dist/atlas-anatomico-3d-standalone.html')); await full(q);
    await q.fill('#q', 'masetero'); await q.waitForTimeout(300); await q.keyboard.press('Enter'); await q.waitForTimeout(800);
    await q.evaluate(() => [...document.querySelectorAll('#right .tabs button')].find(b => /IA/.test(b.textContent))?.click());
    await q.waitForSelector('#chatin', { timeout: 60000 }); await q.fill('#chatin', '¿Qué hace?'); await q.click('#chatsend');
    await q.waitForFunction(e => document.querySelector('#chatlog')?.innerText.includes(e), expect, { timeout: 20000 }).catch(() => { });
    const txt = await q.evaluate(() => document.querySelector('#chatlog')?.innerText || '');
    const req = ai.seen.filter(x => x.url === url).pop();
    ok(`IA opcional (${prov}): pregunta enviada con contexto y respuesta mostrada`, txt.includes(expect) && req?.body.model === 'modelo-de-prueba' && /masetero/i.test(JSON.stringify(req.body.messages)), `petición a ${url} con modelo «${req?.body.model}»`);
    await c.close();
  }
  ai.close();
  // sin IA configurada fuera de claude.ai: mensaje claro, sin errores
  const c4 = await b.newContext(); const q4 = await c4.newPage(); const e4 = []; q4.on('pageerror', e => e4.push(e.message));
  await q4.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); });
  await q4.goto('file://' + path.join(ROOT, 'dist/atlas-anatomico-3d-standalone.html')); await full(q4);
  await q4.fill('#q', 'masetero'); await q4.waitForTimeout(300); await q4.keyboard.press('Enter'); await q4.waitForTimeout(800);
  await q4.evaluate(() => [...document.querySelectorAll('#right .tabs button')].find(b => /IA/.test(b.textContent))?.click()); await q4.waitForTimeout(500);
  const st4 = await q4.evaluate(() => document.querySelector('#aistate')?.textContent || '');
  ok('Sin IA configurada: el atlas funciona y lo explica', /opcional/.test(st4) && !e4.length, st4.slice(0, 110));
  await c4.close(); await b.close();
  fs.writeFileSync(path.join(OUT, 'results-offline-ai.json'), JSON.stringify(results, null, 1));
  console.log(`\n${results.filter(r => r.pass).length}/${results.length} pruebas superadas`);
  process.exit(results.every(r=>r.pass)?0:1);
})().catch(e => { console.log('ERROR', e.stack); process.exit(1); });
