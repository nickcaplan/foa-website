import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const base = (process.env.BASE_PATH || "/").replace(/\/$/, "");

test("the homepage shows the standalone grotto after the Fayre and before fundraising", async () => {
  const html = await readFile("dist/index.html", "utf8");
  const section = html.match(/<section\b[^>]*aria-labelledby="homepage-grotto-title"[^>]*>([\s\S]*?)<\/section>/);
  assert.ok(section, "the grotto section exists");
  assert.ok(html.indexOf("data-homepage-thanks") < section.index && section.index < html.indexOf('class="fundraising-update"'));
  assert.match(section[1], /datetime="2026-12-14"[^>]*>Monday 14th December 2026</);
  assert.match(section[1], /id="homepage-grotto-title"[^>]*>Thank you to all the Elves<\/h2>[\s\S]*?datetime="2026-12-14"/);
  assert.match(section[1], /<figcaption[^>]*>Together at Santa&#39;s Grotto<\/figcaption>/);
  const images = [...section[1].matchAll(/<img\b[^>]*>/g)].map(([img]) => img);
  assert.equal(images.length, 2);
  for (const [index, slug] of ["grotto-group", "grotto-santa"].entries()) {
    const img = images[index];
    assert.ok(img.includes(`srcset="${base}/events/${slug}-480.webp 480w, ${base}/events/${slug}-960.webp 960w"`));
    assert.match(img, /width="960" height="720" alt="[^\"]+" loading="lazy"/);
    for (const width of [480, 960]) {
      const asset = await readFile(`dist/events/${slug}-${width}.webp`);
      assert.ok(asset.length < 120 * 1024, "each candidate is under 120 KiB");
    }
  }
});
