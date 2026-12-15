import { expect, test } from '@playwright/test';

for (const [width, zoom, sideBySide] of [[1440, 100, true], [1280, 100, true], [1136, 100, true], [1135, 100, false], [1440, 200, false], [768, 100, false], [767, 100, false], [390, 100, false], [320, 200, false]] as const) {
  test(`homepage newsletter and Grotto reflow at ${width}px / ${zoom}% text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => localStorage.setItem('foa-cookie-preferences', 'essential'));
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    if (zoom === 200) await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await page.evaluate(() => document.fonts.ready);
    const feature = page.locator('.homepage-seasonal__layout');
    const newsletter = feature.locator('.thanks-hero__newsletter');
    const grotto = feature.locator('section[aria-labelledby=homepage-grotto-title]');
    const call = newsletter.getByRole('link', { name: /Read in full: Christmas Round/ });
    await expect(call).toHaveAttribute('href', '/newsletter/christmas-round-up-2026/');
    await expect(grotto.getByRole('heading', { name: 'Thank you to all the Elves' })).toBeVisible();
    const b = (await newsletter.boundingBox())!;
    const g = (await grotto.boundingBox())!;
    if (sideBySide) {
      expect(b.x + b.width).toBeLessThan(g.x);
      expect(Math.abs(b.y - g.y)).toBeLessThan(1);
      expect(b.height).toBeLessThan(g.height);
    } else {
      expect(Math.abs(b.x - g.x)).toBeLessThan(1);
      expect(b.y + b.height).toBeLessThanOrEqual(g.y + 0.5);
      if (width <= 768) {
        const rule = (await grotto.locator('.section-heading').boundingBox())!;
        const gap = rule.y - (b.y + b.height);
        const rootFont = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
        if (width < 768) expect(Math.abs(gap - 1.5 * rootFont)).toBeLessThan(1);
        else expect(gap).toBeGreaterThan(1.5 * rootFont);
      }
    }
    const images = grotto.locator('img');
    await expect(images).toHaveCount(2);
    await expect(images.nth(0)).toHaveAttribute('src', /grotto-group-/);
    await expect(images.nth(1)).toHaveAttribute('src', /grotto-santa-/);
    const lead = (await images.nth(0).boundingBox())!;
    const santa = (await images.nth(1).boundingBox())!;
    if (sideBySide) expect(lead.width).toBeGreaterThan(santa.width);
    if (width <= 390) expect(lead.y + lead.height).toBeLessThan(santa.y);
    for (const image of [lead, santa]) expect(Math.abs(image.width * 0.75 - image.height)).toBeLessThan(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
