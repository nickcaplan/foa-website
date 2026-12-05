import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const hero = readFileSync('src/components/NarniaHero.astro', 'utf8');

test('homepage hero labels the event day and hides the label after the event ends', () => {
  assert.match(hero, /homepage && <span class="narnia-landscape__today" data-expires-at=\{fayreHide\}>/);
  assert.match(hero, /data-event-date=\{fayreDay\}/);
  assert.match(hero, /getTime\(\)\+30\*60000/);
});
