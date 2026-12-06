import {chromium} from '@playwright/test';
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import path from 'node:path';
const dir='/tmp/w/foa/dist';
const srv=createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(existsSync(p)&&statSync(p).isDirectory())p=path.join(p,'index.html');if(!existsSync(p)){r.statusCode=404;return r.end()}const t={'.css':'text/css','.html':'text/html','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.avif':'image/avif','.jpg':'image/jpeg'};r.setHeader('content-type',t[path.extname(p)]||'application/octet-stream');r.end(readFileSync(p))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch();
for(const width of [320,390]){
 const pg=await b.newPage({viewport:{width,height:1400}});
 for(const theme of ['day']){
  await pg.goto(`http://127.0.0.1:${port}/`);
  const rej=pg.getByRole('button',{name:'Reject analytics cookies'});if(await rej.count())await rej.click();
  await pg.evaluate(t=>{document.documentElement.dataset.theme=t;document.querySelector('.skip-link')?.remove();},theme);
  await pg.evaluate(()=>document.fonts.ready);
  await pg.locator('.thanks-hero__actions').scrollIntoViewIfNeeded();
  await pg.waitForTimeout(300);
  const ab=await pg.locator('.thanks-hero__actions').boundingBox();
  await pg.screenshot({path:`/tmp/w/btns-${width}.png`,clip:{x:0,y:ab.y-6,width,height:ab.height+60}});
 }
 await pg.close();
}
await b.close();srv.close();
