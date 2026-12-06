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

test("homepage no longer carries the expired guide row or a hero guide button", async () => {
  const html = await readFile("dist/index.html", "utf8");
  assert.ok(!guideLink(html), "guide row removed once the Fayre has ended");
  assert.doesNotMatch(html, /data-event-guide/);
});
