import { chromium } from 'playwright';
const b = await chromium.launch();
for (const [name, width, height] of [['homepage-390',390,844],['homepage-1440',1440,1000]]) {
  const ctx = await b.newContext({ viewport: { width, height } });
  await ctx.addInitScript(() => localStorage.setItem('foa-cookie-preferences','essential'));
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4399/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `/tmp/${name}.png`, fullPage: true });
  await ctx.close();
}
await b.close();
console.log('done');
