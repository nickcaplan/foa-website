import{expect,test}from'@playwright/test';
const route='/events/christmas-fayre-2026/';
for(const width of [320,390,768,1024,1440])test(`Fayre retains facts and no overflow at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto(route);
 await expect(page.getByRole('heading',{level:1,name:'Christmas Fayre'})).toBeVisible();
 await expect(page.locator('.xmas-area')).toHaveCount(0);
 await expect(page.locator('.narnia-landscape__date')).toContainText('Saturday 5th December');
 await expect(page.locator('.narnia-landscape__time')).toHaveCount(0);
 await expect(page.locator('.narnia-landscape__thanks')).toContainText('Thank you');
 await expect(page.locator('.xmas-contact__leads')).toContainText('Rachel Briscoe');
 await expect(page.locator('.xmas-contact__leads')).toContainText('Sophie Glass');
 await expect(page.locator('.narnia-landscape__footer .sponsor-ribbon img')).toBeVisible();
 await expect(page.locator('.narnia-landscape__sponsor-strip img')).toHaveCount(8);
 for(const img of await page.locator('.narnia-landscape__sponsor-strip img').all())await expect(img).toBeVisible();
 await expect(page.locator('.add-calendar')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
});
test('snow stays outside the reading area and honours reduced motion',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto(route);
 await expect(page.locator('.narnia-landscape[data-hero-snow] .xmas-snow')).toHaveAttribute('aria-hidden','true');
 expect(await page.locator('.xmas-snow__bank').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 expect(await page.locator('.xmas-snow i').evaluateAll(els=>els.filter(e=>getComputedStyle(e).animationName!=='none').length)).toBe(0);
});
test.describe('without JavaScript',()=>{test.use({javaScriptEnabled:false});test('contact remains available',async({page})=>{
 await page.goto(route);await expect(page.getByRole('link',{name:/Email (?:us \(the Fayre team\)|us)/})).toBeVisible();
});});

test('What’s On Fayre item keeps its details link',async({page})=>{await page.clock.setFixedTime(new Date('2026-11-11T12:00:00Z'));await page.goto('/whats-on/');const row=page.locator('[data-event-title="Christmas Fayre"][data-past="false"]');await expect(row.getByRole('link',{name:'Christmas Fayre',exact:true})).toHaveAttribute('href',route);await expect(row.getByRole('link',{name:'Volunteer'})).toHaveCount(0);await expect(row.locator('a a')).toHaveCount(0);});


const snowSponsorRoutes:{url:string,hero:string,widths:number[]}[]=[
 {url:route,hero:'.narnia-landscape',widths:[320,390,1024]},
 // Art included since its logo was lowered to the shared family position (Nick, 18 Nov
 // 2026): 1000 guards the band where the old constant shift let clearance fall to 4px.
];
for(const {url:snowSponsorRoute,hero:heroSel,widths} of snowSponsorRoutes) for(const width of widths) for(const scale of [1,2]) test(`hero snow stays clear of sponsor at ${width}/${scale} on ${snowSponsorRoute}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(snowSponsorRoute);
 await page.evaluate(scale=>document.documentElement.style.fontSize=`${16*scale}px`,scale);
 // Measure only the settled layout: the enlarged root must have applied and the
 // bank's geometry must be unchanged across two frames (no fixed waits).
 await page.waitForFunction(async scale=>{
  if(getComputedStyle(document.documentElement).fontSize!==`${16*scale}px`)return false;
  const bank=document.querySelector('.xmas-snow__bank');if(!bank)return false;
  const a=bank.getBoundingClientRect().top;
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  return a===bank.getBoundingClientRect().top;
 },scale);
 const geometry=await page.evaluate(heroSel=>{
  const box=(s:string)=>document.querySelector(s)!.getBoundingClientRect();
  const hero=box(heroSel),snow=box('.xmas-snow'),bank=box('.xmas-snow__bank'),logo=box('.sponsor-ribbon img');
  return {contained:snow.top>=hero.top&&snow.bottom<=hero.bottom,gap:bank.top-logo.bottom};
 },heroSel);
 expect(geometry.contained).toBe(true);expect(geometry.gap).toBeGreaterThanOrEqual(12);
});

for(const width of [320,390]) test(`snow adds no hero height at 200% text @${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto(route);
 const normalPad=await page.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('.narnia-landscape__footer')!).paddingBottom));
 // 200% browser text: stripping the whole snow feature (attribute-gated styles +
 // snow layer) must leave the hero height untouched, and the bank clearance must
 // have tapered back to the shared 0.75rem footer padding (24px at a 32px root).
 await page.evaluate(()=>document.documentElement.style.fontSize='32px');
 await page.waitForTimeout(100);
 const r=await page.evaluate(()=>{
  const hero=document.querySelector('.narnia-landscape')!;
  const withSnow=hero.getBoundingClientRect().height;
  const padBottom=parseFloat(getComputedStyle(hero.querySelector('.narnia-landscape__footer')!).paddingBottom);
  hero.removeAttribute('data-hero-snow');
  hero.querySelector('.xmas-snow')!.remove();
  return {withSnow,withoutSnow:hero.getBoundingClientRect().height,padBottom};
 });
 expect(normalPad,'100% text keeps the 48px bank clearance').toBe(48);
 expect(r.padBottom,'200% text falls back to the shared 0.75rem footer padding').toBe(24);
 expect(r.withoutSnow,'stripping the snow feature at 200% text changes the hero height by nothing').toBe(r.withSnow);
});
