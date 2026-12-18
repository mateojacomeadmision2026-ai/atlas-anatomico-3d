const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1180,height:820},hasTouch:true,deviceScaleFactor:1.5});
  page.setDefaultTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{for(const k of ['welcomed','hinted'])localStorage.setItem('atlas3d.'+k,'true')});
  await page.goto('file://'+path.resolve('dist/atlas-anatomico-3d-standalone.html'));
  await page.waitForFunction(()=>window.atlas?.viewer.detailLoaded&&!document.querySelector('#status').textContent);
  const stats=await page.evaluate(()=>{
   const v=atlas.viewer,click=s=>document.querySelector(s).click(),stats={};
   click('[data-t=catalog]');
   const f=document.querySelector('#cfside');f.value='l';f.dispatchEvent(new Event('change'));
   click('#catalog [data-r=mano]');
   const keys=[...v.state.region];
   stats.izquierda=keys.length&&keys.every(k=>atlas.STRUCT[k].side==='l');
   stats.mano=keys.length;click('[data-t=reset]');
   const k=[...v.S.keys()].find(k=>/deep_part_of_masseter_r/.test(k));atlas.select(k);
   const bilateral=[...document.querySelectorAll('#right .actions button')].find(b=>b.textContent==='Ambos lados');
   bilateral?.click();stats.par=[...v.state.multi].map(k=>atlas.STRUCT[k].side).sort();
   click('[data-t=reset]');click('[data-mode=study]');click('[data-st=quiz]');
   stats.sinEtiquetas=document.querySelector('#qnolab').checked;
   click('#qt [data-v=inverse]');click('#qn [data-v="5"]');click('#qgo');
   stats.inversa=[];
   for(let i=0;i<5;i++){
    const c=atlas.S.quiz.cur;
    stats.inversa.push(v.exam&&!v.state.labels&&v.state.selected===c.ans&&!atlas.STRUCT[c.ans].review);
    [...document.querySelectorAll('[data-o]')].find(b=>b.dataset.o===c.ans).click();click('#qnext');
   }
   stats.puntuacion=atlas.S.quiz.score;stats.resultado=!![...document.querySelectorAll('#sbody h4')].find(h=>h.textContent==='Resultados por sistema'&&h.offsetHeight>0&&h.parentElement.querySelector('p'));
   click('#qnew');click('#qt [data-v=dissect]');click('#qgo');
   const c=atlas.S.quiz.cur,other=[...v.S.keys()].find(k=>k!==c.ans&&v.S.get(k).vis);
   v.opts.onPick({key:other},{});stats.oculta=v.state.hidden.has(other)&&!c.done;
   v.opts.onPick({key:c.ans},{});stats.acierto=c.ok;click('#qquit');
   stats.restaura=!v.exam&&!v.state.hidden.has(other)&&v.state.labels;
   click('#aboutBtn');
   for(const profile of ['equilibrado','ligero']){
    click('#gfxSeg [data-g='+profile+']');
    stats[profile]=[v.profile,v.renderer.getPixelRatio(),!!v.batches[0].mat.isMeshPhysicalMaterial];
   }
   return stats;
  });
  console.log(JSON.stringify(stats));assert(stats.sinEtiquetas);assert(stats.izquierda);assert.deepEqual(stats.par,['l','r']);
  assert(stats.inversa.every(Boolean)&&stats.puntuacion===5&&stats.resultado);
  assert(stats.oculta&&stats.acierto&&stats.restaura);
  assert.deepEqual(stats.equilibrado,['equilibrado',1.5,true]);assert.deepEqual(stats.ligero,['ligero',1.25,false]);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
