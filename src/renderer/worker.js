import {unpackDetail} from './codec.js';
export async function detailParts(bytes,v){
 let worker,url,timer;
 try{
  url=URL.createObjectURL(new Blob([ATLAS_WORKER],{type:'text/javascript'}));
  worker=new Worker(url);
  const parts=await new Promise((resolve,reject)=>{
   v._workerCancel=()=>reject(new DOMException('Carga cancelada','AbortError'));
   timer=setTimeout(()=>reject(Error('El decodificador tardó demasiado')),30000);
   worker.onerror=e=>{e.preventDefault();reject(Error(e.message||'Worker bloqueado'))};
   worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.parts);
   // Se conserva la entrada comprimida para poder reintentar en el hilo principal.
   worker.postMessage(bytes);
  });
  v.decoderMode='Worker';return parts;
 }catch(e){
  if(e.name==='AbortError')throw e;
  console.warn('Decodificación alternativa',e);
  v.decoderMode='Principal';return unpackDetail(bytes);
 }finally{
  clearTimeout(timer);worker?.terminate();if(url)URL.revokeObjectURL(url);v._workerCancel=null;
 }
}
