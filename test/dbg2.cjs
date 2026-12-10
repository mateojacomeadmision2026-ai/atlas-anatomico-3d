const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.route(/fonts\./, r => r.abort());
  const t0 = Date.now(); await p.goto('file://' + path.resolve(__dirname, '../dist/atlas-anatomico-3d-standalone.html'));
  await p.waitForFunction(() => document.querySelector('#loader').hidden && !document.querySelector('#status').textContent && atlas.viewer.quality === 'full', null, { timeout: 120000 });
  console.log('loaded full in', Date.now() - t0, 'ms; structures', await p.evaluate(() => atlas.viewer.S.size));
  // pick test: click center of screen
  const hit = await p.evaluate(() => { const r = atlas.viewer.renderer.domElement.getBoundingClientRect(); return atlas.viewer.pickAt(r.left + r.width / 2 + 40, r.top + r.height * 0.42); });
  console.log('pick at center:', JSON.stringify(hit && hit.key));
  // all diseases open without error
  const n = await p.evaluate(async () => { let c = 0; for (const b of []) {} return 0; });
  await p.click('.navtabs [data-mode=disease]');
  const ids = await p.$$eval('[data-d]', els => els.map(e => e.dataset.d));
  for (const id of ids) { await p.evaluate(id => document.querySelector(`[data-d="${id}"]`)?.click(), id); }
  console.log('opened diseases:', ids.length);
  await p.waitForTimeout(3000);
  // quiz all types
  await p.click('.navtabs [data-mode=study]'); await p.click('[data-st=quiz]'); await p.click('#qgo');
  for (let i = 0; i < 10; i++) { const o = await p.$('[data-o]'); if (o) { await o.click(); } else { const sk = await p.$('#qskip'); if (sk) await sk.click(); } const nx = await p.$('#qnext'); if (nx) await nx.click(); }
  console.log('quiz result:', await p.$eval('.score', e => e.textContent).catch(() => 'n/a'));
  await p.click('[data-st=flash]'); await p.click('[data-deck=s]'); await p.click('#flip'); await p.click('[data-g="2"]'); await p.click('#flip'); await p.click('[data-g="0"]');
  await p.click('[data-st=oral]'); await p.click('#orand'); await p.click('#oshow'); await p.click('[data-os="2"]');
  await p.click('[data-st=progress]'); console.log('progress:', await p.$eval('.stat', e => e.textContent.replace(/\s+/g, ' ')));
  for (const s of ['learn']) { await p.click('[data-st=learn]'); }
  const tours = await p.$$eval('[data-tour]', els => els.map(e => e.dataset.tour));
  for (const t of tours) { await p.click(`[data-tour="${t}"]`); await p.click('#tNext'); await p.click('#tExit'); }
  console.log('tours ok:', tours.length);
  await p.click('#aboutBtn'); await p.waitForTimeout(300);
  console.log('ERRORS:', errs.filter(e => !/ERR_FAILED/.test(e)).join('\n') || 'none');
  await b.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
