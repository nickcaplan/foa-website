import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { clubDays, clubNotes, clubProviders, clubs, clubsForYear } from "../src/lib/clubs.ts";

const visible = (html) => html
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "")
  .replace(/<[^>]+>/g, " ");

test("the spring clubs page lists every slot in the school's list", async () => {
  assert.equal(clubs.length, 17);
  assert.equal(clubProviders.length, 9);
  for (const day of clubDays) {
    assert.ok(clubs.some((club) => club.day === day), `${day} has at least one club`);
  }
});

test("every club says who can go, what it costs and how to book", async () => {
  for (const club of clubs) {
    const label = `${club.day} ${club.time} ${club.title}`;
    assert.ok(club.years.length > 0, `${label} has year groups`);
    for (const year of club.years) assert.ok(year >= 1 && year <= 6, `${label} year ${year} is a real year group`);
    assert.match(club.yearsLabel, /Year|All years/, `${label} has a plain year group label`);
    assert.ok(club.cost.trim().length > 0, `${label} has a cost`);
    assert.ok(club.booking.label.trim().length > 0, `${label} says how to book`);
    if (club.booking.href) assert.match(club.booking.href, /^(https:\/\/|mailto:)/, `${label} only links to a public https page or an approved booking address`);
  }
});

test("the page publishes year groups only, never a child", async () => {
  const html = await readFile("dist/clubs/index.html", "utf8");
  const text = visible(html);
  for (const name of ["Luca", "Zola", "Mark Josse", "Kieran"]) {
    assert.ok(!text.includes(name), `the page does not name ${name}`);
  }
  assert.match(text, /Who can go/);
});

test("the year filter is progressive: every club is listed in the HTML", async () => {
  const html = await readFile("dist/clubs/index.html", "utf8");
  for (const club of clubs) {
    assert.ok(html.includes(club.title), `${club.title} is in the built page`);
  }
  assert.match(html, /data-clubs-filter[^>]*hidden/, "the filter starts hidden until script runs");
  assert.match(html, /data-clubs-year/);
});

test("year group queries match the published slots", async () => {
  assert.equal(clubsForYear(1).length, 7);
  assert.equal(clubsForYear(4).length, 12);
  assert.equal(clubsForYear(6).length, 11);
  assert.ok(clubsForYear(6).every((club) => club.years.includes(6)));
});

test("the page states the term and that the FOA takes no bookings", async () => {
  const html = await readFile("dist/clubs/index.html", "utf8");
  const text = visible(html).replace(/\s+/g, " ");
  // Nick, 29 Dec: dates on the page read as ordinals.
  assert.match(text, /11th January 2027/);
  assert.match(text, /19th March 2027/);
  assert.match(text, /12th, 19th and 26th January, 2nd and 9th February/);
  assert.match(text, /The FOA does not take club bookings or payments/);
  assert.equal(clubNotes.length >= 1, true);
  // Nick, 29 Dec: nothing under "Worth knowing" may repeat a card or say where a fact came from.
  for (const note of clubNotes) assert.doesNotMatch(note, /flyer|letter|school.s list|unconfirmed/i);
});
