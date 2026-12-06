import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
const out={};
for(const w of [320,360,375,390,412,430]){
  for(const zoom of [1,2]){
    const pg=await b.newPage({viewport:{width:w,height:1400}});
    await pg.goto(`http://127.0.0.1:${port}/`);
    if(zoom===2) await pg.evaluate(()=>{document.documentElement.style.fontSize='32px'});
    await pg.waitForTimeout(120);
    const r=await pg.evaluate(()=>{
      const caps=[...document.querySelectorAll('.thanks-hero__photos figcaption')];
      const figs=[...document.querySelectorAll('.thanks-hero__photos figure')];
      const capInfo=caps.map(c=>{
        const cs=getComputedStyle(c);
        // natural height: temporarily unset fixed height
        const oldH=c.style.height;c.style.height='auto';
        const natural=c.scrollHeight;
        c.style.height=oldH;
        const lh=parseFloat(cs.lineHeight);
        return {h:Math.round(c.clientHeight*10)/10,sw_c:c.scrollWidth-c.clientWidth,sh_c:c.scrollHeight-c.clientHeight,natural,lines:Math.round(natural/lh*10)/10,lh:Math.round(lh*10)/10};
      });
      return {caps:capInfo,figs:figs.map(f=>Math.round(f.getBoundingClientRect().height*10)/10),docOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
    });
    out[`${w}x${zoom}`]=r;
    await pg.close();
  }
}
console.log(JSON.stringify(out,null,1));
await b.close();srv.close();
