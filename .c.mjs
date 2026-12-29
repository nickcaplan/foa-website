import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2 });
await page.addInitScript(() => { localStorage.setItem('foa-theme','night'); localStorage.setItem('foa-cookie-preferences','essential'); });
await page.goto('http://127.0.0.1:8099/clubs/', { waitUntil: 'load' });
await page.waitForTimeout(400);
const out = await page.evaluate(() => {
  const measure = (el) => {
    const b = el.getBoundingClientRect();
    const r = document.createRange(); r.selectNodeContents(el);
    const t = r.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      text: el.textContent.trim().slice(0, 12),
      boxH: +b.height.toFixed(1), textH: +t.height.toFixed(1),
      topGap: +(t.top - b.top).toFixed(1), bottomGap: +(b.bottom - t.bottom).toFixed(1),
      leftGap: +(t.left - b.left).toFixed(1), rightGap: +(b.right - t.right).toFixed(1),
      lineHeight: cs.lineHeight, padding: cs.padding, display: cs.display, alignItems: cs.alignItems, height: cs.height,
    };
  };
  return {
    chips: [...document.querySelectorAll('.clubs-chip')].slice(0, 3).map(measure),
    clear: measure(document.querySelector('[data-clubs-clear]')),
    pageButtons: [...document.querySelectorAll('.button, .clubs-clear, .theme-toggle, .menu-toggle')].slice(0, 4).map(measure),
  };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
