import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const MIME={'.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.css':'text/css','.js':'text/javascript'};
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.setHeader('Content-Type',MIME[path.extname(p)]||'application/octet-stream');r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
// clip/equality at all widths/zooms
for(const w of [320,360,375,390,412,430]){
  for(const z of [1,2]){
    const pg=await b.newPage({viewport:{width:w,height:1400}});
    await pg.goto(`http://127.0.0.1:${port}/`);
    if(z===2) await pg.evaluate(()=>{document.documentElement.style.fontSize='32px'});
    await pg.waitForTimeout(100);
    const r=await pg.evaluate(()=>{
      const caps=[...document.querySelectorAll('.thanks-hero__photos figcaption')];
      const figs=[...document.querySelectorAll('.thanks-hero__photos figure')];
      const h=document.querySelector('.thanks-hero h1');
      const rg=document.createRange();rg.selectNodeContents(h);
      return {sw:Math.max(...caps.map(c=>c.scrollWidth-c.clientWidth)),sh:Math.max(...caps.map(c=>c.scrollHeight-c.clientHeight)),figs:figs.map(f=>Math.round(f.getBoundingClientRect().height*10)/10),docOv:document.documentElement.scrollWidth-document.documentElement.clientWidth,hLines:new Set([...rg.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.y))).size};
    });
    console.log(`${w}x${z}: sw=${r.sw} sh=${r.sh} figSpread=${Math.round((Math.max(...r.figs)-Math.min(...r.figs))*10)/10} docOv=${r.docOv} hLines=${r.hLines}`);
    await pg.close();
  }
}
// first paint: bottom of first polaroid row vs viewport height
for(const [w,h] of [[320,568],[390,844]]){
  const pg=await b.newPage({viewport:{width:w,height:h}});
  await pg.goto(`http://127.0.0.1:${port}/`);
  await pg.evaluate(()=>{const rej=[...document.querySelectorAll('button')].find(x=>/reject/i.test(x.textContent));if(rej)rej.click();const sk=document.querySelector('.skip-link');if(sk)sk.style.display='none'});
  await pg.waitForTimeout(150);
  const r=await pg.evaluate(()=>{
    const row=[...document.querySelectorAll('.thanks-hero__photos figure')].slice(0,2);
    const bottom=Math.max(...row.map(f=>f.getBoundingClientRect().bottom));
    return {rowBottom:Math.round(bottom),vh:innerHeight};
  });
  console.log(`firstpaint ${w}x${h}: first row bottom=${r.rowBottom} vh=${r.vh} visible=${r.rowBottom<=r.vh}`);
  await pg.screenshot({path:`/tmp/w/s287i-${w}-firstpaint.png`});
  await pg.close();
}
await b.close();srv.close();
