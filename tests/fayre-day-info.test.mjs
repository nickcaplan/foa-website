import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const load = () => readFile(new URL("../dist/events/christmas-fayre-2026/index.html", import.meta.url), "utf8");

test("the Fayre page carries attractions, food, how to pay and the map between the timeline and the raffle", async () => {
  const html = await load();
  const at = (id) => html.indexOf(`id="${id}"`);
  const ids = ["xmas-timeline-title", "xmas-attractions-title", "xmas-food-title", "xmas-pay-title", "xmas-map-title"];
  const pos = ids.map(at);
  assert.ok(pos.every((p) => p > 0), "all sections are present");
  assert.deepEqual([...pos].sort((a, b) => a - b), pos, "sections are in order");
  assert.ok(html.indexOf('id="xmas-raffle-title"') > pos[4], "raffle follows the map");
});

test("the how-to-pay table has 13 rows and the food copy spells fizz correctly", async () => {
  const html = await load();
  const table = html.match(/<table[^>]*fayre-pay[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  assert.equal([...table.matchAll(/<tr[^>]*><th scope="row"[^>]*>/g)].length, 13);
  assert.match(html, /mulled wine and fizz/);
  assert.doesNotMatch(html, /andfizz/);
  assert.match(html, /Tickets on the door, card only/);
  assert.match(html, /fayre-map-2026\.webp/);
});
