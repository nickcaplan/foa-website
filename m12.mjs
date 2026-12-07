import { chromium } from "playwright";
const b = await chromium.launch();
for (const w of [320, 360, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto("http://localhost:4339/", { waitUntil: "networkidle" });
  await p.evaluate(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await p.reload({ waitUntil: "networkidle" });
  const r = await p.evaluate(() => {
    const figs = [...document.querySelectorAll(".thanks-hero__photos figure")].map((f) => Math.round(f.getBoundingClientRect().height * 10) / 10);
    const btns = [...document.querySelectorAll(".thanks-hero__actions .button")].map((e) => {
      const box = e.getBoundingClientRect();
      const icon = e.querySelector(".cta-icon svg").getBoundingClientRect();
      const word = e.querySelector(".cta-word");
      const rng = document.createRange(); rng.selectNodeContents(word);
      const lab = rng.getBoundingClientRect();
      return { h: Math.round(box.height * 10) / 10, labR: Math.round(lab.right * 10) / 10, icL: Math.round(icon.left * 10) / 10, gap: Math.round((icon.left - lab.right) * 10) / 10, inset: Math.round((box.right - icon.right) * 10) / 10, lines: Math.round(lab.height / (parseFloat(getComputedStyle(e).fontSize) * 1.2)) };
    });
    return { figs, btns };
  });
  console.log(w, JSON.stringify(r));
  // 200% text
  await p.evaluate(() => {
    const els = [...document.querySelectorAll("body *")];
    const sizes = els.map((e) => parseFloat(getComputedStyle(e).fontSize));
    els.forEach((e, i) => e.style.setProperty("font-size", `${sizes[i] * 2}px`, "important"));
  });
  const z = await p.evaluate(() => {
    const figs = [...document.querySelectorAll(".thanks-hero__photos figure")].map((f) => Math.round(f.getBoundingClientRect().height * 10) / 10);
    const caps = [...document.querySelectorAll(".thanks-hero__photos figcaption")].map((c) => ({ clipV: c.scrollHeight > c.clientHeight + 1 }));
    const btns = [...document.querySelectorAll(".thanks-hero__actions .button")].map((e) => Math.round(e.getBoundingClientRect().height * 10) / 10);
    const over = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    return { figs, caps, btns, over };
  });
  console.log(w, "200%", JSON.stringify(z));
  await p.close();
}
await b.close();
