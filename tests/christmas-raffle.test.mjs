import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
test('the closed raffle is gone from the Fayre page and the homepage',async()=>{
 for(const page of ['dist/events/christmas-fayre-2026/index.html','dist/index.html']){
  const html=await readFile(page,'utf8');
  assert.ok(!html.includes('zeffy.com'),`${page}: no Zeffy link`);
  assert.ok(!html.includes('xmas-raffle-title'),`${page}: no raffle section`);
 }
});
