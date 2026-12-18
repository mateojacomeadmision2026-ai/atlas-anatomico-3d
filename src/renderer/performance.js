export function distribution(values){
 if(!values.length)return null;
 const sorted=values.slice().sort((a,b)=>a-b);
 const q=p=>+sorted[Math.ceil(sorted.length*p)-1].toFixed(2);
 return {n:values.length,p50:q(.5),p95:q(.95),p99:q(.99),fps:+(1000*values.length/values.reduce((a,b)=>a+b,0)).toFixed(2)};
}
// Primero se retira el microdetalle. Una prueba de escala debe mostrar beneficio
// antes de conservar el descenso. El bloqueo caduca al cambiar de escena/perfil.
export class Scale {
 constructor(){this.reset()}
 reset(){this.values=[];this.scale=1;this.slow=0;this.trial=null;this.locked=false;this.fast=0}
 sample(dt){
  if(dt<=0||dt>3000)return;
  this.values.push(dt);
  if(this.values.length<12)return;
  const ms=distribution(this.values).p50;this.values=[];this.median=ms;
  if(this.trial){
   if(ms>this.trial.ms*.95){this.scale=this.trial.prev;this.locked=true}
   this.trial=null;this.slow=0;
  }else if(ms>28&&!this.locked&&this.scale>.82){
   this.fast=0;
   if(++this.slow>=2){this.trial={ms,prev:this.scale};this.scale=+(this.scale-.06).toFixed(2)}
  }else{
   this.slow=0;this.fast=ms<19?this.fast+1:0;
   if(this.fast>=2){this.scale=Math.min(1,this.scale+.06);this.locked=false;this.fast=0}
  }
 }
}
export function diagnostics(v){
 const r=v.renderer,cv=r.domElement,gl=r.getContext();
 const f=v.times||[],recent=performance.now()-v._prevRender<1500&&v._wasMoving;
 return {version:'6.0.0-dev.1',perfil:v.preference,activo:v.profile,
  carga:document.querySelector('#status').textContent||(v.detailLoaded?'Detalle completo':v.quality||'Inicial'),
  webgl:v.contextLost?'Perdido':gl.getParameter(gl.VERSION),
  fps:recent&&f.length?+(1000/f[f.length-1]).toFixed(1):null,movimiento:distribution(f),
  triangulos:v.visibleStats?.triangles, llamadas:v.visibleStats?.calls,
  geometrias:r.info.memory.geometries,texturas:r.info.memory.textures,
  interno:[cv.width,cv.height],css:[cv.clientWidth,cv.clientHeight],dpr:+(cv.width/(cv.clientWidth||1)).toFixed(3),
  ...(performance.memory?{heapJS:performance.memory.usedJSHeapSize}:{}),
  tiemposCarga:v.loadTimes,ultimaSeleccionMS:v.lastPickMs,envioMS:v.frameMs,LOD:v.lodActiveCount,decodificacion:v.decoderMode,prueba:v.lastBench};
}
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
export async function benchmark(v,progress,signal){
 const snapshot=v.captureState(), labels=v.state.labels, results={}, t0=performance.now(),sex=v.sex;
 const check=()=>{if(signal.aborted||v.contextLost||v.sex!==sex)throw Error('Prueba interrumpida')};
 async function measure(title,setup,duration=0){
  check();progress(title);const times=[];let start=await frame(),prev=start;
  setup();let angle=0;
  do{
   check();if(duration){const d=v.camera.position.sub(v.controls.target);const nextAngle=Math.min(1,(performance.now()-start)/duration)*2*Math.PI;d.applyAxisAngle({x:0,y:1,z:0},nextAngle-angle);angle=nextAngle;d.add(v.controls.target);v.dirty()}
   const next=await frame();times.push(next-prev);prev=next;
  }while(duration&&angle<2*Math.PI||v._anim||times.length<2);
  results[title]={ms:prev-start,intervalos:distribution(times),...v.visibleStats};
 }
 try{
  v._anim=null;v.isolate(null);v.setLabels(false);v.view('anterior');v._anim?.(performance.now()+2000);
  v.controls._interacting=true;
  await measure('Rotación corporal · 20 s',()=>{},20000);
  v.controls._interacting=false;
  await measure('Cabeza',()=>v.focus('skull'));
  const hand=[...v.S.values()].filter(s=>s.vis&&s.center.x<-.21&&s.center.y<.89&&s.center.y>.65);
  if(hand.length)await measure('Mano',()=>v.focusKeys(hand.map(s=>s.key)));
  await measure('Corazón',()=>{const k=v.members('heart');v.isolate(k);v.focusKeys(k)});
  await measure('Transparencias',()=>{v.isolate(null);v.setSystemOpacity('mus',.35);v.setSystemOpacity('esq',.6);v.view('anterior')});
  await measure('Etiquetas',()=>v.setLabels(true));
  await measure('Corte',()=>{v.setLabels(false);v.setClip('sagital',.5)});
  await measure('Restauración',()=>v.restoreState(snapshot));
  v.lastBench={duracionMS:performance.now()-t0,escenarios:results};
 }finally{
  v.controls._interacting=false;v.setLabels(labels);
  if(v.sex===sex)v.restoreState(snapshot);
  v.dirty();
 }
}
