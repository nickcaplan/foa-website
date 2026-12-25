import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { routes } from "./routes";

test("every public page in the build is covered by the accessibility scans", () => {
  // Active pages are discovered; both retired URLs have separate redirect checks.
  expect(routes.length).toBeGreaterThan(0);
  expect(new Set(routes).size).toBe(routes.length);
  for (const retired of ["/events/fireworks-2026/", "/fireworks-volunteering/"]) expect(routes).not.toContain(retired);
  expect(routes).toContain("/");
  expect(routes).toContain("/404.html");
});

for (const route of routes) {
  test(`${route} has no serious or critical accessibility violations`, async ({ page }) => {
    await page.goto(route);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const violations = results.violations.filter(({ impact }) =>
      impact === "serious" || impact === "critical"
    );

    expect(violations).toEqual([]);
  });
}

for (const [theme, outline] of [["day", "rgb(240, 169, 40)"], ["night", "rgb(255, 197, 113)"]] as const) {
  test(`the skip link moves focus without outlining main in ${theme} mode`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("foa-theme", value), theme);
    // The fragment target must stay focusable; otherwise focus can stay on body.
    await page.goto("/");
    if (theme === "night") await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
    else await expect(page.locator("html")).not.toHaveAttribute("data-theme");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    const main = page.getByRole("main");
    await page.keyboard.press("Tab");
    await expect(skip, "the skip link is the first stop").toBeFocused();
    await expect(skip).toBeInViewport();
    await expect(skip).toHaveCSS("outline-width", "3px");
    await expect(skip).toHaveCSS("outline-style", "solid");
    await expect(skip).toHaveCSS("outline-color", outline);
    await page.keyboard.press("Enter");
    await expect(main, "activating the skip link focuses main").toBeFocused();
    await expect(main).toHaveCSS("outline-style", "none");
    await page.keyboard.press("Tab");
    const next = main.locator(":focus-visible");
    await expect(next, "the next Tab lands on a visible-focus control inside main").toBeFocused();
    await expect(next).toHaveCSS("outline-width", "3px");
    await expect(next).toHaveCSS("outline-style", "solid");
  });
}

test("full archived issues have no serious or critical accessibility violations", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  for (const id of ["christmas-fayre-2026", "back-to-school-2026"]) {
    await page.goto(`/newsletter/${id}/`);
    await expect(page.locator(".newsletter-board .newsletter-sign-off")).toBeVisible();
    const results = await new AxeBuilder({ page }).include(".newsletter-board")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
  }
});

test("the reading room selector and an older issue summary are accessible", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/newsletter/");
  await page.getByRole("navigation", { name: "Newsletter issues" }).getByRole("link").nth(1).click();
  await expect(page.locator(".newsletter-reading-board .newsletter-archive-link")).toBeVisible();
  const results = await new AxeBuilder({ page }).include(".newsletter-page")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
});

test.describe("mobile viewport", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const scan = (page: Page) =>
    new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
  const seriousOrCritical = (results: Awaited<ReturnType<typeof scan>>) =>
    results.violations.filter(({ impact }) => impact === "serious" || impact === "critical");

  for (const route of routes) {
    test(`${route} has no serious or critical violations and does not scroll sideways`, async ({ page }) => {
      await page.goto(route);

      await expect(page.getByRole("navigation", { name: "Primary navigation" })).toBeHidden();
      const menuButton = page.getByRole("button", { name: "Open menu" });
      await expect(menuButton).toBeVisible();
      const target = await menuButton.boundingBox();
      expect(target).not.toBeNull();
      expect(target!.width).toBeGreaterThanOrEqual(44);
      expect(target!.height).toBeGreaterThanOrEqual(44);
      expect(seriousOrCritical(await scan(page))).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test("the open mobile menu has no serious or critical violations", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();

    expect(seriousOrCritical(await scan(page))).toEqual([]);
  });
});
