import { test } from "node:test";
import assert from "node:assert/strict";
import { ordinal, withOrdinals } from "../scripts/ordinals.mjs";

test("day numbers take the right ordinal suffix", () => {
  const cases = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 9: "9th", 11: "11th", 12: "12th", 13: "13th", 21: "21st", 22: "22nd", 23: "23rd", 26: "26th", 31: "31st" };
  for (const [day, expected] of Object.entries(cases)) assert.equal(ordinal(day), expected);
});

test("dates before a month take ordinals, including lists and ranges", () => {
  assert.equal(withOrdinals("11 January 2027"), "11th January 2027");
  assert.equal(withOrdinals("18 March 2027"), "18th March 2027");
  assert.equal(withOrdinals("12, 19 and 26 January, 2 and 9 February (5 sessions)"), "12th, 19th and 26th January, 2nd and 9th February (5 sessions)");
  assert.equal(withOrdinals("11 January to 15 March"), "11th January to 15th March");
  assert.equal(withOrdinals("Starts 12 January, then term time"), "Starts 12th January, then term time");
  assert.equal(withOrdinals("Restarts 14 January"), "Restarts 14th January");
});

test("numbers that are not dates are left alone", () => {
  assert.equal(withOrdinals("13 January to 10 March (8 weeks)"), "13th January to 10th March (8 weeks)");
  assert.equal(withOrdinals("5 sessions, £70 for 5 sessions"), "5 sessions, £70 for 5 sessions");
  assert.equal(withOrdinals("Year 6, 9 providers, 17 clubs"), "Year 6, 9 providers, 17 clubs");
  assert.equal(withOrdinals("All clubs finish by 18 March"), "All clubs finish by 18th March");
});
