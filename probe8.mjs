import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
const pg=await b.newPage({viewport:{width:320,height:1200}});
await pg.goto(`http://127.0.0.1:${port}/`);
const info=await pg.evaluate(()=>{
 const g=document.querySelector('.thanks-hero__actions');
 const cs=getComputedStyle(g);
 return {w:cs.width,mm:matchMedia('(width<=26rem)').matches,matchesSel:g.matches('.thanks-hero .thanks-hero__actions'),mw:cs.minWidth,disp:cs.display,html:document.documentElement.outerHTML.includes('thanks-hero__actions{width:100%')};
});
console.log(JSON.stringify(info));
await b.close();srv.close();
