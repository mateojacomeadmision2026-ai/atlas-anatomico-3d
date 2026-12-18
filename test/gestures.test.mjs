import {gestures} from '../src/interaction/gestures.js';
import test from 'node:test';
import assert from 'node:assert/strict';
test('no selecciona tras un gesto múltiple o cancelado, doble toque enfoca',()=>{
 const canvas=new EventTarget(),events=[];
 const send=(type,pointerId=1)=>canvas.dispatchEvent(Object.assign(new Event('pointer'+type),{clientX:50,clientY:50,button:0,pointerId}));
 const off=gestures({renderer:{domElement:canvas},pickAt:()=>({key:'heart'}),opts:{onPick:()=>events.push('tap'),onDouble:()=>events.push('focus')}});
 send('down');send('down',2);send('up',2);send('up');send('down');send('cancel');send('up');assert.deepEqual(events,[]);
 send('down');send('up');send('down');send('up');assert.deepEqual(events,['tap','focus']);off()
});
