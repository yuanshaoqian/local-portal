(function(root,factory){
  'use strict';

  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.PortalModules=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
const L10N=globalThis.PortalI18n||(typeof require==='function'?require('./i18n.js'):{t:x=>x,tpl:(a,...v)=>a.reduce((s,x,i)=>s+(i?String(v[i-1]):'')+x,''),locale:()=> 'zh-CN'});
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const registry=new Map();
  function validUrl(v){
    if(typeof v!=='string'||v.length>2048)return false;
    if(!v.trim())return true;
    try{const u=new URL(v.replace(/\{host\}/g,'127.0.0.1'));return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&!u.hash;}catch{return false;}
  }
  function valid(spec,value){return spec.type==='url'?validUrl(value):spec.type==='boolean'?typeof value==='boolean':spec.values.includes(value);}
  // Trusted installed code only. No user-defined code path, import, or script execution.
  function register(def){
    if(!def||typeof def.id!=='string'||!/^([a-z][a-z0-9]*)(-[a-z0-9]+)*$/.test(def.id)||registry.has(def.id))throw new TypeError('Invalid module id');
    const choices=(def.choices||[]).map(s=>{
      if(!s||typeof s.key!=='string'||!/^[a-z][a-zA-Z0-9]*$/.test(s.key)||['constructor','prototype'].includes(s.key))throw new TypeError('Invalid option schema');
      const spec={key:s.key,title:String(s.title),type:s.type||'select',default:s.default,values:Object.freeze([...(s.values||[])])};
      if(!['url','boolean','select'].includes(spec.type)||!valid(spec,spec.default))throw new TypeError('Invalid option schema');
      return Object.freeze(spec);
    });
    if(new Set(choices.map(s=>s.key)).size!==choices.length)throw new TypeError('Duplicate option');
    registry.set(def.id,Object.freeze({id:def.id,title:String(def.title),help:String(def.help||''),choices:Object.freeze(choices)}));
  }
  register({id:'service-status',title:L10N.t('服务连通状态'),help:L10N.t('显示当前页已开启监测的服务，只表示端口是否可达。'),choices:[{key:'staleAfterSec',title:L10N.t('结果有效期（秒）'),values:[60,120,300],default:120}]});
  register({id:'daily-news',title:L10N.t('资讯数据源'),help:L10N.t('仅请求自行配置的 JSON 数据源；启用后可添加新闻组件。'),choices:[{key:'url',title:L10N.t('JSON 数据接口 URL'),type:'url',default:''}]});
  register({id:'ai-context',title:L10N.t('向 AI 提供门户上下文'),help:L10N.t('只有启用并选中的信息才可能发送至已配置的 AI 接口。'),choices:
    [['layout',L10N.t('桌面、服务和页面')],['serviceStatus',L10N.t('服务连通状态')],['reports',L10N.t('单独授权的报表')],['notes',L10N.t('便签摘要')],['files',L10N.t('文件名与大小')],['clipboard',L10N.t('剪贴板摘要')],['news',L10N.t('新闻摘要')]].map(([key,title])=>({key,title,type:'boolean',default:false}))});
  function entries(raw){if(raw===undefined||raw===null)return [];if(!Array.isArray(raw))throw new TypeError(L10N.t('模块配置格式异常'));return raw;}
  function state(raw,id){
    const d=registry.get(id);if(!d)return null;
    const settings=Object.fromEntries(d.choices.map(s=>[s.key,s.default]));
    let rows;try{rows=entries(raw).filter(x=>record(x)&&x.id===id);}catch{return {enabled:false,settings,invalid:true};}
    if(!rows.length)return {enabled:false,settings,invalid:false};
    const x=rows[0];let invalid=rows.length!==1||typeof x.enabled!=='boolean'||(own(x,'settings')&&!record(x.settings));
    for(const s of d.choices)if(record(x.settings)&&own(x.settings,s.key)){if(valid(s,x.settings[s.key]))settings[s.key]=x.settings[s.key];else invalid=true;}
    return {enabled:!invalid&&x.enabled===true,settings,invalid};
  }
  function update(raw,id,patch){
    const d=registry.get(id);if(!d||!record(patch)||Object.keys(patch).some(k=>k!=='settings'&&k!=='enabled'))throw new TypeError(L10N.t('不支持的模块设置'));
    if(own(patch,'enabled')&&typeof patch.enabled!=='boolean')throw new TypeError(L10N.t('无效的启用状态'));
    const rows=entries(raw),matches=rows.filter(x=>record(x)&&x.id===id);if(matches.length>1)throw new Error(L10N.t('模块重复，已停止保存'));
    const old=matches[0]||{id,enabled:false,settings:{}},oldState=state(rows,id);
    if(own(old,'settings')&&!record(old.settings))throw new Error(L10N.t('模块设置格式异常，已停止保存'));
    const settings={...(old.settings||{})};
    if(own(patch,'settings')){
      if(!record(patch.settings))throw new TypeError(L10N.t('无效的模块设置'));
      for(const k of Object.keys(patch.settings)){
        const schema=d.choices.find(s=>s.key===k),v=patch.settings[k];if(!schema||!valid(schema,v))throw new TypeError(L10N.t('无效的模块选项'));settings[k]=v;
      }
    }
    const next={...old,id,enabled:own(patch,'enabled')?patch.enabled:oldState.enabled,settings};
    if(state([next],id).invalid)throw new Error(L10N.t('模块选项无效，已停止保存'));
    return matches.length?rows.map(x=>x===old?next:x):[...rows,next];
  }
  function el(doc,tag,txt,cls){const e=doc.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
  function renderSettings(host,raw,onEdit){
    const doc=host.ownerDocument,frag=doc.createDocumentFragment();
    for(const d of registry.values()){
      const s=state(raw,d.id),row=el(doc,'fieldset',undefined,'module-option');row.append(el(doc,'legend',d.title));
      const label=el(doc,'label'),check=el(doc,'input');check.type='checkbox';check.checked=s.enabled;check.disabled=s.invalid;check.setAttribute('aria-label',d.title+L10N.t(' 启用'));
      label.append(check,doc.createTextNode(L10N.t(' 启用')));row.append(label,el(doc,'small',s.invalid?L10N.t('配置异常，未启用；请先检查配置。'):d.help));
      check.addEventListener('change',()=>onEdit(d.id,{enabled:check.checked}));
      for(const spec of d.choices){
        const lbl=el(doc,'label',spec.title+' ');let input;
        if(spec.type==='select'){
          input=el(doc,'select');for(const [i,v] of spec.values.entries()){const op=el(doc,'option',String(v));op.value=String(i);op.selected=s.settings[spec.key]===v;input.append(op);}
        }else{
          input=el(doc,'input');input.type=spec.type==='boolean'?'checkbox':'text';
          if(spec.type==='boolean')input.checked=s.settings[spec.key];else{input.value=s.settings[spec.key];input.placeholder='https://example.org/api/news';}
        }
        input.disabled=s.invalid;input.setAttribute('aria-label',d.title+' '+spec.title);lbl.append(input);row.append(lbl);
        input.addEventListener('change',()=>{const value=spec.type==='select'?spec.values[Number(input.value)]:spec.type==='boolean'?input.checked:input.value.trim();onEdit(d.id,{settings:{[spec.key]:value}});});
      }
      frag.append(row);
    }
    host.replaceChildren(frag);
  }
  // No independent network activity. Never mark missing or stale observations as online.
  function summarize(services,samples,settings={},now=Date.now()){
    const ttl=([60,120,300].includes(settings.staleAfterSec)?settings.staleAfterSec:120)*1000;
    const out={total:0,reachable:0,failed:0,unknown:0,lastCheckedAt:null,attention:[]},seen=new Set();
    for(const svc of services||[]){
      if(!record(svc)||!(typeof svc.id==='string'&&svc.id.length||Number.isFinite(svc.id))||seen.has(svc.id))continue;seen.add(svc.id);out.total++;
      const sample=samples instanceof Map?samples.get(svc.id):undefined;
      const valid=record(sample)&&typeof sample.ok==='boolean'&&Number.isFinite(sample.checkedAt)&&sample.checkedAt>0&&sample.checkedAt<=now&&(!svc.url||svc.url===sample.url);
      if(valid)out.lastCheckedAt=Math.max(out.lastCheckedAt||0,sample.checkedAt);
      let why='';if(!valid){out.unknown++;why=L10N.t('未检查');}else if(now-sample.checkedAt>ttl){out.unknown++;why=L10N.t('结果已过期');}else if(sample.ok){out.reachable++;}else{out.failed++;why=L10N.t('端口未连通');}
      if(why)out.attention.push({id:svc.id,label:typeof svc.label==='string'&&svc.label?svc.label:L10N.t('未命名服务'),reason:why});
    }return out;
  }
  function renderStatus(host,sum){
    const doc=host.ownerDocument,opened=Boolean(host.querySelector('details[open]'));
    if(!sum.total){host.replaceChildren(el(doc,'span',L10N.t('本页没有开启监测的服务。')));return;}
    const details=el(doc,'details',undefined,'module-service-status');details.open=opened;
    const summary=el(doc,'summary',L10N.t('本页服务：端口可达 ')+sum.reachable+L10N.t(' · 未连通 ')+sum.failed+L10N.t(' · 未知 ')+sum.unknown);
    if(sum.lastCheckedAt!==null){const t=el(doc,'time',L10N.t('最近探测 ')+new Date(sum.lastCheckedAt).toLocaleTimeString());t.dateTime=new Date(sum.lastCheckedAt).toISOString();summary.append(doc.createTextNode(' · '),t);}details.append(summary);
    if(sum.attention.length){const ul=el(doc,'ul');for(const item of sum.attention)ul.append(el(doc,'li',item.label+'：'+item.reason));details.append(ul);}else details.append(el(doc,'p',L10N.t('本页暂无需要关注的端口探测结果。')));
    host.replaceChildren(details);
  }
  return Object.freeze({register,definitions:()=>Array.from(registry.values()),state,update,renderSettings,summarize,renderStatus,validUrl});
});

