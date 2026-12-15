import { expect, test } from '@playwright/test';

for (const width of [320, 390, 1440]) for (const deviceScaleFactor of [1, 2, 3]) {
  test(`the Christmas Round-up retains the official sponsor logo at ${width}px / ${deviceScaleFactor}x`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, deviceScaleFactor });
    try {
      const page = await context.newPage();
      await page.goto('/newsletter/christmas-round-up-2026/', { waitUntil: 'domcontentloaded' });
      const image = page.locator('.newsletter-headline-sponsor img');
      await expect(image).toHaveAttribute('src', '/sponsors/martin-flashman.png');
      await expect(image).toHaveAttribute('alt', 'Martin Flashman and Co');
      const info = await image.evaluate(async (el: HTMLImageElement) => {
        await el.decode();
        const rect = el.getBoundingClientRect();
        return { width: el.naturalWidth, height: el.naturalHeight, left: rect.left, right: rect.right, viewport: innerWidth };
      });
      expect([info.width, info.height]).toEqual([1280, 96]);
      expect(info.left).toBeGreaterThanOrEqual(0);
      expect(info.right).toBeLessThanOrEqual(info.viewport);
    } finally { await context.close(); }
  });
}
