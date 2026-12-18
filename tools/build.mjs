// Construye un único HTML autocontenido: JS + CSS + modelos (códec meshoptimizer «MO1» + gzip, o el formato antiguo) en base64.
import { createHash } from 'node:crypto';
const digest=data=>createHash('sha256').update(data).digest('base64');
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const worker=await esbuild.build({entryPoints:[path.join(root,'src/workers/decode.js')],bundle:true,minify:true,format:'iife',target:['es2020','safari15'],write:false});
const r = await esbuild.build({define:{ATLAS_WORKER:JSON.stringify(worker.outputFiles[0].text)}, entryPoints: [path.join(root, 'src/main.js')], bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15'], write: false, legalComments: 'none', charset: 'utf8' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync(path.join(root, 'src/ui.css'), 'utf8');
const glb = (n) => `<script type="text/plain" id="glb-${n}">${fs.readFileSync(path.join(root, 'assets', n + (fs.existsSync(path.join(root, 'assets', n + '.mo.gz')) ? '.mo.gz' : '.bin.gz'))).toString('base64')}</script>`;
const head = `<title>Atlas Anatómico 3D</title>
<meta name="description" content="Atlas 3D interactivo de anatomía humana (hombre y mujer) con tutor quirúrgico, enfermedades y modos de estudio.">
<meta name="theme-color" content="#f5f5f7">
<style>${css}</style>`;
// Atribución visible en el propio archivo (CC BY 4.0)
const notices=['ATTRIBUTION-svitylo.md','ATTRIBUTION-open-anatomy-3d.md'].map(n=>fs.readFileSync(path.join(root,'assets',n),'utf8')).join('\n').replace(/--/g,'—');
const credit = `<!-- ${notices} -->\n<!-- Modelos: BodyParts3D © DBCLS (CC BY 4.0); HRA 3D Reference Organs, HuBMAP (CC BY 4.0); MakeHuman (CC0); preparados por open-anatomy-3d (CC BY 4.0) y modificados (simplificación, estructuras procedurales). Piezas adicionales: Z-Anatomy (Svitylo 3D Anatomy Data 1.2.0), CC BY-SA 4.0; mallas derivadas compartidas bajo CC BY-SA 4.0. Three.js, fflate y meshoptimizer: MIT. -->`;
const body = `${head}\n${credit}\n${['male-lite', 'female-lite', 'male-full', 'female-full', 'detail-male', 'z-male'].map(glb).join('\n')}\n<script>${js}</script>`;
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/atlas-anatomico-3d.html'), body);
// versión independiente con esqueleto completo (para abrir con doble clic sin la plataforma)
const full = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${head}</head><body>${credit}\n${['male-lite', 'female-lite', 'male-full', 'female-full', 'detail-male', 'z-male'].map(glb).join('\n')}\n<script>${js}</script></body></html>`;
fs.writeFileSync(path.join(root, 'dist/atlas-anatomico-3d-standalone.html'), full);
console.log('JS', (js.length / 1024).toFixed(0) + ' KB', 'total', (body.length / 1048576).toFixed(2) + ' MB');
// ---------- versión PWA: instalable y disponible sin conexión en visitas posteriores (service worker con precaché) ----------
const VERSION = JSON.parse(fs.readFileSync(path.join(root, 'package.json'))).version;
const pwaDir = path.join(root, 'dist/pwa'); fs.rmSync(pwaDir, { recursive: true, force: true }); fs.mkdirSync(path.join(pwaDir, 'packs'), { recursive: true });
// versión web (PWA / GitHub Pages): los modelos van como binarios aparte (sin base64), descargados en paralelo y precacheados
const PACKS = ['male-lite', 'female-lite', 'male-full', 'female-full', 'detail-male', 'z-male'];
const packFile = n => path.join(root, 'assets', n + (fs.existsSync(path.join(root, 'assets', n + '.mo.gz')) ? '.mo.gz' : '.bin.gz'));
for (const n of PACKS) fs.copyFileSync(packFile(n), path.join(pwaDir, 'packs', n + '.bin'));
fs.copyFileSync(path.join(root, 'dist/atlas-anatomico-3d-standalone.html'), path.join(pwaDir, 'atlas-anatomico-3d-standalone.html'));
fs.writeFileSync(path.join(pwaDir, '.nojekyll'), '');
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#0a84ff"/><g fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round"><circle cx="256" cy="170" r="64"/><path d="M152 290c28 22 66 34 104 34s76-12 104-34M256 324v120M192 444h128"/></g></svg>`;
fs.writeFileSync(path.join(pwaDir, 'icon.svg'), icon);
fs.writeFileSync(path.join(pwaDir, 'manifest.webmanifest'), JSON.stringify({ name: 'CORPUS 3D · Atlas anatómico', short_name: 'CORPUS 3D', lang: 'es', start_url: './index.html', scope: './', display: 'standalone',
  background_color: '#000000', theme_color: '#000000', description: 'Atlas 3D de anatomía humana para estudiantes de Medicina. Funciona sin conexión.', icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }] }, null, 1));
const hashes=Object.fromEntries(PACKS.map(n=>[n,digest(fs.readFileSync(packFile(n)))]));
const swReg = `<script>if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
 const register=()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>{window.__swReady=r}).catch(e=>console.warn('SW',e));
 if(window.__atlasLoaded||window.atlas?.viewer.isNull)register();else addEventListener('atlas-loaded',register,{once:true});
}</` + `script>`;
const web = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${head}</head><body>${credit}\n<script>window.__ATLAS_PACKS = 'packs/';window.__hashes=${JSON.stringify(hashes)};</` + `script>\n<script>${js}</script></body></html>`;
const pwa = web.replace('<head>', '<head><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.svg"><link rel="apple-touch-icon" href="icon.svg"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#000000">');
const pwa2 = pwa.slice(0, pwa.lastIndexOf('</body>')) + swReg + pwa.slice(pwa.lastIndexOf('</body>'));
fs.writeFileSync(path.join(pwaDir, 'index.html'), pwa2);
console.log('PWA', path.relative(root, pwaDir), 'index.html', (pwa2.length / 1048576).toFixed(2) + ' MB +', PACKS.length, 'modelos', (PACKS.reduce((a, n) => a + fs.statSync(packFile(n)).size, 0) / 1048576).toFixed(2) + ' MB');

const manifest=Object.fromEntries(['index.html','icon.svg','manifest.webmanifest',...PACKS.map(n=>'packs/'+n+'.bin')].map(n=>[n,digest(fs.readFileSync(path.join(pwaDir,n)))]));
const sw=fs.readFileSync(path.join(root,'src/workers/offline.js'),'utf8');
const stamp=VERSION+'-'+digest(JSON.stringify(manifest)+sw).slice(0,20);
fs.writeFileSync(path.join(pwaDir,'sw.js'),`const MANIFEST=${JSON.stringify(manifest)},BUILD=${JSON.stringify(stamp)};\n${sw}`);
