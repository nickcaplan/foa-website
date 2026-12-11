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
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 900 } });
  try {
    const page = await context.newPage();
    await page.goto(`${baseURL}/newsletter/christmas-round-up-2026/`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1, name: "Christmas Round‑up" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Martin Flashman and Co" })).toBeVisible();
    await expect(page.locator(".newsletter-issue .newsletter-summary-section")).toHaveCount(11);
    const issueLogo = await page.locator(".mobile-page-logo img").boundingBox();
    await page.goto(`${baseURL}/uniform/`, { waitUntil: "domcontentloaded" });
    const standardLogo = await page.locator(".mobile-page-logo img").boundingBox();
    expect(issueLogo).toEqual(standardLogo);
  } finally { await context.close(); }
});

for (const [width, fontSize] of [[390, "100%"], [320, "200%"]] as const) {
  test(`November's long raw URL wraps on the standalone issue at ${width}px / ${fontSize}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/newsletter/november-2026/", { waitUntil: "domcontentloaded" });
    await page.addStyleTag({ content: `html { font-size: ${fontSize} !important; }` });
    const article = page.locator(".newsletter-issue");
    const rawLink = article.getByRole("link", { name: "www.thefriendsofashley.org/events/christmas-fayre-2026/", exact: true });
    await expect(rawLink).toHaveAttribute("href", "/events/christmas-fayre-2026/");
    await expect(rawLink).toBeVisible();
    expect(await rawLink.evaluate(el => Array.from(el.getClientRects()).every(rect => rect.left >= 0 && rect.right <= innerWidth))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
