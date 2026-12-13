import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
const pg=await b.newPage({viewport:{width:320,height:1200}});
await pg.goto(`http://127.0.0.1:${port}/`);
const out=await pg.evaluate(()=>{
 const g=document.querySelector('.thanks-hero__actions');
 const lines=[];
 for(const sheet of document.styleSheets){
  let rs; try{rs=sheet.cssRules}catch(e){continue}
  const walk=(list,ctx)=>{for(const r of list){
   if(!r.selectorText){if(r.cssRules&&r.cssRules.length)walk(r.cssRules,(r.conditionText||'?'));continue}
   let m=false; try{m=g.matches(r.selectorText)}catch(e){}
   if(m&&r.style.width)lines.push(ctx+' :: '+r.selectorText+' { w:'+r.style.width+' d:'+r.style.display+' }');
  }};
  walk(rs,'');
 }
 return lines;
});
console.log(out.join('\n'));
await b.close();srv.close();
