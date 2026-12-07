import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const MIME={'.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.css':'text/css','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain'};
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.setHeader('Content-Type',MIME[path.extname(p)]||'application/octet-stream');r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
for(const w of [320,360,390]){
  const pg=await b.newPage({viewport:{width:w,height:900}});
  await pg.goto(`http://127.0.0.1:${port}/`);
  await pg.evaluate(()=>{const rej=[...document.querySelectorAll('button')].find(x=>/reject/i.test(x.textContent));if(rej)rej.click();const sk=document.querySelector('.skip-link');if(sk)sk.style.display='none'});
  await pg.evaluate(async()=>{await document.fonts.ready});
  await pg.waitForTimeout(150);
  const r=await pg.evaluate(()=>{
    const h=document.querySelector('.thanks-hero h1').getBoundingClientRect();
    const rg=document.createRange();rg.selectNodeContents(document.querySelector('.thanks-hero h1'));
    const lines=[...rg.getClientRects()].filter(x=>x.width>0);
    const m=document.querySelector('.menu-toggle').getBoundingClientRect();
    const header=document.querySelector('.site-header').getBoundingClientRect();
    const hero=document.querySelector('.thanks-hero').getBoundingClientRect();
    const ov=(a,b)=>!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
    return {h1:{x:Math.round(h.x),y:Math.round(h.y),w:Math.round(h.width),h:Math.round(h.height)},lines:lines.map(l=>({x:Math.round(l.x),y:Math.round(l.y),w:Math.round(l.width),bottom:Math.round(l.bottom)})),menu:{x:Math.round(m.x),y:Math.round(m.y),right:Math.round(m.right),bottom:Math.round(m.bottom)},header:{bottom:Math.round(header.bottom)},heroTop:Math.round(hero.top),lineOverlapsMenu:lines.some(l=>ov(l,m)),headerPosition:getComputedStyle(document.querySelector('.site-header')).position};
  });
  console.log(w, JSON.stringify(r));
  await pg.close();
}
await b.close();srv.close();
