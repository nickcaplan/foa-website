import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const load=async()=>JSON.parse(await readFile('src/content/newsletters/christmas-round-up-2026.json','utf8'));
test('11 December newsletter is the latest issue and the 27 November issue moves to the archive',async()=>{
 const issue=await load();
 assert.equal(issue.published,'2026-12-11');assert.equal(issue.latest,true);
 const copy=JSON.stringify(issue);
 for(const required of ['THEFRIENDSOFASHLEY',"Santa's Grotto",'Cristy','Summer Fete'])assert.ok(copy.includes(required),required);
 for(const excluded of ['Hi Jennie','jratcliff@','foacommsteam','Bcc','XXX','£XXXX','Heathside'])assert.ok(!copy.includes(excluded),excluded);
 const fayre=JSON.parse(await readFile('src/content/newsletters/christmas-fayre-2026.json','utf8'));assert.equal(fayre.latest,false);
 const html=await readFile('dist/newsletter/index.html','utf8');
 assert.ok(!html.includes('<template data-newsletter-next>'));
 assert.ok(html.includes('Friday 11th December'));
 const archive=html.slice(html.indexOf('Previous newsletters'),html.indexOf('<aside class="newsletter-issue-index"'));
 assert.ok(archive.includes('Christmas Fayre News'));assert.ok(archive.includes('November News'));assert.ok(!archive.includes('Christmas Round-up'));
});
test('11 December funds paper uses the four reconciled amounts and renders their total once',async()=>{
 const issue=await load();
 const exact=[['Fireworks',3684],['Christmas Fayre',5586],['Happy Bags',220],['Pre-loved uniform',435]];
 const section=issue.sections.find(x=>x.title==='Funds raised this term');
 assert.deepEqual(section.fundsPaper.map(({label,amount})=>[label,amount]),exact);
 assert.equal(section.fundsPaper.reduce((sum,{amount})=>sum+amount,0),9925);
 const html=await readFile('dist/newsletter/index.html','utf8');
 const parts=[...html.matchAll(/<dl class="newsletter-funds-paper"[^>]*>([\s\S]*?)<\/dl>/g)];
 assert.equal(parts.length,1);
 for(const value of ['£3,684','£5,586','£220','£435','£9,925']) assert.ok(parts[0][1].includes(`>${value}<`),value);
 assert.doesNotMatch(parts[0][1], /£655|>\s*\+\s*</);
});
test('11 December newsletter never shows a web address as link text',async()=>{
 const texts=[...JSON.stringify(await load()).matchAll(/\[([^\]]+)\]\(/g)].map(m=>m[1]);
 assert.ok(texts.length>=7);
 for(const t of texts.filter(x=>!x.includes("@")))assert.ok(!/www\.|https?:|\.org|\.com|\.co\.uk|\//i.test(t),t);
});
test('latest newsletter shows a forward arrow on same-site links only; archived issues are unchanged',async()=>{
 const html=await readFile('dist/newsletter/index.html','utf8');
 const split=html.indexOf('Previous newsletters');
 const latest=html.slice(0,split);
 const archived=await readFile('dist/newsletter/half-term-2026/index.html','utf8');
 const internal=[...latest.matchAll(/<a class="text-link" href="\/[^"]*">(.*?)<\/a>/g)];
 assert.equal(internal.length,4,'the latest issue renders once, fully open: each same-site link appears exactly once');
 for(const [,inner] of internal)assert.ok(/<span class="cta-tail">[^<]+<span class="cta-icon" aria-hidden="true"><svg data-cta-arrow="forward"/.test(inner),inner);
 assert.ok(!archived.split('<article class="newsletter-issue newsletter-sheet"')[1].split('</article>')[0].includes('data-cta-arrow="forward"'),'only the latest sheet gets same-site arrows');
});
