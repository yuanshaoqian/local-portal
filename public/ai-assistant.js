(function(){
'use strict';
  const L10N=window.PortalI18n;
let current=null,ctxRef=null,lastUndo=null,planCounter=0;
const plans=new Map(),MAX_HISTORY=40;
const welcome=L10N.t('你好！我可以回答问题、整理门户、生成便签和组件。操作建议需要你确认；门户数据只有在可选模块授权后才会随请求发送。');
const clone=o=>JSON.parse(JSON.stringify(o));
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
function button(text,cls,fn){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
function contextUrl(value){try{const raw=String(value||'').replace(/\\{host\\}/g,'127.0.0.1'),u=new URL(raw);if(!['http:','https:'].includes(u.protocol))return '';u.username='';u.password='';u.search='';u.hash='';return u.href;}catch{return '';}}
  function shortText(v, max) {
    const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    return t.length > max ? t.slice(0, max) + '…' : t;
  }

  function collectStatuses(ctx, config) {
    const map = (ctx && ctx.getStatusMap && ctx.getStatusMap()) || {};
    const out = [];
    const walk = (items) => {
      (items || []).forEach((it) => {
        if (!it) return;
        if (it.type === 'folder') { walk(it.items); return; }
        if (it.type === 'widget' || it.bookmarkId) return;
        const st = map[it.id];
        out.push({
          name: shortText(it.name, 60),
          status: st === true ? 'online' : st === false ? 'offline' : 'unknown'
        });
      });
    };
    (Array.isArray(config.pages) ? config.pages : []).forEach((pg) => walk(pg && pg.items));
    if(!Array.isArray(config.pages)||!config.pages.length)walk(config.items);
    return out.slice(0, 60);
  }

  async function fetchReadonly(url, timeoutMs) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const opts = { cache: 'no-store' };
      if (ctrl) opts.signal = ctrl.signal;
      const res = await fetch(url, opts);
      if (!res || !res.ok) return null;
      return await res.json();
    } catch {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function collectReadonlyContext(ctx,config,message,settings) {
    const result={collectedAt:Date.now()};
    if(settings.layout){
      const bg=config.background||{},pages=Array.isArray(config.pages)?config.pages:[];
      const active=pages.find(p=>p.id===ctx.getActivePageId())||pages[0];
      result.appearance={title:shortText(config.title,80),backgroundMode:shortText(bg.mode||'gradient',20),searchEngine:shortText(config.searchEngine||'bing',20)};
      if(active)result.activePage={id:shortText(active.id,60),name:shortText(active.name,80),enabledWidgets:(active.widgets?.enabled||[]).slice(0,30)};
      if(ctx.getSearchQuery)result.currentSearch=shortText(ctx.getSearchQuery(),120);
    }
    if(settings.notes){
      const notes=config.widgets?.stickyNotes||[];
      result.notes={count:notes.length,items:notes.slice(0,20).map(n=>({title:shortText(n.title,60),excerpt:shortText(n.content,120),pinned:!!n.pinned}))};
    }
    if(settings.serviceStatus)result.serviceStatus=collectStatuses(ctx,config);
    if(settings.files){const x=await fetchReadonly('/api/files?_='+Date.now(),2500);if(Array.isArray(x?.files))result.files={count:x.files.length,items:x.files.slice(0,20).map(f=>({name:shortText(f.name,100),size:Number(f.size||0)}))};}
    if(settings.clipboard){const x=await fetchReadonly('/api/clipboard?_='+Date.now(),2500);if(Array.isArray(x?.items))result.clipboard={count:x.items.length,recent:x.items.slice(0,5).map(c=>({excerpt:shortText(c.text,60)}))};}
    if(settings.news&&/新闻|热点|资讯|头条|近日|今天|最新/.test(String(message||''))&&window.PortalModules.state(config.modules,'daily-news').enabled){
      const x=await fetchReadonly('/api/daily-news?q='+encodeURIComponent(L10N.t('热点')),2500);
      if(Array.isArray(x?.items))result.news={count:x.items.length,items:x.items.slice(0,8).map(n=>({title:shortText(n.title,100),source:shortText(n.source,40)}))};
    }
    return JSON.stringify(result).length<=14000?result:{notice:L10N.t('只读上下文超过限制')};
  }

  async function buildPortalSummary(config,ctx,message){
    const module=window.PortalModules.state(config.modules,'ai-context');
    if(!module.enabled)return {};
    const opt=module.settings,result={};
    if(opt.layout){
      result.activePageId=ctx.getActivePageId();
      result.pages=(config.pages||[]).map(p=>{
        const services=[],folders=[];
        for(const it of (p.items||[]).filter(x=>!x.bookmarkId)){
          if(it.type==='folder')folders.push({name:it.name,items:(it.items||[]).filter(x=>!x.bookmarkId).map(x=>({name:x.name,url:contextUrl(x.url)}))});
          else services.push({name:it.name,url:contextUrl(it.url),type:it.type});
        }
        return {id:p.id,name:p.name,services,folders,enabledWidgets:p.widgets?.enabled||[]};
      });
      result.customWidgets=(config.widgets?.customWidgets||[]).map(c=>({title:c.title,display:c.display,size:c.size}));
    }
    if(opt.reports)result.dataPlugins=(config.widgets?.dataPlugins||[]).filter(p=>p.allowAI===true).map(p=>({id:p.id,title:p.title,type:p.type,chartType:p.chartType,size:p.size}));
    if(opt.notes)result.notesCount=(config.widgets?.stickyNotes||[]).length;
    result.readonlyContext=await collectReadonlyContext(ctx,config,message,opt);
    return result;
  }


function history(cfg){return Array.isArray(cfg.aiHistory)?cfg.aiHistory:[];}
function setHistory(cfg,entries){cfg.aiHistory=entries.slice(-MAX_HISTORY);}
function appendHistory(state,entry){const cfg=state.ctx.getConfig();setHistory(cfg,[...history(cfg),entry]);return state.ctx.saveConfig();}
function actionBlock(reply){
 const re=new RegExp(String.fromCharCode(96).repeat(3)+'portal-actions\\s*([\\s\\S]*?)'+String.fromCharCode(96).repeat(3),'gi');
 const matches=[...reply.matchAll(re)];
 if(matches.length!==1)return {text:reply,actions:[],warning:matches.length?L10N.t('检测到多个操作块，未生成可执行计划'):''};
 try{const items=JSON.parse(matches[0][1]);if(!Array.isArray(items)||items.length<1||items.length>20||JSON.stringify(items).length>300000)throw Error();
 return {text:reply.replace(matches[0][0],'').trim(),actions:items};}catch{return {text:reply,actions:[],warning:L10N.t('操作计划格式无效，不会执行')};}
}
function describe(a){
 const labels={switch_page:L10N.t('切换页面'),open_report:L10N.t('打开报表'),search_portal:L10N.t('站内搜索'),create_page:L10N.t('新建页面'),rename_page:L10N.t('重命名页面'),create_note:L10N.t('新建便签'),update_note:L10N.t('修改便签'),hide_note:a.hidden?L10N.t('隐藏便签'):L10N.t('恢复便签'),create_widget:L10N.t('新建组件'),create_data_plugin:L10N.t('生成报表'),add_service:L10N.t('添加服务'),update_service:L10N.t('修改服务'),delete_service:L10N.t('删除服务'),create_folder:L10N.t('新建文件夹'),move_to_folder:L10N.t('移动服务'),toggle_widget:a.enabled?L10N.t('启用组件'):L10N.t('关闭组件')};
 return (labels[a.action]||a.action)+' · '+(a.title||a.name||a.serviceName||a.pageName||a.pageId||a.widgetId||a.pluginId||a.keyword||a.noteId||'');
}
const UI_ONLY=new Set(['switch_page','open_report','search_portal']);
function visibleSummary(base){const snap=clone(base);delete snap.aiHistory;delete snap.updatedAt;return snap;}
async function executeViews(ctx,views){
 const logs=[];
 for(const v of views){
 try{
  if(v.action==='switch_page'){ctx.switchPage(v.pageId,true);logs.push(L10N.t('已切换页面'));}
  if(v.action==='search_portal'){const input=document.getElementById('searchInput');input.value=v.keyword;input.dispatchEvent(new Event('input',{bubbles:true}));logs.push(L10N.t('已执行站内搜索'));}
  if(v.action==='open_report'){const c=ctx.getConfig(),p=c.widgets?.dataPlugins?.find(x=>x.id===v.pluginId);if(!p)throw Error(L10N.t('报表不存在'));if(p.inlineData&&window.__dpNormalize&&window.__dpOpenModal){const norm=window.__dpNormalize(p.inlineData,p);window.__dpOpenModal(p,norm,async()=>norm,v.keyword);logs.push(L10N.t('已打开报表「')+p.title+'」');continue;}
   if(!window.__dpCache?.[p.id])await window.PortalWidgets.searchReports(p.title,c,true);
   const entry=window.__dpCache?.[p.id];if(!entry?.openModal)throw Error(L10N.t('报表暂不可用'));entry.openModal(v.keyword);logs.push(L10N.t('已打开报表「')+p.title+'」');}
 }catch{logs.push(L10N.t('⚠️ 界面操作未完成：')+v.action);}
 }
 return logs;
}
function renderText(node,msg){if(msg.role==='assistant'&&window.PortalNoteMarkdown)node.innerHTML=window.PortalNoteMarkdown.render(String(msg.content||''),{allowImages:false});else node.textContent=String(msg.content||'');}
function renderMessage(state,msg,withPlan=true){
 const box=el('div','ai-msg ai-msg-'+(msg.role==='user'?'user':'assistant'));const text=el('div','ai-msg-text');renderText(text,msg);box.append(text);
 if(msg.logs?.length){const logs=el('div','ai-action-logs');for(const x of msg.logs)logs.append(el('span','ai-action-chip'+(String(x).startsWith('⚠️')?' is-warn':''),String(x)));box.append(logs);}
 if(msg.role==='assistant'&&msg.content){const tools=el('div','ai-message-tools');tools.append(button(L10N.t('复制'),'ai-btn',async()=>{try{await navigator.clipboard.writeText(msg.content);}catch{const ta=el('textarea');ta.value=msg.content;document.body.append(ta);ta.select();try{document.execCommand('copy');}catch{}ta.remove();}}));box.append(tools);}
 if(withPlan&&msg.planId){const plan=plans.get(msg.planId);if(plan)appendPlan(state,box,msg,plan);else box.append(el('div','ai-pending-state',L10N.t('旧操作计划已失效，请重新生成。')));}
 state.msgBox.append(box);state.msgBox.scrollTop=state.msgBox.scrollHeight;return box;
}
function renderHistory(state){
 state.msgBox.replaceChildren();const entries=history(state.ctx.getConfig());
 if(!entries.length)renderMessage(state,{role:'assistant',content:welcome},false);
 else for(const msg of entries)renderMessage(state,msg);
 if(lastUndo){const row=el('div','ai-undo-wrap');row.append(button(L10N.t('撤销最近一次 AI 配置操作'),'ai-btn ai-btn-undo',()=>undoLast(state)));state.msgBox.append(row);}
 state.msgBox.scrollTop=state.msgBox.scrollHeight;
}
function notice(state,text){if(state.win.isConnected)renderMessage(state,{role:'assistant',content:text},false);}
function appendPlan(state,box,msg,plan){
 const card=el('div','ai-pending');card.append(el('div','ai-pending-head',L10N.t('待确认 · ')+plan.actions.length+L10N.t(' 项操作')),el('div','ai-pending-note',L10N.t('默认页面：')+plan.pageName+L10N.t('。请核对目标与完整参数。外部接口会联网，生成代码请先检查，勿在生成组件中输入敏感信息。')));
 const list=el('ul','ai-pending-list');
 for(const a of plan.actions){const li=el('li',a.action==='delete_service'?'is-danger':'',describe(a));const d=el('details','ai-plan-details');d.append(el('summary','',L10N.t('查看参数')),el('pre','',JSON.stringify(a,null,2)));li.append(d);list.append(li);}
 card.append(list);
 const btns=el('div','ai-pending-btns');
 const exec=button(L10N.t('执行'),'ai-btn ai-btn-exec',async()=>{
  if(state.busy||state.executing)return;
  state.executing=true;exec.disabled=true;discard.disabled=true;exec.textContent=L10N.t('执行中…');
  try{
   const base=state.ctx.snapshotConfig();
   if(!plans.has(msg.planId)||!window.PortalConfigMerge.equal(visibleSummary(base),plan.baseline))throw Error(L10N.t('门户配置已变化，请重新生成操作计划'));
   const result=window.PortalAIActions.apply(base,plan.actions,plan.pageId);
   const draft=result.config;
   // Rebuild mirrored aliases for the page actually being displayed, not the plan's default.
   const active=draft.pages.find(p=>p.id===state.ctx.getActivePageId())||draft.pages[0];draft.items=active.items;draft.widgets.enabled=active.widgets.enabled;draft.widgets.layout=active.widgets.layout||[];
   draft.aiHistory=history(draft).map(h=>h.planId===msg.planId?{...h,planId:null,executed:true,logs:[...(h.logs||[]),...result.logs]}:h);
   if(!await state.ctx.commitAIConfig(draft,base))throw Error(L10N.t('保存失败或配置已变化，没有确认执行结果'));
   plans.delete(msg.planId);
   lastUndo=result.changed?{snapshot:base,afterRevision:state.ctx.getConfig().updatedAt}:null;
   renderHistory(state);
   for(const log of await executeViews(state.ctx,result.views))notice(state,log);
  }catch(err){notice(state,'⚠️ '+err.message);exec.disabled=false;discard.disabled=false;exec.textContent=L10N.t('执行');}
  finally{state.executing=false;}
 });
 const discard=button(L10N.t('忽略'),'ai-btn ai-btn-ignore',async()=>{if(state.executing||state.busy)return;plans.delete(msg.planId);const cfg=state.ctx.getConfig();setHistory(cfg,history(cfg).map(h=>h.planId===msg.planId?{...h,planId:null,ignored:true}:h));await state.ctx.saveConfig();renderHistory(state);});
 btns.append(exec,discard);card.append(btns);box.append(card);
}
async function undoLast(state){
 if(!lastUndo||state.busy||state.executing)return;
 const base=state.ctx.snapshotConfig();if(base.updatedAt!==lastUndo.afterRevision){notice(state,L10N.t('配置已有更新，不能安全撤销这一步。'));return;}
 state.executing=true;
 try{const draft=clone(lastUndo.snapshot);draft.updatedAt=base.updatedAt;draft.aiHistory=base.aiHistory;const p=draft.pages.find(x=>x.id===state.ctx.getActivePageId())||draft.pages[0];draft.items=p.items;draft.widgets.enabled=p.widgets.enabled;draft.widgets.layout=p.widgets.layout||[];if(!await state.ctx.commitAIConfig(draft,base)){notice(state,L10N.t('撤销失败，配置可能已变化。'));return;}lastUndo=null;renderHistory(state);notice(state,L10N.t('已撤销最近一次 AI 配置操作。'));}finally{state.executing=false;}
}
async function cancel(state){
 const job=state.job;state.generation++;state.controller?.abort();state.controller=null;state.job=null;state.busy=false;state.submit.disabled=false;state.stop.hidden=true;state.win.querySelector('#aiProcessing')?.remove();
 if(job)try{await fetch('/api/ai/job?id='+encodeURIComponent(job),{method:'DELETE',cache:'no-store'});}catch{}
}
function close(state){if(state.executing)return;cancel(state);state.win.remove();if(current===state)current=null;}
async function submit(state,text,retry=false){
 if(state.busy||state.executing||!text.trim())return;
 text=text.trim();if(text.length>12000){notice(state,L10N.t('单条消息最多 12000 个字符。'));return;}
 state.busy=true;state.submit.disabled=true;state.stop.hidden=false;
 const generation=++state.generation,controller=new AbortController();state.controller=controller;
 const alive=()=>current===state&&state.win.isConnected&&state.generation===generation&&!controller.signal.aborted;
 const cfg=state.ctx.getConfig(),old=history(cfg),defaultPage=state.ctx.getActivePageId();
 const prior=(retry&&old[old.length-1]?.role==='user'&&old[old.length-1].content===text?old.slice(0,-1):old).filter(h=>['assistant','user'].includes(h.role)&&typeof h.content==='string').slice(-10).map(h=>({role:h.role,content:h.content}));
 if(!retry){state.input.value='';renderMessage(state,{role:'user',content:text},false);}
 const progress=el('div','ai-msg ai-msg-assistant',L10N.t('正在等待 AI 回复…'));progress.id='aiProcessing';state.msgBox.append(progress);state.msgBox.scrollTop=state.msgBox.scrollHeight;
 try{
  if(!retry&&!await appendHistory(state,{role:'user',content:text}))throw Error(L10N.t('聊天记录未保存，请检查网络或配置冲突'));
  if(!alive())return;
  const base=state.ctx.snapshotConfig(),pageName=base.pages.find(p=>p.id===defaultPage)?.name||defaultPage;
  const useContext=state.context.checked;
  const summary=useContext?await buildPortalSummary(state.ctx.getConfig(),state.ctx,text):{};
  if(!alive())return;
  const resp=await fetch('/api/ai/chat',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({message:text,history:prior,portalSummary:summary,useContext})});
  const started=await resp.json();
  if(!resp.ok||!started.jobId)throw Error(started.error||L10N.t('AI 请求失败'));
  state.job=started.jobId;
  let answer=null;for(let i=0;i<200;i++){
   await new Promise(r=>setTimeout(r,800));if(!alive())return;
   const r=await fetch('/api/ai/job?id='+encodeURIComponent(state.job),{cache:'no-store',signal:controller.signal});const job=await r.json();
   if(!r.ok||job.status==='error'||job.status==='cancelled')throw Error(job.error||L10N.t('AI 请求已停止'));
   if(job.status==='done'){answer=job.reply;break;}
  }
  if(!answer)throw Error(L10N.t('等待 AI 回复超时'));if(!alive())return;
  const extracted=actionBlock(answer),entry={role:'assistant',content:extracted.text||L10N.t('已生成操作建议，请确认。'),logs:extracted.warning?['⚠️ '+extracted.warning]:[],planId:null};
  if(extracted.actions.length){
   try{
    const currentBase=state.ctx.snapshotConfig();
    if(!window.PortalConfigMerge.equal(visibleSummary(base),visibleSummary(currentBase)))throw Error(L10N.t('门户配置已变化，请重新生成计划'));
    window.PortalAIActions.apply(currentBase,extracted.actions,defaultPage); // dry run, no changes
    const id='ai-plan-'+Date.now()+'-'+(++planCounter);
    if(plans.size>=30)plans.delete(plans.keys().next().value);
    plans.set(id,{actions:extracted.actions,baseline:visibleSummary(currentBase),pageId:defaultPage,pageName});entry.planId=id;
   }catch(err){entry.logs.push(L10N.t('⚠️ 操作计划不可执行：')+err.message);}
  }
  progress.remove();if(!await appendHistory(state,entry)){notice(state,L10N.t('⚠️ 回复已收到，但记录未能保存。'));renderMessage(state,entry,false);}else if(alive())renderHistory(state);
 }catch(err){if(alive()){progress.remove();notice(state,'⚠️ '+err.message);const bar=el('div','ai-undo-wrap');bar.append(button(L10N.t('重试此请求'),'ai-btn',()=>{if(!state.busy){bar.remove();submit(state,text,true);}}));state.msgBox.append(bar);}}
 finally{if(alive()){state.busy=false;state.job=null;state.controller=null;state.submit.disabled=false;state.stop.hidden=true;progress.remove();}}
}
function toggle(ctx){
 ctxRef=ctx;if(current?.win.isConnected){close(current);return;}
 const win=el('div','ai-window glass-panel');win.id='aiAssistantWindow';
 win.innerHTML=L10N.t('<div class="floating-header"><span>✨ AI 助手</span><div class="ai-head-actions"><button type="button" class="sticky-btn" id="aiClearHistory" title="清空对话" aria-label="清空对话">🗑️</button><button type="button" class="sticky-btn" id="aiCfgToggle" title="AI 助手设置" aria-label="AI 助手设置">⚙️</button><button type="button" class="modal-close" id="aiWinClose" aria-label="关闭 AI 助手">×</button></div></div><div class="ai-context-bar"><span id="aiModelLabel"></span><label><input id="aiUseContext" type="checkbox"> 本次附加授权上下文</label></div><div class="ai-quick-chips"></div><div id="aiMessages" class="ai-messages" role="log" aria-live="polite"></div><form id="aiChatForm" class="ai-input-bar"><textarea id="aiChatInput" rows="2" maxlength="12000" placeholder="输入问题或操作需求…"></textarea><div class="ai-send-controls"><button type="button" id="aiStop" class="btn glass-btn" hidden>停止</button><button type="submit" class="btn btn-primary">发送</button></div></form>');
 document.getElementById('floatingToolsRoot').append(win);
 const state={ctx,win,msgBox:win.querySelector('#aiMessages'),input:win.querySelector('#aiChatInput'),submit:win.querySelector('button[type=submit]'),stop:win.querySelector('#aiStop'),context:win.querySelector('#aiUseContext'),generation:0,busy:false,executing:false};current=state;
 const header=win.querySelector('.floating-header');
 const expand=button('⛶','sticky-btn',()=>{win.classList.toggle('ai-expanded');win.style.left='';win.style.top='';win.style.right='';win.style.bottom='';});expand.title=L10N.t('扩大或还原窗口');expand.setAttribute('aria-label',expand.title);win.querySelector('.ai-head-actions').prepend(expand);
 header.addEventListener('pointerdown',e=>{
  if(innerWidth<=640||e.button!==0||e.target.closest('button')||win.classList.contains('ai-expanded'))return;
  const rect=win.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;header.setPointerCapture(e.pointerId);
  const move=v=>{win.style.left=Math.max(0,Math.min(innerWidth-80,rect.left+v.clientX-sx))+'px';win.style.top=Math.max(0,Math.min(innerHeight-60,rect.top+v.clientY-sy))+'px';win.style.right='auto';win.style.bottom='auto';};
  const finish=()=>{header.removeEventListener('pointermove',move);header.removeEventListener('pointerup',finish);header.removeEventListener('pointercancel',finish);};
  header.addEventListener('pointermove',move);header.addEventListener('pointerup',finish);header.addEventListener('pointercancel',finish);
 });
 const cfg=ctx.getConfig(),mod=window.PortalModules.state(cfg.modules,'ai-context');
 win.querySelector('#aiModelLabel').textContent=cfg.ai?.url?(cfg.ai.mode==='webhook'?'Webhook':cfg.ai.model||L10N.t('默认模型')):L10N.t('未配置模型');
 state.context.checked=mod.enabled;state.context.disabled=!mod.enabled;state.context.parentElement.title=mod.enabled?L10N.t('仅附加已授权的数据类别；取消勾选仅发送对话'):L10N.t('请在可选模块中授权数据类别');
 const chips=win.querySelector('.ai-quick-chips');
 for(const [label,prompt] of [[L10N.t('生成便签'),L10N.t('帮我新建一个便签，记录常用运维命令')],[L10N.t('生成组件'),L10N.t('帮我生成一个小巧的 JSON 格式化自定义弹窗组件')],[L10N.t('整理图标'),L10N.t('帮我整理当前页面的服务图标')],...(mod.enabled&&mod.settings.reports?[[L10N.t('数据摘要'),L10N.t('请汇总已授权的数据报表并标出需关注的指标')]]:[])])chips.append(button(label,'ai-chip',()=>{state.input.value=prompt;state.input.focus();}));
 win.querySelector('#aiCfgToggle').onclick=()=>ctx.openAiSettings?.();
 win.querySelector('#aiWinClose').onclick=()=>close(state);
 state.stop.onclick=()=>{cancel(state);notice(state,L10N.t('已停止等待本次回复。'));};
 win.querySelector('#aiClearHistory').onclick=async()=>{if(state.executing||!confirm(L10N.t('确定清空 AI 对话历史？不影响门户配置。')))return;await cancel(state);plans.clear();const cfg=ctx.getConfig();cfg.aiHistory=[];lastUndo=null;await ctx.saveConfig();renderHistory(state);};
 win.querySelector('#aiChatForm').onsubmit=e=>{e.preventDefault();submit(state,state.input.value);};
 state.input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit(state,state.input.value);}});
 renderHistory(state);state.input.focus();
}
window.PortalAI={toggle};
})();
