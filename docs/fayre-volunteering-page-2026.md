# Fayre volunteering page: how it worked and what to reuse

Written 5 December 2026, when the volunteering page was retired after the Christmas Fayre. The code described here is in git history before the removal commit (last version at b820026).

## What it was

A page at `/christmas-fayre-volunteering/` showing 12 Fayre helper activities (for example Setup Crew) as cards. Each card showed how many places were left, with a link out to the JustSignup sheet where people actually signed up. The hero named the activity that needed the most help. Full activities stayed on the page as muted cards and reopened if a place freed up.

## Data and workflow

- Sign-ups lived on JustSignup (one shared sheet, 12 activities). The site never took sign-ups itself.
- The activity list, anchors and schedule lived in `src/content/events/christmas-fayre-2026.json` (`signupUrl` and `signupActivities`). The anchors are JustSignup's own activity ids.
- `scripts/fayre_availability.py` read the public sheet once per run and wrote `assets/fayre-availability.json`: per activity, rows of end time, places open and capacity (capacity `null` means unknown, never zero). It stored counts only: no names, no contact details, no sign-ins, no raw HTML.
- The GitHub Actions workflow (`deploy.yml`) ran the reader every quarter hour between 07:00 and 21:00 UK time until the event ended, then ran the browser tests and deployed the snapshot with the site. A "preserve" mode kept the last good counts on other builds.
- The page rendered the last snapshot at build time so first paint was right, and a small script refreshed counts from `/fayre-availability.json` in the browser. It showed "Last updated" and a "refresh delayed" notice when counts were old.
- `scripts/fayre_freshness_audit.py` ran after each deploy, fetched the live snapshot and failed the run if the oldest activity was more than 40 minutes old inside the window.

## What we learned

- Counts-only reading was the right call: low risk, no personal data, easy to explain.
- Stamp every activity on every successful read. When the provider drops an activity, mark it as checked instead of letting one stamp age and trip the audit (fixed in #278).
- Scheduled GitHub runs arrive late and sometimes not at all. A push run only republishes the old snapshot; only scheduled or dispatched runs refresh it. The freshness audit judging the live site, after deploy, caught this honestly.
- Tests tied to real dates are a repeated source of failure. Fixtures with fixed times on event day (a row ending 14:00 UTC) broke the deploy at 14:00 on the day and froze the live data (fixed in #285). Use times relative to the clock, or a faked clock.
- Layout rules mattered: the cards, count lines and status text must not move the buttons when counts change or at 200% text. A hidden copy of the longest text in the same grid cell reserved the height.
- The page's script had a 4 KiB gzip budget. Scripts placed in a shared component landed on every page that used it, so page-specific scripts belong in the page.
- When the provider changed its markup or data shape, the reader had to fail closed (refuse unknown schema, keep last known capacity) rather than guess.

## Reusing it for sign-up tracking

- Keep the split: people sign up on a provider (JustSignup, a form or a sheet), and the site only shows counts.
- Reuse the pieces: the counts-only reader pattern, the snapshot JSON with a schema version and per-activity stamps, build-time render plus browser refresh, the freshness audit, and the card layout with a reserved height.
- Decide first: which provider exposes counts without sign-in, how fresh the numbers must be (30 minutes was the target and 40 the audit budget), and when the window opens and closes.
- If the goal is tracking who signed up rather than how many places are left, that needs names and contact details. That is a different design (a private sheet or form behind a login), and the counts-only approach should not be stretched to cover it.
- Build the date-dependent parts (end time, window, fixtures) from one setting so they cannot drift apart.

## What was removed

The page, its redirect, the menu, navigation and button links to it, the snapshot and reader scripts, the availability and freshness-audit parts of the workflow and the tests that covered them. The old address redirects to the Christmas Fayre event page.
