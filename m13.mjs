import { chromium } from "playwright";
const b = await chromium.launch();
for (const w of [320, 360, 375, 390, 412, 430]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto("http://localhost:4341/", { waitUntil: "networkidle" });
  await p.evaluate(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await p.reload({ waitUntil: "networkidle" });
  await p.evaluate(() => {
    const els = [...document.querySelectorAll("body *")];
    const sizes = els.map((e) => parseFloat(getComputedStyle(e).fontSize));
    els.forEach((e, i) => e.style.setProperty("font-size", `${sizes[i] * 2}px`, "important"));
  });
  const z = await p.evaluate(() => {
    const caps = [...document.querySelectorAll(".thanks-hero__photos figcaption")].map((c) => ({ dW: c.scrollWidth - c.clientWidth, dH: c.scrollHeight - c.clientHeight }));
    const figs = [...document.querySelectorAll(".thanks-hero__photos figure")].map((f) => Math.round(f.getBoundingClientRect().height * 10) / 10);
    const btns = [...document.querySelectorAll(".thanks-hero__actions .button")].map((e) => Math.round(e.getBoundingClientRect().height * 10) / 10);
    return { caps, figs, btns };
  });
  console.log(w, "200%", JSON.stringify(z));
  await p.close();
}
await b.close();
