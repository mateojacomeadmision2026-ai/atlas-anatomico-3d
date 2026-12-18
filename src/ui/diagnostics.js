import {diagnostics,benchmark} from '../renderer/performance.js';
import {download} from '../notebook.js';
export const panel=`<details class="sec" id="diagnostic"><summary>Diagnóstico de rendimiento</summary>
<p class="muted">Gira el modelo y consulta los últimos 600 intervalos de movimiento. La prueba automática recorre el modelo y restaura la vista. No envía datos.</p>
<label class="row"><input type="checkbox" id="monitorOn"> Monitor en el visor</label><pre id="readings"></pre>
<div class="actions"><button id="runBench" class="btn">Ejecutar prueba</button><button class="btn" id="saveReport">Exportar JSON</button></div><p id="benchState" role="status"></p></details>`;
export function bindMonitor(root,v){
 const $=s=>root.querySelector(s),box=$('#diagnostic');if(!box)return;
 const hud=document.querySelector('#monitor');
 const render=()=>{
  const d=diagnostics(v),m=d.movimiento;
  const top=(d.fps??'Reposo')+(d.fps?' FPS':'')+' · '+d.interno.join(' × ')+' · '+d.dpr+'×';
  if(!hud.hidden)hud.textContent=top;
  if(box.open)$('#readings').textContent=[top,'Media móvil: '+(m?.fps??'—')+' FPS','P50/P95/P99 (ms): '+(m?[m.p50,m.p95,m.p99].join(' / '):'—'),
  (d.triangulos??'—')+' triángulos · '+(d.llamadas??'—')+' llamadas',d.geometrias+' geometrías · '+d.texturas+' texturas','CSS '+d.css.join(' × '),d.perfil+' · '+d.activo,d.webgl,d.carga,...(d.heapJS?['Heap JS '+(d.heapJS/1e6).toFixed(1)+' MB']:[])].join('\n');
 };
 $('#monitorOn').checked=!hud.hidden;
 $('#monitorOn').onchange=e=>{hud.hidden=!e.target.checked;render()};
 box.ontoggle=render;
 v.refreshMonitor=()=>{if(!hud.hidden||box.isConnected&&box.open)render()};
 $('#saveReport').onclick=()=>download('corpus-rendimiento.json',JSON.stringify(diagnostics(v),null,2),'application/json');
 const btn=$('#runBench'),msg=$('#benchState');
 btn.textContent=v.bench?'Cancelar prueba':'Ejecutar prueba';
 btn.onclick=async()=>{
  if(v.bench){v.bench.abort();return}
  if(!v.detailLoaded){msg.textContent='Activa el detalle y espera a que se cargue.';return}
  v.bench=new AbortController();btn.textContent='Cancelar prueba';
  const dialog=document.createElement('dialog');
  dialog.id='benchDialog';
  dialog.setAttribute('aria-label','Prueba de rendimiento');
  dialog.innerHTML='<span role="status">Preparando el visor…</span><button class="btn">Cancelar</button>';
  const panels=[...document.querySelectorAll('#main .dock:not([hidden])')];
  const controller=v.bench;
  dialog.querySelector('button').onclick=()=>controller.abort();
  dialog.oncancel=e=>{e.preventDefault();controller.abort()};
  const scroll=root.querySelector('.dbody'),position=scroll?.scrollTop;
  document.body.append(dialog);
  try{
   const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
   for(const el of panels)el.hidden=true;
   if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
   await frame();await frame();
   await benchmark(v,t=>dialog.querySelector('span').textContent=t,controller.signal);
   const {interno,css,dpr,perfil,activo}=diagnostics(v);
   v.lastBench.visor={interno,css,dpr,perfil,activo};
   msg.textContent='Prueba terminada. Exporta el JSON para conservarla.';
  }
  catch(e){msg.textContent=e.message}
  finally{
   dialog.remove();
   for(const el of panels)el.hidden=false;
   if(scroll)scroll.scrollTop=position;
   v.bench=null;btn.textContent='Ejecutar prueba';btn.focus({preventScroll:true});render();
  }
 };
}
