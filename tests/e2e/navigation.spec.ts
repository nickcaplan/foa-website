import { devices, expect, test } from "@playwright/test";

test("main task routes are reachable through normal navigation", async ({ page }) => {
  await page.goto("/");

  const destinations = [
    { name: "Newsletter", path: "/newsletter/" },
    { name: "What's On", path: "/whats-on/" },
    { name: "Fundraising", path: "/fundraising/" },
    { name: "Uniform", path: "/uniform/" },
    { name: "Get Involved", path: "/get-involved/" },
  ];

  const first = destinations[0];
  await page.getByRole("navigation", { name: "Primary navigation" })
    .getByRole("link", { name: first.name }).click();
  await expect(page).toHaveURL(new RegExp(`${first.path}$`));
  await expect(page.getByRole("navigation", { name: "Primary navigation" })
    .getByRole("link", { name: first.name }))
    .toHaveAttribute("aria-current", "page");

  for (const destination of destinations.slice(1)) {
    await page.getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: destination.name }).click();
    await expect(page).toHaveURL(new RegExp(`${destination.path}$`));
    await expect(page.getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: destination.name }))
      .toHaveAttribute("aria-current", "page");
  }
});

for (const width of [390, 1440]) {
  test(`both approved gallery links are in place and work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
    await page.goto("/");
    const grotto = page.getByRole("region", { name: "Thank you to all the Elves" });
    const photos = grotto.locator("figure");
    await expect(photos).toHaveCount(2);
    const homeLink = grotto.getByRole("link", { name: "View the photo gallery", exact: true });
    const ends = await photos.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().bottom));
    expect((await homeLink.boundingBox())!.y).toBeGreaterThan(Math.max(...ends));
    await homeLink.click();
    await expect(page).toHaveURL(/\/gallery\/$/);
    await expect(page.getByRole("heading", { name: "Photo gallery", exact: true })).toBeVisible();
    await page.goto("/fundraising/");
    await expect(page.getByRole("navigation", { name: "Primary navigation", includeHidden: true })
      .getByRole("link", { name: /gallery/i, includeHidden: true })).toHaveCount(0);
    const footer = page.getByRole("navigation", { name: "Footer navigation" });
    const whatsOn = footer.getByRole("link", { name: "What's On", exact: true });
    const gallery = footer.getByRole("link", { name: "Photo gallery", exact: true });
    const from = await whatsOn.boundingBox();
    const to = await gallery.boundingBox();
    expect(to!.x).toBe(from!.x);
    expect(to!.y).toBeGreaterThanOrEqual(from!.y + from!.height);
    await whatsOn.focus();
    await page.keyboard.press("Tab");
    // The clubs link sits between them in the footer (30 Dec 2026).
    await expect(footer.getByRole("link", { name: "Spring clubs", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(gallery).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/gallery\/$/);
  });
}

test.describe("mobile menu touch journeys", () => {
  const { defaultBrowserType: _browserType, ...device } = devices["Pixel 5"];
  test.use(device);

  test("all menu task routes load successfully and close the menu", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("foa-cookie-preferences", "essential");
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");

    for (const destination of [
      { name: "Uniform", path: "/uniform/" },
      { name: "Committee", path: "/committee/" },
      { name: "Home", path: "/" },
      { name: "What's On", path: "/whats-on/" },
      { name: "Fundraising", path: "/fundraising/" },
      { name: "Newsletter", path: "/newsletter/" },
      { name: "About the FOA", path: "/about/" },
      { name: "Get Involved", path: "/get-involved/" },
    ]) {
      await page.getByRole("button", { name: "Open menu" }).tap();
      const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
      const [response] = await Promise.all([
        page.waitForResponse((response) => response.request().isNavigationRequest()
          && response.request().frame() === page.mainFrame()
          && new URL(response.url()).pathname === destination.path),
        navigation.getByRole("link", { name: destination.name, exact: true }).tap(),
      ]);
      expect(response.status(), destination.name).toBe(200);
      await expect(page).toHaveURL((url) => url.pathname === destination.path);
      await expect(page.locator("main h1:visible")).toBeVisible();
      await expect(page.locator("[data-mobile-menu]")).toHaveAttribute("aria-hidden", "true");
    }
    expect(errors).toEqual([]);
  });

  // Get Involved returned to the phone menu on 10 Dec 2026 (Nick); phones can
  // also still reach it from the homepage quick row and the footer.
  test("Get Involved stays reachable from the homepage, footer and menu on phones", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Get involved" }).first().click();
    await expect(page).toHaveURL(/\/get-involved\/$/);
    await expect(page.locator("main h1:visible")).toBeVisible();
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link", { name: "Get Involved" }).click();
    await expect(page).toHaveURL(/\/get-involved\/$/);
    await expect(page.locator("main h1:visible")).toBeVisible();
    await page.getByRole("button", { name: "Open menu" }).click();
    const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(navigation.getByRole("link", { name: "Get Involved", exact: true })).toHaveCount(1);
  });
});

test("cookie choices are unobtrusive, remembered and can be changed", async ({ page }) => {
  await page.goto("/");

  const banner = page.locator("[data-cookie-banner]");
  await expect(banner).toBeVisible();
  await page.getByRole("button", { name: "Reject analytics cookies" }).click();
  await expect(banner).toBeHidden();
  await expect(page.locator("[data-google-analytics]")).toHaveCount(0);

  await page.reload();
  await expect(banner).toBeHidden();

  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy & cookies", exact: true }).click();
  await page.getByRole("button", { name: "Cookie preferences", exact: true }).click();
  await expect(banner).toBeVisible();
  await page.getByRole("button", { name: "Allow analytics cookies" }).click();
  await expect(banner).toBeHidden();
  await expect(page.locator("[data-google-analytics]")).toHaveCount(1);
});

test.describe("mobile navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the Gallery link opens the gallery and marks it current", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const link = page.locator("[data-mobile-menu]").getByRole("link", { name: "Gallery" });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/gallery\/$/);
    await expect(page.getByRole("heading", { name: "Photo gallery" })).toBeVisible();
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.locator("[data-mobile-menu]").getByRole("link", { name: "Gallery" })).toHaveAttribute("aria-current", "page");
  });

  for (const width of [320, 360, 390, 430]) {
    test(`Instagram and Donate fit without scrolling at ${width}px wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 667 });
      await page.goto("/get-involved/");
      await page.getByRole("button", { name: "Open menu" }).click();
      const panel = page.locator(".mobile-menu-panel");
      await expect(panel).toHaveJSProperty("scrollTop", 0);
      // 11 Dec 2026 (Nick): Contact Us and Facebook leave the drawer; the gold
      // Donate pill is now the last action and must fit a 667px phone.
      const donate = await panel.getByRole("link", { name: /Donate via JustGiving/ }).boundingBox();
      expect(donate).not.toBeNull();
      expect(donate!.y + donate!.height).toBeLessThanOrEqual(667 - 16);
      const layout = await panel.evaluate((element) => ({
        overflow: element.scrollWidth - element.clientWidth,
        targets: [...element.querySelectorAll("nav a, button")].filter(target => target.getClientRects().length).map((target) => target.getBoundingClientRect().height),
      }));
      expect(layout.overflow).toBeLessThanOrEqual(0);
      for (const height of layout.targets) expect(height).toBeGreaterThanOrEqual(44);
      const logo = await panel.locator(".mobile-menu-logo").boundingBox();
      const controls = await panel.locator(".mobile-menu-controls").boundingBox();
      expect(logo!.width).toBe(width <= 360 ? 80 : 84);
      expect(Math.max(controls!.x - logo!.x - logo!.width, logo!.y - controls!.y - controls!.height)).toBeGreaterThanOrEqual(4);
    });
  }

  for (const [width, height] of [[390, 844], [320, 568], [320, 480]] as const) {
    for (const scale of [100, 200]) {
      for (const colorScheme of ["light", "dark"] as const) {
        test(`no-scroll drawer at ${width}×${height}, ${scale}% text, ${colorScheme}`, async ({ page }) => {
          await page.setViewportSize({ width, height });
          await page.emulateMedia({ colorScheme });
          await page.goto("/");
          await page.addStyleTag({ content: `html { font-size: ${scale}% !important; }` });
          const opener = page.getByRole("button", { name: "Open menu" });
          const panel = page.locator("[data-drawer-panel]");
          const closer = panel.getByRole("button", { name: "Close menu" });
          const pager = panel.locator("[data-drawer-pager]");
          const previous = pager.getByRole("button", { name: "Previous" });
          const next = pager.getByRole("button", { name: "Next" });
          const rows = panel.locator("[data-drawer-row]:visible");
          const expected = ["/", "/newsletter/", "/whats-on/", "/gallery/", "/fundraising/", "/get-involved/", "/uniform/", "/committee/", "/about/", "https://www.instagram.com/thefriendsofashley/", "https://www.justgiving.com/charity/Friends-of-Ashley"];
          const seen: string[] = [];
          await page.evaluate(() => window.scrollTo(0, 120));
          const originalScroll = await page.evaluate(() => window.scrollY);
          await opener.click();
          await expect(closer).toBeFocused();
          await expect(panel.getByRole("button", { name: "Night mode" })).toBeInViewport({ ratio: 1 });
          await panel.evaluate(async (element) => {
            await document.fonts.ready;
            await Promise.all(element.getAnimations().map(animation => animation.finished));
          });
          await page.mouse.move(width - 16, Math.floor(height / 2));
          await page.mouse.wheel(0, 500);
          const paginated = await pager.isVisible();
          if (width === 390) expect(paginated).toBe(false);
          for (let step = 1; step <= expected.length; step++) {
            const layout = await panel.evaluate(element => {
              const frame = element.getBoundingClientRect();
              const targets = [...element.querySelectorAll("a,button")].filter(node => node.getClientRects().length);
              return {
                spill: targets.filter(node => {
                  const rect = node.getBoundingClientRect();
                  return rect.width < 43.95 || rect.height < 43.95 || rect.left < frame.left - .05 || rect.right > frame.right + .05 || rect.top < frame.top - .05 || rect.bottom > frame.bottom + .05 || node.scrollWidth > node.clientWidth + 1;
                }).map(node => node.getAttribute("aria-label") || node.textContent),
                dx: element.scrollWidth - element.clientWidth,
                dy: element.scrollHeight - element.clientHeight,
                scroll: window.scrollY,
              };
            });
            expect(layout).toEqual({ spill: [], dx: 0, dy: 0, scroll: originalScroll });
            seen.push(...await rows.evaluateAll(links => links.map(link => link.getAttribute("href")!)));
            if (paginated) await expect(pager.getByText(new RegExp(`^${step} of `))).toBeVisible();
            if (!paginated || await next.isDisabled()) break;
            await next.focus();
            await next.press("Enter");
            await expect(rows.first()).toBeFocused();
          }
          expect(seen).toEqual(expected);
          const donate = panel.getByRole("link", { name: /Donate via JustGiving/ });
          await expect(donate).toBeInViewport({ ratio: 1 });
          if (scale === 200) await expect(donate.locator(".mobile-menu-action__full")).toBeHidden();
          if (paginated) {
            await previous.focus();
            await previous.press("Enter");
            await expect(rows.first()).toBeFocused();
            await page.setViewportSize({ width: 390, height: 844 });
            await expect(pager).toBeHidden();
            await expect(rows).toHaveCount(expected.length);
          }
          await page.keyboard.press("Escape");
          await expect(opener).toBeFocused();
          await opener.click();
          await panel.getByRole("link", { name: "What's On", exact: true }).click();
          await expect(page).toHaveURL(/\/whats-on\/$/);
          await page.goBack();
          await expect(closer).toBeHidden();
        });
      }
    }
  }

  test("extremely short windows show a readable notice and recover when made taller", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 220 });
    await page.goto("/");
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const opener = page.getByRole("button", { name: "Open menu" });
    const menu = page.locator("[data-mobile-menu]");
    const notice = page.locator("[data-menu-status]");
    await opener.click();
    await expect(notice).toHaveText("Try a taller window.");
    await expect(notice).toBeInViewport({ ratio: 1 });
    await expect(menu).toBeHidden();
    await expect(opener).toHaveAttribute("aria-expanded", "false");
    await expect(opener).toBeFocused();
    await page.setViewportSize({ width: 320, height: 480 });
    await opener.click();
    await expect(notice).toBeHidden();
    await expect(menu.getByRole("button", { name: "Close menu" })).toBeFocused();
  });

  for (const [width, height, scale, size, top] of [[320, 568, 100, 80, 54], [375, 667, 100, 84, 22], [390, 844, 100, 84, 22], [375, 667, 140, 84, null], [320, 568, 200, 112, 60]] as const) {
    test(`drawer badge stays centred and clear of controls at ${width}px / ${scale}%`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/newsletter/");
      await page.addStyleTag({ content: `html { font-size: ${scale}% !important; }` });
      const trigger = page.getByRole("button", { name: "Open menu" });
      await trigger.click();
      const panel = page.locator(".mobile-menu-panel");
      const logo = panel.locator(".mobile-menu-logo");
      await expect(logo).toHaveCSS("width", `${size}px`);
      const [a, c, p] = await Promise.all([logo.boundingBox(), panel.locator(".mobile-menu-controls").boundingBox(), panel.boundingBox()]);
      expect(a!.x + a!.width / 2).toBeCloseTo(p!.x + p!.width / 2, 1);
      expect(Math.max(c!.x - a!.x - a!.width, a!.y - c!.y - c!.height)).toBeGreaterThanOrEqual(3.9);
      if (top !== null) expect(a!.y).toBeCloseTo(top, 0);
      await expect(panel.locator(".mobile-menu-home")).toHaveAttribute("href", "/");
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
    });
  }

  for (const [width, height] of [[375, 812], [390, 844]] as const) {
    test(`the drawer keeps air between the badge and the site name at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/newsletter/");
      await page.getByRole("button", { name: "Open menu" }).click();
      const panel = page.locator(".mobile-menu-panel");
      const logo = panel.locator(".mobile-menu-logo");
      const name = panel.locator(".mobile-menu-name strong");
      const head = panel.locator(".mobile-menu-head");
      const [logoBox, nameBox, headBox] = await Promise.all([logo.boundingBox(), name.boundingBox(), head.boundingBox()]);
      // 30 Dec 2026: the name sat 2px under the badge, which read as jammed
      // against the logo. It is 12px now, with 7px below it to the divider.
      const above = nameBox!.y - (logoBox!.y + logoBox!.height);
      const below = headBox!.y + headBox!.height - (nameBox!.y + nameBox!.height);
      expect(above).toBeGreaterThanOrEqual(10);
      expect(above).toBeCloseTo(12, 0);
      expect(below).toBeCloseTo(7, 0);
    });
  }

  test("opens with accessible state and closes by button, Escape and backdrop", async ({ page }) => {
    await page.goto("/");

    const openButton = page.getByRole("button", { name: "Open menu" });
    const closeButton = page.getByRole("button", { name: "Close menu" });
    const menu = page.locator("[data-mobile-menu]");

    await openButton.click();
    await expect(openButton).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toHaveAttribute("aria-hidden", "false");
    await expect(closeButton).toBeVisible();
    await expect(closeButton).toBeEnabled();

    await closeButton.click();
    await expect(openButton).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toHaveAttribute("aria-hidden", "true");
    await expect(openButton).toBeFocused();

    await openButton.click();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("aria-hidden", "true");
    await expect(openButton).toBeFocused();

    await openButton.click();
    await menu.click({ position: { x: 10, y: 400 } });
    await expect(menu).toHaveAttribute("aria-hidden", "true");
    await expect(openButton).toBeFocused();
  });

  test("exposes the task routes and closes after following a link", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();

    const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(navigation.getByRole("link"))
      // Nick, 10-11 Dec 2026: Get Involved returns, Committee and About join;
      // Minutes and Reps Hub stay out, and Contact Us leaves the drawer for
      // the Instagram and Donate pills below the list.
      // Nick, 15 Dec 2026: Gallery joins after What's On.
      .toHaveText(["Home", "Newsletter", "What's On", "Gallery", "Fundraising", "Get Involved", "Uniform", "Committee", "About the FOA"]);
    await expect(navigation.locator(".mobile-menu-arrow")).toHaveCount(9);
    for (const arrow of await navigation.locator(".mobile-menu-arrow").all()) {
      await expect(arrow).toHaveAttribute("aria-hidden", "true");
    }
    const typography = await navigation.evaluate((element) => {
      const main = getComputedStyle(element.querySelector("a")!);
      return { mainSize: main.fontSize, mainFont: main.fontFamily };
    });
    expect(typography.mainSize).toBe("22px");
    // 11 Dec 2026: larger badge approved in the separate drawer-header design.
    await expect(page.locator(".mobile-menu-logo")).toHaveCSS("width", "84px");

    await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Uniform" }).click();
    await expect(page).toHaveURL(/\/uniform\/$/);
    await expect(page.locator("[data-mobile-menu]")).toHaveAttribute("aria-hidden", "true");

    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("link", { name: "Uniform" }))
      .toHaveAttribute("aria-current", "page");

    await page.getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("link", { name: "Fundraising" }).click();
    await expect(page).toHaveURL(/\/fundraising\/$/);
    await expect(page.locator("[data-mobile-menu]")).toHaveAttribute("aria-hidden", "true");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("link", { name: "Fundraising" }))
      .toHaveAttribute("aria-current", "page");
  });
});
