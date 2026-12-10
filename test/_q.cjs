const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1366, height: 860 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript((G) => { localStorage.setItem('atlas3d.welcomed', 'true'); localStorage.setItem('atlas3d.hinted', 'true'); localStorage.setItem('atlas3d.gfx', JSON.stringify(G)); }, process.env.GFX || 'alto');
  const t0 = Date.now(); await p.goto('file://' + path.resolve('dist/atlas-anatomico-3d-standalone.html'));
  await p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
  const r = await p.evaluate(() => { let t = 0, n = 0; for (const s of atlas.viewer.S.values()) { if (!s.detail) continue; n++; t += s.mesh.geometry.index.count / 3; } return { n, t, profile: atlas.viewer.profile, lod: atlas.viewer.lodCount, structs: atlas.viewer.S.size }; });
  console.log(JSON.stringify(r), 'ms', Date.now() - t0, errs);
  await b.close();
})();
