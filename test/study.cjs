// Pruebas de fichas, búsqueda avanzada, cuaderno, copias de seguridad, Anki, exámenes y progreso (Chromium emulado).
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const FILE = 'file://' + path.resolve(__dirname, '../dist/atlas-anatomico-3d-standalone.html');
const OUT = path.resolve(process.argv[2] || path.resolve(__dirname, '../test-shots')); fs.mkdirSync(OUT, { recursive: true });
const results = []; const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail }); console.log((pass ? 'PASA ' : 'FALLA') + ' · ' + name + (detail ? ' — ' + detail : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1366, height: 860 }, acceptDownloads: true }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept(d.type() === 'prompt' ? 'Examen parcial' : undefined));
  await p.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); localStorage.setItem('atlas3d.hinted', 'true'); localStorage.setItem('atlas3d.fichaOpen', 'true'); });
  await p.goto(FILE); await p.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
  const ac = async q => { await p.fill('#q', q); await p.waitForTimeout(350); return p.$eval('#ac', e => e.innerText); };
  const a1 = await ac('trompa de eustaquio'); ok('Búsqueda por sinónimo (epónimo)', /Trompa auditiva/.test(a1), a1.split('\n')[1]);
  const a2 = await ac('eleva mandibula'); ok('Búsqueda por función', /masetero|temporal|pterigoideo/i.test(a2), a2.split('\n').slice(1, 3).join(' / '));
  const a3 = await ac('auditiva tracto'); // sin resultados razonables: no debe fallar
  ok('Búsqueda sin coincidencias no produce errores', errs.length === 0);
  await p.fill('#q', 'masetero'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
  const card = await p.evaluate(() => { const r = document.querySelector('#right'); return { rows: [...r.querySelectorAll('details.ficha .hyr span')].map(x => x.textContent), pend: r.querySelectorAll('details.ficha .pend').length, prov: r.querySelector('details.ficha .sec p')?.textContent || '', id: [...r.querySelectorAll('details.ficha .hyr')].find(x => /Identificador/.test(x.textContent))?.textContent }; });
  ok('Ficha universitaria: campos completos con estado «pendiente» explícito', card.rows.length >= 18 && card.pend > 0 && /Z-Anatomy/.test(card.prov), `${card.rows.length} campos · ${card.pend} pendientes · ${card.id}`);
  await p.screenshot({ path: `${OUT}/d-ficha.png`, timeout: 240000 });
  // cuaderno
  await p.fill('#nbNote', 'Mi nota de prueba: eleva la mandíbula.'); await p.click('#nbFav'); await p.waitForTimeout(300); await p.click('#nbList'); await p.waitForTimeout(300);
  await p.click('#nbShot'); await p.waitForSelector('#annot canvas', { timeout: 60000 }); await p.click('#anSave'); await p.waitForTimeout(800);
  const nb = await p.evaluate(async () => ({ notes: JSON.parse(localStorage.getItem('atlas3d.notes') || '{}'), favs: JSON.parse(localStorage.getItem('atlas3d.favs') || '[]'), lists: JSON.parse(localStorage.getItem('atlas3d.lists') || '{}'),
    shots: await new Promise(r => { const q = indexedDB.open('atlas3d', 1); q.onsuccess = () => { const g = q.result.transaction('shots').objectStore('shots').count(); g.onsuccess = () => r(g.result); }; }) }));
  ok('Cuaderno: nota, favorito, lista y captura anotada guardados', Object.keys(nb.notes).length === 1 && nb.favs.length === 1 && nb.lists['Examen parcial']?.length === 1 && nb.shots >= 1, JSON.stringify({ notas: Object.keys(nb.notes).length, favs: nb.favs.length, listas: Object.keys(nb.lists), capturas: nb.shots }));
  // examen sin etiquetas → historial, etiquetas restauradas, progreso
  await p.evaluate(() => { atlas.S.mode = 'study'; });
  await p.click('.navtabs [data-mode=study]'); await p.click('[data-st=quiz]'); await p.click('#qt [data-v=fn]'); await p.check('#qnolab'); await p.click('#qn [data-v="5"]'); await p.click('#qgo');
  const labOff = await p.evaluate(() => atlas.viewer.state.labels);
  for (let i = 0; i < 12; i++) { const o = await p.$('[data-o]'); if (o) await o.click(); const nx = await p.$('#qnext'); if (nx) await nx.click(); await p.waitForTimeout(100); }
  const ex = await p.evaluate(() => ({ exams: JSON.parse(localStorage.getItem('atlas3d.exams') || '[]'), labels: atlas.viewer.state.labels }));
  ok('Examen en modo sin etiquetas: se registra en el historial y restaura las etiquetas', labOff === false && ex.exams.length === 1 && ex.exams[0].nolabels && ex.labels === true, JSON.stringify(ex.exams[0]));
  await p.click('[data-st=progress]'); await p.waitForTimeout(400);
  const pr = await p.evaluate(() => [...document.querySelectorAll('.stat4 div')].map(d => d.innerText.replace('\n', ' ')));
  ok('Progreso: distingue dominadas, practicadas, solo vistas y pendientes', pr.length === 4 && /Practicadas/.test(pr[1]) && parseInt(pr[2]) >= 1, pr.join(' | '));
  // copia de seguridad: exportar, validar, rechazar archivo malicioso
  await p.click('[data-st=notes]'); await p.waitForSelector('#bkExp');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#bkExp')]); const bkPath = path.join(OUT, 'copia.json'); await dl.saveAs(bkPath);
  const bk = JSON.parse(fs.readFileSync(bkPath, 'utf8'));
  ok('Copia de seguridad exportada con progreso, notas y capturas', bk.app === 'atlas-anatomico-3d' && bk.data.notes && bk.shots.length >= 1, `${(fs.statSync(bkPath).size / 1024).toFixed(0)} KB · claves: ${Object.keys(bk.data).join(', ')}`);
  const bad = path.join(OUT, 'malicioso.json'); fs.writeFileSync(bad, JSON.stringify({ app: 'atlas-anatomico-3d', format: 1, data: { evil: '<script>', prog: 'x' }, shots: [{ id: 1, img: 'javascript:alert(1)' }] }));
  await p.setInputFiles('#bkImp', bad); await p.waitForTimeout(500);
  const rej = await p.$eval('#bkMsg', e => e.innerText);
  ok('Importación: rechaza archivos no válidos o manipulados', /No se importó/.test(rej), rej.slice(0, 140));
  // importar la copia válida en un navegador limpio
  const ctx2 = await b.newContext(); const p2 = await ctx2.newPage(); p2.on('dialog', d => d.accept());
  await p2.addInitScript(() => { localStorage.setItem('atlas3d.welcomed', 'true'); });
  await p2.goto(FILE); await p2.waitForFunction(() => window.atlas && atlas.viewer.detailLoaded && !document.querySelector('#status').textContent, null, { timeout: 300000 });
  await p2.click('.navtabs [data-mode=study]'); await p2.click('[data-st=notes]'); await p2.waitForSelector('#bkImp', { state: 'attached' });
  const reloaded=p2.waitForEvent('load',{timeout:90000});await p2.setInputFiles('#bkImp', bkPath);await reloaded;
  await p2.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('atlas3d.notes') || '{}')).length > 0, null, { timeout: 30000 });
  const restored = await p2.evaluate(() => ({ msg: document.querySelector('#bkMsg')?.innerText, notes: Object.keys(JSON.parse(localStorage.getItem('atlas3d.notes') || '{}')).length, exams: JSON.parse(localStorage.getItem('atlas3d.exams') || '[]').length }));
  ok('Importación: restaura la copia en otro navegador', restored.notes === 1 && restored.exams === 1, JSON.stringify(restored));
  await ctx2.close();
  // exportación Anki
  const [dl2] = await Promise.all([p.waitForEvent('download'), p.click('#exAnki')]); const csvPath = path.join(OUT, 'anki.csv'); await dl2.saveAs(csvPath);
  const csv = fs.readFileSync(csvPath, 'utf8');
  ok('Exportación de flashcards compatible con Anki', csv.startsWith('#separator:Semicolon') && csv.split('\n').length >= 5 && /masetero/i.test(csv), csv.split('\n')[3]?.slice(0, 100));
  ok('Sin errores de JavaScript', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
  fs.writeFileSync(path.join(OUT, 'results-study.json'), JSON.stringify(results, null, 1));
  console.log(`\n${results.filter(r => r.pass).length}/${results.length} pruebas superadas`);
  if(!results.every(r=>r.pass))process.exitCode=1;
})().catch(e => { console.log('ERROR', e.message); process.exit(1); });
