import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {webcrypto,createHash} from 'node:crypto';
const source=readFileSync(new URL('../src/workers/offline.js',import.meta.url),'utf8');
const scope='https://ejemplo.test/atlas/';
function environment(){
 const events={},names=new Map(),calls=[];
 const valid='contenido esperado',hash=createHash('sha256').update(valid).digest('base64');
 const caches={
  keys:async()=>[...names.keys()],
  delete:async k=>names.delete(k),
  open:async k=>{
   if(!names.has(k))names.set(k,new Map());
   const cache=names.get(k);
   return {match:async url=>cache.get(url)?.clone(),put:async(url,r)=>cache.set(url,r),delete:async url=>cache.delete(url)};
  }
 };
 const box={BUILD:'actual',MANIFEST:{'index.html':hash,'packs/pieza.bin':hash},crypto:webcrypto,btoa,caches,Response,URL,console:{warn(){}},
  self:{registration:{scope},clients:{claim:async()=>{}},addEventListener:(type,fn)=>events[type]=fn},
  fetch:async url=>{calls.push(url);return new Response(valid)}};
 runInNewContext(source,box);
 const fire=async(type,path='',mode='navigate',method='GET')=>{
  let promise;const wait=p=>{promise=p};
  events[type]({request:{url:new URL(path,scope).href,mode,method},waitUntil:wait,respondWith:wait});return promise;
 };
 return {box,fire,names,caches,calls};
}
test('una actualización solo limpia generaciones del mismo ámbito',async()=>{
 const {caches,names,fire}=environment(),other=['vecino','atlas-anatomico-5.1.0','corpus3d:https://ejemplo.test/atlas/curso/:previo'];
 for(const name of [...other,'corpus3d:'+scope+':previo'])await caches.open(name);
 await fire('install');await fire('activate');
 assert.deepEqual([...names.keys()],[...other,'corpus3d:'+scope+':actual']);
 assert.equal(await (await fire('fetch','?ref=1')).text(),'contenido esperado');
 for(const path of ['otro.html','https://ejemplo.test/otra-app/index.html','https://proveedor.test/index.html'])assert.equal(await fire('fetch',path),undefined);
 assert.equal(await fire('fetch','index.html','cors','POST'),undefined);
});
test('corrupción y fallo de red no devuelven HTML al pedir una pieza',async()=>{
 const {box,fire,names,calls}=environment();await fire('install');
 const cache=[...names.values()][0],url=scope+'packs/pieza.bin';
 cache.set(url,new Response('alterado'));
 const recovered=await fire('fetch','packs/pieza.bin','cors');
 assert.equal(await recovered.text(),'contenido esperado');assert.equal(calls.length,3);
 cache.set(url,new Response('incompleto',{status:206}));box.fetch=async()=>new Response('<html>error</html>');
 const res=await fire('fetch','packs/pieza.bin','cors');assert.equal(res.status,503);
 assert(!cache.has(url));assert(cache.has(scope+'index.html'));
});
test('un error HTTP cancela la instalación y deja la generación anterior',async()=>{
 const {box,fire,names,caches}=environment();
 const old='corpus3d:'+scope+':anterior';await caches.open(old);
 box.fetch=async()=>new Response('error',{status:500});
 await assert.rejects(fire('install'),/incompatible/);assert(names.has(old));
});
