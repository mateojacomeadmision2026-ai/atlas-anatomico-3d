// Prueba de la integración de Z-Anatomy: músculos faciales, lotes, selección, ficha, mujer, cortes y explosión.
const { chromium, devices } = require('playwright'); const path = require('path');
const OUT = process.argv[2]; const mobile = process.argv[3] === 'mobile';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = mobile ? await b.newContext({ ...devices['iPhone 13'] }) : await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').slice(0, 400))); p.on('console', m => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && errs.push(m.text()));
  await p.route(/fonts\./, r => r.abort());
  const t0 = Date.now(); await p.goto('file://' + path.resolve(__dirname, '../dist/atlas-anatomico-3d-standalone.html'));
  await p.waitForFunction(() => atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 240000 });
  const info = await p.evaluate(() => { const v = atlas.viewer; v.renderer.info.autoReset = true; v.dirty(); return { S: v.S.size, z: [...v.S.keys()].filter(k => k.startsWith('z_')).length, batches: (v.batches || []).length, replaced: [...v.S.values()].filter(s => s.replaced).length }; });
  console.log('detail loaded in', Date.now() - t0, 'ms', JSON.stringify(info));
  await p.waitForTimeout(800);
  const perf = await p.evaluate(async () => { const v = atlas.viewer; const t = performance.now(); for (let i = 0; i < 5; i++) v.renderer.render(v.scene, v.camera); return { ms: ((performance.now() - t) / 5).toFixed(1), calls: v.renderer.info.render.calls, tris: v.renderer.info.render.triangles }; });
  console.log('render', JSON.stringify(perf));
  const shot = async n => { await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/${mobile ? 'm' : 'd'}z-${n}.png` }); };
  // peel to muscle and look at the face
  await p.evaluate(() => { atlas.viewer.setPeel?.(1); });
  for (const q of ['cigomático mayor', 'masetero', 'buccinador', 'orbicular de la boca', 'nervio facial', 'ganglios linfáticos submandibulares', 'estribo']) {
    await p.fill('#q', q); await p.waitForTimeout(350);
    const ac = (await p.$eval('#ac', e => e.innerText)).slice(0, 160).replace(/\n/g, ' / '); console.log('ac', q, '→', ac);
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  }
  await p.fill('#q', 'cigomático mayor izquierdo'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await shot('01-cigomatico');
  const card = await p.evaluate(() => (document.querySelector('#right')?.innerText || '').slice(0, 700)); console.log('CARD:', card.replace(/\n+/g, ' | '));
  // pick test at screen center after focusing (should hit something)
  const pick = await p.evaluate(() => { const v = atlas.viewer; const r = v.renderer.domElement.getBoundingClientRect(); const h = v.pickAt(r.left + r.width / 2, r.top + r.height / 2); return h && h.key; }); console.log('pick center:', pick);
  await p.fill('#q', 'masetero'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await shot('02-masetero');
  if (!mobile) { await p.click('#left [data-tab=list]').catch(() => {}); await p.waitForTimeout(400); const tree = await p.evaluate(() => [...document.querySelectorAll('#left details summary')].map(s => s.innerText.replace(/\n/g, ' ')).slice(0, 60).join(' ; ')); console.log('TREE:', tree.slice(0, 1500)); await shot('03-arbol'); }
  // clip & explode
  await p.evaluate(() => { atlas.viewer.setClip('sagital', 0.5); }); await shot('04-corte');
  await p.evaluate(() => { atlas.viewer.setClip(null); atlas.viewer.setExplode(0.5); }); await shot('05-explosion');
  await p.evaluate(() => { atlas.viewer.setExplode(0); atlas.viewer.view('anterior'); }); await shot('06-frente');
  await p.click('#sexF'); await p.waitForFunction(() => atlas.viewer.sex === 'female' && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 240000 });
  console.log('female S =', await p.evaluate(() => atlas.viewer.S.size), 'z =', await p.evaluate(() => [...atlas.viewer.S.keys()].filter(k => k.startsWith('z_')).length));
  await p.fill('#q', 'cigomático mayor izquierdo'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await shot('07-mujer-cara');
  console.log('ERRORS:', errs.join('\n') || 'none');
  await b.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
