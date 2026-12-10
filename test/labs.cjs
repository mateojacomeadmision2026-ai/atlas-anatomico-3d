// Pruebas del Laboratorio (fase 6): fisiología, topografía y embriología (Chromium emulado con SwiftShader, sin GPU).
const { chromium, devices } = require('playwright'); const path = require('path'); const fs = require('fs');
const FILE = 'file://' + path.resolve(__dirname, '../dist/atlas-anatomico-3d-standalone.html');
const OUT = path.resolve(process.argv[2] || path.resolve(__dirname, '../test-shots')); fs.mkdirSync(OUT, { recursive: true });
const MOBILE = process.argv[3] === 'mobile';
const results = []; const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail }); console.log((pass ? 'PASA ' : 'FALLA') + ' · ' + name + (detail ? ' — ' + detail : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext(MOBILE ? { ...devices['iPhone 13'] } : { viewport: { width: 1366, height: 860 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); localStorage.setItem('atlas3d.hinted', 'true'); });
  await p.goto(FILE); await p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
  const sfx = MOBILE ? '-movil' : '';
  const before = await p.evaluate(() => JSON.stringify(atlas.viewer.captureState()));
  if (MOBILE) await p.click('#mnav [data-m=labs]'); else await p.click('.navtabs [data-mode=labs]');
  await p.waitForSelector('[data-p=ciclo]');
  const n = await p.$$eval('[data-p]', x => x.length); ok('Laboratorio: lista de procesos fisiológicos', n >= 10, `${n} procesos`);
  // ciclo cardíaco
  await p.click('[data-p=ciclo]'); await p.waitForSelector('#labSvg svg'); await p.waitForTimeout(600);
  const cc = await p.evaluate(() => { const st = atlas.viewer.state; const iso = st.isolate ? [...st.isolate] : []; return { iso: iso.length, en: iso.slice(0, 400).map(k => atlas.STRUCT[k]?.en || '').filter(e => /ventricle|atrium|valve|cusp/i.test(e)).length, painted: Object.keys(st.color).length, badge: document.querySelector('#lbody .lab-badge')?.textContent || '' }; });
  ok('Ciclo cardíaco: aísla piezas reales del corazón y las colorea por fase', cc.iso > 5 && cc.en > 3 && cc.painted > 0 && /Esquema educativo/.test(cc.badge), JSON.stringify(cc));
  // paso a paso: siguiente paso cambia el texto y pausa
  const t1 = await p.$eval('#labStep b', e => e.textContent);
  await p.click('#labNext'); await p.waitForTimeout(250); const t2 = await p.$eval('#labStep b', e => e.textContent);
  await p.click('#labNext'); await p.waitForTimeout(250); const t3 = await p.$eval('#labStep b', e => e.textContent);
  const playTxt = await p.$eval('#labPlay', e => e.textContent);
  ok('Controles: paso siguiente cambia la fase y pausa la reproducción', t1 !== t2 && t2 !== t3 && playTxt === 'Reproducir', `${t1} → ${t2} → ${t3}`);
  // valvulas: en eyección la aórtica debe estar verde (abierta) y la mitral roja (cerrada)
  await p.click('#labSteps [data-i="2"]'); await p.waitForTimeout(300);
  const val = await p.evaluate(() => { const st = atlas.viewer.state; const col = re => [...new Set(Object.keys(st.color).filter(k => re.test(atlas.STRUCT[k]?.en || '')).map(k => st.color[k]))]; return { aortic: col(/aortic valve/i), mitral: col(/mitral/i) }; });
  ok('Eyección: válvula aórtica abierta (verde) y mitral cerrada (rojo)', val.aortic.includes('#30d158') && val.mitral.includes('#ff453a'), JSON.stringify(val));
  await p.screenshot({ path: `${OUT}/lab-ciclo${sfx}.png`, timeout: 240000 });
  // velocidad y reproducción
  await p.selectOption('#labSpeed', '2'); await p.click('#labPlay'); await p.waitForTimeout(900);
  const sc1 = await p.$eval('#labScrub', e => +e.value); await p.waitForTimeout(500); const sc2 = await p.$eval('#labScrub', e => +e.value);
  ok('Reproducción animada avanza el cursor del ciclo', sc1 !== sc2, `${sc1.toFixed(3)} → ${sc2.toFixed(3)}`);
  // ventilación: los pulmones cambian de escala
  await p.click('#labBack'); await p.click('[data-p=ventilacion]'); await p.waitForTimeout(1200);
  const v = await p.evaluate(async () => { const ks = [...atlas.viewer.state.isolate].filter(k => /lung|lobe/i.test(atlas.STRUCT[k]?.en || '')); const sc = () => atlas.viewer.S.get(ks[0]).mesh.scale.y; const a = sc(); let b = a; for (let i = 0; i < 12 && Math.abs(b - a) < 1e-4; i++) { await new Promise(r => setTimeout(r, 400)); b = sc(); } return { n: ks.length, a, b }; });
  ok('Ventilación: los pulmones reales se animan (escala esquemática)', v.n > 0 && Math.abs(v.a - v.b) > 1e-4, JSON.stringify(v));
  await p.screenshot({ path: `${OUT}/lab-ventilacion${sfx}.png`, timeout: 240000 });
  // el resto de procesos abre sin errores y encuentra piezas
  const proc = [];
  for (const id of ['conduccion', 'circulacion', 'gases', 'reflejo', 'potencial', 'rinon', 'glucemia', 'peristalsis']) {
    await p.click('#labBack'); await p.click(`[data-p=${id}]`); await p.waitForTimeout(350);
    proc.push(id + ':' + await p.evaluate(() => atlas.viewer.state.isolate ? atlas.viewer.state.isolate.size : 0));
  }
  ok('Los demás procesos se abren y resaltan estructuras del modelo', proc.every(x => +x.split(':')[1] > 0) && errs.length === 0, proc.join(' '));
  // al salir se restaura el estado anterior
  await p.click('#labBack'); await p.waitForTimeout(300);
  const after = await p.evaluate(() => { const v = atlas.viewer; const s = v.S.get([...v.S.keys()].find(k => /lung/i.test(atlas.STRUCT[k]?.en || ''))); return { st: JSON.stringify(v.captureState()), scale: s.mesh.scale.y }; });
  const strip = s => { const o = JSON.parse(s); delete o.cam; return JSON.stringify(o); };
  ok('Al salir del proceso se restaura la escena (sin colores ni escalas residuales)', strip(after.st) === strip(before) && after.scale === 1);
  // topografía
  await p.click('[data-sec=topo]'); await p.click('[data-o=regiones]'); await p.waitForTimeout(900);
  const topo = await p.evaluate(() => ({ helpers: atlas.viewer.helperGroup?.children.length || 0, rows: [...document.querySelectorAll('#topoOut .hyr')].map(r => r.querySelector('span').textContent + ': ' + r.querySelector('p').textContent) }));
  const hd = topo.rows.find(r => /Hipocondrio derecho/.test(r)) || ''; const fid = topo.rows.find(r => /Fosa ilíaca derecha/.test(r)) || '';
  ok('9 regiones abdominales calculadas: hígado en hipocondrio derecho', topo.helpers >= 13 && /[Hh]ígado|hepát/.test(hd), `${topo.helpers} superposiciones · ${hd.slice(0, 120)}`);
  ok('Fosa ilíaca derecha contiene apéndice o colon ascendente', /[Cc]iego|[Aa]péndice|[Cc]olon ascendente/.test(fid), fid.slice(0, 140));
  await p.screenshot({ path: `${OUT}/lab-regiones${sfx}.png`, timeout: 240000 });
  await p.click('[data-o=planos]'); await p.waitForTimeout(500);
  ok('Planos anatómicos superpuestos', await p.evaluate(() => atlas.viewer.helperGroup.children.filter(c => c.isMesh).length === 3));
  // relaciones espaciales: la respuesta correcta coincide con la geometría
  await p.click('[data-o=rel]'); await p.waitForSelector('#topoOut [data-a]');
  const rq = await p.evaluate(() => { const q = document.querySelector('#topoOut .q').textContent; return q; });
  await p.click('#topoOut [data-a]'); await p.waitForTimeout(200);
  const fb = await p.$eval('#relFb', e => e.innerText);
  ok('Pregunta de relación espacial generada y corregida', /Correcto|Incorrecto/.test(fb), rq.slice(0, 110));
  // embriología
  await p.click('[data-sec=embrio]'); await p.waitForTimeout(300);
  const emb = await p.evaluate(() => ({ n: document.querySelectorAll('.emb details').length, badge: document.querySelector('#lbody .lab-badge')?.textContent }));
  ok('Embriología: cronología por semanas con aviso de esquema', emb.n >= 8 && /Esquemas educativos/.test(emb.badge), JSON.stringify(emb));
  await p.$$eval('.emb details', d => d.forEach(x => x.open = true)); await p.screenshot({ path: `${OUT}/lab-embrio${sfx}.png`, timeout: 240000 });
  await p.click('#embPreg'); await p.waitForFunction(() => atlas.viewer.sex === 'female' && atlas.viewer.state.pregnancy.on, null, { timeout: 120000 }).catch(() => {});
  const pg = await p.evaluate(() => ({ sex: atlas.viewer.sex, preg: atlas.viewer.state.pregnancy.on, mode: atlas.S.mode }));
  ok('Enlace al modelo de embarazo (cambia a modelo femenino)', pg.sex === 'female' && pg.preg && pg.mode === 'explore', JSON.stringify(pg));
  ok('Sin errores de JavaScript', errs.length === 0, errs.slice(0, 3).join(' | '));
  fs.writeFileSync(`${OUT}/results-labs${sfx}.json`, JSON.stringify(results, null, 1));
  console.log(`${results.filter(r => r.pass).length}/${results.length}`);
  await b.close(); process.exit(results.every(r => r.pass) ? 0 : 1);
})();
