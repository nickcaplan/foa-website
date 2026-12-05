import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const hero = readFileSync('src/components/NarniaHero.astro', 'utf8');

test('bell option shows only on the day, swings, and is static for reduced motion', () => {
  assert.match(hero, /Fayre day! Come on down/);
  assert.match(hero, /strong\[data-day=today\]~\.today-bell\{display:inline-block\}/);
  assert.match(hero, /animation:today-swing/);
  assert.match(hero, /prefers-reduced-motion:reduce\)\{\.today-bell,\.today-bell:before,\.today-bell:after\{animation:none/);
  assert.doesNotMatch(hero, /[\u2013\u2014]/);
});
