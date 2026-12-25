import { expect, test, type Locator, type Page } from "@playwright/test";

const storageKey = "foa-cookie-preferences";
const measurementId = "G-V2X8ZMQ5XZ";

// Never contact Google from tests: every analytics request is stubbed and recorded.
const trackAnalyticsRequests = async (page: Page) => {
  const requests: string[] = [];
  await page.route(/(googletagmanager|google-analytics|analytics\.google)\.com/, (route) => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: "application/javascript", body: "" });
  });
  return requests;
};

const storedPreference = (page: Page) =>
  page.evaluate((key) => window.localStorage.getItem(key), storageKey);

const dataLayer = (page: Page) =>
  page.evaluate(() => (((window as any).dataLayer ?? []) as ArrayLike<unknown>[]).map((entry) => Array.from(entry)));

test.describe("Analytics consent", () => {
  for (const width of [390, 768]) {
    test(`the menu stays usable with unanswered consent at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const requests = await trackAnalyticsRequests(page);
      await page.goto("/");
      const banner = page.locator("[data-cookie-banner]");
      await expect(banner).toBeVisible();

      await page.getByRole("button", { name: "Open menu" }).click();
      await expect(page.getByRole("button", { name: "Close menu" })).toBeFocused();
      await expect(banner).toBeHidden();
      expect(await storedPreference(page)).toBeNull();

      await page.keyboard.press("Escape");
      await expect(banner).toBeVisible();
      await page.getByRole("button", { name: "Open menu" }).click();
      await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Uniform" }).click();
      await expect(page).toHaveURL(/\/uniform\/$/);
      await expect(banner).toBeVisible();
      expect(await storedPreference(page)).toBeNull();
      expect(requests).toEqual([]);
    });
  }

  test("enlarged text stays inside the viewport with the menu closed and open", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await trackAnalyticsRequests(page);
    await page.goto("/");
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await overflow()).toBeLessThanOrEqual(0);
    expect(await page.locator(".cookie-banner, .cookie-banner-actions .button").evaluateAll((elements) =>
      elements.every((element) => {
        const { left, right } = element.getBoundingClientRect();
        return left >= 0 && right <= window.innerWidth && element.scrollWidth <= element.clientWidth;
      }),
    )).toBe(true);

    const banner = page.locator("[data-cookie-banner]");
    const menuButton = page.getByRole("button", { name: "Open menu" });
    const bannerBounds = await banner.boundingBox();
    const menuBounds = await menuButton.boundingBox();
    expect(bannerBounds!.y, "The consent prompt must leave the menu button unobstructed").toBeGreaterThanOrEqual(menuBounds!.y + menuBounds!.height);

    await menuButton.click();
    expect(await overflow()).toBeLessThanOrEqual(0);
    expect(await page.locator(".mobile-menu-panel").evaluate((panel) => panel.scrollWidth - panel.clientWidth)).toBeLessThanOrEqual(0);
    await page.keyboard.press("Escape");
    await expect(banner).toBeVisible();
    // Playwright scrolls the prompt to its action: consent remains usable at 200%.
    await page.getByRole("button", { name: "Reject analytics cookies" }).click();
    await expect(banner).toBeHidden();
    expect(await storedPreference(page)).toBe("essential");
    await menuButton.click();
    await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Uniform" }).click();
    await expect(page).toHaveURL(/\/uniform\/$/);
  });

  test("loads nothing from Google before a choice is made", async ({ page }) => {
    const requests = await trackAnalyticsRequests(page);
    await page.goto("/");

    await expect(page.locator("[data-cookie-banner]")).toBeVisible();
    await page.waitForLoadState("networkidle");

    await expect(page.locator("[data-google-analytics]")).toHaveCount(0);
    expect(requests).toEqual([]);
    expect(await storedPreference(page)).toBeNull();
  });

  test("rejecting stores the choice, loads nothing and is remembered across pages", async ({ page }) => {
    const requests = await trackAnalyticsRequests(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Reject analytics cookies" }).click();

    await expect(page.locator("[data-cookie-banner]")).toBeHidden();
    expect(await storedPreference(page)).toBe("essential");

    await page.goto("/whats-on/");
    await expect(page.locator("[data-cookie-banner]")).toBeHidden();
    await page.waitForLoadState("networkidle");
    await expect(page.locator("[data-google-analytics]")).toHaveCount(0);
    expect(requests).toEqual([]);
  });

  test("allowing loads Google Analytics for the configured property and is remembered", async ({ page }) => {
    const requests = await trackAnalyticsRequests(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Allow analytics cookies" }).click();

    await expect(page.locator("[data-cookie-banner]")).toBeHidden();
    expect(await storedPreference(page)).toBe("analytics");
    await expect(page.locator("[data-google-analytics]")).toHaveCount(1);
    await expect.poll(() => requests.length).toBeGreaterThan(0);
    expect(requests[0]).toContain(`googletagmanager.com/gtag/js?id=${measurementId}`);
    await expect.poll(async () =>
      (await dataLayer(page)).some(([command, id]) => command === "config" && id === measurementId)
    ).toBe(true);

    await page.goto("/whats-on/");
    await expect(page.locator("[data-cookie-banner]")).toBeHidden();
    await expect(page.locator("[data-google-analytics]")).toHaveCount(1);
  });

  test("withdrawing consent denies analytics storage and removes Analytics cookies only", async ({ page }) => {
    await trackAnalyticsRequests(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Allow analytics cookies" }).click();
    await expect(page.locator("[data-google-analytics]")).toHaveCount(1);

    await page.evaluate((id) => {
      document.cookie = "_ga=GA1.1.123.456; path=/";
      document.cookie = `_ga_${id.replace("G-", "")}=GS1.1.123; path=/`;
      document.cookie = "unrelated=keep; path=/";
    }, measurementId);

    await page.getByRole("contentinfo").getByRole("link", { name: "Privacy & cookies", exact: true }).click();
    await page.getByRole("button", { name: "Cookie preferences", exact: true }).click();
    await expect(page.locator("[data-cookie-banner]")).toBeVisible();
    await page.getByRole("button", { name: "Reject analytics cookies" }).click();

    const cookies = await page.evaluate(() => document.cookie);
    expect(cookies).not.toContain("_ga");
    expect(cookies).toContain("unrelated=keep");
    expect(await storedPreference(page)).toBe("essential");
    const layer = await dataLayer(page);
    expect(layer.some(([command, action, detail]) =>
      command === "consent" && action === "update" && (detail as any)?.analytics_storage === "denied"
    )).toBe(true);
  });

  test("a previously stored allow choice reloads analytics without asking again", async ({ page }) => {
    const requests = await trackAnalyticsRequests(page);
    await page.addInitScript((key) => window.localStorage.setItem(key, "analytics"), storageKey);
    await page.goto("/");

    await expect(page.locator("[data-cookie-banner]")).toBeHidden();
    await expect(page.locator("[data-google-analytics]")).toHaveCount(1);
    await expect.poll(() => requests.length).toBeGreaterThan(0);
  });

  test("the banner choices are reachable by keyboard", async ({ page }) => {
    await trackAnalyticsRequests(page);
    await page.goto("/");

    await page.getByRole("button", { name: "Reject analytics cookies" }).focus();
    await page.keyboard.press("Enter");

    await expect(page.locator("[data-cookie-banner]")).toBeHidden();
    expect(await storedPreference(page)).toBe("essential");
  });

  test("the site stays usable when browser storage is blocked", async ({ page }) => {
    const requests = await trackAnalyticsRequests(page);
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() { throw new DOMException("blocked", "SecurityError"); },
      });
    });
    await page.goto("/");

    await expect(page.locator("[data-cookie-banner]")).toBeVisible();
    await page.getByRole("button", { name: "Reject analytics cookies" }).click();

    await expect(page.locator("[data-cookie-banner]")).toBeHidden();
    await page.waitForLoadState("networkidle");
    expect(requests).toEqual([]);
  });
});

for (const [width, scale, theme] of [[320, 200, 'day'], [320, 200, 'night'], [390, 100, 'night'], [460, 100, 'day'], [480, 100, 'day'], [480, 100, 'night'], [480, 200, 'day'], [480, 200, 'night'], [1000, 200, 'day'], [1000, 200, 'night'], [1280, 100, 'night'], [1440, 100, 'day']] as const) {
  test(`analytics choice icons stay contained and equal at ${width}px/${scale}% in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width < 640 ? 844 : 900 });
    await page.addInitScript((value) => localStorage.setItem('foa-theme', value), theme);
    await page.goto('/');
    await page.evaluate(async (size) => {
      document.documentElement.style.fontSize = `${size}%`;
      await document.fonts.ready;
    }, scale);
    const allow = page.getByRole('button', { name: 'Allow analytics cookies', exact: true });
    const reject = page.getByRole('button', { name: 'Reject analytics cookies', exact: true });
    await expect(allow).toBeVisible();
    await expect(reject).toBeVisible();
    const styles = async (button: Locator) => {
      await expect(button.locator('svg[aria-hidden="true"]')).toHaveCount(1);
      return button.evaluate((element) => {
        const b = element.getBoundingClientRect();
        const svg = element.querySelector('svg')!.getBoundingClientRect();
        const tail = element.querySelector('.consent-cta-tail')!.getBoundingClientRect();
        const style = getComputedStyle(element);
        const words = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const lines = new Set<number>();
        for (let node = words.nextNode(); node; node = words.nextNode()) {
          if (!node.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const rect of range.getClientRects()) if (rect.width) lines.add(Math.round(rect.top));
        }
        // Measure the previous unadorned label using this browser's loaded font,
        // the same column width and the former .85rem inline padding. The two
        // environments can legitimately disagree about whether Reject needs a second line.
        const baseline = element.cloneNode(false) as HTMLElement;
        baseline.textContent = element.textContent!.trim();
        baseline.removeAttribute('data-cookie-choice');
        Object.assign(baseline.style, {position:'absolute',visibility:'hidden',boxSizing:'border-box',width:`${b.width}px`,paddingInline:'.85rem'});
        const baselineRange = document.createRange();
        element.parentElement!.append(baseline);
        baselineRange.selectNodeContents(baseline);
        const baselineLines = new Set([...baselineRange.getClientRects()].filter(rect => rect.width).map(rect => Math.round(rect.top))).size;
        baseline.remove();
        return {
          lines: lines.size,
          baselineLines,
          contained: svg.left >= tail.left && tail.left >= b.left && svg.right <= b.right && svg.top >= b.top && svg.bottom <= b.bottom,
          onScreen: b.left >= 0 && b.right <= innerWidth,
          size: [b.width, b.height],
          palette: [style.backgroundColor, style.color, style.borderColor, style.fontWeight],
        };
      });
    };
    const first = await styles(allow);
    const second = await styles(reject);
    expect(first.contained && second.contained && first.onScreen && second.onScreen).toBe(true);
    expect(first.size).toEqual(second.size);
    expect(first.palette).toEqual(second.palette);
    if (width === 480 && scale === 200) {
      for (const button of [first, second]) {
        expect(button.baselineLines).toBeGreaterThanOrEqual(1);
        expect(button.lines).toBeGreaterThanOrEqual(1);
        expect(button.lines).toBeLessThanOrEqual(button.baselineLines);
      }
    }
    if (width === 460 || (width === 480 && scale === 100) || width === 1000) {
      expect([first.lines, second.lines]).toEqual([1, 1]);
      // Preserve the target height of the one-line pair at the same text size.
      expect(first.size[1]).toBeCloseTo(2.65 * 16 * (scale / 100), 0);
    }
  });
}
