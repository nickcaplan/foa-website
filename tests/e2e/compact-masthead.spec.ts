import { expect, test } from "@playwright/test";

const routes = ["/gallery/", "/newsletter/"];

for (const route of routes) {
  test(`${route}: stacked compact masthead keeps the crest and copy together at text zoom`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
    await page.goto(route);
    const hero = page.locator(".view-hero--compact");
    const measure = () => hero.evaluate((element) => {
      const crest = element.querySelector(".page-logo-home")!.getBoundingClientRect();
      const copy = element.querySelector(".eyebrow")!.getBoundingClientRect();
      const menu = document.querySelector(".menu-toggle")!.getBoundingClientRect();
      return { crestX: crest.x, crestRight: crest.right, crestBottom: crest.bottom, copyX: copy.x, copyY: copy.y, menuBottom: menu.bottom };
    });

    const normal = await measure();
    expect(normal.copyX).toBeGreaterThan(normal.crestRight);
    expect(normal.copyY).toBeGreaterThanOrEqual(normal.menuBottom);

    // Enlarge text without widening the viewport; the masthead must stack.
    await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%", "important"));
    const enlarged = await measure();
    expect(enlarged.copyX).toBeCloseTo(enlarged.crestX, 0);
    expect(enlarged.copyY).toBeGreaterThanOrEqual(enlarged.menuBottom);
    const rowGap = enlarged.copyY - enlarged.crestBottom;
    expect(rowGap).toBeGreaterThanOrEqual(16);
    expect(rowGap).toBeLessThanOrEqual(32);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}
