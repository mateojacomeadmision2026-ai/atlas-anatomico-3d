// Usa una copia de prueba producida por study.cjs de la versión de referencia.
// Comprueba la escritura en un contexto desechable. No imprime contenido personal.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const original=JSON.parse(fs.readFileSync(process.argv[2]));
(async()=>{
 const b=await chromium.launch({args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:860}});
  p.setDefaultTimeout(60000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.addInitScript(()=>localStorage.setItem('atlas3d.welcomed','true'));
  await p.goto('file://'+path.resolve('dist/atlas-anatomico-3d-standalone.html'));
  const open=async()=>{
   await p.waitForFunction(()=>window.atlas?.viewer.isNull);
   await p.evaluate(()=>{document.querySelector('[data-mode=study]').click();document.querySelector('[data-st=notes]').click()});
   await p.waitForSelector('#bkImp',{state:'attached'});
  };
  const send=async(data)=>p.setInputFiles('#bkImp',{name:'prueba.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await open();
  await p.evaluate(()=>{
   const write=Storage.prototype.setItem;
   localStorage.setItem('atlas3d.prog','{}');
   Storage.prototype.setItem=function(k,v){
    if(k==='atlas3d.notes')throw new DOMException('Prueba de cuota','QuotaExceededError');
    return write.call(this,k,v);
   };
   window.restoreWrite=()=>{Storage.prototype.setItem=write};
  });
  await send(original);
  await p.waitForFunction(()=>document.querySelector('#bkMsg')?.innerText.includes('espacio disponible'));
  const rollback=await p.evaluate(async()=>{
   restoreWrite();
   const db=await new Promise((ok,fail)=>{const o=indexedDB.open('atlas3d');o.onsuccess=()=>ok(o.result);o.onerror=()=>fail(o.error)});
   const count=await new Promise((ok,fail)=>{const c=db.transaction('shots').objectStore('shots').count();c.onsuccess=()=>ok(c.result);c.onerror=()=>fail(c.error)});
   db.close();
   return [localStorage.getItem('atlas3d.prog'),localStorage.getItem('atlas3d.notes'),count];
  });
  assert.deepEqual(rollback,['{}',null,0]);console.log('Cuota agotada, cambios revertidos y cero capturas parciales');
  const loaded=p.waitForEvent('load');await send(original);await loaded;await open();
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#bkExp')]);
  const converted=JSON.parse(fs.readFileSync(await file.path()));
  for(const k of Object.keys(original.data))if(k!=='studyTime')assert.deepEqual(converted.data[k],original.data[k],k);
  for(const [k,n] of Object.entries(original.data.studyTime||{}))assert(converted.data.studyTime[k]>=n);
  assert.deepEqual(converted.shots,original.shots,'capturas');
  assert(!errors.length,errors.join(' '));
  console.log('Copia real restaurada y reexportada',Object.keys(original.data).length,'secciones y',converted.shots.length,'captura(s)');
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,180));process.exitCode=1});
