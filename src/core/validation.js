// Formato histórico 1. Las secciones de preferencias son opcionales.
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const clean=k=>!Object.prototype.hasOwnProperty.call(Object.prototype,k)&&k.length>0;
const str=(x,n=160)=>typeof x==='string'&&x.length<=n;
const num=(x,max=1,min=0)=>Number.isFinite(x)&&x>=min&&x<=max;
const int=(x,max=1e9)=>Number.isInteger(x)&&num(x,max);
const date=x=>int(x,8640000000000000);
const bool=x=>typeof x==='boolean';
const one=(...opts)=>x=>opts.includes(x);
const arr=(x,fn,n=10000)=>Array.isArray(x)&&x.length<=n&&x.every(v=>fn(v));
const map=(x,key,val)=>obj(x)&&Object.keys(x).length<=10000&&Object.entries(x).every(([k,v])=>clean(k)&&key(k)&&val(v));
const shape=(x,fields,required=Object.keys(fields))=>obj(x)&&required.every(k=>Object.prototype.hasOwnProperty.call(x,k))&&map(x,k=>Object.prototype.hasOwnProperty.call(fields,k),()=>true)&&Object.entries(x).every(([k,v])=>fields[k](v));
const token=x=>str(x,180)&&clean(x)&&/^[\w.-]+$/.test(x);
const sex=one('male','female');
const day=d=>str(d,10)&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d);
const vec=a=>arr(a,x=>num(x,100,-100),3)&&a.length===3;
const url=s=>{if(!str(s,2048))return false;if(!s)return true;try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}};
let id=token,base=token,ill=token,sys=token,region=token;
export function setCatalog(struct,diseases,systems,regions){
 const known=values=>{const set=new Set(values);return k=>token(k)&&set.has(k)};
 id=known(Object.keys(struct));base=known(Object.values(struct).map(s=>s.base));ill=known(Object.keys(diseases));sys=known(Object.keys(systems));region=known(regions.map(r=>r[0]));
}
const ids=x=>arr(x,id);
const clip=c=>shape(c,{axis:one(null,'axial','sagital','coronal','oblicuo'),pos:x=>num(x),flip:bool,az:x=>num(x,360,-360),el:x=>num(x,90,-90)},['axis','pos','flip']);
const state=s=>shape(s,{hidden:ids,opacity:x=>map(x,id,num),color:x=>map(x,id,c=>str(c,7)&&/^#[\da-f]{6}$/i.test(c)),isolate:x=>x===null||ids(x),peel:x=>num(x,3),sysOn:x=>map(x,sys,bool),sysOpacity:x=>map(x,sys,num),clip,explode:x=>num(x),region:x=>x===null||ids(x),detailOnly:bool,multi:ids,cam:c=>shape(c,{p:vec,t:vec})},['peel','cam']);
const scope=x=>str(x,100)&&(['all','err','fav'].includes(x)||sys(x)||x.startsWith('reg:')&&region(x.slice(4))||/^list:.{1,60}$/.test(x));
const exam=x=>shape(x,{t:date,type:one('mixed','det','fn','point','case','latin','inverse','dissect'),scope,n:n=>int(n,200)&&n>0,score:s=>int(s,x.n),secs:s=>int(s),nolabels:bool},['t','type','scope','n','score']);
const image=x=>{
 if(!str(x,6e6)||!/^data:image\/(jpeg|png);base64,/.test(x))return false;
 const b=x.slice(x.indexOf(',')+1);
 if(b.length%4||!/^[a-zA-Z0-9+/]+=*$/.test(b)||b.endsWith('==='))return false;
 return x.startsWith('data:image/jpeg')?b.startsWith('/9j/')&&atob(b.slice(-8)).endsWith('\xff\xd9'):b.startsWith('iVBORw0KGgo')&&atob(b.slice(-20)).endsWith('IEND\xaeB\x60\x82');
};
const shot=x=>shape(x,{id:k=>token(k)&&!k.startsWith('__'),key:k=>k===''||id(k),img:image,title:t=>str(t,400),at:date},['id','img']);
export const rules={
 prog:x=>map(x,base,p=>shape(p,{s:int,c:int,w:int,t:date},['s','c','w'])),
 fc:x=>map(x,k=>/^[sld]:/.test(k)&&(k[0]==='d'?ill:base)(k.slice(2)),c=>shape(c,{ef:x=>num(x,100,1),iv:int,due:date,n:int})),
 notes:x=>map(x,base,t=>str(t,20000)),favs:x=>arr(x,base),lists:x=>map(x,k=>str(k,60),a=>arr(a,base)),
 hist:x=>arr(x,h=>shape(h,{k:id,t:date}),500),exams:x=>arr(x,exam,500),
 studyTime:x=>map(x,day,int),goal:x=>shape(x,{daily:d=>int(d,200)&&d>0}),
 views:x=>arr(x,v=>shape(v,{name:n=>str(n,200),st:state,sex,at:date}),50),
 games:x=>shape(x,{xp:int,best:b=>map(b,one('who','time','flash','pairs'),int),streak:int,last:d=>!d&&d===''||day(d),played:int,correct:int,badges:a=>arr(a,one('first','c100','c500','s3','s7','l5','p300'))}),
 theme:one('light','dark'),gfx:one('auto','ligero','equilibrado','alto'),sex,
 ai:x=>shape(x,{provider:one('none','claude','ollama','openai'),url,model:m=>str(m,256)},['provider']),
 detail:bool,light:bool,welcomed:bool,hinted:bool,labels:bool,labelMode:one('off','selected','essential','extended','exam')
};
export function validateBackup(o){
 const errors=[],bad=t=>({ok:false,errors:[t]});
 try{
 if(!obj(o)||o.app!=='atlas-anatomico-3d'||o.format!==1||!obj(o.data)||!Array.isArray(o.shots))return bad('Faltan datos o capturas, o el formato es incompatible.');
 if('created'in o&&(!str(o.created,40)||!Number.isFinite(Date.parse(o.created))))return bad('Fecha de copia inválida.');
 const d=o.data;
 for(const [k,v] of Object.entries(d))if(!clean(k)||!Object.prototype.hasOwnProperty.call(rules,k)||JSON.stringify(v).length>4e6||!rules[k](v))errors.push('Datos inválidos en «'+k.slice(0,40)+'».');
 if(!arr(o.shots,shot,1000)||new Set(o.shots.map(s=>s.id)).size!==o.shots.length||JSON.stringify(o).length>60e6)errors.push('Hay capturas dañadas, repetidas o demasiado grandes.');
 if(errors.length)return {ok:false,errors};
 return {ok:true,errors,summary:{estructuras:Object.keys(d.prog||{}).length,notas:Object.keys(d.notes||{}).length,favoritos:d.favs?.length||0,examenes:d.exams?.length||0,capturas:o.shots.length}};
 }catch{return bad('La copia contiene datos ilegibles.')}
}
