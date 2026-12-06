import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
test('the closed raffle is gone from the Fayre page and the homepage',async()=>{
 for(const page of ['dist/events/christmas-fayre-2026/index.html','dist/index.html']){
  const html=await readFile(page,'utf8');
  assert.ok(!html.includes('zeffy.com'),`${page}: no Zeffy link`);
  assert.ok(!html.includes('xmas-raffle-title'),`${page}: no raffle section`);
 }
});
test('homepage thank-you hero has no raffle or Art Competition button',async()=>{
 const html=await readFile('dist/index.html','utf8');
 const hero=html.match(/<section class="thanks-hero"[\s\S]*?<\/section>/)?.[0];
 assert.ok(hero,'thank-you hero present');
 assert.ok(!hero.includes('zeffy.com'));assert.ok(!hero.includes('Art Competitio'));
});
