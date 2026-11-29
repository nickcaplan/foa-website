import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
test('homepage shows one line of Fayre highlights taken from the Fayre timeline',async()=>{
 const html=await readFile('dist/index.html','utf8');
 const block=html.match(/<section class="fayre-highlights"[\s\S]*?<\/section>/)?.[0];
 assert.ok(block,'highlights present');
 assert.match(block,/Christmas tree auction <time>13:15<\/time>/);
 assert.match(block,/Ashley School Choir <time>14:00<\/time>/);
 assert.ok(block.includes('Online raffle, prizes worth over £2,600'));
 assert.match(block,/href="[^"]*\/events\/christmas-fayre-2026\/#xmas-timeline-title"/);
 assert.ok(!block.includes('—'));
});
