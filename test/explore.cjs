// Exploración (CORPUS 3D): selección táctil con tolerancia, transición de cámara, fundido de sistemas, transparencia inteligente, etiquetas sin solapes.
const { chromium, devices } = require('playwright'); const path = require('path'); const fs = require('fs');
const mobile = process.argv[2] === 'mobile';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext(mobile ? { ...devices['iPhone 13'] } : { viewport: { width: 1366, height: 860 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); localStorage.setItem('atlas3d.hinted', 'true'); });
  await p.goto('file://' + path.resolve('dist/atlas-anatomico-3d-standalone.html'));
  await p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
  const R = {}; const ok = (k, v, info) => { R[k] = { pass: !!v, ...(info || {}) }; };
  // 1) tolerancia: un punto a pocos píxeles de un nervio fino sigue seleccionándolo
  R.pick = await p.evaluate(() => {
    // punto de fondo a pocos píxeles del borde de una estructura: sin tolerancia no selecciona nada, con tolerancia táctil sí
    const v = atlas.viewer; const c = v.renderer.domElement.getBoundingClientRect(); let found = null;
    for (let y = c.top + 120; y < c.bottom - 120 && !found; y += 7) for (let x = c.left + 40; x < c.right - 40 && !found; x += 3) {
      if (v._pick1(x, y)) continue; let d = 0; for (const dd of [4, 6]) if (v._pick1(x + dd, y)) { d = dd; break; } if (!d) continue;
      const near = v.pickAt(x, y, 16), mouse = v.pickAt(x, y, 0); found = { x: Math.round(x), y: Math.round(y), edgePx: d, touch: near?.key || null, nearFlag: !!near?.near, mouse: mouse?.key || null };
    }
    const t0 = performance.now(); for (let i = 0; i < 5; i++) v.pickAt(c.left + c.width / 2, c.top + c.height / 2, 16); return { ...found, msPorToque: Math.round((performance.now() - t0) / 5) };
  });
  R.pick.pass = !!(R.pick.touch && R.pick.nearFlag && !R.pick.mouse);
  ok('seleccion-tolerante', R.pick.pass, R.pick); delete R.pick;
  // 2) transición de cámara: duración acotada y sin cruzar el objetivo (distancia al objetivo siempre > 0)
  const cam = await p.evaluate(async () => {
    const v = atlas.viewer; const k = [...v.S.values()].find(s => s.detail && /biceps|bíceps/i.test(s.key + (v.meta(s.key)?.name || '')))?.key || [...v.S.keys()][0];
    v.focus(k); const t0 = performance.now(); let minD = 1e9;
    await new Promise(r => { const f = () => { minD = Math.min(minD, v.camera.position.distanceTo(v.controls.target)); if (v._anim) requestAnimationFrame(f); else r(); }; f(); });
    return { key: k, msProgramados: v.animMs, msRealesEmulador: Math.round(performance.now() - t0), llegada: +v.camera.position.distanceTo(v._animGoal).toFixed(4), minDist: +minD.toFixed(3) };
  });
  ok('centrado-suave', cam.msProgramados <= 900 && cam.llegada < 0.001 && cam.minDist > 0.05, cam);
  // 3) fundido de sistemas: al terminar, el sistema queda oculto/visible y la opacidad del usuario intacta
  const fade = await p.evaluate(async () => {
    const v = atlas.viewer; const sys = [...v.S.values()].find(s => s.detail)?.sys; v.state.sysOpacity[sys] = 0.6;
    v.setSystem(sys, false); const mid = v.state.sysOn[sys];
    v.setSystem(sys, true); v.setSystem(sys, false); // cambios rápidos
    const until = (f, ms = 8000) => new Promise(r => { const t0 = performance.now(); const g = () => f() || performance.now() - t0 > ms ? r() : setTimeout(g, 50); g(); });
    await until(() => !v._sysFade?.[sys]);
    const off = v.state.sysOn[sys] === false && !v._sysFade?.[sys];
    v.setSystem(sys, true); await until(() => !v._sysFade?.[sys]);
    const on = v.state.sysOn[sys] !== false && v.state.sysOpacity[sys] === 0.6; delete v.state.sysOpacity[sys]; v.applyAll();
    return { sys, midVisible: mid !== false, off, on, applyMs: +(v.applyMs || 0).toFixed(1) };
  });
  ok('fundido-sistemas', fade.off && fade.on, fade);
  // 4) transparencia inteligente: piezas delante de la resaltada más transparentes que el contexto
  const smart = await p.evaluate(async () => {
    const v = atlas.viewer; const k = [...v.S.values()].find(s => s.detail && s.layer >= 2 && s.vis)?.key; v.spotlight(k); v.focus(k);
    await new Promise(r => { const t0 = performance.now(); const f = () => (v._spotOcc && !v._anim) || performance.now() - t0 > 15000 ? r() : setTimeout(f, 100); f(); });
    const occ = v._spotOcc ? [...v._spotOcc] : []; const ops = occ.map(o => v.S.get(o).op); const ctx = [...v.S.values()].filter(s => s.vis && !v._spotOcc?.has(s.key) && !v.state.spotSet.has(s.key) && s.layer > 0).map(s => s.op);
    const r = { key: k, occluders: occ.length, occOpMax: Math.max(0, ...ops), ctxOpMax: Math.max(0, ...ctx) }; v.spotlight(null); return r;
  });
  ok('transparencia-inteligente', smart.occluders > 0 && smart.occOpMax < smart.ctxOpMax, smart);
  // 5) etiquetas: ninguna se superpone a otra
  await p.evaluate(() => { atlas.viewer.state.labels = true; atlas.viewer.view('anterior'); atlas.viewer.dirty(); }); await p.waitForFunction(() => document.querySelectorAll('.lab').length > 0, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(800);
  const lab = await p.evaluate(() => { const L = [...document.querySelectorAll('.lab')].map(e => e.getBoundingClientRect()); let over = 0; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], c = L[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) over++; } const v = atlas.viewer; return { n: L.length, overlaps: over, keys: (v.labelKeys || []).length, cam: v.camera.position.toArray().map(x => +x.toFixed(2)), tg: v.controls.target.toArray().map(x => +x.toFixed(2)), ov: v.overlay.style.display, vis: (v.labelKeys || []).filter(k => v.S.get(k)?.vis).length }; });
  ok('etiquetas-sin-solape', lab.overlaps === 0, lab);
  ok('sin-errores', errs.length === 0, { errs: errs.slice(0, 5) });
  const pass = Object.values(R).every(x => x.pass !== false);
  fs.mkdirSync('test-results', { recursive: true }); fs.writeFileSync(`test-results/explore-${mobile ? 'movil' : 'escritorio'}.json`, JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R)); console.log(pass ? 'PASS' : 'FAIL'); await b.close(); process.exit(pass ? 0 : 1);
})();
