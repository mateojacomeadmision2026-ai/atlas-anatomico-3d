import test from 'node:test';
import assert from 'node:assert/strict';
import {setCatalog,validateBackup} from '../src/core/validation.js';
import {restoreBackup} from '../src/notebook.js';
setCatalog({heart:{base:'heart'}},{iam:{}},{cv:{}},[['torax']]);
const good={app:'atlas-anatomico-3d',format:1,shots:[],data:{prog:{heart:{s:1,c:0,w:0,t:10}},fc:{'s:heart':{ef:2.5,n:0,iv:0,due:0}},hist:[{k:'heart',t:1}],lists:{Curso:['heart']},theme:'dark',gfx:'ligero',ai:{provider:'none',url:'',model:''},views:[{st:{peel:1,cam:{p:[1,2,3],t:[0,0,0]}},name:'A',sex:'male',at:0}]}};
test('copia 5.1 y campos opcionales',()=>assert.deepEqual(validateBackup(good).errors,[]));
for(const [k,v] of Object.entries({prog:{heart:null},notes:{heart:0},favs:['inexistente'],fc:{'s:heart':{}},hist:[null],lists:JSON.parse('{"__proto__":[]}'),theme:'otro',ai:{provider:'ollama',url:'javascript:x'},exams:[{n:0}],views:[{st:null}],gfx:[],games:null,studyTime:{hoy:1},goal:{daily:-2}}))test('rechaza '+k,()=>assert.equal(validateBackup({...good,data:{[k]:v}}).ok,false));
test('copia incompleta, corrupta y captura inyectada no inician escritura',async()=>{
 for(const o of [null,{}, {...good,shots:undefined},{...good,shots:[{id:'x" onload="',img:'data:image/jpeg;base64,YWJj'}]},{...good,shots:[{id:'c1',img:'data:image/png;base64,YWJj'}]}]){
 assert.equal(validateBackup(o).ok,false);await assert.rejects(restoreBackup(o),e=>!(e instanceof ReferenceError))}
});
