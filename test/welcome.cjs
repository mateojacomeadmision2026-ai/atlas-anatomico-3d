const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const output=process.argv[3]||'test-results';fs.mkdirSync(output,{recursive:true});
  const p=await b.newPage({viewport:{width:1180,height:820},hasTouch:true,deviceScaleFactor:2});
  p.setDefaultTimeout(90000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||'http://localhost:8080/');
  await p.waitForFunction(()=>window.atlas?.viewer.detailLoaded&&!document.querySelector('#status').textContent);
  await p.tap('#wgo');await p.waitForSelector('#wgo',{state:'hidden'});await p.waitForTimeout(800);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  for(const [width,height] of [[1180,820],[393,852]]){
   await p.setViewportSize({width,height});await p.waitForSelector('#hint');
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))));
   const result=await p.evaluate(async()=>{
    const v=atlas.viewer,h=document.querySelector('#hint').getBoundingClientRect();
    const overlap=[...document.querySelectorAll('.lab,#tools')].some(el=>{const r=el.getBoundingClientRect();return h.right>r.left&&h.left<r.right&&h.bottom>r.top&&h.top<r.bottom});
    return {width:innerWidth,n:v.S.size,cache:(await (await caches.open((await caches.keys()).find(k=>k.startsWith('corpus3d:')))).keys()).length,overlap,right:h.right};
   });
   await p.screenshot({path:output+'/inicio-'+width+'.png'});console.log(result);
   assert.equal(result.n,3559);assert.equal(result.cache,9);assert(!result.overlap&&result.right<width*.39);
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
