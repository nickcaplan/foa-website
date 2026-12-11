import { expect, test } from "@playwright/test";

for (const width of [320, 1440]) {
  test(`legacy archive anchor, toggle and permanent issue link coexist at ${width}px`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await page.route("**/*", (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/newsletter/#newsletter-issue-half-term-2026", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Reject analytics cookies" }).click();
    if (width === 320) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const article = page.locator("#newsletter-issue-half-term-2026");
    if (width === 1440) await expect(page.locator(".newsletter-reading-board").locator(article)).toBeVisible();
    const link = article.getByRole("link", { name: "Open issue page: Half Term Newsletter" });
    const toggle = article.locator(".newsletter-read-more");
    await expect(link).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(link).toBeVisible();
    if (width === 320) {
      const [action, permalink] = await Promise.all([toggle.boundingBox(), link.boundingBox()]);
      expect(permalink!.y).toBeGreaterThanOrEqual(action!.y + action!.height);
      expect(permalink!.x + permalink!.width).toBeLessThanOrEqual(width);
    }
    await Promise.all([
      page.waitForURL(/\/newsletter\/half-term-2026\/$/, { waitUntil: "domcontentloaded" }),
      link.click({ noWaitAfter: true }),
    ]);
    await expect(page.getByRole("heading", { level: 1, name: "Half Term Newsletter" })).toBeVisible();
    await expect(page.locator(".newsletter-issue .newsletter-summary-section")).toHaveCount(7);
    await expect(page.getByRole("navigation", { name: "Newsletter issues" })).toHaveCount(0);
    await Promise.all([
      page.waitForURL(/\/newsletter\/$/, { waitUntil: "domcontentloaded" }),
      page.getByRole("link", { name: "All newsletters", exact: true }).click({ noWaitAfter: true }),
    ]);
    await expect(page.getByRole("link", { name: "Open issue page: Christmas Round‑up" })).toBeVisible();
  });
}

test("the latest permanent page keeps the full issue when JavaScript is off", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`${baseURL}/newsletter/christmas-round-up-2026/`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1, name: "Christmas Round‑up" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Martin Flashman and Co" })).toBeVisible();
    await expect(page.locator(".newsletter-issue .newsletter-summary-section")).toHaveCount(11);
  } finally { await context.close(); }
});
