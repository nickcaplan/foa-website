// Spring term 2027 external clubs at Ashley, published for parents.
// Source: the school's spring clubs information for parents, checked 29 December 2026.
// Year groups are the only "who can go" detail published: no child names, no
// individual bookings and no clash advice about a particular child.

export const clubTerm = {
  label: "Spring term 2027",
  starts: "11 January 2027",
  ends: "18 March 2027",
} as const;

export const clubDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

export type ClubDay = (typeof clubDays)[number];

export interface ClubBooking {
  /** Text shown after "Book". */
  label: string;
  /** A public web page for the provider. Providers that only take bookings by
   *  email are described in words: the site publishes only approved FOA
   *  addresses, never a third party's. */
  href?: string;
}

export interface Club {
  day: ClubDay;
  time: string;
  title: string;
  provider: string;
  /** Year groups that can attend, used by the page's year filter. */
  years: number[];
  yearsLabel: string;
  dates?: string;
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
    time: "8:00 - 8:45am",
    title: "Tag Rugby",
    provider: "Future Champs",
    years: [3, 4, 5, 6],
    yearsLabel: "Years 3 to 6",
    cost: "£72 a term",
    booking: { label: "Future Champs", href: futureChamps },
  },
  {
    day: "Monday",
    time: "12:15 - 1:00pm",
    title: "Drama",
    provider: "Theatre Works, at the Harmony Centre",
    years: [3, 4, 5, 6],
    yearsLabel: "Years 3 to 6",
    dates: "11 January to 15 March",
    cost: "£72",
    booking: { label: "Theatre Works", href: "https://theatreworks.biz/classes" },
    note: "No Key Stage 1 group this term.",
  },
  {
    day: "Tuesday",
    time: "8:00 - 8:45am",
    title: "Cross Country",
    provider: "Future Champs",
    years: [3, 4, 5, 6],
    yearsLabel: "Key Stage 2, Years 3 to 6",
    cost: "£72 a term",
    booking: { label: "Future Champs", href: futureChamps },
  },
  {
    day: "Tuesday",
    time: "8:00 - 8:45am",
    title: "Mini Dance",
    provider: "Mini Dance Performers",
    years: [1, 2],
    yearsLabel: "Years 1 and 2",
    dates: "Starts 12 January, then term time",
    cost: "£76",
    booking: { label: "Mini Dance Performers", href: miniDance },
  },
  {
    day: "Tuesday",
    time: "11:30am - 12:15pm",
    title: "Art Club, Key Stage 1",
    provider: "Our Art Club",
    years: [1, 2],
    yearsLabel: "Years 1 and 2",
    dates: "12, 19 and 26 January, 2 and 9 February (5 sessions)",
    cost: "£70 for 5 sessions",
    booking: { label: "ourartclub4fun@gmail.com", href: "mailto:ourartclub4fun@gmail.com" },
  },
  {
    day: "Tuesday",
    time: "12:15 - 1:00pm",
    title: "Art Club, Key Stage 2",
    provider: "Our Art Club",
    years: [3, 4, 5, 6],
    yearsLabel: "Years 3 to 6",
    dates: "12, 19 and 26 January, 2 and 9 February (5 sessions)",
    cost: "£70 for 5 sessions",
    booking: { label: "ourartclub4fun@gmail.com", href: "mailto:ourartclub4fun@gmail.com" },
  },
  {
    day: "Wednesday",
    time: "8:00 - 8:45am",
    title: "Tennis",
    provider: "Future Champs",
    years: [3, 4, 5, 6],
    yearsLabel: "Key Stage 2, Years 3 to 6",
    cost: "£81 a term",
    booking: { label: "Future Champs", href: futureChamps },
  },
  {
    day: "Wednesday",
    time: "8:00 - 8:45am",
    title: "Cheerleading",
    provider: "Primary Moves Dance",
    years: [2, 3, 4, 5, 6],
    yearsLabel: "Years 2 to 6",
    dates: "13 January to 10 March (8 weeks)",
    cost: "£56, which is £7 a class",
    booking: { label: "Primary Moves Dance", href: "https://primary-moves-dance.classforkids.io/info/158" },
  },
  {
    day: "Wednesday",
    time: "11:30am - 12:15pm",
    title: "Spanish, infants",
    provider: "Spanish Amigos",
    years: [1, 2],
    yearsLabel: "Years 1 and 2",
    dates: "13 January to 17 March (9 weeks)",
    cost: "£108 returning students, £124.99 first-timers, including the activity book and CD",
    booking: { label: "Spanish Amigos", href: spanish },
  },
  {
    day: "Wednesday",
    time: "12:15 - 1:00pm",
    title: "Spanish, juniors",
    provider: "Spanish Amigos",
    years: [3, 4, 5, 6],
    yearsLabel: "Key Stage 2, Years 3 to 6",
    dates: "13 January to 17 March (9 weeks)",
    cost: "£108 returning students, £124.99 first-timers",
    booking: { label: "Spanish Amigos", href: spanish },
    note: "Listed on the Spanish Amigos flyer.",
  },
  {
    day: "Wednesday",
    time: "12:15 - 1:00pm",
    title: "Mini Dance",
    provider: "Mini Dance Performers",
    years: [3, 4, 5],
    yearsLabel: "Years 3 to 5",
    dates: "Starts 13 January, then term time",
    cost: "£85.50",
    booking: { label: "Mini Dance Performers", href: miniDance },
  },
  {
    day: "Thursday",
    time: "8:00 - 8:45am",
    title: "Chess",
    provider: "Surrey Kings",
    years: [2, 3, 4, 5, 6],
    yearsLabel: "Years 2 to 6",
    dates: "14 January to 18 March (9 weeks, no session 18 February)",
    cost: "£70 for 9 weeks",
    booking: { label: "Booked through the school" },
    note: "Paid by bank transfer; the provider sends the details with the booking request.",
  },
  {
    day: "Thursday",
    time: "8:00 - 8:45am",
    title: "Tag Rugby",
    provider: "KG Coaching",
    years: [1, 2, 3, 4, 5, 6],
    yearsLabel: "All years",
    dates: "14 January to 18 March (9 sessions)",
    cost: "From £7.50 a session, about £67.50 for the term",
    booking: { label: "KG Coaching", href: kgCoaching },
  },
  {
    day: "Thursday",
    time: "8:00 - 8:45am",
    title: "Football",
    provider: "Future Champs",
    years: [1, 2],
    yearsLabel: "Key Stage 1, Years 1 and 2",
    cost: "£81 a term",
    booking: { label: "Future Champs", href: futureChamps },
  },
  {
    day: "Friday",
    time: "8:00 - 8:45am",
    title: "Netball",
    provider: "Future Champs",
    years: [1, 2, 3, 4, 5, 6],
    yearsLabel: "Years 1 to 6",
    cost: "£81 a term",
    booking: { label: "Future Champs", href: futureChamps },
  },
  {
    day: "Friday",
    time: "11:30am - 12:00pm",
    title: "French, Year 1",
    provider: "Mrs Brant",
    years: [1],
    yearsLabel: "Year 1",
    dates: "11 January to 15 March (9 weeks)",
    cost: "£81 a term, plus £30 for the activity book and audio for new starters",
    booking: { label: "Protege Francais", href: french },
  },
  {
    day: "Friday",
    time: "12:15 - 12:45pm",
    title: "French, Years 4 to 6",
    provider: "Mrs Brant",
    years: [4, 5, 6],
    yearsLabel: "Years 4 to 6",
    dates: "11 January to 15 March (9 weeks)",
    cost: "£81 a term, plus £30 for new starters",
    booking: { label: "Protege Francais", href: french },
  },
];

export const clubProviders = [...new Set(clubs.map((club) => club.provider))];

export const clubsOn = (day: ClubDay) => clubs.filter((club) => club.day === day);

export const clubsForYear = (year: number) => clubs.filter((club) => club.years.includes(year));

export const clubYearGroups = [1, 2, 3, 4, 5, 6] as const;

export const clubNotes = [
  "Book direct with each provider. The FOA does not take club bookings or payments.",
  "Chess is £70 for the nine-week term and runs on Thursdays from 14 January to 18 March, with no session in half term on 18 February. Payment is by bank transfer, arranged with the provider when the place is requested.",
  "Future Champs and Mini Dance give start dates only. All clubs finish by 18 March, the end of term.",
  "Our Art Club takes bookings by email at ourartclub4fun@gmail.com. The school's letter gives no booking address for chess, which it lists as booked through the school.",
  "Future Champs also runs pay-as-you-go lunchtime clubs at Ashley at £3 a day, Key Stage 1 11:30am - 12:15pm and Key Stage 2 12:15 - 1:10pm. These are not in the school's club list.",
];
