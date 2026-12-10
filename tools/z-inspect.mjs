// Inspección del paquete Z-Anatomy (Svitylo 1.2.0): mapea _ID -> estructura y compara cajas con el modelo base.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import fs from 'fs';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const R = process.argv[2];
const m = JSON.parse(fs.readFileSync(`${R}/manifest.json`));
const en = JSON.parse(fs.readFileSync(`${R}/names/en.json`));
console.log('en keys', Object.keys(en), JSON.stringify(Object.entries(en.names || en.entries || {}).slice(0, 2)).slice(0, 400));
const ch = m.chunks.find(c => c.id.startsWith('skeletal'));
console.log(JSON.stringify(ch).slice(0, 400));
const doc = await io.read(`${R}/${ch.files.economy.path}`);
const node = doc.getRoot().listNodes().find(n => n.getMesh());
const prim = node.getMesh().listPrimitives()[0];
console.log('attrs', prim.listSemantics(), 'extras', JSON.stringify(node.getExtras()).slice(0, 300), 'meshExtras', JSON.stringify(node.getMesh().getExtras()).slice(0, 300), JSON.stringify(doc.getRoot().getExtras()).slice(0, 300));
const ida = prim.getAttribute('_ID'); console.log('_ID type', ida.getType(), ida.getComponentType(), ida.getNormalized(), 'count', ida.getCount());
const e = []; const ids = new Set(); for (let i = 0; i < ida.getCount(); i += 50) { ida.getElement(i, e); ids.add(e.join(',')); }
console.log('sample ids', [...ids].slice(0, 20));
console.log('structures with meshes in range', m.structures.filter(s => s.meshes && s.meshes.some(x => x >= ch.meshStart && x < ch.meshStart + ch.meshCount)).slice(0, 5).map(s => s.id + ':' + s.meshes));
