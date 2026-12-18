import {Scale,distribution} from '../src/renderer/performance.js';
import test from 'node:test';
import assert from 'node:assert/strict';
test('escala solo tras presión sostenida, revierte si no ayuda',()=>{
 const s=new Scale(),run=(n,t)=>{while(n--)s.sample(t)};
 run(23,40);assert.equal(s.scale,1);run(1,40);assert.equal(s.scale,.94);
 run(12,41);assert.equal(s.scale,1);run(48,39);assert.equal(s.scale,1);
 s.reset();run(24,40);run(12,24);assert.equal(s.scale,.94);
 run(24,16);assert.equal(s.scale,1);assert.equal(distribution([10,20,15]).p50,15);
});
