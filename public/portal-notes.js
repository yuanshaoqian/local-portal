(function(root){
  const L10N=window.PortalI18n;
'use strict';
const TINTS=['rgba(20,26,38,.85)','rgba(52,38,16,.85)','rgba(18,44,52,.85)','rgba(38,24,54,.85)','rgba(20,48,34,.85)'];
let activePageId, latestMount, currentConfig, currentSave;
function migrate(config){
  const w=config.widgets||(config.widgets={}), pages=config.pages||[];
  const home=pages.find(p=>p.widgets?.enabled?.includes('notes'))||pages[0];
  if(!Array.isArray(w.stickyNotes)){
    w.stickyNotes=[];
    if(home&&w.notesContent)w.stickyNotes.push({id:'note-1',pageId:home.id,title:L10N.t('快捷便签'),content:String(w.notesContent),height:Number(w.notesHeight)||180});
  }
  for(const n of w.stickyNotes){
    if(!n.pageId&&home)n.pageId=home.id;
    // Preserve notes from a removed page: recover them on the first remaining desktop.
    if(pages.length&&!pages.some(p=>p.id===n.pageId)){n.pageId=pages[0].id;n.hidden=true;const e=pages[0].widgets.enabled;if(!e.includes('notes'))e.push('notes');}
  }
  return w.stickyNotes;
}
function setPage(config,id){activePageId=id;currentConfig=config;migrate(config);}
function create(config,pageId,options={}){
  const notes=migrate(config),page=config.pages.find(p=>p.id===pageId);
  if(!page)throw Error(L10N.t('页面已不存在'));
  page.widgets=page.widgets||{enabled:[],layout:[]};page.widgets.enabled=page.widgets.enabled||[];
  if(!page.widgets.enabled.includes('notes'))page.widgets.enabled.push('notes');
  if(pageId===activePageId)config.widgets.enabled=page.widgets.enabled;
  const count=notes.filter(n=>n.pageId===pageId).length,offset=(count%5)*26;
  const n={id:'note-'+Date.now()+'-'+Math.random().toString(36).slice(2,10),pageId,title:L10N.t('便签 ')+(count+1),content:'',
    x:80+offset,y:110+offset,width:320,height:230,pinned:false,hidden:false,tintIndex:count%TINTS.length,...options};
  notes.push(n);return n;
}
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function button(text,label,fn,cls='sticky-btn'){const b=node('button',cls,text);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=e=>{e.stopPropagation();fn(e);};return b;}
function closeMenu(){
  const menu=document.getElementById('notePopover'),toggle=document.getElementById('btnNoteCount');
  if(menu)menu.hidden=true;
  if(toggle){toggle.setAttribute('aria-expanded','false');toggle.classList.remove('active');}
}
function positionMenu(){
  const menu=document.getElementById('notePopover'),toggle=document.getElementById('btnNoteCount');
  if(!menu||!toggle||menu.hidden)return;
  const rect=toggle.getBoundingClientRect(),margin=10;
  if(rect.bottom<0||rect.top>innerHeight){closeMenu();return;}
  const width=Math.min(320,innerWidth-2*margin);
  menu.style.width=width+'px';
  menu.style.left=Math.max(margin,Math.min(innerWidth-width-margin,rect.right-width))+'px';
  const top=Math.min(innerHeight-margin,rect.bottom+8);
  menu.style.top=top+'px';
  menu.style.maxHeight=Math.max(90,innerHeight-top-margin)+'px';
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#btnNoteCount,#notePopover'))closeMenu();},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const menu=document.getElementById('notePopover');if(menu&&!menu.hidden){closeMenu();document.getElementById('btnNoteCount')?.focus();}}});
root.addEventListener('scroll',positionMenu,{passive:true});
root.addEventListener('resize',positionMenu,{passive:true});
function mount(config,save,container){
  currentConfig=config;currentSave=save;
  const layer=document.getElementById('stickyNotesRoot');
  if(!layer)return;
  const pageId=activePageId;
  const render=()=>{
    layer.replaceChildren();container.querySelectorAll('.mobile-note-card').forEach(n=>n.remove());
    const toggle=document.getElementById('btnNoteCount'),menu=document.getElementById('notePopover');
    closeMenu();menu.replaceChildren();
    const enabled=config.widgets.enabled?.includes('notes');
    toggle.hidden=!enabled;
    if(!enabled)return;
    const notes=migrate(config).filter(n=>n.pageId===pageId);
    const mobile=innerWidth<768,visible=notes.filter(n=>!n.hidden).length;
    if(mobile&&visible)container.classList.remove('empty-widgets');
    else container.classList.toggle('empty-widgets',!container.querySelector('.widget-slot'));
    document.getElementById('noteCountValue').textContent=String(notes.length);
    toggle.title=L10N.t('便签 ')+notes.length+L10N.t(' 条（')+visible+L10N.t(' 显示，')+(notes.length-visible)+L10N.t(' 隐藏）');
    toggle.setAttribute('aria-label',toggle.title);
    const head=node('div','note-popover-header');
    head.append(node('strong','',L10N.t('便签')),node('span','note-popover-summary',visible+L10N.t(' 显示 · ')+(notes.length-visible)+L10N.t(' 隐藏')));
    menu.append(head,button(L10N.t('＋ 新建便签'),L10N.t('新建便签'),()=>{create(config,pageId);save();render();},'btn note-popover-add'));
    if(!notes.length)menu.append(node('div','note-popover-empty',L10N.t('当前页面还没有便签')));
    const list=node('div','note-popover-list');
    for(const n of notes){
      const row=node('div','note-popover-row');
      const text=node('div','note-popover-label');
      text.append(node('span','note-popover-title',n.title||L10N.t('便签')),node('small','note-popover-state',n.hidden?L10N.t('已隐藏'):(n.pinned?L10N.t('已置顶'):L10N.t('显示中'))));
      const action=button(n.hidden?L10N.t('恢复'):L10N.t('隐藏'),(n.hidden?L10N.t('恢复：'):L10N.t('隐藏：'))+(n.title||L10N.t('便签')),()=>{n.hidden=!n.hidden;save();render();toggle.click();},'btn note-popover-action');
      action.dataset.noteId=n.id;
      row.append(text,action);list.append(row);
    }
    menu.append(list);
    toggle.onclick=e=>{
      e.stopPropagation();
      if(!menu.hidden){closeMenu();return;}
      document.getElementById('pagePopover')?.classList.add('hidden');document.getElementById('btnPageSwitcher')?.classList.remove('open');
      menu.hidden=false;toggle.setAttribute('aria-expanded','true');toggle.classList.add('active');positionMenu();
    };
    for(const n of notes.filter(n=>!n.hidden).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned))){
      const el=node('div',mobile?'widget-card glass-panel mobile-note-card':'sticky-note'+(n.pinned?' pinned':''));
      el.dataset.noteId=n.id;
      if(!mobile){
        const w=Math.max(260,Math.min(640,Number(n.width)||320)),h=Math.max(180,Math.min(640,Number(n.height)||230));
        Object.assign(el.style,{width:w+'px',height:h+'px',left:Math.max(8,Math.min(innerWidth-w-8,Number(n.x)||40))+'px',top:Math.max(60,Math.min(innerHeight-h-8,Number(n.y)||100))+'px',zIndex:n.pinned?'42':'15',background:TINTS[(Number(n.tintIndex)||0)%TINTS.length]});
      }
      const header=node('div','sticky-note-header'),title=node('input','sticky-note-title');title.type='text';title.value=n.title||L10N.t('便签');title.setAttribute('aria-label',L10N.t('便签标题'));
      title.onchange=()=>{n.title=title.value.trim()||L10N.t('便签');save();const row=[...menu.querySelectorAll('[data-note-id]')].find(b=>b.dataset.noteId===n.id);if(row){row.parentElement.querySelector('.note-popover-title').textContent=n.title;row.setAttribute('aria-label',(n.hidden?L10N.t('恢复：'):L10N.t('隐藏：'))+n.title);row.title=row.getAttribute('aria-label');}};
      const actions=node('div','sticky-note-actions');
      actions.append(button('📌',L10N.t('置顶或取消置顶'),()=>{n.pinned=!n.pinned;save();render();}),button('🎨',L10N.t('切换颜色'),()=>{n.tintIndex=((Number(n.tintIndex)||0)+1)%TINTS.length;save();render();}),button('−',L10N.t('隐藏便签'),()=>{n.hidden=true;save();render();}),button('×',L10N.t('删除便签'),()=>{if(!confirm(L10N.t('确定删除此便签？隐藏可保留内容。')))return;config.widgets.stickyNotes=config.widgets.stickyNotes.filter(x=>x.id!==n.id);save();render();}));
      header.append(title,actions);el.append(header);
      const tools=node('div','portal-note-tools');
      const ta=node('textarea',mobile?'notes-area':'sticky-note-body');ta.value=n.content||'';ta.placeholder=L10N.t('Markdown · 可直接粘贴截图');ta.setAttribute('aria-label',L10N.t('便签内容'));
      const preview=node('div','portal-note-preview');preview.hidden=true;
      const edit=button(L10N.t('预览'),L10N.t('Markdown 编辑与预览'),()=>{const show=preview.hidden;preview.hidden=!show;ta.hidden=show;edit.textContent=show?L10N.t('编辑'):L10N.t('预览');if(show)preview.innerHTML=root.PortalNoteMarkdown.render(ta.value);else ta.focus();n.preview=show;save();},'glass-btn');
      const picker=node('input');picker.type='file';picker.accept='image/png,image/jpeg,image/gif,image/webp';picker.hidden=true;picker.multiple=true;
      const photo=button(L10N.t('图片'),L10N.t('添加便签图片'),()=>picker.click(),'glass-btn');
      const status=node('span','portal-note-status');status.setAttribute('role','status');
      tools.append(edit,photo,picker,status);el.append(tools,ta,preview);
      if(n.preview===true){preview.innerHTML=root.PortalNoteMarkdown.render(ta.value);ta.hidden=true;preview.hidden=false;edit.textContent=L10N.t('编辑');}
      if(mobile){ta.style.height=Math.max(120,Math.min(520,Number(n.height)||200))+'px';}
      ta.addEventListener('input',()=>{n.content=ta.value;save();});
      async function insertImages(files){
        if(!files.length)return;
        status.textContent=L10N.t('上传中…');photo.disabled=true;const start=ta.selectionStart,end=ta.selectionEnd,original=ta.value;
        const links=[];
        try{
          for(const f of files){
            if(!['image/png','image/jpeg','image/gif','image/webp'].includes(f.type)||f.size>5*1024*1024)throw Error(L10N.t('仅支持 5 MiB 以内的 PNG/JPEG/GIF/WebP'));
            const dataUrl=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f);});
            const r=await fetch('/api/notes/image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({dataUrl})});
            const j=await r.json();if(!r.ok||!j.url)throw Error(j.error||L10N.t('图片上传失败'));links.push(root.PortalNoteMarkdown.imageMarkdown(j.url,L10N.t('图片')));
          }
        }catch(e){status.textContent=e.message||L10N.t('上传失败');}
        finally{photo.disabled=false;picker.value='';}
        if(!links.length)return;
        // Resolve by immutable note ID; never apply async paste to a different page or deleted note.
        const target=(currentConfig.widgets.stickyNotes||[]).find(x=>x.id===n.id);
        if(!target||!currentConfig.pages.some(p=>p.id===target.pageId))return;
        const current=String(target.content||'');
        const from=current===original?start:current.length,to=current===original?end:current.length;
        target.content=current.slice(0,from)+'\n'+links.join('\n')+'\n'+current.slice(to);target.preview=true;
        if(el.isConnected){ta.value=target.content;preview.innerHTML=root.PortalNoteMarkdown.render(ta.value);ta.hidden=true;preview.hidden=false;edit.textContent=L10N.t('编辑');}
        await currentSave();if(!el.isConnected)latestMount?.();if(status.textContent===L10N.t('上传中…'))status.textContent=L10N.t('图片已添加');
      }
      ta.addEventListener('paste',e=>{const files=[...(e.clipboardData?.items||[])].filter(i=>i.kind==='file'&&i.type.startsWith('image/')).map(i=>i.getAsFile()).filter(Boolean);if(files.length){e.preventDefault();insertImages(files);}});
      picker.onchange=()=>insertImages([...picker.files]);
      if(!mobile){
        const drag=(handle,resize)=>{
          handle.addEventListener('pointerdown',e=>{
            if(e.button!==0||e.target.closest('button,input'))return;e.preventDefault();handle.setPointerCapture(e.pointerId);
            const rect=el.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;
            const move=ev=>{const dx=ev.clientX-sx,dy=ev.clientY-sy;if(resize){n.width=Math.round(Math.max(260,Math.min(640,rect.width+dx)));n.height=Math.round(Math.max(180,Math.min(640,rect.height+dy)));el.style.width=n.width+'px';el.style.height=n.height+'px';}else{n.x=Math.round(Math.max(8,Math.min(innerWidth-80,rect.left+dx)));n.y=Math.round(Math.max(60,Math.min(innerHeight-60,rect.top+dy)));el.style.left=n.x+'px';el.style.top=n.y+'px';}};
            const finish=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',finish);handle.removeEventListener('pointercancel',finish);save();};
            handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',finish);
          });
        };
        const grip=node('div','sticky-resize-handle');el.append(grip);drag(header,false);drag(grip,true);
        el.addEventListener('pointerdown',()=>{for(const peer of layer.children)peer.style.zIndex=peer.classList.contains('pinned')?'42':'15';el.style.zIndex=n.pinned?'43':'16';});layer.append(el);
      }else container.append(el);
    }
  };
  latestMount=render;render();
}
let lastMobile=innerWidth<768;
root.addEventListener('resize',()=>{const next=innerWidth<768;if(next!==lastMobile){lastMobile=next;latestMount?.();}});
root.PortalNotes={setPage,create,mount,migrate};
})(window);
