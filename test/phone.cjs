const {chromium,devices}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const out=process.argv[2]||'test-results';fs.mkdirSync(out,{recursive:true});
  const p=await b.newPage({...devices['iPhone 13']});p.setDefaultTimeout(150000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{for(const k of ['welcomed','hinted'])localStorage.setItem('atlas3d.'+k,'true')});
  await p.goto('file://'+path.resolve('dist/atlas-anatomico-3d-standalone.html'));
  const settle=async()=>{await p.waitForFunction(()=>window.atlas?.viewer.detailLoaded&&!document.querySelector('#status').textContent&&!atlas.viewer._anim);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))};
  await settle();await p.tap('#mnav [data-m=study]');await p.tap('[data-st=quiz]');await p.tap('#qt [data-v=det]');
  assert(await p.isChecked('#qnolab'));await p.tap('#qgo');await settle();
  assert(await p.evaluate(()=>atlas.viewer.exam&&!atlas.viewer.state.labels&&!document.querySelector('#labels').getBoundingClientRect().height));
  await p.screenshot({path:out+'/examen-movil.png'});
  await p.tap('#mnav [data-m=disease]');await p.tap('[data-d=iam]');await settle();
  await p.waitForFunction(()=>document.querySelectorAll('.lab span').length>0);
  const sizes=await p.evaluate(()=>[...document.querySelectorAll('.lab span')].map(e=>({lines:Math.round(e.offsetHeight/parseFloat(getComputedStyle(e).lineHeight)),name:e.parentElement.getAttribute('aria-label')})));
  console.log(sizes);assert(sizes.every(e=>e.lines<=2&&e.name));
  await p.screenshot({path:out+'/clinica-movil.png'});assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
