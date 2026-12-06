import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
for(const w of [320,390]){
 const pg=await b.newPage({viewport:{width:w,height:1200}});
 await pg.goto(`http://127.0.0.1:${port}/`);
 await pg.evaluate(()=>document.fonts.ready);
 const r=await pg.evaluate(()=>{
  const out={};
  document.querySelectorAll('.thanks-hero__actions .button').forEach((a,i)=>{
   const w=a.querySelector('.cta-word');
   const st=getComputedStyle(w); const nowrap=st.whiteSpace;
   w.style.whiteSpace='nowrap';
   out['btn'+i]={labelNowrap:Math.round(w.getBoundingClientRect().width*10)/10,btnW:Math.round(a.getBoundingClientRect().width*10)/10,pad:getComputedStyle(a).paddingInline,fs:getComputedStyle(a).fontSize};
   w.style.whiteSpace=nowrap;
  });
  return out;
 });
 console.log(w,JSON.stringify(r));
 await pg.close();
}
await b.close();srv.close();
