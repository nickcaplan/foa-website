import { expect, test, type Page } from "@playwright/test";
import { routes } from "./routes";
import { readFileSync } from "node:fs";

const fireworks = JSON.parse(readFileSync(new URL("../../src/content/events/fireworks-2026.json", import.meta.url), "utf8"));

// Emulates 200% text on the narrowest supported screen by doubling every element's computed font size.
// Layout units (rem, px, container widths) are unchanged, so this is a harsher test than a browser text-size setting.
const useLargeText = (page: Page) =>
  page.evaluate(() => {
    const elements = [...document.querySelectorAll<HTMLElement>("body *")];
    const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize));
    elements.forEach((element, index) => element.style.setProperty("font-size", `${sizes[index] * 2}px`, "important"));
  });

// Visible text or boxes that end beyond the viewport, ignoring fixed controls, screen-reader-only text and
// purely decorative elements that are clipped on purpose.
const overflowing = (page: Page) =>
  page.evaluate(() => {
    const limit = document.documentElement.clientWidth + 0.5;
    const found: string[] = [];
    const range = document.createRange();
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      if (element.closest(".visually-hidden, [aria-hidden='true'], [class*='fw-torch'], [class*='sparkle']")) continue;
      // The Fayre navigation row scrolls sideways inside its own box at 200% text (approved design, see PR #170). Its
      // links stay reachable by scrolling and keyboard focus, so they are not "running off the screen".
      // Scoped to that one component so a new unintended scroller elsewhere still fails this check.
      if (element.closest(".fayre-navigation__pages")) continue;
      // #171/#179: the fundraising sources table and total banner keep whole
      // words at enlarged text; when doubled text outgrows the phone they
      // scroll sideways inside their own boxes (PR #170 pattern). Only their
      // CONTENTS are skipped here - the boxes themselves stay bounds-checked
      // below, and the scroller test asserts they are keyboard-focusable with
      // an accessible name.
      const scroller = element.closest(".fundraising-sources-frame, .fundraising-last-total");
      if (scroller && scroller !== element) continue;
      if (getComputedStyle(element).position === "fixed") continue;
      const box = element.getBoundingClientRect();
      if (box.width > 0 && box.right > limit) found.push(`${element.tagName.toLowerCase()}.${element.className} ends at ${Math.round(box.right)}px`);
      for (const node of element.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
        range.selectNodeContents(node);
        if (range.getBoundingClientRect().right > limit) found.push(`text "${node.textContent.trim().slice(0, 30)}" in ${element.tagName.toLowerCase()} ends beyond the screen`);
      }
    }
    return found;
  });

for (const theme of ["day", "night"] as const) {
  test.describe(`${theme} mode, 320px wide, 200% text`, () => {
    test.use({ viewport: { width: 320, height: 800 } });

    test.beforeEach(async ({ page }) => {
      await page.addInitScript((mode) => {
        localStorage.setItem("foa-theme", mode);
        localStorage.setItem("foa-cookie-preferences", "essential");
      }, theme);
    });

    for (const route of routes) {
      test(`${route} has no sideways scrolling and nothing runs off the screen`, async ({ page }) => {
        await page.goto(route);
        await useLargeText(page);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "page scrolls sideways").toBe(true);
        expect(await overflowing(page)).toEqual([]);
      });
    }

    test("fundraising scroll boxes stay on screen and are keyboard reachable", async ({ page }) => {
      await page.goto("/fundraising/");
      await useLargeText(page);
      const boxes = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>(".fundraising-sources-frame, .fundraising-last-total")].map((el) => {
          const box = el.getBoundingClientRect();
          return {
            cls: el.className,
            left: box.left,
            right: box.right,
            tabindex: el.getAttribute("tabindex"),
            name: el.getAttribute("aria-label") ?? el.getAttribute("aria-labelledby") ?? "",
            scrolls: el.scrollWidth > el.clientWidth + 1,
          };
        }),
      );
      expect(boxes.length).toBe(2);
      for (const box of boxes) {
        expect(box.left, `${box.cls} starts on screen`).toBeGreaterThanOrEqual(0);
        expect(box.right, `${box.cls} ends on screen`).toBeLessThanOrEqual(320.5);
        expect(box.tabindex, `${box.cls} is keyboard focusable`).toBe("0");
        expect(box.name.length, `${box.cls} has an accessible name`).toBeGreaterThan(0);
      }
    });

    test("homepage newsletter preview stays contained at enlarged text", async ({ page }) => {
      await page.goto("/");
      await useLargeText(page);
      // Nick, 12 Dec 2026: the compact newsletter preview replaced the photo
      // grid; it must stay on screen and readable at 200% text on 320px.
      const teaser = page.locator(".thanks-hero__newsletter");
      await expect(teaser).toBeVisible();
      await expect(teaser.getByRole("link", { name: /Read in full/ })).toBeVisible();
      const box = await teaser.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(320);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });

    test("footer links stay on screen and the columns stack when they cannot sit side by side", async ({ page }) => {
      await page.goto("/");
      await useLargeText(page);
      const rights = await page.locator(".footer-links a").evaluateAll((links) => links.map((link) => link.getBoundingClientRect().right));
      expect(Math.max(...rights)).toBeLessThanOrEqual(320);
      const columns = await page.locator(".footer-link-column").evaluateAll((items) => items.map((item) => item.getBoundingClientRect().top));
      expect(columns[1], "second column sits below the first").toBeGreaterThan(columns[0]);
    });

    test("Reps Hub headings wrap inside their own cards with wider text", async ({ page }) => {
      await page.clock.setFixedTime(new Date(Date.parse(fireworks.start) - 86400000));
      await page.goto("/reps/");
      await useLargeText(page);
      expect(await page.locator(".message-card h2").count()).toBeGreaterThan(0);
      // Keep the long-word regression reproducible across platform font metrics.
      await page.locator(".message-card h2").evaluateAll((headings) => {
        headings.forEach((heading) => (heading as HTMLElement).style.letterSpacing = "0.06em");
      });
      for (const heading of await page.locator(".message-card h2").all()) {
        const bounds = await heading.evaluate((element) => {
          const column = element.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(element);
          return { left: column.left, right: column.right,
            lines: [...range.getClientRects()].map(({ left, right }) => ({ left, right })) };
        });
        expect(bounds.lines.length).toBeGreaterThan(0);
        for (const line of bounds.lines) {
          expect(line.left).toBeGreaterThanOrEqual(bounds.left - 0.5);
          expect(line.right).toBeLessThanOrEqual(bounds.right + 0.5);
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });

    test("General information sections fit inside their column", async ({ page }) => {
      await page.goto("/get-involved/");
      await useLargeText(page);
      const blocks = page.locator(".view-hero, .content-section .site-width");
      expect(await blocks.count()).toBeGreaterThan(0);
      const rights = await blocks.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().right));
      for (const right of rights) expect(right).toBeLessThanOrEqual(320);
      const spill = await blocks.evaluateAll((items) =>
        items.flatMap((item) => {
          const edge = item.getBoundingClientRect().right;
          return [...item.querySelectorAll("h2, p, li, dd, dt, span")].filter((inner) => inner.getBoundingClientRect().right > edge + 0.5).map((inner) => inner.textContent?.trim().slice(0, 30));
        }));
      expect(spill, "text that runs past the parchment edge").toEqual([]);
    });



    test("About panel and its buttons stay inside the panel without breaking words", async ({ page }) => {
      await page.goto("/about/");
      await useLargeText(page);
      const panel = await page.locator(".impact-callout").evaluate((element) => element.getBoundingClientRect().right);
      const buttons = await page.locator(".impact-callout .button").evaluateAll((items) =>
        items.map((item) => ({ right: item.getBoundingClientRect().right, fits: item.scrollWidth <= item.clientWidth })));
      expect(buttons.length).toBeGreaterThan(0);
      for (const button of buttons) {
        expect(button.right).toBeLessThanOrEqual(panel);
        expect(button.fits).toBe(true);
      }
      const fundraising = await page.getByRole("link", { name: /Fundraising Plans/ }).evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return [...range.getClientRects()].every((rect) => rect.right <= element.getBoundingClientRect().right + 0.5);
      });
      expect(fundraising).toBe(true);
    });

    test("Get involved vacancy badges never split mid-word", async ({ page }) => {
      await page.goto("/get-involved/");
      // No current role carries a vacancy badge (the badged roles were retired);
      // seed one so the no-split invariant keeps covering the badge styles.
      await page.evaluate(() => {
        const badge = document.createElement("span");
        badge.className = "involved-badge";
        badge.textContent = "Vacancy";
        document.querySelector(".involved-text h3")?.append(badge);
      });
      await useLargeText(page);
      const badges = page.locator(".involved-badge");
      expect(await badges.count()).toBeGreaterThan(0);
      for (const badge of await badges.all()) {
        const fragments = await badge.evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          return range.getClientRects().length;
        });
        expect(fragments, "a vacancy badge splits across lines").toBe(1);
      }
    });

    for (const route of ["/whats-on/", "/fundraising/"]) {
      test(`${route} hero heading wraps between words, never inside one`, async ({ page }) => {
        await page.goto(route);
        await useLargeText(page);
        const broken = await page.locator(".view-hero h1").evaluateAll((headings) =>
          headings.flatMap((heading) => {
            const range = document.createRange();
            const found: string[] = [];
            const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
              const text = node.textContent ?? "";
              for (const match of text.matchAll(/\S+/g)) {
                range.setStart(node, match.index!);
                range.setEnd(node, match.index! + match[0].length);
                if (range.getClientRects().length > 1) found.push(match[0]);
              }
            }
            return found;
          }));
        expect(broken, "heading words split across lines").toEqual([]);
      });
    }
  });
}


// Nick, 30 Dec: at 200% text on 320px the prompt cannot fit, so the button
// falls back to the icon alone and keeps one height in both states.
for (const theme of ["day", "night"] as const) {
  test(`${theme} mode: the clubs filter button at 320px with 200% text stays on screen`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.addInitScript((mode) => {
      localStorage.setItem("foa-theme", mode);
      localStorage.setItem("foa-cookie-preferences", "essential");
    }, theme);
    await page.goto("/clubs/");
    await useLargeText(page);
    const toggle = page.locator("[data-clubs-filter-toggle]");
    const hint = toggle.locator("[data-clubs-filter-hint]");
    // The prompt is a normal-text nicety; at this size the icon alone is right.
    await expect(hint).toBeHidden();
    const measured = await page.evaluate(() => {
      const button = document.querySelector<HTMLElement>("[data-clubs-filter-toggle]");
      const prompt = document.querySelector<HTMLElement>("[data-clubs-filter-hint]");
      if (!button || !prompt) return null;
      const box = button.getBoundingClientRect();
      const text = prompt.getBoundingClientRect();
      return {
        buttonHeight: Math.round(box.height),
        buttonWidth: Math.round(box.width),
        promptWidth: Math.round(text.width),
        fontSize: parseFloat(getComputedStyle(prompt).fontSize),
        lines: Math.round(text.height / (parseFloat(getComputedStyle(prompt).lineHeight) || 1)),
        overflowX: Math.round(document.documentElement.scrollWidth - innerWidth),
      };
    });
    expect(measured, "the filter button is on the page").not.toBeNull();
    const m = measured!;
    expect(m.overflowX, "no sideways scroll").toBeLessThanOrEqual(0);
    expect(m.promptWidth, "the hidden prompt takes no room").toBe(0);
    expect(m.buttonWidth, "the button stays inside the screen").toBeLessThanOrEqual(320);
    // Choosing a filter must not change the button's height, so the cards never move.
    await toggle.click();
    await page.getByRole("button", { name: /^Tuesday,/ }).click();
    const pickedHeight = await page.locator("[data-clubs-filter-toggle]").evaluate((el) => Math.round(el.getBoundingClientRect().height));
    expect(pickedHeight, "the button is the same height with a pick as with the prompt").toBe(m.buttonHeight);
  });
}


// Nick, 29 Dec: at 200% text the club filter chips must reflow, never overlap.
// The spill check above cannot see this: a chip whose label is wider than its
// grid column keeps its own box inside the screen and draws over its neighbour.
for (const theme of ["day", "night"] as const) {
  test(`${theme} mode: club filter chips never overlap at 320px with 200% text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.addInitScript((mode) => {
      localStorage.setItem("foa-theme", mode);
      localStorage.setItem("foa-cookie-preferences", "essential");
    }, theme);
    await page.goto("/clubs/?when=before");
    await useLargeText(page);
    const problems = await page.evaluate(() => {
      // Measure the label itself, not the pill: an oversized label keeps its
      // pill inside the column and paints over the next pill's label.
      const labels = [...document.querySelectorAll<HTMLElement>(".clubs-chip")].filter((chip) => chip.offsetParent !== null).map((chip) => {
        const pill = chip.getBoundingClientRect();
        const text = (chip.querySelector(".clubs-chip-label") ?? chip).getBoundingClientRect();
        return { name: chip.textContent?.trim() ?? "", pill, text };
      });
      const found: string[] = [];
      for (let i = 0; i < labels.length; i += 1) {
        const a = labels[i];
        if (a.text.left < a.pill.left - 0.5 || a.text.right > a.pill.right + 0.5) found.push(`"${a.name}" spills out of its pill`);
        if (a.text.right > innerWidth + 0.5 || a.text.left < -0.5) found.push(`"${a.name}" ends off screen`);
        for (let j = i + 1; j < labels.length; j += 1) {
          const b = labels[j];
          const overlapX = Math.min(a.text.right, b.text.right) - Math.max(a.text.left, b.text.left);
          const overlapY = Math.min(a.text.bottom, b.text.bottom) - Math.max(a.text.top, b.text.top);
          if (overlapX > 0.5 && overlapY > 0.5) found.push(`"${a.name}" overlaps "${b.name}"`);
        }
      }
      return found;
    });
    expect(problems, "club filter chips overlap or leave the screen").toEqual([]);
  });
}
