import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
const pg=await b.newPage({viewport:{width:320,height:1200}});
await pg.goto(`http://127.0.0.1:${port}/`);
const info=await pg.evaluate(()=>{
 const a=document.querySelector('.thanks-hero__actions .button');
 const cs=getComputedStyle(a);
 return {fs:cs.fontSize,pad:cs.padding,w:a.getBoundingClientRect().width,innerWidth,matches:matchMedia('(width<=30rem)').matches,rem:getComputedStyle(document.documentElement).fontSize};
});
console.log(JSON.stringify(info));
await b.close();srv.close();
