import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const pdf = "assets/events/christmas-fayre-2026-event-guide.pdf";
const guideLink = (html) => html.match(/<a[^>]*data-event-guide[^>]*>[\s\S]*?<\/a>/)?.[0];

test("Event guide PDF is published and light enough for a phone", async () => {
  const bytes = await readFile(pdf);
  assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
  assert.ok((await stat(pdf)).size < 2 * 1024 * 1024, "guide stays under 2 MB");
});

test("Fayre page hero has a Event guide button that links to the PDF and expires after the event", async () => {
  const html = await readFile("dist/events/christmas-fayre-2026/index.html", "utf8");
  const hero = html.slice(html.indexOf('<div class="narnia-landscape__actions"'));
  const actions = hero.slice(0, hero.indexOf("</div>"));
  assert.equal((actions.match(/<a /g) ?? []).length, 1);
  const link = guideLink(actions);
  assert.ok(link, "guide button present");
  assert.match(link, /christmas-fayre-2026-event-guide\.pdf/);
  assert.match(link, /type="application\/pdf"/);
  assert.match(link, /data-expires-on="2026-12-06"/);
  assert.match(link, /\(PDF, 1\.9 MB\)/);
  assert.doesNotMatch(link, /target=/, "opens in place so iPhone Safari shows its PDF viewer");
});

test("homepage no longer carries the expired guide row or a hero guide button", async () => {
  const html = await readFile("dist/index.html", "utf8");
  assert.ok(!guideLink(html), "guide row removed once the Fayre has ended");
  assert.doesNotMatch(html, /data-event-guide/);
});
