import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

// 20 November 2026: Nick's phone caught the Supporters hero showing three
// empty white boxes on a slow connection. Tiles and logos now stay invisible
// until their bytes arrive (then fade in), hero artwork is preloaded, and the
// below-fold footer logo is lazy. These tests pin that contract.

const dist = new URL("../dist/", import.meta.url);
const read = (path) => readFile(new URL(path, dist), "utf8");
// CI builds with a base path (e.g. /foa-website); local builds use /.
const base = (process.env.BASE_PATH || "/").replace(/\/$/, "");
const withBase = (path) => `${base}${path}`;

test("every page carries the head image-reveal script, gated and error-safe", async () => {
  const pages = ["index.html", "committee/index.html", "uniform/index.html"];
  for (const page of pages) {
    const html = await read(page);
    const script = html.match(/<script data-image-reveal>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(script, `${page}: inline reveal script present in the head`);
    assert.match(script, /classList\.add\("img-reveal"\)/, `${page}: gates the CSS on scripting being on`);
    for (const type of ["load", "error"]) {
      assert.match(script, new RegExp(`"${type}"`), `${page}: listens for ${type}`);
    }
    assert.match(script, /true\)/, `${page}: listeners use capture (load/error do not bubble)`);
    assert.match(script, /is-loaded/, `${page}: failed images are revealed so alt text still shows`);
  }
});

test("the reveal rule never hides images without scripting and respects reduced motion", async () => {
  const cssName = (await readdir(new URL("_astro/", dist))).find((name) => /^BaseLayout\..*\.css$/.test(name));
  assert.ok(cssName, "shared stylesheet found");
  const css = await read(`_astro/${cssName}`);
  // Gated on html.img-reveal, which only the inline script sets.
  assert.match(css, /html\.img-reveal img\.reveal-on-load:not\(\.is-loaded\)\{opacity:0\}/);
  const motionBlocks = [...css.matchAll(/@media ?\(prefers-reduced-motion:no-preference\)\{(.*?)\}\}/gs)].map((m) => m[1]);
  assert.ok(motionBlocks.some((block) => /img\.reveal-on-load\{transition:opacity/.test(block)), "fade only when motion is allowed");
  // Without the reduced-motion guard there is no transition at all.
  const outside = css.replace(/@media ?\(prefers-reduced-motion:no-preference\)\{[^@]*\}/gs, "");
  assert.doesNotMatch(outside, /reveal-on-load\{transition/, "no transition outside the motion guard");
});

test("painted logo containers stay unpainted until their image lands", async () => {
  // Design review (20 Nov 2026): while the sponsor logo was pending, the dark
  // .fayre-lead__well capsule read as an empty banner. Painted containers carry
  // data-reveal-box; the reveal script marks them is-loaded with their image.
  const cssName = (await readdir(new URL("_astro/", dist))).find((name) => /^BaseLayout\..*\.css$/.test(name));
  const css = await read(`_astro/${cssName}`);
  assert.match(css, /html\.img-reveal \[data-reveal-box\]:not\(\.is-loaded\)\{[^}]*?background-color:(?:transparent|#0000)\b/, "container gate is present and scripting-gated");
  assert.match(css, /html\.img-reveal \[data-reveal-box\]:not\(\.is-loaded\)\{[^}]*?box-shadow:none/, "container gate drops the painted shadow too");

  const committee = await read("committee/index.html");
  assert.match(committee, /<div class="member-photo" data-reveal-box>/, "member portrait frame is gated");

  const script = (await read("index.html")).match(/<script data-image-reveal>([\s\S]*?)<\/script>/)?.[1];
  assert.match(script, /closest\("\[data-reveal-box\]"\)/, "the listener marks the painted container too");
});

test("supporter strip logos never paint as empty boxes", async () => {
  // Nick, 6 Dec 2026: the supporters moved to the homepage hero; the strip
  // logos fade in rather than painting as empty tiles.
  const html = await read("index.html");
  const section = html.split('class="thanks-hero__sponsors"')[1]?.split('<div class="thanks-hero__actions"')[0];
  assert.ok(section, "homepage supporters strip found");
  const cards = [...section.matchAll(/<img\b[^>]*loading="lazy"[^>]*>/g)];
  for (const m of cards) {
    const tag = m[0];
    // Fixed-dimension logos on coloured tiles: no empty box, no layout shift.
    assert.match(tag, /width="\d+"/, `logo declares width: ${tag.slice(0, 80)}`);
    assert.match(tag, /height="\d+"/, `logo declares height: ${tag.slice(0, 80)}`);
    assert.match(tag, /decoding="async"/, "lazy logos decode off the main thread");
  }
  assert.equal(cards.length, 8, "ribbon plus seven supporter logos are accounted for");
});

test("the hero artwork is preloaded on the Christmas hero pages", async () => {
  for (const page of ["index.html"]) {
    const html = await read(page);
    const preloads = [...html.matchAll(/<link\b[^>]*rel="preload"[^>]*as="image"[^>]*>/g)];
    assert.deepEqual(preloads.map((m) => m[0].match(/href="([^"]*)"/)?.[1]),
      [withBase("/brand/narnia-hero-landscape.avif")], `${page}: exactly one image preload, the hero artwork`);
  }
});

test("below-fold brand images are lazy, brand logos fade in everywhere", async () => {
  const html = await read("committee/index.html");
  const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
  assert.match(footer, /<img\b[^>]*loading="lazy"[^>]*>/, "footer logo is below the fold and lazy");
  for (const tag of [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0])) {
    assert.match(tag, /reveal-on-load/, `every committee-page image fades in: ${tag.slice(0, 90)}`);
  }
});
