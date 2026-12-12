import {expect,test} from '@playwright/test';
// Gold-band geometry under REAL browser text zoom (document font-size 200%),
// not per-element doubling: the amount's vw font cap only behaves correctly
// under real zoom, so the line-level centring and inset checks live here.
// Nick, 12 Dec 2026: the amount itself sits on the band centreline; the
// bracketed note hangs beside it where it fits and stacks below otherwise.
const measure=async(page:import('@playwright/test').Page)=>{
 const hero=page.locator('[data-homepage-thanks]');
 return hero.locator('.thanks-hero__total').evaluate(el=>{
  const b=el.getBoundingClientRect();const mid=(b.left+b.right)/2;
  type R={top:number,bottom:number,left:number,right:number};
  const cluster=(rs:R[])=>{const cs:R[]=[];for(const w of rs.sort((a,b)=>a.top-b.top)){const c=cs[cs.length-1];if(c&&w.top<c.bottom){c.left=Math.min(c.left,w.left);c.right=Math.max(c.right,w.right);c.bottom=Math.max(c.bottom,w.bottom)}else cs.push({...w})}return cs};
  const lead=el.querySelector('.thanks-hero__total-lead')!;
  const words=lead.textContent!.trim().split(/\s+/);const text=lead.firstChild!;const range=document.createRange();
  let i=0;const ws=words.map(w=>{range.setStart(text,i);range.setEnd(text,i+w.length);const rr=range.getBoundingClientRect();i+=w.length+1;return{top:rr.top,bottom:rr.bottom,left:rr.left,right:rr.right}});
  const strong=el.querySelector('strong')!.getBoundingClientRect();
  const note=el.querySelector('.thanks-hero__total-note')!.getBoundingClientRect();
  return {band:{left:b.left,right:b.right},mid,
   leadLines:cluster(ws).map(c=>({off:Math.abs((c.left+c.right)/2-mid),left:c.left-b.left,right:b.right-c.right})),
   strong:{off:Math.abs((strong.left+strong.right)/2-mid),left:strong.left-b.left,right:b.right-strong.right,top:strong.top},
   note:{left:note.left-b.left,right:b.right-note.right,top:note.top,ownLine:note.left<strong.right-2,off:Math.abs((note.left+note.right)/2-mid)}}});
};
for(const width of [320,390,768,1440])for(const large of [false,true])test(`gold band geometry ${width} enlarged=${large}`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 await page.addInitScript(()=>{localStorage.setItem('foa-cookie-preferences','essential')});
 await page.goto('/');
 if(large)await page.evaluate(()=>document.documentElement.style.fontSize='200%');
 const g=await measure(page);
 for(const [i,l] of g.leadLines.entries()){
  expect(l.off,'lead line '+(i+1)+' centred').toBeLessThanOrEqual(2);
  expect(l.left,'lead line '+(i+1)+' left inset').toBeGreaterThanOrEqual(-1);
  expect(l.right,'lead line '+(i+1)+' right inset').toBeGreaterThanOrEqual(-1);
 }
 expect(g.strong.off,'amount centred on the band centreline').toBeLessThanOrEqual(2);
 expect(g.strong.left,'amount left inset').toBeGreaterThanOrEqual(-1);
 expect(g.strong.right,'amount right inset').toBeGreaterThanOrEqual(-1);
 expect(g.note.left,'note inside band').toBeGreaterThanOrEqual(-1);
 expect(g.note.right,'note inside band').toBeGreaterThanOrEqual(-1);
 if(g.note.ownLine)expect(g.note.off,'stacked note centred').toBeLessThanOrEqual(2);
});
