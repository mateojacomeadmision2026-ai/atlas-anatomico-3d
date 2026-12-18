import test from 'node:test';
import assert from 'node:assert/strict';
import {tissueOf,TISSUE} from '../src/materials.js';
test('los vasos conservan su tipo junto a órganos',()=>{
 for(const [en,kind,sys,name] of [['Cerebellar artery','artery','cv','artery'],['Mitral valve','organ','cv','valve'],['Left ventricle','organ','cv','myocardium'],['Cerebellum','brain','snc','cerebellum'],['Urinary bladder','organ','uri','bladder'],['Liver','organ','dig','liver']]){
 assert.equal(tissueOf({en,kind,sys}),name);assert.ok(TISSUE[name].r>0)}
});
