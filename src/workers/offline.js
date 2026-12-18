// MANIFEST, BUILD se inyectan al compilar. Cada instalación tiene su propio ámbito.
const scope=self.registration.scope;
const prefix='corpus3d:'+scope+':';
const cacheName=prefix+BUILD;
const assets=new Map(Object.entries(MANIFEST).map(([file,hash])=>[new URL(file,scope).href,hash]));
async function valid(url,response){
 if(response?.status!==200||response.redirected)return false;
 const hash=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
 return btoa(String.fromCharCode(...new Uint8Array(hash)))===assets.get(url);
}
async function resolve(url,cache){
 const hit=await cache.match(url);
 if(hit&&await valid(url,hit))return hit;
 if(hit)await cache.delete(url);
 for(let i=0;i<2;i++){
  try{
   const res=await fetch(url,{cache:i?'reload':'no-cache',redirect:'error'});
   if(!await valid(url,res))throw Error('Contenido incompatible '+url);
   await cache.put(url,res.clone());return res;
  }catch(e){if(i)throw e;console.warn('Reintento offline',e)}
 }
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 // Si falla una descarga, la instalación antigua sigue activa.
 for(const url of assets.keys())await resolve(url,cache);
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);u.search='';u.hash='';
 if(r.mode==='navigate'&&u.href===scope)u.pathname+='index.html';
 if(!assets.has(u.href))return;
 e.respondWith(caches.open(cacheName).then(c=>resolve(u.href,c)).catch(err=>{
  console.warn('Sin recurso válido',err);
  return new Response('Recurso no disponible sin conexión',{status:503});
 }));
});
