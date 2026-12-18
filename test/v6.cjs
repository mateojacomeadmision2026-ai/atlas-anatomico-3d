// Pruebas en una subruta y un perfil temporal. Nunca se usan las bases de un usuario.
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),assert=require('node:assert/strict');
const out=process.argv[2]||'test-results',stress=process.argv.includes('--stress');
fs.mkdirSync(out,{recursive:true});
let disconnected=false;const server=http.createServer((req,res)=>{
 if(disconnected){res.writeHead(503);return res.end()}
 const file=req.url.split('?')[0].replace(/^\/atlas\//,'')||'index.html';
 if(!/^(packs\/)?[\w.-]+$/.test(file)||!fs.existsSync('dist/pwa/'+file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':'application/octet-stream');
 fs.createReadStream('dist/pwa/'+file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info']});
 const report={modelos:[],errores:[]};
 try{
 const p=await b.newPage({viewport:{width:820,height:700},deviceScaleFactor:1.5,hasTouch:true,reducedMotion:'reduce'});
 p.setDefaultTimeout(180000);p.on('pageerror',e=>report.errores.push(e.message));
 await p.addInitScript(()=>{for(const k of ['welcomed','hinted'])localStorage.setItem('atlas3d.'+k,'true')});
 const wait=()=>p.waitForFunction(()=>window.atlas?.viewer.detailLoaded&&!document.querySelector('#status').textContent&&!atlas.viewer._anim);
 const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))));
 const click=sel=>p.evaluate(sel=>document.querySelector(sel).click(),sel);
 const sample=async()=>{await wait();await settle();const d=await p.evaluate(()=>{const v=atlas.viewer;return {sex:v.sex,n:v.S.size,detalle:[...v.S.values()].filter(s=>s.detail).length,...v.renderer.info.memory,bytesJS:performance.memory?.usedJSHeapSize,lod:v.lodActiveCount,decoder:v.decoderMode,ms:v.loadTimes.total}});console.log(d);report.modelos.push(d);assert.equal(d.n,d.sex==='male'?3559:3537);assert.equal(d.detalle,d.sex==='male'?3368:3337);return d};
 await p.goto('http://127.0.0.1:'+server.address().port+'/atlas/');await sample();
 await p.waitForFunction(()=>navigator.serviceWorker.controller!=null);
 await p.evaluate(()=>caches.open('vecino'));
 disconnected=true;await p.context().setOffline(true);
 await p.evaluate(()=>{for(let i=0;i<20;i++)document.querySelector(i%2?'#sexM':'#sexF').click()});
 assert.equal((await sample()).sex,'male');report.rafaga=20;
 for(let i=0;i<(stress?20:2);i++){
  await click(i%2?'#sexM':'#sexF');
  assert.equal((await sample()).sex,i%2?'male':'female');
 }
 report.cambios=report.modelos.length-2;
 await p.evaluate(()=>{
  const v=atlas.viewer,snap=v.captureState(),items=[...v.S.values()].filter(s=>s.vis&&s.detail).map(s=>s.key);
  v.instant=true;
  for(let i=0;i<50;i++)v.select(items[i]);
  v.select(null);
  for(let i=0;i<20;i++){v.isolate([items[i]]);v.setHidden(items[i],true);if(v.S.get(items[i]).vis)throw Error('Ocultación en aislamiento');v.setHidden(items[i],false);v.isolate(null)}
  for(let i=0;i<30;i++)v.setSystem('mus',!!(i%2));
  v.instant=false;v.restoreState(snap);
  for(let i=0;i<6;i++)for(let sel of ['#aboutBtn','#rclose','[data-mode=labs]','[data-mode=explore]'])document.querySelector(sel).click();
  document.querySelector('[data-t=reset]').click();
 });report.acciones={selecciones:50,aislamientos:20,sistemas:30,paneles:6,laboratorio:6};
 for(const [width,height] of [[393,852],[852,393],[820,700]]){
  await p.setViewportSize({width,height});await settle();
  assert(await p.evaluate(()=>{const v=atlas.viewer,c=v.renderer.domElement;return Math.abs(c.width-c.clientWidth*v.renderer.getPixelRatio())<2&&document.documentElement.scrollWidth===innerWidth}));
 }
 const point=await p.evaluate(()=>{
  const v=atlas.viewer,r=v.renderer.domElement.getBoundingClientRect();
  for(let y=.25;y<.72;y+=.04)for(let dx of [0,-12,12,-28,28]){
   const x=Math.round(r.x+r.width/2+dx),cy=Math.round(r.y+r.height*y),hit=v._pick1(x,cy);
   if(hit&&document.elementFromPoint(x,cy)===v.renderer.domElement)return {x,y:cy,key:hit.key}
  }
 });
 assert(point);await p.touchscreen.tap(point.x,point.y);await p.waitForFunction(()=>!!atlas.viewer.state.selected);
 report.toque=await p.evaluate(()=>({key:atlas.viewer.state.selected,raycastMS:atlas.viewer.lastPickMs}));
 assert.equal(report.toque.key,point.key);
 await click('[data-t=reset]');await wait();await settle();
 report.contexto=await p.evaluate(()=>{const v=atlas.viewer;window.ext=v.renderer.getContext().getExtension('WEBGL_lose_context');ext?.loseContext();return !!ext});
 if(report.contexto){
  await p.waitForFunction(()=>atlas.viewer.contextLost);await p.waitForTimeout(500);
  await p.evaluate(()=>ext.restoreContext());await p.waitForFunction(()=>!atlas.viewer.contextLost&&atlas.viewer.renderer.info.render.calls>0);await settle();
 }
 const frame=()=>p.evaluate(()=>atlas.viewer.renderer.info.render.frame);
 const idle=await frame();await p.waitForTimeout(1300);report.reposo=(await frame())-idle;assert.equal(report.reposo,0);
 await click('#aboutBtn');await click('#diagnostic summary');await click('#monitorOn');await settle();
 report.altoPanel=await p.evaluate(()=>atlas.viewer.renderer.domElement.clientHeight);
 assert(report.altoPanel>=200);
 await click('#runBench');await p.waitForSelector('#benchDialog button');await click('#benchDialog button');
 await p.waitForFunction(()=>!atlas.viewer.bench);await click('#runBench');
 await p.waitForFunction(()=>atlas.viewer.lastBench&&!atlas.viewer.bench);
 const [dl]=await Promise.all([p.waitForEvent('download'),click('#saveReport')]);await dl.saveAs(out+'/monitor.json');report.escenarios=Object.keys(JSON.parse(fs.readFileSync(out+'/monitor.json')).prueba.escenarios);
 report.visor=JSON.parse(fs.readFileSync(out+'/monitor.json')).prueba.visor;
 assert(report.visor.css[1]>report.altoPanel&&report.visor.css[1]>=400);
 assert(report.escenarios.length>=7);await click('#rclose');
 report.corrupto=await p.evaluate(async()=>{
  const name=(await caches.keys()).find(k=>k.startsWith('corpus3d:'));
  const cache=await caches.open(name),url='packs/male-lite.bin';await cache.put(url,new Response('averiado'));
  return (await fetch(url)).status;
 });
 assert.equal(report.corrupto,503);
 await p.reload();await p.waitForSelector('#retryPack');
 disconnected=false;await p.context().setOffline(false);await p.evaluate(()=>{window.Worker=undefined});await click('#retryPack');
 assert.equal((await sample()).decoder,'Principal');report.recuperado=true;
 assert(await p.evaluate(()=>caches.has('vecino')));assert.deepEqual(report.errores,[]);
 console.log('Pruebas v6 superadas');report.ok=true;
 }finally{fs.writeFileSync(out+'/v6.json',JSON.stringify(report,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
