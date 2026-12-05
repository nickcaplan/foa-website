import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const hero = readFileSync('src/components/NarniaHero.astro', 'utf8');

test('snow option falls only on the day, expires with the label, and is static for reduced motion', () => {
  assert.match(hero, /The lion says come in!/);
  assert.match(hero, /class="today-fx today-snow" data-expires-at=\{fayreHide\}/);
  assert.match(hero, /\.narnia-landscape:has\(strong\[data-day=today\]\) \.today-snow:not\(\[hidden\]\)\{display:block\}/);
  assert.match(hero, /prefers-reduced-motion:reduce\)\{\.today-snow i\{top:var\(--y\);animation:none/);
  assert.doesNotMatch(hero, /[\u2013\u2014]/);
});
