// Cuaderno personal: notas, favoritos, listas, historial, capturas (IndexedDB) y copias de seguridad validadas.
// Todo se guarda solo en este navegador. Las copias de seguridad permiten llevar el progreso a otro navegador o dispositivo.
const PREFIX = 'atlas3d.';
export const BACKUP_KEYS = ['prog', 'fc', 'notes', 'favs', 'lists', 'hist', 'exams', 'studyTime', 'goal', 'views', 'games', 'theme', 'gfx', 'ai', 'sex', 'detail', 'light', 'welcomed', 'hinted'];

// ---------- capturas en IndexedDB (no caben en localStorage) ----------
function db() {
  return new Promise((res, rej) => { const r = indexedDB.open('atlas3d', 1); r.onupgradeneeded = () => r.result.createObjectStore('shots', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
export async function shotsAll() { try { const d = await db(); return await new Promise((res, rej) => { const q = d.transaction('shots').objectStore('shots').getAll(); q.onsuccess = () => res(q.result.filter(x => !String(x.id).startsWith('__')).sort((a, b) => b.at - a.at)); q.onerror = () => rej(q.error); }); } catch { return []; } }
export async function shotPut(s) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('shots', 'readwrite'); t.objectStore('shots').put(s); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
export async function shotDel(id) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('shots', 'readwrite'); t.objectStore('shots').delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); }); }

// ---------- copia de seguridad ----------
export async function makeBackup() {
  const data = {}; for (const k of BACKUP_KEYS) { const v = localStorage.getItem(PREFIX + k); if (v != null) data[k] = JSON.parse(v); }
  return { app: 'atlas-anatomico-3d', format: 1, created: new Date().toISOString(), data, shots: await shotsAll() };
}
// Valida estrictamente un archivo de copia: solo claves conocidas, tipos esperados y tamaños razonables. Devuelve {ok, errors, summary}.
export function validateBackup(obj) {
  const errors = [];
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, errors: ['El archivo no contiene un objeto JSON.'] };
  if (obj.app !== 'atlas-anatomico-3d') errors.push('No es una copia de seguridad del Atlas Anatómico 3D.');
  if (obj.format !== 1) errors.push('Formato de copia no compatible.');
  const d = obj.data; if (!d || typeof d !== 'object' || Array.isArray(d)) errors.push('Falta la sección de datos.');
  else for (const [k, v] of Object.entries(d)) {
    if (!BACKUP_KEYS.includes(k)) { errors.push(`Clave desconocida: «${String(k).slice(0, 40)}».`); continue; }
    if (JSON.stringify(v).length > 4e6) errors.push(`Datos demasiado grandes en «${k}».`);
    const objKeys = ['prog', 'fc', 'notes', 'lists', 'games', 'ai', 'goal'], arrKeys = ['favs', 'hist', 'exams', 'views'];
    if (objKeys.includes(k) && (typeof v !== 'object' || v === null || Array.isArray(v))) errors.push(`«${k}» debería ser un objeto.`);
    if (arrKeys.includes(k) && !Array.isArray(v)) errors.push(`«${k}» debería ser una lista.`);
    if (k === 'prog') for (const [b, p] of Object.entries(v || {})) if (typeof p !== 'object' || ['s', 'c', 'w'].some(f => p[f] != null && typeof p[f] !== 'number')) { errors.push(`Progreso con formato no válido en «${b.slice(0, 40)}».`); break; }
    if (k === 'notes') for (const t of Object.values(v || {})) if (typeof t !== 'string' || t.length > 20000) { errors.push('Hay notas con formato no válido.'); break; }
  }
  if (obj.shots != null) {
    if (!Array.isArray(obj.shots)) errors.push('Las capturas deberían ser una lista.');
    else for (const s of obj.shots) if (!s || typeof s.id !== 'string' || typeof s.img !== 'string' || !/^data:image\/(jpeg|png);base64,/.test(s.img) || s.img.length > 6e6) { errors.push('Hay capturas con formato no válido.'); break; }
  }
  const summary = d && typeof d === 'object' ? { estructuras: Object.keys(d.prog || {}).length, notas: Object.keys(d.notes || {}).length, favoritos: (d.favs || []).length, examenes: (d.exams || []).length, capturas: (obj.shots || []).length } : {};
  return { ok: !errors.length, errors, summary };
}
// Además de localStorage, la copia restaurada se guarda en IndexedDB (escritura confirmada) hasta el siguiente arranque:
// Chromium puede perder escrituras de localStorage si la página se recarga justo después (visto en pruebas, también en v4.1).
export async function restoreBackup(obj) {
  for (const [k, v] of Object.entries(obj.data)) localStorage.setItem(PREFIX + k, JSON.stringify(v));
  try { await shotPut({ id: '__restore__', data: obj.data, at: 0 }); } catch { }
  for (const s of obj.shots || []) await shotPut({ id: s.id, img: s.img, title: String(s.title || '').slice(0, 120), key: String(s.key || ''), at: +s.at || Date.now() });
}
// Al arrancar: si hay una restauración pendiente y localStorage no la tiene completa, se reescribe y se recarga una vez.
export async function applyPendingRestore() {
  let rec; try { const d = await db(); rec = await new Promise(res => { const q = d.transaction('shots').objectStore('shots').get('__restore__'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch { return false; }
  if (!rec || !rec.data) return false;
  let missing = false; for (const [k, v] of Object.entries(rec.data)) { const j = JSON.stringify(v); if (localStorage.getItem(PREFIX + k) !== j) { localStorage.setItem(PREFIX + k, j); missing = true; } }
  if (!missing || (rec.tries || 0) >= 2) { try { await shotDel('__restore__'); } catch { } return false; } // como mucho 2 reintentos (sin bucles si localStorage no guarda)
  try { await shotPut({ ...rec, tries: (rec.tries || 0) + 1 }); } catch { }
  setTimeout(() => location.reload(), 300); return true;
}
export async function wipeAll() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
  try { const d = await db(); await new Promise(res => { const t = d.transaction('shots', 'readwrite'); t.objectStore('shots').clear(); t.oncomplete = res; }); } catch { }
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
