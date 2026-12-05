import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const hero = readFileSync('src/components/NarniaHero.astro', 'utf8');
const home = readFileSync('src/pages/index.astro', 'utf8');

test('lantern option flickers only on the day, expires with the label, and is static for reduced motion', () => {
  assert.match(hero, /narnia-landscape__art[^\n]*\/>\n\{homepage && <div class="today-fx today-lantern" data-expires-at=\{fayreHide\}/);
  assert.match(hero, /\.narnia-landscape:has\(strong\[data-day=today\]\) \.today-lantern:not\(\[hidden\]\)\{display:block\}/);
  assert.match(hero, /animation:today-flicker/);
  assert.match(hero, /prefers-reduced-motion:reduce\)\{\.today-lantern i\{animation:none/);
  assert.doesNotMatch(hero, /[\u2013\u2014]/);
  assert.match(home, /LAMP_X = 0\.066, LAMP_Y = 0\.418/);
  assert.doesNotMatch(hero, /LAMP_X/);
});
