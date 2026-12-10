import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const load=async()=>JSON.parse(await readFile('src/content/newsletters/christmas-round-up-2026.json','utf8'));
test('11 December newsletter is the latest issue and the 27 November issue moves to the archive',async()=>{
 const issue=await load();
 assert.equal(issue.published,'2026-12-11');assert.equal(issue.latest,true);
 const copy=JSON.stringify(issue);
 for(const required of ['THEFRIENDSOFASHLEY',"Santa's Grotto",'Cristy','£9,925','Summer Fete'])assert.ok(copy.includes(required),required);
 for(const excluded of ['Hi Jennie','jratcliff@','foacommsteam','Bcc','XXX','£XXXX','Heathside'])assert.ok(!copy.includes(excluded),excluded);
 const fayre=JSON.parse(await readFile('src/content/newsletters/christmas-fayre-2026.json','utf8'));assert.equal(fayre.latest,false);
 const html=await readFile('dist/newsletter/index.html','utf8');
 assert.ok(!html.includes('<template data-newsletter-next>'));
 assert.ok(html.includes('Friday 11th December'));
 const archive=html.slice(html.indexOf('Previous newsletters'),html.indexOf('<aside class="newsletter-issue-index"'));
 assert.ok(archive.includes('Christmas Fayre News'));assert.ok(archive.includes('November News'));assert.ok(!archive.includes('Christmas Round-up'));
});
test('11 December newsletter never shows a web address as link text',async()=>{
 const texts=[...JSON.stringify(await load()).matchAll(/\[([^\]]+)\]\(/g)].map(m=>m[1]);
 assert.ok(texts.length>=7);
 for(const t of texts.filter(x=>!x.includes("@")))assert.ok(!/www\.|https?:|\.org|\.com|\.co\.uk|\//i.test(t),t);
});
test('latest newsletter shows a forward arrow on same-site links only; archived issues are unchanged',async()=>{
 const html=await readFile('dist/newsletter/index.html','utf8');
 const split=html.indexOf('Previous newsletters');
 const latest=html.slice(0,split),rest=html.slice(split);
 const internal=[...latest.matchAll(/<a class="text-link" href="\/[^"]*">(.*?)<\/a>/g)];
 assert.equal(internal.length,4,'the latest issue renders once, fully open: each same-site link appears exactly once');
 for(const [,inner] of internal)assert.ok(/<span class="cta-tail">[^<]+<span class="cta-icon" aria-hidden="true"><svg data-cta-arrow="forward"/.test(inner),inner);
 assert.ok(!rest.includes('data-cta-arrow="forward"'),'only the latest sheet gets same-site arrows');
});
