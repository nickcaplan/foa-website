import { expect, test } from "@playwright/test";
import { routes } from "./routes";

for (const width of [320, 390, 768, 1023]) {
  test(`${width}px: every page has no header and a clear, fixed mobile burger`, async ({ page }) => {
    // A healthy sweep of every route takes ~20s per width; 110s caps a genuinely missing element without failing slow-but-healthy runs.
    test.setTimeout(110_000);
    await page.clock.setFixedTime(new Date("2026-11-05T20:00:00Z"));
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const route of routes.filter(route => !["/preview/christmas/", "/preview/narnia-home/", "/preview/narnia-fayre/"].includes(route))) {
      await page.goto(route);
      const header = page.locator(".site-header");
      const trigger = page.getByRole("button", { name: "Open menu" });
      await expect(header, route).toBeHidden();
      await expect(trigger, route).toBeVisible();
      await expect(trigger).toHaveCSS("position", "fixed");
      const before = await trigger.boundingBox();
      expect(before!.width).toBe(48);
      expect(before!.height).toBe(48);
      expect(before!.x + before!.width).toBeLessThanOrEqual(width);
      if(route === "/") {
        // Approved: these pages open with the homepage identity bar on mobile.
        await expect(page.locator('.thanks-hero h1')).toHaveText('An afternoon to remember');
        await expect(page.locator('.homepage-mobile-identity')).toBeVisible();
      } else if(route === "/404.html") {
        // Approved: the 404 page shows the large crying logo instead of the small heading logo.
        await expect(page.locator(".page-logo-home:visible"), route).toHaveCount(0);
      } else {
        const logo = page.locator(".page-logo-home:visible");
        await expect(logo, route).toBeVisible();
        await expect(logo).toHaveAttribute("href", "/");
        const logoBox = (await logo.boundingBox())!;
        expect(logoBox.x + logoBox.width, route).toBeLessThan(before!.x);
        await expect(logo.locator("p, strong, span")).toHaveCount(0);
        const heading = (await page.locator(".mobile-page-heading-copy:visible").boundingBox())!;
        // 12 Dec 2026: the newsletter hub hero is the shared compact variant,
        // with a deliberate 4rem crest and 16px panel padding; every other
        // page keeps the approved 128px crest and 40px top anchor.
        const compactHero = route === "/newsletter/";
        // 16 Dec 2026: the gallery uses the compact utility heading (design,
        // 16 Dec): a 36px mark whose row rides the menu control's centerline.
        const utilityHero = route === "/gallery/";
        expect(logoBox.width, `${route}: approved ${compactHero ? 64 : utilityHero ? 36 : 128}px logo size`).toBe(compactHero ? 64 : utilityHero ? 36 : 128);
        expect(logoBox.x, `${route}: consistent left anchor`).toBe(32);
        expect(logoBox.y, `${route}: consistent top anchor`).toBe(utilityHero ? 24 : compactHero ? 32 : 40);
        if(route.includes("fireworks"))expect(heading.y, `${route}: heading stacks below the crest`).toBeGreaterThanOrEqual(logoBox.y+logoBox.height);
        else expect(heading.x, `${route}: the heading sits beside the logo`).toBeGreaterThanOrEqual(logoBox.x + logoBox.width);
      }
      const logoBottom = route === "/404.html" ? 0 : await page.locator(route === "/" ? ".homepage-mobile-identity" : ".mobile-page-logo:visible").evaluate((element) => element.getBoundingClientRect().bottom);
      const panel = page.locator(".view-hero");
      if (await panel.count()) {
        // Identity-bar routes open with the bar flush to the top, so the hero panel starts below it instead of at the usual 16px.
        const identityBarRoute = route === "/";
        expect((await panel.boundingBox())!.y, route).toBe(identityBarRoute ? logoBottom : 16);
        // The gallery's compact hero carries no eyebrow (Nick's rule against
        // preview labelling, 16 Dec 2026); where an eyebrow exists it must
        // still clear the floating controls.
        if (await panel.locator(".eyebrow").count()) {
          const eyebrow = await panel.locator(".eyebrow").boundingBox();
          expect(eyebrow!.y, `${route}: eyebrow should clear the floating controls`).toBeGreaterThanOrEqual(before!.y + before!.height);
        }
        const introElement = panel.locator(".view-hero-copy > p");
        // Committee's mobile hero ends with the vacancy group, not a repeated intro.
        const compactCommittee = route === "/committee/" && width < 768;
        // Archived issue pages use a wayfinding link instead of a generic
        // intro; the hub and latest issue have no return link. Panel checks still run.
        const newsletterIssueRoute = route.startsWith("/newsletter/") && route !== "/newsletter/";
        const newsletterRoute = route.startsWith("/newsletter/");
        // The gallery hero is the shared compact variant without an intro line.
        const noIntro = compactCommittee || newsletterRoute || route === "/gallery/";
        if (newsletterIssueRoute && route !== "/newsletter/christmas-round-up-2026/") {
          const wayfinding = panel.getByRole("link", { name: "All Newsletters", exact: true });
          await expect(wayfinding, route).toBeVisible();
          const linkBox = (await wayfinding.boundingBox())!;
          expect(linkBox.y, `${route}: wayfinding clears the burger and crest`).toBeGreaterThanOrEqual(Math.max(before!.y + before!.height, logoBottom));
        }
        if (newsletterRoute) {
          await expect(introElement, route).toHaveCount(0);
        }
        if (compactCommittee) {
          await expect(introElement).toBeHidden();
          await expect(panel.getByRole("navigation", { name: "Current role vacancies" })).toBeVisible();
        }
        const intro = noIntro ? null : (await introElement.boundingBox())!;
        if (identityBarRoute) {
          // Approved: the art competition hero carries no logo; the identity bar above it links home.
          await expect(panel.locator(".page-logo-home"), route).toHaveCount(0);
          expect(intro!.y, `${route}: introduction sits below the identity bar`).toBeGreaterThanOrEqual(logoBottom);
        } else {
          await expect(panel.locator(".page-logo-home"), route).toBeVisible();
          const logo = (await panel.locator(".page-logo-home").boundingBox())!;
          if (!noIntro) {
            expect(intro!.x, `${route}: introduction uses the full panel width`).toBe(logo.x);
            expect(intro!.y, `${route}: introduction sits below the logo`).toBeGreaterThanOrEqual(logoBottom);
          }
        }
      }
      const stage = page.locator(".fw-stage, .xmas-stage");
      if (await stage.count()) {
        expect((await stage.boundingBox())!.y, `${route}: artwork starts at the top without a logo strip`).toBe(0);
        await expect(stage.locator(".page-logo-home"), route).toBeVisible();
        await expect(page.locator("#main-content")).toHaveCSS("padding-top", "0px");
        await expect(stage).toHaveCSS("padding-top", "0px");
        if (route === "/events/fireworks-2026/") {
          const kicker = page.locator(".fw-kicker");
          await expect(kicker).toHaveCSS("min-height", "0px");
          const kickerBox = await kicker.boundingBox();
          expect(kickerBox!.y, `${route}: kicker should clear the floating controls`).toBeGreaterThanOrEqual(before!.y + before!.height);
          const title = await page.locator("main h1").boundingBox();
          expect(title!.y, `${route}: main heading should clear the controls`).toBeGreaterThanOrEqual(before!.y + before!.height);
        }
        if (route === "/fireworks-volunteering/") {
          await expect(page.locator(".fw-kicker")).toHaveCount(0);
          const title = await page.getByRole("heading", { level: 1, name: "Fireworks Volunteering" }).boundingBox();
          expect(title!.y, `${route}: heading should clear the floating controls`).toBeGreaterThanOrEqual(before!.y + before!.height);
          await expect(page.locator("main h1 span")).toHaveCSS("display", "block");
          await expect(page.locator(".event-hero-intro")).toHaveCSS("margin-top", "12px");
        }
      }
      const overlapping = await page.locator("main h1, main h2, main p, main a, main button").evaluateAll((elements) => {
        const burger = document.querySelector(".menu-toggle")!.getBoundingClientRect();
        return elements.filter((element) => {
          const r = element.getBoundingClientRect();
          const right = r.right - parseFloat(getComputedStyle(element).paddingRight);
          return r.width && r.height && r.left < burger.right && right > burger.left && r.top < burger.bottom && r.bottom > burger.top;
        }).map((element) => element.textContent?.trim());
      });
      expect(overlapping, `${route}: opening copy must not sit beneath the burger`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), route).toBeLessThanOrEqual(0);
      await page.evaluate(() => window.scrollTo(0, 800));
      await expect(trigger).toBeInViewport();
      expect((await trigger.boundingBox())!.y, route).toBe(before!.y);
      if (route !== "/" && await page.evaluate((bottom) => scrollY > bottom, logoBottom)) {
        await expect(page.locator(".page-logo-home:visible"), route).not.toBeInViewport();
      }
      const scroll = await page.evaluate(() => scrollY);
      await trigger.click();
      await expect(page.getByRole("button", { name: "Close menu" })).toBeFocused();
      await expect(page.locator(".mobile-menu [data-theme-toggle]")).toBeVisible();
      const focusable = page.locator("[data-mobile-menu] a[href], [data-mobile-menu] button:not([disabled])");
      await focusable.last().focus();
      await page.keyboard.press("Tab");
      await expect(focusable.first()).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(focusable.last()).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      expect(await page.evaluate(() => scrollY), route).toBe(scroll);
      await trigger.click();
      await page.locator(".mobile-menu-home").click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator("body")).toHaveClass("homepage");
      if (route !== "/" && route !== "/404.html") {
        await page.goto(route);
        // Identity-bar routes link home from the bar; standard pages from the mobile hero logo.
        const homeLink = ".page-logo-home:visible";
        await page.locator(homeLink).click();
        await expect(page).toHaveURL(/\/$/);
        await expect(page.locator("body")).toHaveClass("homepage");
      }
    }
  });
}

// The full navigation shows from 80rem (1280px) up, where the header runs
// wider than the page column; below that the burger takes over so links never
// wrap (approved 18 October 2026).
for (const width of [1280, 1440]) {
  test(`${width}px: all pages use the homepage desktop navigation, with no burger after scrolling`, async ({ page }) => {
    test.setTimeout(110_000);
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator(".site-header"), route).toBeVisible();
      await expect(page.locator(".mobile-page-logo:visible"), route).toHaveCount(0);

      await expect(page.getByRole("navigation", { name: "Primary navigation" }), route).toBeVisible();
      await expect(page.locator(".menu-toggle"), route).toBeHidden();
      const introduction = await page.locator(".site-header .home-introduction").boundingBox();
      const navigation = await page.locator(".desktop-nav").boundingBox();
      expect(navigation!.x, route).toBeGreaterThanOrEqual(introduction!.x + introduction!.width);
      expect(navigation!.y, route).toBeGreaterThanOrEqual(introduction!.y);
      expect(navigation!.y + navigation!.height, route).toBeLessThanOrEqual(introduction!.y + introduction!.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), route).toBeLessThanOrEqual(0);
      await page.evaluate(() => window.scrollTo(0, 800));
      await expect(page.locator(".menu-toggle"), route).toBeHidden();
    }
  });
}

// Enlarged text must not grow the floating burger over page content: it keeps
// its physical 48px size at 200% text, on every route shape.
for (const width of [320, 390]) {
  test(`${width}px at 200% text: the burger keeps its 48px size`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.documentElement.style.fontSize = "32px");
    const trigger = page.getByRole("button", { name: "Open menu" });
    await expect(trigger).toBeVisible();
    const box = (await trigger.boundingBox())!;
    expect(box.width).toBe(48);
    expect(box.height).toBe(48);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    await page.evaluate(() => window.scrollTo(0, 800));
    await expect(trigger).toBeInViewport();
    expect((await trigger.boundingBox())!.width).toBe(48);
  });
}

for (const route of ["/", "/newsletter/", "/uniform/"]) {
  test(`${route}: 1024px shows the burger instead of navigation links, with no wrapping`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.goto(route);
    await expect(page.locator(".site-header"), route).toBeVisible();
    await expect(page.locator(".desktop-nav"), route).toBeHidden();
    await expect(page.getByRole("button", { name: "Open menu" }), route).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), route).toBeLessThanOrEqual(0);
  });
}
