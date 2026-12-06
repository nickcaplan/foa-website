import {expect,test} from '@playwright/test';
// The three Fayre hero pills stay equal and on one line at every width, including
// the 48rem to 50rem band where the three-up row is narrowest (768px wrapped once).
// Only visible pills count: the Event guide pill hides itself on its expiry date
// (data-expires-on), and a hidden pill has no box to measure.
for(const width of [480,600,767,768,769,790,800,801,900,1000,1024,1440])
test(`Fayre hero pills are equal and one line ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/events/christmas-fayre-2026/');
 const boxes=await page.locator('.narnia-landscape__actions .button:visible').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)}}));
 expect(boxes.length,JSON.stringify(boxes)).toBeGreaterThan(0);
 expect(new Set(boxes.map(b=>b.w)).size,JSON.stringify(boxes)).toBe(1);
 for(const b of boxes)expect(b.h,JSON.stringify(boxes)).toBe(50);
});
