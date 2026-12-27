import {expect,test} from '@playwright/test';
for(const width of [390,1440])for(const theme of ['day','night']){
 test(`What's On and volunteering use pills at ${width}px ${theme}`,async({page})=>{
  await page.clock.setFixedTime(new Date('2026-11-11T12:00:00Z'));
  await page.setViewportSize({width,height:1000});
  await page.addInitScript(theme=>localStorage.setItem('foa-theme',theme),theme);
  await page.goto('/whats-on/');
  for(const route of ['/whats-on/']){
   await page.goto(route);
   const shapes=await page.locator('main .button:visible, main .event-list-cta:visible').evaluateAll(es=>es.map(e=>({text:e.textContent,radius:parseFloat(getComputedStyle(e).borderTopLeftRadius),height:e.getBoundingClientRect().height})));
   expect(shapes.length).toBeGreaterThan(0);
   for(const shape of shapes)expect(shape.radius,shape.text??'').toBeGreaterThanOrEqual(shape.height/2);
   if(route==='/whats-on/'){
    for(const row of await page.locator('[data-yearview-term] [data-yearview-event]:visible').all()){
     const action=row.locator('.event-list-cta:visible, .event-volunteer-link .button:visible').last();
     if(await action.count()){const a=await action.boundingBox();const c=await row.locator('.add-calendar').boundingBox();expect(c!.y).toBeGreaterThanOrEqual(a!.y+a!.height+8)}
    }
   }
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
  }
  await expect(page.getByRole('link',{name:'See Fayre details'})).toHaveCount(0);
  await expect(page.locator('.fayre-donations-notice')).toHaveCount(0);
 });
}
test('every upcoming event has Google and iCal, with confirmed December calendar-only duration',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00Z'));await page.goto('/whats-on/');
 const rows=page.locator('[data-yearview-term] [data-yearview-event]:visible');
 expect(await rows.count()).toBeGreaterThan(0);
 for(const row of await rows.all()){
  const google=row.getByRole('link',{name:/^Google/});const ical=row.getByRole('link',{name:/^iCal/});
  await expect(google).toHaveCount(1);await expect(ical).toHaveCount(1);
  const href=await google.getAttribute('href');expect(new URL(href!).searchParams.get('dates')).toBeTruthy();
  const response=await page.request.get((await ical.getAttribute('href'))!);expect(response.ok()).toBeTruthy();expect(await response.text()).toContain('BEGIN:VEVENT');
 }
 const december=page.locator('[data-yearview-term] [data-event-title="Pre-loved uniform and Christmas jumper sale"]');
 await expect(december.locator('time')).toHaveText('Friday 4th December, 15:25');
 const google=new URL((await december.getByRole('link',{name:/^Google/}).getAttribute('href'))!);expect(google.searchParams.get('dates')).toBe('20261204T152500Z/20261204T154500Z');
 const ics=await page.request.get((await december.getByRole('link',{name:/^iCal/}).getAttribute('href'))!);expect(await ics.text()).toContain('DTEND:20261204T154500Z');
 await expect(page.locator('[data-yearview-earlier] .add-calendar')).toHaveCount(0);
});

for(const width of [320,390,1024,1440])for(const enlarged of [false,true])test(`Uniform details fits ${width}px ${enlarged?'enlarged':'normal'} text`,async({page})=>{
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00Z'));
 await page.setViewportSize({width,height:1000});await page.goto('/whats-on/');
 if(enlarged)await page.addStyleTag({content:'html{font-size:125%!important}'});
 const uniform=page.locator('[data-yearview-term] [data-event-title="Pre-loved uniform and Christmas jumper sale"] .event-list-cta');await expect(uniform).toHaveText('Uniform details');
 for(const action of [uniform]){const lines=await action.locator('.cta-label').evaluate(e=>{const r=document.createRange();const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);const ys:number[]=[];let n;while(n=w.nextNode()){if(!n.textContent?.trim()||n.parentElement?.closest('[aria-hidden]'))continue;r.selectNodeContents(n);for(const b of r.getClientRects())ys.push(b.y)}return new Set(ys.map(y=>Math.round(y))).size});expect(lines).toBe(1);}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
});

for(const width of [320,390,1440])test(`What's On pill labels centre with their arrows at ${width}px`,async({page})=>{
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00Z'));await page.setViewportSize({width,height:1000});await page.goto('/whats-on/');
 // Nick, 6 Dec 2026: the Christmas Fayre pill left the listing; one pill remains.
 const actions=page.locator('[data-pill-ctas] .event-list-cta--button:visible,[data-pill-ctas] .button:visible');expect(await actions.count()).toBeGreaterThanOrEqual(1);
 for(const action of await actions.all()){
  const positions=await action.evaluate(e=>{const rect=e.getBoundingClientRect(),label=e.querySelector('.cta-label')!,walker=document.createTreeWalker(label,NodeFilter.SHOW_TEXT);let n;let left=Infinity,right=-Infinity;const range=document.createRange();while(n=walker.nextNode()){if(!n.textContent?.trim()||n.parentElement?.closest('[aria-hidden]'))continue;range.selectNodeContents(n);const r=range.getBoundingClientRect();left=Math.min(left,r.left);right=Math.max(right,r.right)}const arrow=e.querySelector('.cta-icon')!.getBoundingClientRect();return{left:left-rect.left,padding:parseFloat(getComputedStyle(e).paddingLeft),right:rect.right-arrow.right,overlap:arrow.left-right,centre:(left+right)/2,boxCentre:(rect.left+rect.right)/2}});
  // Rule B (Nick, 27 Dec 2026): the arrow follows the words at an 8px gap and
  // the label and arrow centre together, so the space to the right of the
  // arrow equals the pill's own left padding.
  expect(positions.overlap).toBeGreaterThanOrEqual(4);
  expect(positions.overlap).toBeLessThanOrEqual(12);
  expect(Math.abs(positions.right-positions.padding)).toBeLessThanOrEqual(4);
 }
});
