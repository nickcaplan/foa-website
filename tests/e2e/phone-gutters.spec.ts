import {expect,test} from '@playwright/test';
// Blocks in one column share one left and right edge, including at 320px (issue #266).
const edges=(page:import('@playwright/test').Page,selectors:string[])=>page.evaluate(sels=>sels.map(s=>{const r=document.querySelector(s)!.getBoundingClientRect();return [s,Math.round(r.left*10)/10,Math.round(r.right*10)/10] as const}),selectors);
for(const width of [320,390]) test(`home hero and its siblings share edges at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});await page.goto('/');
 const e=await edges(page,['.hero-grid','.hero-links','.fundraising-update .site-width']);
 for(const [s,l,r] of e){expect(l,`${s} left`).toBe(16);expect(r,`${s} right`).toBe(width-16)}
});
for(const width of [320,390]) test(`get involved content shares the hero edges at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});await page.goto('/get-involved/');
 const e=await edges(page,['.view-hero','.involved-content']);
 for(const [s,l,r] of e){expect(l,`${s} left`).toBe(16);expect(r,`${s} right`).toBe(width-16)}
});
