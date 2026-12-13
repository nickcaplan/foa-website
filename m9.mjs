import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 320, height: 800 } });
await p.goto("http://localhost:4321/", { waitUntil: "networkidle" });
await p.evaluate(() => localStorage.setItem("foa-cookie-preferences", "essential"));
await p.reload({ waitUntil: "networkidle" });
const r = await p.evaluate(() => [...document.querySelectorAll(".thanks-hero__actions .button")].map((e) => {
  const cs = getComputedStyle(e);
  const box = e.getBoundingClientRect();
  const icon = e.querySelector(".cta-icon");
  const isvg = icon.querySelector("svg").getBoundingClientRect();
  const tail = e.querySelector(".cta-tail") || e;
  const range = document.createRange(); range.selectNodeContents(e.firstChild);
  const lab = range.getBoundingClientRect();
  return { t: e.textContent.trim().slice(0, 22), pad: cs.paddingInline, fs: cs.fontSize, w: box.width, labW: Math.round(lab.width * 10) / 10, iconPos: getComputedStyle(icon).position, iconW: isvg.width, iconLeft: Math.round(isvg.left * 10) / 10, labRight: Math.round(lab.right * 10) / 10, first: e.firstChild.nodeName + ":" + (e.firstChild.textContent || "").slice(0, 20) };
}));
console.log(JSON.stringify(r, null, 1));
await b.close();
