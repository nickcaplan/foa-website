import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
const pg=await b.newPage({viewport:{width:320,height:1200}});
await pg.goto(`http://127.0.0.1:${port}/`);
const out=await pg.evaluate(()=>{
 const a=document.querySelector('.thanks-hero__actions .button');
 const lines=[];
 let total=0;
 for(const sheet of document.styleSheets){
  let rs; try{rs=sheet.cssRules}catch(e){lines.push('ERR '+e.message);continue}
  const walk=(list,ctx)=>{for(const r of list){
   total++;
   if(!r.selectorText){if(r.cssRules&&r.cssRules.length)walk(r.cssRules,ctx+' | '+(r.conditionText||r.cssText.slice(0,30)));continue}
   let m=false; try{m=a.matches(r.selectorText)}catch(e){}
   if(m&&(r.style.fontSize||r.style.padding||r.style.paddingLeft||r.style.paddingInline||r.style.paddingInlineStart))lines.push(ctx+' :: '+r.cssText);
  }};
  walk(rs,'');
 }
 return {total,lines};
});
console.log('total rules',out.total); console.log(out.lines.join('\n'));
await b.close();srv.close();
