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
 await expect(photos).toHaveCount(4);
 for(const img of await photos.all()){await img.scrollIntoViewIfNeeded();await expect(img).toHaveJSProperty('complete',true);expect(await img.evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBeGreaterThan(0);}
 const strip=hero.locator('.thanks-hero__strip');
 if(width<768){
  // Nick, 6 Dec 2026: at most two photo rows on the mobile homepage - the
  // strip hides below 768px, leaving the two polaroid rows.
  await expect(strip).toBeHidden();
 }else{
  await expect(strip).toBeVisible();
  // Nick, 6 Dec 2026: no photo repeats on the homepage, so the strip carries
  // only the two photos that are not in the polaroids. Two fit on screen, so
  // the strip no longer needs to scroll.
  const stripImgs=strip.locator('img');
  await expect(stripImgs).toHaveCount(2);
  for(const img of await stripImgs.all()){await img.scrollIntoViewIfNeeded();await expect(img).toHaveJSProperty('complete',true);expect(await img.evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBeGreaterThan(0);}
 }
 await expect(hero.getByRole('link',{name:'Volunteer'})).toHaveCount(0);
 // The strip hides below 768px (Nick, 6 Dec: two photo rows on mobile), and
 // where it shows its two photos fit without scrolling; containment is judged
 // on the strip's own frame only when it is visible (a hidden element
 // measures a zero rect) and on every other element.
 const geometry=await hero.evaluate(el=>{const r=el.getBoundingClientRect();const kids=[...el.querySelectorAll('h1,img,figcaption,p')].filter(k=>!k.closest('.thanks-hero__strip')).every(k=>{const b=k.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1});const stripEl=el.querySelector('.thanks-hero__strip')!;const stripVisible=getComputedStyle(stripEl).display!=='none';const strip=stripEl.getBoundingClientRect();const stripContained=!stripVisible||(strip.left>=r.left-1&&strip.right<=r.right+1);return{contained:kids&&stripContained,overflow:document.documentElement.scrollWidth-innerWidth}});
 expect(geometry).toEqual({contained:true,overflow:0});
 await hero.getByRole('link',{name:'Christmas Fayre supporters'}).click();await expect(page).toHaveURL(/\/events\/christmas-fayre-2026\/#fayre-supporters$/);
});

for(const width of [320,390,768])for(const large of [false,true])test(`homepage identity ${width} enlarged=${large}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/');if(large)await page.evaluate(()=>document.documentElement.style.fontSize='200%');
 const identity=page.locator('.homepage-mobile-identity');await expect(identity).toBeVisible();
 const clear=await identity.evaluate(el=>{const p=el.querySelector('p')!.getBoundingClientRect(),m=document.querySelector('.menu-toggle')!.getBoundingClientRect();return p.right<=m.left||p.top>=m.bottom});expect(clear).toBe(true);
});
