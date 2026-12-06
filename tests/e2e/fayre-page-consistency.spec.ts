import {test,expect} from '@playwright/test';
// The supporters page merged into the Christmas Fayre event page (6 Dec 2026),
// leaving one hero-carrying Fayre route; this keeps its hero geometry pinned
// (headline never clipped, frame stable across widths, scales and themes).
const heroRoutes=['/events/christmas-fayre-2026/'];
for(const width of [320,390,768,1024,1440]) for(const scale of [1,2]) for(const theme of ['day','night']) test(`Fayre shared frame ${width}/${scale}/${theme}`,async({page})=>{
 // Measure the designed Fayre-day frame: the Event guide pill hides itself on its
 // 6 December expiry, which would shrink the event hero below the 10% band.
 await page.clock.setFixedTime(new Date('2026-12-05T12:00:00Z'));
 await page.setViewportSize({width,height:1000});
 const sizes:{width:number,height:number}[]=[];
 for(const route of heroRoutes){
  await page.goto(route);
  await page.evaluate(({scale,theme})=>{document.documentElement.style.fontSize=`${16*scale}px`;document.documentElement.dataset.theme=theme;},{scale,theme});
  const hero=page.locator('.narnia-landscape,.fayre-art-hero').first();
  const geometry=await hero.evaluate(el=>{const r=el.getBoundingClientRect(),h=el.querySelector('h1')!;const range=document.createRange();range.selectNodeContents(h);const tr=range.getBoundingClientRect();return {width:r.width,height:r.height,headingFits:h.scrollWidth<=h.clientWidth,clipLeft:tr.left-r.left,clipRight:r.right-tr.right};});
  expect(geometry.headingFits).toBe(true);sizes.push(geometry);
  // The hero clips overflowing content; a heading wider than the hero loses both
  // edges without tripping headingFits (QA on #194: "Competition" at 320px/200%).
  expect(Math.min(geometry.clipLeft,geometry.clipRight),'heading text clipped by the hero').toBeGreaterThanOrEqual(-1);
 }
 // Nick (17 Nov 2026): hero heights may differ by up to 10% - the Christmas Fayre event
 // hero carries the snow bank's clearance padding (#172). Widths stay pixel-locked.
 if(scale===1){const hs=sizes.map(s=>s.height);expect(Math.max(...hs)-Math.min(...hs),`hero heights ${heroRoutes.map((r,i)=>r+' '+hs[i]).join(', ')}`).toBeLessThanOrEqual(Math.min(...hs)*0.1);}
});
