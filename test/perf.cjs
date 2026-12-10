// Perfil de rendimiento (CPU): fases de carga, memoria JS, coste de etiquetas, applyAll, selección y bucle al girar.
const { chromium, devices } = require('playwright'); const path = require('path'); const fs = require('fs');
const mobile = process.argv[2] === 'mobile'; const FILE = process.env.F || 'dist/atlas-anatomico-3d-standalone.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const ctx = await b.newContext(mobile ? { ...devices['iPhone 13'] } : { viewport: { width: 1366, height: 860 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
  await p.addInitScript(() => {
    localStorage.setItem('atlas3d.welcomed', 'true'); localStorage.setItem('atlas3d.hinted', 'true');
    // tareas largas del hilo principal (bloqueos)
    window.__long = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__long.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch { }
  });
  const t0 = Date.now(); await p.goto(/^https?:/.test(FILE) ? FILE : 'file://' + path.resolve(FILE));
  await p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
  const loadMs = Date.now() - t0;
  const r = await p.evaluate(async () => {
    const v = atlas.viewer; const L = window.__long.slice(); const out = { profile: v.profile, longTasks: { n: L.length, max: Math.max(0, ...L), sum: L.reduce((a, x) => a + x, 0), over500: L.filter(x => x > 500).length } };
    let tris = 0, verts = 0, bytes = 0; for (const s of v.S.values()) { const g = s.mesh.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; verts += g.attributes.position.count; for (const a of Object.values(g.attributes)) bytes += a.array.byteLength; if (g.index) bytes += g.index.array.byteLength; }
    out.geo = { tris: Math.round(tris), verts, MB: +(bytes / 1e6).toFixed(1), batches: v.batches ? (v.batches.size ?? Object.keys(v.batches).length) : null };
    const time = (f, n = 5) => { const t = performance.now(); for (let i = 0; i < n; i++) f(); return +((performance.now() - t) / n).toFixed(1); };
    v.state.labels = true; out.drawLabelsMs = time(() => v._drawLabels(), 5);
    out.applyAllMs = time(() => v.applyAll(), 5);
    const c = v.renderer.domElement.getBoundingClientRect(); out.pickMs = time(() => v.pickAt(c.left + c.width / 2, c.top + c.height * 0.4, 16), 5);
    // giro simulado: 40 pasos de órbita, medimos el JS del bucle (sin esperar a la GPU)
    const ts = []; const orig = v.renderer.render.bind(v.renderer); let rj = 0; v.renderer.render = (...a) => { const t = performance.now(); orig(...a); rj += performance.now() - t; };
    v.controls._interacting = true;
    for (let i = 0; i < 40; i++) { const tg = v.controls.target, p = v.camera.position; const a = 0.04; const x = p.x - tg.x, z = p.z - tg.z; p.x = tg.x + x * Math.cos(a) - z * Math.sin(a); p.z = tg.z + x * Math.sin(a) + z * Math.cos(a); v.dirty(); const t = performance.now(); await new Promise(r => requestAnimationFrame(() => r())); ts.push(performance.now() - t); }
    v.controls._interacting = false; v.renderer.render = orig;
    out.raw = ts.map(Math.round); ts.sort((a, b) => a - b); out.rotate = { medianFrameMs: Math.round(ts[20]), p90: Math.round(ts[36]), renderCallMsAvg: Math.round(rj / 40) };
    if (performance.memory) out.jsHeapMB = Math.round(performance.memory.usedJSHeapSize / 1e6);
    return out;
  });
  const m = await cdp.send('Performance.getMetrics'); const M = Object.fromEntries(m.metrics.map(x => [x.name, x.value]));
  r.loadMs = loadMs; r.cdp = { JSHeapUsedMB: Math.round(M.JSHeapUsedSize / 1e6), Nodes: M.Nodes, ScriptDurationS: +M.ScriptDuration.toFixed(1), TaskDurationS: +M.TaskDuration.toFixed(1) }; r.errors = errs;
  fs.mkdirSync('test-results', { recursive: true }); fs.writeFileSync(`test-results/perf-${mobile ? 'movil' : 'escritorio'}${process.env.TAG || ''}.json`, JSON.stringify(r, null, 1));
  console.log(JSON.stringify(r)); await b.close();
})();
