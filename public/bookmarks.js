(() => {
  'use strict';
  const L10N=window.PortalI18n;
  const C=window.BookmarkCore, key=C.keyPath, under=C.under;
  const $=(q,r=document)=>r.querySelector(q);
  const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const label=p=>p.join(' / ')||L10N.t('根目录');
  const id=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');
  const glyphs={
    book:'M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v17l-6-4-6 4z',
    folder:'M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z',
    star:'M12 2l3 6.4 7 1-5 5 1 7-6-3.4-6 3.4 1-7-5-5 7-1z',
    time:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
    add:'M12 4v16M4 12h16', close:'M6 6l12 12M6 18L18 6',
    trash:'M4 6h16M9 6V3h6v3M6 7l1 14h10l1-14M10 10v7m4-7v7',
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    list:'M4 5h16M4 12h16M4 19h16', import:'M12 2v13m-5-5 5 5 5-5M3 15v5h18v-5',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
    more:'M5 12h.01M12 12h.01M19 12h.01', back:'M19 12H5m6-6-6 6 6 6',
    restore:'M3 10a9 9 0 1 1 2 8M3 4v6h6M12 7v5l3 2',
    pin:'M3 4h18v13H3zM8 21h8m-4-4v4', copy:'M8 8h12v13H8zM4 16V3h12'
  };
  const svg=n=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(n==='more'?4:1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[n]+'"/></svg>';
  const btn=(act,txt,ic='',cls='',title=txt)=>'<button type="button" data-act="'+act+'" class="'+cls+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+(ic?svg(ic):'')+(txt?'<span>'+esc(txt)+'</span>':'')+'</button>';
  const opt=(value,name,on)=>'<option value="'+esc(value)+'"'+(on?' selected':'')+'>'+esc(name)+'</option>';
  let ctx,db=C.empty(),history={},index=[],paths=[], counts,ready=false, saving=false,loading;
  let main,sub,view='all',path=[],query='',limit=72,grid=localStorage.getItem('bm-layout')==='grid',timer;
  const views={all:[L10N.t('全部书签'),'book'],star:[L10N.t('我的收藏'),'star'],recent:[L10N.t('最近添加'),'add'],visited:[L10N.t('最近访问'),'time'],trash:[L10N.t('回收站'),'trash']};
  const widgetTypes=[
    ['bm-star',L10N.t('常用书签'),L10N.t('收藏与常用网站'),'2x2'],
    ['bm-folder',L10N.t('书签文件夹'),L10N.t('按目录浏览书签'),'2x2'],
    ['bm-recent',L10N.t('最近收藏'),L10N.t('最近添加的网站'),'2x1'],
    ['bm-quick',L10N.t('快捷导航'),L10N.t('一行打开常用网站'),'4x1'],
    ['bm-all',L10N.t('书签中心'),L10N.t('按名称、网址或目录筛选'),'4x4']
  ].map(([id,name,desc,size])=>({id,name,desc,size,allowedSizes:['2x1','2x2','4x1','4x2','4x4']}));
  async function api(route='',method='GET',data) {
    const r=await fetch('/api/bookmarks'+route,{method,cache:'no-store',
      ...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
    const info=await r.json().catch(()=>({}));
    if(!r.ok) throw Error(r.status===401?L10N.t('请重新解锁门户'):info.error||L10N.t('无法读取书签库，请刷新重试'));
    return info;
  }
  function reindex(){
    paths=C.tree(db).sort((a,b)=>label(a).localeCompare(label(b),'zh-CN',{numeric:true}));
    counts=new Map();
    index=db.items.map(b=>{
      if(!b.deleted) for(let i=1;i<=b.path.length;i++){
        const k=key(b.path.slice(0,i));counts.set(k,(counts.get(k)||0)+1);
      }
      return {b,text:[b.title,b.url,label(b.path),b.tags,b.desc].join('\n').toLowerCase()};
    });
    if(view==='folder' && !paths.some(p=>key(p)===key(path))) {view='all';path=[];}
    renderWidgets();
    if(main?.open) render();
  }
  async function load(){
    if(loading) return loading;
    loading=api().then(data=>{
      if(data.version<db.version || (sub?.open && !saving && ready))return;
      history=data.history||{};delete data.history;db=data;ready=true;reindex();
    }).finally(()=>{loading=null;});
    return loading;
  }
  function notify(msg) {
    let el=$('.bm-message',sub?.open?sub:main);
    if(!el||!main.open) return;
    el.textContent=msg;el.hidden=false;clearTimeout(timer);
    timer=setTimeout(()=>{el.hidden=true;},4800);
  }
  async function commit(next,msg,backup){
    if(saving)return;
    saving=true;
    try {
      if(backup) {
        await api('/restore','POST',{version:db.version,backup});
        await load();
      } else {
        const doc=C.validate(next);
        const out=await api('','PUT',{...doc,version:db.version});
        db={...doc,version:out.version};reindex();
      }
      sub.close();notify(msg);
    } finally { saving=false; }
  }
  const search=(q='',deleted=false)=>{const s=q.trim().toLowerCase();return index.filter(x=>!!x.b.deleted===deleted&&x.text.includes(s)).map(x=>x.b);};
  function visit(b){
    if(!b||b.deleted||!C.address(b.url))return;
    window.open(b.url,'_blank','noopener,noreferrer');
    api('/visit','POST',{id:b.id}).then(v=>{history[b.id]=v;renderWidgets();if(main.open&&view==='visited')render();}).catch(()=>{});
  }
  function icon(b) {
    const host=new URL(b.url).hostname.replace(/^www\./,'');
    const hue=[...host].reduce((h,c)=>(h*31+c.charCodeAt(0))%360,43);
    return '<span class="bm-icon" style="--h:'+hue+'">'+esc(host[0].toUpperCase())+
      (C.image(b.icon)?'<img loading="lazy" alt="" src="'+b.icon+'">':'')+'</span>';
  }
  function makeDialog(cls){
    const d=document.createElement('dialog');
    d.className='bm '+cls;
    d.addEventListener('click',e=>{e.stopPropagation();if(e.target===d&&!saving)d.close();});
    d.addEventListener('keydown',e=>e.stopPropagation());
    d.addEventListener('cancel',e=>{if(saving)e.preventDefault();});
    d.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove();},true);
    document.body.append(d);
    return d;
  }
  function open(v='all',q='',p=[]){
    view=v;path=p;query=q;limit=72;
    $('#bm-query').value=q;
    if(!main.open)main.showModal();
    render();
    $('.bm-list',main).scrollTop=0;
    if(!ready)load().catch(e=>notify(e.message));
  }
  function panel(title,body,submit,action,wide=false){
    sub.classList.toggle('bm-wide',wide);
    sub.innerHTML='<form><header><strong>'+esc(title)+'</strong>'+btn('close','','close','',L10N.t('关闭'))+'</header><section class="bm-form">'+body+
      '</section><footer><span class="bm-error" role="alert"></span>'+btn('close',L10N.t('取消'))+
      (submit?'<button class="primary" type="submit">'+esc(submit)+'</button>':'')+
      '</footer><div class="bm-message" hidden role="status"></div></form>';
    const form=$('form',sub);
    sub.setAttribute('aria-label',title);
    form.onsubmit=async e=>{
      e.preventDefault();
      const ok=$('button[type=submit]',form);
      if(!ok||ok.disabled||saving)return;
      ok.disabled=true;
      try{await action(new FormData(form));}
      catch(err){$('.bm-error',form).textContent=err.message;}
      finally{ok.disabled=false;}
    };
    sub.onclick=e=>{if(e.target.closest('[data-act=close]')&&!saving)sub.close();};
    if(!sub.open)sub.showModal();
    return form;
  }
  const options=(active=[],filter=()=>true)=>opt('[]',L10N.t('根目录'),!active.length)+paths.filter(filter).map(p=>opt(key(p),label(p),key(p)===key(active))).join('');
  function render(){
    const nav=$('nav',main),list=$('.bm-list',main);
    const all=search();
    const totals={all:all.length,star:all.filter(b=>b.star).length,trash:db.items.length-all.length};
    const tags=new Map();
    for(const b of all)for(const t of new Set(b.tags.split(/[,，\s]+/).filter(Boolean)))tags.set(t,(tags.get(t)||0)+1);
    nav.innerHTML=Object.entries(views).map(([k,[name,ic]])=>btn('v-'+k,name+(totals[k]!=null?'　'+totals[k]:''),ic,k===view?'active':'')).join('')+
      L10N.t('<div class="bm-nav-title">目录')+btn('folder','','add','',L10N.t('新建目录'))+'</div>'+
      paths.map((p,i)=>'<button type="button" data-path="'+i+'" title="'+esc(label(p))+'" style="padding-left:'+Math.min(65,9*(p.length))+'px" class="'+(view==='folder'&&key(path)===key(p)?'active':'')+'">'+svg('folder')+'<span>'+esc(p.at(-1))+'</span><small>'+(counts.get(key(p))||0)+'</small></button>').join('')+
      (tags.size?L10N.t('<div class="bm-nav-title">标签</div>')+Array.from(tags,([t,n])=>'<button data-tag="'+esc(t)+'"><span># '+esc(t)+'</span><small>'+n+'</small></button>').join(''):'');
    const folder=view==='folder', trash=view==='trash';
    let rows=search(query,trash);
    if(folder)rows=rows.filter(b=>under(b.path,path));
    if(view==='star')rows=rows.filter(b=>b.star);
    if(view==='visited')rows=rows.filter(b=>history[b.id]?.last).sort((a,b)=>history[b.id].last-history[a.id].last);
    if(view==='recent')rows=rows.sort((a,b)=>b.added-a.added);
    if(trash)rows.sort((a,b)=>b.deleted-a.deleted);
    $('.bm-caption',main).innerHTML=btn('nav',L10N.t('分类'),'list','bm-mobile')+'<strong title="'+esc(label(path))+'">'+esc(folder?label(path):views[view][0])+'</strong><small>'+rows.length+L10N.t(' 条</small>')+
      (folder?btn('rename',L10N.t('管理目录'),'','compact'):'')+btn('layout','',grid?'list':'grid','',grid?L10N.t('列表视图'):L10N.t('网格视图'));
    list.classList.toggle('bm-grid',grid);
    list.innerHTML=rows.slice(0,limit).map(b=>'<article data-id="'+b.id+'">'+
      '<button class="bm-link" data-act="'+(trash?'noop':'visit')+'" title="'+esc(b.url)+'">'+icon(b)+'<span><b>'+esc(b.title)+'</b><small>'+esc(new URL(b.url).host)+'</small></span></button>'+
      '<div class="bm-loc" title="'+esc(label(b.path))+'">'+esc(label(b.path))+(b.tags?'<small>'+esc(b.tags)+'</small>':'')+'</div>'+
      (trash?btn('recover','','restore','',L10N.t('恢复'))+btn('erase','','trash','',L10N.t('彻底删除')):
      btn('star','','star',b.star?'gold':'',b.star?L10N.t('取消收藏'):L10N.t('加入收藏'))+btn('edit','','more','',L10N.t('管理书签')))+'</article>').join('')+
      (rows.length>limit?btn('next',L10N.t('加载更多'),'','bm-more'):'')+
      (!rows.length?'<div class="bm-empty">'+svg('book')+'<strong>'+(!ready?L10N.t('正在读取书签…'):query?L10N.t('没有匹配的书签'):all.length||trash?L10N.t('这里还没有书签'):L10N.t('从浏览器导入你的第一批书签'))+'</strong>'+
        (trash||query||!ready?'':L10N.t('<p>支持 Chrome 和 Edge 导出的 HTML 文件</p>')+btn('import',L10N.t('选择书签文件'),'import','primary'))+'</div>':'');
  }
  function edit(b){
    const f=panel(b?L10N.t('管理书签'):L10N.t('添加书签'),
      L10N.t('<label>名称<input name="title" maxlength="512" value="')+esc(b?.title)+L10N.t('" placeholder="留空时使用域名"></label>')+
      L10N.t('<label>网址<input type="url" name="url" maxlength="8192" required placeholder="https://" value="')+esc(b?.url)+'"></label>'+
      L10N.t('<label>目录<select name="path">')+options(b?.path||path)+'</select></label>'+
      L10N.t('<label>标签<input name="tags" maxlength="512" placeholder="用空格或逗号分隔" value="')+esc(b?.tags)+'"></label>'+
      L10N.t('<label>说明<input name="desc" maxlength="2048" value="')+esc(b?.desc)+'"></label>'+
      L10N.t('<label>替换网站图标<input type="file" name="pic" accept="image/png,image/jpeg,image/webp,image/x-icon,image/gif"></label>')+
      (b?'<div class="bm-tools">'+btn('pin',L10N.t('添加到桌面'),'pin')+btn('copy',L10N.t('复制链接'),'copy')+btn('delete',L10N.t('移入回收站'),'trash','danger')+'</div>':''),
      L10N.t('保存'),async data=>{
        const pic=data.get('pic');
        let img=b?.icon||'';
        if(pic?.size){
          if(pic.size>24500)throw Error(L10N.t('请选择 24 KB 以内的图标'));
          img=C.image(await new Promise((yes,no)=>{const r=new FileReader();r.onload=()=>yes(r.result);r.onerror=no;r.readAsDataURL(pic);}));
          if(!img)throw Error(L10N.t('图标格式不支持'));
        }
        const next={...(b||{id:id(),added:Date.now()}),url:data.get('url'),title:data.get('title'),
          path:JSON.parse(data.get('path')),tags:data.get('tags'),desc:data.get('desc'),icon:img};
        if(!C.address(next.url))throw Error(L10N.t('仅支持不带账号密码的 HTTP / HTTPS 网址'));
        await commit({...db,items:b?db.items.map(x=>x.id===b.id?next:x):[next,...db.items]},L10N.t('书签已保存'));
      });
    if(!b)return;
    $('[data-act=pin]',f).onclick=()=>pin(b);
    $('[data-act=delete]',f).onclick=()=>update(b,{deleted:Date.now()},L10N.t('已移入回收站')).catch(e=>notify(e.message));
    $('[data-act=copy]',f).onclick=async()=>{
      const input=f.elements.url;
      try{
        if(navigator.clipboard) await navigator.clipboard.writeText(input.value);
        else {input.select();if(!document.execCommand('copy'))throw Error();}
        notify(L10N.t('链接已复制'));
      }catch{input.select();notify(L10N.t('请手动复制所选链接'));}
    };
  }
  function update(b,patch,msg){
    return commit({...db,items:db.items.map(x=>x.id===b.id?{...x,...patch}:x)},msg);
  }
  function folderForm(old){
    const f=panel(old?L10N.t('管理目录'):L10N.t('新建目录'),L10N.t('<label>目录名称<input name="name" required maxlength="256" value="')+esc(old?.at(-1))+L10N.t('"></label><label>上级目录<select name="parent">')+
      options(old?old.slice(0,-1):path,p=>!old||!under(p,old))+'</select></label>'+
      (old?btn('remove',L10N.t('删除目录'),'trash','danger'):''),
      L10N.t('保存'),async data=>{
        const name=data.get('name').trim();
        if(!name)throw Error(L10N.t('请填写名称'));
        const dest=[...JSON.parse(data.get('parent')),name];
        if(paths.some(p=>key(p)===key(dest)&&key(p)!==key(old)))throw Error(L10N.t('已存在同名目录'));
        const move=p=>old&&under(p,old)?[...dest,...p.slice(old.length)]:p;
        await commit({...db,folders:old?paths.map(move):[...paths,dest],items:db.items.map(b=>({...b,path:move(b.path)}))},L10N.t('目录已保存'));
        open('folder','',dest);
      });
    if(old)$('[data-act=remove]',f).onclick=async()=>{
      if(!confirm(L10N.t('删除该目录及子目录？其中的书签将移入回收站。')))return;
      try{await commit({...db,folders:paths.filter(p=>!under(p,old)),items:db.items.map(b=>under(b.path,old)?{...b,deleted:Date.now()}:b)},L10N.t('目录已删除'));}
      catch(e){notify(e.message);}
    };
  }
  function pin(b){
    const pages=ctx.pages();
    const f=panel(L10N.t('添加到桌面'),'<strong>'+esc(b.title)+L10N.t('</strong><label>桌面<select name="page">')+pages.map((p,i)=>opt(i,p.name,p.id===ctx.active())).join('')+
      L10N.t('</select></label><label>位置<select name="folder"></select></label><label class="bm-check"><input type="checkbox" name="service">转为服务并启用在线检测</label><p>默认仅创建快捷方式。桌面副本独立保存，删除书签不会删除副本。</p>'),
      L10N.t('添加'),async data=>{
        await ctx.pin(b,pages[Number(data.get('page'))].id,data.get('folder'),data.has('service'));
        sub.close();notify(L10N.t('已添加到桌面'));
      });
    const fill=()=>{f.elements.folder.innerHTML=opt('',L10N.t('桌面顶层'))+pages[f.elements.page.value].items.filter(x=>x.type==='folder').map(x=>opt(x.id,x.name)).join('');};
    f.elements.page.onchange=fill;fill();
  }
  function parse(html,source) {
    // Template content stays inert. Never mount imported nodes, scripts or remote resources.
    const template=document.createElement('template');
    template.innerHTML=html;
    const root=template.content, rows=[], parents=new WeakMap();
    let heading=null;
    for(const el of root.querySelectorAll('h3,dl,a')){
      if(el.tagName==='H3'){heading=el;continue;}
      const parent=parents.get(el.parentElement?.closest('dl'))||[];
      if(el.tagName==='DL'){
        const name=heading?.textContent.trim().slice(0,256);
        const p=name?[...parent,name]:parent;
        if(p.length>64)throw Error(L10N.t('文件夹超过 64 层'));
        parents.set(el,p);heading=null;
      }else{
        rows.push({source,path:parent,title:el.textContent.trim().slice(0,512),url:el.getAttribute('href')||'',
          icon:C.image(el.getAttribute('icon')),selected:true});
        heading=null;
      }
    }
    return rows;
  }
  async function preview(files) {
    const rows=[];
    if(files.reduce((sum,f)=>sum+f.size,0)>64*1024*1024)throw Error(L10N.t('文件合计超过 64 MB，请分批导入'));
    for(const file of files){
      const source=file.name.replace(/\.html?$/i,'').slice(0,256).trim()||L10N.t('浏览器');
      const entries=parse(await file.text(),source);
      if(!entries.length) throw Error(file.name+L10N.t(' 中没有找到书签，请使用浏览器导出的 HTML 文件'));
      for(const entry of entries) rows.push(entry);
      if(rows.length>50000)throw Error(L10N.t('单次最多处理 5 万行，请分批导入'));
    }
    const groups=new Map();
    rows.forEach((r,i)=>{
      r.n=i;
      const k=key([r.source,...r.path]);
      if(!groups.has(k))groups.set(k,[]);
      groups.get(k).push(r);
    });
    let page=0,plan;
    const f=panel(L10N.t('导入预览 · ')+files.length+L10N.t(' 个文件'),
      L10N.t('<div class="bm-fields"><label>导入方式<select name="mode">')+opt('merge',L10N.t('合并同名目录'))+opt('separate',L10N.t('按来源文件分目录'))+opt('replace',L10N.t('覆盖指定目录'))+
      L10N.t('</select></label><label>目标位置<select name="dest">')+options(path)+'</select></label></div>'+
      L10N.t('<label class="bm-check"><input name="pics" type="checkbox" checked>保留文件中内嵌的网站图标</label>')+
      L10N.t('<div id="bm-counts"></div><p>全库按网址去重，已有书签优先，其次按文件顺序保留第一条。取消勾选可改选保留项。不同业务参数和锚点分别保留。</p>')+
      L10N.t('<div class="bm-fields"><select aria-label="筛选目录" name="group">')+opt('',L10N.t('全部来源目录'))+
      [...groups].map(([k,v])=>opt(k,label(JSON.parse(k))+' ('+v.length+')')).join('')+
      L10N.t('</select><select aria-label="筛选状态" name="filter">')+opt('',L10N.t('全部状态'))+opt('dup',L10N.t('查看重复项'))+opt('bad',L10N.t('不支持的网址'))+'</select></div>'+
      '<div class="bm-tools">'+btn('select',L10N.t('全选筛选结果'))+btn('none',L10N.t('取消选择'))+'<small id="bm-selected"></small></div>'+
      '<div id="bm-preview"></div><div class="bm-tools">'+btn('prev',L10N.t('上一页'))+'<small id="bm-page"></small>'+btn('next',L10N.t('下一页'))+'</div>',
      L10N.t('确认导入'),async ()=>{
        if(!plan.accepted.length)throw Error(L10N.t('没有可导入的书签'));
        if(f.elements.mode.value==='replace'&&!confirm(L10N.t('将替换目标目录及其所有子目录中的 ')+plan.removed.length+L10N.t(' 条书签。确认继续？')))return;
        const doc=plan.build(id);
        const n=plan.accepted.length, skipped=plan.duplicates.length;
        await commit(doc,L10N.t('已导入 ')+n+L10N.t(' 条，跳过 ')+skipped+L10N.t(' 条重复书签'));
        open('recent');
      },true);
    const fields=f.elements;
    let filtered=[];
    function draw(){
      const target=JSON.parse(fields.dest.value),mode=fields.mode.value;
      const locked=mode==='replace'&&!target.length;
      const selected=rows.filter(r=>r.selected);
      plan=C.plan(db,fields.pics.checked?selected:selected.map(r=>({...r,icon:''})),locked?'merge':mode,target);
      const dup=new Map(plan.duplicates.map(m=>[m.row.n,m.old]));
      const bad=new Set(plan.invalid.map(r=>r.n));
      $('#bm-counts').innerHTML=[[L10N.t('新增'),plan.accepted.length-plan.revived],[L10N.t('重复跳过'),dup.size],[L10N.t('不支持'),bad.size],[L10N.t('从回收站恢复'),plan.revived]].map(([s,n])=>'<div><b>'+n+'</b><small>'+s+'</small></div>').join('');
      $('#bm-selected').textContent=L10N.t('已选 ')+selected.length+' / '+rows.length;
      const submit=$('[type=submit]',f);
      submit.disabled=locked||!plan.accepted.length;
      submit.textContent=L10N.t('确认导入 ')+plan.accepted.length+L10N.t(' 条');
      $('.bm-error',f).textContent=locked?L10N.t('请选择要覆盖的子目录'):mode==='replace'?L10N.t('覆盖原有 ')+plan.removed.length+L10N.t(' 条，自动备份'):'';
      const bucket=fields.group.value?groups.get(fields.group.value):rows;
      filtered=bucket.filter(r=>fields.filter.value==='dup'?dup.has(r.n):fields.filter.value==='bad'?bad.has(r.n):true);
      const pages=Math.max(1,Math.ceil(filtered.length/60));
      page=Math.min(page,pages-1);
      $('#bm-page').textContent=(page+1)+' / '+pages+L10N.t(' 页 · ')+filtered.length+L10N.t(' 条');
      $('[data-act=prev]',f).disabled=page===0;
      $('[data-act=next]',f).disabled=page>=pages-1;
      $('#bm-preview').innerHTML=filtered.slice(page*60,page*60+60).map(r=>{
        const other=dup.get(r.n);
        return '<label class="bm-preview-row"><input type="checkbox" data-row="'+r.n+'" '+(r.selected?'checked':'')+'><span><b>'+esc(r.title||r.url)+'</b><small>'+esc(label([r.source,...r.path]))+'</small><small>'+esc(r.url)+'</small></span><em class="'+(other||bad.has(r.n)?'warn':'')+'">'+(!r.selected?L10N.t('未选'):other?L10N.t('重复 · 保留在 ')+esc(label(other.path)):bad.has(r.n)?L10N.t('不支持'):L10N.t('导入'))+'</em></label>';
      }).join('')||L10N.t('<p>没有符合条件的书签</p>');
    }
    f.onchange=e=>{
      if(e.target.dataset.row!=null) rows[Number(e.target.dataset.row)].selected=e.target.checked;
      if(e.target.tagName==='SELECT')page=0;
      draw();
    };
    for(const act of ['prev','next','select','none'])$('[data-act='+act+']',f).onclick=()=>{
      if(act==='prev'||act==='next') {page+=act==='prev'?-1:1;$('#bm-preview').scrollTop=0;}
      else filtered.forEach(r=>{r.selected=act==='select';});
      draw();
    };
    draw();
  }
  async function backups(){
    const {files}=await api('/backups');
    const f=panel(L10N.t('备份与恢复'),L10N.t('<p>自动保留最近 12 次修改前的书签库。恢复会先备份当前版本，不影响门户配置和访问次数。</p>')+
      '<div class="bm-tools">'+btn('download',L10N.t('下载 JSON 备份'),'import')+btn('upload',L10N.t('从备份文件恢复'),'restore')+'</div><input hidden type="file" accept=".json" id="bm-json">'+
      (files.length?L10N.t('<label>恢复到该次操作之前<select name="backup">')+files.map(t=>opt(t,new Date(t).toLocaleString(L10N.locale(),{hour12:false}))).join('')+'</select></label>':L10N.t('<p>还没有自动备份</p>')),
      files.length?L10N.t('恢复所选版本'):'',async data=>{
        if(confirm(L10N.t('确认用此版本恢复整个书签库？')))await commit(null,L10N.t('书签库已恢复'),Number(data.get('backup')));
      });
    $('[data-act=download]',f).onclick=()=>{
      const a=document.createElement('a');a.download='local-portal-bookmarks-'+Date.now()+'.json';
      a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    };
    $('[data-act=upload]',f).onclick=()=>$('#bm-json').click();
    $('#bm-json').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      try{
        if(file.size>40*1024*1024)throw Error(L10N.t('备份文件超过 40 MB'));
        const doc=C.validate(JSON.parse(await file.text()));
        if(confirm(L10N.t('将用备份中的 ')+doc.items.length+L10N.t(' 条记录替换当前书签库，确认恢复？')))await commit(doc,L10N.t('已恢复备份'));
      }catch(err){notify(err.message);}
    };
  }
  function renderWidget(card,wid) {
    if(!ctx) return;
    const current=widgetTypes.find(w=>w.id===wid);
    const folder=wid==='bm-folder', full=wid==='bm-all';
    const storeKey='bm-widget-'+ctx.active();
    let selected=folder?localStorage.getItem(storeKey)||'[]':'[]';
    if(!paths.some(p=>key(p)===selected))selected='[]';
    const filter=full?$('input',card)?.value||'':'';
    card.dataset.bm=wid;
    card.innerHTML='<div class="widget-header"><span>'+current.name+'</span>'+btn('open',L10N.t('全部 ↗'))+'</div>'+
      (folder?L10N.t('<select aria-label="书签文件夹">')+options(JSON.parse(selected))+'</select>':full?L10N.t('<input placeholder="筛选书签" value="')+esc(filter)+'">':'')+
      '<div class="bm-mini"></div>';
    function fill(){
      const p=JSON.parse(selected);
      let rows=search($('input',card)?.value||'').filter(b=>under(b.path,p));
      if(wid==='bm-star'||wid==='bm-quick')rows.sort((a,b)=>Number(b.star)-Number(a.star)||(history[b.id]?.count||0)-(history[a.id]?.count||0));
      else if(!folder)rows.sort((a,b)=>b.added-a.added);
      $('.bm-mini',card).innerHTML=rows.slice(0,full?100:20).map(b=>'<button title="'+esc(b.title)+'" data-id="'+b.id+'">'+icon(b)+'<span>'+esc(b.title)+'</span></button>').join('')||
        btn('open',ready?L10N.t('打开书签中心'):L10N.t('加载中…'));
    }
    fill();
    if(folder)$('select',card).onchange=e=>{selected=e.target.value;localStorage.setItem(storeKey,selected);fill();};
    if(full)$('input',card).oninput=fill;
    $('.bm-mini',card).addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove();},true);
    card.onclick=e=>{
      const el=e.target.closest('button');
      if(!el)return;
      if(el.dataset.id)visit(db.items.find(b=>b.id===el.dataset.id));
      else open(selected==='[]'?'all':'folder',$('input',card)?.value||'',JSON.parse(selected));
    };
  }
  function renderWidgets(){
    document.querySelectorAll('.widget-slot [data-bm]').forEach(card=>renderWidget(card,card.dataset.bm));
  }
  async function handle(e){
    const el=e.target.closest('button');if(!el||saving)return;
    const act=el.dataset.act, item=el.closest('article')?.dataset.id;
    const b=item&&db.items.find(b=>b.id===item);
    if(act==='close'){main.close();return;}
    if(act==='nav'){main.classList.toggle('bm-show-nav');return;}
    main.classList.remove('bm-show-nav');
    if(!ready)await load();
    if(el.dataset.path!=null)open('folder','',paths[el.dataset.path]);
    else if(el.dataset.tag)open('all',el.dataset.tag);
    else if(act?.startsWith('v-'))open(act.slice(2));
    else if(act==='import')$('#bm-file').click();
    else if(act==='backup')await backups();
    else if(act==='new')edit();
    else if(act==='folder')folderForm();
    else if(act==='rename')folderForm(path);
    else if(act==='layout'){grid=!grid;localStorage.setItem('bm-layout',grid?'grid':'list');render();}
    else if(act==='next'){limit+=72;render();}
    else if(b){
      if(act==='visit')visit(b);
      if(act==='star')await update(b,{star:!b.star},b.star?L10N.t('已取消收藏'):L10N.t('已加入收藏'));
      if(act==='edit')edit(b);
      if(act==='recover')await update(b,{deleted:0},L10N.t('已恢复书签'));
      if(act==='erase'&&confirm(L10N.t('从回收站彻底删除这条书签？')))await commit({...db,items:db.items.filter(x=>x.id!==b.id)},L10N.t('已删除'));
    }
  }
  function init(options){
    ctx=options;main=makeDialog('bm-main');sub=makeDialog('bm-sub');
    main.setAttribute('aria-label',L10N.t('书签中心'));
    main.innerHTML='<div class="bm-wrap"><header><strong>'+svg('book')+L10N.t('书签中心</strong><div class="bm-search">')+svg('search')+
      L10N.t('<input id="bm-query" type="search" placeholder="搜索名称、网址、目录或标签"></div>')+
      btn('backup','','restore','',L10N.t('备份与恢复'))+btn('new','','add','',L10N.t('添加书签'))+btn('import',L10N.t('导入'),'import','primary')+btn('close','','close','',L10N.t('关闭'))+
      '</header><div class="bm-body"><nav></nav><section><div class="bm-caption"></div><div class="bm-list"></div></section></div>'+
      '<input id="bm-file" hidden type="file" multiple accept=".html,.htm,text/html"><div class="bm-message" hidden role="status"></div></div>';
    main.onclick=e=>handle(e).catch(err=>notify(err.message));
    main.onclose=()=>{main.classList.remove('bm-show-nav');$('.bm-message',main).hidden=true;};
    sub.onclose=()=>{if(!sub.open)sub.replaceChildren();};
    $('#bm-query').oninput=e=>{query=e.target.value;limit=72;render();};
    $('#bm-file').onchange=async e=>{
      const files=[...e.target.files];e.target.value='';
      if(files.length)try{await preview(files);}catch(err){notify(err.message);}
    };
    $('#btnBookmarks').onclick=()=>open();
    load().catch(()=>{});
    async function sync(){
      if(document.hidden||sub.open||saving||loading)return;
      try{if(!ready||(await api('/version')).version!==db.version){
        if(!sub.open&&!saving)await load();
      }}catch{}
    }
    setInterval(sync,15000);window.addEventListener('focus',sync);
  }
  window.PortalBookmarks={init,search,visit,open,renderWidget,widgetTypes};
})();
