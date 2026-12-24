import { expect, test } from "@playwright/test";

for (const width of [320, 390, 768, 1024, 1440]) {
  for (const theme of ["day", "night"]) {
    for (const enlarged of [false, true]) {
      test(`social labels fit their footer pills at ${width}px, ${theme}, ${enlarged ? "200%" : "normal"} text`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.addInitScript((theme) => {
          localStorage.setItem("foa-theme", theme);
          localStorage.setItem("foa-cookie-preferences", "essential");
        }, theme);
        await page.goto("/");
        if (enlarged) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        const group = page.locator(".footer-follow");
        await group.scrollIntoViewIfNeeded();
        await expect(group.getByRole("link")).toHaveCount(2);
        for (const link of await group.getByRole("link").all()) {
          const bounds = await link.evaluate((element) => {
            const pill = element.getBoundingClientRect();
            const label = element.querySelector("span")!.getBoundingClientRect();
            const icon = element.querySelector("svg")!.getBoundingClientRect();
            return { left: pill.left, right: pill.right, top: pill.top, bottom: pill.bottom, height: pill.height,
              children: [label, icon].map(({ left, right, top, bottom }) => ({ left, right, top, bottom })) };
          });
          expect(bounds.left).toBeGreaterThanOrEqual(0);
          expect(bounds.right).toBeLessThanOrEqual(width);
          expect(bounds.height).toBeGreaterThanOrEqual(44);
          for (const child of bounds.children) {
            expect(child.left).toBeGreaterThanOrEqual(bounds.left);
            expect(child.right).toBeLessThanOrEqual(bounds.right);
            expect(child.top).toBeGreaterThanOrEqual(bounds.top);
            expect(child.bottom).toBeLessThanOrEqual(bounds.bottom);
          }
        }
        const layout = await page.locator(".site-footer").evaluate((footer) => {
          const brand = footer.querySelector(".footer-brand")!.getBoundingClientRect();
          const links = footer.querySelector(".footer-links")!.getBoundingClientRect();
          const follow = footer.querySelector(".footer-follow")!.getBoundingClientRect();
          return { brand: { left: brand.left, bottom: brand.bottom }, links: { left: links.left, bottom: links.bottom },
            follow: { left: follow.left, top: follow.top }, fontSize: parseFloat(getComputedStyle(footer).fontSize) };
        });
        expect(layout.follow.left).toBeCloseTo(layout.brand.left, 1);
        if (layout.links.left > layout.brand.left + 1) {
          expect(layout.follow.top - layout.brand.bottom).toBeCloseTo(1.5 * layout.fontSize, 1);
        } else {
          expect(layout.follow.top - layout.links.bottom).toBeCloseTo(2.25 * layout.fontSize, 1);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      });
    }
  }
}

for (const width of [320, 375, 390, 768, 1024]) {
  for (const theme of ["day", "night"]) {
    for (const scale of [100, 125, 140, 160, 200]) {
      test(`drawer actions align and stay reachable at ${width}px, ${theme}, ${scale}% text`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 320 ? 568 : 667 });
        await page.addInitScript((theme) => {
          localStorage.setItem("foa-theme", theme);
          localStorage.setItem("foa-cookie-preferences", "essential");
        }, theme);
        await page.goto("/");
        if (scale !== 100) await page.addStyleTag({ content: `html { font-size: ${scale}% !important; }` });
        await page.getByRole("button", { name: "Open menu" }).click();
        const menu = page.getByRole("dialog", { name: "Site menu" });
        await expect(menu).toBeVisible();
        const next = menu.getByRole("button", { name: "Next", exact: true });
        for (let pageIndex = 0; await next.isVisible() && await next.isEnabled() && pageIndex < 10; pageIndex++) {
          await next.click();
        }
        const previous = menu.getByRole("button", { name: "Previous", exact: true });
        const navigation = menu.getByRole("navigation", { name: "Mobile navigation" });
        const about = navigation.getByRole("link", { name: "About the FOA" });
        const instagram = menu.getByRole("link", { name: /Instagram/ });
        const donate = menu.getByRole("link", { name: /Donate via JustGiving/ });
        await expect(menu.getByRole("link", { name: /Facebook|Contact Us/ })).toHaveCount(0);
        await expect(instagram.locator("svg rect")).toHaveCount(1);
        await expect(donate.locator('svg[data-cta-arrow="external"]')).toHaveCount(1);
        const suffix = donate.locator(".mobile-menu-action__full");
        if (scale === 100) await expect(suffix).toBeVisible();
        if (width <= 375 && scale >= 125) await expect(suffix).toBeHidden();
        for (const [link, href] of [[instagram, "https://www.instagram.com/thefriendsofashley/"], [donate, "https://www.justgiving.com/charity/Friends-of-Ashley"]] as const) {
          await expect(link).toHaveAttribute("href", href);
          await expect(link).toHaveAttribute("target", "_blank");
          await expect(link).toHaveAttribute("rel", "noopener noreferrer");
          await expect(link).toBeInViewport({ ratio: 0.99 }); // Fractional pixels round at the clip edge.
        }
        const layout = await menu.evaluate((root) => {
          const panel = root.querySelector(".mobile-menu-panel")!;
          const nav = root.querySelector("nav")!.getBoundingClientRect();
          const arrow = root.querySelector("nav a:last-child svg")!.getBoundingClientRect();
          const pills = [...root.querySelectorAll(".mobile-menu-action")].map((el) => {
            const box = el.getBoundingClientRect();
            const icon = el.querySelector("svg")!.getBoundingClientRect();
            const label = el.firstElementChild!.getBoundingClientRect();
            return { box: box.toJSON(), icon: icon.toJSON(), label: label.toJSON() };
          });
          return { pills, nav: nav.toJSON(), arrow: arrow.toJSON(), overflow: panel.scrollWidth - panel.clientWidth };
        });
        const [a, b] = layout.pills;
        expect(layout.overflow).toBeLessThanOrEqual(0);
        expect(a.box.top - layout.nav.bottom).toBeGreaterThan(0);
        expect(a.box.top - layout.nav.bottom).toBeLessThanOrEqual(16);
        expect(b.box.top - a.box.bottom).toBeCloseTo(a.box.top - layout.nav.bottom, 1);
        expect(a.box.height).toBeCloseTo(b.box.height, 1);
        for (const { box, icon, label } of layout.pills) {
          expect(box.left).toBeCloseTo(layout.nav.left, 1);
          expect(box.right).toBeCloseTo(layout.nav.right, 1);
          expect(box.height).toBeGreaterThanOrEqual(44);
          expect((label.left + label.right) / 2).toBeCloseTo((box.left + box.right) / 2, 1);
          expect(icon.left - label.right).toBeGreaterThan(0);
          expect(icon.right).toBeLessThan(box.right);
          expect(icon.left).toBeCloseTo(b.icon.left, 1);
          expect(icon.width).toBeCloseTo(b.icon.width, 1);
          expect((icon.top + icon.bottom) / 2).toBeCloseTo((box.top + box.bottom) / 2, 1);
          expect((icon.left + icon.right) / 2).toBeCloseTo((layout.arrow.left + layout.arrow.right) / 2, 0);
        }
        await about.focus();
        await page.keyboard.press("Tab");
        await expect(instagram).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(donate).toBeFocused();
        await page.keyboard.press("Tab");
        if (await previous.isVisible()) {
          await expect(previous).toBeFocused();
          await page.keyboard.press("Tab");
          await expect(menu.getByRole("link", { name: "The Friends of Ashley home", exact: true })).toBeFocused();
          await page.keyboard.press("Shift+Tab");
          await expect(previous).toBeFocused();
        } else {
          await expect(menu.getByRole("link", { name: "The Friends of Ashley home", exact: true })).toBeFocused();
        }
        await page.keyboard.press("Shift+Tab");
        await expect(donate).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await expect(instagram).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(menu).toBeHidden();
        await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
      });
    }
  }
}
