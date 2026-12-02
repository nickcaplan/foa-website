import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';
const source = await readFile('src/lib/fireworks-availability.ts','utf8');
const compiled = ts.transpileModule(source,{ compilerOptions:{module:ts.ModuleKind.ES2022}}).outputText;
const {remaining,totals,compareRemaining,helpItems,isSnapshot,retainValid} = await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));
const now = Date.parse('2026-11-05T17:00:00Z');
const activity={checkedAt:'2026-11-05T16:30:00Z',rows:[{endsAt:'2026-11-05T16:59:59Z',open:4},{endsAt:'2026-11-05T17:00:00Z',open:2},{endsAt:'2026-11-05T17:30:00Z',open:3}]};
test('excludes ended at exact boundary, retains ongoing and upcoming places',()=>assert.equal(remaining(activity,now),3));
test('unavailable and invalid data are not zero',()=>{for(const a of [undefined,{}, {...activity,unavailable:true},{...activity,checkedAt:'2026-11-05T18:00:00Z'},{...activity,rows:[{endsAt:'bad',open:4}]}]) assert.equal(remaining(a,now),null);});
test('fresh fully filled and ended shifts yield genuine zero',()=>assert.equal(remaining({...activity,rows:[{endsAt:'2026-11-05T18:00:00Z',open:0}]},now),0));

test('totals suppress incomplete capacities over ongoing and upcoming shifts',()=>{
 assert.deepEqual(totals({checkedAt:'2026-11-05T16:30:00Z',rows:[{endsAt:'2026-11-05T17:30:00Z',open:3,capacity:6},{endsAt:'2026-11-05T18:00:00Z',open:2,capacity:null}]},now),{open:5,capacity:null});
 assert.deepEqual(totals({checkedAt:'2026-11-05T16:30:00Z',rows:[{endsAt:'2026-11-05T17:30:00Z',open:0,capacity:null}]},now),{open:0,capacity:null});
 for(const a of [undefined,{...activity,unavailable:true},{checkedAt:'2026-11-05T16:30:00Z',rows:[{endsAt:'2026-11-05T17:30:00Z',open:3,capacity:2}]},{checkedAt:'2026-11-05T16:30:00Z',rows:[{endsAt:'2026-11-05T17:30:00Z',open:3,capacity:21}]},{checkedAt:'2026-11-05T16:30:00Z',rows:[{endsAt:'2026-11-05T17:30:00Z',open:3,capacity:2.5}]}]) assert.equal(totals(a,now),null);
});

test('snapshot validation accepts known capacities and rejects bad ones',()=>{
 assert.equal(isSnapshot({schema:1,activities:{QCAFK:{...activity,rows:[{endsAt:'2026-11-05T17:30:00Z',open:3,capacity:6}]}}}),true);
 assert.equal(isSnapshot({schema:1,activities:{QCAFK:{...activity,rows:[{endsAt:'2026-11-05T17:30:00Z',open:0,capacity:null}]}}}),true);
 for(const capacity of [2,21,2.5,'6']) assert.equal(isSnapshot({schema:1,activities:{QCAFK:{...activity,rows:[{endsAt:'2026-11-05T17:30:00Z',open:3,capacity}]}}}),false);
});

test('orders descending validated totals, stable ties, unknown last',()=>{
 const rows=[{name:'Prize',n:14},{name:'Bar',n:5},{name:'Entrance',n:17},{name:'Tokens',n:10},{name:'Unknown',n:null}];
 assert.deepEqual(rows.sort((a,b)=>compareRemaining(a.n,b.n)).map(x=>x.name),['Entrance','Prize','Tokens','Bar','Unknown']);
 assert.equal(compareRemaining(5,5),0);assert.equal(compareRemaining(null,null),0);assert.ok(compareRemaining(0,null)<0);
});

test('validates nested published snapshots before assignment',()=>{
 assert.equal(isSnapshot({schema:1,activities:{QCAFK:activity}}),true);
 assert.equal(isSnapshot({schema:1,activities:{QCAFK:{unavailable:true}}}),true);
 for(const v of [null,[],{}, {schema:1,activities:null},{schema:1,activities:{QCAFK:null}},{schema:1,activities:{QCAFK:{...activity,rows:[null]}}},{schema:1,activities:{QCAFK:{...activity,rows:[{endsAt:'bad',open:1}]}}}]) assert.equal(isSnapshot(v),false);
});

test('stale validated counts remain visible without rewriting their timestamp',()=>assert.equal(remaining({...activity,checkedAt:'2026-11-05T09:00:00Z'},now),3));
test('partial/unavailable or older updates cannot erase last valid counts',()=>{
 const previous={schema:1,activities:{QCAFK:activity}};
 for(const next of [{schema:1,activities:{}},{schema:1,activities:{QCAFK:{unavailable:true}}},{schema:1,activities:{QCAFK:{...activity,checkedAt:'2026-11-05T09:00:00Z'}}}]) assert.deepEqual(retainValid(previous,next,now).activities.QCAFK,activity);
});

test('valid response recovers a previously unavailable activity',()=>assert.deepEqual(retainValid({schema:1,activities:{QCAFK:{unavailable:true}}},{schema:1,activities:{QCAFK:activity}},now).activities.QCAFK,activity));

test('future response cannot poison valid history or prevent recovery',()=>{
 const previous={schema:1,activities:{QCAFK:activity}};
 const future={schema:1,activities:{QCAFK:{...activity,checkedAt:'2026-11-05T19:00:00Z'}}};
 assert.deepEqual(retainValid(previous,future,now).activities.QCAFK,activity);
 assert.deepEqual(retainValid(previous,{schema:1,activities:{QCAFK:{...activity,checkedAt:'2026-11-05T16:45:00Z'}}},now).activities.QCAFK.checkedAt,'2026-11-05T16:45:00Z');
});

 test('complete capacities sum while unknown ended rows do not hide the denominator',()=>{
 assert.deepEqual(totals({...activity,rows:[{endsAt:'2026-11-05T16:59:59Z',open:0,capacity:null},{endsAt:'2026-11-05T18:00:00Z',open:1,capacity:3},{endsAt:'2026-11-05T18:30:00Z',open:0,capacity:3}]},now),{open:1,capacity:6});
 assert.deepEqual(totals({...activity,rows:[{endsAt:'2026-11-05T18:00:00Z',open:1,capacity:3},{endsAt:'2026-11-05T18:30:00Z',open:0,capacity:null}]},now),{open:1,capacity:null});
 });

test('help items list the two activities with most open places, ties by listed order',()=>{
 const items=[{name:'A',count:4},{name:'B',count:14},{name:'C',count:8},{name:'D',count:8},{name:'E',count:null}];
 assert.deepEqual(helpItems(items).map(r=>[r.name,r.count,r.label]),[['B',14,'places\u00A0left'],['C',8,'places\u00A0left']]);
 assert.deepEqual(helpItems([{name:'A',count:1},{name:'B',count:0}]).map(r=>[r.name,r.count,r.label]),[['A',1,'place\u00A0left']]);
 assert.deepEqual(helpItems([{name:'A',count:0},{name:'B',count:null}]),[{name:null,count:null,label:'Every activity is covered. Thank you.'}]);
 assert.equal(helpItems([{name:'A',count:null}]),null);assert.equal(helpItems([]),null);
});
