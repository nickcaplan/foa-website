import { expect, test, type Page } from "@playwright/test";

// Nick, 29 Dec: a label inside a pill or button must sit centred both ways.
// A baseline-aligned chip label sat high in its pill, so this checks the gap
// above and below (and either side of) the text against the control's box.
const offCentre = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((elements) =>
    elements
      .filter((element) => (element as HTMLElement).offsetParent !== null)
      .map((element) => {
        const box = element.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(element);
        const text = range.getBoundingClientRect();
        return {
          label: (element.textContent || "").trim().slice(0, 24),
          vertical: Math.abs(text.top - box.top - (box.bottom - text.bottom)),
          horizontal: Math.abs(text.left - box.left - (box.right - text.right)),
          height: Math.round(box.height),
        };
      }),
  );

test("every filter pill and button label is centred at phone and desktop widths", async ({ page }) => {
  for (const width of [320, 390, 1440]) {
    for (const scale of ["100%", "200%"]) {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
      await page.goto("/clubs/?year=1&day=tue");
      // Phones keep the filters behind a button; open them so the chips are on screen.
      const toggle = page.locator("[data-clubs-filter-toggle]");
      if (await toggle.isVisible()) await toggle.click();
      if (scale !== "100%") await page.evaluate((value) => (document.documentElement.style.fontSize = value), scale);

      for (const selector of [".clubs-chip", ".clubs-clear", ".clubs-page .button"]) {
        for (const control of await offCentre(page, selector)) {
          expect(control.vertical, `${selector} "${control.label}" ${width}px ${scale}: centred vertically`).toBeLessThanOrEqual(1.5);
          expect(control.horizontal, `${selector} "${control.label}" ${width}px ${scale}: centred horizontally`).toBeLessThanOrEqual(1.5);
        }
      }
    }
  }
});

test("filter pills are a 44px tap target and do not stretch across a wide screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await page.goto("/clubs/");
  const toggle = page.locator("[data-clubs-filter-toggle]");
  if (await toggle.isVisible()) await toggle.click();
  const phone = await page.locator(".clubs-chip").evaluateAll((chips) => chips.map((chip) => Math.round(chip.getBoundingClientRect().height)));
  for (const height of phone) expect(height).toBeGreaterThanOrEqual(44);

  await page.setViewportSize({ width: 1440, height: 900 });
  const desktop = await page.locator(".clubs-chip").evaluateAll((chips) => chips.map((chip) => Math.round(chip.getBoundingClientRect().width)));
  for (const width of desktop) expect(width).toBeLessThanOrEqual(160);
});
