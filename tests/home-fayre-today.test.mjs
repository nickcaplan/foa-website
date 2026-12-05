import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const hero = readFileSync('src/components/NarniaHero.astro', 'utf8');

test('homepage hero labels the event day and hides the label after the event ends', () => {
  assert.match(hero, /<p class="narnia-landscape__today"><span data-expires-at=\{fayreHide\}><strong data-event-date=\{fayreDay\} hidden><\/strong><\/span><\/p>/);
  assert.match(hero, /narnia-landscape__today\{display:block;height:1\.5rem/);
  assert.match(hero, /data-event-date=\{fayreDay\}/);
  assert.match(hero, /getTime\(\)\+30\*60000/);
});

test('the Today label animates only on the day and respects reduced motion', () => {
  assert.match(hero, /strong\[data-day=today\]\{[^}]*animation:today-shimmer/);
  assert.match(hero, /strong\[data-day=today\]::before\{[^}]*animation:today-pulse/);
  assert.match(hero, /prefers-reduced-motion:reduce\)\{\.narnia-landscape__today strong\[data-day=today\]\{animation:none/);
  assert.match(readFileSync('src/lib/event-visibility.ts', 'utf8'), /label\.dataset\.day = text\.toLowerCase\(\)/);
});

