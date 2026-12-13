import { chromium } from "playwright";
const b = await chromium.launch();
for (const w of [320, 360, 390, 412, 430]) {
  const p = await b.newPage({ viewport: { width: w, height: 800 } });
  await p.goto("http://localhost:4321/", { waitUntil: "networkidle" });
  await p.evaluate(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await p.reload({ waitUntil: "networkidle" });
  const r = await p.evaluate(() => [...document.querySelectorAll(".thanks-hero__actions .button")].map((e) => {
    const box = e.getBoundingClientRect();
    const icon = e.querySelector(".cta-icon svg").getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents(e.firstChild);
    let lab = range.getBoundingClientRect();
    return { t: e.textContent.trim().slice(0, 20), h: box.height, gap: Math.round((icon.left - lab.right) * 10) / 10 };
  }));
  console.log(w, JSON.stringify(r));
  await p.close();
}
// captions at remaining widths + zoom 200%
for (const [w, z] of [[412, 1], [430, 1], [360, 2], [320, 2]]) {
  const p = await b.newPage({ viewport: { width: Math.round(w / z), height: 700 } });
  await p.goto("http://localhost:4321/", { waitUntil: "networkidle" });
  await p.evaluate(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await p.reload({ waitUntil: "networkidle" });
  const r = await p.evaluate(() => [...document.querySelectorAll(".thanks-hero__photos figcaption")].map((c) => ({ t: c.textContent.trim(), h: Math.round(c.getBoundingClientRect().height * 10) / 10, clip: c.scrollWidth > c.clientWidth })));
  console.log("caps", w, "z" + z, JSON.stringify(r));
  await p.close();
}
await b.close();
