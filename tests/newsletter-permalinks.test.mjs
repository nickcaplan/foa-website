import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

const base = (process.env.BASE_PATH || '/').replace(/\/$/, '');
const site = (process.env.SITE_URL || 'https://www.thefriendsofashley.org').replace(/\/$/, '');

test('every published newsletter has a complete standalone route and its existing hub anchor', async () => {
  const entries = (await readdir('src/content/newsletters')).filter(file => file.endsWith('.json'));
  const issues = await Promise.all(entries.map(async file => ({ id: file.slice(0, -5), ...JSON.parse(await readFile(`src/content/newsletters/${file}`, 'utf8')) })));
  const hub = await readFile('dist/newsletter/index.html', 'utf8');
  const manifest = await readFile('dist/sitemap-0.xml', 'utf8');
  assert.equal(issues.filter(issue => issue.latest).length, 1);
  const ordered = [...issues.filter(issue => issue.latest), ...issues.filter(issue => !issue.latest).sort((a,b) => b.published.localeCompare(a.published))];
  const positions = ordered.map(({ id }) => hub.indexOf(`id="newsletter-issue-${id}"`));
  assert(positions.every((position, index) => position >= 0 && (!index || position > positions[index - 1])));
  // The hub shows the latest issue in full, so its hero carries no link to
  // that issue's standalone page; archived issues keep their card hrefs.
  const hero = hub.match(/<section class="view-hero[^"]*"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert(hero, 'hub hero panel found');
  assert(!hub.includes('class="newsletter-back" data-newsletter-back='), 'hub has no return controls');
  for (const { id, sections, published, latest } of issues) {
    const url = `${base}/newsletter/${id}/`;
    const html = await readFile(`dist/newsletter/${id}/index.html`, 'utf8');
    const article = html.match(/<article class="newsletter-issue newsletter-sheet"[^>]*>([\s\S]*?)<\/article>/)?.[1];
    assert(article, id);
    assert.equal((article.match(/<section class="newsletter-summary-section\b/g) ?? []).length, sections.length, id);
    assert(article.includes(`datetime="${new Date(published).toISOString()}"`), id);
    assert(!article.includes('newsletter-archive-link'), id);
    assert(hub.includes(`href="#newsletter-issue-${id}"`), id);
    if (latest) {
      assert(!hero.includes(`href="${url}"`), id);
      assert(!hero.includes('Open issue page'), id);
    } else {
      assert(hub.includes(`href="${url}"`), id);
    }
    assert(html.includes(`<link rel="canonical" href="${site}${url}">`), id);
    if (latest) {
      assert(!html.includes('class="newsletter-back" data-newsletter-back='), 'latest standalone issue has no return controls');
    } else {
      const returns = [...html.matchAll(/<div class="newsletter-back" data-newsletter-back="(top|bottom)"[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>[\s\S]*?<span[^>]*>All Newsletters<\/span>/g)];
      assert.deepEqual(returns.map(match => [match[1], match[2]]), [['top', `${base}/newsletter/`], ['bottom', `${base}/newsletter/`]], id);
      assert(returns[0].index > html.indexOf('</h1>') && returns[0].index < html.indexOf('<article class="newsletter-issue newsletter-sheet"'), id);
      assert(returns[1].index > html.lastIndexOf('</article>') && returns[1].index < html.indexOf('<footer class="site-footer'), id);
    }
    assert(manifest.includes(`<loc>${site}${url}</loc>`), id);
  }
  // The hub hero uses the shared compact variant (its letter carries its own
  // letterhead); standalone issue pages keep the standard hero.
  assert(hub.includes('view-hero view-hero--compact'));
  for (const { id } of issues) {
    const issueHtml = await readFile(`dist/newsletter/${id}/index.html`, 'utf8');
    assert(!issueHtml.includes('view-hero--compact'), id);
  }
  const autumn = await readFile('dist/newsletter/autumn-term-2026/index.html', 'utf8');
  assert.match(autumn, /16:30 to 18:30/); // Historical copy must stay verbatim on its permanent page too.
});
