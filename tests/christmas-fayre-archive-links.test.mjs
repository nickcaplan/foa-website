import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("Christmas Fayre archive drops the retired-page copy and keeps the dated wording", async () => {
  const html = await readFile("dist/newsletter/christmas-fayre-2026/index.html", "utf8");
  const article = html.match(/<article\b[^>]*\bid="newsletter-issue-christmas-fayre-2026"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(article, "the permanent issue renders its article");
  assert.doesNotMatch(article, /href="(?:https?:\/\/[^/]+)?\/(?:foa-website\/)?(?:events\/christmas-fayre-2026|christmas-fayre-volunteering|christmas-fayre-supporters)\/?["?#]/);
  // Nick, 16 Dec 2026: remove the copy tied to the retired pages, not plain-text it.
  for (const removed of [
    "Details: Christmas Fayre event page",
    "Christmas Fayre volunteering page",
    "Christmas Fayre supporters page",
  ]) assert.ok(!article.includes(removed), `retired-page copy removed: ${removed}`);
  assert.ok(article.includes("We would love a few more helpers to run the stalls."), "surrounding archive content preserved");
  assert.ok(!article.includes("sign up here"), "retired call to action removed");
  assert.match(article, /href="\/(?:foa-website\/)?uniform\/"[^>]*>/, "unrelated links remain in the archive");
});
