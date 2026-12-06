import{test,expect}from'@playwright/test';
test.beforeEach(async({page})=>{await page.clock.setFixedTime(new Date('2026-10-11T12:00:00Z'))});
for(const width of[320,390,768,1024,1280,1440,1920])for(const scale of[1,2])test(`parent reading layout ${width} ${scale}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/events/christmas-fayre-2026/');await page.evaluate(s=>document.documentElement.style.fontSize=`${16*s}px`,scale);await page.evaluate(()=>document.fonts.ready);
 await expect(page.locator('.xmas-section,.xmas-notes,.xmas-upcoming,.xmas-followup')).toHaveCount(0);
 const edges=await page.locator('.narnia-landscape,.fayre-supporters').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return{left:r.left,right:r.right}}));for(const edge of edges.slice(1)){expect(Math.abs(edge.left-edges[0].left)).toBeLessThan(1);expect(Math.abs(edge.right-edges[0].right)).toBeLessThan(1)}
 const errors=await page.locator('.xmas-stage .button').evaluateAll(es=>es.flatMap(e=>{const l=e.querySelector('.cta-label')!,a=e.querySelector('.cta-icon')!;const walker=document.createTreeWalker(l,NodeFilter.SHOW_TEXT),rects:any[]=[];let node;while(node=walker.nextNode()){if(node.parentElement?.closest('[aria-hidden=true],.visually-hidden')||!node.textContent?.trim())continue;const range=document.createRange();range.selectNodeContents(node);for(const rr of range.getClientRects()){(rr as any).nodeText=node.textContent;rects.push(rr)}}const ar=a.getBoundingClientRect();return rects.filter(r=>r.width>1&&r.height>1&&r.right>ar.left&&r.left<ar.right&&r.bottom>ar.top&&r.top<ar.bottom).map(r=>({text:e.textContent,nodeText:r.nodeText,width:r.width,rL:r.left,rR:r.right,rT:r.top,rB:r.bottom,iL:ar.left,iR:ar.right,iT:ar.top,iB:ar.bottom}))}));expect(errors).toEqual([]);
 const heroAlignment=await page.locator('.narnia-landscape h1,.narnia-landscape__copy').evaluateAll(es=>es.map(e=>getComputedStyle(e).textAlign));expect(new Set(heroAlignment)).toEqual(new Set(['center']));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
});

test('reworked Fayre actions complete their public journeys and remain useful without JavaScript',async({page,browser})=>{
 await page.goto('/events/christmas-fayre-2026/');await expect(page.locator('a[href*="zeffy.com"]')).toHaveCount(0);
 const context=await browser.newContext({javaScriptEnabled:false});const nojs=await context.newPage();await nojs.goto('/events/christmas-fayre-2026/');await expect(nojs.locator('a[href*="zeffy.com"]')).toHaveCount(0);await expect(nojs.locator('main a[href^="mailto:"]')).toHaveCount(0);await context.close();
});

for(const width of [320,390,1280,1440,1920])test(`short copy has no last-line orphan ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/events/christmas-fayre-2026/');await page.evaluate(()=>document.fonts.ready);
 const orphans=await page.locator('.xmas-stage h2,.xmas-points li').evaluateAll(es=>es.flatMap(e=>{const groups=new Map<number,string[]>();const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const t=walker.currentNode;for(const m of t.textContent!.matchAll(/\S+/g)){const r=document.createRange();r.setStart(t,m.index!);r.setEnd(t,m.index!+m[0].length);const raw=r.getBoundingClientRect().top;const y=[...groups.keys()].find(k=>Math.abs(k-raw)<=8)??raw;groups.set(y,[...(groups.get(y)||[]),m[0]])}}const lines=[...groups.values()];return lines.length>1&&lines.at(-1)!.length<2?[{text:e.textContent,lines}]:[]}));expect(orphans).toEqual([]);
 await expect(page.locator('.xmas-stage > .fayre-leads')).toHaveCount(0);
});
for(const width of [390,1280,1440,1920])test(`contact section is removed ${width}`,async({page})=>{
 // Nick, 6 Dec 2026: Get in touch is gone; the page keeps only the supporters part.
 await page.setViewportSize({width,height:1000});await page.goto('/events/christmas-fayre-2026/');await page.evaluate(()=>document.fonts.ready);
 await expect(page.locator('#xmas-contact-title,.xmas-contact__leads,.xmas-contact')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
});

for(const width of [320,390,768,1440])test(`Fayre page hero has no expired raffle CTA at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});await page.goto('/events/christmas-fayre-2026/');await page.evaluate(()=>document.fonts.ready);
 const hero=page.locator('.narnia-landscape');
 await expect(hero.getByRole('link',{name:/^Raffle/})).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
});
