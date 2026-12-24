'use strict';
const test=require('node:test'),a=require('node:assert/strict'),I=require('../public/i18n.js');
I.register(require('../public/locales-en.js'));
test('language switch and source-only translation preserve interpolated user data',()=>{
 I.setLocale('en-US');a.equal(I.locale(),'en');a.equal(I.t('管理与设置'),'Manage & settings');
 const content='设置 · 删除 · 正常';
 a.equal(I.tpl([ '便签标题: ', '' ],content),'Note title: '+content);
 I.setLocale('zh-CN');a.equal(I.t('管理与设置'),'管理与设置');a.equal(I.tpl(['便签标题: ',''],content),'便签标题: '+content);
 a.equal(I.normalize('fr'),'zh-CN');
});
test('configuration language is optional and validates supported values only',()=>{
 const s=require('../portal-store');a.doesNotThrow(()=>s.validateConfig({items:[],uiLocale:'en'}));a.doesNotThrow(()=>s.validateConfig({items:[]}));a.throws(()=>s.validateConfig({items:[],uiLocale:'bad'}));
});
test('static translations touch only marked nodes; preserve form values and user content',()=>{
 const fake=(tag,atts={},children=0,ignored=false)=>({tagName:tag,childElementCount:children,attrs:{...atts},textContent:'设置',value:'设置',getAttribute(k){return this.attrs[k]??null},hasAttribute(k){return k in this.attrs},setAttribute(k,v){this.attrs[k]=v},closest(){return ignored?{}:null}});
 const own=fake('SPAN',{'data-i18n':'设置'}),input=fake('INPUT',{'data-i18n-placeholder':'输入密码','data-i18n':'设置'}),user=fake('DIV',{'data-i18n':'设置'},0,true),icon=fake('BUTTON',{'data-i18n':'设置'},1),o=fake('OPTION',{'data-i18n':'设置'});
 I.setLocale('en',{querySelectorAll:()=>[own,input,user,icon,o]});a.equal(own.textContent,'Settings');a.equal(input.value,'设置');a.equal(input.attrs.placeholder,'Enter passcode');for(const n of [user,icon,o])a.equal(n.textContent,'设置');
});
