// Pruebas de regresión de la auditoría técnica (navegador emulado: Chromium).
// Uso: node test/audit.cjs [salida.json]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const FILE = 'file://' + path.resolve(__dirname, '../dist/atlas-anatomico-3d-standalone.html');
const results = []; const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail }); console.log((pass ? 'PASA ' : 'FALLA') + ' · ' + name + (detail ? ' — ' + detail : '')); };
const ready = p => p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
const dismiss = p => p.click('#wgo').catch(() => { });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 860 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); await p.route(/fonts\./, r => r.abort());
  await p.goto(FILE);
  // progreso: el denominador no debe depender de que el detalle esté cargado
  await p.waitForFunction(() => window.atlas && atlas.viewer.S.size > 50, null, { timeout: 120000 });
  const uLite = await p.evaluate(() => atlas.studyUniverse().size);
  await ready(p); await dismiss(p);
  const uDet = await p.evaluate(() => atlas.studyUniverse().size);
  ok('Progreso: denominador estable (antes/después del detalle)', uLite === uDet && uDet > 1000, `${uLite} / ${uDet}`);

  // lateralidad: piezas corregidas en el lado correcto (izquierda del paciente = +x)
  const lat = await p.evaluate(() => {
    const out = {}; for (const k of ['fma37389', 'fma37388', 'z_lateral_temporomandibular_ligament_l', 'z_lateral_temporomandibular_ligament_r']) {
      const s = atlas.viewer.S.get(k); if (!s) { out[k] = null; continue; } const bb = s.mesh.geometry.boundingBox; out[k] = { es: atlas.STRUCT[k].es, cx: (bb.min.x + bb.max.x) / 2 };
    } return out; });
  const latOk = Object.values(lat).every(v => v && ((/izquierd/.test(v.es) && v.cx > 0) || (/derech/.test(v.es) && v.cx < 0)));
  ok('Lateralidad: flexor corto del pulgar y ligamento temporomandibular lateral', latOk, Object.values(lat).map(v => v && `${v.es} x=${v.cx.toFixed(3)}`).join(' | '));
  const latAll = await p.evaluate(() => { let bad = []; const OP = /ventricle|atri|coronary|cardiac|marginal|conus|interventricular|hepatic|portal|gastric|lobe|caudate|bronch|heart|cusp|valve|papillary|bile|biliary|gastro-?epiploic|gastro-omental/i;
    for (const [k, s] of atlas.viewer.S) { const t = atlas.STRUCT[k]; if (!t?.detail || !t.side || t.review || OP.test(t.en)) continue; const bb = s.mesh.geometry.boundingBox; const cx = (bb.min.x + bb.max.x) / 2; if (Math.abs(cx) < 0.006) continue; if ((t.side === 'l') !== (cx > 0)) bad.push(t.es); } return bad; });
  ok('Lateralidad: ninguna pieza bilateral invertida en el modelo cargado', latAll.length === 0, latAll.slice(0, 5).join(', '));

  // buscador: «corazón» sigue apareciendo en modo detallado y se selecciona como conjunto
  await p.fill('#q', 'corazon'); await p.waitForTimeout(400);
  const ac = await p.$eval('#ac', e => e.innerText);
  ok('Buscador: «corazón» aparece en modo detallado', /Corazón/.test(ac), ac.split('\n').slice(0, 3).join(' / '));
  await p.evaluate(() => { [...document.querySelectorAll('#ac button')].find(b => /^Corazón/.test(b.innerText))?.click(); });
  await p.waitForTimeout(1500);
  const sel = await p.evaluate(() => ({ k: atlas.S.selected, n: atlas.viewer.state.selSet?.size || 0, card: document.querySelector('#right h2')?.innerText }));
  ok('Selección de un órgano compuesto: todas sus piezas como conjunto', sel.k === 'heart' && sel.n > 10, `${sel.card} · ${sel.n} piezas`);

  // etiquetas: no se proyectan etiquetas de estructuras tapadas por la piel opaca
  await p.evaluate(() => { const v = atlas.viewer; atlas.S.selected = null; v.select(null); v.spotlight(null); v.setPeel(0); v.view('anterior'); v._anim && v._anim(performance.now() + 1e4);
    v.setLabels(true); v.setLabelKeys(['fma7088', 'fma7197', 'liver', 'stomach', 'fma13322', 'skin']); v.dirty(); });
  await p.waitForTimeout(1500);
  const labs = await p.evaluate(() => [...document.querySelectorAll('#labels .lab')].map(b => b.dataset.k));
  ok('Etiquetas: no se muestran etiquetas de órganos ocultos bajo la piel', labs.every(k => k === 'skin'), JSON.stringify(labs));

  // capas y cortes: con un corte sagital y la capa «Piel», el interior es visible en el plano y lo cortado no se puede seleccionar
  await p.evaluate(() => { const v = atlas.viewer; v.setClip('sagital', 0.5); v.setPeel(0); });
  await p.waitForTimeout(800);
  const cut = await p.evaluate(() => { const v = atlas.viewer; const inside = [...v.S.values()].filter(s => s.layer >= 2 && s.vis).length;
    const r = v.renderer.domElement.getBoundingClientRect(); const hit = v.pickAt(r.left + r.width * 0.45, r.top + r.height * 0.45);
    let clippedHit = false; if (hit) clippedHit = v.clipPlane.distanceToPoint(hit.point) < 0; return { inside, hit: hit && hit.key, clippedHit }; });
  ok('Capas + corte: estructuras internas visibles en el plano de corte con la piel puesta', cut.inside > 100, `internas visibles: ${cut.inside}`);
  ok('Capas + corte: la selección no devuelve geometría recortada', !cut.clippedHit, `pieza: ${cut.hit}`);
  await p.evaluate(() => atlas.viewer.setClip(null));

  // triángulos degenerados en las mallas cargadas
  const deg = await p.evaluate(() => { let n = 0; for (const s of atlas.viewer.S.values()) { if (!s.detail) continue; const g = s.mesh.geometry, P = g.attributes.position.array, I = g.index.array;
    for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (a === b || b === c || a === c) { n++; continue; }
      const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2], vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx; if (cx * cx + cy * cy + cz * cz < 4e-20) n++; } } return n; });
  ok('Mallas: sin triángulos degenerados (≤ precisión de cuantización)', deg < 50, `${deg} triángulos de área ~0 tras cuantizar`);

  // latín
  const la = await p.evaluate(() => { let t = 0, w = 0; for (const [k, s] of atlas.viewer.S) { const x = atlas.STRUCT[k]; if (!x?.detail) continue; t++; if (x.la) w++; } return { t, w }; });
  ok('Nombres latinos: cobertura de piezas detalladas', la.w / la.t > 0.6, `${la.w}/${la.t} (${(la.w / la.t * 100).toFixed(0)} %)`);

  // cambio de sexo y vuelta
  await p.click('#sexF'); await p.waitForFunction(() => atlas.viewer.sex === 'female' && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
  const fem = await p.evaluate(() => ({ n: atlas.viewer.S.size, male: [...atlas.viewer.S.keys()].filter(k => /prostat|\btestis|\btestic|penis/i.test(atlas.STRUCT[k]?.en || '')).length }));
  ok('Modelo femenino: carga sin estructuras exclusivamente masculinas', fem.n > 2000 && fem.male === 0, `${fem.n} estructuras; masculinas: ${fem.male}`);
  ok('Sin errores de JavaScript (WebGL)', errs.length === 0, errs.slice(0, 3).join(' | '));
  const env=await p.evaluate(()=>{const gl=atlas.viewer.renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info");return "Chromium (Playwright) · "+gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)});
  await b.close();

  // sin WebGL: el contenido académico sigue disponible
  const b2 = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl'] });
  const p2 = await b2.newPage({ viewport: { width: 1280, height: 860 } }); const e2 = []; p2.on('pageerror', e => e2.push(e.message));
  await p2.goto(FILE); await p2.waitForTimeout(3000); await dismiss(p2);
  const nogl = await p2.evaluate(() => ({ isNull: !!atlas.viewer.isNull, notice: !!document.querySelector('.nogl') }));
  await p2.fill('#q', 'masetero'); await p2.waitForTimeout(400); await p2.keyboard.press('Enter'); await p2.waitForTimeout(600);
  const card2 = await p2.evaluate(() => document.querySelector('#right')?.innerText.slice(0, 200));
  ok('Sin WebGL: aviso visible y fichas accesibles por búsqueda', nogl.isNull && nogl.notice && /masetero/i.test(card2 || ''), (card2 || '').replace(/\n+/g, ' · ').slice(0, 120));
  ok('Sin WebGL: sin errores de JavaScript', e2.length === 0, e2.slice(0, 3).join(' | '));
  await b2.close();
  const out = process.argv[2]; if (out) fs.writeFileSync(out, JSON.stringify({ date: new Date().toISOString(), env, results }, null, 1));
  console.log(`\n${results.filter(r => r.pass).length}/${results.length} pruebas superadas`);
  if(!results.every(r=>r.pass))process.exitCode=1;
})().catch(e => { console.log('ERROR', e.message); process.exit(1); });
