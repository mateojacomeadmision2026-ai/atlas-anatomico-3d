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
  try{await benchmark(v,t=>msg.textContent=t,v.bench.signal);msg.textContent='Prueba terminada. Exporta el JSON para conservarla.'}
  catch(e){msg.textContent=e.message}
  finally{v.bench=null;btn.textContent='Ejecutar prueba';render()}
 };
}
