import {expect,test} from '@playwright/test';
// Gold-band geometry under REAL browser text zoom (document font-size 200%),
// not per-element doubling: the amount's vw font cap only behaves correctly
// under real zoom, so the line-level centring and inset checks live here.
// Nick, 12 Dec 2026: the amount itself sits on the band centreline; the
// bracketed note hangs beside it where it fits and stacks below otherwise.
// The amount is measured via a Range over its own text node, never the
// strong element box: in stacked mode the block note inside the strong
// stretches the inline union to full width, which would centre vacuously.
const measure=async(page:import('@playwright/test').Page)=>{
 const hero=page.locator('[data-homepage-thanks]');
 return hero.locator('.thanks-hero__total').evaluate(el=>{
  const b=el.getBoundingClientRect();const mid=(b.left+b.right)/2;
  type R={top:number,bottom:number,left:number,right:number};
  const cluster=(rs:R[])=>{const cs:R[]=[];for(const w of rs.sort((a,b)=>a.top-b.top)){const c=cs[cs.length-1];if(c&&w.top<c.bottom){c.left=Math.min(c.left,w.left);c.right=Math.max(c.right,w.right);c.bottom=Math.max(c.bottom,w.bottom)}else cs.push({...w})}return cs};
  const lead=el.querySelector('.thanks-hero__total-lead')!;
  const words=lead.textContent!.trim().split(/\s+/);const text=lead.firstChild!;const range=document.createRange();
  let i=0;const ws=words.map(w=>{range.setStart(text,i);range.setEnd(text,i+w.length);const rr=range.getBoundingClientRect();i+=w.length+1;return{top:rr.top,bottom:rr.bottom,left:rr.left,right:rr.right}});
  const amountText=el.querySelector('[data-fayre-total] > span:not([aria-hidden])')?.firstChild;
  if(amountText?.nodeType!==Node.TEXT_NODE||!amountText.textContent!.includes('£'))throw new Error('amount text node not found');
  range.selectNodeContents(amountText);
  const amount=range.getBoundingClientRect();
  const note=el.querySelector('.thanks-hero__total-note')!.getBoundingClientRect();
  return {band:{left:b.left,right:b.right},mid,
   leadLines:cluster(ws).map(c=>({off:Math.abs((c.left+c.right)/2-mid),left:c.left-b.left,right:b.right-c.right})),
   amount:{off:Math.abs((amount.left+amount.right)/2-mid),left:amount.left-b.left,right:b.right-amount.right,top:amount.top,bottom:amount.bottom,glyphRight:amount.right},
   note:{left:note.left-b.left,right:b.right-note.right,top:note.top,bottom:note.bottom,glyphLeft:note.left,off:Math.abs((note.left+note.right)/2-mid)}}});
};
// rem in media queries uses the INITIAL font size, not the styled root size:
// the 38rem breakpoint is 608px at every zoom level (CSS Values spec).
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
 expect(g.amount.off,'amount glyphs centred on the band centreline').toBeLessThanOrEqual(2);
 expect(g.amount.left,'amount left inset').toBeGreaterThanOrEqual(-1);
 expect(g.amount.right,'amount right inset').toBeGreaterThanOrEqual(-1);
 expect(g.note.left,'note inside band').toBeGreaterThanOrEqual(-1);
 expect(g.note.right,'note inside band').toBeGreaterThanOrEqual(-1);
 const expectBeside=width>=608;
 const overlaps=g.note.top<g.amount.bottom-2&&g.note.bottom>g.amount.top+2;
 if(expectBeside){
  expect(overlaps,'note beside the amount on the same line').toBe(true);
  expect(g.note.glyphLeft,'note right of the amount glyphs').toBeGreaterThanOrEqual(g.amount.glyphRight-2);
 }else{
  expect(g.note.top,'note stacked below the amount').toBeGreaterThanOrEqual(g.amount.bottom-2);
  expect(g.note.off,'stacked note centred').toBeLessThanOrEqual(2);
 }
});
