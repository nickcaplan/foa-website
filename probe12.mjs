import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
for(const w of [320,390]){
  const pg=await b.newPage({viewport:{width:w,height:1400}});
  await pg.goto(`http://127.0.0.1:${port}/`);
  await pg.evaluate(()=>{document.documentElement.style.fontSize='32px'});
  await pg.evaluate(async()=>{await document.fonts.ready});
  await pg.waitForTimeout(150);
  const r=await pg.evaluate(()=>{
    const caps=[...document.querySelectorAll('.thanks-hero__photos figcaption')];
    const range=document.createRange();
    const out=[];
    for(const c of caps){
      const cs=getComputedStyle(c);
      const boxW=c.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
      const t=c.firstChild;
      const words=[];
      const oldWS=c.style.whiteSpace;c.style.whiteSpace='nowrap';
      for(const m of t.textContent.matchAll(/\S+/g)){
        range.setStart(t,m.index);range.setEnd(t,m.index+m[0].length);
        words.push([m[0],Math.round(range.getBoundingClientRect().width*10)/10]);
      }
      c.style.whiteSpace=oldWS;
      out.push({cap:c.textContent,boxW:Math.round(boxW*10)/10,words});
    }
    return out;
  });
  console.log(`width ${w}:`,JSON.stringify(r));
  await pg.close();
}
await b.close();srv.close();
