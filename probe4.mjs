import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
const pg=await b.newPage({viewport:{width:320,height:1200}});
await pg.goto(`http://127.0.0.1:${port}/`);
const rules=await pg.evaluate(()=>{
 const a=document.querySelector('.thanks-hero__actions .button');
 const out=[];
 for(const sheet of document.styleSheets){
  let rs; try{rs=sheet.cssRules}catch(e){continue}
  const walk=(list,media)=>{for(const r of list){
   if(r.cssRules){walk(r.cssRules,(media?media+' & ':'')+r.conditionText);continue}
   if(r.selectorText&&a.matches(r.selectorText)&&(r.style.fontSize||r.style.padding))out.push(((media||'top')+' :: '+r.selectorText+' { fs:'+r.style.fontSize+' pad:'+r.style.padding+' }'));
  }};
  walk(rs,'');
 }
 return out;
});
console.log(rules.join('\n'));
await b.close();srv.close();
