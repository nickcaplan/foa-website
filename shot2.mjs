import { chromium } from "playwright";
const b = await chromium.launch();
for (const w of [320, 390, 1280]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto("http://localhost:4336/", { waitUntil: "networkidle" });
  await p.evaluate(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await p.reload({ waitUntil: "networkidle" });
  await p.evaluate(() => document.querySelector(".skip-link")?.remove());
  const el = await p.$(".thanks-hero");
  await el.screenshot({ path: `/tmp/w/s287d-${w}.png` });
  await p.close();
}
await b.close();
