import { expect, test } from "@playwright/test";

// Preview builds are for review, not measurement: on a preview host the consent
// prompt never appears and analytics is never loaded. The preview hostname is
// proxied onto the local server so the real host check runs in the page.
const previewHost = "preview-test.foa-website.pages.dev";
const proxyPreview = async (page: import("@playwright/test").Page) => {
  await page.route(`https://${previewHost}/**`, async (route) => {
    const url = new URL(route.request().url());
    const response = await route.fetch({ url: `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT}${url.pathname}${url.search}` });
    await route.fulfill({ response });
  });
};

const analyticsRequests = async (page: import("@playwright/test").Page) => {
  const requests: string[] = [];
  await page.route(/(googletagmanager|google-analytics|analytics\.google)\.com/, (route) => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: "application/javascript", body: "" });
  });
  return requests;
};

test("a preview host never asks for consent and never loads analytics", async ({ page }) => {
  const requests = await analyticsRequests(page);
  await proxyPreview(page);
  await page.goto(`https://${previewHost}/clubs/`);
  expect(await page.evaluate(() => document.documentElement.dataset.previewHost)).toBe("true");
  await expect(page.locator("[data-cookie-banner]")).toBeHidden();
  expect(await page.evaluate(() => document.querySelectorAll("script[data-google-analytics]").length)).toBe(0);
  expect(await page.evaluate(() => "gtag" in window)).toBe(false);
  expect(requests).toEqual([]);
});

test("a preview host hides the Privacy control that would reopen the prompt", async ({ page }) => {
  await proxyPreview(page);
  await page.goto(`https://${previewHost}/privacy/`);
  await expect(page.locator("[data-cookie-preferences]")).toBeHidden();
});

test("the live site still asks, and only loads analytics after Allow", async ({ page }) => {
  const requests = await analyticsRequests(page);
  await page.goto("/clubs/");
  expect(await page.evaluate(() => document.documentElement.dataset.previewHost)).toBeUndefined();
  await expect(page.locator("[data-cookie-banner]")).toBeVisible();
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "Allow analytics cookies" }).click();
  await expect(page.locator("[data-cookie-banner]")).toBeHidden();
  expect(requests.length).toBeGreaterThan(0);
});
