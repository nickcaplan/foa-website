import{test,expect}from'@playwright/test';
// Nick, 6 Dec 2026: the Get in touch section (organiser leads panel and Email us
// CTA) is removed from the Fayre page; the page keeps only the supporters part.
// Pin the removal so the contact block cannot quietly return.
for(const width of[320,390,768,1440])test(`Fayre page has no contact section or mailto link ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/events/christmas-fayre-2026/');
 await expect(page.locator('.xmas-contact,.xmas-contact__leads,.xmas-followup')).toHaveCount(0);
 await expect(page.locator('main a[href^="mailto:"]')).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Get in touch'})).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
});
