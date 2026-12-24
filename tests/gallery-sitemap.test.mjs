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

test("the gallery shares a named FOA card without selecting an event photograph", async () => {
  const html = await readFile("dist/gallery/index.html", "utf8");
  const og = (name) => html.match(new RegExp(`property="og:${name}" content="([^"]+)"`))?.[1];
  const twitter = (name) => html.match(new RegExp(`name="twitter:${name}" content="([^"]+)"`))?.[1];
  for (const name of ["title", "description", "image", "image:alt"]) {
    assert.ok(og(name), `gallery has an OG ${name}`);
    assert.equal(twitter(name), og(name));
  }
  assert.match(og("title"), /^Photo gallery \| The Friends of Ashley$/);
  assert.match(og("description"), /^Photos from The Friends of Ashley events\.$/);
  assert.match(new URL(og("image")).pathname, /\/social\/gallery-v1\.jpg$/);
  assert.match(new URL(og("url")).pathname, /\/gallery\/$/);
  assert.equal(html.match(/rel="canonical" href="([^"]+)"/)?.[1], og("url"));
});
