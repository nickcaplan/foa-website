import { expect, test } from "@playwright/test";

const open = async (page: import("@playwright/test").Page, width = 390) => {
  await page.setViewportSize({ width, height: 900 });
  await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await page.goto("/clubs/");
};

const cards = (page: import("@playwright/test").Page) => page.locator("[data-club]");

test("the clubs page lists all 17 slots by day", async ({ page }) => {
  await open(page);
  await expect(cards(page)).toHaveCount(17);
  for (const day of ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]) {
    await expect(page.getByRole("heading", { level: 2, name: day, exact: true })).toBeVisible();
  }
});

test("choosing a year group shows only that year's clubs and hides empty days", async ({ page }) => {
  await open(page);
  const status = page.locator("[data-clubs-status]");
  await expect(status).toHaveText("Showing all 17 clubs.");

  await page.selectOption("[data-clubs-year]", "1");
  await expect(status).toHaveText("Showing 7 clubs open to Year 1.");
  await expect(cards(page).locator("visible=true")).toHaveCount(7);
  // Year 1 has nothing on a Monday, so that whole day leaves the page.
  await expect(page.locator("#monday")).toBeHidden();

  await page.selectOption("[data-clubs-year]", "6");
  await expect(status).toHaveText("Showing 11 clubs open to Year 6.");
  await expect(page.locator("#monday")).toBeVisible();

  await page.selectOption("[data-clubs-year]", "all");
  await expect(status).toHaveText("Showing all 17 clubs.");
  await expect(page.locator("#monday")).toBeVisible();
});

test("every booking route is a link to the provider or plain wording", async ({ page }) => {
  await open(page, 1440);
  const links = page.locator("[data-club] a.club-book");
  await expect(links.first()).toHaveAttribute("target", "_blank");
  await expect(links.first()).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.locator("[data-club] .club-book--none").first()).toContainText("school clubs letter");
});
