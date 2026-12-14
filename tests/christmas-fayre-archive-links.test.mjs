import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("Christmas Fayre archive keeps its dated wording without links to the retired pages", async () => {
  const html = await readFile("dist/newsletter/christmas-fayre-2026/index.html", "utf8");
  const article = html.match(/<article\b[^>]*\bid="newsletter-issue-christmas-fayre-2026"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(article, "the permanent issue renders its article");
  assert.doesNotMatch(article, /href="(?:https?:\/\/[^/]+)?\/(?:foa-website\/)?(?:events\/christmas-fayre-2026|christmas-fayre-volunteering|christmas-fayre-supporters)\/?["?#]/);
  for (const sentence of [
    "Details: Christmas Fayre event page",
    "We would love a few more helpers to run the stalls. Come and join in the fun, and sign up here: Christmas Fayre volunteering page",
    "Meet them all: Christmas Fayre supporters page",
  ]) assert.ok(article.includes(sentence), `preserves archive wording: ${sentence}`);
  assert.match(article, /href="\/(?:foa-website\/)?uniform\/"[^>]*>/, "unrelated links remain in the archive");
});
