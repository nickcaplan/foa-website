import { expect, test } from "@playwright/test";

// QA #197/#198/#199: at 320px with enlarged text, ordinary copy on the Uniform,
// Newsletter and Reps pages split words mid-word ("payment s", "newslett er",
// "REPRESENT ATIVES"). No word should break inside itself: overflow-wrap must
// only rescue words that genuinely overflow their line (break-word), never
// shatter words that would fit whole on the next line (anywhere). URLs may
// break anywhere (long unspaced strings need rescue) and hyphenated words may
// break at their hyphens, so each hyphen-separated part is checked on its own.
const splitWords = () => {
  const broken: string[] = [];
  // Discount codes offered through a Copy code button are machine tokens:
  // like URLs, they are allowed to break anywhere when they cannot fit.
  const copyCodes = new Set(
    [...document.querySelectorAll("[data-newsletter-copy-code]")].map(
      (el) => (el as HTMLElement).dataset.newsletterCopyCode
    )
  );
  const scope = document.querySelectorAll(
    "main p, main li, main a, main button, main strong, main span, main h1, main h2, main h3"
  );
  for (const el of scope) {
    if (el.closest(".visually-hidden, [aria-hidden='true'], .cookie-banner")) continue;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const match of (node.textContent ?? "").matchAll(/[^\s-]+-?/g)) {
        const word = match[0];
        if (/www\.|https?:|@|\//.test(word)) continue; // URLs, addresses and slash-joined lists may break anywhere
        if (copyCodes.has(word)) continue; // copy-code tokens may break anywhere
        // matchAll always sets index, so the non-null assertions are safe.
        range.setStart(node, match.index!);
        range.setEnd(node, match.index! + word.length);
        if (range.getClientRects().length > 1) {
          broken.push(`${el.tagName} "${word}" in ${el.textContent?.trim().slice(0, 40)}`);
        }
      }
    }
  }
  return broken;
};

const routes = ["/uniform/", "/newsletter/", "/reps/"];
for (const theme of ["day", "night"] as const) {
  for (const width of [320, 390]) {
    for (const scale of [1, 2]) {
      test.describe(`${theme} mode, ${width}px wide, ${scale * 100}% text`, () => {
        test.use({ viewport: { width, height: 850 } });
        test.beforeEach(async ({ page }) => {
          await page.addInitScript((mode) => {
            localStorage.setItem("foa-theme", mode);
            localStorage.setItem("foa-cookie-preferences", "essential");
          }, theme);
        });
        for (const route of routes) {
          test(`${route} copy words never split mid-word`, async ({ page }) => {
            await page.goto(route);
            await page.evaluate(async (s) => {
              document.documentElement.style.fontSize = `${16 * s}px`;
              await document.fonts.ready;
              // Let the enlarged-root layout settle (snow banks, tapers).
              await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            }, scale);
            const broken = await page.evaluate(splitWords);
            expect(broken, `words split mid-word: ${broken.join("; ")}`).toEqual([]);
          });
        }
      });
    }
  }
}

// Apply the archived sponsor wrapping and list-marker checks to the full 27 Nov issue.
for (const theme of ["day", "night"] as const) {
  for (const width of [320, 390]) {
    test.describe(`standalone archived issue, ${theme} mode, ${width}px wide, 200% text`, () => {
      test.use({ viewport: { width, height: 850 } });
      test.beforeEach(async ({ page }) => {
        await page.addInitScript((mode) => {
          localStorage.setItem("foa-theme", mode);
          localStorage.setItem("foa-cookie-preferences", "essential");
        }, theme);
      });
      test("sponsor names never split mid-word once the issue is opened", async ({ page }) => {
        await page.goto("/newsletter/christmas-fayre-2026/");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.evaluate(() => {
          document.documentElement.style.fontSize = "32px";
        });
        await expect(page.locator("#newsletter-issue-christmas-fayre-2026")).toBeVisible();
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        });
        const broken = await page.evaluate(splitWords);
        expect(broken, `words split mid-word: ${broken.join("; ")}`).toEqual([]);
        // The list marker stays on the item's first line (design review,
        // 10 Dec 2026): absolutely placed in the card gutter, never orphaned.
        const marker = await page.evaluate(() => {
          const li = [...document.querySelectorAll("#newsletter-issue-christmas-fayre-2026 .newsletter-list li")].find((el) => el.textContent?.includes("Kinderzimmer"))!;
          const style = getComputedStyle(li, "::before");
          const link = li.querySelector("a")!;
          const walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
          const node = walker.nextNode()!;
          const range = document.createRange();
          range.selectNodeContents(node);
          const firstLineTop = range.getClientRects()[0].top;
          const item = li.getBoundingClientRect();
          const lane = li.closest(".newsletter-list")!.getBoundingClientRect();
          const left = item.left + parseFloat(style.left);
          const top = item.top + parseFloat(style.top);
          const firstLine = range.getClientRects()[0];
          return { content: style.content, position: style.position, liTop: item.top, firstLineTop,
            contained: left >= lane.left && left + parseFloat(style.width) <= firstLine.left,
            aligned: top >= firstLine.top && top + parseFloat(style.height) <= firstLine.bottom };
        });
        expect(marker.content).not.toBe("none");
        expect(marker.position).toBe("absolute");
        expect(marker.contained, "the marker stays inside the list's text lane and before its text").toBe(true);
        expect(marker.aligned, "the entire marker sits within the first line").toBe(true);
        // Half-leading offsets the first line a few px from the LI top; an
        // orphaned bullet (the 10 Dec regression) is a full line-height away.
        expect(Math.abs(marker.liTop - marker.firstLineTop), "the marker aligns with the first line of the item").toBeLessThan(12);
      });
    });
  }
}
