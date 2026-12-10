// Oclusión ambiental (perfil Alto): se calcula solo con la cámara quieta, mide su coste y se desactiva sola si es lenta.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1000, height: 760 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); localStorage.setItem('atlas3d.hinted', 'true'); localStorage.setItem('atlas3d.gfx', JSON.stringify('alto')); });
  await p.goto('file://' + path.resolve('dist/atlas-anatomico-3d-standalone.html'));
  await p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
  await p.waitForTimeout(2500);
  const first = await p.evaluate(() => ({ ao: atlas.viewer.aoOn, ms: atlas.viewer.lastAoMs, n: atlas.viewer._aoN || 0 }));
  const ms = [];
  for (let i = 0; i < 3; i++) { await p.evaluate(i => { const c = atlas.viewer.camera; c.position.x += 0.02 * (i % 2 ? -1 : 1); atlas.viewer.dirty(); }, i); await p.waitForTimeout(2500); ms.push(await p.evaluate(() => ({ ao: atlas.viewer.aoOn, ms: Math.round(atlas.viewer.lastAoMs || 0), auto: atlas.viewer.aoAutoOff || null, n: atlas.viewer._aoN || 0 }))); }
  const r = { first, after: ms, errors: errs };
  const pass = first.n >= 1 && errs.length === 0 && (ms.at(-1).ao || ms.at(-1).auto > 350);
  fs.mkdirSync('test-results', { recursive: true }); fs.writeFileSync('test-results/ao.json', JSON.stringify({ pass, ...r }, null, 1));
  console.log(pass ? 'PASS' : 'FAIL', JSON.stringify(r)); await b.close(); process.exit(pass ? 0 : 1);
})();
