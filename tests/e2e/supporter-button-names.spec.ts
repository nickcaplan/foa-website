import { test, expect } from "@playwright/test";

const route = "/christmas-fayre-supporters/";

// Supporter website buttons name the business ("Visit Galeta"), never a
// generic "Visit their website" or "Visit the farm's website".
test("supporter buttons name the business, not a generic website label", async ({ page }) => {
  await page.goto(route);
  const labels = await page.$$eval("a.fayre-supporters__button .cta-label", (els) =>
    els.map((e) => (e.textContent || "").replace(/\s+/g, " ").trim()),
  );
  expect(labels.length).toBe(9);
  for (const l of labels) expect(l, l).not.toMatch(/their website|the farm's website/i);
  for (const name of ["Kinderzimmer", "Ottershaw Christmas Tree Farm", "The Ginger Bread Man Bakery"])
    expect(labels.some((l) => l.includes(name)), name).toBe(true);
});

// Long names wrap on whole words and stay inside the button, never past the button edge.
for (const [width, scale] of [[320, 1], [320, 2], [390, 1], [390, 2]] as const) {
  test(`supporter button labels stay whole and inside the button at ${width}px, ${scale * 100}% text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
    await page.goto(route);
    if (scale === 2) await page.addStyleTag({ content: "html{font-size:200%!important}" });
    const bad = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("a.fayre-supporters__button")].flatMap((a) => {
        const label = a.querySelector<HTMLElement>(".cta-label")!;
        const ar = a.getBoundingClientRect();
        const out: string[] = [];
        if (a.scrollWidth > a.clientWidth + 1) out.push(`${label.textContent} overflows`);
        const range = document.createRange();
        range.selectNodeContents(label);
        const right = Math.max(...[...range.getClientRects()].map((r) => r.right));
        if (right > ar.right - 1) out.push(`${label.textContent} leaves the button`);
        return out;
      }),
    );
    expect(bad).toEqual([]);
  });
}
