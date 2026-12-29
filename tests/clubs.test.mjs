import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { clubDays, clubNotes, clubProviders, clubs, clubsForYear } from "../src/lib/clubs.ts";

const visible = (html) => html
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "")
  .replace(/<[^>]+>/g, " ");

test("the spring clubs page lists every slot in the school's list", async () => {
  assert.equal(clubs.length, 19);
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
  assert.match(text, /For\s+Years|For\s+All years|For\s+Year \d/, "every card says who it is for");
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
  assert.equal(clubsForYear(3).length, 12);
  assert.equal(clubsForYear(4).length, 12);
  assert.equal(clubsForYear(6).length, 11);
  assert.ok(clubsForYear(6).every((club) => club.years.includes(6)));
});

test("every cost line states the number of sessions the card's dates give", () => {
  for (const club of clubs) {
    const label = `${club.day} ${club.title}`;
    assert.ok(Number.isInteger(club.sessions), `${label} has a session count`);
    // A provider that publishes only a per-session price is quoted that way; the
    // page never multiplies it into a term total nobody gave.
    const perSession = /a session/i.test(club.cost);
    const termTotal = new RegExp(`for ${club.sessions} (weeks?|sessions?)\\b`).test(club.cost);
    assert.ok(termTotal || perSession, `${label}: "${club.cost}" states either the term total or a per-session price`);
    if (perSession) assert.doesNotMatch(club.cost, /£\d[\d.,]*\s*for\s*\d+/, `${label}: a per-session price carries no multiplied-up total`);
  }
});

test("every club says whether it runs before school or during the school day", () => {
  for (const club of clubs) {
    const label = `${club.day} ${club.time} ${club.title}`;
    assert.ok(club.when === "before" || club.when === "during", `${label} says when it runs`);
    // A club that starts at 8am runs before the school day; anything later is inside it.
    assert.equal(club.when === "before", club.time.startsWith("8:00"), `${label}: ${club.when} matches its start time`);
  }
  assert.equal(clubs.filter((club) => club.when === "before").length, 9);
  assert.equal(clubs.filter((club) => club.when === "during").length, 10);
});

test("the page states the term and that the FOA takes no bookings", async () => {
  const html = await readFile("dist/clubs/index.html", "utf8");
  const text = visible(html).replace(/\s+/g, " ");
  // Nick, 29 Dec: dates on the page read as ordinals. The hero carries the
  // term and the title only; the dates themselves live on the cards.
  assert.match(text, /Spring term 2027/);
  assert.match(text, /11th January to 15th March/);
  assert.match(text, /19th March/);
  assert.match(text, /12th, 19th and 26th January, 2nd and 9th February/);
  assert.match(text, /The FOA does not take club bookings or payments/);
  // Nick, 29 Dec: the hero carries the title only, no intro paragraph.
  assert.ok(!text.includes("Outside providers"), "the page has no intro paragraph");
  assert.ok(!text.includes("Book direct"), "the page has no intro paragraph");
  assert.equal(clubNotes.length >= 1, true);
  // Nick, 29 Dec: nothing under "Worth knowing" may repeat a card or say where a fact came from.
  for (const note of clubNotes) assert.doesNotMatch(note, /flyer|letter|school.s list|unconfirmed/i);
});
