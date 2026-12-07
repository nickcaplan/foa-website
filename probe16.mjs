import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const MIME={'.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.css':'text/css','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain'};
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.setHeader('Content-Type',MIME[path.extname(p)]||'application/octet-stream');r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
for(const route of ['/','/newsletter/','/get-involved/']){
  const pg=await b.newPage({viewport:{width:320,height:900}});
  await pg.goto(`http://127.0.0.1:${port}${route}`);
  await pg.evaluate(()=>{const rej=[...document.querySelectorAll('button')].find(x=>/reject/i.test(x.textContent));if(rej)rej.click()});
  await pg.waitForTimeout(100);
  const r0=await pg.evaluate(()=>{
    const m=document.querySelector('.menu-toggle');
    const cs=getComputedStyle(m);
    const h=document.querySelector('.site-header');
    const hcs=getComputedStyle(h);
    return {menuPos:cs.position,headerPos:hcs.position,menuTop:Math.round(m.getBoundingClientRect().top)};
  });
  await pg.evaluate(()=>window.scrollTo(0,400));
  await pg.waitForTimeout(80);
  const r1=await pg.evaluate(()=>Math.round(document.querySelector('.menu-toggle').getBoundingClientRect().top));
  console.log(route, JSON.stringify(r0), 'menuTop after scroll400:', r1);
  await pg.close();
}
await b.close();srv.close();
