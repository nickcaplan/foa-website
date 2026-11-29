import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
test('Christmas Fayre page links to the official Zeffy raffle page in a new tab',async()=>{
 const html=await readFile('dist/events/christmas-fayre-2026/index.html','utf8');
 const link=html.match(/<a[^>]*href="(https:\/\/www\.zeffy\.com\/en-GB\/ticketing\/the-friends-of-ashleys-christmas-raffle--2026)"[^>]*>/);
 assert.ok(link,'raffle link present');
 assert.match(link[0],/target="_blank"/);assert.match(link[0],/rel="noopener noreferrer"/);
 assert.ok(html.includes('Our online Christmas raffle is open now and closes on Saturday 5th December at 7pm'));
 assert.ok(html.includes('(opens in a new tab)'));
});
test('Christmas Fayre page carries the raffle prices and prizes and no Art Competition section',async()=>{
 const html=await readFile('dist/events/christmas-fayre-2026/index.html','utf8');
 for(const text of ['over 40 prizes worth over £2,600','family days out','dining vouchers','fitness passes','beauty treatments','£2 each, 5 for £8, 10 for £15 or 20 for £25','All of the money from every ticket goes to The Friends of Ashley'])assert.ok(html.includes(text),text);
 assert.ok(!html.includes('id="xmas-art-title"'));
});
test('homepage hero swaps the Art Competition button for the Zeffy raffle page in a new tab',async()=>{
 const html=await readFile('dist/index.html','utf8');
 const hero=html.slice(html.indexOf('<div class="narnia-landscape__actions"'));
 const link=hero.match(/<a[^>]*href="https:\/\/www\.zeffy\.com\/en-GB\/ticketing\/the-friends-of-ashleys-christmas-raffle--2026"[^>]*>/);
 assert.ok(link,'hero raffle link present');assert.match(link[0],/target="_blank"/);assert.match(link[0],/rel="noopener noreferrer"/);
 assert.ok(!hero.slice(0,hero.indexOf('</div>')).includes('Art Competitio'));
});
