// Prepara archivos locales. No cambia ramas, configuración de Pages ni remotos.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {strict as assert} from 'node:assert';
const root=fileURLToPath(new URL('../',import.meta.url));
const previous='d59f7693180efdc19a75b08ce39faa205cf68edf';
const resources=['index.html','icon.svg','manifest.webmanifest',
 ...['male-lite','female-lite','male-full','female-full','detail-male','z-male'].map(k=>'packs/'+k+'.bin')];
const files=[...resources,'.nojekyll','atlas-anatomico-3d-standalone.html','sw.js'];
const sha=(v,encoding='base64')=>createHash('sha256').update(v).digest(encoding);
const rollback=process.argv.includes('--rollback');
const folder=join(root,'dist',rollback?'recuperacion-5.1':'pwa');
const read=name=>readFileSync(join(folder,name));
if(rollback){
 if(existsSync(folder))throw Error('El directorio de recuperación ya existe. Comprueba su contenido antes de moverlo.');
 const snapshots=resources.concat(['.nojekyll','atlas-anatomico-3d-standalone.html']).map(file=>[
   file,execFileSync('git',['show',previous+':'+file],{cwd:root,maxBuffer:32*1024*1024})]);
 mkdirSync(join(folder,'packs'),{recursive:true});
 for(const [file,data] of snapshots)writeFileSync(join(folder,file),data);
 const manifest=Object.fromEntries(resources.map(file=>[file,sha(read(file))]));
 const sw=readFileSync(join(root,'src/workers/offline.js'),'utf8');
 const build='5.1-recuperacion-'+sha(JSON.stringify(manifest)+sw).slice(0,20);
 writeFileSync(join(folder,'sw.js'),'const MANIFEST='+JSON.stringify(manifest)+',BUILD='+JSON.stringify(build)+';\n'+sw);
}
const sw=read('sw.js').toString();
const manifest=JSON.parse(sw.match(/^const MANIFEST=(.+),BUILD=/)[1]);
assert(sw.includes("const prefix='corpus3d:'+scope+':'"));
assert.deepEqual(Object.keys(manifest).sort(),resources.slice().sort());
for(const file of resources)assert.equal(sha(read(file)),manifest[file],file);
assert.equal(JSON.parse(read('manifest.webmanifest')).scope,'./');
assert.equal((read('atlas-anatomico-3d-standalone.html').toString().match(/id="glb-/g)||[]).length,6);
for(const file of files)console.log(sha(read(file),'hex')+'  '+file);
