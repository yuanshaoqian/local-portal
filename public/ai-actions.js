(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PortalAIActions=factory();})(typeof globalThis==='undefined'?this:globalThis,function(){
'use strict';
const L10N=globalThis.PortalI18n||(typeof require==='function'?require('./i18n.js'):{t:x=>x,tpl:(a,...v)=>a.reduce((s,x,i)=>s+(i?String(v[i-1]):'')+x,''),locale:()=> 'zh-CN'});
const clone=o=>JSON.parse(JSON.stringify(o)),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const fail=m=>{throw Error(m);};
const trim=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
const required=(v,label,max=200)=>trim(v,max)||fail(L10N.t('缺少')+label);
const uid=(kind)=>kind+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,11);
const icons=new Set('globe server database code workflow sparkles shield play terminal cloud cpu music book wrench home layers calculator'.split(' '));
const sizes=new Set(['1x1','2x1','2x2','3x2','4x1','4x2','4x4']);
function color(v){return /^(transparent|#[0-9a-f]{3}|#[0-9a-f]{6})$/i.test(v||'')?v:'#3b82f6';}
function link(v,label='URL'){
 const text=required(v,label,2000);try{const u=new URL(text.replace(/\{host\}/g,'127.0.0.1'));if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error();}catch{fail(label+L10N.t(' 仅支持无内嵌凭据的 HTTP/HTTPS 地址'));}return text;
}
function safeData(x,depth=0){
 if(depth>20)fail(L10N.t('内联报表嵌套过深'));
 if(Array.isArray(x)){if(x.length>1000)fail(L10N.t('内联报表行数或数组过长'));x.forEach(y=>safeData(y,depth+1));}
 else if(x&&typeof x==='object'){for(const k of Object.keys(x)){if(['__proto__','constructor','prototype'].includes(k))fail(L10N.t('内联报表含非法字段'));safeData(x[k],depth+1);}}
}
function page(config,ref,defaultId){const pages=config.pages||[],key=ref||defaultId;const exact=pages.filter(p=>p.id===key);if(exact.length===1)return exact[0];const byName=pages.filter(p=>p.name===key);if(byName.length!==1)fail(L10N.t('页面不存在或名称不唯一：')+key);return byName[0];}
function locate(p,name){const matches=[];for(const arr of [p.items,...p.items.filter(x=>x.type==='folder').map(f=>f.items||[])])for(let i=0;i<arr.length;i++)if(arr[i].type==='service'&&(arr[i].name===name||arr[i].id===name))matches.push({arr,i,item:arr[i]});if(matches.length!==1)fail(L10N.t('服务不存在或不唯一：')+name);return matches[0];}
function folder(p,name){const list=p.items.filter(x=>x.type==='folder'&&x.name===name);if(list.length>1)fail(L10N.t('文件夹名称不唯一：')+name);return list[0];}
function note(config,p,ref){const matches=config.widgets.stickyNotes.filter(n=>n.pageId===p.id&&(n.id===ref||n.title===ref));if(matches.length!==1)fail(L10N.t('便签不存在或不唯一：')+ref);return matches[0];}
function apply(base,actions,defaultId){
 if(!Array.isArray(actions)||!actions.length||actions.length>20||JSON.stringify(actions).length>300000)fail(L10N.t('操作数量或大小超出限制'));
 const config=clone(base);config.widgets=config.widgets||{};const w=config.widgets;
 for(const k of ['dataPlugins','customWidgets','stickyNotes'])if(!Array.isArray(w[k]))w[k]=[];
 const logs=[],views=[];let changed=false;
 for(const a of actions){
  if(!a||typeof a!=='object'||Array.isArray(a)||typeof a.action!=='string')fail(L10N.t('操作格式无效'));
  if(a.action==='search_portal'){views.push({action:a.action,keyword:required(a.keyword,L10N.t('关键词'))});continue;}
  if(a.action==='open_report'){
   const id=trim(a.pluginId),title=trim(a.title),matches=w.dataPlugins.filter(p=>id?p.id===id:title&&p.title===title);
   if(matches.length!==1)fail(L10N.t('请指定唯一报表 ID 或完整名称'));views.push({action:a.action,pluginId:matches[0].id,keyword:trim(a.keyword)});continue;
  }
  if(a.action==='create_page'){
   const name=required(a.name||a.pageName,L10N.t('页面名称'),120);if(config.pages.some(p=>p.name===name))fail(L10N.t('页面已存在：')+name);
   config.pages.push({id:uid('page'),name,items:[],widgets:{enabled:[],layout:[]}});logs.push(L10N.t('已新建页面「')+name+'」');changed=true;continue;
  }
  const p=page(config,trim(a.pageId||a.pageName,120),defaultId);p.items=p.items||[];p.widgets=p.widgets||{enabled:[],layout:[]};p.widgets.enabled=p.widgets.enabled||[];
  const enabled=p.widgets.enabled,scope='（'+p.name+'）';
  switch(a.action){
   case 'switch_page':views.push({action:a.action,pageId:p.id});continue;
   case 'rename_page':{const name=required(a.newName,L10N.t('新页面名称'),120);if(config.pages.some(x=>x.id!==p.id&&x.name===name))fail(L10N.t('页面名称重复'));p.name=name;logs.push(L10N.t('已重命名页面')+scope+' → '+name);break;}
   case 'create_note':{const title=trim(a.title,200)||L10N.t('AI 便签');w.stickyNotes.push({id:uid('note'),pageId:p.id,title,content:typeof a.content==='string'?a.content.slice(0,20000):'',pinned:a.pinned===true,hidden:false,x:80,y:110,width:320,height:230,tintIndex:0});if(!enabled.includes('notes'))enabled.push('notes');logs.push(L10N.t('已新建便签「')+title+'」'+scope);break;}
   case 'update_note':{const n=note(config,p,required(a.noteId||a.title,L10N.t('便签名称或 ID')));if(typeof a.content==='string')n.content=a.content.slice(0,20000);if(a.newName)n.title=required(a.newName,L10N.t('新标题'));if(typeof a.pinned==='boolean')n.pinned=a.pinned;logs.push(L10N.t('已更新便签「')+n.title+'」'+scope);break;}
   case 'hide_note':{const n=note(config,p,required(a.noteId||a.title,L10N.t('便签名称或 ID')));if(typeof a.hidden!=='boolean')fail(L10N.t('hidden 必须为布尔值'));n.hidden=a.hidden;if(!a.hidden&&!enabled.includes('notes'))enabled.push('notes');logs.push((a.hidden?L10N.t('已隐藏'):L10N.t('已恢复'))+L10N.t('便签「')+n.title+'」'+scope);break;}
   case 'add_service':{
    const name=required(a.name,L10N.t('服务名称'),120),url=link(a.url);if([...p.items,...p.items.filter(x=>x.type==='folder').flatMap(x=>x.items||[])].some(i=>i.type==='service'&&i.name===name))fail(L10N.t('服务名称已存在：')+name);
    const svc={id:uid('svc'),type:'service',name,url,desc:trim(a.desc,500),iconType:'preset',iconValue:icons.has(a.iconValue)?a.iconValue:'globe',color:color(a.color),monitor:false};
    if(a.folderName){const name=required(a.folderName,L10N.t('文件夹名称'),120);let f=folder(p,name);if(!f){f={id:uid('folder'),type:'folder',name,items:[]};p.items.push(f);}f.items.push(svc);}else p.items.push(svc);
    logs.push(L10N.t('已添加服务「')+name+'」'+scope);break;}
   case 'update_service':{const {item}=locate(p,required(a.name,L10N.t('服务名称或 ID'),120));if(a.newName)item.name=required(a.newName,L10N.t('新名称'),120);if(a.url)item.url=link(a.url);if(typeof a.desc==='string')item.desc=a.desc.slice(0,500);if(a.color)item.color=color(a.color);if(icons.has(a.iconValue)){item.iconType='preset';item.iconValue=a.iconValue;}logs.push(L10N.t('已更新服务「')+item.name+'」'+scope);break;}
   case 'delete_service':{const {arr,i,item}=locate(p,required(a.name,L10N.t('服务名称或 ID'),120));arr.splice(i,1);logs.push(L10N.t('已删除服务「')+item.name+'」'+scope);break;}
   case 'create_folder':{const name=required(a.name,L10N.t('文件夹名称'),120);if(folder(p,name))fail(L10N.t('文件夹已存在：')+name);p.items.push({id:uid('folder'),type:'folder',name,items:[]});logs.push(L10N.t('已创建文件夹「')+name+'」'+scope);break;}
   case 'move_to_folder':{const {arr,i,item}=locate(p,required(a.serviceName,L10N.t('服务名称或 ID'),120));const name=trim(a.folderName,120);let target=p.items;if(name){let f=folder(p,name);if(!f){f={id:uid('folder'),type:'folder',name,items:[]};p.items.push(f);}target=f.items;}if(arr!==target){arr.splice(i,1);target.push(item);}logs.push(L10N.t('已移动服务「')+item.name+L10N.t('」至')+(name||L10N.t('桌面'))+scope);break;}
   case 'toggle_widget':{const id=required(a.widgetId,L10N.t('组件 ID'));if(typeof a.enabled!=='boolean')fail(L10N.t('enabled 必须为布尔值'));if(!['clock','system','calendar','pomodoro','news','dailynews','files','clipboard','notes'].includes(id)&&!w.customWidgets.some(x=>x.id===id)&&!w.dataPlugins.some(x=>x.id===id))fail(L10N.t('组件不存在：')+id);if(a.enabled&&!enabled.includes(id))enabled.push(id);else if(!a.enabled)p.widgets.enabled=enabled.filter(x=>x!==id);logs.push((a.enabled?L10N.t('已启用'):L10N.t('已关闭'))+L10N.t('组件 ')+id+scope);break;}
   case 'create_widget':{const title=required(a.title,L10N.t('组件名称')),kind=a.kind==='iframe'?'iframe':'html',source=kind==='iframe'?link(a.source,L10N.t('组件 URL')):required(a.source,L10N.t('HTML 内容'),20000),id=uid('cw'),display=a.display==='modal'?'modal':'card';w.customWidgets.push({id,title,kind,source,display,size:sizes.has(a.size)?a.size:'2x2',aiGenerated:true});if(display==='modal')p.items.push({id:uid('widget'),type:'widget',widgetId:id,name:title,iconType:'preset',iconValue:'layers',color:'#6366f1',desc:L10N.t('AI 生成组件')});else enabled.push(id);logs.push(L10N.t('已创建组件「')+title+'」'+scope);break;}
   case 'create_data_plugin':{const title=required(a.title,L10N.t('报表名称')),id=uid('dp'),url=a.url?link(a.url):'',fallbackUrl=a.fallbackUrl?link(a.fallbackUrl):'';if(!url&&!a.inlineData)fail(L10N.t('必须提供报表数据或接口'));if(a.inlineData){if(typeof a.inlineData!=='object'||Array.isArray(a.inlineData)||JSON.stringify(a.inlineData).length>200000)fail(L10N.t('内联报表格式无效或过大'));safeData(a.inlineData);}if(fallbackUrl&&!url)fail(L10N.t('备用接口需要主接口'));const chartType=['table','bar','line','donut'].includes(a.chartType)?a.chartType:'table';w.dataPlugins.push({id,title,type:a.type==='chart'?'chart':'report',chartType,size:sizes.has(a.size)?a.size:'4x2',url,fallbackUrl,refreshSec:Math.max(0,Math.min(86400,Number(a.refreshSec)||0)),inlineData:a.inlineData,sourcePluginId:trim(a.sourcePluginId),allowAI:false,updatedAt:Date.now()});enabled.push(id);logs.push(L10N.t('已生成报表「')+title+'」'+scope);if(a.autoOpen===true)views.push({action:'open_report',pluginId:id,keyword:''});break;}
   default:fail(L10N.t('不支持的操作：')+a.action);
  }
  changed=true;
 }
 const active=page(config,defaultId,defaultId);config.items=active.items;w.enabled=active.widgets.enabled;w.layout=active.widgets.layout||[];
 return {config,logs,views,changed};
}
return Object.freeze({apply});
});
