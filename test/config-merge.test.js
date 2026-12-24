'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {merge}=require('../public/config-merge.js');
const C=x=>structuredClone(x);
test('distinct changes merge; returned revision comes only from remote and no legacy AI secret leaks',()=>{
 const b={updatedAt:3,title:'old',ai:{apiKey:'synthetic',model:'a'},theme:'light'},l={...b,updatedAt:999,title:'new'},r={...b,updatedAt:4,theme:'dark'};
 assert.deepEqual(merge(b,l,r),{ok:true,config:{updatedAt:4,title:'new',ai:{model:'a'},theme:'dark'}});assert.equal(b.ai.apiKey,'synthetic');
});
test('overlap has no override and no values in the diagnostic',()=>{assert.deepEqual(merge({name:'a'},{name:'local'},{name:'remote'}),{ok:false,reason:'conflict',conflicts:['/name']});});
test('keyed records merge; independent field changes survive a reorder',()=>{
 const b={list:[{id:'a',x:1},{id:'b',x:1}]},l=C(b),r=C(b);l.list.reverse();l.list[0].x=2;r.list[0].x=3;
 assert.deepEqual(merge(b,l,r).config.list,[{id:'b',x:2},{id:'a',x:3}]);
});
test('reject delete-vs-edit, two different reorders, and concurrent non-keyed list changes',()=>{
 const b={list:[{id:1},{id:2},{id:3}]};let l=C(b),r=C(b);l.list.shift();r.list[0].label='changed';assert.equal(merge(b,l,r).ok,false);
 l={list:[b.list[1],b.list[0],b.list[2]]};r={list:[b.list[0],b.list[2],b.list[1]]};assert.deepEqual(merge(b,l,r).conflicts,['/list']);
 assert.equal(merge({layout:[1,2]},{layout:[2,1]},{layout:[1,2,3]}).ok,false);
});
test('independent deletion vs unchanged succeeds; same-id divergent additions conflict',()=>{
 assert.deepEqual(merge({a:1,b:1},{a:1},{a:2,b:1}).config,{a:2});assert.equal(merge({list:[]},{list:[{id:'x',v:'L'}]},{list:[{id:'x',v:'R'}]}).ok,false);
});
test('page aliases rebuilt from explicitly selected page without dropping global widget settings',()=>{
 const b={pages:[{id:'a',items:[{id:'t',name:'Ta'}],widgets:{layout:['1']}},{id:'b',items:[{id:'u',name:'Ub'}],widgets:{layout:['2']}}],items:[{id:'t',name:'Ta'}],widgets:{layout:['1'],style:'s'}};
 const l=C(b),r=C(b);l.pages[0].items[0].name='Ta2';l.items=C(l.pages[0].items);r.pages[1].items[0].name='Ub2';r.items=C(r.pages[1].items);r.widgets.layout=['2'];r.widgets.style='s2';
 const opt={pageId:'a',mirrors:[{top:['items'],page:['items']},{top:['widgets','layout'],page:['widgets','layout']}]};const m=merge(b,l,r,opt);assert.equal(m.ok,true);assert.deepEqual(m.config.items,[{id:'t',name:'Ta2'}]);assert.equal(m.config.pages[1].items[0].name,'Ub2');assert.deepEqual(m.config.widgets,{layout:['1'],style:'s2'});
});
test('legacy, inconsistent and absent page mirrors are not silently dropped',()=>{
 const opt={mirrors:[{top:['items'],page:['items']}]};let b={items:['one'],theme:'a'};assert.deepEqual(merge(b,{...b,items:['two']},{...b,theme:'b'},opt).config,{items:['two'],theme:'b'});
 b={pages:[{id:'p',items:['page']}],items:['legacy'],a:1};assert.deepEqual(merge(b,{...b,items:['edited']},{...b,a:2},opt).config.items,['edited']);
});
test('forbidden object keys rejected, secret values not echoed on failure',()=>{
 const bad=JSON.parse('{"__proto__":{"mark":1}}');assert.deepEqual(merge({},bad,{}),{ok:false,reason:'invalid_input',conflicts:['']});assert.equal({}.mark,undefined);
});
test('data plugin tokens are not exposed by merge',()=>{const b={widgets:{dataPlugins:[{id:'p',authHeader:'dummy',title:'a'}]},a:1},l=C(b),r=C(b);l.a=2;r.widgets.dataPlugins[0].title='b';assert.deepEqual(merge(b,l,r).config.widgets.dataPlugins,[{id:'p',title:'b'}]);});

