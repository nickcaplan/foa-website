import {expect,test} from '@playwright/test';
for(const width of [390,1024,1440])for(const theme of ['day','night'])for(const scale of [1,2])test(`homepage link rules match columns ${width} ${theme} text${scale}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/');await page.evaluate(({theme,scale})=>{document.documentElement.dataset.theme=theme;document.documentElement.style.fontSize=16*scale+'px'},{theme,scale});
 // Nick, 12 Dec 2026: the newsletter quick-row moved up into the hero as the
 // compact issue preview, so the homepage no longer carries a quick-list.
 await expect(page.locator('.hero-links')).toHaveCount(0);
 await expect(page.locator('.quick-row')).toHaveCount(0);
 await expect(page.locator('.thanks-hero__newsletter-cta')).toBeVisible();
  await expect(page.locator('.narnia-donations')).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
