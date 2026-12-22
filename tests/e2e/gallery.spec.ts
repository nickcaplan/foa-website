import { expect, test } from "@playwright/test";

const open = async (page: import("@playwright/test").Page, width = 390) => {
  await page.setViewportSize({ width, height: 850 });
  await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
  await page.goto("/gallery/");
};

test("gallery defaults to all photos, filters by event and keeps the count", async ({ page }) => {
  await open(page);
  await expect(page.locator("[data-gallery-heading]")).toHaveText("All photos");
  await expect(page.locator("[data-gallery-count]")).toHaveText("13 photos");
  await page.getByRole("button", { name: "Grotto" }).click();
  await expect(page.locator("[data-gallery-heading]")).toHaveText("Grotto");
  await expect(page.locator("[data-gallery-count]")).toHaveText("2 photos");
  await expect(page.locator(".gallery-grid > li:visible")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Grotto" })).toHaveAttribute("aria-pressed", "true");
});

test("gallery shares the newsletter phone masthead and keeps compact-looking filters tappable", async ({ page }) => {
  await open(page, 390);
  await page.evaluate(() => document.fonts.ready);
  const masthead = () => page.locator(".view-hero").evaluate((hero) => {
    const crest = hero.querySelector(".page-logo-home")!.getBoundingClientRect();
    const copy = hero.querySelector(".mobile-page-heading-copy")!.getBoundingClientRect();
    const heading = hero.querySelector("h1")!;
    const r = hero.getBoundingClientRect();
    return [r.y, r.height, crest.x, crest.y, crest.width, copy.x, copy.y, getComputedStyle(heading).fontSize];
  });
  const galleryMasthead = await masthead();
  await expect(page.locator(".view-hero .eyebrow")).toHaveText("The Friends of Ashley");
  const sizes = () => page.locator(".gallery-filter").evaluateAll((buttons) => buttons.map((button) => {
    const hit = button.getBoundingClientRect();
    const pill = button.querySelector("span")!.getBoundingClientRect();
    return { hitHeight: hit.height, hitWidth: hit.width, right: hit.right, pillHeight: pill.height };
  }));
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    const rows = await sizes();
    expect(rows).toHaveLength(4);
    for (const row of rows) {
      expect(row.hitHeight).toBeGreaterThanOrEqual(50);
      expect(row.hitWidth).toBeGreaterThanOrEqual(50);
      expect(row.pillHeight).toBeLessThanOrEqual(34);
      expect(row.right).toBeLessThanOrEqual(width - 16);
    }
    if (width === 1440) expect(new Set(rows.map(row => row.hitWidth)).size).toBe(1);
  }
  await page.setViewportSize({ width: 390, height: 850 });
  for (const name of ["Grotto", "All photos"]) {
    const button = page.getByRole("button", { name });
    await button.focus();
    await page.keyboard.press("Space");
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
  await page.goto("/newsletter/");
  await page.evaluate(() => document.fonts.ready);
  expect(await masthead()).toEqual(galleryMasthead);
});

test("desktop explains the slideshow above the grid; phones keep the compact layout", async ({ page }) => {
  await open(page, 390);
  const hint = page.getByText("Select a photo to view the slideshow.", { exact: true });
  await expect(hint).toBeHidden();
  await page.setViewportSize({ width: 1024, height: 850 });
  await expect(hint).toBeVisible();
  const tile = page.locator(".gallery-tile").first();
  const h = await hint.boundingBox();
  const t = await tile.boundingBox();
  expect(h!.y + h!.height).toBeLessThan(t!.y);
  expect(h!.x).toBe(t!.x);
  await tile.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Photo viewer" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tile).toBeFocused();
  await page.setViewportSize({ width: 390, height: 850 });
  await expect(hint).toBeHidden();
});

test.describe("without scripting", () => {
  test.use({ javaScriptEnabled: false });
  test("desktop does not advertise the slideshow if the viewer is unavailable", async ({ page }) => {
    await open(page, 1440);
    await expect(page.getByText("Select a photo to view the slideshow.", { exact: true })).toBeHidden();
    await expect(page.locator(".gallery-tile").first()).toHaveAttribute("href", /\.webp$/);
  });
});

test("the Quiz Night filter shows five separate photos", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Quiz Night" }).click();
  await expect(page.locator("[data-gallery-count]")).toHaveText("5 photos");
  const visible = page.locator(".gallery-tile:visible");
  await expect(visible).toHaveCount(5);
  expect(await visible.evaluateAll(tiles => tiles.map(t => t.getAttribute("href")))).toEqual([
    "/events/quiz-night-hosts-720.webp", "/events/quiz-night-table-720.webp", "/events/quiz-night-tables-720.webp",
    "/events/quiz-night-teams-720.webp", "/events/quiz-night-hall-720.webp",
  ]);
  await visible.last().click();
  await expect(page.locator("[data-viewer-count]")).toHaveText("5 of 5");
  await expect(page.locator("[data-next]")).toBeDisabled();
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
  await expect(page.locator("[data-viewer-album]")).toHaveText("Grotto");
  // Captions were removed by request: only the album tag remains, on tiles and in the viewer.
  await expect(page.locator("[data-viewer-title]")).toHaveCount(0);
  await expect(page.locator(".gallery-tile__title")).toHaveCount(0);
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

test("modified tile activation preserves the full-image link, without opening the viewer", async ({ page }) => {
  await open(page, 1440);
  const tile = page.locator(".gallery-tile").first();
  const href = await tile.getAttribute("href");
  const [photo] = await Promise.all([
    page.context().waitForEvent("page", { timeout: 5000 }),
    tile.click({ modifiers: ["ControlOrMeta"] }),
  ]);
  await expect(photo).toHaveURL(new RegExp(`${href}$`));
  await photo.close();
  await expect(page.locator("[data-viewer]")).toBeHidden();
  // Meta, Shift and Alt have OS-specific default actions. Check that the
  // delegated handler leaves them unconsumed, without triggering downloads.
  const unconsumed = await tile.evaluate((link) => ["metaKey", "shiftKey", "altKey"].map((modifier) => {
    let leftNative = false;
    const record = (event: Event) => { leftNative = !event.defaultPrevented; event.preventDefault(); };
    document.addEventListener("click", record, { once: true });
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, [modifier]: true }));
    return leftNative;
  }));
  expect(unconsumed).toEqual([true, true, true]);
  await tile.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-viewer]")).toBeVisible();
});

for (const [width, zoom, expectedSize] of [[320, 200, 23], [390, 100, 15], [1440, 100, 16]]) {
  test(`viewer controls use shared button dimensions and type at ${width}px/${zoom}%`, async ({ page }) => {
    await open(page, width);
    if (zoom === 200) await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%", "important"));
    await page.locator(".gallery-tile").first().click();
    const controls = page.locator("[data-viewer] button");
    await expect(controls).toHaveCount(5);
    const rows = await controls.evaluateAll(buttons => buttons.map(button => {
      const css = getComputedStyle(button);
      const rect = button.getBoundingClientRect();
      return { standard: button.classList.contains("button"), label: button.getAttribute("aria-label"), radius: css.borderTopLeftRadius, size: parseFloat(css.fontSize), width: rect.width, height: rect.height, left: rect.left, right: rect.right };
    }));
    for (const row of rows) {
      expect(row.standard, `${row.label}: shared button class`).toBe(true);
      expect(row.radius, `${row.label}: radius`).toBe("25px");
      expect(row.size, `${row.label}: type`).toBe(expectedSize);
      expect(row.height, `${row.label}: height`).toBeGreaterThanOrEqual(50);
      expect(row.width, `${row.label}: target width`).toBeGreaterThanOrEqual(50);
      expect(row.left).toBeGreaterThanOrEqual(0);
      expect(row.right).toBeLessThanOrEqual(width);
    }
  });
}

test.describe("on a short landscape phone with enlarged text", () => {
  test.use({ hasTouch: true });
  test("tapping the visible center of Close dismisses the viewer and returns focus", async ({ page }) => {
    await open(page, 568);
    await page.setViewportSize({ width: 568, height: 320 });
    await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%", "important"));
    const opener = page.locator(".gallery-tile").nth(1);
    const viewer = page.locator("[data-viewer]");
    await opener.tap();
    await expect(viewer).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const close = (await viewer.getByRole("button", { name: "Close photo" }).boundingBox())!;
    // Tap the rendered coordinates, without Playwright's element hit-target retries.
    await page.touchscreen.tap(close.x + close.width / 2, close.y + close.height / 2);
    await expect(viewer).toBeHidden();
    await expect(opener).toBeFocused();
  });
});

test("a deliberate drag moves the photo with the finger, snaps back when short or canceled, and resists the ends", async ({ page }) => {
  await open(page);
  await page.locator(".gallery-grid a").first().click();
  const image = page.locator("[data-viewer-image]");
  const count = page.locator("[data-viewer-count]");
  await expect(count).toHaveText("1 of 13");
  const stage = await page.locator("[data-stage]").boundingBox();
  const y = stage!.y + stage!.height / 2;
  const offsetX = () => image.evaluate((img) => new DOMMatrixReadOnly(getComputedStyle(img).transform).e);
  const settled = async () => expect.poll(async () => image.evaluate((img) => img.style.transform || "none")).toBe("none");
  const arrow = await page.locator("[data-next]").boundingBox();

  // Mid-drag the photo follows the finger one for one, and the controls do not move.
  await page.mouse.move(stage!.x + stage!.width - 60, y);
  await page.mouse.down();
  await page.mouse.move(stage!.x + stage!.width - 160, y, { steps: 4 });
  expect(await offsetX()).toBe(-100);
  expect(await page.locator("[data-next]").boundingBox()).toEqual(arrow);

  // Releasing past the threshold advances once and the new photo settles back to centre.
  await page.mouse.move(stage!.x + 60, y, { steps: 4 });
  await page.mouse.up();
  await expect(count).toHaveText("2 of 13");
  await expect(image).toHaveAttribute("src", /thanks-wardrobe-720/);
  await settled();

  // A short drag snaps back without navigating.
  await page.mouse.move(stage!.x + 200, y);
  await page.mouse.down();
  await page.mouse.move(stage!.x + 170, y, { steps: 3 });
  expect(await offsetX()).toBe(-30);
  await page.mouse.up();
  await expect(count).toHaveText("2 of 13");
  await settled();

  // The threshold is half the photo's own width: 45% snaps back, 55% advances.
  const half = await page.locator("[data-viewer-image]").evaluate((img) => img.clientWidth / 2);
  await page.mouse.move(stage!.x + stage!.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(stage!.x + stage!.width / 2 - half * 0.9, y, { steps: 3 });
  await page.mouse.up();
  await expect(count).toHaveText("2 of 13");
  await settled();
  await page.mouse.move(stage!.x + stage!.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(stage!.x + stage!.width / 2 - half * 1.1, y, { steps: 3 });
  await page.mouse.up();
  await expect(count).toHaveText("3 of 13");
  await settled();
  await page.keyboard.press("ArrowLeft");
  await expect(count).toHaveText("2 of 13");
  await settled();

  // A canceled drag snaps back without navigating.
  await page.mouse.move(stage!.x + 200, y);
  await page.mouse.down();
  await page.mouse.move(stage!.x + 120, y, { steps: 3 });
  await page.locator("[data-stage]").dispatchEvent("pointercancel");
  await expect(count).toHaveText("2 of 13");
  await settled();

  // A mostly vertical gesture never moves the photo and never navigates.
  await page.mouse.move(stage!.x + 200, y);
  await page.mouse.down();
  await page.mouse.move(stage!.x + 180, y + 120, { steps: 4 });
  expect(await offsetX()).toBe(0);
  await page.mouse.up();
  await expect(count).toHaveText("2 of 13");

  // The first photo resists a rightward drag (damped, no wrap).
  await page.keyboard.press("ArrowLeft");
  await expect(count).toHaveText("1 of 13");
  await page.mouse.move(stage!.x + 100, y);
  await page.mouse.down();
  await page.mouse.move(stage!.x + 200, y, { steps: 4 });
  const resisted = await offsetX();
  expect(resisted).toBeGreaterThan(10);
  expect(resisted).toBeLessThan(50);
  await page.mouse.up();
  await expect(count).toHaveText("1 of 13");
  await settled();
});

test("a held drag between different-size photos keeps the neighbour beside the outgoing edge, both directions", async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 844, height: 390 });
  // The Wardrobe tile's neighbours include the portrait JOY photo: the
  // distinctive 518px to 312px width change from independent QA.
  await page.locator(".gallery-tile").nth(1).click();
  const viewer = page.locator("[data-viewer]");
  await expect(viewer.locator("[data-viewer-count]")).toHaveText("2 of 13");
  await viewer.locator("[data-viewer-image]").evaluate((img: HTMLImageElement) => img.decode());
  const stage = (await viewer.locator("[data-stage]").boundingBox())!;
  const y = Math.round(stage.y + stage.height / 2);
  const touch = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", x = 0) =>
    touch.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const gap = async (peekSelector: string, direction: "next" | "prev") => {
    const current = await viewer.locator("[data-viewer-image]").boundingBox();
    const incoming = await viewer.locator(`${peekSelector} img`).boundingBox();
    return direction === "next" ? incoming!.x - (current!.x + current!.width) : current!.x - (incoming!.x + incoming!.width);
  };

  // Leftward, just past half of the outgoing photo: the incoming photo is
  // already beside it, with only the gutter between them and no black middle.
  const x0 = Math.round(stage.x + stage.width * 0.8);
  await send("touchStart", x0);
  await send("touchMove", Math.round(x0 - stage.width * 0.35));
  await expect.poll(async () => viewer.locator("[data-peek-next] img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  const leftGap = await gap("[data-peek-next]", "next");
  expect(leftGap, "next photo rests beside the outgoing edge").toBeGreaterThan(0);
  expect(leftGap, "only the gutter separates the photos").toBeLessThan(30);
  const leftIncoming = await viewer.locator("[data-peek-next] img").boundingBox();
  expect(leftIncoming!.x, "incoming photo already on screen past half").toBeLessThan(stage.x + stage.width);
  await send("touchEnd");
  await expect(viewer.locator("[data-viewer-count]")).toHaveText("3 of 13");

  // Rightward back, same guarantee toward the previous photo.
  await viewer.locator("[data-viewer-image]").evaluate((img: HTMLImageElement) => img.decode());
  const x1 = Math.round(stage.x + stage.width * 0.2);
  await send("touchStart", x1);
  await send("touchMove", Math.round(x1 + stage.width * 0.35));
  await expect.poll(async () => viewer.locator("[data-peek-prev] img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  const rightGap = await gap("[data-peek-prev]", "prev");
  expect(rightGap, "previous photo rests beside the outgoing edge").toBeGreaterThan(0);
  expect(rightGap, "only the gutter separates the photos").toBeLessThan(30);
  await send("touchEnd");
  await expect(viewer.locator("[data-viewer-count]")).toHaveText("2 of 13");
});

test("a held touch swipe reveals the incoming photo before the index changes", async ({ page }) => {
  await open(page);
  await page.locator(".gallery-tile").first().click();
  const viewer = page.locator("[data-viewer]");
  const stage = (await viewer.locator("[data-stage]").boundingBox())!;
  const count = viewer.locator("[data-viewer-count]");
  const close = await viewer.locator("[data-close]").boundingBox();
  const touch = await page.context().newCDPSession(page);
  const y = Math.round(stage.y + stage.height / 2);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", x = 0) =>
    touch.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const exposure = (selector: string) => viewer.locator(selector).evaluate((pane) => {
    const photo = pane.querySelector("img")!;
    const frame = pane.parentElement!.getBoundingClientRect();
    const r = photo.getBoundingClientRect();
    return photo.checkVisibility({ visibilityProperty: true }) && photo.complete && photo.naturalWidth > 0
      ? Math.max(0, Math.min(r.right, frame.right) - Math.max(r.left, frame.left)) : 0;
  });
  const right = Math.round(stage.x + stage.width * .8);
  const left = Math.round(stage.x + stage.width * .2);
  await expect.poll(() => exposure("[data-peek-next]")).toBe(0);
  await send("touchStart", right);
  await send("touchMove", right - 150);
  await expect.poll(() => exposure("[data-peek-next]")).toBeGreaterThan(100);
  await expect(viewer.locator("[data-peek-next] img")).toHaveAttribute("src", /thanks-wardrobe-720/);
  await expect(count).toHaveText("1 of 13");
  expect(await viewer.locator("[data-close]").boundingBox()).toEqual(close);
  // The threshold is half the photo: carry the held drag past it before releasing.
  await send("touchMove", Math.round(stage.x + stage.width * .2));
  await send("touchEnd");
  await expect(count).toHaveText("2 of 13");
  await expect.poll(() => exposure("[data-peek-next]")).toBe(0);
  await expect.poll(() => viewer.locator("[data-viewer-image]").evaluate(img => getComputedStyle(img).transform)).toBe("none");

  await send("touchStart", left);
  await send("touchMove", left + 150);
  await expect.poll(() => exposure("[data-peek-prev]")).toBeGreaterThan(100);
  await expect(viewer.locator("[data-peek-prev] img")).toHaveAttribute("src", /grotto-group-960/);
  await expect(count).toHaveText("2 of 13");
  await send("touchMove", Math.round(stage.x + stage.width * .8));
  await send("touchEnd");
  await expect(count).toHaveText("1 of 13");
});

test("an earlier snap-back cannot recenter a second touch drag while held", async ({ page }) => {
  await open(page, 320);
  await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%", "important"));
  await page.locator(".gallery-tile").first().click();
  const stage = (await page.locator("[data-stage]").boundingBox())!;
  const image = page.locator("[data-viewer-image]");
  const count = page.locator("[data-viewer-count]");
  await image.evaluate((img: HTMLImageElement) => img.decode());
  const controls = page.locator("[data-close]");
  const closeBox = await controls.boundingBox();
  const x = Math.round(stage.x + stage.width * 0.72);
  const y = Math.round(stage.y + stage.height * 0.45);
  const touch = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", dx = 0) =>
    touch.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: x + dx, y }] });
  const offset = () => image.evaluate((img) => new DOMMatrixReadOnly(getComputedStyle(img).transform).e);

  await send("touchStart");
  await send("touchMove", -30);
  await send("touchEnd");
  await send("touchStart");
  await send("touchMove", -200);
  const held = await offset();
  expect(held).toBeLessThanOrEqual(-200);
  // Keep the finger stationary beyond the first drag's 200ms cleanup.
  await page.waitForTimeout(260);
  expect(await offset()).toBe(held);
  expect(await controls.boundingBox()).toEqual(closeBox);
  await expect(count).toHaveText("1 of 13");
  if (process.env.FOA_DRAG_PROOF) await page.screenshot({ path: `${process.env.FOA_DRAG_PROOF}-held.png` });
  await send("touchEnd");
  await expect(count).toHaveText("2 of 13");
  await expect.poll(offset).toBe(0);
  if (process.env.FOA_DRAG_PROOF) await page.screenshot({ path: `${process.env.FOA_DRAG_PROOF}-settled.png` });
});

test("reduced motion keeps swipe navigation without moving the photo, hinting the applicable arrow", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await page.locator(".gallery-grid a").first().click();
  const image = page.locator("[data-viewer-image]");
  const count = page.locator("[data-viewer-count]");
  const stage = await page.locator("[data-stage]").boundingBox();
  const y = stage!.y + stage!.height / 2;

  await page.mouse.move(stage!.x + stage!.width - 20, y);
  await page.mouse.down();
  await page.mouse.move(stage!.x + 20, y, { steps: 4 });
  expect(await image.evaluate((img) => getComputedStyle(img).transform)).toBe("none"); // no spatial motion
  await expect(page.locator("[data-next]")).toHaveClass(/gallery-viewer__arrow--hint/); // static cue instead, once past half the photo
  await expect(page.locator("[data-peek-next]")).toBeHidden(); // no sliding neighbour in reduced motion
  await page.mouse.up();
  await expect(count).toHaveText("2 of 13"); // a completed swipe still navigates
  await expect(page.locator("[data-next]")).not.toHaveClass(/gallery-viewer__arrow--hint/);
  expect(await image.evaluate((img) => getComputedStyle(img).transform)).toBe("none");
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
  // The viewer controls stay on screen at 200% text.
  await page.locator(".gallery-tile").first().click();
  // The photo keeps its room at enlarged text (poll: the image may still be loading on a slow runner).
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
  await page.locator("[data-viewer-album]").scrollIntoViewIfNeeded();
  expect((await page.locator("[data-viewer-album]").boundingBox())!.y).toBeGreaterThanOrEqual(scrollTop);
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
    await expect(page.locator(".gallery-grid > li:visible")).toHaveCount(13);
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

test("zoom controls, wheel, keyboard and double-click enlarge the photo and reset on navigation", async ({ page }) => {
  await open(page);
  await page.locator(".gallery-tile").first().click();
  const image = page.locator("[data-viewer-image]");
  const scale = () => image.evaluate((img) => {
    const m = getComputedStyle(img).transform;
    return m === "none" ? 1 : new DOMMatrixReadOnly(m).a;
  });
  const zoomOut = page.getByRole("button", { name: "Zoom out" });
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  await expect(zoomOut).toBeDisabled();
  await zoomIn.click();
  await expect.poll(scale).toBeCloseTo(1.6, 5);
  await zoomIn.click();
  await expect.poll(scale).toBeCloseTo(2.56, 5);
  await expect(zoomOut).toBeEnabled();
  await page.keyboard.press("-");
  await expect.poll(scale).toBeCloseTo(1.6, 5);
  await page.keyboard.press("0");
  await expect.poll(scale).toBe(1);
  await expect(zoomOut).toBeDisabled();
  await image.dispatchEvent("dblclick", { clientX: 195, clientY: 300 });
  await expect.poll(scale).toBeCloseTo(2.5, 5);
  // A drag while zoomed pans the photo and never navigates.
  const before = await image.evaluate((img) => { const m = new DOMMatrixReadOnly(getComputedStyle(img).transform); return { x: m.e, y: m.f }; });
  const stage = page.locator("[data-stage]");
  const box = (await stage.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 40, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator("[data-viewer-count]")).toHaveText("1 of 13");
  const after = await image.evaluate((img) => { const m = new DOMMatrixReadOnly(getComputedStyle(img).transform); return { x: m.e, y: m.f }; });
  expect(after.x).toBeLessThan(before.x);
  // Navigation resets the zoom.
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("[data-viewer-count]")).toHaveText("2 of 13");
  await expect.poll(scale).toBe(1);
  await expect(zoomOut).toBeDisabled();
});

test("a two-finger pinch zooms in and out around the gesture", async ({ page }) => {
  await open(page);
  await page.locator(".gallery-tile").first().click();
  const scale = await page.locator("[data-stage]").evaluate((stage) => {
    const fire = (type: string, id: number, x: number, y: number) =>
      stage.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, pointerType: "touch", bubbles: true, cancelable: true }));
    const rect = stage.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    fire("pointerdown", 11, cx - 40, cy);
    fire("pointerdown", 12, cx + 40, cy);
    fire("pointermove", 11, cx - 110, cy);
    fire("pointermove", 12, cx + 110, cy);
    const img = stage.querySelector<HTMLImageElement>("[data-viewer-image]")!;
    const grown = new DOMMatrixReadOnly(getComputedStyle(img).transform).a;
    fire("pointermove", 11, cx - 40, cy);
    fire("pointermove", 12, cx + 40, cy);
    const shrunk = new DOMMatrixReadOnly(getComputedStyle(img).transform).a;
    fire("pointerup", 11, cx - 40, cy);
    fire("pointerup", 12, cx + 40, cy);
    return { grown, shrunk, end: getComputedStyle(img).transform };
  });
  expect(scale.grown).toBeGreaterThan(2.5);
  expect(scale.shrunk).toBeLessThan(scale.grown);
  await expect(page.locator("[data-viewer-count]")).toHaveText("1 of 13");
});

test("in landscape the photo fills the screen with the controls overlaid", async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator(".gallery-tile").first().click();
  const viewer = page.locator("[data-viewer]");
  const stageBox = (await viewer.locator("[data-stage]").boundingBox())!;
  expect(stageBox.width).toBeCloseTo(844, 0);
  expect(stageBox.height).toBeCloseTo(390, 0);
  // A landscape photo fills the height of the screen; a portrait one fills the width.
  const imageBox = (await viewer.locator("[data-viewer-image]").boundingBox())!;
  expect(Math.abs(imageBox.height - 390) < 2 || Math.abs(imageBox.width - 844) < 2).toBe(true);
  // Album tag, counter and zoom controls overlay the photo instead of shrinking it.
  for (const selector of ["[data-viewer-album]", "[data-viewer-count]", "[data-zoom-in]", "[data-zoom-out]", "[data-close]"]) {
    const box = (await viewer.locator(selector).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(844);
    expect(box.y + box.height).toBeLessThanOrEqual(390);
  }
  // Swipe navigation still works in the overlaid layout.
  await page.getByRole("button", { name: "Next photo" }).click();
  await expect(page.locator("[data-viewer-count]")).toHaveText("2 of 13");
});

test("a pinch started mid-swipe keeps its zoom after the interrupted drag would have settled", async ({ page }) => {
  await open(page);
  await page.locator(".gallery-tile").first().click();
  const result = await page.locator("[data-stage]").evaluate(async (stage) => {
    const fire = (type: string, id: number, x: number, y: number) =>
      stage.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, pointerType: "touch", bubbles: true, cancelable: true }));
    const rect = stage.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    fire("pointerdown", 31, cx, cy);
    fire("pointermove", 31, cx - 60, cy);
    fire("pointerdown", 32, cx + 40, cy);
    fire("pointermove", 31, cx - 100, cy);
    fire("pointermove", 32, cx + 100, cy);
    await new Promise((resolve) => setTimeout(resolve, 350));
    const img = stage.querySelector<HTMLImageElement>("[data-viewer-image]")!;
    return {
      transform: getComputedStyle(img).transform,
      zoomOutDisabled: document.querySelector<HTMLButtonElement>("[data-zoom-out]")!.disabled,
    };
  });
  expect(result.transform).not.toBe("none");
  expect(result.zoomOutDisabled).toBe(false);
  await expect(page.locator("[data-viewer-count]")).toHaveText("1 of 13");
});
