import { expect, test } from "@playwright/test";
import type { Locator } from "@playwright/test";

const scenarios = [
  { name: "phone touch", viewport: { width: 390, height: 850 }, hasTouch: true, theme: "night" },
  { name: "desktop mouse", viewport: { width: 1440, height: 900 }, hasTouch: false, theme: "day" },
] as const;

async function expectRing(target: Locator, visible: boolean) {
  await expect(target).toBeFocused();
  await expect(target).toHaveCSS("outline-style", visible ? "solid" : "none");
}

for (const { name, viewport, hasTouch, theme } of scenarios) {
  test.describe(name, () => {
    test.use({ viewport, hasTouch });

    test("the photo viewer keeps useful focus without a pointer outline", async ({ page }) => {
      await page.addInitScript((theme) => {
        localStorage.setItem("foa-cookie-preferences", "essential");
        localStorage.setItem("foa-theme", theme);
      }, theme);
      await page.goto("/gallery/");
      const dialog = page.getByRole("dialog", { name: "Photo viewer" });
      const tile = page.locator(".gallery-tile").first();
      const close = dialog.getByRole("button", { name: "Close photo" });
      const zoom = dialog.getByRole("button", { name: "Zoom in", exact: true });
      const activate = (target: Locator) => hasTouch ? target.tap() : target.click();

      await activate(tile);
      await expect(dialog).toBeVisible();
      await expectRing(close, false);
      await activate(close);
      await expect(dialog).toBeHidden();
      await expectRing(tile, false);

      // Switch to the keyboard without reloading or forcing a focus state.
      await page.keyboard.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await expectRing(tile, true);
      await page.keyboard.press("Enter");
      await expect(dialog).toBeVisible();
      await expectRing(close, true);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expectRing(tile, true);

      // Pointer opening after keyboard use also hides the ring, and a real
      // Tab within the open dialog must immediately show the keyboard cue.
      await activate(tile);
      await expectRing(close, false);
      await page.keyboard.press("Tab");
      await expectRing(zoom, true);
      await page.keyboard.press("Shift+Tab");
      await expectRing(close, true);
      await page.keyboard.press("Enter");
      await expect(dialog).toBeHidden();
      await expectRing(tile, true);
    });
  });
}
