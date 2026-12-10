const { chromium, devices } = require('playwright');
const path = require('path');
const OUT = process.argv[2]; const which = process.argv[3] || 'desktop';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = which === 'mobile' ? await b.newContext({ ...devices['iPhone 13'] }) : await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = [];
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
  p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const url = 'file://' + path.resolve(__dirname, '../dist/atlas-anatomico-3d-standalone.html');
  const t0 = Date.now(); await p.goto(url);
  await p.waitForFunction(() => document.querySelector('#loader')?.hidden, null, { timeout: 120000 });
  console.log('lite loaded in', Date.now() - t0, 'ms');
  await p.waitForFunction(() => window.atlas?.viewer?.quality === 'full' || window.atlas?.S?.light, null, { timeout: 120000 }).catch(() => console.log('full not loaded'));
  console.log('full loaded in', Date.now() - t0, 'ms');
  await p.waitForTimeout(1200);
  const shot = async (n) => { await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${which}-${n}.png` }); };
  await shot('01-inicio');
  // búsqueda
  await p.fill('#q', 'corazon'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await shot('02-corazon');
  if (which === 'desktop') { await p.click('[data-rt=tutor]'); await shot('03-tutor'); }
  // enfermedades
  if (which === 'desktop') await p.click('.navtabs [data-mode=disease]'); else await p.click('#mnav [data-m=disease]');
  await p.waitForTimeout(300); await shot('04-enfermedades');
  await p.click('[data-d=iam]'); await shot('05-iam');
  // estudio
  if (which === 'desktop') await p.click('.navtabs [data-mode=study]'); else await p.click('#mnav [data-m=study]');
  await p.click('[data-st=quiz]'); await p.click('#qgo'); await shot('06-quiz');
  await p.click('[data-st=learn]'); await p.click('[data-tour="sys:cv"]'); await p.click('#tNext'); await p.click('#tNext'); await shot('07-tour');
  await p.click('#tExit');
  // capas / mujer / embarazo
  if (which === 'desktop') await p.click('.navtabs [data-mode=explore]'); else await p.click('#mnav [data-m=layers]');
  await p.click('#sexF'); await p.waitForFunction(() => window.atlas.viewer.sex === 'female' && document.querySelector('#loader').hidden, null, { timeout: 120000 });
  await p.waitForTimeout(2500);
  await shot('08-mujer');
  if (which === 'mobile') { await p.click('#mnav [data-m=layers]'); await p.waitForTimeout(300); }
  await p.evaluate(() => { const c = document.querySelector('#pregOn'); c.checked = true; c.dispatchEvent(new Event('change')); });
  await shot('09-embarazo');
  // corte y explosión
  await p.click('[data-t=cut]').catch(() => {}); await p.click('[data-a=sagital]').catch(() => {}); await shot('10-corte');
  console.log('ERRORS:\n' + (errs.join('\n') || 'none'));
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
