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

test("the year and day filters are multi-select, and hide the days they empty", async ({ page }) => {
  await open(page);
  const status = page.locator("[data-clubs-status]");
  await expect(status).toContainText("17 clubs from 9 providers");

  await page.getByRole("button", { name: /^Year 1,/ }).click();
  await expect(status).toHaveText("7 clubs · Y1");
  await expect(cards(page).locator("visible=true")).toHaveCount(7);
  // Year 1 has nothing on a Monday, so that whole day leaves the page.
  await expect(page.locator("#monday")).toBeHidden();

  await page.getByRole("button", { name: /^Year 6,/ }).click();
  await expect(status).toHaveText("16 clubs · Y1 and Y6");
  await expect(page.locator("#monday")).toBeVisible();

  // A second day joins the first rather than replacing it.
  await page.getByRole("button", { name: /^Tuesday,/ }).click();
  await expect(status).toHaveText("4 clubs · Tue · Y1 and Y6");
  await page.getByRole("button", { name: /^Thursday,/ }).click();
  await expect(status).toHaveText("7 clubs · Tue and Thu · Y1 and Y6");
  await expect(page.locator("#monday")).toBeHidden();
  await expect(page.locator("#wednesday")).toBeHidden();

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(status).toContainText("17 clubs from 9 providers");
  await expect(cards(page).locator("visible=true")).toHaveCount(17);
  await expect(page.locator("#monday")).toBeVisible();
});

test("every booking route is a link to the provider or plain wording", async ({ page }) => {
  await open(page, 1440);
  const links = page.locator("[data-club] a.club-book");
  await expect(links.first()).toHaveAttribute("target", "_blank");
  await expect(links.first()).toHaveAttribute("rel", "noopener noreferrer");
  // Chess books by email with the provider, as the school's list says.
  const chess = page.locator("[data-club]").filter({ hasText: "Chess" }).first();
  await expect(chess.locator("a.club-book--email")).toHaveAttribute("href", "mailto:markjosse@hotmail.com");
  // The Art Club rows book by email, and show the address rather than the letter.
  const emails = page.locator("[data-club] a.club-book--email");
  await expect(emails).toHaveCount(3); // both Art Club rows plus chess
  await expect(emails.first()).toHaveAttribute("href", "mailto:ourartclub4fun@gmail.com");
});

test("a booking address shares its label's line at phone width, and no card ends in empty space", async ({ page }) => {
  for (const width of [320, 390]) {
    await open(page, width);

    if (width === 390) {
      const rows = await page.locator("[data-club] .club-book--email").evaluateAll((links) =>
        links.map((link) => {
          const row = link.closest("div") as HTMLElement;
          const label = row.querySelector("dt") as HTMLElement;
          return {
            sharesLine: Math.abs(link.getBoundingClientRect().top - label.getBoundingClientRect().top) < 12,
            rowHeight: Math.round(row.getBoundingClientRect().height),
          };
        }),
      );
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row.sharesLine, "the address shares its label's line").toBe(true);
        expect(row.rowHeight, "the booking row is one line tall").toBeLessThanOrEqual(40);
      }
    }

    // Nick, 29 Dec: a card must not carry empty space below its last line.
    const slack = await page.locator("[data-club]").evaluateAll((all) =>
      all.map((card) => {
        const box = card.getBoundingClientRect();
        const last = [...card.children].filter((child) => child.getBoundingClientRect().height > 0).pop() as HTMLElement;
        const padding = parseFloat(getComputedStyle(card).paddingBottom);
        return Math.round(box.bottom - last.getBoundingClientRect().bottom - padding);
      }),
    );
    expect(Math.max(...slack), `no card ends in empty space at ${width}px`).toBeLessThanOrEqual(1);
  }
});

test("an empty choice is offered switched off, without printing counts on the chips", async ({ page }) => {
  await open(page);
  // The count is in the accessible name only; the chip itself stays quiet.
  await expect(page.getByRole("button", { name: "Monday, 2 clubs" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Year 4, 12 clubs" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Monday, 2 clubs" })).toHaveText("Mon");

  await page.getByRole("button", { name: /^Year 1,/ }).click();
  // Year 1 has nothing on a Monday, so that day is shown but disabled.
  const monday = page.getByRole("button", { name: "Monday, 0 clubs" });
  await expect(monday).toBeVisible();
  await expect(monday).toBeDisabled();
  await expect(page.getByRole("button", { name: "Tuesday, 2 clubs" })).toBeEnabled();
});

test("the filter lives in the address, so a filtered list can be shared and reloaded", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^Year 1,/ }).click();
  await page.getByRole("button", { name: /^Tuesday,/ }).click();
  await expect(page).toHaveURL(/\?day=tue&year=1$/);
  await expect(page.locator("[data-clubs-status]")).toHaveText("2 clubs · Tue · Y1");

  await page.reload();
  await expect(page.locator("[data-clubs-status]")).toHaveText("2 clubs · Tue · Y1");
  await expect(page.getByRole("button", { name: /^Tuesday,/ })).toHaveAttribute("aria-pressed", "true");

  // A hand-typed or shared link with the long day name works too.
  await page.goto("/clubs/?day=mon,thu&year=2");
  await expect(page.locator("[data-clubs-status]")).toHaveText("3 clubs · Mon and Thu · Y2");

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/clubs\/$/);
  await expect(page.locator("[data-clubs-status]")).toContainText("17 clubs from 9 providers");
});

test("filtering never moves the page below the status line", async ({ page }) => {
  for (const width of [320, 390, 1440]) {
    await open(page, width);
    const top = () => page.evaluate(() => Math.round(document.querySelector("#monday h2").getBoundingClientRect().top));
    const summary = () => page.evaluate(() => Math.round(document.querySelector(".clubs-summary").getBoundingClientRect().height));
    const before = { top: await top(), summary: await summary() };
    await page.getByRole("button", { name: /^Year 3,/ }).click();
    await expect(page.locator("[data-clubs-status]")).toContainText("Y3");
    const after = { top: await top(), summary: await summary() };
    expect(after.top, `${width}px: the day heading does not move when a filter is used`).toBe(before.top);
    expect(after.summary, `${width}px: the status row keeps its height`).toBe(before.summary);

    // Every day and every year at once is the longest the line can get.
    for (const name of [/^Monday,/, /^Tuesday,/, /^Wednesday,/, /^Thursday,/, /^Friday,/]) {
      const chip = page.getByRole("button", { name });
      if (await chip.isEnabled()) await chip.click();
    }
    expect(await summary(), `${width}px: the status row still keeps its height`).toBe(before.summary);
  }
});
