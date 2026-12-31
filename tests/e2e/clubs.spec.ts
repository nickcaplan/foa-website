import { expect, test } from "@playwright/test";

const open = async (page: import("@playwright/test").Page, width = 390) => {
  await page.setViewportSize({ width, height: 900 });
  await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await page.goto("/clubs/");
  await showFilters(page);
};

// Phones keep the filters behind one button; every test that picks a chip opens
// them first, and the collapsed default has its own test.
const showFilters = async (page: import("@playwright/test").Page) => {
  const toggle = page.locator("[data-clubs-filter-toggle]");
  if (await toggle.isVisible()) {
    if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  }
};

const cards = (page: import("@playwright/test").Page) => page.locator("[data-club]");

test("the clubs page lists all 19 slots by day", async ({ page }) => {
  await open(page);
  await expect(cards(page)).toHaveCount(19);
  for (const day of ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]) {
    // The heading carries the day and its club count (Nick, 30 Dec 2026).
    await expect(page.getByRole("heading", { level: 2, name: new RegExp(`^${day}\\b`) })).toBeVisible();
  }
});

test("the year and day filters are multi-select, and hide the days they empty", async ({ page }) => {
  await open(page);
  const status = page.locator("[data-clubs-status]");
  await expect(status).toContainText("19 clubs from 9 providers");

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
  await expect(status).toContainText("19 clubs from 9 providers");
  await expect(cards(page).locator("visible=true")).toHaveCount(19);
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
  await expect(page.getByRole("button", { name: /^Before school,/ })).toHaveText("Before school");
  await expect(page.getByRole("button", { name: /^During school,/ })).toHaveText("During school");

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
  await showFilters(page);
  await expect(page.locator("[data-clubs-status]")).toHaveText("2 clubs · Tue · Y1");
  await expect(page.getByRole("button", { name: /^Tuesday,/ })).toHaveAttribute("aria-pressed", "true");

  // A hand-typed or shared link with the long day name works too.
  await page.goto("/clubs/?day=mon,thu&year=2");
  await showFilters(page);
  await expect(page.locator("[data-clubs-status]")).toHaveText("4 clubs · Mon and Thu · Y2");

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/clubs\/$/);
  await expect(page.locator("[data-clubs-status]")).toContainText("19 clubs from 9 providers");
});

test("the before and during school filter narrows the list with the day and year filters", async ({ page }) => {
  await open(page);
  const status = page.locator("[data-clubs-status]");
  const before = page.getByRole("button", { name: /^Before school,/ });
  const during = page.getByRole("button", { name: /^During school,/ });

  await before.click();
  await expect(page).toHaveURL(/\?when=before$/);
  await expect(status).toHaveText("9 clubs · before");
  await expect(cards(page).locator("visible=true")).toHaveCount(9);
  // Everything left starts before the school day.
  const starts = await page.locator("[data-club]:visible .club-time").allTextContents();
  expect(new Set(starts)).toEqual(new Set(["8:00 - 8:45am"]));

  // A day and a year narrow it further, and all three choices stay in the address.
  await page.getByRole("button", { name: /^Thursday,/ }).click();
  await expect(page).toHaveURL(/\?day=thu&when=before$/);
  await expect(status).toHaveText("3 clubs · Thu · before");
  await page.getByRole("button", { name: /^Year 2,/ }).click();
  await expect(page).toHaveURL(/\?day=thu&year=2&when=before$/);
  await expect(status).toHaveText("3 clubs · Thu · Y2 · before");
  await expect(cards(page).locator("visible=true")).toHaveCount(3);

  // A shared or hand-typed link sets the same choice, in words or in short.
  await page.goto("/clubs/?when=during&day=mon");
  await showFilters(page);
  await expect(status).toHaveText("1 club · Mon · during");
  await expect(during).toHaveAttribute("aria-pressed", "true");
  await page.goto("/clubs/?when=before%20school");
  await showFilters(page);
  await expect(status).toHaveText("9 clubs · before");
  await expect(before).toHaveAttribute("aria-pressed", "true");

  // Both together is still every club, and the line says so.
  await during.click();
  await expect(status).toHaveText("19 clubs");
  await expect(cards(page).locator("visible=true")).toHaveCount(19);

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/clubs\/$/);
  await expect(status).toContainText("19 clubs from 9 providers");
});

test("filtering never moves the page below the status line", async ({ page }) => {
  for (const width of [320, 390, 1440]) {
    await open(page, width);
    const top = () =>
      page.evaluate(() => {
        const heading = document.querySelector("#monday h2");
        if (!heading) throw new Error("the Monday heading is missing");
        return Math.round(heading.getBoundingClientRect().top);
      });
    const summary = () =>
      page.evaluate(() => {
        const row = document.querySelector(".clubs-summary");
        if (!row) throw new Error("the status row is missing");
        return Math.round(row.getBoundingClientRect().height);
      });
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

    // The time-of-day row is the newest control; choosing it moves nothing either.
    for (const name of [/^Before school,/, /^During school,/]) {
      const chip = page.getByRole("button", { name });
      if (await chip.isEnabled()) await chip.click();
    }
    expect(await summary(), `${width}px: the status row keeps its height with the time filter`).toBe(before.summary);
    expect(await top(), `${width}px: the day heading does not move with the time filter`).toBe(before.top);
  }
});

test("every Book row icon is the same size and sits centred on the words", async ({ page }) => {
  // Nick, 29 Dec: the arrow and the envelope looked different sizes and sat off
  // the line. One size for both, centred on the text line, on every card.
  for (const width of [320, 390, 1440]) {
    await open(page, width);
    const icons = await page.locator("[data-club] a.club-book svg").evaluateAll((svgs) =>
      svgs.map((svg) => {
        const link = svg.closest("a") as HTMLElement;
        const box = svg.getBoundingClientRect();
        const centre = (box.top + box.bottom) / 2;
        // The nearest line of words to the icon: a long address wraps, so the
        // icon may sit on the second line while the first line starts above it.
        const walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        let nearest = Number.POSITIVE_INFINITY;
        while ((node = walker.nextNode())) {
          if (!node.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const line of Array.from(range.getClientRects())) {
            if (!line.width) continue;
            nearest = Math.min(nearest, Math.abs((line.top + line.bottom) / 2 - centre));
          }
        }
        return {
          label: (link.textContent || "").trim().slice(0, 22),
          width: box.width,
          height: box.height,
          offLine: nearest,
        };
      }),
    );
    expect(icons.length).toBeGreaterThan(15);
    const sizes = icons.map((icon) => icon.width);
    expect(Math.max(...sizes) - Math.min(...sizes), `${width}px: every Book icon is one size`).toBeLessThanOrEqual(0.6);
    for (const icon of icons) {
      expect(Math.abs(icon.width - icon.height), `${width}px "${icon.label}": the icon is square`).toBeLessThanOrEqual(0.6);
      expect(icon.offLine, `${width}px "${icon.label}": the icon sits on its text line`).toBeLessThanOrEqual(1);
    }
  }
});

test("every card's fact values start at one shared left edge, and stay in it when they wrap", async ({ page }) => {
  // Nick, 29 Dec: the values after For / Dates / Cost / Book line up down the
  // card, and a wrapped value stays in its own column.
  for (const width of [320, 390, 1440]) {
    for (const scale of [1, 2]) {
      await open(page, width);
      if (scale === 2) {
        await page.evaluate(() => {
          for (const element of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
            element.style.setProperty("font-size", `${parseFloat(getComputedStyle(element).fontSize) * 2}px`, "important");
          }
        });
      }
      const cards = await page.locator("[data-club]").evaluateAll((all) =>
        all.map((card) => {
          const rows = [...card.querySelectorAll(".club-facts > div")].map((row) => {
            const dt = row.querySelector("dt") as HTMLElement;
            const dd = row.querySelector("dd") as HTMLElement;
            return {
              label: dt.textContent?.trim() ?? "",
              labelRight: dt.getBoundingClientRect().right,
              valueLeft: dd.getBoundingClientRect().left,
              valueRight: dd.getBoundingClientRect().right,
              rowRight: row.getBoundingClientRect().right,
            };
          });
          return {
            day: card.closest("[data-club-day]")?.id ?? "",
            title: card.querySelector(".club-title")?.textContent?.trim() ?? "",
            rows,
          };
        }),
      );
      for (const card of cards) {
        const lefts = card.rows.map((row) => row.valueLeft);
        expect(Math.max(...lefts) - Math.min(...lefts), `${width}px ${scale * 100}% "${card.title}": values share one left edge`).toBeLessThanOrEqual(0.6);
        for (const row of card.rows) {
          expect(row.valueLeft, `${width}px ${scale * 100}% "${card.title}" ${row.label}: the value starts after its label`).toBeGreaterThanOrEqual(row.labelRight - 0.6);
          expect(row.valueRight, `${width}px ${scale * 100}% "${card.title}" ${row.label}: the value stays inside the card`).toBeLessThanOrEqual(row.rowRight + 0.6);
        }
      }
      // A day with an odd number of clubs lays out in three columns and an even
      // day in two, so the edges are counted within each day, not across the page.
      const byDay = new Map<string, number[]>();
      for (const card of cards) {
        const list = byDay.get(card.day) ?? [];
        list.push(card.rows[0].valueLeft);
        byDay.set(card.day, list);
      }
      for (const [day, lefts] of byDay) {
        const distinct = new Set(lefts.map((left) => Math.round(left)));
        expect(distinct.size, `${width}px ${scale * 100}% ${day}: one left edge per card column`).toBeLessThanOrEqual(width >= 768 ? 3 : 1);
      }
    }
  }
});

test("the chip rows end well clear of the first weekday heading", async ({ page }) => {
  // QA, 29 Dec: the last chip row sat 4px above "Monday", so the heading read
  // as part of the chips. 16 to 24px is the agreed air, at 100% and 200% text.
  for (const width of [320, 390, 1440]) {
    for (const scale of [1, 2]) {
      await open(page, width);
      if (scale === 2) {
        await page.evaluate(() => {
          const elements = Array.from(document.querySelectorAll<HTMLElement>("body *"));
          const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize));
          elements.forEach((element, index) => element.style.setProperty("font-size", `${sizes[index] * 2}px`, "important"));
        });
      }
      const gap = await page.evaluate(() => {
        // On a phone the chips live in an overlay, so the air that matters is
        // between the filter button and the heading.
        const toggle = document.querySelector("[data-clubs-filter-toggle]") as HTMLElement;
        const onPhone = getComputedStyle(toggle).display !== "none";
        const last = onPhone ? toggle : (document.querySelector(".clubs-filter-row--when") as HTMLElement);
        const heading = document.querySelector("#monday .section-heading") as HTMLElement;
        return heading.getBoundingClientRect().top - last.getBoundingClientRect().bottom;
      });
      expect(gap, `${width}px ${scale * 100}%: air between the chips and the Monday heading`).toBeGreaterThanOrEqual(16);
      expect(gap, `${width}px ${scale * 100}%: air between the chips and the Monday heading`).toBeLessThanOrEqual(24);
    }
  }
});

test("the wide-screen filter bar spans the page, names its rows and keeps its pills compact", async ({ page }) => {
  // Nick, 31 Dec 2026: on desktop the filter block stopped at 640px beside
  // 1200px cards, so its right edge was ragged, the three rows had three
  // different widths, "Mon" sat in a 124px stretched pill and the two Time
  // pills were left alone on a third row. The bar now spans the page like the
  // hero and the cards, each row is named in a shared label column, and the
  // pills size to their words.
  for (const width of [1280, 1440]) {
    await open(page, width);
    const bar = await page.evaluate(() => {
      const box = (selector: string) => {
        const element = document.querySelector(selector) as HTMLElement;
        const rect = element.getBoundingClientRect();
        return { left: rect.left, right: rect.right, width: rect.width };
      };
      const chipLefts = (selector: string) =>
        [...document.querySelectorAll<HTMLElement>(`${selector} .clubs-chip`)].map((chip) => Math.round(chip.getBoundingClientRect().left));
      return {
        filter: box(".clubs-filter"),
        list: box("#monday .club-list"),
        rows: [".clubs-filter-row--days", ".clubs-filter-row--years", ".clubs-filter-row--when"].map(chipLefts),
        dayWidths: [...document.querySelectorAll<HTMLElement>(".clubs-filter-row--days .clubs-chip")].map((chip) => Math.round(chip.getBoundingClientRect().width)),
        labels: [...document.querySelectorAll<HTMLElement>(".clubs-filter-label")].map((label) => getComputedStyle(label).display),
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    // One block, one width: the bar lines up with the cards below it on both edges.
    expect(Math.abs(bar.filter.right - bar.list.right), `${width}px: the bar ends where the cards end`).toBeLessThanOrEqual(1);
    expect(Math.abs(bar.filter.left - bar.list.left), `${width}px: the bar starts where the cards start`).toBeLessThanOrEqual(1);
    // One left edge for every pill, across all three rows.
    const firstLefts = new Set(bar.rows.map((lefts) => lefts[0]));
    expect(firstLefts.size, `${width}px: every row's pills start at one left edge`).toBe(1);
    // Content-sized: no pill stretched to fill a column.
    for (const pill of bar.dayWidths) expect(pill, `${width}px: a day pill is sized to its label`).toBeLessThan(100);
    // The rows are named on a wide screen, which is what stops the short Time row reading as an orphan.
    expect(bar.labels.filter((display) => display !== "none").length, `${width}px: each row carries its label`).toBe(3);
    expect(bar.pageOverflow, `${width}px: nothing spills sideways`).toBeLessThanOrEqual(0);
  }

  // A phone has no room for the label column, and keeps its two equal rows.
  await open(page, 390);
  const phoneLabels = await page.locator(".clubs-filter-label").evaluateAll((all) => all.map((label) => getComputedStyle(label).display));
  expect(phoneLabels).toEqual(["none", "none", "none"]);
});

test("every chip group counts against the other two choices", async ({ page }) => {
  // Reviewer, 29 Dec: with Year 1 and Before school chosen, Wednesday stayed
  // enabled claiming one club while the list showed none. Every chip must agree
  // with the cards it would leave, in all three groups.
  const checkChips = async (context: string) => {
    const chips = await page.locator(".clubs-chip").evaluateAll((all) =>
      all.map((chip) => ({
        name: chip.getAttribute("aria-label") ?? "",
        disabled: (chip as HTMLButtonElement).disabled,
      })),
    );
    for (const chip of chips) {
      const count = Number(chip.name.match(/(\d+) clubs?$/)?.[1] ?? -1);
      expect(count, `${context}: "${chip.name}" says how many it would leave`).toBeGreaterThanOrEqual(0);
      expect(chip.disabled, `${context}: "${chip.name}" is ${count === 0 ? "offered switched off" : "enabled"}`).toBe(count === 0);
    }
    const statusCount = Number((await page.locator("[data-clubs-status]").textContent())?.match(/^(\d+)/)?.[1] ?? -1);
    const visible = await page.locator("[data-club]:visible").count();
    expect(visible, `${context}: the status count matches the cards shown`).toBe(statusCount);
  };

  await open(page);
  await page.getByRole("button", { name: /^Year 1,/ }).click();
  await page.getByRole("button", { name: /^Before school,/ }).click();
  await expect(page.locator("[data-clubs-status]")).toHaveText("4 clubs · Y1 · before");
  await expect(page.getByRole("button", { name: /^Wednesday, 0 clubs/ })).toBeDisabled();
  await expect(page.getByRole("button", { name: /^Monday, 0 clubs/ })).toBeDisabled();
  await checkChips("Y1 + before school");

  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("button", { name: /^Wednesday,/ }).click();
  await page.getByRole("button", { name: /^Year 1,/ }).click();
  await checkChips("Wednesday + Y1");

  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("button", { name: /^Thursday,/ }).click();
  await page.getByRole("button", { name: /^Year 4,/ }).click();
  await page.getByRole("button", { name: /^Before school,/ }).click();
  await checkChips("Thursday + Y4 + before school");
});

test("with nothing picked the phone filter button says what it filters, in italics", async ({ page }) => {
  // Nick, 30 Dec 2026: the collapsed button with nothing picked was a whole row
  // of empty space, so it carries an italic prompt that the picks replace.
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await page.goto("/clubs/");

  const toggle = page.locator("[data-clubs-filter-toggle]");
  const hint = toggle.locator("[data-clubs-filter-hint]");
  const picks = toggle.locator("[data-clubs-filter-picks]");
  await expect(toggle).toBeVisible();
  await expect(hint).toBeVisible();
  await expect(hint).toHaveText("Filter by day, year, time");
  await expect(picks).toBeHidden();
  const style = await hint.evaluate((el) => {
    const css = getComputedStyle(el);
    return { fontStyle: css.fontStyle, whiteSpace: css.whiteSpace };
  });
  expect(style.fontStyle, "the prompt is italic").toBe("italic");
  expect(style.whiteSpace, "the prompt stays on one line").toBe("nowrap");
  const hintHeight = await toggle.evaluate((el) => Math.round(el.getBoundingClientRect().height));
  const firstCardTop = await page.locator("[data-club]:visible").first().evaluate((card) => Math.round(card.getBoundingClientRect().top));

  await toggle.click();
  await page.getByRole("button", { name: /^Tuesday,/ }).click();
  await expect(hint).toBeHidden();
  await expect(picks).toBeVisible();
  await expect(toggle).toContainText("Tue");
  const pickedHeight = await toggle.evaluate((el) => Math.round(el.getBoundingClientRect().height));
  expect(pickedHeight, "the button is the same height with a pick as with the prompt").toBe(hintHeight);
  await toggle.click();
  expect(await page.locator("[data-club]:visible").first().evaluate((card) => Math.round(card.getBoundingClientRect().top)), "choosing a filter does not move the cards").toBe(firstCardTop);

  // Clearing puts the prompt back.
  await toggle.click();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(hint).toBeVisible();
  await expect(picks).toBeHidden();
  await expect(toggle).toHaveAccessibleName("Filters");
});

test("the phone filter panel closes with its X, a tap outside, and Escape, and carries its own Clear", async ({ page }) => {
  // Nick, 30 Dec 2026: there was no obvious way to close the panel, and the
  // small Clear by the count was easy to miss.
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await page.goto("/clubs/");
  const toggle = page.locator("[data-clubs-filter-toggle]");
  const panel = page.locator("[data-clubs-filter-panel]");
  const close = page.locator("[data-clubs-filter-close]");
  const clearInside = page.locator("[data-clubs-filter-clear]");
  await expect(panel).toBeHidden();
  await expect(close).toBeHidden();

  await toggle.click();
  await expect(panel).toBeVisible();
  await expect(close).toBeVisible();
  await expect(clearInside, "Clear is always there, switched off until something is picked").toBeVisible();
  await expect(clearInside).toBeDisabled();

  // A pick keeps the panel open, so a day and a year can be chosen in one go.
  await page.getByRole("button", { name: /^Tuesday,/ }).click();
  await expect(panel).toBeVisible();
  await expect(clearInside).toBeEnabled();

  // The X closes it and puts the focus back on the button that opened it.
  await close.click();
  await expect(panel).toBeHidden();
  await expect(toggle).toBeFocused();

  // A tap outside closes it too.
  await toggle.click();
  await expect(panel).toBeVisible();
  await page.locator("[data-clubs-status]").click();
  await expect(panel).toBeHidden();

  // Escape closes it from the keyboard.
  await toggle.click();
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(toggle).toBeFocused();

  // Clear filters inside the panel empties the choice and the button's label.
  await toggle.click();
  await clearInside.click();
  await expect(page.locator("[data-clubs-status]")).toHaveText("19 clubs from 9 providers.");
  await expect(toggle).toHaveAccessibleName("Filters");
  await expect(clearInside).toBeDisabled();
  await expect(page.locator("[data-clubs-filter-hint]")).toBeVisible();
});

test("every new control stays readable in both themes", async ({ page }) => {
  // Nick, 30 Dec 2026: the Clear button was blank on the preview, because its
  // colour was a dark green that vanished on the night surface.
  const contrast = (a: string, b: string) => {
    const lum = (rgb: string) => {
      const [r, g, bl] = rgb.match(/\d+/g)!.slice(0, 3).map(Number).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    };
    const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  for (const theme of ["day", "night"] as const) {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.addInitScript((mode) => {
      localStorage.setItem("foa-theme", mode);
      localStorage.setItem("foa-cookie-preferences", "essential");
    }, theme);
    await page.goto("/clubs/");
    const toggle = page.locator("[data-clubs-filter-toggle]");
    const hint = toggle.locator("[data-clubs-filter-hint]");
    await expect(hint).toBeVisible();
    const hintColours = await hint.evaluate((el) => {
      const cs = getComputedStyle(el);
      const parent = getComputedStyle(el.closest("[data-clubs-filter-toggle]")!);
      return { fg: cs.color, bg: parent.backgroundColor };
    });
    expect(contrast(hintColours.fg, hintColours.bg), `${theme}: the prompt reads on the button`).toBeGreaterThan(3);

    await toggle.click();
    const clear = page.locator("[data-clubs-filter-clear]");
    await expect(clear).toBeVisible();
    const idle = await clear.evaluate((el) => {
      const cs = getComputedStyle(el);
      const panel = getComputedStyle(el.closest("[data-clubs-filter-panel]")!);
      return { fg: cs.color, bg: panel.backgroundColor, box: el.getBoundingClientRect().width + "x" + el.getBoundingClientRect().height };
    });
    expect(contrast(idle.fg, idle.bg), `${theme}: the switched-off Clear still reads`).toBeGreaterThan(3);
    await page.getByRole("button", { name: /^Tuesday,/ }).click();
    await expect(clear).toBeEnabled();
    const clearColours = await clear.evaluate((el) => {
      const cs = getComputedStyle(el);
      const panel = getComputedStyle(el.closest("[data-clubs-filter-panel]")!);
      return { fg: cs.color, bg: panel.backgroundColor };
    });
    expect(contrast(clearColours.fg, clearColours.bg), `${theme}: Clear filters reads on the panel`).toBeGreaterThan(3);
    const active = await clear.evaluate((el) => el.getBoundingClientRect().width + "x" + el.getBoundingClientRect().height);
    expect(active, `${theme}: Clear is the same size on and off`).toBe(idle.box);
    const closeColours = await page.locator("[data-clubs-filter-close]").evaluate((el) => {
      const cs = getComputedStyle(el);
      const panel = getComputedStyle(el.closest("[data-clubs-filter-panel]")!);
      return { fg: cs.color, bg: panel.backgroundColor };
    });
    expect(contrast(closeColours.fg, closeColours.bg), `${theme}: the X reads on the panel`).toBeGreaterThan(3);
  }

  // The homepage and What's On cards carry the same colours.
  for (const theme of ["day", "night"] as const) {
    for (const path of ["/", "/whats-on/"]) {
      await page.setViewportSize({ width: 390, height: 900 });
      await page.addInitScript((mode) => localStorage.setItem("foa-theme", mode), theme);
      await page.goto(path);
      const card = page.locator(".clubs-callout").first();
      await expect(card).toBeVisible();
      const colours = await card.evaluate((el) => {
        const cs = getComputedStyle(el);
        const icon = getComputedStyle(el.querySelector(".clubs-callout__icon")!);
        return { fg: cs.color, bg: cs.backgroundColor, icon: icon.color, iconBg: icon.backgroundColor };
      });
      expect(contrast(colours.fg, colours.bg), `${theme} ${path}: the card text reads`).toBeGreaterThan(3);
      expect(contrast(colours.icon, colours.iconBg), `${theme} ${path}: the card icon reads`).toBeGreaterThan(3);
    }
  }
});

test("a day heading folds its clubs away and opens them again", async ({ page }) => {
  // Nick, 30 Dec 2026: fold a day so a parent not looking for it can put it away.
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await page.goto("/clubs/");
  const monday = page.locator("#monday [data-clubs-day-toggle]");
  const list = page.locator("#club-list-monday");
  await expect(monday).toHaveAttribute("aria-expanded", "true");
  await expect(list).toBeVisible();
  await expect(monday).toContainText("2 clubs");
  const openHeight = (await monday.boundingBox())!;

  await monday.click();
  await expect(monday).toHaveAttribute("aria-expanded", "false");
  await expect(list).toBeHidden();
  // The heading keeps its size, so folding moves only the clubs.
  const shutHeight = (await monday.boundingBox())!;
  expect(Math.round(shutHeight.height), "the heading keeps its height").toBe(Math.round(openHeight.height));

  await monday.click();
  await expect(monday).toHaveAttribute("aria-expanded", "true");
  await expect(list).toBeVisible();

  // A tap must not leave a focus ring behind it; the keyboard still gets one.
  const afterTap = await monday.evaluate((el) => ({
    focused: document.activeElement === el,
    ring: el.matches(":focus-visible"),
    style: getComputedStyle(el).outlineStyle,
  }));
  expect(afterTap.focused, "the tap leaves the heading focused").toBe(true);
  expect(afterTap.ring, "a pointer tap is not :focus-visible").toBe(false);
  expect(afterTap.style, "no ring is drawn after a tap").toBe("none");

  // The keyboard still gets one: tab away and back so the browser treats it as
  // keyboard focus.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  const fromKeyboard = await monday.evaluate((el) => ({
    ring: el.matches(":focus-visible"),
    style: getComputedStyle(el).outlineStyle,
  }));
  expect(fromKeyboard.ring, "keyboard focus is :focus-visible").toBe(true);
  expect(fromKeyboard.style, "the keyboard ring is drawn").toBe("solid");

  // Folding a day and then filtering still works: the filter hides the section.
  await monday.click();
  await page.locator("[data-clubs-filter-toggle]").click();
  await page.getByRole("button", { name: /^Tuesday,/ }).click();
  await expect(page.locator("#monday")).toBeHidden();
});

test("a wide screen leaves no club card alone on its last row", async ({ page }) => {
  // Nick, 30 Dec 2026: Mini Dance was stranded on a row of its own. The
  // two-column list starts at 48rem, so the fix is checked from there up.
  await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  for (const width of [768, 1024, 1280, 1440]) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/clubs/");
  await page.waitForTimeout(200);
  const stranded = await page.evaluate(() => {
    const problems: string[] = [];
    for (const day of document.querySelectorAll("[data-club-day]")) {
      const list = day.querySelector<HTMLElement>(".club-list");
      if (!list) continue;
      const cards = [...day.querySelectorAll<HTMLElement>("[data-club]")];
      const right = list.getBoundingClientRect().right;
      // A row is full when its cards reach the list's right edge: a lone card
      // that spans the row counts as full, a card with a hole beside it does not.
      const rows = new Map<number, number>();
      for (const card of cards) {
        const box = card.getBoundingClientRect();
        const top = Math.round(box.top);
        rows.set(top, Math.max(rows.get(top) ?? 0, box.right));
      }
      const short = [...rows.entries()].filter(([, rowRight]) => rowRight < right - 2);
      if (short.length) problems.push(`${day.id}: ${cards.length} cards, ${short.length} row(s) stop short of the edge`);
    }
    return problems;
  });
  expect(stranded, `${width}px: a day ends with a card alone on its row`).toEqual([]);
  }
});

test("phones keep the filters behind one button that says what is picked", async ({ page }) => {
  // Nick, 29 Dec: on a phone the filters take as much room as a club card, so
  // they collapse behind a button; a wide screen keeps them open.
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await page.goto("/clubs/");

  const toggle = page.locator("[data-clubs-filter-toggle]");
  const panel = page.locator("[data-clubs-filter-panel]");
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toBeHidden();
  await expect(toggle).toHaveAccessibleName("Filters");
  // The clubs get the first screen: the first card is higher than with the panel open.
  const collapsedTop = await page.locator("[data-club]").first().evaluate((card) => Math.round(card.getBoundingClientRect().top));

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(panel).toBeVisible();
  const openTop = await page.locator("[data-club]").first().evaluate((card) => Math.round(card.getBoundingClientRect().top));
  // The panel is an overlay: opening it must not move the clubs at all.
  expect(openTop, "opening the panel does not move the cards").toBe(collapsedTop);

  await page.getByRole("button", { name: /^Year 4,/ }).click();
  await page.getByRole("button", { name: /^Tuesday,/ }).click();
  await expect(toggle).toHaveAccessibleName("Filters: Tue, Y4");
  await expect(toggle).toContainText("Tue, Y4");

  // Closing it keeps the choice, and a shared link opens with the button already describing it.
  await toggle.click();
  await expect(panel).toBeHidden();
  await expect(page.locator("[data-clubs-status]")).toHaveText("2 clubs · Tue · Y4");
  await page.goto("/clubs/?day=tue&year=4");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAccessibleName("Filters: Tue, Y4");
  await expect(page.locator("[data-clubs-status]")).toHaveText("2 clubs · Tue · Y4");

  // Clear empties the button's label too.
  await toggle.click();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(toggle).toHaveAccessibleName("Filters");

  // A wide screen shows the chips and hides the button.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/clubs/");
  await expect(page.locator("[data-clubs-filter-toggle]")).toBeHidden();
  await expect(page.locator("[data-clubs-filter-panel]")).toBeVisible();
  await expect(page.locator(".clubs-chip").first()).toBeVisible();
});
