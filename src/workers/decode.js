import {unpackDetail} from '../renderer/codec.js';
self.onmessage=async({data})=>{
 try{
  const parts=[...await unpackDetail(data)];
  const buffers=parts.flatMap(p=>[p.pos.buffer,p.idx.buffer,...(p.low?[p.low.buffer]:[])]);
  self.postMessage({parts},buffers);
 }catch(e){self.postMessage({error:e.message})}
};
