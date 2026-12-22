import { test, expect } from "@playwright/test";

// One button standard: every visible button in the page body is a pill (25px radius) at
// least 50px high with a 16px label (15px on phones). Controls that share a
// page must not differ in size, shape or type.
const routes = ["/", "/gallery/"];

for (const route of routes) {
  for (const width of [320, 390, 1440]) {
    test(`${route} buttons follow the one standard at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
      await page.goto(route);
      if (route === "/gallery/") {
        const controls = page.locator(".gallery-filters button");
        await expect(controls).toHaveCount(4);
        expect(await controls.evaluateAll(buttons => buttons.every(button => button.classList.contains("button")))).toBe(true);
        if (width < 600) {
          await expect(controls.first()).toBeHidden();
          const picker = page.getByRole("button", { name: /^Filter by event/ });
          await expect(picker).toBeVisible();
          await picker.click();
          const choices = page.getByRole("group", { name: "Event choices" }).getByRole("button");
          await expect(choices).toHaveCount(4);
          for (const control of [picker, ...(await choices.all())]) {
            expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(50);
            await expect(control).toHaveCSS("border-top-left-radius", "25px");
            await expect(control).toHaveCSS("font-size", width <= 415 ? "15px" : "16px");
          }
        }
      }
      const rows = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("main a.button, main button.button, main .fayre-supporters__button, main .event-list-cta--button")]
          .filter((e) => e.offsetParent && !e.closest(".message-actions"))
          .map((e) => {
            const box = e.getBoundingClientRect();
            const style = getComputedStyle(e);
            return { label: (e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 30), height: box.height, radius: style.borderTopLeftRadius, size: parseFloat(style.fontSize) };
          }),
      );
      // Phone Gallery uses a themed disclosure; viewer buttons are covered in gallery.spec.ts.
      if (route !== "/gallery/" || width >= 600) expect(rows.length).toBeGreaterThan(0);
      const expectedSize = width <= 415 ? 15 : 16;
      for (const row of rows) {
        expect(row.height, `${row.label} height`).toBeGreaterThanOrEqual(49.5);
        expect(row.radius, `${row.label} radius`).toBe("25px");
        expect(row.size, `${row.label} font size`).toBe(expectedSize);
      }
    });
  }
}

for (const width of [768, 1024, 1440]) {
  
}
