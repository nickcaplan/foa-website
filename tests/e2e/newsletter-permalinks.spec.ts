import { expect, test } from "@playwright/test";

for (const width of [320, 1440]) {
  test(`legacy archive anchor leads to the single permanent issue action at ${width}px`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await page.route("**/*", (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/newsletter/#newsletter-issue-half-term-2026", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Reject analytics cookies" }).click();
    if (width === 320) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const article = page.locator("#newsletter-issue-half-term-2026");
    if (width === 1440) await expect(page.locator(".newsletter-reading-board").locator(article)).toBeVisible();
    const link = article.getByRole("link", { name: "Read in full: Half Term Newsletter" });
    await expect(link).toBeVisible();
    await expect(article.getByRole("link")).toHaveCount(1);
    await expect(article.getByRole("button")).toHaveCount(0);
    await expect(link).toHaveAttribute("href", "/newsletter/half-term-2026/");
    if (width === 320) {
      const box = (await link.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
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
      page.locator(".view-hero").getByRole("link", { name: "All Newsletters", exact: true }).click({ noWaitAfter: true }),
    ]);
    await expect(page.getByRole("heading", { level: 1, name: "Christmas Round‑up" })).toBeVisible();
  });
}

for (const { width, size, issue, position, theme } of [
  { width: 320, size: 200, issue: "november-2026", position: "bottom", theme: "night" },
  { width: 390, size: 200, issue: "november-2026", position: "top", theme: "day" },
  { width: 1440, size: 100, issue: "november-2026", position: "top", theme: "night" },
] as const) {
  test(`the ${position} newsletter return works by keyboard at ${width}px / ${size}%`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(theme => {
      localStorage.setItem("foa-cookie-preferences", "essential");
      localStorage.setItem("foa-theme", theme);
    }, theme);
    await page.goto(`/newsletter/${issue}/`, { waitUntil: "domcontentloaded" });
    if (size !== 100) await page.addStyleTag({ content: `html { font-size: ${size}% !important; }` });
    const main = page.getByRole("main");
    const links = main.getByRole("link", { name: "All Newsletters", exact: true });
    await expect(links).toHaveCount(2);
    const target = main.locator(`[data-newsletter-back="${position}"]`).getByRole("link");
    await expect(target).toHaveAttribute("href", "/newsletter/");
    for (const link of await links.all()) {
      const support = await link.evaluate(el => {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return {
          contained: box.left >= 0 && box.right <= innerWidth,
          fits: document.documentElement.scrollWidth === innerWidth,
          tapTarget: box.height >= 44,
          visibleBorder: parseFloat(style.borderTopWidth) >= 1 && style.borderTopStyle === "solid",
        };
      });
      expect(support).toEqual({ contained: true, fits: true, tapTarget: true, visibleBorder: true });
    }
    // Start the tab sequence at the main region (the existing skip link's target).
    await main.focus();
    await expect(main).toBeFocused();
    const controls = await main.locator("a[href], button, input, select, [tabindex='0']").count();
    for (let step = 0; step < controls && !(await target.evaluate(el => el === document.activeElement)); step++) {
      await page.keyboard.press("Tab");
    }
    await expect(target).toBeFocused();
    await expect(target).toHaveCSS("outline-style", "solid");
    await expect.poll(() => target.evaluate(el => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
      return ring > 0 && rect.left - ring >= 0 && rect.right + ring <= innerWidth &&
        rect.top - ring >= 0 && rect.bottom + ring <= innerHeight;
    })).toBe(true);
    await Promise.all([page.waitForURL(origin + "/newsletter/", { waitUntil: "domcontentloaded" }), page.keyboard.press("Enter")]);
    await expect(page.getByRole("heading", { level: 1, name: "Christmas Round‑up" })).toBeVisible();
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
    await expect(page.locator("[data-newsletter-back]")).toHaveCount(0);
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

for (const [width, scale, id, savedCookies, delayed] of [
  [320, 100, "newsletter-back-to-school-2026-more", true, true],
  [320, 200, "newsletter-november-2026-more", true, true],
  [320, 200, "newsletter-issue-half-term-2026", false, true],
  [320, 200, "newsletter-issue-half-term-2026", true, true],
  [390, 100, "newsletter-november-2026-more", false, false],
  [768, 100, "newsletter-issue-half-term-2026", true, true],
  [1440, 100, "newsletter-issue-november-2026", true, true],
  [1440, 100, "newsletter-november-2026-more", true, false],
] as const) {
  test(`cold legacy fragment #${id} lands clear at ${width}px / ${scale}% (saved consent: ${savedCookies}, delayed: ${delayed})`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await page.route("**/*", async route => {
      if (new URL(route.request().url()).origin !== origin) return route.abort();
      if (delayed && route.request().resourceType() === "image") await new Promise(resolve => setTimeout(resolve, 250));
      return route.continue();
    });
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(({ size, saved }) => {
      if (saved) localStorage.setItem("foa-cookie-preferences", "essential");
      if (size !== 100) {
        const anchorSize = new MutationObserver(() => {
          if (!document.documentElement) return;
          document.documentElement.style.fontSize = `${size}%`;
          anchorSize.disconnect();
        });
        anchorSize.observe(document, { childList: true });
      }
    }, { size: scale, saved: savedCookies });
    await page.goto(`/newsletter/#${id}`);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    if (id === "newsletter-issue-half-term-2026" && width === 320 && savedCookies) {
      // Simulate a late change above the target after its first alignment.
      await page.addStyleTag({ content: ".newsletter-issue { padding-block-end: 140px !important; }" });
    }
    const card = page.locator(`[id="${id}"]`).locator("xpath=ancestor-or-self::article[1]");
    if (width === 1440) await expect(card.locator("xpath=parent::*")).toHaveClass(/newsletter-reading-board/);
    await expect.poll(() => page.evaluate(targetId => {
      const target = document.getElementById(targetId)!;
      const arrow = target.closest("article")!.querySelector(".newsletter-archive-link svg")!;
      const { top } = target.getBoundingClientRect();
      const burger = document.querySelector(".menu-toggle")!.getBoundingClientRect();
      const arrowBox = arrow.getBoundingClientRect();
      const actionFragment = targetId.endsWith("-more");
      const label = target.closest("article")!.querySelector(".newsletter-summary-label")!.getBoundingClientRect();
      const visibleTop = actionFragment ? arrowBox.top : top;
      return (actionFragment || (label.top >= 0 && label.bottom <= innerHeight)) && top >= 0 && top < innerHeight && (!actionFragment || arrowBox.bottom <= innerHeight) &&
        (!burger.height || visibleTop >= burger.bottom + 8);
    }, id)).toBe(true);
  });
}
