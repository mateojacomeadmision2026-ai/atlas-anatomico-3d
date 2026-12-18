const { chromium, devices } = require('playwright'); const path = require('path');
const OUT = process.argv[2]; const mobile = process.argv[3] === 'mobile';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = mobile ? await b.newContext({ ...devices['iPhone 13'] }) : await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').slice(0, 300))); p.on('console', m => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && errs.push(m.text()));
  await p.route(/fonts\./, r => r.abort());
  const t0 = Date.now(); await p.goto('file://' + path.resolve(__dirname, '../dist/atlas-anatomico-3d-standalone.html'));
  await p.waitForFunction(() => atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 180000 });
  console.log('detail loaded in', Date.now() - t0, 'ms; S =', await p.evaluate(() => atlas.viewer.S.size), 'replaced =', await p.evaluate(() => [...atlas.viewer.S.values()].filter(s => s.replaced).length));
  await p.waitForSelector('#wgo', { timeout: 20000 }).then(() => p.click('#wgo')).catch(() => {}); await p.waitForTimeout(400);
  const shot = async n => { await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/${mobile ? 'm' : 'd'}-${n}.png`, timeout: 240000 }); };
  await shot('01-inicio');
  await p.fill('#q', 'parietal'); await p.waitForTimeout(300); console.log('ac:', (await p.$eval('#ac', e => e.innerText)).slice(0, 200).replace(/\n/g, ' / '));
  await p.keyboard.press('Enter'); await shot('02-parietal');
  await p.fill('#q', 'biceps braquial'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await shot('03-biceps');
  await p.fill('#q', 'canino superior'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await shot('04-canino');
  if (!mobile) { await p.click('#left [data-tab=list]').catch(() => {}); await shot('05-arbol'); }
  if (mobile) await p.click('#mnav [data-m=games]'); else await p.click('.navtabs [data-mode=games]');
  await shot('06-juegos');
  for (const g of ['who', 'pairs', 'flash', 'time']) {
    await p.click(`[data-g=${g}]`); await p.waitForTimeout(500); await shot('07-' + g);
    if (g === 'who') { await p.click('#gclue').catch(() => {}); await p.click('#left [data-k]').catch(() => {}); }
    if (g === 'pairs') { const cs = await p.$$('.pcard'); if (cs[1]) { await cs[0].click(); await p.waitForTimeout(200); const c2 = await p.$$('.pcard'); await c2[1].click(); } }
    if (g === 'flash') { await p.click('[data-v="1"]'); await p.click('[data-v="0"]'); }
    if (mobile && g === 'time') await p.click('#mnav [data-m=games]');
    await p.click('#gstop').catch(() => {}); await p.waitForTimeout(400); await p.click('#gback').catch(() => {}); await p.waitForTimeout(300);
  }
  if (mobile) await p.click('#mnav [data-m=study]'); else await p.click('.navtabs [data-mode=study]');
  await p.click('[data-st=quiz]'); await p.click('#qt [data-v=det]'); await p.click('#qgo'); await shot('08-quizdet');
  for (let i = 0; i < 9; i++) { const o = await p.$('[data-o]'); if (o) await o.click(); else { const sk = await p.$('#qskip'); if (sk) await sk.click(); } const nx = await p.$('#qnext'); if (nx) await nx.click(); }
  if (mobile) await p.click('#mnav [data-m=disease]'); else await p.click('.navtabs [data-mode=disease]');
  await p.click('[data-d=iam]'); await shot('09-iam');
  await p.click('#sexF'); await p.waitForFunction(() => atlas.viewer.sex === 'female' && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 180000 });
  console.log('female S =', await p.evaluate(() => atlas.viewer.S.size)); await shot('10-mujer');
  console.log('ERRORS:', errs.join('\n') || 'none');
  if(errs.length)process.exitCode=1;await b.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
