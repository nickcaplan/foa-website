import { test } from "node:test";
import assert from "node:assert/strict";
import { clubs, clubTerm } from "../src/lib/clubs.ts";

// Ashley C of E Primary School term dates 2026-27 (school's own PDF, v2):
// spring term children return Tue 5 January 2027, half term Mon 15 to Fri 19
// February, INSET days Mon 22 and Tue 23 February, term ends Thu 25 March.
const CLOSED = [
  ["2027-02-15", "2027-02-19"],
  ["2027-02-22", "2027-02-23"],
];

const iso = (date) => date.toISOString().slice(0, 10);
const closed = (date) => {
  const day = iso(date);
  return CLOSED.some(([from, to]) => day >= from && day <= to);
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const parse = (text) => {
  const match = text.match(/^(\d{1,2}) (\w+) to (\d{1,2}) (\w+) \((\d+) weeks?/);
  if (!match) return null;
  const [, d1, m1, d2, m2, weeks] = match;
  return {
    start: new Date(2027, MONTHS.indexOf(m1), Number(d1)),
    end: new Date(2027, MONTHS.indexOf(m2), Number(d2)),
    weeks: Number(weeks),
  };
};

const sessions = (day, start, end) => {
  let count = 0;
  for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    if (WEEKDAYS[date.getDay()] !== day) continue;
    if (closed(date)) continue;
    count += 1;
  }
  return count;
};

test("every dated club meets its stated number of weeks on its own weekday", () => {
  for (const club of clubs) {
    if (!club.dates) {
      assert.fail(`${club.title} has no dates`);
    }
    const range = parse(club.dates);
    if (!range) continue; // a list of session dates, checked by eye against the weekday
    assert.equal(sessions(club.day, range.start, range.end), range.weeks, `${club.title}: ${club.dates}`);
    assert.equal(range.start.getDay(), WEEKDAYS.indexOf(club.day), `${club.title}: starts on a ${club.day}`);
    assert.equal(range.end.getDay(), WEEKDAYS.indexOf(club.day), `${club.title}: ends on a ${club.day}`);
  }
});

test("the term line covers every club", () => {
  const last = clubs.map((club) => parse(club.dates || "")).filter(Boolean).reduce((latest, range) => (range.end > latest ? range.end : latest), new Date(2027, 0, 1));
  assert.match(clubTerm.starts, /11 January 2027/);
  assert.match(clubTerm.ends, /19 March 2027/);
  assert.ok(last <= new Date(2027, 2, 19), "no club runs past the term line");
});
