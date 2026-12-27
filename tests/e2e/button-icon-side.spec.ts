import { expect, test } from "@playwright/test";
import { routes } from "./routes";

// Nick's rule, 27 December 2026 (shared guard, same test as Samantha Fernando
// and Websites by Nick): a button's icon always sits to the right of its
// label, and arrows are drawn rather than typed. This guard fails if a
// labelled control shows an icon before its first word, or ends in a text
// arrow glyph instead of an SVG.
const CONTROL =
  "button, a.button, .button, a[class*='button'], a[class*='cta'], a[class*='action'], .event-list-cta--button, [class*='pill']";
const GLYPH = /[→←›‹➜➔»«⇒⇐]/;

for (const route of routes) {
  test(`button icons sit to the right of their label ${route}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("foa-cookie-preferences", "essential"));
    await page.goto(route);
    const offenders = await page.evaluate(
      ({ selector, glyphSource }) => {
        const glyph = new RegExp(glyphSource);
        const found: { label: string; reason: string }[] = [];
        for (const el of document.querySelectorAll<HTMLElement>(selector)) {
          if (el.getBoundingClientRect().width === 0) continue;
          // Menu options are list rows, which Nick's rule already exempts: a
          // leading mark there is a row affordance, not a button icon.
          if (el.getAttribute("role") === "option") continue;
          const label = (el.textContent ?? "").replace(/\s+/g, " ").trim();
          if (!label) continue; // icon-only control: no label for an icon to sit left of
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
          let seenText = false;
          let node = walker.nextNode();
          while (node) {
            if (node.nodeType === Node.TEXT_NODE) {
              if (node.textContent?.trim()) seenText = true;
            } else if (!seenText && /^(SVG|IMG|I)$/.test((node as Element).tagName)) {
              found.push({ label: label.slice(0, 40), reason: `icon ${(node as Element).tagName.toLowerCase()} before the label` });
            }
            node = walker.nextNode();
          }
          if (glyph.test(label)) found.push({ label: label.slice(0, 40), reason: "text arrow glyph instead of a drawn arrow" });
        }
        return found;
      },
      { selector: CONTROL, glyphSource: GLYPH.source },
    );
    expect(offenders, `${route} has ${JSON.stringify(offenders)}`).toEqual([]);
  });
}
