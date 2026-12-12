import { expect, test } from "@playwright/test";

for (const [width, theme] of [[390, "day"], [1440, "night"]] as const) {
  test(`the newsletter keeps Martin Flashman's dark logo at ${width}px in ${theme} mode`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript((theme) => localStorage.setItem("foa-theme", theme), theme);
    await page.goto("/newsletter/");
    const logo = page.locator(".newsletter-headline-sponsor").getByRole("img", { name: "Martin Flashman and Co" });
    await logo.scrollIntoViewIfNeeded();
    await expect(logo).toHaveAttribute("src", /\/sponsors\/martin-flashman\.png$/);
    await expect(logo).toHaveCSS("background-color", "rgb(14, 43, 38)");
    await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1280);
  });
}

test.describe("Newsletter expansion", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.goto("/newsletter/");
  });

  test("the latest newsletter preview shows the opening sections", async ({ page }) => {
    await expect(page.locator(".newsletter-issue").getByRole("heading", { name: "Dear Parents, Carers and Teachers,", exact: true })).toBeVisible();
    await expect(page.locator(".newsletter-issue").getByRole("heading", { name: "Christmas Fayre: thank you!", exact: true })).toBeVisible();
  });

  test("the lead Joy photo tops the paper and the wardrobe photo stays in the round-up story, not the archive", async ({ page }) => {
    const issue = page.locator(".newsletter-issue");
    // Nick's approved mock, 10 Dec 2026: the Joy photo leads the paper directly
    // above the letterhead, without a caption, and is not repeated downstream.
    const lead = issue.locator(".newsletter-issue-photo");
    await expect(lead).toHaveCount(1);
    const leadImage = lead.getByRole("img");
    await expect(leadImage).toHaveCount(1);
    await expect(leadImage).toHaveAttribute("alt", /Joy letters/);
    await expect(lead.locator("figcaption")).toHaveCount(0);
    await expect(issue.getByRole("img", { name: /Joy letters/ })).toHaveCount(1);
    expect(await lead.evaluate((el) => el.nextElementSibling?.classList.contains("newsletter-letterhead") ?? false)).toBe(true);
    const story = issue.locator("section", { has: page.getByRole("heading", { name: "Christmas Fayre: thank you!", exact: true }) });
    const photos = story.locator(".newsletter-fayre-photos figure");
    await expect(photos).toHaveCount(1);
    await expect(photos.locator("figcaption")).toHaveText(["Through the wardrobe"]);
    const images = photos.getByRole("img");
    await expect(images).toHaveCount(1);
    for (const image of await images.all()) {
      await expect(image).toHaveAttribute("loading", "lazy");
      await expect(image).toHaveAttribute("alt", /\S/);
    }
    await expect(story.locator("xpath=following-sibling::section[1]").getByRole("heading")).toHaveText("So, what did you think of the Christmas Fayre?");
    await expect(page.locator(".newsletter-archive .newsletter-fayre-photos")).toHaveCount(0);
  });

  test("the current Fayre story credits the headline sponsor and eight supporters without a substitute logo", async ({ page }) => {
    const block = page.locator(".newsletter-issue .newsletter-fayre-sponsors");
    await expect(block.getByRole("img", { name: "Martin Flashman and Co" })).toHaveCount(1);
    const list = block.getByRole("list", { name: "Fayre supporters" });
    await expect(list.getByRole("listitem")).toHaveCount(8);
    await expect(list.getByRole("img")).toHaveCount(7);
    await expect(list.getByText("Giardina Family Butchers", { exact: true })).toBeVisible();
    await expect(list.getByRole("img", { name: "Giardina Family Butchers" })).toHaveCount(0);
    await expect(block.locator("xpath=preceding-sibling::*[1]")).toHaveClass(/newsletter-fayre-photos/);
    await expect(page.locator(".newsletter-archive .newsletter-fayre-sponsors")).toHaveCount(0);
  });

  test("every issue ends with the Instagram and Facebook group sign-off", async ({ page }) => {
    const archivePaths = await page.locator(".newsletter-archive-link").evaluateAll(links => links.map(link => link.getAttribute("href")!));
    expect(archivePaths.length).toBeGreaterThan(1);
    for (const issuePath of ["/newsletter/", ...archivePaths]) {
      await page.goto(issuePath, { waitUntil: "domcontentloaded" });
      const issue = page.locator(".newsletter-issue");
      const signOff = issue.locator(".newsletter-sign-off");
      await expect(signOff).toHaveCount(1);
      const instagram = signOff.getByRole("link", { name: "Follow us on Instagram", includeHidden: true });
      await expect(instagram).toHaveAttribute("href", "https://www.instagram.com/thefriendsofashley/");
      await expect(instagram).toHaveAttribute("target", "_blank");
      await expect(instagram.locator(".external-link-icon svg[data-cta-arrow=external]")).toHaveCount(1);
      const facebook = signOff.locator("a", { hasText: "Join our Facebook group" });
      await expect(facebook).toHaveAttribute("href", "https://www.facebook.com/groups/friendsofashley/");
      await expect(facebook).toHaveAttribute("target", "_blank");
      await expect(facebook.locator(".external-link-icon svg[data-cta-arrow=external]")).toHaveCount(1);
      // Both rows are a single linked action, without a plain-text introduction.
      await expect(signOff).not.toContainText("@thefriendsofashley");
      for (const row of await signOff.locator("p").all()) {
        expect(await row.textContent()).toBe(await row.locator("a").textContent());
        await expect(row.locator(".cta-word .cta-tail .external-link-icon")).toHaveCount(1);
      }
      // The group's name is not repeated.
      await expect(signOff).not.toContainText("Parent Community");
      // Each line starts with the service's logo, hidden from assistive technology.
      const icons = signOff.locator("svg.sign-off-icon");
      await expect(icons).toHaveCount(2);
      for (const icon of await icons.all()) {
        await expect(icon).toHaveAttribute("aria-hidden", "true");
      }
      // The sign-off comes after the issue's last section.
      expect(await signOff.evaluate((el) => !el.nextElementSibling)).toBe(true);
    }
  });

  for (const width of [320, 768, 1440]) {
    for (const night of [false, true]) {
      for (const enlarged of [false, true]) {
        test(`sign-off rows align at ${width}px, ${night ? "Night" : "Day"}, ${enlarged ? "200%" : "normal"} text`, async ({ page }) => {
          await page.setViewportSize({ width, height: 900 });
          await page.emulateMedia({ reducedMotion: "reduce" });
          await page.evaluate(({ night, enlarged }) => {
            document.documentElement.dataset.theme = night ? "night" : "day";
            document.documentElement.style.fontSize = enlarged ? "200%" : "100%";
          }, { night, enlarged });
              const rows = await page.locator(".newsletter-issue .newsletter-sign-off p").evaluateAll(elements => elements.map(element => {
            const link = element.querySelector("a")!;
            const icon = element.querySelector("svg")!;
            const lastWord = element.querySelector(".cta-word")!;
            const arrow = lastWord.querySelector(".external-link-icon")!;
            const style = getComputedStyle(link);
            const range = document.createRange();
            range.selectNodeContents(link);
            return {
              textLeft: range.getClientRects()[0].left,
              iconLeft: icon.getBoundingClientRect().left,
              weight: style.fontWeight,
              colour: style.color,
              decoration: style.textDecorationLine,
              right: link.getBoundingClientRect().right,
              rowRight: element.getBoundingClientRect().right,
              lastWordTop: lastWord.getBoundingClientRect().top,
              arrowTop: arrow.getBoundingClientRect().top,
              lastWordBottom: lastWord.getBoundingClientRect().bottom,
            };
          }));
          expect(rows).toHaveLength(2);
          expect(rows[0].textLeft).toBeCloseTo(rows[1].textLeft, 0);
          expect(rows[0].iconLeft).toBeCloseTo(rows[1].iconLeft, 0);
          expect(rows[0].weight).toBe(rows[1].weight);
          expect(rows[0].colour).toBe(rows[1].colour);
          for (const row of rows) {
            expect(row.decoration).toContain("underline");
            expect(row.right).toBeLessThanOrEqual(row.rowRight + 1);
            expect(row.arrowTop).toBeGreaterThanOrEqual(row.lastWordTop);
            expect(row.arrowTop).toBeLessThan(row.lastWordBottom);
          }
          expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        });
      }
    }
  }

  test("archive and every full newsletter fit a 320px screen", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(await overflow()).toBeLessThanOrEqual(0);
    const paths = await page.locator(".newsletter-archive-link").evaluateAll(links => links.map(link => link.getAttribute("href")!));
    expect(paths.length).toBeGreaterThan(1);
    for (const path of paths) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.locator(".newsletter-issue .newsletter-sign-off")).toBeVisible();
      expect(await overflow()).toBeLessThanOrEqual(0);
    }
  });

  for (const width of [390, 1024]) {
    test(`newsletter introductions match body text size at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const paths = await page.locator(".newsletter-archive-link").evaluateAll(links => links.map(link => link.getAttribute("href")!));
      for (const path of ["/newsletter/", ...paths]) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        const sheet = page.locator(".newsletter-issue");
        const introSize = await sheet.locator(".newsletter-intro").evaluate((element) => getComputedStyle(element).fontSize);
        const bodySize = await sheet.locator(".newsletter-summary-section p:not(.newsletter-intro)").first().evaluate((element) => getComputedStyle(element).fontSize);
        expect(introSize).toBe(bodySize);
      }
    });

    test(`archived newsletter sheets have a visible gap at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const sheets = page.locator(".newsletter-summary.newsletter-sheet");
      const first = await sheets.nth(0).boundingBox();
      const second = await sheets.nth(1).boundingBox();
      expect(first).not.toBeNull();
      expect(second).not.toBeNull();
      expect(second!.y - (first!.y + first!.height)).toBeGreaterThanOrEqual(24);
    });
  }

  test("the latest newsletter starts fully open", async ({ page }) => {
    // Design review, 10 Dec 2026: the latest issue renders every section on
    // load, with no toggle and no faded peek.
    const latest = page.locator(".newsletter-issue");
    await expect(latest.locator(".newsletter-archive-link")).toHaveCount(0);
    await expect(latest.locator("[data-newsletter-peek]")).toHaveCount(0);
    await expect(latest.getByText("Santa's Grotto: Monday 14th December").first()).toBeVisible();
    await expect(latest.locator(".newsletter-sign-off")).toBeVisible();
  });

  for (const [id, bodyText] of [
    ["autumn-term-2026", "Committee & Volunteer Shout-Outs: Could you be our Co-Secretary?"],
    ["back-to-school-2026", "AGM: Come Along & Have Your Say!"],
  ] as const) {
    test(`${id} has one same-tab archive action and opens the full issue`, async ({ page }) => {
      const card = page.locator(`#newsletter-issue-${id}`);
      const link = card.getByRole("link", { name: /^Read in full:/ });
      await expect(card.locator(".newsletter-summary-excerpt")).toBeVisible();
      await expect(card.getByRole("link")).toHaveCount(1);
      await expect(card.getByRole("button")).toHaveCount(0);
      await expect(card.getByText(bodyText)).toHaveCount(0);
      await expect(link).toHaveAttribute("href", `/newsletter/${id}/`);
      await Promise.all([page.waitForURL(`**/newsletter/${id}/`, { waitUntil: "domcontentloaded" }), link.click()]);
      await expect(page.locator(".newsletter-issue").getByText(bodyText).first()).toBeVisible();
    });
  }

});

test.describe("Newsletter reading room", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/newsletter/");
    await page.getByRole("button", { name: "Reject analytics cookies" }).click();
  });

  test("every issue uses the same reading width and the picker preserves its selection behavior", async ({ page }) => {
    const board = page.getByRole("region", { name: "Newsletter reading board" });
    const selector = page.getByRole("navigation", { name: "Newsletter issues" });
    const links = selector.getByRole("link");
    const latest = page.locator(".newsletter-issue");
    const width = (await latest.boundingBox())!.width;
    const latestName = await links.first().locator("strong").innerText().then(text => text.replace(/^Latest\s*/i, ""));
    // Nick's approved mock, 10 Dec 2026: the Christmas issue keeps one title,
    // in the hero with a non-breaking hyphen, and drops the paper title.
    if (latestName === "Christmas Round-up") {
      await expect(latest.locator(".newsletter-summary-label")).toHaveCount(0);
    } else {
      await expect(latest.locator(".newsletter-summary-label")).toHaveText(latestName);
    }
    const heroName = (title: string) => title === "Christmas Round-up" ? "Christmas Round\u2011up" : title.replace(/\s+News$/, "").trim() + " Newsletter";
    // The hero names the issue on the board (QA, 10 Dec 2026).
    await expect(page.locator(".view-hero h1")).toHaveText(heroName(latestName));
    // Latest starts fully open: every section renders without a toggle.
    expect(await latest.locator(":scope > .newsletter-summary-section").count()).toBeGreaterThan(3);
    await expect(latest.locator(".newsletter-archive-link")).toHaveCount(0);
    expect(width).toBeGreaterThan(650);
    const bounds = (await board.boundingBox())!;
    const paperInset = (await latest.boundingBox())!.y - bounds.y;
    const indexBounds = (await page.locator(".newsletter-issue-index").boundingBox())!;
    expect(indexBounds.x).toBeGreaterThan(bounds.x + bounds.width);
    expect(indexBounds.y).toBeCloseTo(bounds.y, 0);
    for (let issue = 1; issue < await links.count(); issue++) {
      await links.nth(issue).focus();
      await page.keyboard.press("Enter");
      const sheet = board.locator("article:visible");
      // Archived issues show the collapsed card in the board: summary excerpt,
      // no sections until expanded (design review, 10 Dec 2026).
      await expect(sheet.locator(":scope > .newsletter-summary-section")).toHaveCount(0);
      await expect(sheet.locator(".newsletter-summary-excerpt")).toBeVisible();
      await expect(sheet).toBeFocused();
      const pickedName = await links.nth(issue).locator("strong").innerText();
      await expect(sheet.locator(".newsletter-summary-label")).toHaveText(pickedName);
      await expect(page.locator(".view-hero h1")).toHaveText(heroName(pickedName));
      await expect(latest).toBeHidden();
      await expect(links.nth(issue)).toHaveAttribute("aria-current", "true");
      expect((await sheet.boundingBox())!.width).toBeCloseTo(width, 0);
      expect((await sheet.boundingBox())!.y - (await board.boundingBox())!.y).toBeCloseTo(paperInset, 0);
      await expect(page.getByRole("button", { name: "Back to the latest newsletter" })).toHaveCount(0);
      const action = sheet.getByRole("link", { name: /^Read in full:/ });
      await expect(action).toBeVisible();
      await expect(sheet.getByRole("link")).toHaveCount(1);
      await expect(sheet.locator("[data-newsletter-peek]")).toHaveCount(0);
      await links.nth(0).click();
      await expect(latest).toBeVisible();
      await expect(latest.locator(".newsletter-sign-off")).toBeVisible();
      await expect(latest.locator(".newsletter-archive-link")).toHaveCount(0);
      await links.nth(issue).click();
      await expect(action).toBeVisible();
      await links.first().focus();
      await page.keyboard.press("Enter");
      await expect(latest).toBeFocused();
      await expect(links.first()).toHaveAttribute("aria-current", "true");
      await expect(page.locator(".view-hero h1")).toHaveText(heroName(latestName));
    }
    await expect(page.locator("article[id^='newsletter-issue-']")).toHaveCount(await links.count());
  });

  test("section lists keep their list semantics for screen readers", async ({ page }) => {
    // The phone styles swap the markers for a custom gutter ::before with
    // list-style:none, which Safari/VoiceOver treats as plain text without an
    // explicit role (QA, 10 Dec 2026).
    const list = page.locator(".newsletter-issue .newsletter-list").first();
    await expect(list).toHaveAttribute("role", "list");
    await expect(list.getByRole("listitem").first()).toBeVisible();
  });

  test("returning to stacked layouts restores all issues and keyboard focus", async ({ page }) => {
    const links = page.getByRole("navigation", { name: "Newsletter issues" }).getByRole("link");
    await links.nth(1).click();
    const href = await page.locator(".newsletter-reading-board article:visible .newsletter-archive-link").getAttribute("href");
    await links.nth(1).focus();
    await page.setViewportSize({ width: 390, height: 900 });
    await expect(page.locator(".newsletter-issue-index")).toBeHidden();
    await expect(page.locator(".newsletter-archive article")).toHaveCount(5);
    const previous = page.locator(".newsletter-archive article").first();
    await expect(previous).toBeFocused();
    await expect(page.locator(`.newsletter-archive-link[href="${href}"]`)).toBeVisible();
    await expect(page.locator(".newsletter-issue")).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator(".newsletter-reading-board article:visible")).toBeFocused();
    await expect(page.locator(`.newsletter-archive-link[href="${href}"]`)).toBeVisible();
  });

  for (const night of [false, true]) {
    for (const enlarged of [false, true]) {
      test(`whole issue rows highlight without shifting in ${night ? "Night" : "Day"} Mode with ${enlarged ? "200%" : "normal"} text`, async ({ page }) => {
        await page.setViewportSize({ width: enlarged ? 2880 : 1440, height: 1200 });
        await page.evaluate(({ night, enlarged }) => {
          document.documentElement.dataset.theme = night ? "night" : "day";
          document.documentElement.style.fontSize = enlarged ? "200%" : "100%";
        }, { night, enlarged });
        const links = page.getByRole("navigation", { name: "Newsletter issues" }).getByRole("link");
        const row = links.nth(1);
        await expect(row).toHaveCSS("font-size", enlarged ? "32px" : "16px");
        const highlight = await row.evaluate(element => {
          const probe = document.createElement("span");
          probe.style.backgroundColor = "var(--green-light)";
          element.append(probe);
          const colour = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return colour;
        });
        await expect(row).toBeVisible();
        const textPosition = () => row.locator("strong").evaluate(element => {
          const text = element.getBoundingClientRect();
          const row = element.parentElement!.getBoundingClientRect();
          return { x: text.x - row.x, y: text.y - row.y, width: text.width, height: text.height };
        });
        const before = await textPosition();
        await row.hover();
        await expect(row).toHaveCSS("background-color", highlight);
        await expect(row.locator("strong")).toHaveCSS("text-decoration-line", "none");
        expect(await textPosition()).toEqual(before);
        await page.mouse.move(0, 0);
        await links.first().focus();
        await page.keyboard.press("Tab");
        await expect(row).toBeFocused();
        await expect(row).toHaveCSS("background-color", highlight);
        await expect(row).toHaveCSS("outline-style", "solid");
        const bounds = (await row.boundingBox())!;
        const date = (await row.locator("time").boundingBox())!;
        expect(date.y + date.height).toBeLessThan(bounds.y + bounds.height);
        // Click the empty bottom-right padding, not the title or date.
        await row.click({ position: { x: bounds.width - 5, y: bounds.height - 5 } });
        await page.mouse.move(0, 0);
        await expect(row).toHaveAttribute("aria-current", "true");
        await expect(row).toHaveCSS("background-color", highlight);
        await expect(links.first()).not.toHaveAttribute("aria-current");
        expect(await textPosition()).toEqual(before);
        await expect(page.locator(".newsletter-reading-board .newsletter-summary:visible")).toBeVisible();
      });
    }
  }

  test("a direct archive fragment opens that issue in the reading board", async ({ page }) => {
    await page.goto("/newsletter/#newsletter-issue-autumn-term-2026");
    await expect(page.locator(".newsletter-reading-board #newsletter-issue-autumn-term-2026")).toBeVisible();
  });

  test("switching issues keeps the page where it is", async ({ page }) => {
    const links = page.getByRole("navigation", { name: "Newsletter issues" }).getByRole("link");
    // Scroll so the selector sits at the bottom of the viewport, away from the top of the board.
    await page.evaluate(() => {
      const index = document.querySelector(".newsletter-issue-index")!;
      window.scrollTo({ top: index.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 40, behavior: "instant" });
    });
    const position = await page.evaluate(() => scrollY);
    expect(position).toBeGreaterThan(0);
    await links.nth(1).click();
    await expect(page.locator(".newsletter-reading-board .newsletter-summary:visible")).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(position);
    await links.first().click();
    await expect(page.locator(".newsletter-reading-board .newsletter-issue:visible")).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(position);
  });

  test("without JavaScript every archive card links to readable full text", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    try {
      const page = await context.newPage();
      await page.goto("/newsletter/", { waitUntil: "domcontentloaded" });
      await expect(page.locator(".newsletter-issue-index")).toBeHidden();
      await expect(page.locator(".newsletter-issue .newsletter-sign-off")).toBeVisible();
      const paths = await page.locator(".newsletter-archive-link").evaluateAll(links => links.map(link => link.getAttribute("href")!));
      expect(paths.length).toBeGreaterThan(1);
      for (const path of paths) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        await expect(page.locator(".newsletter-issue .newsletter-sign-off")).toBeVisible();
      }
    } finally { await context.close(); }
  });

  for (const width of [320, 390, 768, 1024, 1280, 1440]) {
    for (const night of [false, true]) {
      for (const enlarged of [false, true]) {
        test(`layout at ${width}px, ${night ? "Night" : "Day"}, ${enlarged ? "200%" : "normal"} text`, async ({ page }) => {
          await page.setViewportSize({ width, height: 900 });
          await page.evaluate(({ night, enlarged }) => {
            document.documentElement.dataset.theme = night ? "night" : "day";
            document.documentElement.style.fontSize = enlarged ? "200%" : "100%";
          }, { night, enlarged });
          const index = page.locator(".newsletter-issue-index");
          await expect(page.locator("html")).toHaveCSS("font-size", enlarged ? "32px" : "16px");
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          const spacing = await page.evaluate(() => {
            const hero = document.querySelector(".view-hero")!.getBoundingClientRect();
            const board = document.querySelector(".newsletter-reading-board")!.getBoundingClientRect();
            const reader = document.querySelector(".newsletter-reader-container")!;
            const index = document.querySelector(".newsletter-issue-index")!;
            return {
              gap: board.top - hero.bottom,
              paddingBottom: parseFloat(getComputedStyle(reader).paddingBottom),
              indexTop: getComputedStyle(index).display === "none" ? null : index.getBoundingClientRect().top,
              boardTop: board.top,
            };
          });
          const rootSize = enlarged ? 32 : 16;
          // The approved 10 Dec 2026 layout uses the site's snug section scale
          // (clamp 1.25rem, 3vw, 2.25rem) between the hero and the board. The
          // 12 Dec 2026 compact hub hero trims that top gap to a zoom-stable
          // 10px at phone widths; the gap before the footer keeps the scale.
          const snugGap = Math.max(1.25 * rootSize, Math.min(width * 0.03, 2.25 * rootSize));
          const expectedGap = width < 1024 ? 10 : snugGap;
          expect(spacing.gap, "gap from title panel to cork board").toBeCloseTo(expectedGap, 0);
          expect(spacing.paddingBottom, "matching gap before footer").toBeCloseTo(snugGap, 0);
          if (spacing.indexTop !== null) expect(spacing.indexTop).toBeCloseTo(spacing.boardTop, 0);
          if (width >= 1280 && !enlarged) {
            await expect(index).toBeVisible();
            await index.getByRole("link").nth(1).click();
          } else {
            await expect(index).toBeHidden();
            await expect(page.locator(".newsletter-archive")).toBeVisible();
          }
          const action = page.locator(".newsletter-sheet:visible .newsletter-archive-link").first();
          await expect(action).toBeVisible();
          expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
          const overflow = await page.locator(".newsletter-page p:visible, .newsletter-page h2:visible, .newsletter-page h3:visible, .newsletter-page a:visible, .newsletter-page button:visible").evaluateAll(elements => elements.filter(element => element.scrollWidth > element.clientWidth + 1).map(element => element.textContent));
          expect(overflow).toEqual([]);
          // Leave room for platform-dependent emoji glyphs as well as wrapped text.
          const crampedHeadings = await page.locator(".newsletter-sheet h3:visible").evaluateAll(elements => elements.filter(element => element.clientWidth < 1.5 * parseFloat(getComputedStyle(element).fontSize)).map(element => element.textContent));
          expect(crampedHeadings).toEqual([]);
          const issuePath = (await action.getAttribute("href"))!;
          await page.goto(issuePath, { waitUntil: "domcontentloaded" });
          await page.evaluate(({ night, enlarged }) => {
            document.documentElement.dataset.theme = night ? "night" : "day";
            document.documentElement.style.fontSize = enlarged ? "200%" : "100%";
          }, { night, enlarged });
          await expect(page.locator(".newsletter-issue .newsletter-sign-off")).toBeVisible();
          expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
          const crampedIssueHeadings = await page.locator(".newsletter-issue h3").evaluateAll(elements => elements.filter(element => element.clientWidth < 1.5 * parseFloat(getComputedStyle(element).fontSize)).map(element => element.textContent));
          expect(crampedIssueHeadings).toEqual([]);
        });
      }
    }
  }
});

test.describe("11 December newsletter is the latest issue", () => {
  test("shows on the default page, expands in full and is not hidden from search", async ({ page }) => {
    await page.goto("/newsletter/");
    const sheet = page.locator("#newsletter-issue-christmas-round-up-2026");
    await expect(sheet).toBeVisible();
    // One title only, in the hero (Nick's approved mock, 10 Dec 2026); the
    // paper leads with the Fayre photo and the letterhead carries the date.
    await expect(sheet.locator(".newsletter-summary-label")).toHaveCount(0);
    await expect(page.locator(".view-hero h1")).toHaveText("Christmas Round\u2011up");
    await expect(sheet.locator(".newsletter-letterhead")).toContainText("The Friends of Ashley");
    await expect(sheet.getByRole("heading", { name: "Santa's Grotto: Monday 14th December" })).toBeVisible();
    await expect(sheet.locator(".newsletter-sign-off")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator("#newsletter-issue-christmas-fayre-2026")).toHaveCount(1);
    await expect(page.locator("#newsletter-issue-november-2026")).toHaveCount(1);
  });
});

test.describe("Latest newsletter greeting", () => {
  test("Dear Parents is the same size as the body text", async ({ page }) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/newsletter/");
      const sheet = page.locator("#newsletter-issue-christmas-round-up-2026");
      const greeting = sheet.getByRole("heading", { name: "Dear Parents, Carers and Teachers," });
      const body = sheet.locator(".newsletter-summary-section").first().locator("p").first();
      const read = (locator: typeof greeting) => locator.evaluate((el) => { const s = getComputedStyle(el); return [s.fontSize, s.fontFamily, s.fontWeight]; });
      expect(await read(greeting)).toEqual(await read(body));
      // Other section headings stay larger.
      const other = sheet.getByRole("heading", { name: "Christmas Fayre: thank you!" });
      expect(await other.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(parseFloat((await read(body))[0]));
    }
  });
});

test.describe("Latest newsletter Glitter Tree code", () => {
  test("Copy code puts THEFRIENDSOFASHLEY on the clipboard and confirms in place", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "clipboard permissions are Chromium-only here");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/newsletter/");
    const button = page.locator("#newsletter-issue-christmas-round-up-2026 [data-newsletter-copy-code]");
    await expect(button).toBeVisible();
    await expect(button).toContainText("Copy code");
    const before = await button.boundingBox();
    await button.click();
    await expect(button).toContainText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("THEFRIENDSOFASHLEY");
    // Move the pointer away so a hover effect does not change the measured box.
    await page.mouse.move(0, 0);
    await page.waitForTimeout(400);
    const after = await button.boundingBox();
    expect(Math.abs((after?.width ?? 0) - (before?.width ?? 1))).toBeLessThan(0.5);
    expect(Math.abs((after?.height ?? 0) - (before?.height ?? 1))).toBeLessThan(0.5);
    await expect(page.locator("#newsletter-issue-christmas-round-up-2026 [data-copy-feedback]")).toHaveText("Code copied to the clipboard.");
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`Copy code keeps dark ink on a light fill in ${scheme} colour scheme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/newsletter/");
        const button = page.locator("#newsletter-issue-christmas-round-up-2026 [data-newsletter-copy-code]");
      await expect(button).toBeVisible();
      const [ink, fill] = await button.evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.color, style.backgroundColor];
      });
      const channels = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const luminance = (value: string) => {
        const [r, g, b] = channels(value).map((v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      expect(luminance(fill)).toBeGreaterThan(0.8);
      expect(luminance(ink)).toBeLessThan(0.05);
    });
  }

  test("Copy code keeps its width and height through Copied and reset at 200% text on a narrow phone", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "clipboard permissions are Chromium-only here");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/newsletter/");
    await page.addStyleTag({ content: "html { font-size: 32px !important; }" });
    const button = page.locator("#newsletter-issue-christmas-round-up-2026 [data-newsletter-copy-code]");
    await expect(button).toBeVisible();
    const size = async () => button.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return [Math.round(box.width), Math.round(box.height)];
    });
    const resting = await size();
    await button.click();
    await expect(button).toContainText("Copied");
    expect(await size()).toEqual(resting);
    await expect(button).toContainText("Copy code", { timeout: 6000 });
    expect(await size()).toEqual(resting);
  });
});

test.describe("The single Read in full action", () => {
  for (const [width, enlarged] of [[320, false], [390, true], [1024, false], [1440, false]] as const) {
    test(`fits its archive card with the forward arrow at ${width}px${enlarged ? ", 200% text" : ""}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/newsletter/", { waitUntil: "domcontentloaded" });
      if (enlarged) await page.addStyleTag({ content: "html { font-size: 32px !important; }" });
      if (width >= 1280) await page.getByRole("navigation", { name: "Newsletter issues" }).getByRole("link").nth(1).click();
      const card = page.locator(".newsletter-summary:visible").first();
      const action = card.getByRole("link", { name: /^Read in full:/ });
      await expect(card.getByRole("link")).toHaveCount(1);
      await expect(action.locator("svg[data-cta-arrow=forward]")).toBeVisible();
      const box = (await action.boundingBox())!, paper = (await card.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(paper.x);
      expect(box.x + box.width).toBeLessThanOrEqual(paper.x + paper.width);
      const placement = await action.evaluate(el => {
        const tail = el.querySelector(".cta-tail")!;
        const range = document.createRange(); range.selectNodeContents(tail.firstChild!);
        const word = range.getBoundingClientRect(), icon = tail.querySelector("svg")!.getBoundingClientRect();
        return icon.top >= word.top - 1 && icon.top < word.bottom;
      });
      expect(placement, "the forward arrow stays beside ‘full’").toBe(true);
    });
  }
});

test("the newsletter hub hero is compact at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/newsletter/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Reject analytics cookies" }).click();
  const hero = page.locator(".view-hero--compact");
  await expect(hero).toBeVisible();
  const crest = hero.locator(".page-logo-home img");
  await expect(crest).toBeVisible();
  const box = (await crest.boundingBox())!;
  expect(box.height).toBe(64);
  const greetingTop = await page.getByRole("heading", { name: /Dear Parents/ }).evaluate(el => el.getBoundingClientRect().top);
  const boardTop = await page.locator(".newsletter-reading-board").evaluate(el => el.getBoundingClientRect().top);
  expect(greetingTop, "greeting follows the board without a full-screen hero").toBeLessThan(boardTop + 320);
});
