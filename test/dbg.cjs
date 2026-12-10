const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  p.on('console', m => console.log('console', m.type(), m.text().slice(0, 400))); p.on('pageerror', e => console.log('PAGEERR', e.message, e.stack?.slice(0, 500)));
  await p.route(/fonts\./, r => r.abort());
  await p.addInitScript(() => localStorage.setItem('atlas3d.sex', '"female"'));
  await p.goto('file://' + path.resolve(__dirname, '../dist/atlas-anatomico-3d-standalone.html'));
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(1500); const st = await p.evaluate(() => ({ sex: atlas.viewer.sex, q: atlas.viewer.quality, n: atlas.viewer.S.size, loader: document.querySelector('#loader').hidden, txt: document.querySelector('#loadtxt').textContent, status: document.querySelector('#status').textContent })); console.log(JSON.stringify(st)); if (st.loader && !st.status) break; }
  await p.screenshot({ path: process.argv[2] }); await b.close();
})();
