// Capturas comparativas antes/después (mismas vistas) para revisar materiales y geometría (Chromium emulado, sin GPU).
// Uso: node test/compare-visual.cjs <html-antes> <html-después> <carpeta-salida>
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const [A, B, OUT] = [process.argv[2], process.argv[3], path.resolve(process.argv[4] || 'test-results/visual')]; fs.mkdirSync(OUT, { recursive: true });
const VIEWS = {
  musculos: `v.state.peel = 1; v.applyAll(); v.view('anterior');`,
  cara: `v.state.peel = 1; v.applyAll(); v.view('anterior'); await W(700); v.focusKeys([...v.S.keys()].filter(k => { const s = v.S.get(k); return s.detail && s.sys === 'mus' && s.center.y > 1.5 && Math.abs(s.center.x) < 0.08 && s.vis; }));`,
  ojo: `const ks = [...v.S.keys()].filter(k => /eye_r/.test(atlas.STRUCT[k]?.group || '')); v.isolate(ks); v.view('anterior'); await W(700); v.focusKeys(ks);`,
  ojo_corte: `const ks = [...v.S.keys()].filter(k => /eye_r/.test(atlas.STRUCT[k]?.group || '')); v.isolate(ks); v.view('derecha'); await W(700); v.focusKeys(ks); await W(700); v.setClip('sagital', 0.5, false);`,
  mano: `v.state.peel = 1; v.applyAll(); v.view('anterior'); await W(700); v.focusKeys([...v.S.keys()].filter(k => { const s = v.S.get(k); return s.detail && s.center.x < -0.2 && s.center.y < 0.86 && s.center.y > 0.68 && s.vis; }));`,
  tronco: `v.state.peel = 1; v.applyAll(); v.view('anterior'); await W(700); v.focusKeys([...v.S.keys()].filter(k => { const s = v.S.get(k); return s.detail && s.sys === 'mus' && s.center.y > 0.95 && s.center.y < 1.45 && Math.abs(s.center.x) < 0.15 && s.vis; }));`,
  craneo: `v.state.peel = 2; v.applyAll(); v.view('anterior'); await W(700); v.focusKeys([...v.S.keys()].filter(k => { const s = v.S.get(k); return s.detail && s.sys === 'esq' && s.center.y > 1.5 && s.vis; }));`,
  visceras: `v.state.peel = 2.85; v.applyAll(); v.view('anterior'); await W(700); v.focusKeys([...v.S.keys()].filter(k => { const s = v.S.get(k); return s.detail && ['dig','resp','cv'].includes(s.sys) && s.layer >= 3 && s.center.y > 0.95 && s.center.y < 1.45 && s.vis; }));`,
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [tag, file] of [['antes', A], ['despues', B]]) {
    const p = await (await b.newContext({ viewport: { width: 1000, height: 760 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); localStorage.setItem('atlas3d.hinted', 'true'); localStorage.setItem('atlas3d.gfx', JSON.stringify('alto')); localStorage.setItem('atlas3d.labels', 'false'); });
    await p.goto('file://' + path.resolve(file)); await p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
    await p.evaluate(() => { const cv = atlas.viewer.renderer.domElement; for (const e of document.querySelectorAll('body *')) { if (e.contains(cv) || e === cv) continue; const cs = getComputedStyle(e); if (['fixed', 'absolute', 'sticky'].includes(cs.position) || e.tagName === 'HEADER' || e.tagName === 'NAV') e.style.visibility = 'hidden'; } atlas.viewer.overlay.style.display = 'none'; atlas.viewer.state.labels = false; });
    for (const [name, code] of Object.entries(VIEWS)) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
      await p.evaluate(async c => { const v = atlas.viewer; const W = ms => new Promise(r => setTimeout(r, ms)); v.setClip(null); v.isolate(null); v.state.peel = 0; v.applyAll(); await eval('(async () => {' + c + '})()'); await W(1500); v.dirty(); }, code);
      await p.waitForTimeout(800);
      await p.screenshot({ path: `${OUT}/${name}-${tag}.png`, timeout: 300000 });
      console.log(tag, name);
    }
    console.log(tag, 'errores', errs);
    await p.close();
  }
  await b.close();
})();
