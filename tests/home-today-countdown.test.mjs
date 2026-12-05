import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const hero = readFileSync('src/components/NarniaHero.astro', 'utf8') + readFileSync('src/pages/index.astro', 'utf8');

test('countdown line counts down while open, says Last chance in the final hour, and expires', () => {
  assert.match(hero, /data-fayre-countdown data-start=\{fayreStart\} data-end=\{fayreEnd\}>/);
  assert.match(hero, /Doors open for another \$\{Math\.floor\(mins \/ 60\)\}h/);
  assert.match(hero, /Last chance! Doors close in \$\{mins\}m/);
  assert.match(hero, /if \(mins <= 60\)/);
  assert.match(hero, /\.today-countdown\{display:grid;min-height:1\.5rem/);
  assert.doesNotMatch(hero, /[\u2013\u2014]/);
});
