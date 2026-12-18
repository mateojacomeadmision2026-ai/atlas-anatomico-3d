const pending=new Map();
export async function readPack(id,signal){
 const el=document.getElementById('glb-'+id);if(el)return el.textContent.trim();
 if(!window.__ATLAS_PACKS)throw Error('Paquete ausente');
 if(pending.get(id)?.signal===signal)return pending.get(id).promise;
 const url=window.__ATLAS_PACKS+id+'.bin';
 const promise=(async()=>{
  for(let i=0;i<2;i++){
   try{
    const res=await fetch(url,{signal,cache:i?'reload':'default'});
    if(!res.ok||res.status!==200)throw Error('HTTP '+res.status);
    const bytes=new Uint8Array(await res.arrayBuffer());
    if(bytes[0]!==31||bytes[1]!==139)throw Error('Paquete inválido');
    if(window.__hashes&&crypto.subtle){
     const digest=await crypto.subtle.digest('SHA-256',bytes);
     if(btoa(String.fromCharCode(...new Uint8Array(digest)))!==window.__hashes[id])throw Error('Paquete incompleto');
    }
    return bytes;
   }catch(e){if(signal.aborted||i)throw e;console.warn('Reintentando',id,e)}
  }
 })();
 pending.set(id,{signal,promise});
 try{return await promise}finally{if(pending.get(id)?.promise===promise)pending.delete(id)}
}
