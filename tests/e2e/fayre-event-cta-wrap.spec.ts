import { expect, test } from "@playwright/test";

// Nick, 6 Dec 2026: the Art, Stalls and Email (Get in touch) CTAs are removed
// from the Fayre page; only the supporters part remains. Pin the removal at
// 200% text so these CTAs cannot quietly return.
for (const width of [320, 390, 448, 768]) {
  for (const theme of ["day", "night"]) {
    test(`event CTAs are gone at ${width}px with 200% text (${theme})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((t) => { localStorage.setItem("foa-theme", t); localStorage.setItem("foa-cookie-preferences", "essential"); }, theme);
      await page.goto("/events/christmas-fayre-2026/");
      await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
      await expect(page.locator(".xmas-art-cta, .xmas-stalls-cta, main a.button[href^='mailto']")).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  }
}
