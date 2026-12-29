import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 900 } });
await p.goto('http://127.0.0.1:8123/clubs/');
await p.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
const res = await p.evaluate(() => {
  const main = document.querySelector('main');
  const out = [];
  for (const child of main.children) {
    const prev = child.style.display; child.style.display = 'none';
    out.push({ cls: child.className.toString().slice(0,26), sw: document.documentElement.scrollWidth });
    child.style.display = prev;
  }
  return { base: document.documentElement.scrollWidth, out };
});
console.log('BISECT', JSON.stringify(res));
const hero = await p.evaluate(() => {
  const h = document.querySelector('.view-hero h1'); const r = h.getBoundingClientRect();
  return { h1w: Math.round(r.width), h1right: Math.round(r.right), innerW: innerWidth };
});
console.log('HERO', JSON.stringify(hero));
await b.close();
