import { expect, test } from "@playwright/test";
import { routes } from "./routes";

// Nick's rule, 27 December 2026: on every button or CTA the icon sits
// immediately after the words - about 8px - the icon is always on the right,
// and the icon and label centre together as one group. It never wraps onto a
// line of its own, at any text size. List rows and cards that anchor an arrow
// at the far edge, plain text links, icon-only controls and the cookie banner
// are exempt and are not matched here.
const measure = () => {
  const failures: string[] = [];
  const BUTTONS = "main a.button, main button.button, main .event-list-cta--button, main .fayre-supporters__button";
  for (const button of document.querySelectorAll<HTMLElement>(BUTTONS)) {
    const icon = button.querySelector<HTMLElement>(".cta-icon, .external-link-icon");
    if (!icon) continue;
    if (button.getBoundingClientRect().width === 0) continue; // hidden (e.g. closed menu)
    if (getComputedStyle(button).visibility === "hidden") continue;
    const iconBox = icon.getBoundingClientRect();
    if (iconBox.width === 0) continue; // icon hidden by design (read-more label cells)
    const name = (button.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);

    const box = button.getBoundingClientRect();
    if (iconBox.right > box.right + 1 || iconBox.left < box.left - 1) {
      failures.push(`${name}: icon lies outside its button`);
    }

    const label = icon.closest<HTMLElement>(".cta-label") ?? button;
    const range = document.createRange();
    const textRects: DOMRect[] = [];
    let lastLine: DOMRect | null = null;
    const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      const text = node as Text;
      if (text.textContent?.trim() && !text.parentElement?.closest(".visually-hidden, [aria-hidden='true']")) {
        range.selectNodeContents(text);
        for (const rect of range.getClientRects()) {
          if (rect.width <= 1) continue;
          textRects.push(rect);
          if (!lastLine || rect.top > lastLine.top + 0.5 || (Math.abs(rect.top - lastLine.top) <= 0.5 && rect.left > lastLine.left)) lastLine = rect;
        }
      }
      node = walker.nextNode();
    }
    if (!lastLine || textRects.length === 0) continue;

    // The icon stays with the last word of the label, never on its own line.
    const sharesLine = iconBox.top < lastLine.bottom + 1 && iconBox.bottom > lastLine.top - 1;
    if (!sharesLine) failures.push(`${name}: icon sits on its own line, not with the last word`);

    // About 8px (0.5rem of the root size) between the last word and the icon,
    // so the gap scales with enlarged text.
    const expectedGap = parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.5;
    const gap = iconBox.left - lastLine.right;
    if (Math.abs(gap - expectedGap) > Math.max(2, expectedGap * 0.25)) {
      failures.push(`${name}: gap from the last word to the icon is ${gap.toFixed(1)}px, expected about ${expectedGap.toFixed(1)}px`);
    }

    // Label and icon read as one centred group inside the button.
    const left = Math.min(...textRects.map((rect) => rect.left), iconBox.left);
    const right = Math.max(...textRects.map((rect) => rect.right), iconBox.right);
    const offset = (left + right) / 2 - (box.left + box.right) / 2;
    if (Math.abs(offset) > Math.max(4, expectedGap * 0.8)) {
      failures.push(`${name}: label and icon sit ${offset.toFixed(1)}px off the button's centre`);
    }
  }
  return failures;
};

for (const width of [320, 390, 1440]) {
  for (const route of routes) {
    test(`CTA icons follow the label and centre with it at ${width}px ${route}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(measure)).toEqual([]);
    });
  }
}

for (const route of ["/", "/get-involved/", "/contact/", "/uniform/", "/whats-on/"]) {
  test(`CTA icons keep their place at 200% text on a 320px phone ${route}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 1000 });
    await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
    await page.goto(route);
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(measure)).toEqual([]);
  });
}
