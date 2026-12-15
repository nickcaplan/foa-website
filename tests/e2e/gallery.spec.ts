import { expect, test } from "@playwright/test";

const open = async (page: import("@playwright/test").Page, width = 390) => {
  await page.setViewportSize({ width, height: 850 });
  await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await page.goto("/gallery/");
};

test("gallery defaults to all photos, filters by event and keeps the count", async ({ page }) => {
  await open(page);
  await expect(page.locator("[data-gallery-heading]")).toHaveText("All photos");
  await expect(page.locator("[data-gallery-count]")).toHaveText("8 photos");
  await page.getByRole("button", { name: "Grotto" }).click();
  await expect(page.locator("[data-gallery-heading]")).toHaveText("Grotto");
  await expect(page.locator("[data-gallery-count]")).toHaveText("2 photos");
  await expect(page.locator(".gallery-grid > li:visible")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Grotto" })).toHaveAttribute("aria-pressed", "true");
});

test("selecting an album does not move or resize filters at either width", async ({ page }) => {
  await open(page);
  const filters = page.getByRole("group", { name: "Filter photos by event" });
  const geometry = () => filters.getByRole("button").evaluateAll((buttons) => buttons.map((button) => {
    const { x, y, width, height } = button.getBoundingClientRect();
    return { x, y, width, height };
  }));
  await page.evaluate(() => document.fonts.ready);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await filters.getByRole("button", { name: "All photos" }).click();
    const initial = await geometry();
    for (const name of ["Christmas Fayre", "Grotto", "All photos"]) {
      const button = filters.getByRole("button", { name });
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      expect(await geometry()).toEqual(initial);
    }
  }
});

test("a tile opens its exact position in the filtered set, with arrows, keyboard, swipe and focus return", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Grotto" }).click();
  const second = page.locator(".gallery-grid > li:visible a").nth(1);
  await second.click();
  const viewer = page.locator("[data-viewer]");
  await expect(viewer).toBeVisible();
  await expect(page.locator("[data-viewer-count]")).toHaveText("2 of 2");
  await expect(page.locator("[data-viewer-title]")).toHaveText("Santa at the Grotto");
  await expect(page.locator("[data-viewer-album]")).toHaveText("Grotto");
  await expect(page.locator("[data-next]")).toBeDisabled();
  const arrow = await page.locator("[data-prev]").boundingBox();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("[data-viewer-count]")).toHaveText("1 of 2");
  expect(await page.locator("[data-prev]").boundingBox()).toEqual(arrow); // controls do not move
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("[data-viewer-count]")).toHaveText("2 of 2");

  const stage = await page.locator("[data-stage]").boundingBox();
  const y = stage!.y + stage!.height / 2;
  const drag = async (from: number, to: number) => {
    await page.mouse.move(from, y);
    await page.mouse.down();
    await page.mouse.move(to, y, { steps: 6 });
    await page.mouse.up();
  };
  await drag(stage!.x + 80, stage!.x + stage!.width - 40); // rightward drag shows previous
  await expect(page.locator("[data-viewer-count]")).toHaveText("1 of 2");
  await drag(stage!.x + stage!.width - 40, stage!.x + 80); // leftward drag shows next
  await expect(page.locator("[data-viewer-count]")).toHaveText("2 of 2");

  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(second).toBeFocused();
  await expect(page.locator("[data-gallery-heading]")).toHaveText("Grotto"); // filter kept
});

test("the opened photo is shown whole, not cropped", async ({ page }) => {
  await open(page);
  await page.locator(".gallery-grid a").first().click();
  const image = page.locator("[data-viewer-image]");
  await expect(image).toBeVisible();
  const fit = await image.evaluate((img: HTMLImageElement) => {
    const box = img.getBoundingClientRect();
    return { objectFit: getComputedStyle(img).objectFit, ratio: box.width / box.height, natural: img.naturalWidth / img.naturalHeight };
  });
  expect(fit.objectFit).toBe("contain");
  expect(Math.abs(fit.ratio - fit.natural)).toBeLessThan(0.02);
});

test("layout: one column on phones, two from 600px, three on desktop, and no overflow at 320px at 200% text", async ({ page }) => {
  await open(page, 390);
  const columns = () => page.locator(".gallery-grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  expect(await columns()).toBe(1);
  await page.setViewportSize({ width: 620, height: 900 });
  expect(await columns()).toBe(2);
  await page.setViewportSize({ width: 1280, height: 900 });
  expect(await columns()).toBe(3);
  const card = () => page.locator(".gallery-tile:visible").first().boundingBox();
  const allCard = await card();
  await page.getByRole("button", { name: "Christmas Fayre" }).click();
  const filteredCard = await card();
  expect(filteredCard?.width).toEqual(allCard?.width);
  // A four-photo collection still gets the balanced two-column desktop rule.
  await page.locator(".gallery-grid").evaluate((grid) => grid.classList.add("gallery-grid--four"));
  expect(await columns()).toBe(2);
  await page.locator(".gallery-grid").evaluate((grid) => grid.classList.remove("gallery-grid--four"));
  await page.getByRole("button", { name: "All photos" }).click();
  await page.setViewportSize({ width: 320, height: 800 });
  await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%", "important"));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  // The viewer controls stay on screen at 200% text, even with a long photo title.
  await page.evaluate(() => { document.querySelector<HTMLElement>(".gallery-tile")!.dataset.title = "A very long title for the Grotto photograph taken at the Christmas Fayre"; });
  await page.locator(".gallery-tile").first().click();
  // The photo is not squeezed out by a long title (poll: the image may still be loading on a slow runner).
  await expect.poll(async () => (await page.locator("[data-viewer-image]").boundingBox())?.height ?? 0).toBeGreaterThan(150);
  await page.evaluate(() => { document.querySelector("[data-viewer-count]")!.textContent = "12 of 24"; });
  await page.locator("[data-next]").scrollIntoViewIfNeeded();
  const [prevBox, countBox, nextBox] = await Promise.all(["[data-prev]", "[data-viewer-count]", "[data-next]"].map(async (selector) => (await page.locator(selector).boundingBox())!));
  const apart = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x + a.width + 4 <= b.x || b.x + b.width + 4 <= a.x || a.y + a.height + 4 <= b.y || b.y + b.height + 4 <= a.y;
  expect(apart(prevBox, countBox), "counter clear of previous arrow").toBe(true);
  expect(apart(countBox, nextBox), "counter clear of next arrow").toBe(true);
  expect(countBox.x).toBeGreaterThanOrEqual(0);
  expect(countBox.x + countBox.width).toBeLessThanOrEqual(320);
  // Close lives in its own top row: scrolled content never passes behind it.
  const closeBox = (await page.locator("[data-close]").boundingBox())!;
  const scrollTop = (await page.locator(".gallery-viewer__scroll").boundingBox())!.y;
  expect(closeBox.y + closeBox.height).toBeLessThanOrEqual(scrollTop);
  await page.locator("[data-viewer-title]").scrollIntoViewIfNeeded();
  expect((await page.locator("[data-viewer-title]").boundingBox())!.y).toBeGreaterThanOrEqual(scrollTop);
  for (const control of ["[data-close]", "[data-prev]", "[data-next]"]) {
    await page.locator(control).scrollIntoViewIfNeeded();
    const box = (await page.locator(control).boundingBox())!;
    expect(box.x, control).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, control).toBeLessThanOrEqual(320);
    expect(box.y + box.height, control).toBeLessThanOrEqual(800);
  }
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("every photo is listed and links to its full image, with no dead filter buttons", async ({ page }) => {
    await page.goto("/gallery/");
    await expect(page.locator(".gallery-grid > li:visible")).toHaveCount(8);
    await expect(page.locator(".gallery-filters")).toBeHidden();
    expect(await page.locator(".gallery-tile").first().getAttribute("href")).toBe("/events/grotto-group-960.webp");
  });
});

test("the skip link is the first Tab stop, fully visible with focus, and gone once used", async ({ page }) => {
  await open(page, 320);
  await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%", "important"));
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  const box = (await skip.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  // The focus ring (3px line + 3px offset) must fit on screen too.
  expect(box.x - 6).toBeGreaterThanOrEqual(0);
  expect(box.y - 6).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width + 6).toBeLessThanOrEqual(320);
  await page.keyboard.press("Enter");
  await expect(skip).not.toBeFocused();
  await expect(skip).not.toBeInViewport();
});

test("the viewer names its album for assistive technology and Escape returns to the same filter and tile", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Christmas Fayre" }).click();
  const tile = page.locator(".gallery-grid > li:visible a").first();
  await tile.click();
  await expect(page.getByRole("dialog", { name: "Photo viewer, Christmas Fayre album" })).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("img", { name: "Wardrobe doors beneath a Welcome to Narnia banner, framed by decorated gates." })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tile).toBeFocused();
  await expect(page.getByRole("button", { name: "Christmas Fayre" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".gallery-grid > li:visible")).toHaveCount(6);
});

test("at normal phone size the counter sits between the arrows without touching them", async ({ page }) => {
  await open(page);
  await page.locator(".gallery-tile").first().click();
  await page.evaluate(() => { document.querySelector("[data-viewer-count]")!.textContent = "12 of 24"; });
  const [prev, count, next] = await Promise.all(["[data-prev]", "[data-viewer-count]", "[data-next]"].map(async (selector) => (await page.locator(selector).boundingBox())!));
  expect(count.x).toBeGreaterThan(prev.x + prev.width + 4);
  expect(count.x + count.width).toBeLessThan(next.x - 4);
  expect(Math.abs(count.y + count.height / 2 - (prev.y + prev.height / 2))).toBeLessThan(8); // same row as the arrows
});
