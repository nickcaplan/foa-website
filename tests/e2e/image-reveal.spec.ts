import { test, expect } from "@playwright/test";

// 20 November 2026: Nick's phone caught the Supporters hero showing three
// empty white boxes mid-load on a slow connection. Logos and tiles now stay
// invisible until their bytes arrive, then fade in, so a slow load never
// reads as broken. Failed images are revealed so their alt text still shows,
// and without scripting images render normally. The Christmas Fayre page and
// its supporter cards were retired 6 December 2026 (supporters now live in
// the homepage hero strip), so the committee portraits carry the reveal
// contract here.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("foa-theme", "night");
    localStorage.setItem("foa-cookie-preferences", "essential");
  });
});

test("a stuck committee portrait never leaves an empty painted frame", async ({ page }) => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/committee\/[^/]+\.(jpg|jpeg|png|webp|avif)/, async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("/committee/", { waitUntil: "domcontentloaded" });
  const frame = page.locator(".member-photo").first();
  await frame.scrollIntoViewIfNeeded();
  await expect(frame).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  release();
  await expect(frame.locator("img")).toHaveClass(/is-loaded/);
  await expect(frame).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("loaded brand logos fade in on an ordinary page", async ({ page }) => {
  await page.goto("/committee/");
  const portrait = page.locator(".member-photo img").first();
  // Lazy below the fold: bring it into view so the browser fetches it.
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toHaveClass(/is-loaded/);
  await expect(portrait).toHaveCSS("opacity", "1");
});
