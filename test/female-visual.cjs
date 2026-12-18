// Captura del modelo femenino detallado con la nueva geometría y materiales (músculos y piel semitransparente) para revisión visual.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1000, height: 760 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); localStorage.setItem('atlas3d.hinted', 'true'); localStorage.setItem('atlas3d.gfx', JSON.stringify('alto')); localStorage.setItem('atlas3d.sex', JSON.stringify('female')); });
  await p.goto('file://' + path.resolve('dist/atlas-anatomico-3d-standalone.html'));
  await p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
  const info = await p.evaluate(() => ({ sex: atlas.viewer.sex, n: [...atlas.viewer.S.values()].filter(s => s.detail).length }));
  await p.evaluate(() => { const cv = atlas.viewer.renderer.domElement; for (const e of document.querySelectorAll('body *')) { if (e.contains(cv) || e === cv) continue; const cs = getComputedStyle(e); if (['fixed', 'absolute', 'sticky'].includes(cs.position) || e.tagName === 'HEADER' || e.tagName === 'NAV') e.style.visibility = 'hidden'; } atlas.viewer.overlay.style.display = 'none'; atlas.viewer.state.labels = false; atlas.viewer.view('anterior'); });
  await p.waitForTimeout(4000); await p.screenshot({ path: 'test-results/visual/mujer-musculos.png', timeout: 180000 });
  console.log(JSON.stringify(info), errs); if(errs.length||info.sex!=='female'||info.n<2000)process.exitCode=1;await b.close();
})();
