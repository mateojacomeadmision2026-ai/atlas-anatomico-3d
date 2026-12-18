const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const [file,out,mode]=process.argv.slice(2);
fs.mkdirSync(out,{recursive:true});
(async()=>{
const b=await chromium.launch({args:['--use-gl=angle',...(process.env.ATLAS_MESA ? ['--use-angle=gl','--ignore-gpu-blocklist','--ozone-platform=x11'] : ['--use-angle=swiftshader']),'--enable-unsafe-swiftshader','--enable-precise-memory-info']})
try {
const p=await b.newPage({viewport:{width:1180,height:820},deviceScaleFactor:2,hasTouch:true});
p.setDefaultTimeout(120000);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
await p.addInitScript(()=>{for(let k of ['welcomed','hinted'])localStorage.setItem('atlas3d.'+k,'true');});
const ready=async()=>p.waitForFunction(()=>window.atlas?.viewer.detailLoaded&&!document.querySelector('#status').textContent&&!atlas.viewer._anim)
async function load(warm){
const t=Date.now();await p.goto(file.startsWith('http')?file:'file://'+path.resolve(file));const nav=Date.now()-t;
await p.waitForFunction(()=>window.atlas?.viewer.S.size>50&&document.querySelector('#loader').hidden);
const interactive=Date.now()-t;await ready();return {nav,interactive,complete:Date.now()-t};
}
let cold=await load();console.log(cold)
const wait=async()=>{await p.waitForFunction(()=>!atlas.viewer._anim);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))}
const shot=async name=>{await wait();await p.screenshot({path:out+'/'+name+'.png'});console.log(name)}
if(mode==='bench'){
let warm=await load();await wait();
const results=await p.evaluate(async()=>{
const v=atlas.viewer,gl=v.renderer.getContext(),cv=gl.canvas;
let geo=new Set(),mat=new Set(),systems={},structure=v.S.size;
for(const s of v.S.values()){const g=s.mesh.geometry;geo.add(g.uuid);mat.add(s.mesh.material.uuid);systems[s.sys]=(systems[s.sys]||0)+(g.index?.count||g.attributes.position.count)/3}
const read=()=>({profile:v.profile,canvas:[cv.width,cv.height],css:[cv.clientWidth,cv.clientHeight],dpr:v.renderer.getPixelRatio(),render:{...v.renderer.info.render},memory:{...v.renderer.info.memory},heap:performance.memory?.usedJSHeapSize});
const start=read(),frames=[],js=[],step=()=>new Promise(r=>requestAnimationFrame(r));let t0=await step(),last=t0;
v.controls._interacting=true;let moving;
do{const d=v.camera.position.sub(v.controls.target);d.applyAxisAngle({x:0,y:1,z:0},.035);d.add(v.controls.target);v.dirty();const t=await step();frames.push(t-last);last=t;js.push(v.frameMs);moving=read()}while(last-t0<20000);
v.controls._interacting=false;v.dirty();await step();await step();let end=read();
const stats=a=>{a.sort((a,b)=>a-b);return [0.5,0.95,0.99].map(q=>a[Math.ceil(q*a.length)-1])};
return {structure,geo:geo.size,mat:mat.size,systems,start,moving,end,frames:frames.length,fps:1000*frames.length/(last-t0),ms:stats(frames),js:stats(js)}
});
const report={cold,warm,results,errors};console.log(report);fs.writeFileSync(out+'/metrics.json',JSON.stringify(report,null,2));return;
}
const scene=async i=>p.evaluate(i=>{
const v=atlas.viewer,st=v.state,all=[...v.S.values()].filter(s=>!s.replaced),keys=fn=>all.filter(s=>fn(s,s.center,atlas.STRUCT[s.key])).map(s=>s.key);
v.setClip(null);v.isolate(null);v.setPeel(i===5||i===6?2:1);v.setLabels(i===16);v.view(i===2?'posterior':i===6?'derecha':'anterior');v._anim?.(performance.now()+1500);
let k;
if(i===3)k=keys((s,c)=>s.sys==='mus'&&Math.abs(c.x)<.13&&c.y>1.17&&c.y<1.45);
if(i===4)k=keys((s,c)=>s.sys==='mus'&&c.y>1.53&&c.z>.01);
if(i===5||i===6)k=keys((s,c)=>s.sys==='esq'&&c.y>1.51);
if(i===7)k=keys((s,c,t)=>/spine_|vertebr|sacrum|coccyx/i.test((t?.group||'')+' '+t?.en)&&s.sys==='esq');
if(i===8)k=keys((s,c)=>c.x<-.21&&c.y<.89&&c.y>.65&&s.vis);
if(i===9)k=keys((s,c)=>c.x<0&&c.y<.11&&s.vis);
if(i===10)k=v.members('heart');
if(i===11)k=['brain','cerebellum','brainstem'].flatMap(x=>v.members(x));
if(i===12||i===13)k=keys(s=>i===12?['snc','snp','sna'].includes(s.sys):s.sys==='dig');
if(k?.length){if(i===7||i>=10)v.isolate(k);v.focusKeys(k);v._anim?.(performance.now()+1500);if(i===6){const d=v.camera.position.distanceTo(v.controls.target);v.camera.position.copy(v.controls.target);v.camera.position.x-=d}}
if(i===15)v.setClip('sagital',.5,false);v.dirty();
},i)
const names='anterior posterior torax cara craneo lateral columna mano pie corazon encefalo nervioso digestivo femenino diseccion etiquetas ficha examen claro oscuro completa movimiento reposo'.split(' ');
const snap=i=>shot(String(i).padStart(2,'0')+'-'+names[i-1]);
const click=sel=>p.evaluate(s=>document.querySelector(s).click(),sel);
if(mode==='extended'){
 const warm=await load();await wait();
 const measure=async(name,fn,count=1)=>{
  const ms=[];
  for(let n=0;n<count;n++){const start=Date.now();await fn(n);await wait();ms.push(Date.now()-start)}
  const sorted=ms.slice().sort((a,b)=>a-b);const p=q=>sorted[Math.ceil(q*sorted.length)-1];
  report[name]={ms,p50:p(.5),p95:p(.95),p99:p(.99)};console.log(name,report[name]);
  fs.writeFileSync(out+'/extended.json',JSON.stringify(report,null,2));
 };
 const report={cold,warm,errors};
 await measure('C',async()=>{
  report.orbit=await p.evaluate(async()=>{
   const v=atlas.viewer,frame=()=>new Promise(r=>requestAnimationFrame(r));
   v.controls._interacting=true;
   const start=await frame(),initial=v.camera.position.clone().sub(v.controls.target),ms=[];
   let prev=start,progress=0;
   do{
    progress=Math.min(1,(performance.now()-start)/20000);
    v.camera.position.copy(initial).applyAxisAngle({x:0,y:1,z:0},progress*2*Math.PI).add(v.controls.target);
    v.dirty();const t=await frame();ms.push(t-prev);prev=t;
   }while(progress<1);
   v.controls._interacting=false;v.dirty();await frame();
   return {ms,fps:ms.length*1000/(prev-start)};
  });
 });
 const repeat=Number(process.env.REPEATS||1);
 const act=fn=>p.evaluate(fn);
 await measure('D',()=>act(()=>atlas.viewer.focus('skull')),repeat);
 await measure('E',()=>act(()=>{const v=atlas.viewer;v.focusKeys([...v.S.values()].filter(s=>s.vis&&s.center.x<-.21&&s.center.y<.89&&s.center.y>.65).map(s=>s.key))}),repeat);
 await measure('F',()=>act(()=>{const v=atlas.viewer;const k=v.members('heart');v.isolate(k);v.focusKeys(k)}),repeat);
 await measure('G',()=>act(()=>{const v=atlas.viewer;v.isolate(null);v.view('anterior');v.setSystemOpacity('mus',.4);v.setSystemOpacity('esq',.6)}),repeat);
 await measure('H',async()=>{await act(()=>atlas.viewer.setLabels(false));await wait();await act(()=>atlas.viewer.setLabels(true))},repeat);
 await measure('I',async()=>{await click('#sexF');await p.waitForFunction(()=>atlas.viewer.sex==='female'&&atlas.viewer.S.size===3537);await ready()});
 await measure('J',async()=>{await act(()=>{const v=atlas.viewer;window.prev=v.captureState();v.setClip('sagital',.5,false);v.setPeel(2)});await wait();await act(()=>atlas.viewer.restoreState(window.prev))},repeat);
 await measure('K',async()=>{await p.setViewportSize({width:820,height:1180});await wait();await p.setViewportSize({width:1180,height:820})});
 await measure('L',async()=>{
  const start=Date.now();let steps=0;
  do{
   await p.evaluate(i=>{const v=atlas.viewer;v.setPeel([1,2,2.85][i%3]);v.view(i%2?'anterior':'posterior')},steps++);
   await wait();
  }while(Date.now()-start<60000);
  report.steps=steps;
 });
 if(errors.length)process.exitCode=1;
 return;
}
if(mode==='switch'){
 for(let i of [15,16]){await scene(i);await snap(i)}
 await p.addInitScript(()=>localStorage.setItem('atlas3d.sex',JSON.stringify('female')));await load();await p.waitForFunction(()=>atlas.viewer.sex==='female'&&atlas.viewer.S.size===3537);await scene(14);await snap(14);return;
}
if(mode==='full'){
 await p.locator('[data-t=fullscreen]').click();await p.waitForFunction(()=>!!document.fullscreenElement);await snap(21);return;
}
if(mode==='refresh'){
 await scene(16);await snap(16);await p.evaluate(()=>atlas.select('heart'));await snap(17);
 await load();
}
if(!['sizes','refresh'].includes(mode)){
for(let i=mode==='repair'?14:1;i<=13;i++){await scene(i);await snap(i)}
await click('#sexF');await p.waitForFunction(()=>atlas.viewer.sex==='female'&&atlas.viewer.S.size>3000);await ready();await scene(14);await snap(14);
await click('#sexM');await p.waitForFunction(()=>atlas.viewer.sex==='male'&&atlas.viewer.S.size>3000);await ready();
for(let i of [15,16]){await scene(i);await snap(i)}
await p.evaluate(()=>atlas.select('heart'));await snap(17);
await click('[data-t=reset]');await click('[data-mode=study]');await click('[data-st=quiz]');await p.evaluate(()=>document.querySelector('#qnolab').checked=true);await click('#qgo');await snap(18);await load();await click('#themeBtn');await snap(19);await click('#themeBtn');await snap(20);
await p.locator('[data-t=fullscreen]').click();await p.waitForFunction(()=>!!document.fullscreenElement);await snap(21);await p.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen()});
await p.evaluate(()=>{const v=atlas.viewer;v.controls._interacting=true;v.camera.position.x=1;v.dirty()});await snap(22);await p.evaluate(()=>{const v=atlas.viewer;v.controls._interacting=false;v.dirty()});await snap(23)
}
if(mode==='repair')return;for(let [width,height] of [[1180,820],[820,1180],[1024,768],[768,1024],[393,852],[390,844],[1366,768],[1440,900],[1920,1080]]){
await p.setViewportSize({width,height});await scene(16);await shot('vp-'+width);console.log(await p.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,labels:document.querySelectorAll('.lab').length,
 clashes:[...document.querySelectorAll('.lab')].filter(l=>{const a=l.getBoundingClientRect();return [...document.querySelectorAll('.lab,#zoomRail,#orientation,#layerbar,#tools')].some(o=>{const b=o.getBoundingClientRect();return o!==l&&a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom})}).length,
 toolbar:document.querySelector('#tools').scrollWidth-document.querySelector('#tools').clientWidth})))}
console.log(errors);if(errors.length)process.exitCode=1
}finally{await b.close()}
})()
