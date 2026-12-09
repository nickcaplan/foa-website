import {expect,test} from '@playwright/test';

for(const width of [320,390,768,1024,1440])for(const mode of ['day','night'])for(const large of [false,true])test(`Homepage thank-you ${width} ${mode} enlarged=${large}`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 await page.addInitScript(mode=>{localStorage.setItem('foa-theme',mode);localStorage.setItem('foa-cookie-preferences','essential')},mode);
 await page.goto('/');
 if(large)await page.evaluate(()=>{const els=[...document.querySelectorAll<HTMLElement>('body *')],sizes=els.map(e=>parseFloat(getComputedStyle(e).fontSize));els.forEach((e,i)=>e.style.setProperty('font-size',`${sizes[i]*2}px`,'important'))});
 const hero=page.locator('[data-homepage-thanks]');
 await expect(page.getByRole('heading',{level:1,name:'A magical afternoon'})).toBeVisible();
 await expect(hero.getByText('at the Ashley Christmas Fayre')).toBeVisible();
 await expect(hero.getByText('Rachel and Sophie')).toBeVisible();
 await expect(page.locator('.sponsor-ribbon img')).toHaveAttribute('alt','Martin Flashman and Co');
 const photos=hero.locator('.thanks-hero__photos img');
 await expect(photos).toHaveCount(6);
 const photoLis=hero.locator('.thanks-hero__photos li');
 if(width<768){
  // Nick, 6 Dec 2026: two photo rows on mobile - the 5th and 6th photos hide.
  await expect(photoLis.nth(4)).toBeHidden();
  await expect(photoLis.nth(5)).toBeHidden();
 }else{
  // Nick, 6 Dec 2026: even rows on desktop - three columns, two rows of three.
  await expect(photoLis.nth(4)).toBeVisible();
  await expect(photoLis.nth(5)).toBeVisible();
 }
 for(const img of await photos.all()){if(await img.isVisible()){await img.scrollIntoViewIfNeeded();await expect(img).toHaveJSProperty('complete',true);expect(await img.evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBeGreaterThan(0);}}
 await expect(hero.getByRole('link',{name:'Volunteer'})).toHaveCount(0);
 // Fayre 2026 results (Nick, 9 Dec 2026): net total plus headline takings; costs stay private.
 await expect(hero.locator('.thanks-hero__total')).toContainText('Together we raised £5,586');
 const figures=hero.locator('.thanks-hero__figures li');
 await expect(figures).toHaveCount(5);
 await expect(hero.locator('.thanks-hero__figures')).toContainText('£2,156.50');
 await expect(hero.locator('.thanks-hero__figures')).toContainText('£1,293.50');
 await expect(hero.locator('.thanks-hero__figures')).toContainText('£915');
 await expect(hero.locator('.thanks-hero__figures')).toContainText('£715');
 await expect(hero.locator('.thanks-hero__figures')).toContainText('350+');
 // Every visible hero element stays inside the hero frame and nothing widens the page.
 // Hidden photos (5th and 6th below 768px) measure zero rects and are skipped.
 const geometry=await hero.evaluate(el=>{const r=el.getBoundingClientRect();const kids=[...el.querySelectorAll('h1,img,figcaption,p')].filter(k=>k.getClientRects().length>0).every(k=>{const b=k.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1});return{contained:kids,overflow:document.documentElement.scrollWidth-innerWidth}});
 expect(geometry).toEqual({contained:true,overflow:0});
 // Nick, 6 Dec 2026: the supporters live in the homepage hero; the Fayre page is retired.
 // Seven logos: the Giardina monogram stays off the strip (Nick, 6 Dec 22:24).
 await expect(hero.locator('.thanks-hero__sponsor-strip img')).toHaveCount(7);
});

for(const width of [320,390,768])for(const large of [false,true])test(`homepage identity ${width} enlarged=${large}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/');if(large)await page.evaluate(()=>document.documentElement.style.fontSize='200%');
 const identity=page.locator('.homepage-mobile-identity');await expect(identity).toBeVisible();
 const clear=await identity.evaluate(el=>{const p=el.querySelector('p')!.getBoundingClientRect(),m=document.querySelector('.menu-toggle')!.getBoundingClientRect();return p.right<=m.left||p.top>=m.bottom});expect(clear).toBe(true);
});
