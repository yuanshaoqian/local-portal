(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.PortalI18n=api;})(globalThis,function(root){
'use strict';
const catalog=new Map(),listeners=new Set(),storageKey='localPortal.uiLocale';
const normalize=v=>/^en(?:[-_]|$)/i.test(String(v||''))?'en':'zh-CN';
let current='zh-CN',pattern=null;
try{current=normalize(root.localStorage?.getItem(storageKey));}catch{}
const escapeRegex=s=>s.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&');
function register(entries){for(const [k,v] of Object.entries(entries)){if(typeof k!=='string'||!k||typeof v!=='string')throw Error('Invalid translation');catalog.set(k,v);}const keys=[...catalog.keys()].sort((a,b)=>b.length-a.length);pattern=keys.length?new RegExp(keys.map(escapeRegex).join('|'),'g'):null;}
function t(source){if(typeof source!=='string'||current!=='en')return source;
 if(catalog.has(source))return catalog.get(source);
 if(!pattern)return source;
 // Only called on compile-time UI literals, not rendered DOM or user-supplied data.
 return source.replace(pattern,k=>catalog.get(k));
}
function tpl(strings,...values){let out=t(strings[0]);for(let i=0;i<values.length;i++)out+=String(values[i])+t(strings[i+1]);return out;}
function apply(scope=root.document){if(!scope)return;
 const attrs={'data-i18n-title':'title','data-i18n-aria-label':'aria-label','data-i18n-placeholder':'placeholder','data-i18n-alt':'alt'};
 const sel=['[data-i18n]',...Object.keys(attrs).map(k=>'['+k+']')].join(',');
 const nodes=[...(scope.matches?.(sel)?[scope]:[]),...scope.querySelectorAll(sel)];
 for(const n of nodes){if(n.closest('[data-i18n-ignore],[contenteditable]:not([contenteditable="false"])'))continue;
  const label=n.getAttribute('data-i18n');
  if(label!==null&&!n.childElementCount&&!['INPUT','TEXTAREA','SCRIPT','STYLE'].includes(n.tagName)&&(n.tagName!=='OPTION'||n.hasAttribute('value')))n.textContent=t(label);
  for(const [key,attr] of Object.entries(attrs)){const value=n.getAttribute(key);if(value!==null)n.setAttribute(attr,t(value));}
 }
}
function setLocale(value,scope=root.document){const next=normalize(value),changed=next!==current;current=next;
 if(scope?.documentElement)scope.documentElement.lang=current;apply(scope);if(changed)for(const f of listeners)f(current);return current;
}
function remember(value){try{root.localStorage?.setItem(storageKey,normalize(value));return !!root.localStorage;}catch{return false;}}
function syncFromConfig(value){const next=normalize(value);if(current===next){setLocale(next);return false;}const stored=remember(next);setLocale(next);return stored;}
return Object.freeze({t,tpl,register,apply,setLocale,syncFromConfig,remember,normalize,locale:()=>current,has:k=>catalog.has(k),onChange(f){listeners.add(f);return()=>listeners.delete(f);},number:(n,o)=>new Intl.NumberFormat(current,o).format(n),date:(d,o)=>new Intl.DateTimeFormat(current,o).format(d)});
});
