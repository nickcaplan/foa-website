import {expect,test} from '@playwright/test';
// The three Fayre hero pills stay equal and on one line at every width, including
// the 48rem to 50rem band where the three-up row is narrowest (768px wrapped once).
for(const width of [480,600,767,768,769,790,800,801,900,1000,1024,1440])
test(`Fayre hero pills are equal and one line ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/events/christmas-fayre-2026/');
 const boxes=await page.locator('.narnia-landscape__actions .button').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)}}));
 expect(boxes).toHaveLength(3);
 expect(new Set(boxes.map(b=>b.w)).size,JSON.stringify(boxes)).toBe(1);
 for(const b of boxes)expect(b.h,JSON.stringify(boxes)).toBe(width<768?42:56);
});
