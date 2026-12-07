import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
const pg=await b.newPage({viewport:{width:320,height:1200}});
await pg.goto(`http://127.0.0.1:${port}/`);
const info=await pg.evaluate(()=>{
 const body=document.querySelector('.thanks-hero__body');
 const g=document.querySelector('.thanks-hero__actions');
 const a=g.querySelector('.button');
 return {mm23:matchMedia('(width<=23rem)').matches,bodyPad:getComputedStyle(body).paddingInline,gridW:getComputedStyle(g).width,gridDisp:getComputedStyle(g).display,btnPad:getComputedStyle(a).paddingInline,innerW:innerWidth,docW:document.documentElement.clientWidth};
});
console.log(JSON.stringify(info));
await b.close();srv.close();
