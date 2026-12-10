import { Viewer } from '../src/scene.js';
import { STRUCT } from '../src/data/meta.js';
const q = new URLSearchParams(location.search);
const host = document.getElementById('v'), ov = document.getElementById('o');
const v = new Viewer(host, ov, { meta: k => { const s = STRUCT[k]; return s && { ...s, name: s.es }; } });
window.v = v;
const buf = await (await fetch('../assets/' + (q.get('sex') || 'male') + '-full.glb')).arrayBuffer();
let bin = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 8192) bin += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
await v.load(q.get('sex') || 'male', 'full', btoa(bin));
const only = q.get('only'), hide = (q.get('hide') || '').split(',');
for (const s of v.S.values()) { const meta = STRUCT[s.key]; if (!meta) console.log('NO META', s.key); }
if (only) v.isolate([...v.S.keys()].filter(k => only.split(',').some(o => k === o || k.startsWith(o) || v.S.get(k).sys === o)));
for (const h of hide) for (const s of v.S.values()) if (s.sys === h || s.key === h) v.setHidden(s.key, true);
if (q.get('preg')) v.setPregnancy(true, +q.get('preg'));
if (q.get('peel')) v.setPeel(+q.get('peel'));
v.setLabels(false);
const cy = +(q.get('cy') || 0.9), d = +(q.get('d') || 3.3); const side = q.get('side');
v.controls.target.set(0, cy, 0); v.camera.position.set(side ? d : 0, cy, side ? 0 : d); v.controls.update(); v.dirty();
setTimeout(() => { window.done = true; }, 400);
