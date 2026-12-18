// Cuaderno personal: notas, favoritos, listas, historial, capturas (IndexedDB) y copias de seguridad validadas.
// Todo se guarda solo en este navegador. Las copias de seguridad permiten llevar el progreso a otro navegador o dispositivo.
const PREFIX = 'atlas3d.';
import {rules,validateBackup} from './core/validation.js';
export {validateBackup};
export const BACKUP_KEYS=Object.keys(rules);
// ---------- capturas en IndexedDB (no caben en localStorage) ----------
function db() {
  return new Promise((res, rej) => { const r = indexedDB.open('atlas3d', 1); r.onupgradeneeded = () => r.result.createObjectStore('shots', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
export async function shotsAll(strict=false) { try { const d = await db(); return await new Promise((res, rej) => { const q = d.transaction('shots').objectStore('shots').getAll(); q.onsuccess = () => res(q.result.filter(x => !String(x.id).startsWith('__')).sort((a, b) => b.at - a.at)); q.onerror = () => rej(q.error); }); } catch(e) { if(strict)throw e; console.warn("Capturas no disponibles",e);return []; } }
export async function shotPut(s) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('shots', 'readwrite'); t.objectStore('shots').put(s); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
export async function shotDel(id) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('shots', 'readwrite'); t.objectStore('shots').delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); }); }

// ---------- copia de seguridad ----------
export async function makeBackup() {
  const data = {}; for (const k of BACKUP_KEYS) { const v = localStorage.getItem(PREFIX + k); if (v != null) data[k] = JSON.parse(v); }
  return { app: 'atlas-anatomico-3d', format: 1, created: new Date().toISOString(), data, shots: await shotsAll(true) };
}
// IndexedDB confirma las capturas y el diario en una única transacción.
// No se borra ningún campo local ausente en una copia antigua.
function writeLocal(data) {
  const old = new Map();
  try {
    for (const [key,value] of Object.entries(data)) {
      const k=PREFIX+key, before=localStorage.getItem(k), json=JSON.stringify(value);
      if(before===json)continue;
      localStorage.setItem(k,json);
      old.set(k,before);
    }
  } catch(e) {
    for(const [k,v] of [...old].reverse()) v===null?localStorage.removeItem(k):localStorage.setItem(k,v);
    throw e;
  }
  return old.size>0;
}
export async function restoreBackup(obj) {
  const v=validateBackup(obj);if(!v.ok)throw Error(v.errors.join(' '));
  for(const s of obj.shots){const image=new Image();image.src=s.img;await image.decode();if(image.naturalWidth*image.naturalHeight>24000000)throw Error('Captura demasiado grande');}
  const d=await db();
  try {
    await new Promise((resolve,reject)=>{
      const tx=d.transaction('shots','readwrite'),store=tx.objectStore('shots');
      let failure,undo;
      tx.onabort=()=>{try{undo?.()}catch(e){reject(e);return}reject(failure||tx.error)};
      tx.oncomplete=resolve;
      for(const shot of obj.shots)store.put({...shot,title:shot.title||'',key:shot.key||'',at:shot.at??Date.now()});
      const last=store.put({id:'__restore__',data:obj.data,at:0});
      last.onsuccess=()=>{
        try {
          const before=Object.keys(obj.data).map(k=>[PREFIX+k,localStorage.getItem(PREFIX+k)]);
          writeLocal(obj.data);
          undo=()=>{for(const [k,v] of before.reverse())v===null?localStorage.removeItem(k):localStorage.setItem(k,v)};
        } catch(e){failure=e;tx.abort()}
      };
    });
  } finally {d.close()}
}
export async function applyPendingRestore(){
  if(!window.indexedDB)return false;
  const d=await db();
  try{
    const rec=await new Promise((resolve,reject)=>{const q=d.transaction('shots').objectStore('shots').get('__restore__');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
    if(!rec)return false;
    if(!validateBackup({app:'atlas-anatomico-3d',format:1,data:rec.data,shots:[]}).ok)throw Error('Diario de restauración inválido');
    const changed=writeLocal(rec.data);
    await shotDel('__restore__');
    if(changed)location.reload();
    return changed;
  }finally{d.close()}
}
export async function wipeAll() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
  try { const d = await db(); await new Promise(res => { const t = d.transaction('shots', 'readwrite'); t.objectStore('shots').clear(); t.oncomplete = res; }); } catch(e) { console.error(e); throw e; }
}
// ---------- exportaciones ----------
// Descarga de un archivo generado. Dentro de claude.ai usa la capacidad «downloads» (el visor pide confirmación);
// en el archivo local o la PWA usa la descarga normal del navegador. Devuelve 'saved' | 'declined' | 'browser'.
let dlNS;
export async function download(name, data, type = 'text/plain') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (window.claude?.use) {
    if (dlNS === undefined) { try { dlNS = await window.claude.use('downloads'); } catch { dlNS = null; } }
    if (dlNS) {
      try { await dlNS.save({ filename: name, data: blob }); return 'saved'; }
      catch (e) { if (e?.code === 'declined' || e?.code === 'rate_limited') return 'declined'; }
    }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.hidden = true; }, 1500);
  return 'browser';
}
// CSV compatible con Anki (Archivo → Importar): separador «;», comillas dobles, campos HTML.
export function ankiCSV(rows) {
  const q = s => '"' + String(s ?? '').replace(/"/g, '""').replace(/\r?\n/g, '<br>') + '"';
  return '#separator:Semicolon\n#html:true\n#columns:Anverso;Reverso;Etiquetas\n' + rows.map(r => [q(r.front), q(r.back), q(r.tags)].join(';')).join('\n') + '\n';
}
