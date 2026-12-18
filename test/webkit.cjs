const {webkit}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const out=process.argv[3]||'test-results/webkit';fs.mkdirSync(out,{recursive:true});
 const b=await webkit.launch({executablePath:webkit.executablePath()});
 const result={webkit:b.version(),errors:[],console:[]};
 try{
  const p=await b.newPage({viewport:{width:393,height:852},hasTouch:true,deviceScaleFactor:3});
  p.setDefaultTimeout(180000);
  p.on('pageerror',e=>result.errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')result.console.push(m.text().replace(/blob:[^ ]+/g,'blob').slice(0,200))});
  await p.addInitScript(()=>{for(const k of ['welcomed','hinted'])localStorage.setItem('atlas3d.'+k,'true')});
  const t=Date.now();await p.goto('file://'+path.resolve(process.argv[2]+'/atlas-anatomico-3d-standalone.html'));
  await p.waitForFunction(()=>window.atlas?.viewer.detailLoaded&&!document.querySelector('#status').textContent);
  result.ms=Date.now()-t;
  result.model=await p.evaluate(()=>{const v=atlas.viewer;return {count:v.S.size,width:v.renderer.domElement.width,profile:v.profile,decoder:v.decoderMode}});
  assert.equal(result.model.count,3559);
  await p.waitForTimeout(2000);await p.screenshot({path:out+'/webkit.png'});
  await p.tap('#aboutBtn');await p.waitForSelector('#gfxSeg');await p.waitForTimeout(1200);
  result.settings=await p.evaluate(()=>({height:atlas.viewer.renderer.domElement.clientHeight,overflow:document.documentElement.scrollWidth-innerWidth,diagnostic:!!document.querySelector('#diagnostic')}));
  await p.screenshot({path:out+'/ajustes.png'});
  assert.equal(result.settings.overflow,0);assert.deepEqual(result.errors,[]);
  console.log(result);
 }finally{
  fs.writeFileSync(out+'/webkit.json',JSON.stringify(result,null,2));await b.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
