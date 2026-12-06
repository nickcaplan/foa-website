import { test, expect } from "@playwright/test";

// Card copy wraps on whole words and never runs past the card edge,
// including the bakery line at 320px and 200% text.
for (const [width, scale] of [[320, 1], [320, 2], [390, 2]] as const) {
  test(`supporter card copy stays inside its card at ${width}px, ${scale * 100}% text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
    await page.goto("/events/christmas-fayre-2026/");
    if (scale === 2) await page.addStyleTag({ content: "html{font-size:200%!important}" });
    const bad = await page.evaluate(() =>
      [...document.querySelectorAll("#supporter-gingerbread")].map((h) => h.closest(".supporter-card")!).flatMap((card) => {
        const cr = card.getBoundingClientRect();
        return [...card.querySelectorAll(".supporter-card__copy h3, .supporter-card__copy p")].flatMap((e) => {
          const rg = document.createRange();
          rg.selectNodeContents(e);
          const right = Math.max(...[...rg.getClientRects()].map((r) => r.right));
          return right > cr.right - 1 || e.scrollWidth > e.clientWidth + 1 ? [(e.textContent || "").slice(0, 40)] : [];
        });
      }),
    );
    expect(bad).toEqual([]);
  });
}
