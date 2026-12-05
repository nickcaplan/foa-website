import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const load = () => readFile(new URL("../dist/events/christmas-fayre-2026/index.html", import.meta.url), "utf8");

test("the Fayre page carries attractions, food and the map between the timeline and the raffle", async () => {
  const html = await load();
  const at = (id) => html.indexOf(`id="${id}"`);
  const ids = ["xmas-timeline-title", "xmas-attractions-title", "xmas-food-title", "xmas-map-title"];
  const pos = ids.map(at);
  assert.ok(pos.every((p) => p > 0), "all sections are present");
  assert.deepEqual([...pos].sort((a, b) => a - b), pos, "sections are in order");
  assert.ok(html.indexOf('id="xmas-areas-title"') > pos[3], "help areas follow the map");
});

test("the food copy spells fizz correctly, the opening line has entry details and there is no how-to-pay section", async () => {
  const html = await load();
  assert.match(html, /mulled wine and fizz/);
  assert.doesNotMatch(html, /andfizz/);
  assert.match(html, /Tickets on the door, card only/);
  assert.match(html, /fayre-map-2026\.webp/);
  assert.doesNotMatch(html, /xmas-pay-title|fayre-pay|How to pay/);
});
