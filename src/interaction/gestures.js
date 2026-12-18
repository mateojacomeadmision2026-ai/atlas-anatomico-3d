// OrbitControls gestiona giro, zoom y desplazamiento. Aquí solo se arbitran toques.
export function gestures(v){
 const canvas=v.renderer.domElement, active=new Set(),controller=new AbortController();
 let start,last,timer;
 function cancel(){clearTimeout(timer);start=null}
 const listen=(type,f)=>canvas.addEventListener(type,f,{signal:controller.signal});
 const pick=e=>{
  const t=performance.now(),hit=v.pickAt(e.clientX,e.clientY,e.pointerType==='touch'?14:5);
  v.lastPickMs=performance.now()-t;return hit;
 };
 listen('pointerdown',e=>{
  active.add(e.pointerId);cancel();
  if(active.size!==1||e.button!==0){last=null;return}
  start={x:e.clientX,y:e.clientY,id:e.pointerId};
  timer=setTimeout(()=>{cancel();last=null;const h=pick(e);if(h)v.opts.onContextPick?.(h,e)},560);
 });
 listen('pointermove',e=>{
  if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>(e.pointerType==='touch'?9:5))cancel();
 });
 listen('pointercancel',e=>{active.delete(e.pointerId);cancel();last=null});
 listen('pointerup',e=>{
  active.delete(e.pointerId);
  if(!start||start.id!==e.pointerId)return;
  const s=start;cancel();
  if(Math.hypot(e.clientX-s.x,e.clientY-s.y)>10)return;
  const t=performance.now();
  if(last&&t-last.t<370&&Math.hypot(last.x-s.x,last.y-s.y)<23){
    v.opts.onDouble?.(last.hit);last=null;return;
  }
  const hit=pick(e);
  last=hit?{...s,t,hit}:null;v.opts.onPick?.(hit,e);
 });
 listen('contextmenu',e=>e.preventDefault());
 return ()=>{cancel();controller.abort()};
}
