// Dates on the clubs page read as ordinals ("11th January", "2nd and 9th February").
// Applied to the published date strings at render time, so the source data stays
// readable and every date on the page gets the same treatment.
const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December";

export const ordinal = (day) => {
  const n = Number(day);
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th";
  return `${n}${suffix}`;
};

const LIST = new RegExp(`\\b(\\d{1,2}(?:\\s*(?:,|and)\\s*\\d{1,2})*)(\\s+(?:${MONTHS})\\b)`, "g");

export const withOrdinals = (text) =>
  text.replace(LIST, (_match, numbers, month) => numbers.replace(/\d{1,2}/g, (day) => ordinal(day)) + month);
