import * as THREE from 'three';
import { decodePack } from '../src/scene.js';
const q = new URLSearchParams(location.search);
const r = new THREE.WebGLRenderer({ antialias: true }); r.setSize(1000, 900); document.getElementById("v").appendChild(r.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xeeeeee);
scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.8)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(1, 2, 3); scene.add(dl);
const cat = Object.fromEntries((await (await fetch('allparts.json')).json()).map(x => [x.key, x]));
const buf = new Uint8Array(await (await fetch('../assets/detail-' + (q.get('sex') || 'male') + '.bin.gz')).arrayBuffer());
let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
const kinds = (q.get('kinds') || 'bone,tooth').split(',');
for (const p of decodePack(btoa(bin))) {
  const c = cat[p.name]; if (!c || !kinds.includes(c.kind)) continue;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setIndex(new THREE.BufferAttribute(p.idx, 1)); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c.color, roughness: .6 })));
}
const cy = +(q.get('cy') || 1), d = +(q.get('d') || 2.5); const cam = new THREE.PerspectiveCamera(30, 1000 / 900, 0.01, 10);
const side = q.get('side'); cam.position.set(side ? d : 0, cy, side ? 0 : d); cam.lookAt(0, cy, 0); r.render(scene, cam); window.done = true;
