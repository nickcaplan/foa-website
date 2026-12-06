import {expect,test} from '@playwright/test';
// Post-event Fayre page (6 Dec 2026): the timeline and help-areas sections are
// gone; this pins the remaining section order and the no-overflow invariant.
for(const width of [320,390,1440])for(const scale of [1,2])test(`compact Fayre layout ${width}px ${scale*100}% text`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/events/christmas-fayre-2026/');
 await page.evaluate(s=>document.documentElement.style.fontSize=`${16*s}px`,scale);
 await expect(page.getByRole('heading',{name:'Good to know'})).toHaveCount(0);
 const order=await page.locator('.xmas-stage section[aria-labelledby]').evaluateAll(es=>es.map(e=>e.getAttribute('aria-labelledby')));
 await expect(page.locator('.xmas-contact__leads')).toBeVisible();
 expect(order).toEqual(['xmas-title','xmas-attractions-title','xmas-food-title','xmas-map-title','supporter-martin','supporter-kinderzimmer','supporter-ottershaw','supporter-glitter','supporter-galeta','supporter-w3colour','supporter-moores','supporter-giardina','supporter-gingerbread','xmas-contact-title']);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
});
