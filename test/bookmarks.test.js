'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../public/bookmark-core');
const row=(url,dir,source='Chrome')=>({url,title:dir,path:['目录',dir],source});
const generate=()=>{let n=0;return ()=>String(++n);};
test('One URL across different subfolders, sources, names and later batches',()=>{
  const rows=[
    row('https://EXAMPLE.org:443/docs/?b=2&a=1&utm_source=mail','甲'),
    row('https://example.org/docs/?b=2&a=1&utm_source=mail','乙','Edge'),
    row('https://example.org/docs/?b=2&a=1&utm_source=mail','丙')
  ];
  const first=C.plan(C.empty(),rows,'separate',[]);
  assert.equal(first.accepted.length,1);
  assert.equal(first.duplicates.length,2);
  const doc=first.build(generate());
  assert.deepEqual(doc.items[0].path,['Chrome','目录','甲']);
  assert.equal(doc.items[0].url,'https://example.org/docs/?b=2&a=1&utm_source=mail');
  assert.equal(C.plan(doc,rows.reverse(),'merge',['其他']).accepted.length,0);
  assert.throws(()=>C.validate({...doc,items:[...doc.items,{...rows[0],id:'2'}]}),/已存在/);
});
test('Distinct services, routes, ordered values and case-sensitive paths survive',()=>{
  const urls=['http://a.test','https://a.test','https://a.test:8080','https://a.test/X','https://a.test/x',
    'https://a.test/#/a','https://a.test/#/b','https://a.test/?k=a&k=b','https://a.test/?k=b&k=a'];
  assert.equal(C.plan(C.empty(),urls.map(u=>row(u,'相同标题')),'merge',[]).accepted.length,urls.length);
});
test('Only exact URLs merge across browsers; slash and query differences survive', () => {
  const base='https://example.test';
  const urls=['/portal','/portal?env=test','/portal','/portal/','/portal?env=prod'];
  const rows=urls.map((url,i)=>row(base+url,i<2?'巡检':'文档',i<2?'Chrome':'Edge'));
  const first=C.plan(C.empty(),rows,'merge',[]);
  assert.equal(first.accepted.length,4);
  assert.equal(first.duplicates.length,1);
  const doc=first.build(generate());
  assert.equal(C.plan(doc,rows,'merge',[]).accepted.length,0);
  const distinct=['?a=1&b=2','?b=2&a=1','?utm_source=a','?utm_source=b','?gclid=x'];
  assert.equal(C.plan(doc,distinct.map(q=>row(base+'/portal'+q,'文档')),'merge',[]).accepted.length,5);
});
test('Unsafe targets and external icons are rejected',()=>{
  for(const url of ['file:///tmp','javascript:void(0)','data:text/html,x','//host','https://user:pass@site.org','chrome://settings',''])assert.equal(C.address(url),null);
  assert.equal(C.image('https://icon.test/p.png'),'');
  assert.equal(C.image('data:image/svg+xml;base64,PHN2Zz4='),'');
});
test('Replace is confined to the target folder, trash is revived exactly once',()=>{
  const rows=['a','b','c'].map(s=>row('https://'+s+'.example',s));
  const db=C.plan(C.empty(),rows,'merge',[]).build(generate());
  db.items[2].deleted=1;
  assert.throws(()=>C.plan(db,rows,'replace',[]));
  const p=C.plan(db,[rows[1],rows[2],rows[2]],'replace',['目录','a']);
  assert.equal(p.removed.length,1);
  assert.equal(p.duplicates.length,2);
  assert.equal(p.revived,1);
  assert.deepEqual(p.build(generate()).items.map(b=>b.id),['2','3']);
});
test('Large multi-directory import is idempotent',()=>{
  const input=Array.from({length:12000},(_,i)=>row('https://local.test/path/'+(i%3000),String(i%113),String(i%7)));
  const p=C.plan(C.empty(),input,'separate',[]);
  assert.equal(p.duplicates.length,9000);
  const db=p.build(generate());
  assert.equal(db.items.length,3000);
  assert.equal(C.plan(db,input,'merge',[]).accepted.length,0);
});
