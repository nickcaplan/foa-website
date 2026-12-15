import { expect, test } from '@playwright/test';

for (const [width, zoom] of [[390, 100], [1440, 100], [320, 200]] as const) {
  test(`Fayre counts once without moving the banner at ${width}px / ${zoom}% text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.addInitScript((size) => {
      localStorage.setItem('foa-cookie-preferences', 'essential');
      const setup = () => {
        if (!document.documentElement) return;
        document.documentElement.style.setProperty('font-size', `${size}%`, 'important');
        // Reserve space above the page so zero can be checked before the observer fires.
        document.documentElement.style.paddingTop = '120vh';
        document.documentElement.style.scrollBehavior = 'auto';
      };
      if (document.documentElement) setup();
      else new MutationObserver((_, observer) => { setup(); observer.disconnect(); }).observe(document, { childList: true });
    }, zoom);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const amount = page.locator('[data-fayre-total]');
    const digits = amount.locator('[aria-hidden=true]');
    const banner = page.locator('.thanks-hero__total');
    const note = banner.locator('.thanks-hero__total-note');
    const final = amount.locator('span:not([aria-hidden])');
    await expect(digits).toHaveText('£0');
    await expect(final).toHaveText('£5,586');
    const accessibility = await banner.ariaSnapshot();
    expect(accessibility).toContain('Christmas Fayre total');
    expect(accessibility).toContain('£5,586 (provisional)');
    expect(accessibility).not.toContain('£0');
    await expect(digits).toHaveAttribute('aria-hidden', 'true');
    await page.evaluate(() => document.fonts.ready);
    await banner.scrollIntoViewIfNeeded();
    await expect(digits).toHaveText(/^£[1-9][\d,]*$/);
    const animated = await amount.boundingBox();
    const animatedNote = await note.boundingBox();
    await expect(digits).toHaveCount(0);
    expect(await amount.boundingBox()).toEqual(animated);
    expect(await note.boundingBox()).toEqual(animatedNote);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.evaluate(() => scrollTo(0, 0));
    await banner.scrollIntoViewIfNeeded();
    await expect(digits).toHaveCount(0);
    await expect(final).toHaveCSS('opacity', '1');
    await expect(page.locator('[data-fundraising-card] [data-count-to]')).toHaveAttribute('data-count-to', '9925');
  });
}

test('the first frame of the above-fold Fayre banner is zero', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.addInitScript(() => {
    localStorage.setItem('foa-cookie-preferences', 'essential');
    const firstFrame = () => {
      const amount = document.querySelector<HTMLElement>('[data-fayre-total]');
      if (!amount || amount.getBoundingClientRect().bottom <= 0 || amount.getBoundingClientRect().top >= innerHeight) {
        requestAnimationFrame(firstFrame);
        return;
      }
      const digits = amount.querySelector<HTMLElement>('[aria-hidden=true]');
      const final = amount.querySelector<HTMLElement>('span:not([aria-hidden])')!;
      amount.dataset.firstFrame = digits && getComputedStyle(final).opacity === '0' ? digits.textContent! : final.textContent!;
    };
    requestAnimationFrame(firstFrame);
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const amount = page.locator('[data-fayre-total]');
  await expect(amount).toHaveAttribute('data-first-frame', '£0');
  await expect(amount).toHaveText('£5,586');
});

for (const missing of ['IntersectionObserver', 'requestAnimationFrame'] as const) {
  test(`Fayre shows the final value without ${missing}`, async ({ page }) => {
    await page.addInitScript((name) => { Object.defineProperty(window, name, { value: undefined }); }, missing);
    await page.goto('/');
    await expect(page.locator('[data-fayre-total]')).toHaveText('£5,586');
    await expect(page.locator('.thanks-hero__amount-animation')).toHaveCount(0);
  });
}

test('Fayre shows the final value with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('[data-fayre-total]')).toHaveText('£5,586');
  await expect(page.locator('.thanks-hero__amount-animation')).toHaveCount(0);
});

test.describe('Fayre without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('renders the complete final value and qualification', async ({ page }) => {
    await page.goto('/');
    // Visible text only: the £0 overlay must be hidden without JavaScript.
    await expect(page.locator('[data-fayre-total]')).toHaveText('£5,586', { useInnerText: true });
    await expect(page.locator('.thanks-hero__total-note')).toHaveText('(provisional)');
  });
});

test('the count waits for the page to finish loading, then runs once', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.addInitScript(() => localStorage.setItem('foa-cookie-preferences', 'essential'));
  // Hold the page's module scripts back, so the load event is late while the banner is already on screen.
  await page.route(/\/_astro\/.*\.js(\?|$)/, async (route) => { await new Promise((done) => setTimeout(done, 1800)); await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  const amount = page.locator('[data-fayre-total]');
  const digits = amount.locator('[aria-hidden=true]');
  await expect(digits).toHaveText('£0');
  await page.waitForTimeout(900);
  await expect(digits, 'no counting while the page is still loading').toHaveText('£0');
  await page.waitForLoadState('load');
  await expect(digits).toHaveText(/^£[1-9][\d,]*$/);
  await expect(digits).toHaveCount(0, { timeout: 5000 });
  await expect(amount.locator('span:not([aria-hidden])')).toHaveText('£5,586');
});

test('a resource that never finishes cannot hold the count back for more than a few seconds', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.addInitScript(() => localStorage.setItem('foa-cookie-preferences', 'essential'));
  await page.route(/\/_astro\/.*\.js(\?|$)/, () => new Promise(() => {}));
  await page.goto('/', { waitUntil: 'commit' });
  const digits = page.locator('[data-fayre-total] [aria-hidden=true]');
  await expect(digits).toHaveText('£0');
  await expect(digits).toHaveText(/^£[1-9][\d,]*$/, { timeout: 4500 });
});

test('the served HTML already carries the £0 overlay, so the final total cannot paint first', async ({ request }) => {
  const html = await (await request.get('/')).text();
  const amount = html.match(/<span class="thanks-hero__amount"[^>]*>(.*?)<\/span><\/span>/s)?.[0] ?? '';
  expect(amount.indexOf('thanks-hero__amount-animation')).toBeGreaterThan(-1);
  expect(amount.indexOf('£0')).toBeLessThan(amount.indexOf('£5,586'));
  expect(amount).toContain('aria-hidden="true"');
});
