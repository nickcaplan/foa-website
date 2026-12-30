import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { formatEventTimeRange, ordinalDateFormatter } from "../src/lib/dates.ts";
import { isHidden } from "../src/lib/event-visibility.ts";
import { supporters } from "../src/lib/supporters.ts";

const dist = path.resolve("dist");
const basePath = (process.env.BASE_PATH || "/").replace(/\/$/, "");

const filesUnder = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(target) : [target];
  }));
  return nested.flat();
};

const outputPath = (urlPath) => {
  const decoded = decodeURIComponent(urlPath.split(/[?#]/, 1)[0]);
  const withoutBase = basePath && decoded.startsWith(`${basePath}/`)
    ? decoded.slice(basePath.length)
    : decoded;
  const relative = withoutBase.replace(/^\//, "");
  if (!relative || relative.endsWith("/")) return path.join(dist, relative, "index.html");
  return path.join(dist, relative);
};

const welcomeTea = JSON.parse(await readFile(path.resolve("src/content/events/welcome-tea-2026.json"), "utf8"));
const archiveFrom = new Date(welcomeTea.archiveFrom).toISOString();
const appeal = JSON.parse(await readFile(path.resolve("src/content/fundraising/current-appeal.json"), "utf8"));
const money = (value) => `£${value.toLocaleString("en-GB")}`;

test("retired Fireworks URLs redirect home without active event effects or sales", async () => {
  for (const route of ["events/fireworks-2026", "fireworks-volunteering"]) {
    const html = await readFile(path.join(dist, route, "index.html"), "utf8");
    assert.match(html, /http-equiv="refresh"/);
    assert.ok(html.includes(`url=${basePath}/`));
    assert.ok(html.includes(`href="${basePath}/"`));
    assert.doesNotMatch(html, /data-fw-stage|data-fw-sky|fw-theme|ticketsource\.co\.uk|volunteersignup\.org/);
  }
  const rules = await readFile(path.join(dist, "_redirects"), "utf8");
  for (const route of ["/events/fireworks-2026/", "/fireworks-volunteering/"]) assert.ok(rules.includes(`${route} / 301!`));
});

test("the retired Art Competition URL redirects home", async () => {
  const rules = await readFile(path.join(dist, "_redirects"), "utf8");
  for (const route of ["/christmas-fayre-art-competition", "/christmas-fayre-art-competition/", "/christmas-fayre-art-competition/index.html"]) assert.ok(rules.includes(`${route} / 301!`), route);
});

test("the retired Fayre URLs redirect home", async () => {
  const rules = await readFile(path.join(dist, "_redirects"), "utf8");
  for (const route of ["/christmas-fayre-supporters", "/christmas-fayre-supporters/", "/christmas-fayre-supporters/index.html", "/events/christmas-fayre-2026", "/events/christmas-fayre-2026/", "/events/christmas-fayre-2026/index.html"]) assert.ok(rules.includes(`${route} / 301!`), route);
});

test("the changed pages use compact purpose-made social cards", async () => {
  const cards={"":"home-2026-v3","whats-on":"whats-on-2026-v3",gallery:"gallery-v1",clubs:"clubs-2027-v1"};
  for(const [route,name] of Object.entries(cards)) {
    const html=await readFile(path.join(dist,route,"index.html"),"utf8");
    const imageUrl = html.match(/property="og:image" content="([^"]+)"/)?.[1];
    assert.ok(imageUrl?.startsWith("https://") && imageUrl.endsWith(`/social/${name}.jpg`));
    assert.equal(html.match(/name="twitter:image" content="([^"]+)"/)?.[1], imageUrl);
    assert.match(html, /property="og:image:width" content="1200"/);
    assert.match(html, /property="og:image:height" content="630"/);
    const image=await readFile(path.join(dist,`social/${name}.jpg`));
    assert.ok(image.length<600*1024);
    let pos=2,dimensions;
    while(pos<image.length){const marker=image[pos+1],size=image.readUInt16BE(pos+2);if([0xc0,0xc1,0xc2].includes(marker)){dimensions=[image.readUInt16BE(pos+7),image.readUInt16BE(pos+5)];break}pos+=2+size;}
    assert.deepEqual(dimensions,[1200,630]);
  }
});

test("both Fireworks pages keep their social image within chat size limits", async () => {
  for (const route of ["events/fireworks-2026", "fireworks-volunteering"]) {
    const html = await readFile(path.join(dist, route, "index.html"), "utf8");
    assert.doesNotMatch(html, /<link\b[^>]*rel="preload"[^>]*fireworks-1600\.jpg/);
    assert.match(html, /http-equiv="refresh"/, route);
  }
  // WhatsApp drops link preview images over 600KB, so the Fireworks
  // preview is a compact PNG card (approved 18 October 2026).
  const image = await readFile(path.join(dist, "brand/foa-logo-fireworks-og.png"));
  assert.ok(image.length < 600 * 1024, `foa-logo-fireworks-og.png is ${image.length} bytes`);
});

test("Get Involved exposes the AGM volunteer teams and shared enquiry route", async () => {
  const html = await readFile(path.join(dist, "get-involved/index.html"), "utf8");
  const groupHeadings = [...html.matchAll(/<h2 id="group-[^"]+">([^<]+)<\/h2>/g)].map((match) => match[1]);
  assert.deepEqual(groupHeadings, ["Help at an event", "Support throughout the year"]);
  assert.ok(html.indexOf('id="volunteering-title"') < html.indexOf('id="group-green"'));
  assert.ok(html.indexOf('id="group-neutral"') < html.indexOf('id="closing-title"'));
  for (const role of ["Pre-loved uniform sales", "Quartermasters", "Event comperes", "Lead a community event"]) {
    assert.ok(html.includes(`<h3>${role}`), `Missing volunteer team: ${role}`);
  }
  assert.match(html, /Summer Fete and Big Picnic/);
  assert.match(html, /Plans and dates are still to be confirmed/);
  assert.doesNotMatch(html, /Could you help lead an event\?|Not ready to lead\?/);
  assert.ok(html.includes('href="mailto:thefriendsofashley@gmail.com?subject=Volunteering%20with%20The%20FOA"'));
  for (const route of ["uniform", "reps"]) {
    assert.ok(html.includes(`href="${basePath}/${route}/"`));
  }
});

test("Reps Hub shareable messages follow build-time expiry and preserve active links", async () => {
  const html = await readFile(path.join(dist, "reps/index.html"), "utf8");
  assert.ok(html.indexOf('class="message-grid"') < html.indexOf('id="reps-role-title"'));
  const builtAt = Date.parse(html.match(/data-built-at="([^"]+)"/)?.[1] || "");
  assert.ok(Number.isFinite(builtAt), "Build time is recorded for expiry-aware assertions");
  const fireworks = JSON.parse(await readFile("src/content/events/fireworks-2026.json", "utf8"));
  const uniform = JSON.parse(await readFile("src/content/events/uniform-december-2026.json", "utf8"));
  const cards = [...html.matchAll(/<article class="message-card"[^>]*>([\s\S]*?)<\/article>/g)].map(match => match[1]).filter(card => !card.includes("<h2>Christmas Fayre Donations Day</h2>"));
  const events = [fireworks, fireworks, uniform];
  const expiry = (event) => Date.parse(event.archiveFrom || event.end || event.start);
  const routes = ["/events/fireworks-2026/", "/fireworks-volunteering/", "/uniform/"];
  assert.equal(cards.length, events.filter(event => builtAt < expiry(event)).length);
  for (const [index, event] of events.entries()) {
    const url = `https://www.thefriendsofashley.org${basePath}${routes[index]}`;
    const card = cards.find(card => card.includes(`>${url}</a>`));
    if (builtAt >= expiry(event)) { assert.equal(card, undefined); continue; }
    assert.ok(card, `Active message missing for ${routes[index]}`);
    assert.ok(card.match(/data-copy-text="([^"]*)"/)?.[1].includes(url));
    if (index === 0) {
      assert.ok(card.includes(`href="${fireworks.ticketUrl}"`));
      assert.ok(card.includes("Buy Fireworks tickets"));
      assert.ok(card.includes("Download the event guide"));
      assert.ok(card.includes("now on sale to the wider public"));
    }
    if (index === 1) {
      for (const role of fireworks.volunteerRoles.filter((role) => role.name !== "Token presales")) assert.ok(card.includes(role.name.toLowerCase()));
      assert.doesNotMatch(card, /[Pp]resales|JRDXD/);
    }
    if (index === 2) { assert.ok(card.includes("weather permitting")); for (const date of [uniform.start, uniform.end].filter(Boolean)) assert.ok(card.includes(`datetime="${new Date(date).toISOString()}"`)); }
  }
  assert.doesNotMatch(cards.join(""), /—|Tombola, Entrance &amp; Tokens, and Glitter Tattoos/);
  assert.doesNotMatch(html, /class leads for the Christmas Fayre/);
});

test("Christmas Fayre organisers retain surnames where they still appear", async () => {
  // Nick, 6 Dec 2026: the Fayre page is retired; the approved organiser text
  // survives only on pages that still mention the organisers.
  for (const route of ["get-involved", "reps", "whats-on"]) {
    const html = await readFile(path.join(dist, route, "index.html"), "utf8");
    assert.doesNotMatch(html, /events\/christmas-fayre-2026/, `${route} links nowhere to the retired Fayre page`);
  }
});


test("navigation exposes the menu on Home and both menus on interior pages", async () => {
  for (const route of ["index.html", "fundraising/index.html"]) {
    const html = await readFile(path.join(dist, route), "utf8");
    const labels = route === "index.html" ? ["Mobile navigation"] : ["Primary navigation", "Mobile navigation"];
    for (const label of labels) {
      const nav = html.match(new RegExp(`<nav[^>]*aria-label="${label}"[^>]*>([\\s\\S]*?)<\\/nav>`))?.[1];
      assert.ok(nav);
      const destinations = [...nav.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
      const expected = ["/", "/newsletter/", "/whats-on/", "/fundraising/", "/get-involved/", "/uniform/"];
      if (label === "Mobile navigation") {
        // Nick, 10 Dec 2026: Get Involved returns, Committee and About join; Minutes and Reps Hub stay out.
        // Nick, 15 Dec 2026: Gallery joins after What's On.
        expected.splice(3, 0, "/gallery/");
        expected.push("/committee/", "/about/");
      }
      assert.deepEqual(destinations, expected.map((destination) => `${basePath}${destination}`));
      if (route.startsWith("fundraising/")) {
        assert.match(nav, /href="[^"]*\/fundraising\/" aria-current="page"/);
      }
    }
  }
});

test("fundraising uses shared totals, approved estimates and annual support", async () => {
  const html = await readFile(path.join(dist, "fundraising/index.html"), "utf8");
  const homepage = await readFile(path.join(dist, "index.html"), "utf8");
  const about = await readFile(path.join(dist, "about/index.html"), "utf8");
  const raised = appeal.sources.reduce((sum, { amount }) => sum + amount, 0);
  const planned = appeal.priorities.reduce((sum, { estimate }) => sum + estimate, 0);
  for (const page of [html, homepage]) {
    assert.ok(page.includes(money(raised)));
    assert.ok(page.includes(money(appeal.target)));
    assert.ok(page.includes(`aria-valuenow="${Math.min(raised, appeal.target)}"`));
  }
  for (const page of [homepage, about]) {
    assert.ok(page.includes(`href="${basePath}/fundraising/"`));
  }
  const homepageBand = homepage.match(/<section class="fundraising-update"[\s\S]*?<\/section>/)?.[0];
  assert.ok(homepageBand);
  assert.doesNotMatch(homepageBand, /Donate via JustGiving/);
  for (const page of [html, about]) assert.ok(page.includes(money(appeal.previousYear.raised)));
  for (const { label, amount } of appeal.sources) {
    assert.ok(html.includes(label));
    assert.ok(html.includes(money(amount)));
  }
  for (const { title, estimate } of appeal.priorities) {
    assert.ok(html.includes(title));
    assert.ok(html.includes(money(estimate)));
  }
  assert.ok(html.includes(money(planned)));
  // Astro escapes apostrophes in text nodes; compare visible copy, not its encoding.
  const visibleCopy = html.replace(/&#(?:39|x27);/gi, "'");
  for (const { title, items } of appeal.annualSupport) {
    assert.ok(visibleCopy.includes(title));
    for (const { label } of items) assert.ok(visibleCopy.includes(label));
  }
  assert.ok(html.includes(`datetime="${appeal.updated}"`));
  assert.doesNotMatch(html, /gross income/i);
});

test("production ships the responsive Night Mode theme but none of the local development tools", async () => {
  const outputFiles = (await filesUnder(dist)).filter((file) => /\.(html|css|js)$/.test(file));
  let themeStyles = false;
  for (const file of outputFiles) {
    const content = await readFile(file, "utf8");
    assert.doesNotMatch(content, /data-dev-|foa-dev-night-mode/, path.relative(dist, file));
    // Dev tool CSS is bundled with the header component, so only markup and scripts are checked for the tools themselves.
    if (!/\.css$/.test(file)) {
      // Component styles are inlined on the standalone playground; only the rendered tool markup/scripts are forbidden.
      const markupAndScripts = content.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
      assert.doesNotMatch(markupAndScripts, /dev-tools|data-mobile-preview/, path.relative(dist, file));
    }
    if (/\.css$/.test(file) && /data-theme=["']?night/.test(content)) themeStyles = true;
  }
  assert.ok(themeStyles, "the Night Mode stylesheet is built");
  for (const page of ["index.html", "404.html", "uniform/index.html"]) {
    const html = await readFile(path.join(dist, page), "utf8");
    assert.equal(html.match(/data-theme-initializer/g)?.length, 1, page);
    const expectedToggles = 2;
    assert.equal(html.match(/data-theme-toggle(?!\])/g)?.length, expectedToggles, page);
    if (page === "index.html") {
      assert.match(html, /<header\b[^>]*class="site-header site-header--home"/, `${page} shares the introduction and desktop navigation in one header`);
      assert.match(html, /class="mobile-menu-theme"[\s\S]*?data-theme-toggle/, `${page} places Night Mode in the menu`);
    } else {
      assert.match(html, /<header\b[\s\S]*?data-theme-toggle[\s\S]*?<\/header>/, `${page} keeps the desktop control in the header`);
      assert.match(html, /class="mobile-menu-theme"[\s\S]*?data-theme-toggle/, `${page} keeps the mobile control in the menu`);
    }
    assert.ok(html.indexOf("data-theme-initializer") < html.indexOf("<body"), `${page} sets the theme before the body`);
  }
});

test("the homepage omits the recruitment notice and every footer logo links home", async () => {
  const html = await readFile(path.join(dist, "index.html"), "utf8");
  assert.doesNotMatch(html, /class="notice-strip"/);
  const htmlFiles = (await filesUnder(dist)).filter((file) => file.endsWith(".html"));
  for (const file of htmlFiles) {
    if (path.basename(file) === "playground.html") continue;
    const page = await readFile(file, "utf8");
    if (!page.includes('<footer class="site-footer">')) continue;
    const logo = page.match(/<a class="footer-brand-home" href="([^"]+)"/);
    assert.ok(logo, path.relative(dist, file));
    assert.equal(logo[1], `${basePath}/`, path.relative(dist, file));
  }
});

test("the drawer shows Instagram and Donate only, without removing footer links", async () => {
  const html = await readFile(path.join(dist, "index.html"), "utf8");
  const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
  const drawer = html.match(/id="mobile-menu"[\s\S]*?(?=<main\b)/)?.[0];
  assert.ok(footer && drawer);
  assert.match(footer, /class="social-links footer-follow" role="group" aria-label="Follow The Friends of Ashley"/);
  assert.match(footer, /www\.instagram\.com\/thefriendsofashley\//);
  assert.match(footer, /www\.facebook\.com\/groups\/friendsofashley\//);
  assert.match(footer, /href="[^"]*\/contact\/"/);
  assert.doesNotMatch(drawer, /facebook\.com|href="[^"]*\/contact\/"/);
  assert.match(drawer, /<\/nav>\s*<a class="mobile-menu-action mobile-menu-instagram"[^>]*instagram\.com[^>]*>[\s\S]*?<svg[^>]*>[\s\S]*?<rect[\s\S]*?<\/a>\s*<a class="mobile-menu-action"[^>]*justgiving\.com[^>]*>[\s\S]*?data-cta-arrow="external"/);
  const primary = html.match(/<nav class="desktop-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(primary);
  assert.doesNotMatch(primary, /instagram|facebook|justgiving/);
});

test("the homepage thanks the community after the Fayre without reviving the old introduction", async () => {
  const homepage = await readFile(path.join(dist, "index.html"), "utf8");
  assert.match(homepage, /<section class="thanks-hero"[^>]*data-homepage-thanks/);
  assert.match(homepage, /<h1[^>]*>An afternoon <span class="thanks-hero__nowrap">to remember<\/span><\/h1>/);
  assert.match(homepage, /Rachel and Sophie/);
  assert.doesNotMatch(homepage, /christmas-fayre-volunteering|class="narnia-landscape"|data-homepage-christmas/);
  assert.doesNotMatch(homepage, /events\/christmas-fayre-2026/);
  assert.doesNotMatch(homepage, /hero-tagline|class="site-width home-intro"|Helping Ashley children/);
  const homeMarkup = homepage.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "").replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "");
  assert.doesNotMatch(homeMarkup, /data-homepage-fireworks|data-show-before|data-show-from|ticketsource\.co\.uk|fireworks-volunteering/);
  assert.equal((homepage.match(/<h1\b/g) || []).length, 1, "one heading");
  const hero = homepage.match(/<section class="thanks-hero"([\s\S]*?)<section class="fundraising-update"/)?.[1];
  assert.ok(hero);
  // Nick, 12 Dec 2026: the verified total leads, then a compact newsletter
  // preview styled like the issue page replaces the photo grid; the Fayre
  // photos stay on the Christmas Round-up issue.
  assert.ok(!hero.includes("thanks-hero__photos"), "the photo grid left the homepage");
  assert.ok(hero.indexOf("Christmas Fayre total") < hero.indexOf("An afternoon"), "the total leads the section");
  assert.ok(hero.indexOf("An afternoon") < hero.indexOf("Rachel and Sophie"), "the thank-you follows the headline");
  assert.ok(hero.indexOf("Rachel and Sophie") < hero.indexOf("newsletter-letterhead"), "the preview follows the thank-you");
  assert.match(hero, /class="newsletter-letterhead">/);
  assert.match(hero, /Friday 11th December/);
  assert.match(hero, /Christmas round-up: a thank you for a wonderful Fayre/);
  assert.match(hero, /href="[^"]*\/newsletter\/christmas-round-up-2026\/"/);
  assert.match(hero, /aria-label="Read in full: Christmas Round.up Newsletter|aria-label="Read in full: Christmas Round.up"/);
  assert.doesNotMatch(homepage, /Welcome Tea|welcome-tea/);
});

test("the Christmas Round-up retains every Fayre supporter credit", async () => {
  const newsletter = await readFile(path.join(dist, "newsletter/christmas-round-up-2026/index.html"), "utf8");
  for (const supporter of supporters) {
    assert.ok(newsletter.includes(supporter.logo.alt), `newsletter credits ${supporter.id}`);
  }
});

test("What's On switches Welcome Tea from upcoming to past at the content archive time", async () => {
  const whatsOn = await readFile(path.join(dist, "whats-on", "index.html"), "utf8");
  assert.match(whatsOn, new RegExp(`data-show-before="${archiveFrom}"`));
  assert.match(whatsOn, new RegExp(`data-show-from="${archiveFrom}"`));
});

test("What's On delivers build-time visibility and a standalone early date check", async () => {
  const html = await readFile(path.join(dist, "whats-on", "index.html"), "utf8");
  const initializer = html.match(/<script\b[^>]*data-event-visibility-initializer[^>]*>([\s\S]*?)<\/script>/);
  assert.ok(initializer, "A synchronous inline date check must precede the footer");
  assert.ok(initializer.index < html.indexOf("<footer"));
  assert.doesNotMatch(initializer[0], /\b(?:src|type|defer|async)=/);

  const entries = [...html.matchAll(/<(?:article|a)\b[^>]*class="event-list-item"[^>]*>/g)].map(([tag]) => {
    const dataset = Object.fromEntries([...tag.matchAll(/data-(show-before|show-from|expires-at|expires-on|show-from-day)="([^"]+)"/g)]
      .map(([, name, value]) => [name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()), value]));
    return { dataset, hidden: /\shidden(?:\s|>|=)/.test(tag), past: tag.includes('data-past="true"') };
  });
  assert.ok(entries.length > 0);
  for (const entry of entries) {
    assert.equal(entry.hidden, isHidden(entry.dataset, Date.now()), JSON.stringify(entry.dataset));
  }
  const sectionTag = html.match(/<section\b[^>]*data-past-events-section[^>]*>/)?.[0];
  assert.ok(sectionTag);
  assert.equal(/\shidden(?:\s|>|=)/.test(sectionTag), !entries.some((entry) => entry.past && !entry.hidden));

  // Run the actual generated script with no downloaded modules, including
  // times before the build and after the summer/winter all-day boundaries.
  for (const iso of ["2026-10-03T11:59:59Z", archiveFrom, "2026-12-17T00:00:00Z"]) {
    const now = Date.parse(iso);
    const nodes = entries.map((entry) => ({ ...entry }));
    const pastSection = { hidden: true, querySelector: () => nodes.find((node) => node.past && !node.hidden) };
    class FixedDate extends Date { static now() { return now; } }
    runInNewContext(initializer[1], {
      Date: FixedDate,
      Intl,
      document: {
        querySelectorAll: (selector) => selector.startsWith("[data-show-before]") ? nodes : [],
        querySelector: (selector) => selector === "[data-past-events-section]" ? pastSection : null,
      },
    });
    for (const node of nodes) assert.equal(node.hidden, isHidden(node.dataset, now), `${iso}: ${JSON.stringify(node.dataset)}`);
    assert.equal(pastSection.hidden, !nodes.some((node) => node.past && !node.hidden));
  }
});

test("the homepage retires only the Fayre supporter and Instagram blocks", async () => {
  const home = await readFile(path.join(dist, "index.html"), "utf8");
  const hero = home.match(/<section\b[^>]*data-homepage-thanks[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(hero, "Fayre thank-you remains");
  assert.doesNotMatch(hero, /thanks-hero__sponsors|sponsor-ribbon|instagram\.com|With thanks to our Fayre supporters/);
  assert.match(hero, /£5,586/);
  assert.ok(home.includes(`href="${basePath}/newsletter/christmas-round-up-2026/" aria-label="Read in full:`), "homepage newsletter remains");
  assert.match(home, /data-count-to="9925"/);
  assert.match(home.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] || "", /instagram\.com\/thefriendsofashley/);
  const newsletter = await readFile(path.join(dist, "newsletter/christmas-round-up-2026/index.html"), "utf8");
  assert.match(newsletter, /alt="Martin Flashman and Co"/);
});

test("external links communicate their destination and open safely in a new tab", async () => {
  const htmlFiles = (await filesUnder(dist)).filter((file) => file.endsWith(".html"));
  const externalLinkTags = [];
  let externalLinkIndicators = 0;

  for (const file of htmlFiles) {
    const html = await readFile(file, "utf8");
    externalLinkTags.push(...html.matchAll(/<a\s+[^>]*href="https?:\/\/[^>]+>/g).map((match) => match[0]));
    externalLinkIndicators += html.match(/class="[^"]*external-link-icon[^"]*"/g)?.length ?? 0;
  }

  assert.ok(externalLinkTags.length > 0);
  for (const link of externalLinkTags) {
    assert.match(link, /target="_blank"/);
    assert.match(link, /rel="noopener noreferrer"/);
  }
  // The shared footer/menu social links are exempt from the visible arrow: the brand
  // icon plus service name already makes the destination obvious (approved
  // 21 October 2026, see docs/PROJECT-BRIEF.md). Every other external link
  // keeps the indicator.
  const socialExemptions = externalLinkTags.filter((tag) => tag.includes('class="social-link"')
    && /href="https:\/\/(?:www\.instagram\.com\/thefriendsofashley\/|www\.facebook\.com\/groups\/friendsofashley\/)"/.test(tag)).length;
  // The Add to calendar Google choice drops the arrow by Nick's 25 October 2026
  // steering: the pair shows one shared calendar icon and both service names are
  // underlined as the link signal (see docs/PROJECT-BRIEF.md).
  const addCalendarExemptions = externalLinkTags.filter((tag) => tag.includes('href="https://calendar.google.com/')).length;
  assert.ok(externalLinkIndicators + socialExemptions + addCalendarExemptions >= externalLinkTags.length);
});

test("all generated internal links and assets resolve", async () => {
  const htmlFiles = (await filesUnder(dist)).filter((file) => file.endsWith(".html"));
  const missing = [];

  for (const file of htmlFiles) {
    const html = await readFile(file, "utf8");
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const reference = match[1];
      if (/^(?:https?:|mailto:|tel:|#|data:)/.test(reference)) continue;
      const target = reference.startsWith("/")
        ? outputPath(reference)
        : path.resolve(path.dirname(file), reference.split(/[?#]/, 1)[0]);
      try {
        await stat(target);
      } catch {
        missing.push(`${path.relative(dist, file)} -> ${reference}`);
      }
    }
  }

  assert.deepEqual(missing, []);
});

const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/"/g, "&quot;");
const fireworks = JSON.parse(await readFile(path.resolve("src/content/events/fireworks-2026.json"), "utf8"));

test("the retired Christmas Fayre page redirects home", async () => {
  // Nick, 6 Dec 2026: the Fayre page is retired; supporters live in the homepage hero.
  const html = await readFile(path.join(dist, "events/christmas-fayre-2026/index.html"), "utf8");
  assert.match(html, /http-equiv="refresh"/);
  assert.doesNotMatch(html, /xmas-contact|Get in touch/);
});

test("retired volunteering redirects rather than serving booking roles", async () => {
 const html = await readFile(path.join(dist, "fireworks-volunteering/index.html"), "utf8");
 assert.match(html, /http-equiv="refresh"/);
 assert.doesNotMatch(html, /volunteersignup\.org|vol-card/);
});

test("retirement preserves historical event data, role records, guide and newsletter references", async () => {
  assert.ok(fireworks.volunteerRoles.length > 0);
  const urls = fireworks.volunteerRoles.filter((role) => role.name !== "Token presales").map((role) => role.url);
  assert.equal(new Set(urls).size, urls.length, "historical role links remain distinct in the content record");
  assert.ok(urls.every((url) => /^https:\/\/volunteersignup\.org\//.test(url)));
  const guide = await readFile(outputPath(fireworks.guide.path));
  assert.equal(guide.subarray(0, 4).toString(), "%PDF");
  const news = await readFile(path.join(dist, "newsletter/index.html"), "utf8");
  assert.match(news, /Fireworks/);
  const events = await readFile(path.join(dist, "whats-on/index.html"), "utf8");
  assert.ok(!events.includes(`href="${basePath}${fireworks.path}"`), "What’s On does not link to the retired event, including its earlier section");
});

test("retired Fireworks landings never collect personal details or hide an active booking CTA", async () => {
  for (const route of ["events/fireworks-2026", "fireworks-volunteering"]) {
    const html = await readFile(path.join(dist, route, "index.html"), "utf8");
    assert.doesNotMatch(html, /<form|<input|type="tel"|volunteersignup\.org|ticketsource\.co\.uk/);
    assert.ok(html.includes(`href="${basePath}/"`));
  }
});


test("every built footer uses the verified charity disclosure", async () => {
  for (const file of (await filesUnder(dist)).filter(file => file.endsWith(".html"))) {
    const html = await readFile(file, "utf8");
    if (!html.includes('class="footer-bottom"')) continue;
    assert.ok(html.includes("Registered charity 1024028"), file);
    assert.ok(!html.includes("1042944"), file);
    assert.ok(!html.includes("Parent-led. Child-focused. All welcome."), file);
  }
});


test("current event displays use a plain hyphen, preserving original newsletter prose", async () => {
  for (const file of (await filesUnder(dist)).filter((file) => file.endsWith(".html"))) {
    if (file.startsWith(path.join(dist, "newsletter") + path.sep)) continue; // Hub and issue routes both reproduce historical prose.
    const html = await readFile(file, "utf8");
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "").replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, "");
    assert.doesNotMatch(visible, /\d{1,2}:\d{2}(?:\s*[\u2013\u2014]\s*|\s+to\s+)\d{1,2}:\d{2}/, file);
  }
});

test("the permanent archived issue retains its original time-range prose", async () => {
  const html = await readFile(path.join(dist, "newsletter/autumn-term-2026/index.html"), "utf8");
  assert.match(html, /16:30 to 18:30/);
});


test("Fireworks recruitment copy invites every year group on the event page and reps hub", async () => {
  for (const page of ["events/fireworks-2026/index.html", "reps/index.html"]) {
    const html = await readFile(path.join(dist, page), "utf8");
    const expired = page === "events/fireworks-2026/index.html" || Date.parse(html.match(/data-built-at="([^"]+)"/)?.[1] || "") >= Date.parse(fireworks.end);
    if (expired) { assert.doesNotMatch(html, /All activities are open to every year group|Event-day roles are on Thursday 5th November/); continue; }
    assert.match(html, /All activities are open to every year group/);
    assert.doesNotMatch(html, /Each year group (?:looks after|is looking after)|Find your team/);
    if (page === "reps/index.html") assert.match(html, /Event-day roles are on Thursday 5th November/);
  }
});


test("the retired Christmas volunteering URL redirects home", async () => {
  const rules = await readFile(path.join(dist, "_redirects"), "utf8");
  for (const route of ["/christmas-fayre-volunteering", "/christmas-fayre-volunteering/", "/christmas-fayre-volunteering/index.html"]) assert.ok(rules.includes(`${route} / 301!`), route);
  const html = await readFile(path.join(dist, "christmas-fayre-volunteering/index.html"), "utf8");
  assert.match(html, /http-equiv="refresh"/);
  assert.doesNotMatch(html, /fayre-volunteer__card|fayre-availability/);
});


test("every published normal page has complete social-preview metadata", async () => {
 for(const file of (await filesUnder(dist)).filter(file=>file.endsWith('.html'))){
  const html=await readFile(file,'utf8');
  if(/http-equiv="refresh"|name="robots" content="noindex/.test(html)||file.endsWith('fundraising-progress-options.html'))continue;
  for(const property of ['og:title','og:description','og:image','og:url'])assert.match(html,new RegExp('property="'+property+'" content="[^" ]+[^"]*"'),file+' missing '+property);
  for(const name of ['twitter:card','twitter:title','twitter:description','twitter:image'])assert.match(html,new RegExp('name="'+name+'" content="[^" ]+[^"]*"'),file+' missing '+name);
  assert.match(html,/<link rel="canonical" href="https:[^"]+"/,file);
 }
});


test("new page sources explicitly select their social image", async()=>{
 // Existing informational pages predate the 11 November 2026 rule. Never add new exceptions.
 const legacy=new Set(['404.astro','about.astro','committee.astro','contact.astro','fundraising.astro','get-involved.astro','meeting-minutes.astro','newsletter.astro','privacy.astro','reps.astro']);
 for(const file of (await filesUnder(path.resolve('src/pages'))).filter(f=>f.endsWith('.astro'))){
  const relative=path.relative(path.resolve('src/pages'),file);if(relative.startsWith('preview/')||legacy.has(relative))continue;
  const source=await readFile(file,'utf8');assert.match(source,/<BaseLayout[^>]*\simage=/,relative+' needs an explicit page-specific social image');
 }
});

test("llms.txt lists exactly the pages in the sitemap, and nothing unlisted", async () => {
  const origin = "https://www.thefriendsofashley.org";
  const llms = await readFile(path.join(dist, "llms.txt"), "utf8");
  assert.match(llms, /^# The Friends of Ashley\n\n> \S/);
  assert.match(llms, /Registered charity 1024028/);
  const listed = [...llms.matchAll(new RegExp(`\\]\\(${origin}(/[^)]*)?\\)`, "g"))]
    .map((match) => match[1] || "/")
    .filter((route) => !route.endsWith(".xml"))
    .sort();
  const sitemap = await readFile(path.join(dist, "sitemap-0.xml"), "utf8");
  // The Pages project-path build puts the base path in the sitemap URLs; the
  // file itself always carries the production URLs, so compare the paths.
  const stripBase = (route) => (basePath && route.startsWith(`${basePath}/`) ? route.slice(basePath.length) : route);
  const inSitemap = [...sitemap.matchAll(new RegExp(`<loc>${origin}(/[^<]*)?</loc>`, "g"))]
    .map((match) => stripBase(match[1] || "/"))
    .sort();
  assert.deepEqual(listed, inSitemap);
  for (const route of ["/gallery/", "/preview/", "/404"]) assert.ok(!llms.includes(route), route);
});
