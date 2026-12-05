import{expect,test}from'@playwright/test';
for(const width of [320,390,768,1440])for(const mode of ['day','night'])for(const scale of [1,2])test(`Fayre volunteering ${width} ${mode} text ${scale}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.addInitScript(mode=>{localStorage.setItem('foa-theme',mode);localStorage.setItem('foa-cookie-preferences','essential')},mode);
 const requests:string[]=[];page.on('request',r=>{if(/justsignup/.test(r.url()))requests.push(r.url())});
 await page.goto('/');await page.getByRole('link',{name:'Volunteer',exact:true}).click();await expect(page).toHaveURL(/\/christmas-fayre-volunteering\/$/);
 await page.evaluate(scale=>document.documentElement.style.fontSize=16*scale+'px',scale);
 await expect(page.getByRole('heading',{level:1})).toHaveText('Christmas Fayre Volunteering');
 await expect(page.locator('.fayre-volunteer__card')).toHaveCount(12);
 await expect(page.locator('.fayre-volunteer__card[data-availability-code]')).toHaveCount(12);
 // The first activity (setup) is over by mid-morning, so look for any card that still has slots to count.
 await expect(page.locator('.fayre-volunteer__availability').filter({hasText:/\d+ \/ \d+ slots\s+remaining/}).first()).toBeVisible();
 await expect(page.locator('.fayre-volunteer__priority')).toContainText('Most help needed');
 await expect(page.locator('.fayre-volunteer__number')).toHaveCount(0);
 await expect(page.locator('.fayre-volunteer__schedule').first()).toContainText('08:30 - 10:30');
 await expect(page.locator('.narnia-landscape__date')).toContainText('12:00 - 15:00');
 await expect(page.locator('.narnia-landscape__time')).toHaveCSS('white-space','nowrap');
 await expect(page.locator('.fayre-volunteer__back')).toHaveCount(0);
 await expect(page.locator('.fayre-volunteer__email')).toHaveAttribute('href',/^mailto:/);
 for(const range of await page.locator('.fayre-volunteer__schedule dd').all()) await expect(range).toHaveCSS('white-space','nowrap');
 // The "Most help needed" status banner and last-updated line intentionally sit above the grid.
 // The shared Fayre nav wraps to a second row at 320px (4 tabs), pushing content down one nav row (~37px); 760 keeps guarding against further drift.
  if(scale===1)expect(await page.locator('.fayre-volunteer__card').first().evaluate(n=>n.getBoundingClientRect().top)).toBeLessThan(width<500?760:800);
 for(const link of await page.locator('.fayre-volunteer__action').all()){await expect(link).toHaveAttribute('href',/^https:\/\/justsignup.io\/s\/uhyd1u3wq4#s-/);await expect(link).toHaveAttribute('rel','noopener noreferrer');await expect(link).toHaveAttribute('target','_blank')}
 expect(requests).toEqual([]);await expect(page.locator('iframe')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
 const escaped=await page.locator('.fayre-volunteer__card').evaluateAll(cards=>cards.filter(card=>[...card.querySelectorAll('h3,p,a')].some(child=>{const r=child.getBoundingClientRect(),c=card.getBoundingClientRect();return r.left<c.left||r.right>c.right})).length);expect(escaped).toBe(0);

});
