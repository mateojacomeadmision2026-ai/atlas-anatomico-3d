// Los índices alternativos siempre apuntan a vértices de la pieza original.
// Para el detalle estático se evita el muestreo de matrices por vértice de
// BatchedMesh. Los desplazamientos individuales se dibujan fuera del lote.
import * as THREE from 'three';
export function mergeStatic(list,nv,ni,material){
 const g=new THREE.BufferGeometry(),color=new Uint8Array(nv*3);
 for(const attr of ['position','normal','fiber']){
  const size=attr==='fiber'?4:3;
  g.setAttribute(attr,new THREE.BufferAttribute(new Float32Array(nv*size),size));
 }
 let offset=0;
 for(const s of list){
  const src=s.mesh.geometry;
  for(const [key,att] of Object.entries(g.attributes))att.array.set(src.attributes[key].array,offset*att.itemSize);
  // sRGB se almacena lineal en un atributo normalizado.
  const rgb=s.baseColor.toArray().map(c=>Math.round(c*255));
  const n=src.attributes.position.count;
  for(let i=offset;i<offset+n;i++)color.set(rgb,i*3);
  s.batch={offset,on:false,low:false};offset+=n;
 }
 g.setAttribute('color',new THREE.BufferAttribute(color,3,true));
 g.setIndex(new THREE.BufferAttribute(nv>65535?new Uint32Array(ni):new Uint16Array(ni),1).setUsage(THREE.DynamicDrawUsage));
 g.setDrawRange(0,0);g.computeBoundingSphere();material.vertexColors=true;
 const mesh=new THREE.Mesh(g,material);
 mesh.dispose=()=>g.dispose();
 return mesh;
}
export function updateIndex(b){
 const g=b.bm.geometry,idx=g.index.array;let n=0;
 for(const s of b.list)if(s.batch.on){
  const a=s.batch.low?s.low:s.mesh.geometry.index.array;
  for(let i=0;i<a.length;i++)idx[n++]=a[i]+s.batch.offset;
 }
 g.setDrawRange(0,n);g.index.clearUpdateRanges();
 if(n){g.index.addUpdateRange(0,n);g.index.needsUpdate=true}
 b.changed=false;
}
export function chooseLOD(v,moving){
 if(!v.batches||!v.detailLoaded)return;
 const st=v.state;
 const px=v.host.clientHeight*v._fullDpr()/Math.tan(v.camera.fov*Math.PI/360);
 const limit=(v.profile==='ligero'?190:v.profile==='alto'?76:130)*(moving&&v.lastFrameMs>25?1.2:1);
 let count=0;
 for(const b of v.batches){
  if(!b.bm.visible)continue;
  for(const s of b.candidates){
   const d=Math.max(.01,s.center.distanceTo(v.camera.position)-s.radius);
   const low=s.batch.on&&!st.region&&!st.isolate&&!st.spot&&!st.clip.axis&&!s.special&&s.radius*px/d<limit*(s.batch.low?1.12:.9);
   if(low)count++;
   if(s.batch.low!==low){s.batch.low=low;b.changed=true}
  }
  if(b.changed)updateIndex(b);
 }
 v.lodActiveCount=count;
}
