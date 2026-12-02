import {expect,test} from '@playwright/test';
const route='/christmas-fayre-volunteering/';
const code='s-6b8rcxcfrk1lv003tvbq';
for(const count of [1,11,20]) test(`most-help hero names the two activities with the most open places (${count})`,async({page})=>{
 await page.clock.install({time:new Date('2026-11-23T19:00:00Z')});
 // Isolate the mocked response from the deployment's newer retained seed.
 // Production deliberately rejects older data, so never inherit that seed here.
 await page.route('**/christmas-fayre-volunteering/',async r=>{
  const response=await r.fetch();
  const body=(await response.text()).replace(/data-availability-snapshot="[^"]*"/,'data-availability-snapshot="{}"');
  await r.fulfill({response,body});
 });
 const activities=Object.fromEntries([code,'s-58jrhbakre1cok8d8g46'].map((key,i)=>[key,{name:i?'Fun Zone':'Tokens + Maps',checkedAt:'2026-11-23T19:00:00Z',rows:[{endsAt:'2026-12-05T15:30:00Z',open:i?5:count}]}]));
 await page.route('**/fayre-availability.json',r=>r.fulfill({json:{schema:1,activities}}));
 await page.goto(route);
 const summary=page.locator('[data-most-help]');
 await expect(summary.locator('strong')).toHaveText('Most help needed');
 await expect(summary.locator('[data-help-content] > span')).toHaveText(count>5?[`Tokens + Maps - ${count} ${count===1?"place":"places"} left`,'Fun Zone - 5 places left']:['Fun Zone - 5 places left',`Tokens + Maps - ${count} ${count===1?"place":"places"} left`]);
});
test('missing data without a usable seed shows a check fallback',async({page})=>{
 await page.route('**/christmas-fayre-volunteering/',async r=>{
  const response=await r.fetch();
  const body=(await response.text()).replace(/data-availability-snapshot="[^"]*"/,'data-availability-snapshot="{}"');
  await r.fulfill({response,body});
 });
 await page.route('**/fayre-availability.json',r=>r.fulfill({json:{schema:1,activities:{}}}));
 await page.goto(route);
 await expect(page.locator('[data-help-content]')).toHaveText('Check JustSignup for places.');
});
test('no JavaScript hero uses the same validated count as its card',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();await page.goto(route);
 const numbers=page.locator('[data-availability-code] .fayre-volunteer__count');
 // The historical browser-fixture clock can predate the seed's check time.
 if(await numbers.count()){
  const counts=(await numbers.allTextContents()).map(t=>Number(t.split('/')[0].trim())).filter(n=>Number.isFinite(n));
  const max=Math.max(...counts);
  await expect(page.locator('[data-most-help] strong')).toHaveText('Most help needed');
  await expect(page.locator('[data-help-content] > span').first()).toContainText(max===0?'covered':`- ${max} place`);
 }else await expect(page.locator('[data-help-content]')).toHaveText('Check JustSignup for places.');
 await context.close();
});
test('ended event retains the finished message',async({page})=>{
 await page.clock.install({time:new Date('2026-12-05T16:00:00Z')});await page.goto(route);
 await expect(page.locator('[data-help-content]')).toHaveText('Volunteering has finished. Thank you to everyone who helped.');
});
