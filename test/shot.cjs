const { chromium } = require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
(async()=>{ const root=path.join(__dirname,'..'); const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.statusCode=404;return s.end();} s.setHeader('content-type',f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'application/octet-stream'); s.end(d);});}).listen(8124);
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const p=await b.newPage({viewport:{width:1000,height:900}});
 p.on('console',m=>console.log('console:',m.text().slice(0,300))); p.on('pageerror',e=>console.log('PAGEERR',e.message));
 const shots=JSON.parse(process.argv[2]);
 for (const [q,out] of shots) { await p.goto('http://localhost:8124/test/'+(process.env.PAGE||'index.html')+'?'+q); await p.waitForFunction('window.done',{timeout:90000}); await p.waitForTimeout(500); await p.screenshot({path:out}); }
 await b.close(); srv.close(); })();
