// Pruebas de catálogo regional y herramientas de disección (Chromium emulado + SwiftShader).
const { chromium, devices } = require('playwright'); const path = require('path'); const fs = require('fs');
const FILE = 'file://' + path.resolve(__dirname, '../dist/atlas-anatomico-3d-standalone.html');
const OUT = path.resolve(process.argv[2] || path.resolve(__dirname, '../test-shots')); fs.mkdirSync(OUT, { recursive: true });
const mobile = process.argv[3] === 'mobile';
const results = []; const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail }); console.log((pass ? 'PASA ' : 'FALLA') + ' · ' + name + (detail ? ' — ' + detail : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = mobile ? await b.newContext({ ...devices['iPhone 13'] }) : await b.newContext({ viewport: { width: 1366, height: 860 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); localStorage.setItem('atlas3d.hinted', 'true'); });
  await p.goto(FILE);
  await p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
  const shot = (n) => p.screenshot({ path: `${OUT}/${mobile ? 'm' : 'd'}-dis-${n}.png`, timeout: 240000 });

  // catálogo con miniaturas reales
  await p.click('#tools [data-t=catalog]');
  await p.waitForFunction(() => document.querySelectorAll('#catalog .cat-img img').length >= 8, null, { timeout: 240000 }).catch(() => { });
  const cat = await p.evaluate(() => ({ cards: document.querySelectorAll('#catalog .cat-card').length, imgs: document.querySelectorAll('#catalog .cat-img img').length,
    counts: [...document.querySelectorAll('#catalog .cat-card small')].map(x => x.textContent) }));
  ok('Catálogo: 8 regiones con miniaturas generadas del modelo', cat.cards === 8 && cat.imgs === 8, `${cat.imgs} miniaturas · ${cat.counts.join(', ')}`);
  await shot('1-catalogo');
  // abrir región Tórax
  await p.click('#catalog [data-r=torax]'); await p.waitForTimeout(1500);
  const reg = await p.evaluate(() => { const v = atlas.viewer; const visible = [...v.S.values()].filter(s => s.vis); return { n: visible.length, region: v.state.region?.size, outside: visible.filter(s => !v.state.region.has(s.key)).length, chip: document.querySelector('#regionchip')?.innerText }; });
  ok('Región Tórax: solo se dibujan estructuras de la región', reg.n > 50 && reg.outside === 0, `${reg.n} visibles de ${reg.region} en la región · chip «${reg.chip}»`);
  await shot('2-torax');
  // filtro por sistema dentro del catálogo
  await p.click('#tools [data-t=catalog]'); await p.selectOption('#cfsys', 'cv'); await p.waitForTimeout(300);
  const cvCount = await p.evaluate(() => document.querySelector('#catalog [data-r=torax] small').textContent);
  await p.click('#catalog [data-r=torax]'); await p.waitForTimeout(1200);
  const onlyCv = await p.evaluate(() => [...atlas.viewer.S.values()].filter(s => s.vis).every(s => s.sys === 'cv'));
  ok('Filtro por sistema: Tórax cardiovascular', onlyCv, cvCount);
  // multiselección + aislar + deshacer
  await p.evaluate(() => { const v = atlas.viewer; for (const y of Object.keys(v.state.sysOn)) v.state.sysOn[y] = !['art', 'emb'].includes(y); v.applyAll(); });
  const keys = await p.evaluate(() => [...atlas.viewer.state.region].filter(k => atlas.viewer.S.get(k)?.vis).slice(0, 3));
  await p.click('#tools [data-t=multi]');
  await p.evaluate(ks => { for (const k of ks) atlas.viewer.opts.onPick({ key: k }, {}); }, keys);
  const mb = await p.evaluate(() => document.querySelector('#multibar').innerText);
  await p.click('#multibar [data-m=iso]'); await p.waitForTimeout(500);
  const iso = await p.evaluate(() => [...atlas.viewer.S.values()].filter(s => s.vis).length);
  ok('Multiselección: 3 estructuras seleccionadas y aisladas', /3 seleccionadas/.test(mb) && iso === 3, `${mb.split('\n')[0]} · visibles tras aislar: ${iso}`);
  await p.click('#tools [data-t=undo]'); await p.waitForTimeout(500);
  const und = await p.evaluate(() => [...atlas.viewer.S.values()].filter(s => s.vis).length);
  await p.click('#tools [data-t=redo]'); await p.waitForTimeout(500);
  const red = await p.evaluate(() => [...atlas.viewer.S.values()].filter(s => s.vis).length);
  ok('Deshacer / rehacer', und > 3 && red === 3, `tras deshacer: ${und} visibles · tras rehacer: ${red}`);
  await p.click('#tools [data-t=undo]'); await p.click('#multibar [data-m=clear]').catch(() => { }); await p.click('#tools [data-t=multi]');
  // corte oblicuo
  await p.click('#regionchip button'); await p.click('#tools [data-t=cut]'); await p.click('#pop [data-a=oblicuo]');
  await p.evaluate(() => { const r = document.querySelector('#caz'); r.value = 60; r.dispatchEvent(new Event('input')); });
  const obl = await p.evaluate(() => { const n = atlas.viewer.clipPlane.normal; return { axis: atlas.viewer.state.clip.axis, n: [n.x, n.y, n.z].map(v => +v.toFixed(2)) }; });
  ok('Corte oblicuo con orientación ajustable', obl.axis === 'oblicuo' && Math.abs(obl.n[0]) > 0.5, JSON.stringify(obl));
  await shot('3-oblicuo');
  await p.click('#pop [data-a=""]');
  // vistas guardadas
  await p.click('#tools [data-t=views]'); await p.fill('#svname', 'Prueba'); await p.click('#svsave');
  const sv = await p.evaluate(() => JSON.parse(localStorage.getItem('atlas3d.views') || '[]').map(v => v.name));
  ok('Guardar configuración personalizada', sv.includes('Prueba'), JSON.stringify(sv));
  await p.keyboard.press('Escape');
  // modo concentración
  await p.evaluate(() => document.querySelector('#tools [data-t=focusmode]').click()); await p.waitForTimeout(400);
  const fm = await p.evaluate(() => ({ on: document.documentElement.classList.contains('focusmode'), top: getComputedStyle(document.querySelector('#topbar')).display }));
  ok('Modo concentración oculta la interfaz', fm.on && fm.top === 'none', JSON.stringify(fm));
  await shot('4-concentracion');
  await p.click('#exitfocus');
  ok('Sin errores de JavaScript', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
  fs.writeFileSync(path.join(OUT, `results-dissection-${mobile ? 'movil' : 'escritorio'}.json`), JSON.stringify(results, null, 1));
  console.log(`\n${results.filter(r => r.pass).length}/${results.length} pruebas superadas`);
  if(!results.every(r=>r.pass))process.exitCode=1;
})().catch(e => { console.log('ERROR', e.message); process.exit(1); });
