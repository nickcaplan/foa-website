import { chromium } from 'playwright';
const b = await chromium.launch();
for (const [name, width, height, full] of [['homepage-390',390,844,true],['homepage-1440',1440,1000,true]]) {
  const page = await b.newPage({ viewport: { width, height } });
  await page.goto('http://127.0.0.1:4321/', { waitUntil: 'networkidle' });
  await page.addInitScript(() => localStorage.setItem('foa-cookie-preferences','essential'));
  await page.goto('http://127.0.0.1/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `/tmp/${name}.png`, fullPage: full });
  await page.close();
}
await b.close();
