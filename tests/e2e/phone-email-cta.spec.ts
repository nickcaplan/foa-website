import {test,expect} from '@playwright/test';
// Nick, 6 Dec 2026: the Get in touch email CTA is removed from the Fayre page.
// Pin its absence across themes, widths and 200% text.
for(const theme of ['day','night'])for(const width of [320,390,768,1440])for(const scale of [1,2])test(`no email CTA ${theme} ${width} ${scale}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.addInitScript(theme=>{localStorage.setItem('foa-theme',theme);localStorage.setItem('foa-cookie-preferences','essential')},theme);
 await page.goto('/events/christmas-fayre-2026/');if(scale===2)await page.addStyleTag({content:'html{font-size:200%!important}'});
 await expect(page.locator('.xmas-contact')).toHaveCount(0);
 await expect(page.locator('main a[href^="mailto:"]')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
});
