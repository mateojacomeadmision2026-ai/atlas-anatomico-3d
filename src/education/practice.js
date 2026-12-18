export function partner(key,struct,viewer){
 const s=struct[key];
 if(!s?.side||s.review)return null;
 const neutral=x=>x.en?.toLowerCase().replace(/\b(left|right)\b/g,'').trim();
 const options=[...viewer.S.keys()].filter(k=>{
  const t=struct[k];
  return t?.side&&!t.review&&t.side!==s.side&&t.sys===s.sys&&t.kind===s.kind&&t.src===s.src&&
   (t.base===s.base||neutral(s)&&neutral(t)===neutral(s));
 });
 return options.length===1?options[0]:null;
}
export function practice(type,keys,struct,viewer,shuffle){
 const pool=keys.filter(k=>{
  const s=viewer.S.get(k),d=struct[k];
  return s.detail&&!d.review&&s.radius>.018&&!s.replaced&&(type!=='dissect'||s.layer>1)
 });
 const ordered=shuffle(pool),ans=ordered[0];if(!ans)return null;
 const d=struct[ans];
 const explain=d.es+(d.la?' · '+d.la:'');
 if(type==='dissect')return {type:'point',dissect:true,ans,q:'Descubre y señala '+d.es,ask:'Retira las piezas que la cubren tocándolas. Gira el modelo para observar otra cara.',explain};
 const other=ordered.slice(1).filter(k=>struct[k].es!==d.es);
 if(!other.length)return null;
 const opts=shuffle([ans,...other.slice(0,3)]).map(id=>({id,t:struct[id].es}));
 return {type,ans,opts,q:'¿Qué estructura está resaltada?',explain};
}
export function scores(log){
 const totals=new Map();
 for(const {sys,ok} of log){
  const r=totals.get(sys)||[0,0];r[0]+=Number(ok);r[1]++;totals.set(sys,r)
 }
 return [...totals];
}
