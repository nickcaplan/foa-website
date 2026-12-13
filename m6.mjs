import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}const t={'.css':'text/css','.html':'text/html','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.avif':'image/avif','.jpg':'image/jpeg'};r.setHeader('content-type',t[path.extname(p)]||'application/octet-stream');r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
for(const width of [320,390,1280]){
 const pg=await b.newPage({viewport:{width,height:1200}});
 await pg.goto(`http://127.0.0.1:${port}/`);
 await pg.evaluate(()=>document.fonts.ready);
 const btns=await pg.evaluate(()=>[...document.querySelectorAll('.thanks-hero__actions .button')].map(a=>{
  const r=a.getBoundingClientRect();
  const walker=document.createTreeWalker(a,NodeFilter.SHOW_TEXT);let n,rects=[];
  while((n=walker.nextNode())){if(!n.textContent.trim()||n.parentElement.closest('.visually-hidden,[aria-hidden="true"]'))continue;const rng=document.createRange();rng.selectNodeContents(n);rects.push(...rng.getClientRects())}
  const lines=new Set(rects.map(x=>Math.round(x.top))).size;
  const ic=a.querySelector('.cta-icon svg').getBoundingClientRect();
  return{t:a.textContent.trim().slice(0,26),h:Math.round(r.height*10)/10,w:Math.round(r.width*10)/10,lines,iconR:Math.round((r.right-ic.right)*10)/10,iconDY:Math.round(((ic.top+ic.bottom)/2-(r.top+r.bottom)/2)*10)/10};
 }));
 console.log(width,JSON.stringify(btns));
 await pg.close();
}
await b.close();srv.close();
