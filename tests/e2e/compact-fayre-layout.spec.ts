import {expect,test} from '@playwright/test';
// Post-event Fayre page (6 Dec 2026): the timeline, help-areas, attractions and
// contact sections are gone (Nick, 6 Dec: keep only the supporters part); this pins
// the remaining section order and the no-overflow invariant.
for(const width of [320,390,1440])for(const scale of [1,2])test(`compact Fayre layout ${width}px ${scale*100}% text`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/events/christmas-fayre-2026/');
 await page.evaluate(s=>document.documentElement.style.fontSize=`${16*s}px`,scale);
 await expect(page.getByRole('heading',{name:'Good to know'})).toHaveCount(0);
 const order=await page.locator('.xmas-stage section[aria-labelledby]').evaluateAll(es=>es.map(e=>e.getAttribute('aria-labelledby')));
 expect(order).toEqual(['xmas-title','supporter-martin','supporter-kinderzimmer','supporter-ottershaw','supporter-glitter','supporter-galeta','supporter-w3colour','supporter-moores','supporter-giardina','supporter-gingerbread']);
 await expect(page.locator('.xmas-contact,.xmas-section')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
});
