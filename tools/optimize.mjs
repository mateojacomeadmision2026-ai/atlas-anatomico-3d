import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, weld, simplifyPrimitive, meshopt, prune, dedup } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const [,, inp, out, capStr, errStr, verbose] = process.argv; const cap = +capStr; const ERR=+errStr;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder,'meshopt.encoder': MeshoptEncoder});
const doc = await io.read(inp);
await doc.transform(dequantize());
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) { for (const s of prim.listSemantics()) if (s!=='POSITION') prim.setAttribute(s,null); }
await doc.transform(weld());
// ---- split misassigned costal cartilages out of "larynx" ----
{
  const root=doc.getRoot(); const nodes=root.listNodes();
  const lar=nodes.find(n=>n.getName()==='larynx'); const tra=nodes.find(n=>n.getName()==='trachea');
  const wm=(n)=>n.getWorldMatrix();
  const xf=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
  let traTop=-1e9; { const pa=tra.getMesh().listPrimitives()[0].getAttribute('POSITION'); const m=wm(tra); const e=[]; for(let i=0;i<pa.getCount();i++){pa.getElement(i,e); traTop=Math.max(traTop, xf(m,e)[1]);} }
  const prim=lar.getMesh().listPrimitives()[0]; const pa=prim.getAttribute('POSITION'); const ia=prim.getIndices();
  const P=pa.getArray(), I=ia.getArray(); const nv=pa.getCount(); const m=wm(lar);
  const par=new Int32Array(nv).map((_,i)=>i); const f=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x];}return x;};
  for(let t=0;t<I.length;t+=3){const a=f(I[t]),b=f(I[t+1]),c=f(I[t+2]); par[b]=a; par[f(c)]=a;}
  const cy=new Map(), cn=new Map();
  for(let v=0;v<nv;v++){const r=f(v); const w=xf(m,[P[3*v],P[3*v+1],P[3*v+2]]); cy.set(r,(cy.get(r)||0)+w[1]); cn.set(r,(cn.get(r)||0)+1);}
  const isCart=r=>cy.get(r)/cn.get(r) < traTop-0.03;
  const keep=[], cart=[];
  for(let t=0;t<I.length;t+=3){ (isCart(f(I[t]))?cart:keep).push(I[t],I[t+1],I[t+2]); }
  console.error('larynx split: keep',keep.length/3,'cart',cart.length/3,'traTop',traTop.toFixed(3));
  if (cart.length) {
    ia.setArray(new Uint32Array(keep));
    const pos2=doc.createAccessor().setType('VEC3').setArray(new Float32Array(P)).setBuffer(pa.getBuffer());
    const prim2=doc.createPrimitive().setAttribute('POSITION',pos2).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(cart)).setBuffer(ia.getBuffer()));
    const mesh2=doc.createMesh('costal_cartilages').addPrimitive(prim2);
    const node2=doc.createNode('costal_cartilages').setMesh(mesh2).setTranslation(lar.getTranslation()).setScale(lar.getScale()).setRotation(lar.getRotation());
    const skel=nodes.find(n=>n.getName()==='skeleton'); skel.addChild(node2);
  }
}
await doc.transform(prune());

const special = { skin: 4, brain: 2.2, heart: 1.6, skull: 2.2, liver:1.3, pelvis:1.5, eye_l:0.4, eye_r:0.4, larynx:0.9, costal_cartilages:1.2, pharynx:0.6, ribs_l:2.5, ribs_r:2.5, spine_thoracic:2.5, spine_lumbar:1.6, spine_cervical:1.4, hand_l:2, hand_r:2, foot_l:2, foot_r:2, teeth:1.2, back_muscles_l:1.5, back_muscles_r:1.5, abdominal_muscles:1.5, breast_l:1.2, breast_r:1.2, uterus:1.2 };
let total=0;
for (const node of doc.getRoot().listNodes()) { const mesh=node.getMesh(); if(!mesh) continue; const name=node.getName();
  for (const prim of mesh.listPrimitives()) {
    const tris = prim.getIndices().getCount()/3;
    const target = cap * (special[name]||1);
    if (tris > target) simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: target/tris, error: ERR, lockBorder:false });
    const after=prim.getIndices().getCount()/3; total += after;
    if (verbose) console.log(name, tris, '->', after);
  }
}
await doc.transform(prune(), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
await io.write(out, doc);
console.log(out, 'tris', total);
