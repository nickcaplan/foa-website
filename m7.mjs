import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
for(const width of [320,360,375,390,393,412,430,767]){
 const pg=await b.newPage({viewport:{width,height:1000}});
 await pg.goto(`http://127.0.0.1:${port}/`);
 await pg.evaluate(()=>document.fonts.ready);
 const rows=await pg.evaluate(()=>[...document.querySelectorAll('.thanks-hero__photos figure')].map(f=>{const c=f.querySelector('figcaption');const cr=c.getBoundingClientRect();return{cap:c.textContent,fh:Math.round(f.getBoundingClientRect().height*10)/10,ch:Math.round(cr.height*10)/10};}));
 console.log(width,JSON.stringify(rows));
 await pg.close();
}
// enlarged text: 200% via html font-size
const pg=await b.newPage({viewport:{width:390,height:1000}});
await pg.goto(`http://127.0.0.1:${port}/`);
await pg.evaluate(()=>{document.documentElement.style.fontSize='32px';return document.fonts.ready;});
const rows=await pg.evaluate(()=>[...document.querySelectorAll('.thanks-hero__photos figure')].map(f=>{const c=f.querySelector('figcaption');return{cap:c.textContent,fh:Math.round(f.getBoundingClientRect().height*10)/10,ch:Math.round(c.getBoundingClientRect().height*10)/10};}));
console.log('390@200%',JSON.stringify(rows));
await b.close();srv.close();
