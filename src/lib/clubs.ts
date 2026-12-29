// Spring term 2027 external clubs at Ashley, published for parents.
// Source: the school's spring clubs email of 28 December 2026 (its French
// section lists two Thursday classes and two Friday ones), checked 29 December 2026.
// Year groups are the only "who can go" detail published: no child names, no
// individual bookings and no clash advice about a particular child.

export const clubTerm = {
  label: "Spring term 2027",
  starts: "11 January 2027",
  ends: "19 March 2027",
} as const;

export const clubDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

export type ClubDay = (typeof clubDays)[number];

/** When in the school day a club runs, which the page's third filter uses. */
export const clubWhens = ["before", "during"] as const;

export type ClubWhen = (typeof clubWhens)[number];

export interface ClubBooking {
  /** Text shown after "Book". */
  label: string;
  /** Where to book: a public provider page, or the provider's own booking
   *  address, which the page shows as the link a parent needs. */
  href?: string;
}

export interface Club {
  day: ClubDay;
  /** Before school starts, or inside the school day (lunchtime). */
  when: ClubWhen;
  time: string;
  title: string;
  provider: string;
  /** Year groups that can attend, used by the page's year filter. */
  years: number[];
  yearsLabel: string;
  /** The dates as they read on the card: a range, or a list of sessions. */
  dates?: string;
  /** Sessions in the term, which the cost line states and a test recounts. */
  sessions?: number;
  cost: string;
  booking: ClubBooking;
  note?: string;
}

const futureChamps = "https://futurechampscoaching.co.uk/schools/1";
const kgCoaching = "https://kgcoaching.uk/";
const spanish = "https://spanishamigos.co.uk/book-a-class";
const miniDance = "https://minidanceperformers.com/book-online";
const french = "https://madam-brant.com/";

export const clubs: Club[] = [
  {
    day: "Monday",
    when: "before",
    time: "8:00 - 8:45am",
    title: "Tag Rugby",
    provider: "Future Champs",
    years: [3, 4, 5, 6],
    yearsLabel: "Years 3 to 6",
    dates: "11 January to 15 March",
    sessions: 8,
    cost: "£72 for 8 weeks",
    booking: { label: "Future Champs", href: futureChamps },
  },
  {
    day: "Monday",
    when: "during",
    time: "12:15 - 1:00pm",
    title: "Drama",
    provider: "Theatre Works, at the Harmony Centre",
    years: [3, 4, 5, 6],
    yearsLabel: "Years 3 to 6",
    dates: "11 January to 15 March",
    sessions: 8,
    cost: "£72 for 8 weeks",
    booking: { label: "Theatre Works", href: "https://theatreworks.biz/classes" },
  },
  {
    day: "Tuesday",
    when: "before",
    time: "8:00 - 8:45am",
    title: "Cross Country",
    provider: "Future Champs",
    years: [3, 4, 5, 6],
    yearsLabel: "Years 3 to 6",
    dates: "12 January to 16 March",
    sessions: 8,
    cost: "£72 for 8 weeks",
    booking: { label: "Future Champs", href: futureChamps },
  },
  {
    day: "Tuesday",
    when: "before",
    time: "8:00 - 8:45am",
    title: "Mini Dance",
    provider: "Mini Dance Performers",
    years: [1, 2],
    yearsLabel: "Years 1 and 2",
    dates: "12 January to 16 March",
    sessions: 8,
    cost: "£76 for 8 weeks",
    booking: { label: "Mini Dance Performers", href: miniDance },
  },
  {
    day: "Tuesday",
    when: "during",
    time: "11:30am - 12:15pm",
    title: "Art Club, Years 1 and 2",
    provider: "Our Art Club",
    years: [1, 2],
    yearsLabel: "Years 1 and 2",
    dates: "12, 19 and 26 January, 2 and 9 February",
    sessions: 5,
    cost: "£70 for 5 sessions",
    booking: { label: "ourartclub4fun@gmail.com", href: "mailto:ourartclub4fun@gmail.com" },
  },
  {
    day: "Tuesday",
    when: "during",
    time: "12:15 - 1:00pm",
    title: "Art Club, Years 3 to 6",
    provider: "Our Art Club",
    years: [3, 4, 5, 6],
    yearsLabel: "Years 3 to 6",
    dates: "12, 19 and 26 January, 2 and 9 February",
    sessions: 5,
    cost: "£70 for 5 sessions",
    booking: { label: "ourartclub4fun@gmail.com", href: "mailto:ourartclub4fun@gmail.com" },
  },
  {
    day: "Wednesday",
    when: "before",
    time: "8:00 - 8:45am",
    title: "Tennis",
    provider: "Future Champs",
    years: [3, 4, 5, 6],
    yearsLabel: "Years 3 to 6",
    dates: "13 January to 17 March",
    sessions: 9,
    cost: "£81 for 9 weeks",
    booking: { label: "Future Champs", href: futureChamps },
  },
  {
    day: "Wednesday",
    when: "before",
    time: "8:00 - 8:45am",
    title: "Cheerleading",
    provider: "Primary Moves Dance",
    years: [2, 3, 4, 5, 6],
    yearsLabel: "Years 2 to 6",
    dates: "13 January to 10 March",
    sessions: 8,
    cost: "£56 for 8 weeks",
    booking: { label: "Primary Moves Dance", href: "https://primary-moves-dance.classforkids.io/info/158" },
  },
  {
    day: "Wednesday",
    when: "during",
    time: "11:30am - 12:15pm",
    title: "Spanish, infants",
    provider: "Spanish Amigos",
    years: [1, 2],
    yearsLabel: "Years 1 and 2",
    dates: "13 January to 17 March",
    sessions: 9,
    cost: "£108 for 9 weeks returning students, £124.99 first-timers, including the activity book and CD",
    booking: { label: "Spanish Amigos", href: spanish },
  },
  {
    day: "Wednesday",
    when: "during",
    time: "12:15 - 1:00pm",
    title: "Spanish, juniors",
    provider: "Spanish Amigos",
    years: [3, 4, 5, 6],
    yearsLabel: "Years 3 to 6",
    dates: "13 January to 17 March",
    sessions: 9,
    cost: "£108 for 9 weeks returning students, £124.99 first-timers",
    booking: { label: "Spanish Amigos", href: spanish },
  },
  {
    day: "Wednesday",
    when: "during",
    time: "12:15 - 1:00pm",
    title: "Mini Dance",
    provider: "Mini Dance Performers",
    years: [3, 4, 5],
    yearsLabel: "Years 3 to 5",
    dates: "13 January to 17 March",
    sessions: 9,
    cost: "£85.50 for 9 weeks",
    booking: { label: "Mini Dance Performers", href: miniDance },
  },
  {
    day: "Thursday",
    when: "before",
    time: "8:00 - 8:45am",
    title: "Chess",
    provider: "Surrey Kings",
    years: [2, 3, 4, 5, 6],
    yearsLabel: "Years 2 to 6",
    dates: "14 January to 18 March",
    sessions: 9,
    cost: "£70 for 9 weeks",
    booking: { label: "markjosse@hotmail.com", href: "mailto:markjosse@hotmail.com" },
    note: "No session on 18 February. Paid by bank transfer; the provider sends the details with the booking request.",
  },
  {
    day: "Thursday",
    when: "before",
    time: "8:00 - 8:45am",
    title: "Tag Rugby",
    provider: "KG Coaching",
    years: [1, 2, 3, 4, 5, 6],
    yearsLabel: "All years",
    dates: "14 January to 18 March",
    sessions: 9,
    // The provider publishes a starting price per session, not a term total:
    // the page must not multiply it up into a figure nobody quoted.
    cost: "From £7.50 a session",
    booking: { label: "KG Coaching", href: kgCoaching },
  },
  {
    day: "Thursday",
    when: "before",
    time: "8:00 - 8:45am",
    title: "Football",
    provider: "Future Champs",
    years: [1, 2],
    yearsLabel: "Years 1 and 2",
    dates: "14 January to 18 March",
    sessions: 9,
    cost: "£81 for 9 weeks",
    booking: { label: "Future Champs", href: futureChamps },
  },
  {
    day: "Thursday",
    when: "during",
    time: "11:30am - 12:00pm",
    title: "French, Year 2",
    provider: "Mrs Brant",
    years: [2],
    yearsLabel: "Year 2",
    dates: "14 January to 18 March",
    sessions: 9,
    cost: "£81 for 9 weeks, plus £30 for the activity book and audio for new starters",
    booking: { label: "Protege Francais", href: french },
  },
  {
    day: "Thursday",
    when: "during",
    time: "12:15 - 12:45pm",
    title: "French, Year 3",
    provider: "Mrs Brant",
    years: [3],
    yearsLabel: "Year 3",
    dates: "14 January to 18 March",
    sessions: 9,
    cost: "£81 for 9 weeks, plus £30 for new starters",
    booking: { label: "Protege Francais", href: french },
  },
  {
    day: "Friday",
    when: "before",
    time: "8:00 - 8:45am",
    title: "Netball",
    provider: "Future Champs",
    years: [1, 2, 3, 4, 5, 6],
    yearsLabel: "Years 1 to 6",
    dates: "15 January to 19 March",
    sessions: 9,
    cost: "£81 for 9 weeks",
    booking: { label: "Future Champs", href: futureChamps },
  },
  {
    day: "Friday",
    when: "during",
    time: "11:30am - 12:00pm",
    title: "French, Year 1",
    provider: "Mrs Brant",
    years: [1],
    yearsLabel: "Year 1",
    dates: "15 January to 19 March",
    sessions: 9,
    cost: "£81 for 9 weeks, plus £30 for the activity book and audio for new starters",
    booking: { label: "Protege Francais", href: french },
  },
  {
    day: "Friday",
    when: "during",
    time: "12:15 - 12:45pm",
    title: "French, Years 4 to 6",
    provider: "Mrs Brant",
    years: [4, 5, 6],
    yearsLabel: "Years 4 to 6",
    dates: "15 January to 19 March",
    sessions: 9,
    cost: "£81 for 9 weeks, plus £30 for new starters",
    booking: { label: "Protege Francais", href: french },
  },
];

export const clubProviders = [...new Set(clubs.map((club) => club.provider))];

export const clubsOn = (day: ClubDay) => clubs.filter((club) => club.day === day);

export const clubsForYear = (year: number) => clubs.filter((club) => club.years.includes(year));

export const clubYearGroups = [1, 2, 3, 4, 5, 6] as const;

export const clubNotes = [
  "The FOA does not take club bookings or payments.",
  "Future Champs also runs pay-as-you-go lunchtime clubs at Ashley at £3 a day: Years 1 and 2 11:30am - 12:15pm, Years 3 to 6 12:15 - 1:10pm.",
];
