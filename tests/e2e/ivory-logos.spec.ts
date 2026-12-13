import { expect, test } from "@playwright/test";

const routes = [
  ["/", "foa-logo-ivory.svg"],
  ["/uniform/", "foa-logo-ivory.svg"],
  ["/newsletter/", "foa-logo-ivory.svg"],
];

for (const width of [390, 1440]) {
  test(`ivory artwork loads and retains responsive branding in both modes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [route, artwork] of routes) {
      await page.goto(route);
      await page.evaluate(() => document.documentElement.removeAttribute("data-theme"));
      const identityBar = width < 1024 && route === "/";
      const expectedArtwork = identityBar ? "foa-logo-christmas-ivory.svg" : artwork;
      const logo = page.locator(width < 1024 ? (identityBar ? ".homepage-mobile-identity img" : ".mobile-page-logo:visible img") : ".site-header .home-introduction img");
      await expect(logo).toBeVisible();
      expect(await logo.getAttribute("src")).toContain(`/brand/${expectedArtwork}`);
      await expect(logo).toHaveJSProperty("complete", true);
      expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      const day = await logo.boundingBox();
      expect(day).not.toBeNull();
      if (identityBar) {
        expect(day!.width).toBeCloseTo(48, 0);
      } else if (artwork === "foa-logo-ivory.svg") {
        await expect(logo).not.toHaveClass(/brand-logo--festive/);
        // Every page's mobile heading logo is the shared 128px, sitting beside
        // the heading; the newsletter hub's compact hero crest is 64px (12 Dec 2026).
        const mobileLogo = route === "/" ? 48 : route === "/newsletter/" ? 64 : 128;
        expect(day!.width).toBeCloseTo(width < 1024 ? mobileLogo : 112, 0);
      }
      await page.evaluate(() => document.documentElement.setAttribute("data-theme", "night"));
      expect(await logo.boundingBox()).toEqual(day);
      expect(await logo.getAttribute("src")).toContain(`/brand/${expectedArtwork}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const footer = page.locator("footer img").first();
      expect(await footer.getAttribute("src")).toContain("/brand/foa-logo-ivory.svg");
    }
  });
}
