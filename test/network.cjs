// Comprueba que el atlas no hace NINGUNA petición de red: se bloquea todo lo que no sea file:// y se registra cada intento.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const f of ['atlas-anatomico-3d-standalone.html', 'atlas-anatomico-3d.html']) {
    const ctx = await b.newContext(); const tried = [];
    await ctx.route(u => !u.href.startsWith('file:') && !u.href.startsWith('data:') && !u.href.startsWith('blob:'), r => { tried.push(r.request().url()); r.abort(); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('atlas3d.welcomed', 'true'));
    await p.goto('file://' + path.resolve(__dirname, '../dist', f));
    await p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
    // recorre funciones: búsqueda, ficha, catálogo, enfermedades, estudio, ajustes
    await p.fill('#q', 'corazon'); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    await p.click('#tools [data-t=catalog]'); await p.waitForTimeout(2500); await p.keyboard.press('Escape');
    await p.click('.navtabs [data-mode=disease]'); await p.waitForTimeout(500); await p.click('.navtabs [data-mode=study]'); await p.waitForTimeout(500); await p.click('.navtabs [data-mode=labs]'); await p.click('[data-p=ciclo]'); await p.waitForTimeout(800); await p.click('#labBack'); await p.click('[data-sec=topo]'); await p.click('[data-o=regiones]'); await p.waitForTimeout(500); await p.click('[data-sec=embrio]'); await p.waitForTimeout(300);
    await p.click('#aboutBtn'); await p.waitForTimeout(500);
    console.log(`${f}: ${tried.length} peticiones de red intentadas ${JSON.stringify(tried.slice(0, 5))} · errores JS: ${errs.length} · estructuras: ${await p.evaluate(() => atlas.viewer.S.size)}`);
    if(tried.length||errs.length)process.exitCode=1;await ctx.close();
  }
  await b.close();
})();
