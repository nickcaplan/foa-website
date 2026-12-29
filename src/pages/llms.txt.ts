import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

// Public pages only, in the order the site presents them. Preview routes, the
// photo gallery and anything else marked noindex stay out of this file. Keep
// this list equal to the public pages in the sitemap.
const PAGES = [
  { label: "Home", path: "/", summary: "the latest news, the current fundraising total and upcoming events" },
  { label: "What's On", path: "/whats-on/", summary: "school events, term by term, with dates and details" },
  { label: "Spring clubs", path: "/clubs/", summary: "outside clubs at Ashley for the spring term, with times, year groups, costs and how to book" },
  { label: "Newsletter", path: "/newsletter/", summary: "the FOA newsletter, including the current issue and the archive" },
  { label: "Fundraising", path: "/fundraising/", summary: "what has been raised, what it pays for and this year's spending priorities" },
  { label: "Get Involved", path: "/get-involved/", summary: "ways to volunteer, attend meetings and support the FOA" },
  { label: "Pre-loved Uniform", path: "/uniform/", summary: "buying and donating second-hand uniform, with prices and sale dates" },
  { label: "Committee", path: "/committee/", summary: "the current committee and the roles still open" },
  { label: "About the FOA", path: "/about/", summary: "what the FOA does and the difference it makes" },
  { label: "Meeting Minutes", path: "/meeting-minutes/", summary: "approved minutes from FOA meetings" },
  { label: "Contact", path: "/contact/", summary: "the shared committee inbox and an online contact form" },
  { label: "Privacy Notice", path: "/privacy/", summary: "how the site handles enquiries and optional analytics cookies" },
  { label: "Reps Hub", path: "/reps/", summary: "messages for class representatives to copy and share" },
];

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL("https://www.thefriendsofashley.org");
  // Every published issue has its own page and its own sitemap entry, so each
  // is listed here too. Reading the collection keeps the two in step.
  const issues = (await getCollection("newsletters"))
    .sort((a, b) => (b.data.published?.valueOf() ?? 0) - (a.data.published?.valueOf() ?? 0));
  const url = (path: string) => new URL(path, base).href;
  const lines = [
    "# The Friends of Ashley",
    "",
    "> The parent teacher association for Ashley C of E Primary School in Walton-on-Thames, Surrey. Registered charity 1024028.",
    "",
    `This file lists the public pages of ${url("/")} for language models and other automated readers. Everything listed is public. Preview and photo gallery pages are not listed.`,
    "",
    "## Pages",
    "",
    ...PAGES.map(({ label, path, summary }) => `- [${label}](${url(path)}): ${summary}`),
    "",
    "## Newsletter issues",
    "",
    ...issues.map((issue) => {
      const published = issue.data.published
        ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(issue.data.published)
        : "";
      return `- [${issue.data.title}](${url(`/newsletter/${issue.id}/`)})${published ? `: ${published}` : ""}`;
    }),
    "",
    "## Elsewhere",
    "",
    "- [Donate via JustGiving](https://www.justgiving.com/charity/Friends-of-Ashley)",
    "- [Instagram](https://www.instagram.com/thefriendsofashley/)",
    "- [Facebook group](https://www.facebook.com/groups/friendsofashley/)",
    "- [Ashley C of E Primary School](https://www.ashleyschool.org.uk/)",
    "",
    "## Notes",
    "",
    "- Events take place at Ashley C of E Primary School, Walton-on-Thames.",
    `- Sitemap: ${new URL("sitemap-index.xml", base).href}`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
