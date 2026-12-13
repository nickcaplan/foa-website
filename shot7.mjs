import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const MIME={'.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.css':'text/css','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain'};
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.setHeader('Content-Type',MIME[path.extname(p)]||'application/octet-stream');r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
for(const [w,z] of [[320,1],[390,1],[1280,1],[320,2],[390,2]]){
  const pg=await b.newPage({viewport:{width:w,height:1000}});
  await pg.goto(`http://127.0.0.1:${port}/`);
  await pg.addInitScript(()=>localStorage.setItem('foa-cookie-preferences','essential'));
  await pg.evaluate(()=>{
    const rej=[...document.querySelectorAll('button')].find(x=>/reject/i.test(x.textContent));if(rej)rej.click();
    const sk=document.querySelector('.skip-link');if(sk)sk.style.display='none';
  });
  if(z===2) await pg.evaluate(()=>{document.documentElement.style.fontSize='32px'});
  await pg.evaluate(async()=>{await document.fonts.ready});
  await pg.waitForTimeout(200);
  const hero=await pg.$('[data-homepage-thanks]');
  await hero.screenshot({path:`/tmp/w/s287k-${w}${z===2?'-x2':''}.png`});
  await pg.close();
}
await b.close();

const b2=await chromium.launch();
for(const w of [390,1280]){
  const pg=await b2.newPage({viewport:{width:w,height:1200}});
  await pg.goto(`http://127.0.0.1:${port}/`);
  await pg.evaluate(()=>{const rej=[...document.querySelectorAll('button')].find(x=>/reject/i.test(x.textContent));if(rej)rej.click();const sk=document.querySelector('.skip-link');if(sk)sk.style.display='none'});
  await pg.evaluate(async()=>{await document.fonts.ready});
  await pg.waitForTimeout(200);
  const grid=await pg.$('.thanks-hero__photos');
  await grid.screenshot({path:`/tmp/w/s287k-grid-${w}.png`});
  await pg.close();
}
await b2.close();

srv.close();
console.log('done');
