import { test, expect } from "@playwright/test";

// One button standard: every visible button in the page body is a pill (25px radius) at
// least 50px high with a 16px label (15px on phones). Controls that share a
// page must not differ in size, shape or type.
const routes = ["/", "/events/christmas-fayre-2026/", "/christmas-fayre-volunteering/", "/christmas-fayre-supporters/"];

for (const route of routes) {
  for (const width of [320, 390, 1440]) {
    test(`${route} buttons follow the one standard at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
      await page.goto(route);
      const rows = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("main a.button, main button.button, main .fayre-supporters__button, main .event-list-cta--button")]
          .filter((e) => e.offsetParent && !e.closest(".message-actions"))
          .map((e) => {
            const box = e.getBoundingClientRect();
            const style = getComputedStyle(e);
            return { label: (e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 30), height: box.height, radius: style.borderTopLeftRadius, size: parseFloat(style.fontSize) };
          }),
      );
      expect(rows.length).toBeGreaterThan(0);
      const expectedSize = width <= 415 ? 15 : 16;
      for (const row of rows) {
        expect(row.height, `${row.label} height`).toBeGreaterThanOrEqual(49.5);
        expect(row.radius, `${row.label} radius`).toBe("25px");
        expect(row.size, `${row.label} font size`).toBe(expectedSize);
      }
    });
  }
}

for (const width of [768, 1024, 1440]) {
  test(`the Martin Flashman lead button is the same width as the card buttons at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
    await page.goto("/christmas-fayre-supporters/");
    const { lead, card } = await page.evaluate(() => ({
      lead: document.querySelector<HTMLElement>(".fayre-lead__actions .button")!.getBoundingClientRect().width,
      card: document.querySelector<HTMLElement>(".supporter-card .fayre-supporters__button")!.getBoundingClientRect().width,
    }));
    if (width >= 1152) expect(Math.round(lead)).toBe(Math.round(card));
    else expect(lead).toBeLessThanOrEqual(card + 1);
  });
}
