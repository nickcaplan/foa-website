import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const load = () => readFile(new URL("../dist/events/christmas-fayre-2026/index.html", import.meta.url), "utf8");

test("the attractions and how-to-pay sections are retired from the Fayre page", async () => {
  // Nick, 6 Dec 2026: the Christmas Fayre copy is removed; only supporters remain.
  const html = await load();
  assert.doesNotMatch(html, /xmas-attractions-title|fayre-day-info|Magical attractions/);
  assert.doesNotMatch(html, /xmas-pay-title|fayre-pay|How to pay/);
});

test("the food and map sections are retired from the post-event page", async () => {
  const html = await load();
  assert.doesNotMatch(html, /xmas-food-title|xmas-map-title|fayre-map-2026\.webp/);
});
