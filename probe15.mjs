import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const MIME={'.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.css':'text/css','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain'};
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.setHeader('Content-Type',MIME[path.extname(p)]||'application/octet-stream');r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
for(const [w,z,scroll] of [[320,1,0],[320,2,0],[320,1,300],[320,2,300]]){
  const pg=await b.newPage({viewport:{width:w,height:900}});
  await pg.goto(`http://127.0.0.1:${port}/`);
  await pg.evaluate(()=>{const rej=[...document.querySelectorAll('button')].find(x=>/reject/i.test(x.textContent));if(rej)rej.click();const sk=document.querySelector('.skip-link');if(sk)sk.style.display='none'});
  if(z===2) await pg.evaluate(()=>{document.documentElement.style.fontSize='32px'});
  await pg.evaluate(async()=>{await document.fonts.ready});
  await pg.waitForTimeout(120);
  await pg.evaluate(y=>window.scrollTo(0,y),scroll);
  await pg.waitForTimeout(80);
  const r=await pg.evaluate(()=>{
    const h=document.querySelector('.thanks-hero h1').getBoundingClientRect();
    const m=document.querySelector('.menu-toggle').getBoundingClientRect();
    const hero=document.querySelector('.thanks-hero').getBoundingClientRect();
    const ov=(a,b)=>!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
    return {h1top:Math.round(h.top),h1bottom:Math.round(h.bottom),menuTop:Math.round(m.top),menuBottom:Math.round(m.bottom),heroTop:Math.round(hero.top),overlap:ov(h,m)};
  });
  console.log(`320 z${z} scroll${scroll}`, JSON.stringify(r));
  await pg.close();
}
await b.close();srv.close();
