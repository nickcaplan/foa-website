import {expect,test} from '@playwright/test';
for(const width of [320,390,768,1440])test(`Fayre page date is shown at ${width}px without sideways scrolling`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/events/christmas-fayre-2026/');
 await expect(page.locator('.narnia-landscape__date')).toContainText('Saturday 5th December');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
});
