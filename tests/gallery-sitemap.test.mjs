import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

test("the draft gallery is noindex and left out of the sitemap, while established pages stay listed", async () => {
  const html = await readFile("dist/gallery/index.html", "utf8");
  assert.match(html, /<meta name="robots" content="noindex">/);
  const files = (await readdir("dist")).filter((name) => /^sitemap-\d+\.xml$/.test(name));
  assert.ok(files.length > 0, "sitemap file is generated");
  const urls = (await Promise.all(files.map((name) => readFile(`dist/${name}`, "utf8")))).join("");
  assert.doesNotMatch(urls, /\/gallery\//);
  for (const page of ["/whats-on/", "/fundraising/", "/newsletter/"]) assert.ok(urls.includes(page), `${page} stays in the sitemap`);
});
