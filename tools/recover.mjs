// Ejecutar sobre los paquetes de 5.1 con una auditoría de esa misma revisión.
import fs from 'node:fs';
import {bodySource} from './source-bp.mjs';
import {decodeOld,weld,bbox,quantize,dropDegenerate,dropStrays,encodeOld,encodeMO} from './meshlib.mjs';
import {meshReady,decodePack} from '../src/renderer/codec.js';
import {topo} from './topology.mjs';
import DN from '../src/data/detail-names.js';
import {ZN} from '../src/data/z-names.js';
import {SWAPS,REVIEW} from '../src/data/laterality-fixes.js';
const {srcBP}=await bodySource(process.env.ATLAS_SOURCES);
const audit=JSON.parse(fs.readFileSync(process.argv[2]));
const lookup=new Map(audit.map(x=>[x.key,x]));
const names={...DN,...ZN};
for(const [a,b] of SWAPS)[names[a],names[b]]=[names[b],names[a]];
await meshReady();
const old=decodeOld(fs.readFileSync('assets/detail-male-hifi.bin.gz'));
const lod=new Map([...decodePack(fs.readFileSync('assets/detail-male.mo.gz'))].map(p=>[p.name,p.lo]));
const upgraded=[];
const parts=old.map(p=>{
 const r=lookup.get(p.name),source=srcBP[p.name];
 p.lo=lod.get(p.name);
 if(!source||!['muscle','bone','tooth','brain'].includes(r.kind)||!['cabeza','cuello','manos','pies'].includes(r.region)||r.ratio>.87||r.srcTris>12000||r.srcTris<=r.tris)return p;
 const q=dropDegenerate(quantize(weld(source.pos,source.idx,1e5,true)),4e-10);
 const a=bbox(p.pos),b=bbox(q.pos),t=topo(q.pos,q.idx);
 const diff=Math.max(...['mn','mx'].flatMap(k=>a[k].map((v,i)=>Math.abs(v-b[k][i]))));
 if(diff>.0015||t.open>r.open||t.nonman>r.nonman||t.flip>r.flip||t.tris<=r.tris||dropStrays(q).removed)return p;
 upgraded.push([p.name,names[p.name][0],r.tris,t.tris,+(diff*1000).toFixed(3)]);
 return {name:p.name,...q,lo:p.lo||r.tris};
});
if(upgraded.length){
 const encoded=await encodeMO(parts);
 const check=[...decodePack(encoded)];
 if(check.length!==old.length||check.some((p,i)=>p.name!==old[i].name||p.idx.length<old[i].idx.length))throw Error('Pérdida de piezas o caras');
 fs.writeFileSync('assets/detail-male.mo.gz',encoded);
 fs.writeFileSync('assets/detail-male-hifi.bin.gz',encodeOld(parts));
 fs.writeFileSync('docs/evidencia/recuperadas.json',JSON.stringify(upgraded,null,1));
}
console.log(upgraded.length,upgraded.reduce((a,x)=>a+x[3]-x[2],0));
const rows=['id;nombre;fuente;licencia;región;origen;v5;v6;reducción;aristas abiertas;no manifold;orientación;componentes;caras degeneradas;revisión'];
for(const file of ['detail-male','z-male'])for(const p of decodePack(fs.readFileSync('assets/'+file+'.mo.gz'))){
 const r=lookup.get(p.name),t=topo(p.pos,p.idx),parents=Array.from({length:p.pos.length/3},(_,i)=>i);
 const root=i=>{while(parents[i]!==i)i=parents[i];return i};
 for(let i=0;i<p.idx.length;i+=3){const a=root(p.idx[i]);parents[root(p.idx[i+1])]=a;parents[root(p.idx[i+2])]=a}
 const comps=new Set(parents.map(root)).size,deg=t.tris-dropDegenerate(p).idx.length/3;
 rows.push([p.name,JSON.stringify(names[p.name][0]),r.src,p.name.startsWith('z_')?'CC BY-SA 4.0':'CC BY 4.0',r.region,r.srcTris,r.tris,t.tris,r.srcTris-t.tris,t.open,t.nonman,t.flip,comps,deg,REVIEW[p.name]?'Lateralidad pendiente':t.flip||t.nonman||comps>1||deg?'Verificar topología':t.tris<r.srcTris?'Comparar con origen':'Evaluar otra fuente'].join(';'));
}
fs.writeFileSync('docs/evidencia/piezas.csv',rows.join('\n')+'\n');
