import {expect,test} from '@playwright/test';

for(const width of [320,390,768,1024,1440])for(const mode of ['day','night'])for(const large of [false,true])test(`Homepage thank-you ${width} ${mode} enlarged=${large}`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 await page.addInitScript(mode=>{localStorage.setItem('foa-theme',mode);localStorage.setItem('foa-cookie-preferences','essential')},mode);
 await page.goto('/');
 if(large)await page.evaluate(()=>{const els=[...document.querySelectorAll<HTMLElement>('body *')],sizes=els.map(e=>parseFloat(getComputedStyle(e).fontSize));els.forEach((e,i)=>e.style.setProperty('font-size',`${sizes[i]*2}px`,'important'))});
 const hero=page.locator('[data-homepage-thanks]');
 await expect(page.getByRole('heading',{level:1,name:'An afternoon to remember'})).toBeVisible();
 await expect(hero.locator('.thanks-hero__sub')).toContainText('A massive thank you to Rachel and Sophie for organising a magical Christmas Fayre');
 await expect(hero.getByText('Rachel and Sophie')).toBeVisible();
 await expect(page.locator('.sponsor-ribbon img')).toHaveAttribute('alt','Martin Flashman and Co');
 // Nick, 12 Dec 2026: a compact newsletter preview styled like the issue page
 // replaces the photo grid; the Fayre photos stay on the Christmas Round-up issue.
 await expect(hero.locator('.thanks-hero__photos')).toHaveCount(0);
 const teaser=hero.locator('.thanks-hero__newsletter');
 await expect(teaser.locator('.newsletter-letterhead')).toContainText('The Friends of Ashley');
 await expect(teaser.locator('.newsletter-letterhead-date')).toContainText('Friday 11th December');
 await expect(teaser.getByRole('heading',{name:'Christmas Round‑up', exact:true})).toBeVisible();
 await expect(teaser.getByText(/Christmas round-up: a thank you for a wonderful Fayre/)).toBeVisible();
 const teaserCta=teaser.getByRole('link',{name:'Read in full: Christmas Round‑up'});
 await expect(teaserCta).toBeVisible();
 await expect(teaserCta).toHaveAttribute('href','/newsletter/christmas-round-up-2026/');
 await expect(hero.getByRole('link',{name:'Volunteer'})).toHaveCount(0);
 // Fayre 2026 results (Nick, 9 Dec 2026): net total only, no breakdown or guest count; costs stay private.
 await expect(hero.locator('.thanks-hero__total')).toContainText('Christmas Fayre total £5,586');
 // Nick, 12 Dec 2026: the figure is provisional; the band says so.
 await expect(hero.locator('.thanks-hero__total-note')).toHaveText('(provisional)');
 // The whole amount, its lead and the provisional note stay visibly inside the gold band, including 200% text.
 const totalGeom=await hero.locator('.thanks-hero__total').evaluate(el=>{const b=el.getBoundingClientRect();const strong=el.querySelector('strong')!.getBoundingClientRect();const lead=el.querySelector('.thanks-hero__total-lead')!.getBoundingClientRect();const note=el.querySelector('.thanks-hero__total-note')!.getBoundingClientRect();return{left:Math.min(strong.left,lead.left,note.left)-b.left,right:b.right-Math.max(strong.right,lead.right,note.right)}});
 expect(totalGeom.left,'label, amount and note inside the band').toBeGreaterThanOrEqual(-1);
 expect(totalGeom.right,'label, amount and note inside the band').toBeGreaterThanOrEqual(-1);
 // Every rendered line of the lead, the amount and the note stays centred in the
 // band, including a zoomed word wider than the padded lane (Blink right-clamps
 // an overflowing centred line, so measure the glyphs, not just the boxes).
 const centres=await hero.locator('.thanks-hero__total').evaluate(el=>{
  const b=el.getBoundingClientRect();const mid=(b.left+b.right)/2;
  type R={top:number,bottom:number,left:number,right:number};
  const cluster=(rs:R[])=>{const cs:R[]=[];for(const w of rs.sort((a,b)=>a.top-b.top)){const c=cs[cs.length-1];if(c&&w.top<c.bottom){c.left=Math.min(c.left,w.left);c.right=Math.max(c.right,w.right);c.bottom=Math.max(c.bottom,w.bottom)}else cs.push({...w})}return cs.map(c=>Math.abs((c.left+c.right)/2-mid))};
  const lead=el.querySelector('.thanks-hero__total-lead')!;
  const words=lead.textContent!.trim().split(/\s+/);const text=lead.firstChild!;const range=document.createRange();
  let i=0;const ws=words.map(w=>{range.setStart(text,i);range.setEnd(text,i+w.length);const rr=range.getBoundingClientRect();i+=w.length+1;return{top:rr.top,bottom:rr.bottom,left:rr.left,right:rr.right}});
  const leadLines=cluster(ws);
  const fig=[el.querySelector('strong')!,el.querySelector('.thanks-hero__total-note')!].map(n=>{const r=n.getBoundingClientRect();return{top:r.top,bottom:r.bottom,left:r.left,right:r.right}});
  const figLineOffsets=cluster(fig);
  return {leadLines,figLineOffsets};
 });
 for(const [i,off] of centres.leadLines.entries()) expect(off,'lead line '+(i+1)+' centred').toBeLessThanOrEqual(2);
 for(const [i,off] of centres.figLineOffsets.entries()) expect(off,'figure line '+(i+1)+' centred').toBeLessThanOrEqual(2);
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

test("homepage newsletter preview keeps the paper palette in Night", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { localStorage.setItem("foa-theme", "night"); localStorage.setItem("foa-cookie-preferences", "essential"); });
  await page.goto("/");
  const teaser = page.locator(".thanks-hero__newsletter");
  await expect(teaser.locator(".newsletter-sheet")).toHaveCSS("background-color", "rgb(231, 222, 204)");
  await expect(teaser.locator(".thanks-hero__newsletter-title")).toHaveCSS("color", "rgb(20, 83, 45)");
  await expect(teaser.locator(".thanks-hero__newsletter-excerpt")).toHaveCSS("color", "rgb(79, 99, 88)");
  await expect(teaser.locator(".newsletter-letterhead")).toHaveCSS("color", "rgb(20, 83, 45)");
});
