import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

function menuStartCheck(html) {
  const i = html.indexOf('id="mobile-menu"');
  return i >= 0 ? i : 0;
}

test("all pages share the larger desktop introduction/navigation row and an independent mobile burger", async () => {
  const homepage = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
  assert.match(homepage, /<header\b[^>]*class="site-header site-header--home"/);
  assert.equal(homepage.match(/<button\b[^>]*\bdata-menu-toggle(?:\s|>)/g)?.length, 1);
  assert.equal(homepage.match(/\bdata-theme-toggle(?=[\s=>])/g)?.length, 2);
  assert.match(homepage, /class="mobile-menu-theme"[\s\S]*?data-theme-toggle/);
  assert.match(homepage, /aria-label="Primary navigation"/);
  const homeHeader = homepage.match(/<header\b[\s\S]*?<\/header>/)?.[0];
  assert.ok(homeHeader);
  assert.doesNotMatch(homeHeader, /class="brand"/);
  assert.match(homeHeader, /class="home-introduction"/);
  assert.equal(homepage.match(/class="home-introduction"/g)?.length, 1);

  for (const route of ["uniform/index.html", "whats-on/index.html"]) {
    const html = await readFile(new URL(`../dist/${route}`, import.meta.url), "utf8");
    const header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0];
    assert.ok(header, route);
    assert.match(header, /aria-label="Primary navigation"/, route);
    assert.equal(header.match(/\bdata-theme-toggle(?=[\s=>])/g)?.length, 1, route);
    assert.equal(html.match(/<button\b[^>]*\bdata-menu-toggle(?:\s|>)/g)?.length, 1, route);
    assert.equal(html.match(/\bdata-theme-toggle(?=[\s=>])/g)?.length, 2, route);
    assert.match(html, /class="mobile-menu-theme"[\s\S]*?data-theme-toggle/, route);
    assert.match(html, /<a class="mobile-menu-home" href="\/(?:foa-website\/)?" aria-label="The Friends of Ashley home">/, route);
    // Nick, 6 Dec 2026: the Fayre page is retired; no menu links to it remain.
    assert.doesNotMatch(html.slice(menuStartCheck(html)), /events\/christmas-fayre-2026/, route);
    assert.doesNotMatch(html.slice(menuStartCheck(html)), /christmas-fayre-art-competition/, route);
    const menuStart = html.indexOf('id="mobile-menu"');
    assert.ok(menuStart > html.indexOf("</header>"), route);
    assert.doesNotMatch(html.slice(menuStart), /href="\/(?:foa-website\/)?events\/fireworks-2026\/"/, "retired event is not an active menu item");
    assert.match(html.slice(menuStart), /data-theme-toggle\b/, route);
    assert.match(header, /class="brand home-introduction"/, route);
    assert.match(header, /<img[^>]*width="160"[^>]*height="160"/, route);
    if (route.includes("christmas-fayre")) {
      // Approved: the Fayre pages open with the homepage identity bar
      // instead of the small page-level logo.
      assert.match(html, /class="homepage-mobile-identity"/, route);
      assert.ok(html.indexOf('class="homepage-mobile-identity"') < html.indexOf("<h1"), route);
      assert.doesNotMatch(html, /narnia-mobile-brand/, route);
    } else {
      const pageLogo = html.match(/<a class="mobile-page-logo page-logo-home"[\s\S]*?<\/a>/)?.[0];
      assert.ok(pageLogo, route);
      assert.match(pageLogo, /href="\/(?:foa-website\/)?" aria-label="The Friends of Ashley home">/, route);
      assert.match(pageLogo, /<img[^>]*width="160"[^>]*height="160"/, route);
      assert.doesNotMatch(pageLogo, /<p\b|<strong\b|<span\b/, route);
      assert.ok(html.indexOf(pageLogo) < html.indexOf("<h1"), route);
    }
    if (!route.includes("christmas-fayre")) assert.match(html, /class="mobile-page-heading">[\s\S]*?class="mobile-page-logo page-logo-home"[\s\S]*?class="mobile-page-heading-copy">[\s\S]*?<h1/, route);
    assert.doesNotMatch(html, /class="site-width mobile-page-logo"/, route);
    assert.doesNotMatch(header, /data-menu-toggle/, route);
    assert.doesNotMatch(html, /data-header-menu-sentinel\b/, route);
  }
});

test("the homepage retains desktop branding and uses the shared inline mobile logo", async () => {
  const html = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
  const introduction = html.match(/<div\b[^>]*\bclass="home-introduction"[^>]*>[\s\S]*?<\/div>/)?.[0];
  assert.ok(introduction);
  assert.match(introduction, /The Friends of Ashley/);
  assert.match(introduction, /<img[^>]*width="160"[^>]*height="160"/);
  assert.ok(html.indexOf(introduction) < html.indexOf("<h1"));
  const visibleHtml = html.replace(/<div class="hero-event"[^>]*\shidden(?:="[^"]*")?>[\s\S]*?(?=<div class="hero-event"|<div class="quick-list)/g, "");
    const main = visibleHtml.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  assert.ok(main);
  assert.match(main, /class="homepage-mobile-identity"/);
  assert.match(main, /<h1[^>]*>An afternoon <span class="thanks-hero__nowrap">to remember<\/span><\/h1>/);
  assert.doesNotMatch(main, /mobile-home-introduction|class="home-introduction"|Ashley C of E Primary School PTA/);
  assert.doesNotMatch(main, /Parent-led\. Child-focused\. All welcome\.|class="eyebrow">Parent-led/);
});

test("the footer logo links home on the homepage and interior pages", async () => {
  for (const route of ["index.html", "uniform/index.html"]) {
    const html = await readFile(new URL(`../dist/${route}`, import.meta.url), "utf8");
    assert.match(html, /<a class="footer-brand-home" href="\//, route);
  }
});

test("every public page embeds one mobile home-linked logo beside its heading", async () => {
  const discoverPages = async (directory) => {
    const entries = await readdir(directory, { withFileTypes: true });
    return (await Promise.all(entries.map((entry) => {
      const path = new URL(entry.name + (entry.isDirectory() ? "/" : ""), directory);
      return entry.isDirectory() ? discoverPages(path) : entry.name.endsWith(".html") ? [path] : [];
    }))).flat();
  };
  const root = new URL("../dist/", import.meta.url);
  for (const path of await discoverPages(root)) {
    if (path.href === new URL("playground.html", root).href) continue;
    if (path.href === new URL("404.html", root).href) {
      // The 404 page shows the large crying logo instead, so the small heading logo is left out.
      const notFound = (await readFile(path, "utf8")).match(/<main\b[\s\S]*?<\/main>/)?.[0];
      assert.ok(notFound, path.pathname);
      assert.doesNotMatch(notFound, /class="mobile-page-logo page-logo-home"/, path.pathname);
      assert.equal(notFound.match(/<h1\b/g)?.length, 1, path.pathname);
      continue;
    }
    const html = await readFile(path, "utf8");
    if (/http-equiv="refresh"/.test(html)) continue;
    const visibleHtml = html.replace(/<div class="hero-event"[^>]*\shidden(?:="[^"]*")?>[\s\S]*?(?=<div class="hero-event"|<div class="quick-list)/g, "");
    const main = visibleHtml.match(/<main\b[\s\S]*?<\/main>/)?.[0];
    assert.ok(main, path.pathname);
    // These approved routes use the landscape hero instead of
    // the standard logo-beside-heading template. Their geometry, menu and home
    // link are covered in narnia-hero.spec.ts.
    if (main.includes('class="narnia-landscape"') || main.includes("data-homepage-thanks")) {
      assert.match(main, /class="narnia-landscape"|data-homepage-thanks/);
      assert.equal(main.match(/<h1\b/g)?.length, 1, path.pathname);
      if (path.pathname.includes("christmas-fayre-2026")) {
        assert.match(main, /class="homepage-mobile-identity"/, path.pathname);
        assert.doesNotMatch(main, /class="mobile-page-logo page-logo-home"/, path.pathname);
      }
      continue;
    }
    assert.equal(main.match(/class="mobile-page-logo page-logo-home"/g)?.length, 1, path.pathname);
    assert.match(main, /class="mobile-page-heading">[\s\S]*?class="mobile-page-logo page-logo-home"[\s\S]*?class="mobile-page-heading-copy">[\s\S]*?<h1/, path.pathname);
    // The newsletter hero drops the generic intro subtitle (Nick's approved
    // mock, 10 Dec 2026); the home-linked heading checks above still apply.
    // 16 Dec 2026: the gallery uses the same shared compact hero, also
    // without the generic intro, so photos stay the point of the page.
    // 29 Dec 2026: Nick asked for the clubs page's intro paragraph to go, so
    // its hero is the title alone and the cards carry the dates it used to state.
    if (html.includes('class="view-hero') && !path.pathname.includes("/newsletter/") && !path.pathname.includes("/gallery/") && !path.pathname.includes("/clubs/")) {
      // A page may put a task summary before the introductory paragraph;
      // keep requiring both the home-linked heading and the intro after it.
      assert.match(main, /<section class="view-hero[\s\S]*?class="mobile-page-heading"[\s\S]*?<\/h1>\s*<\/div>\s*<\/div>\s*(?:<nav class="involved-vacancies"[\s\S]*?<\/nav>\s*)?<p>/, path.pathname);
    }
  }
});
