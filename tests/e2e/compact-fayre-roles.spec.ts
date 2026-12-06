import {expect,test} from '@playwright/test';
for(const width of [320,390,1440])for(const scale of [1,2])test(`compact Fayre roles ${width}px ${scale*100}% text`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/events/christmas-fayre-2026/');
 await page.evaluate(s=>document.documentElement.style.fontSize=`${16*s}px`,scale);
 const section=page.locator('section[aria-labelledby="xmas-areas-title"]');
 await expect(section.locator('.xmas-area,.xmas-areas')).toHaveCount(0);
 const roles=section.locator('[data-fayre-help-roles]');
 for(const name of ['Fun Zone','Craft Workshop','Café','Photo booth + Trail prizes','Kids Tombola','Bottle Tombola','Entrance & Tokens','Glitter Tattoos','BBQ','Bar'])await expect(roles).toContainText(name);
 await expect(section.getByRole('link',{name:'Volunteer',exact:true})).toHaveCount(0);
 await expect(section.getByRole('heading',{name:'Good to know'})).toHaveCount(0);
 await expect(section.locator('.xmas-points li')).toHaveCount(0);
 const order=await page.locator('.xmas-stage section[aria-labelledby]').evaluateAll(es=>es.map(e=>e.getAttribute('aria-labelledby')));
 await expect(page.locator('.xmas-contact__leads')).toBeVisible();
 expect(order).toEqual(['xmas-title','xmas-timeline-title','xmas-attractions-title','xmas-food-title','xmas-map-title','xmas-areas-title','supporter-martin','supporter-kinderzimmer','supporter-ottershaw','supporter-glitter','supporter-galeta','supporter-w3colour','supporter-moores','supporter-giardina','supporter-gingerbread','xmas-contact-title']);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
});
