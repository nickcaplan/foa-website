import { expect, test } from '@playwright/test';

for (const width of [320, 390, 768, 1440]) for (const size of [100, 200]) {
  test(`homepage CTA widths match at ${width}px / ${size}% text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => localStorage.setItem('foa-cookie-preferences', 'essential'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    if (size === 200) await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await page.evaluate(() => document.fonts.ready);
    const newsletter = page.locator('.thanks-hero__newsletter-cta');
    const instagram = page.locator('.thanks-hero__cta');
    const [a, b] = await Promise.all([newsletter.boundingBox(), instagram.boundingBox()]);
    expect(Math.abs(a!.width - b!.width)).toBeLessThan(0.1);
    expect(a!.width).toBeLessThanOrEqual(304);
    expect(a!.width).toBeGreaterThan(180);
    if (width === 1440) expect(a!.width).toBeGreaterThan(303);
    for (const link of [newsletter, instagram]) {
      const fit = await link.evaluate(el => {
        const box = el.getBoundingClientRect();
        const icon = el.querySelector('.cta-icon')!.getBoundingClientRect();
        const label = el.querySelector('.cta-label')!.getBoundingClientRect();
        return box.left >= 0 && box.right <= innerWidth && box.height >= 44 &&
          box.left <= icon.left && icon.right <= box.right && box.top <= icon.top && icon.bottom <= box.bottom &&
          box.left <= label.left && label.right <= box.right && box.top <= label.top && label.bottom <= box.bottom;
      });
      expect(fit).toBe(true);
    }
  });
}
