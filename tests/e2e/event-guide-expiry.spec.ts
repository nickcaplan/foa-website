import {expect,test} from '@playwright/test';
for(const route of ['/','/events/christmas-fayre-2026/'])for(const [when,visible] of [['2026-12-05T12:30:00Z',true],['2026-12-06T00:30:00Z',false]] as const)
test(`event guide link ${visible?'shows on':'is gone after'} the Fayre day ${route} ${when}`,async({page})=>{
 await page.clock.install({time:new Date(when)});
 await page.goto(route);
 const link=page.locator('[data-event-guide]');
 await expect(link).toHaveCount(1);
 if(visible){await expect(link).toBeVisible();await expect(link).toHaveAttribute('href',/christmas-fayre-2026-event-guide\.pdf$/)}
 else await expect(link).toBeHidden();
});
