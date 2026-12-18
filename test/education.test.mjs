import test from 'node:test';
import assert from 'node:assert/strict';
import {practice,partner,scores} from '../src/education/practice.js';
test('práctica sin lateralidades en revisión y resultado por sistema',()=>{
 const s={a:{side:'l',es:'A',base:'x'},b:{side:'r',es:'B',base:'x'},c:{review:true}},keys=Object.keys(s);
 const v={S:new Map(keys.map(k=>[k,{detail:true,radius:.03,layer:2}]))};
 assert.equal(partner('a',s,v),'b');assert.equal(practice('inverse',keys,s,v,x=>x).opts.length,2);
 assert.equal(practice('dissect',keys,s,v,x=>x).dissect,true);
 assert.deepEqual(scores([{sys:'mus',ok:true},{sys:'mus',ok:false}]),[['mus',[1,2]]]);
});
