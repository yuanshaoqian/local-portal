(function () {
  const L10N=window.PortalI18n;
  const PRESET_ICONS = {
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><circle cx="6" cy="6.5" r="1"/><circle cx="6" cy="17.5" r="1"/></svg>',
    database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    workflow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="9" y="15" width="6" height="6" rx="1"/><path d="M6 9v3a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9M12 14v1"/></svg>',
    sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
    cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 15h3M1 9h3M1 15h3"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    calculator: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8.01" y2="10"/><line x1="12" y1="10" x2="12.01" y2="10"/><line x1="16" y1="10" x2="16.01" y2="10"/><line x1="8" y1="14" x2="8.01" y2="14"/><line x1="12" y1="14" x2="12.01" y2="14"/><line x1="16" y1="14" x2="16.01" y2="14"/><line x1="8" y1="18" x2="8.01" y2="18"/><line x1="12" y1="18" x2="16" y2="18"/></svg>'
  };

  const COLOR_SWATCHES = ['transparent', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#ea4b71', '#ef4444', '#f59e0b', '#10b981', '#14b8a6', '#475569'];
  const GRADIENTS = [
    'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
    'linear-gradient(135deg, #1a1c2c 0%, #4a1942 50%, #893168 100%)',
    'linear-gradient(135deg, #09203f 0%, #537895 100%)',
    'linear-gradient(135deg, #134e5e 0%, #71b280 100%)',
    'linear-gradient(135deg, #1f1c2c 0%, #928dab 100%)',
    'linear-gradient(135deg, #232526 0%, #414345 100%)',
    'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)',
    'linear-gradient(135deg, #16222a 0%, #3a6073 100%)'
  ];

  const SEARCH_URLS = {
    bing: 'https://www.bing.com/search?q=',
    google: 'https://www.google.com/search?q=',
    baidu: 'https://www.baidu.com/s?wd=',
    github: 'https://github.com/search?q='
  };

  let config = null;
  let savedBase = null;
  let saveQueue = Promise.resolve();
  let savesPending = 0;
  let conflictPending = false;
  let unsavedChanges = false;
  let bingImages = [];
  let statusMap = {};
  const statusSamples=new Map();
  let statusRequestSeq=0;
  let editMode = false;
  let openFolderId = null;
  let currentPageId = null;
  let searchQuery = '';
  let activeBgLayer = 'A';
  let bgRefreshTimer = null;

  let selectedIconType = 'preset';
  let selectedPresetIcon = 'globe';
  let uploadedIconUrl = '';

  function resolveUrl(url) {
    return (url || '').replace(/\{host\}/g, window.location.hostname || '127.0.0.1');
  }

  // ensurePages() binds config.items / config.widgets.enabled to the active
  // page snapshot by reference. Some edit handlers reassign config.items
  // (filter()), which breaks that binding: the JSON sent to the server then
  // contains two different item lists, and the next renderGrid() restores the
  // stale page snapshot, making a just-added icon disappear ("save failed").
  function syncActivePageSnapshot() {
    if (!Array.isArray(config.pages) || !config.pages.length) return;
    const active = config.pages.find((p) => p.id === currentPageId) || config.pages[0];
    active.items = config.items || (config.items = []);
    active.widgets = active.widgets || {};
    if (config.widgets) {
      active.widgets.enabled = config.widgets.enabled || [];
      active.widgets.layout = config.widgets.layout || [];
    }
  }

  function showSaveError(msg) {
    let el = document.getElementById('portalSaveError');
    if (!el) {
      el = document.createElement('div');
      el.id = 'portalSaveError';
      el.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:9999;max-width:80vw;padding:10px 16px;border-radius:10px;background:#b91c1c;color:#fff;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.35);line-height:1.5;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => el.remove(), 6000);
  }

  const copyConfig = value => JSON.parse(JSON.stringify(value));
  function configSnapshot() {
    syncActivePageSnapshot();
    const snap=copyConfig(config);
    if(snap.widgets)delete snap.widgets._perPage;
    snap.updatedAt=Number(snap.updatedAt||0);
    return snap;
  }
  function mergeOptions() {
    return {pageId:currentPageId,mirrors:[{top:['items'],page:['items']},
      {top:['widgets','enabled'],page:['widgets','enabled']},{top:['widgets','layout'],page:['widgets','layout']}]};
  }
  function secretEdit(doc) {
    return !!(doc.ai?.apiKey||doc.ai?.clearApiKey||(doc.widgets?.dataPlugins||[]).some(p=>p.authHeader||p.clearAuthHeader));
  }
  function sanitizedSnapshot(doc) {
    const out=copyConfig(doc);
    if(out.widgets)delete out.widgets._perPage;
    if(out.ai){delete out.ai.apiKey;delete out.ai.clearApiKey;}
    for(const plugin of out.widgets?.dataPlugins||[]){delete plugin.authHeader;delete plugin.clearAuthHeader;}
    return out;
  }
  function applySavedSecrets(server,sent) {
    if(config.ai&&server.ai) {
      if(config.ai.apiKey===sent.ai?.apiKey)delete config.ai.apiKey;
      if(config.ai.clearApiKey===sent.ai?.clearApiKey)delete config.ai.clearApiKey;
      config.ai.apiKeyConfigured=!!server.ai.apiKeyConfigured;
    }
    for(const p of config.widgets?.dataPlugins||[]){
      const old=(sent.widgets?.dataPlugins||[]).find(x=>x.id===p.id);
      const actual=(server.widgets?.dataPlugins||[]).find(x=>x.id===p.id);
      if(!old||!actual)continue;
      if(p.authHeader===old.authHeader)delete p.authHeader;
      if(p.clearAuthHeader===old.clearAuthHeader)delete p.clearAuthHeader;
      p.authHeaderConfigured=!!actual.authHeaderConfigured;
    }
  }
  function replaceConfig(value) {
    const fresh=copyConfig(value);
    // Keep the object identity held by existing components and bind active page aliases again.
    Object.keys(config).forEach(k=>delete config[k]);Object.assign(config,fresh);
    ensurePages();
  }
  function blockConflict() {
    conflictPending=true;
    showSaveError(L10N.t('其他设备修改了相同配置。本地变更暂未保存，请先导出副本或刷新后重试。'));
    return false;
  }
  async function performConfigSave(importMode=false) {
    if(conflictPending)return blockConflict();
    const original=configSnapshot();
    let pending=copyConfig(original),merged=false;
    const request=body=>fetch('/api/config',{method:'PUT',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    let res;
    try{res=await request(pending);}catch{return showSaveError(L10N.t('保存失败：无法连接服务')),false;}
    if(res.status===409){
      let remote;try{remote=(await res.json()).serverConfig;}catch{}
      if(!remote||!savedBase||importMode||secretEdit(original))return blockConflict();
      const merge=window.PortalConfigMerge.merge(savedBase,original,remote,mergeOptions());
      if(!merge.ok)return blockConflict();
      pending=merge.config;merged=true;
      try{res=await request(pending);}catch{return showSaveError(L10N.t('合并后保存失败：网络不可用')),false;}
      if(res.status===409)return blockConflict();
    }
    if(!res.ok){
      let detail='';try{detail=(await res.json()).error||'';}catch{}
      showSaveError(L10N.t('保存失败：')+(detail||('HTTP '+res.status)));return false;
    }
    let saved;try{saved=(await res.json()).config;}catch{}
    if(!saved||!Number.isSafeInteger(saved.updatedAt)){showSaveError(L10N.t('服务器未确认保存版本，请刷新核对'));return false;}
    const latest=configSnapshot();
    savedBase=copyConfig(saved);
    if(merged){
      const changed=!window.PortalConfigMerge.equal(latest,original);
      if(changed&&secretEdit(latest))return blockConflict();
      const rebased=changed?window.PortalConfigMerge.merge(original,latest,saved,mergeOptions()):{ok:true,config:saved};
      if(!rebased.ok)return blockConflict();
      replaceConfig(rebased.config);
      renderPageSwitcher();window.PortalWidgets.renderWidgets(config,saveConfig,resolveUrl,editMode);renderGrid();
    }else{
      config.updatedAt=saved.updatedAt;
      applySavedSecrets(saved,pending);
    }
    return true;
  }
  function saveConfig(importMode=false) {
    savesPending++;unsavedChanges=true;
    const task=saveQueue.then(()=>performConfigSave(importMode)).catch(()=>{showSaveError(L10N.t('配置保存失败，请检查配置并重试'));return false;});
    saveQueue=task.then(ok=>{if(ok&&savesPending===1)unsavedChanges=!window.PortalConfigMerge.equal(sanitizedSnapshot(configSnapshot()),sanitizedSnapshot(savedBase));return ok;}).finally(()=>{savesPending--;});
    return task;
  }

  // AI action plans use a strict, single revision commit; no automatic merge
  // of destructive changes confirmed against a previous snapshot.
  async function commitAIConfig(draft,base){
    await saveQueue;
    if(conflictPending||savesPending||!window.PortalConfigMerge.equal(configSnapshot(),base))return false;
    savesPending++;unsavedChanges=true;
    const task=(async()=>{
      try{
        const r=await fetch('/api/config',{method:'PUT',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)});
        if(!r.ok){showSaveError(r.status===409?L10N.t('配置已变化，请重新生成 AI 操作计划'):L10N.t('AI 操作保存失败'));return false;}
        const saved=(await r.json()).config;
        if(!saved||!Number.isSafeInteger(saved.updatedAt))return false;
        const latest=configSnapshot();
        savedBase=copyConfig(saved);
        if(!window.PortalConfigMerge.equal(latest,base)){
          const merged=window.PortalConfigMerge.merge(base,latest,saved,mergeOptions());
          if(!merged.ok){blockConflict();return false;}
          replaceConfig(merged.config);
        }else replaceConfig(saved);
        renderPageSwitcher();window.PortalWidgets.renderWidgets(config,saveConfig,resolveUrl,editMode);renderGrid();checkAllStatuses();
        return true;
      }catch{showSaveError(L10N.t('AI 操作保存未确认'));return false;}
    })();
    saveQueue=task.then(ok=>{if(ok&&savesPending===1)unsavedChanges=!window.PortalConfigMerge.equal(sanitizedSnapshot(configSnapshot()),sanitizedSnapshot(savedBase));else if(!ok&&savesPending===1&&!conflictPending)unsavedChanges=!window.PortalConfigMerge.equal(sanitizedSnapshot(configSnapshot()),sanitizedSnapshot(savedBase));return ok;}).finally(()=>{savesPending--;});
    return task;
  }

  async function syncFromServerIfUpdated(force = false) {
    if (conflictPending || unsavedChanges || savesPending || (!force && document.hidden)) return;
    const activeTag = document.activeElement?.tagName;
    const modalOpen = !document.getElementById('modalBackdrop').classList.contains('hidden');
    if (!force && (modalOpen || activeTag === 'INPUT' || activeTag === 'TEXTAREA')) return;
    try {
      const vRes = await fetch(`/api/config/version?_=${Date.now()}`, { cache: 'no-store' });
      if(!vRes.ok)return;
      const { updatedAt } = await vRes.json();
      if (force || (updatedAt && updatedAt > (config.updatedAt || 0))) {
        const cRes = await fetch(`/api/config?_=${Date.now()}`, { cache: 'no-store' });
        if(!cRes.ok || conflictPending || savesPending)return;
        const fresh = await cRes.json();
        if (!force && (fresh.updatedAt || 0) <= (config.updatedAt || 0)) return;
        savedBase=copyConfig(fresh);
        config=fresh;
        if(L10N.syncFromConfig(config.uiLocale)){location.reload();return;}
        ensurePages();
        document.getElementById('portalTitle').textContent = config.title || L10N.t('本地服务中心');
        await refreshBackground(false);
        setupBgRefreshTimer();
        renderPageSwitcher();
        window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
        renderGrid();
        checkAllStatuses();
      }
    } catch {}
  }

  function escapeMarkup(v){return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
  function safeColor(v){return typeof v==='string'&&(v==='transparent'||/^#[0-9a-f]{3,8}$/i.test(v))?v:'#3b82f6';}
  function safeImage(v){
    const x=String(v||'');
    if(/^\/uploads\/icons\/[A-Za-z0-9_.%\-]+$/.test(x)||/^data:image\/(png|jpeg|webp|gif|x-icon);base64,[A-Za-z0-9+/=]+$/i.test(x))return x;
    try{const u=new URL(resolveUrl(x));if(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password)return u.toString();}catch{}
    return '';
  }
  function openServiceUrl(v){
    try{const url=new URL(resolveUrl(v));if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error();window.open(url.toString(),'_blank','noopener');}
    catch{showSaveError(L10N.t('服务链接无效：仅支持 HTTP / HTTPS'));}
  }
  function renderIconContent(svc, isMini = false) {
    if (svc.iconType === 'url' || svc.iconType === 'upload') {
      return safeImage(svc.iconValue)?`<img src="${escapeMarkup(safeImage(svc.iconValue))}" alt="" loading="lazy" />`:PRESET_ICONS.globe;
    }
    if (svc.iconType === 'emoji') {
      return `<span class="emoji-glyph" style="${isMini ? 'font-size:10px;' : ''}">${escapeMarkup(svc.iconValue || '🔗')}</span>`;
    }
    return Object.prototype.hasOwnProperty.call(PRESET_ICONS,svc.iconValue)?PRESET_ICONS[svc.iconValue]:PRESET_ICONS.globe;
  }

  function applyBackgroundVisuals() {
    const bg = config.background || {};
    const blur = bg.blur ?? 6;
    const dim = bg.dim ?? 0.35;
    document.getElementById('bgLayerA').style.filter = `blur(${blur}px) scale(1.04)`;
    document.getElementById('bgLayerB').style.filter = `blur(${blur}px) scale(1.04)`;
    document.getElementById('bgOverlay').style.background = `rgba(8, 12, 22, ${dim})`;
  }

  function setLayerBackground(cssValue, isGradient = false) {
    const layerA = document.getElementById('bgLayerA');
    const layerB = document.getElementById('bgLayerB');
    const incoming = activeBgLayer === 'A' ? layerB : layerA;
    const outgoing = activeBgLayer === 'A' ? layerA : layerB;

    if (isGradient) {
      incoming.style.backgroundImage = cssValue;
    } else {
      incoming.style.backgroundImage = `url("${cssValue}")`;
    }
    incoming.classList.add('active');
    outgoing.classList.remove('active');
    activeBgLayer = activeBgLayer === 'A' ? 'B' : 'A';
  }

  async function refreshBackground(advance = false) {
    const bg = config.background;
    applyBackgroundVisuals();
    const captionEl = document.getElementById('bgCaption');
    const captionText = document.getElementById('bgCaptionText');

    if (bg.mode === 'bing') {
      if (bingImages.length === 0) {
        try {
          const res = await fetch('/api/bing');
          const data = await res.json();
          bingImages = data.images || [];
        } catch {}
      }
      if (bingImages.length > 0) {
        if (advance) {
          await syncFromServerIfUpdated(true);
          config.background.bingIndex = ((config.background.bingIndex || 0) + 1) % bingImages.length;
          saveConfig();
        }
        const img = bingImages[(config.background.bingIndex || 0) % bingImages.length];
        setLayerBackground(img.url, false);
        captionText.textContent = L10N.tpl`Bing 每日推荐 · ${img.title}${img.copyright ? ' — ' + img.copyright : ''}`;
        captionEl.classList.remove('hidden');
        return;
      }
    }

    if (bg.mode === 'custom' && bg.customImages && bg.customImages.length > 0) {
      if (advance) {
        await syncFromServerIfUpdated(true);
        config.background.customIndex = ((config.background.customIndex || 0) + 1) % config.background.customImages.length;
        saveConfig();
      }
      const url = config.background.customImages[(config.background.customIndex || 0) % config.background.customImages.length];
      setLayerBackground(url, false);
      captionText.textContent = L10N.tpl`自定义壁纸 (${(bg.customIndex % bg.customImages.length) + 1}/${bg.customImages.length})`;
      captionEl.classList.toggle('hidden', bg.customImages.length <= 1);
      return;
    }

    captionEl.classList.add('hidden');
    setLayerBackground(bg.gradient || GRADIENTS[0], true);
  }

  function setupBgRefreshTimer() {
    clearInterval(bgRefreshTimer);
    const mins = parseInt(config.background?.refreshMinutes || '0', 10);
    if (mins > 0) {
      bgRefreshTimer = setInterval(() => refreshBackground(true), mins * 60 * 1000);
    }
  }

  function launchWidgetItem(item) {
    if (item.widgetId === 'calculator') {
      window.PortalWidgets.openCalculator();
      return;
    }
    const cw = (config.widgets?.customWidgets || []).find((w) => w.id === item.widgetId);
    if (cw) {
      window.PortalWidgets.openCustomModal(cw, resolveUrl);
    } else {
      alert(L10N.t('未找到对应的自定义组件，请检查组件中心'));
    }
  }

  function createServiceElement(svc, folderId = null) {
    const el = document.createElement('div');
    el.className = 'grid-item';
    el.dataset.id = svc.id;
    const isWidget = svc.type === 'widget';
    const isMatch = !searchQuery ||
      svc.name.toLowerCase().includes(searchQuery) ||
      (svc.desc || '').toLowerCase().includes(searchQuery) ||
      (svc.url || '').toLowerCase().includes(searchQuery);
    if (!isMatch) el.classList.add('dimmed');

    const st = statusMap[svc.id];
    const dotClass = st === true ? 'online' : st === false ? 'offline' : '';

    el.innerHTML = L10N.tpl`
      <span class="edit-badge" title="编辑">✎</span>
      <div class="app-icon${svc.color === 'transparent' ? ' icon-no-background' : ''}" style="background:${safeColor(svc.color)}">
        ${isWidget || svc.monitor === false ? '' : `<span class="status-dot ${dotClass}" title="${st === true ? L10N.t('端口可达') : st === false ? L10N.t('端口未连通') : L10N.t('未检测或已过期')}"></span>`}
        ${renderIconContent(svc)}
      </div>
      <div class="app-label"></div>
    `;

    const label = el.querySelector('.app-label');
    label.textContent = svc.name;
    label.title = svc.name + (svc.desc ? ' - ' + svc.desc : '');
    el.querySelector('.edit-badge').addEventListener('click', (e) => {
      e.stopPropagation();
      openServiceModal(svc, folderId);
    });

    el.addEventListener('click', () => {
      if (editMode) {
        openServiceModal(svc, folderId);
        return;
      }
      if (isWidget) {
        launchWidgetItem(svc);
        return;
      }
      openServiceUrl(svc.url);
    });

    return el;
  }

  let closeFolderTimer = null;

  function closeFolderAnimated(cb) {
    const drawer = document.querySelector('.ios6-folder-drawer');
    if (!drawer) {
      openFolderId = null;
      if (cb) cb();
      return;
    }
    clearTimeout(closeFolderTimer);
    const isAbove = drawer.classList.contains('open-above');
    if (!isAbove) {
      drawer.style.height = `${drawer.offsetHeight}px`;
      drawer.offsetHeight; // force reflow before collapsing height
      drawer.style.height = '0px';
    }
    drawer.classList.add('is-closing');

    let finished = false;
    const finishClose = () => {
      if (finished) return;
      finished = true;
      clearTimeout(closeFolderTimer);
      if (drawer.isConnected) drawer.remove();
      openFolderId = null;
      if (cb) cb();
    };

    drawer.addEventListener('transitionend', (e) => {
      if (e.target === drawer && (e.propertyName === 'height' || e.propertyName === 'transform')) {
        finishClose();
      }
    }, { once: true });
    closeFolderTimer = setTimeout(finishClose, 440);
  }

  function createFolderElement(folder) {
    const el = document.createElement('div');
    el.className = 'grid-item';
    el.dataset.id = folder.id;
    const children = folder.items || [];
    const anyMatch = !searchQuery ||
      folder.name.toLowerCase().includes(searchQuery) ||
      children.some((c) => c.name.toLowerCase().includes(searchQuery));
    if (!anyMatch) el.classList.add('dimmed');

    const minis = children.slice(0, 9).map((c) =>
      `<div class="folder-mini-icon${c.color === 'transparent' ? ' icon-no-background' : ''}" style="background:${safeColor(c.color)}">${renderIconContent(c, true)}</div>`
    ).join('');

    el.innerHTML = L10N.tpl`
      <span class="edit-badge" title="编辑文件夹">✎</span>
      <div class="folder-icon">${minis}</div>
      <div class="app-label">${escapeMarkup(folder.name)}</div>
    `;

    el.querySelector('.edit-badge').addEventListener('click', (e) => {
      e.stopPropagation();
      openFolderModal(folder);
    });

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (openFolderId === folder.id) {
        closeFolderAnimated();
      } else if (openFolderId) {
        closeFolderAnimated(() => {
          openFolderId = folder.id;
          openFolderDrawer(folder.id, true);
        });
      } else {
        openFolderId = folder.id;
        openFolderDrawer(folder.id, true);
      }
    });

    return el;
  }

  function ensurePages() {
    config.widgets = config.widgets || {};
    const cardCustoms = (config.widgets.customWidgets || []).filter((c) => c.display !== 'modal').map((c) => c.id);
    const dataPlugins = (config.widgets.dataPlugins || []).map((p) => p.id);
    const baseEnabled = Array.from(new Set([...(config.widgets.enabled || []), ...cardCustoms, ...dataPlugins]));
    const baseLayout = Array.isArray(config.widgets.layout) ? JSON.parse(JSON.stringify(config.widgets.layout)) : [];

    if (!Array.isArray(config.pages) || config.pages.length === 0) {
      config.pages = [
        {
          id: 'page-1',
          name: L10N.t('主桌面'),
          items: Array.isArray(config.items) ? config.items : [],
          widgets: { enabled: baseEnabled, layout: baseLayout }
        },
        {
          id: 'page-2',
          name: L10N.t('场景 2'),
          items: [],
          widgets: { enabled: [], layout: [] }
        }
      ];
    } else {
      config.pages.forEach((p, idx) => {
        if (!Array.isArray(p.items)) p.items = [];
        if (!p.widgets || typeof p.widgets !== 'object') {
          p.widgets = idx === 0
            ? { enabled: [...baseEnabled], layout: JSON.parse(JSON.stringify(baseLayout)) }
            : { enabled: [], layout: [] };
        } else {
          if (!Array.isArray(p.widgets.enabled)) p.widgets.enabled = [];
          if (!Array.isArray(p.widgets.layout)) p.widgets.layout = [];
        }
      });
    }

    if (!currentPageId) {
      try { currentPageId = localStorage.getItem('portal_current_page_id') || ''; } catch {}
    }
    if (!currentPageId || !config.pages.some((p) => p.id === currentPageId)) {
      currentPageId = config.pages[0].id;
    }
    const active = config.pages.find((p) => p.id === currentPageId) || config.pages[0];
    config.items = active.items;
    config.widgets.enabled = active.widgets.enabled;
    config.widgets.layout = active.widgets.layout;
    config.widgets._perPage = true;
    window.PortalNotes.setPage(config, active.id);
    return active;
  }

  function closePagePopover() {
    const pop = document.getElementById('pagePopover');
    const btn = document.getElementById('btnPageSwitcher');
    if (pop) pop.classList.add('hidden');
    if (btn) btn.classList.remove('open');
  }

  function renderPageSwitcher() {
    const active = ensurePages();
    const label = document.getElementById('currentPageName');
    if (label) label.textContent = active.name;
    const pop = document.getElementById('pagePopover');
    if (!pop) return;
    pop.innerHTML = '';

    const hdr = document.createElement('div');
    hdr.className = 'page-popover-header';
    hdr.innerHTML = L10N.tpl`<span>切换页面 (${config.pages.length})</span><span>独立图标与组件</span>`;
    pop.appendChild(hdr);

    config.pages.forEach((p) => {
      const isAct = p.id === currentPageId;
      const wCount = (p.widgets?.enabled || []).filter((id) => id !== 'notes').length;
      const iCount = (p.items || []).length;
      const row = document.createElement('div');
      row.className = 'page-popover-item' + (isAct ? ' active' : '');
      row.innerHTML = L10N.tpl`
        <span style="width:14px; text-align:center; color:#38bdf8; font-weight:700;">${isAct ? '✓' : ''}</span>
        <span class="page-popover-name"></span>
        <span class="page-popover-meta">${wCount}组件 · ${iCount}图标</span>
        <span class="page-popover-act rename" title="重命名">✎</span>
        ${config.pages.length > 1 ? L10N.t('<span class="page-popover-act del" title="删除页面">×</span>') : ''}
      `;
      row.querySelector('.page-popover-name').textContent = p.name;
      row.onclick = async (e) => {
        e.stopPropagation();
        if (e.target.classList.contains('del')) {
          if (!confirm(L10N.tpl`确定删除页面「${p.name}」吗？`)) return;
          config.pages = config.pages.filter((x) => x.id !== p.id);
          if (currentPageId === p.id) currentPageId = config.pages[0].id;
          ensurePages();
          await saveConfig();
          renderPageSwitcher();
          window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
          renderGrid();
          return;
        }
        if (e.target.classList.contains('rename')) {
          const next = prompt(L10N.t('重命名页面：'), p.name);
          if (next && next.trim()) {
            p.name = next.trim();
            await saveConfig();
            renderPageSwitcher();
            renderPageTabs();
          }
          return;
        }
        closePagePopover();
        switchPage(p.id, true);
      };
      pop.appendChild(row);
    });

    const footer = document.createElement('div');
    footer.className = 'page-popover-footer';
    const addPageBtn = document.createElement('button');
    addPageBtn.type = 'button';
    addPageBtn.textContent = L10N.t('＋ 新建页面');
    addPageBtn.onclick = async (e) => {
      e.stopPropagation();
      const name = prompt(L10N.t('新页面名称：'), L10N.tpl`场景 ${config.pages.length + 1}`);
      if (!name || !name.trim()) return;
      const np = {
        id: `page-${Date.now()}`,
        name: name.trim(),
        items: [],
        widgets: { enabled: [], layout: [] }
      };
      config.pages.push(np);
      closePagePopover();
      switchPage(np.id, true);
      await saveConfig();
    };
    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.textContent = L10N.t('✎ 修改标题');
    titleBtn.onclick = async (e) => {
      e.stopPropagation();
      closePagePopover();
      const next = prompt(L10N.t('修改入口页面标题：'), config.title || L10N.t('本地服务中心'));
      if (next && next.trim()) {
        config.title = next.trim();
        document.getElementById('portalTitle').textContent = config.title;
        await saveConfig();
      }
    };
    footer.appendChild(addPageBtn);
    footer.appendChild(titleBtn);
    pop.appendChild(footer);
  }

  function switchPage(pageId, animate = true) {
    if (pageId === currentPageId) return;
    openFolderId = null;
    currentPageId = pageId;
    try { localStorage.setItem('portal_current_page_id', currentPageId); } catch {}
    ensurePages();
    renderPageSwitcher();
    window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
    renderGrid();
    checkAllStatuses();
    if (animate) {
      const grid = document.getElementById('servicesGrid');
      const wGrid = document.getElementById('widgetsContainer');
      [grid, wGrid].forEach((el) => {
        if (!el) return;
        el.classList.remove('page-switching');
        el.offsetHeight;
        el.classList.add('page-switching');
      });
    }
  }

  function renderPageTabs() {
    const bar = document.getElementById('pageTabsBar');
    const dots = document.getElementById('pageDots');
    if (!bar || !dots) return;
    ensurePages();
    renderPageSwitcher();
    bar.innerHTML = '';
    dots.innerHTML = '';

    config.pages.forEach((p) => {
      const isAct = p.id === currentPageId;
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'page-tab' + (isAct ? ' active' : '');
      tab.innerHTML = `<span>${escapeMarkup(p.name)}</span>${editMode ? L10N.t('<span class="page-tab-edit" title="重命名">✎</span>') : ''}${editMode && config.pages.length > 1 ? L10N.t('<span class="page-tab-edit page-tab-del" title="删除分页">×</span>') : ''}`;
      tab.onclick = (e) => {
        e.stopPropagation();
        if (e.target.classList.contains('page-tab-del')) {
          if (!confirm(L10N.tpl`确定删除分页「${p.name}」吗？`)) return;
          config.pages = config.pages.filter((x) => x.id !== p.id);
          if (currentPageId === p.id) currentPageId = config.pages[0].id;
          ensurePages();
          saveConfig();
          window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
          renderGrid();
          return;
        }
        if (e.target.classList.contains('page-tab-edit')) {
          const next = prompt(L10N.t('重命名分页：'), p.name);
          if (next && next.trim()) {
            p.name = next.trim();
            saveConfig();
            renderPageTabs();
          }
          return;
        }
        switchPage(p.id, true);
      };
      bar.appendChild(tab);

      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'page-dot' + (isAct ? ' active' : '');
      dot.title = p.name;
      dot.onclick = (e) => { e.stopPropagation(); switchPage(p.id, true); };
      dots.appendChild(dot);
    });

    if (editMode) {
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'page-tab';
      addBtn.textContent = L10N.t('＋ 分页');
      addBtn.onclick = async (e) => {
        e.stopPropagation();
        const name = prompt(L10N.t('新分页名称：'), L10N.tpl`场景 ${config.pages.length + 1}`);
        if (!name || !name.trim()) return;
        const np = { id: `page-${Date.now()}`, name: name.trim(), items: [], widgets: { enabled: [], layout: [] } };
        config.pages.push(np);
        switchPage(np.id, true);
        await saveConfig();
      };
      bar.appendChild(addBtn);
    }
    dots.classList.toggle('hidden', config.pages.length <= 1);
  }

  function renderGrid() {
    ensurePages();
    renderPageTabs();
    renderStatusSummary();
    const grid = document.getElementById('servicesGrid');
    grid.innerHTML = '';
    grid.classList.toggle('editing', editMode);

    const items = config.items || [];
    items.forEach((item) => {
      const node = item.type === 'folder' ? createFolderElement(item) : createServiceElement(item, null);
      if (editMode) {
        const startItemDrag = (sx, sy) => {
          const rect = node.getBoundingClientRect();
          const ox = sx - rect.left;
          const oy = sy - rect.top;
          let moved = false, clone = null, ghost = null, targetIdx = items.indexOf(item);
          const onMove = (cx, cy) => {
            if (!moved && Math.hypot(cx - sx, cy - sy) < 6) return;
            if (!moved) {
              moved = true;
              node.classList.add('is-dragging');
              clone = node.cloneNode(true);
              clone.style.cssText = `position:fixed; z-index:80; pointer-events:none; width:${rect.width}px; height:${rect.height}px; opacity:0.9; transform:scale(1.06);`;
              document.body.appendChild(clone);
              ghost = document.createElement('div');
              ghost.className = 'grid-snap-ghost';
              document.body.appendChild(ghost);
            }
            clone.style.left = `${cx - ox}px`;
            clone.style.top = `${cy - oy}px`;
            const peers = Array.from(grid.children).filter((c) => c.classList.contains('grid-item'));
            let best = node, bestDist = Infinity;
            peers.forEach((pe) => {
              const pr = pe.getBoundingClientRect();
              const d = Math.hypot(cx - (pr.left + pr.width / 2), cy - (pr.top + pr.height / 2));
              if (d < bestDist) { bestDist = d; best = pe; }
            });
            const sr = best.getBoundingClientRect();
            ghost.style.left = `${sr.left}px`;
            ghost.style.top = `${sr.top}px`;
            ghost.style.width = `${sr.width}px`;
            ghost.style.height = `${sr.height}px`;
            targetIdx = items.findIndex((x) => x.id === best.dataset.id);
          };
          const onEnd = async () => {
            window.removeEventListener('mousemove', mm);
            window.removeEventListener('mouseup', mu);
            window.removeEventListener('touchmove', tm);
            window.removeEventListener('touchend', tu);
            clone?.remove();
            ghost?.remove();
            node.classList.remove('is-dragging');
            if (!moved) return;
            const srcIdx = items.indexOf(item);
            if (srcIdx !== -1 && targetIdx !== -1 && srcIdx !== targetIdx) {
              const [m] = items.splice(srcIdx, 1);
              items.splice(targetIdx, 0, m);
              await saveConfig();
              renderGrid();
            }
          };
          const mm = (ev) => onMove(ev.clientX, ev.clientY);
          const mu = () => onEnd();
          const tm = (ev) => { if (ev.touches[0]) { ev.preventDefault(); onMove(ev.touches[0].clientX, ev.touches[0].clientY); } };
          const tu = () => onEnd();
          window.addEventListener('mousemove', mm);
          window.addEventListener('mouseup', mu);
          window.addEventListener('touchmove', tm, { passive: false });
          window.addEventListener('touchend', tu);
        };
        node.addEventListener('mousedown', (e) => {
          if (e.button !== 0 || e.target.closest('.edit-badge')) return;
          startItemDrag(e.clientX, e.clientY);
        });
        node.addEventListener('touchstart', (e) => {
          if (e.target.closest('.edit-badge')) return;
          if (e.touches[0]) startItemDrag(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });
      }
      grid.appendChild(node);
    });

    if (openFolderId) {
      openFolderDrawer(openFolderId, false);
    }
  }

  function openFolderDrawer(folderId, animateFolder = true) {
    const grid = document.getElementById('servicesGrid');
    const folder = (config.items || []).find((i) => i.type === 'folder' && i.id === folderId);
    const folderEl = grid.querySelector(`.grid-item[data-id="${folderId}"]`);
    const oldDrawer = grid.querySelector('.ios6-folder-drawer');
    if (oldDrawer) oldDrawer.remove();
    if (!folder || !folderEl) return;

    const allCards = Array.from(grid.children);
    const targetTop = folderEl.offsetTop;
    let lastInRowEl = folderEl;
    for (const card of allCards) {
      if (Math.abs(card.offsetTop - targetTop) < 10 && card.offsetLeft >= lastInRowEl.offsetLeft) {
        lastInRowEl = card;
      }
    }

    const drawer = document.createElement('div');
    drawer.className = 'ios6-folder-drawer';
    drawer.addEventListener('click', (e) => e.stopPropagation());

    drawer.innerHTML = L10N.tpl`
      <div class="ios6-drawer-notch"></div>
      <div class="ios6-drawer-header">
        <input type="text" class="ios6-folder-title" value="${escapeMarkup(folder.name)}" title="点击修改文件夹名称" />
        <button type="button" class="folder-add-icon-btn" title="添加应用到此文件夹" aria-label="添加应用到此文件夹">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
      </div>
      <div class="ios6-drawer-grid"></div>
    `;

    const titleInput = drawer.querySelector('.ios6-folder-title');
    titleInput.addEventListener('change', async () => {
      const v = titleInput.value.trim();
      if (v) {
        folder.name = v;
        await saveConfig();
        renderGrid();
      }
    });
    drawer.querySelector('.folder-add-icon-btn').onclick = () => openServiceModal(null, folder.id);

    const innerGrid = drawer.querySelector('.ios6-drawer-grid');
    if ((folder.items || []).length === 0) {
      innerGrid.innerHTML = L10N.t('<div style="grid-column:1/-1; color:rgba(255,255,255,0.55); font-size:13px;">文件夹为空，点击右上角 ＋ 添加应用</div>');
    } else {
      folder.items.forEach((sub) => innerGrid.appendChild(createServiceElement(sub, folder.id)));
    }

    const folderRect = folderEl.getBoundingClientRect();
    const spaceBelow = window.innerHeight - folderRect.bottom;
    const spaceAbove = folderRect.top;
    const itemCount = Math.max(1, (folder.items || []).length);
    const estCols = Math.max(2, Math.floor((grid.clientWidth + 14) / 118));
    const estRows = Math.ceil(itemCount / estCols);
    const estHeight = 96 + estRows * 116;
    const openAbove = spaceBelow < estHeight && spaceAbove > spaceBelow;

    if (openAbove) {
      drawer.classList.add('open-above');
      if (animateFolder) drawer.classList.add('is-entering');
      drawer.style.bottom = `${grid.offsetHeight - folderEl.offsetTop + 12}px`;
      grid.appendChild(drawer);

      const drawerRect = drawer.getBoundingClientRect();
      const notchLeft = (folderRect.left + folderRect.width / 2) - drawerRect.left;
      drawer.querySelector('.ios6-drawer-notch').style.left = `${notchLeft}px`;

      if (animateFolder) {
        drawer.offsetHeight; // force reflow
        requestAnimationFrame(() => drawer.classList.remove('is-entering'));
      }
      return;
    }

    if (animateFolder) {
      drawer.style.position = 'fixed';
      drawer.style.top = '-9999px';
      drawer.style.left = '0';
      drawer.style.width = `${grid.clientWidth}px`;
      drawer.style.visibility = 'hidden';
    }
    lastInRowEl.insertAdjacentElement('afterend', drawer);

    const updatedFolderRect = folderEl.getBoundingClientRect();
    const gridRect = grid.getBoundingClientRect();
    const notchLeft = (updatedFolderRect.left + updatedFolderRect.width / 2) - gridRect.left;
    drawer.querySelector('.ios6-drawer-notch').style.left = `${notchLeft}px`;

    if (animateFolder) {
      const fullHeight = drawer.offsetHeight;
      drawer.style.position = '';
      drawer.style.top = '';
      drawer.style.left = '';
      drawer.style.width = '';
      drawer.style.visibility = '';

      drawer.style.transition = 'none';
      drawer.classList.add('is-entering');
      drawer.style.height = '0px';
      drawer.offsetHeight; // force reflow
      drawer.style.transition = '';

      requestAnimationFrame(() => {
        drawer.classList.remove('is-entering');
        drawer.style.height = `${fullHeight}px`;
        setTimeout(() => {
          if (drawer.isConnected && !drawer.classList.contains('is-closing')) {
            drawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }, 220);
        setTimeout(() => {
          if (drawer.isConnected && !drawer.classList.contains('is-closing')) {
            drawer.style.height = '';
          }
        }, 450);
      });
    }
  }

  function monitoredServices() {
    const targets=[];
    const walk=items=>{for(const item of items||[]){
      if(item.type==='folder')walk(item.items);
      else if(item.type!=='widget'&&item.monitor!==false&&item.id&&item.url)targets.push({id:item.id,url:item.url,label:item.name});
    }};
    walk(config?.items);return targets;
  }

  function renderStatusSummary(){
    const host=document.getElementById('portalStatusSummary');if(!host||!config)return;
    const module=window.PortalModules.state(config.modules,'service-status');
    const targets=monitoredServices(),now=Date.now(),ttl=(module.settings.staleAfterSec||120)*1000;
    statusMap=Object.create(null);
    for(const target of targets){
      const sample=statusSamples.get(target.id);
      if(sample&&sample.url===target.url&&now-sample.checkedAt<=ttl)statusMap[target.id]=sample.ok;
    }
    host.hidden=!module.enabled;
    if(module.enabled)window.PortalModules.renderStatus(host,window.PortalModules.summarize(targets,statusSamples,module.settings,now));
    else host.replaceChildren();
  }

  async function checkAllStatuses(){
    const seq=++statusRequestSeq;
    const targets=monitoredServices().slice(0,200);
    if(!targets.length){renderStatusSummary();return;}
    try{
      const res=await fetch('/api/check-status',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({targets:targets.map(({id,url})=>({id,url}))})});
      if(!res.ok)throw Error();
      const data=await res.json();
      if(seq!==statusRequestSeq)return;
      const current=new Map(monitoredServices().map(t=>[t.id,t.url]));
      for(const t of targets){
        const val=data.results?.[t.id],time=data.timestamps?.[t.id];
        if(current.get(t.id)===t.url&&typeof val==='boolean'&&Number.isFinite(time)){
          // Time represents the server's completed probe; client clock offset cannot affect freshness.
          statusSamples.set(t.id,{url:t.url,ok:val,checkedAt:Date.now()});
        }
      }
      // Bound local cache and discard old addresses when pages/config change.
      if(statusSamples.size>1000)for(const id of statusSamples.keys()){if(!current.has(id))statusSamples.delete(id);if(statusSamples.size<=500)break;}
      renderGrid();
    }catch{if(seq===statusRequestSeq)renderGrid();}
  }

  // Modal helpers
  function showModal(id) {
    document.getElementById('modalBackdrop').classList.remove('hidden');
    document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
    document.getElementById(id).classList.remove('hidden');
  }

  function closeModals() {
    document.getElementById('modalBackdrop').classList.add('hidden');
    document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
  }

  function setIconTab(type) {
    selectedIconType = type;
    document.querySelectorAll('#iconTypeTabs .pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.icontype === type);
    });
    document.getElementById('iconPresetPanel').classList.toggle('hidden', type !== 'preset');
    document.getElementById('iconEmojiPanel').classList.toggle('hidden', type !== 'emoji');
    document.getElementById('iconUrlPanel').classList.toggle('hidden', type !== 'url');
    document.getElementById('iconUploadPanel').classList.toggle('hidden', type !== 'upload');
  }

  let editingWidgetId = '';
  let serviceIconColor = '#3b82f6';

  function setServiceIconColor(color) {
    serviceIconColor = color === 'transparent' || /^#[0-9a-f]{6}$/i.test(color || '') ? color.toLowerCase() : '#3b82f6';
    const input = document.getElementById('svcColor');
    if (serviceIconColor !== 'transparent') input.value = serviceIconColor;
    document.querySelectorAll('#colorSwatches .swatch').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.color === serviceIconColor));
    });
  }

  function openServiceModal(svc = null, folderId = null) {
    const isWidget = svc?.type === 'widget';
    editingWidgetId = isWidget ? (svc.widgetId || '') : '';
    document.getElementById('serviceModalTitle').textContent = svc ? (isWidget ? L10N.t('编辑组件图标') : L10N.t('编辑本地服务')) : L10N.t('添加本地服务');
    document.getElementById('svcId').value = svc ? svc.id : '';
    document.getElementById('svcFolderId').value = folderId || '';
    document.getElementById('svcName').value = svc ? svc.name : '';
    const urlInput = document.getElementById('svcUrl');
    urlInput.value = svc ? (svc.url || '') : 'http://{host}:';
    urlInput.required = !isWidget;
    urlInput.closest('.form-row').classList.toggle('hidden', isWidget);
    document.getElementById('svcMonitor').checked=Boolean(svc&&svc.monitor!==false&&!isWidget);
    document.getElementById('svcMonitorRow').classList.toggle('hidden',isWidget);
    document.getElementById('svcDesc').value = svc ? (svc.desc || '') : '';
    setServiceIconColor(svc?.color || '#3b82f6');
    document.getElementById('btnDeleteService').classList.toggle('hidden', !svc);

    const targetSel = document.getElementById('svcTargetFolder');
    targetSel.innerHTML = L10N.t('<option value="">主桌面</option>');
    (config.items || []).filter((i) => i.type === 'folder').forEach((f) => {
      const opt = document.createElement('option');
      opt.value = f.id;
      opt.textContent = `📁 ${f.name}`;
      targetSel.appendChild(opt);
    });
    targetSel.value = folderId || '';

    const iType = svc ? (svc.iconType || 'preset') : 'preset';
    setIconTab(iType);
    selectedPresetIcon = (iType === 'preset' && svc?.iconValue) ? svc.iconValue : 'globe';
    document.querySelectorAll('.preset-icon-btn').forEach((b) => {
      b.classList.toggle('selected', b.dataset.icon === selectedPresetIcon);
    });
    document.getElementById('svcEmojiInput').value = iType === 'emoji' ? (svc?.iconValue || '') : '';
    document.getElementById('svcIconUrl').value = iType === 'url' ? (svc?.iconValue || '') : '';
    uploadedIconUrl = iType === 'upload' ? (svc?.iconValue || '') : '';
    document.getElementById('svcIconUploadPreview').innerHTML = uploadedIconUrl
      ? `<img src="${uploadedIconUrl}" style="width:48px;height:48px;border-radius:10px;margin-top:8px;" />`
      : '';

    showModal('serviceModal');
  }

  function openFolderModal(folder = null) {
    document.getElementById('folderModalTitle').textContent = folder ? L10N.t('编辑文件夹') : L10N.t('新建文件夹');
    document.getElementById('fldId').value = folder ? folder.id : '';
    document.getElementById('fldName').value = folder ? folder.name : '';
    document.getElementById('btnDeleteFolder').classList.toggle('hidden', !folder);
    showModal('folderModal');
  }

  function renderBgModal() {
    const bg = config.background;
    document.querySelectorAll('#bgModeTabs .pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.bgmode === bg.mode);
    });
    document.getElementById('bgBingInfo').classList.toggle('hidden', bg.mode !== 'bing');
    document.getElementById('bgCustomInfo').classList.toggle('hidden', bg.mode !== 'custom');
    document.getElementById('bgGradientInfo').classList.toggle('hidden', bg.mode !== 'gradient');

    document.getElementById('bgRefreshSelect').value = String(bg.refreshMinutes ?? 30);
    document.getElementById('bgBlurRange').value = String(bg.blur ?? 6);
    document.getElementById('bgBlurVal').textContent = String(bg.blur ?? 6);
    document.getElementById('bgDimRange').value = String(Math.round((bg.dim ?? 0.35) * 100));
    document.getElementById('bgDimVal').textContent = String(Math.round((bg.dim ?? 0.35) * 100));

    const bingGal = document.getElementById('bingGallery');
    bingGal.innerHTML = '';
    bingImages.forEach((img, idx) => {
      const t = document.createElement('div');
      t.className = 'bg-thumb' + ((bg.bingIndex || 0) === idx ? ' selected' : '');
      t.style.backgroundImage = `url("${img.url}")`;
      t.title = img.title;
      t.onclick = async () => {
        bg.bingIndex = idx;
        await saveConfig();
        refreshBackground(false);
        renderBgModal();
      };
      bingGal.appendChild(t);
    });

    const customGal = document.getElementById('customBgGallery');
    customGal.innerHTML = '';
    (bg.customImages || []).forEach((url, idx) => {
      const t = document.createElement('div');
      t.className = 'bg-thumb' + ((bg.customIndex || 0) === idx ? ' selected' : '');
      t.style.backgroundImage = `url("${url}")`;
      t.onclick = async () => {
        bg.customIndex = idx;
        await saveConfig();
        refreshBackground(false);
        renderBgModal();
      };
      customGal.appendChild(t);
    });

    const gradGal = document.getElementById('gradientGallery');
    gradGal.innerHTML = '';
    GRADIENTS.forEach((g) => {
      const t = document.createElement('div');
      t.className = 'bg-thumb' + (bg.gradient === g ? ' selected' : '');
      t.style.backgroundImage = g;
      t.onclick = async () => {
        bg.gradient = g;
        await saveConfig();
        refreshBackground(false);
        renderBgModal();
      };
      gradGal.appendChild(t);
    });
  }

  function hasWidgetIcon(widgetId) {
    return (config.items || []).some((it) =>
      (it.type === 'widget' && it.widgetId === widgetId) ||
      (it.type === 'folder' && (it.items || []).some((sub) => sub.type === 'widget' && sub.widgetId === widgetId))
    );
  }

  function addWidgetIconToGrid(widgetId, name, iconValue = 'layers', color = '#f59e0b') {
    if (hasWidgetIcon(widgetId)) return;
    config.items.push({
      id: `widget-${widgetId}`,
      type: 'widget',
      widgetId,
      name,
      iconType: 'preset',
      iconValue,
      color,
      desc: L10N.t('桌面组件图标')
    });
  }

  function renderWidgetsModal() {
    const list = document.getElementById('builtinWidgetsList');
    list.innerHTML = '';
    const enabled = config.widgets?.enabled || [];
    window.PortalWidgets.BUILTIN_WIDGETS.forEach((w) => {
      const on = enabled.includes(w.id);
      const row = document.createElement('div');
      row.className = 'widget-store-item';
      row.innerHTML = `
        <div>
          <div style="font-size:14px; font-weight:600;">${w.name}</div>
          <div style="font-size:12px; color:var(--text-muted);">${w.desc}</div>
        </div>
        <button type="button" class="btn ${on ? 'btn-primary' : 'glass-btn'}">${on ? L10N.t('已启用') : L10N.t('启用')}</button>
      `;
      row.querySelector('button').onclick = async () => {
        if (on) {
          config.widgets.enabled = enabled.filter((id) => id !== w.id);
        } else {
          config.widgets.enabled.push(w.id);
        }
        await saveConfig();
        window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
        renderWidgetsModal();
      };
      list.appendChild(row);
    });

    // Stack / Layout management inside Widget Center
    const layout = window.PortalWidgets.ensureWidgetLayout(config);
    if (layout.length > 0) {
      const stackHeader = document.createElement('h3');
      stackHeader.className = 'sub-heading';
      stackHeader.style.marginTop = '14px';
      stackHeader.textContent = L10N.t('桌面小组件布局与叠放 (同尺寸可叠放 · 最大 4×4)');
      list.appendChild(stackHeader);

      layout.forEach((slot) => {
        const names = slot.items.map((id) => window.PortalWidgets.getWidgetMeta(id, config)?.name || id);
        const sameSizePeers = layout.filter((other) => other.id !== slot.id && other.size === slot.size);
        const sizeLbl = String(slot.size || '1x1').replace('x', '×');
        const row = document.createElement('div');
        row.className = 'widget-store-item';
        row.innerHTML = L10N.tpl`
          <div>
            <div style="font-size:13.5px; font-weight:600;">${slot.items.length > 1 ? L10N.t('📚 叠放: ') : ''}${escapeMarkup(names.join(' / '))}</div>
            <div style="font-size:11.5px; color:var(--text-muted);">尺寸 ${escapeMarkup(sizeLbl)}${slot.items.length > 1 ? L10N.tpl` · 共 ${slot.items.length} 个，上下滑动切换` : ''}</div>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${sameSizePeers.length > 0 ? L10N.tpl`<select class="stack-merge-sel" style="background:rgba(15,23,42,0.8); color:#fff; border:1px solid rgba(255,255,255,0.2); border-radius:8px; padding:4px 6px; font-size:12px;"><option value="">叠放到...</option>${sameSizePeers.map((p) => `<option value="${escapeMarkup(p.id)}">${escapeMarkup(p.items.map((id) => window.PortalWidgets.getWidgetMeta(id, config)?.name || id).join(' / '))}</option>`).join('')}</select>` : ''}
            ${slot.items.length > 1 ? L10N.t('<button type="button" class="btn glass-btn btn-unstack" style="padding:5px 10px; font-size:12px;">拆分</button>') : ''}
          </div>
        `;
        const sel = row.querySelector('.stack-merge-sel');
        if (sel) {
          sel.onchange = async () => {
            const targetId = sel.value;
            if (!targetId) return;
            const target = layout.find((s) => s.id === targetId);
            if (target) {
              target.items.push(...slot.items);
              config.widgets.layout = layout.filter((s) => s.id !== slot.id);
              await saveConfig();
              window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
              renderWidgetsModal();
            }
          };
        }
        const unstackBtn = row.querySelector('.btn-unstack');
        if (unstackBtn) {
          unstackBtn.onclick = async () => {
            const idx = layout.findIndex((s) => s.id === slot.id);
            const splitSlots = slot.items.map((id) => ({
              id: `slot-${Date.now()}-${id}`,
              size: slot.size,
              items: [id],
              activeIndex: 0
            }));
            layout.splice(idx, 1, ...splitSlots);
            await saveConfig();
            window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
            renderWidgetsModal();
          };
        }
        list.appendChild(row);
      });
    }

    // Data Plugins list (Charts & Reports)
    const dpList = document.getElementById('dataPluginsList');
    if (dpList) {
      dpList.innerHTML = '';
      (config.widgets?.dataPlugins || []).forEach((dp) => {
        const onPage = enabled.includes(dp.id);
        const row = document.createElement('div');
        row.className = 'widget-store-item';
        const sizeTxt = String(dp.size || '2x2').replace('x', '×');
        row.innerHTML = L10N.tpl`
          <div style="min-width:0; flex:1;">
            <div style="font-size:13.5px; font-weight:600;">${dp.type === 'report' ? '📋' : '📊'} ${escapeMarkup(dp.title)} <span class="dp-badge">${escapeMarkup(sizeTxt)}</span></div>
            <div style="font-size:11.5px; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">内网: ${escapeMarkup(dp.url)}${dp.fallbackUrl ? L10N.t(' · 外网: ')+escapeMarkup(dp.fallbackUrl) : ''} · ${Number(dp.refreshSec) > 0 ? L10N.tpl`每 ${dp.refreshSec}s` : L10N.t('手动')}</div>
          </div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn ${onPage ? 'btn-primary' : 'glass-btn'} btn-toggle-dp" style="padding:5px 10px; font-size:12px;">${onPage ? L10N.t('当前页已启用') : L10N.t('加入当前页')}</button>
            <button type="button" class="btn glass-btn btn-ai-dp" style="padding:5px 10px;font-size:12px;">${dp.allowAI===true?L10N.t('AI 已授权'):L10N.t('AI 未授权')}</button>
            ${dp.fallbackUrl&&dp.authHeaderConfigured?'<button type="button" class="btn glass-btn btn-fallback-auth" style="padding:5px 10px;font-size:12px;">'+(dp.allowFallbackAuth===true?L10N.t('备用认证已启用'):L10N.t('备用认证关闭'))+'</button>':''}
            <button type="button" class="btn btn-danger btn-del-dp" style="padding:5px 10px; font-size:12px;">删除</button>
          </div>
        `;
        row.querySelector('.btn-toggle-dp').onclick = async () => {
          if (onPage) {
            config.widgets.enabled = enabled.filter((id) => id !== dp.id);
          } else {
            config.widgets.enabled.push(dp.id);
          }
          await saveConfig();
          renderPageSwitcher();
          window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
          renderWidgetsModal();
        };
        row.querySelector('.btn-ai-dp').onclick=async()=>{dp.allowAI=dp.allowAI!==true;if(await saveConfig())renderWidgetsModal();};
        const fallbackBtn=row.querySelector('.btn-fallback-auth');if(fallbackBtn)fallbackBtn.onclick=async()=>{const enabled=dp.allowFallbackAuth===true;if(!enabled&&!confirm(L10N.t('确认允许把认证头同时发给备用接口？请核对该接口地址。')))return;dp.allowFallbackAuth=!enabled;if(await saveConfig())renderWidgetsModal();};
        row.querySelector('.btn-del-dp').onclick = async () => {
          if(!confirm(L10N.t('确定删除该数据插件？所有页面中的组件也将移除。')))return;
          config.widgets.dataPlugins = (config.widgets.dataPlugins || []).filter((x) => x.id !== dp.id);
          (config.pages || []).forEach((p) => {
            if (p.widgets) {
              p.widgets.enabled = (p.widgets.enabled || []).filter((id) => id !== dp.id);
              p.widgets.layout = (p.widgets.layout || []).filter((s) => !(s.items || []).includes(dp.id));
            }
          });
          ensurePages();
          await saveConfig();
          renderPageSwitcher();
          window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
          renderWidgetsModal();
        };
        dpList.appendChild(row);
      });
    }

    // Calculator desktop icon toggle
    const hasCalc = hasWidgetIcon('calculator');
    const calcRow = document.createElement('div');
    calcRow.className = 'widget-store-item';
    calcRow.innerHTML = L10N.tpl`
      <div>
        <div style="font-size:14px; font-weight:600;">🧮 计算器（桌面图标）</div>
        <div style="font-size:12px; color:var(--text-muted);">在主桌面显示计算器图标，点击直接打开</div>
      </div>
      <button type="button" class="btn ${hasCalc ? 'btn-primary' : 'glass-btn'}">${hasCalc ? L10N.t('已在桌面') : L10N.t('加到桌面')}</button>
    `;
    calcRow.querySelector('button').onclick = async () => {
      if (!hasCalc) {
        addWidgetIconToGrid('calculator', L10N.t('计算器'), 'calculator', '#f59e0b');
        await saveConfig();
        renderGrid();
        renderWidgetsModal();
      }
    };
    list.appendChild(calcRow);

    const cwList = document.getElementById('customWidgetsList');
    cwList.innerHTML = '';
    (config.widgets?.customWidgets || []).forEach((cw) => {
      const onDesktop = cw.display === 'modal' && hasWidgetIcon(cw.id);
      const onCardPage = cw.display !== 'modal' && enabled.includes(cw.id);
      const row = document.createElement('div');
      row.className = 'widget-store-item';
      row.innerHTML = L10N.tpl`
        <div>
          <div style="font-size:14px; font-weight:600;">🧩 ${escapeMarkup(cw.title)}</div>
          <div style="font-size:12px; color:var(--text-muted);">${cw.kind === 'iframe' ? L10N.t('Iframe 网页') : L10N.t('HTML/JS 代码')} · ${cw.display === 'modal' ? L10N.t('弹窗图标') : L10N.t('桌面卡片')}</div>
        </div>
        <div style="display:flex; gap:6px;">
          ${cw.display === 'modal' && !onDesktop ? L10N.t('<button type="button" class="btn glass-btn btn-pin-cw" style="padding:5px 10px; font-size:12px;">加到桌面</button>') : ''}
          ${cw.display !== 'modal' ? `<button type="button" class="btn ${onCardPage ? 'btn-primary' : 'glass-btn'} btn-toggle-cw" style="padding:5px 10px; font-size:12px;">${onCardPage ? L10N.t('当前页已启用') : L10N.t('加入当前页')}</button>` : ''}
          <button type="button" class="btn btn-danger btn-del-cw" style="padding:5px 10px; font-size:12px;">删除</button>
        </div>
      `;
      const pinBtn = row.querySelector('.btn-pin-cw');
      if (pinBtn) {
        pinBtn.onclick = async () => {
          addWidgetIconToGrid(cw.id, cw.title, 'layers', '#6366f1');
          await saveConfig();
          renderGrid();
          renderWidgetsModal();
        };
      }
      const toggleCwBtn = row.querySelector('.btn-toggle-cw');
      if (toggleCwBtn) {
        toggleCwBtn.onclick = async () => {
          if (onCardPage) {
            config.widgets.enabled = enabled.filter((id) => id !== cw.id);
          } else {
            config.widgets.enabled.push(cw.id);
          }
          await saveConfig();
          renderPageSwitcher();
          window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
          renderWidgetsModal();
        };
      }
      row.querySelector('.btn-del-cw').onclick = async () => {
        config.widgets.customWidgets = config.widgets.customWidgets.filter((x) => x.id !== cw.id);
        (config.pages || []).forEach((p) => {
          if (p.widgets) {
            p.widgets.enabled = (p.widgets.enabled || []).filter((id) => id !== cw.id);
            p.widgets.layout = (p.widgets.layout || []).filter((s) => !(s.items || []).includes(cw.id));
          }
          if (Array.isArray(p.items)) {
            p.items = p.items.filter((x) => x.widgetId !== cw.id);
            p.items.forEach((x) => {
              if (x.type === 'folder' && Array.isArray(x.items)) {
                x.items = x.items.filter((sub) => sub.widgetId !== cw.id);
              }
            });
          }
        });
        ensurePages();
        await saveConfig();
        renderPageSwitcher();
        window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
        renderGrid();
        renderWidgetsModal();
      };
      cwList.appendChild(row);
    });
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  async function init() {
    const res = await fetch(`/api/config?_=${Date.now()}`, { cache: 'no-store' });
    if(!res.ok){
      let detail='';try{detail=(await res.json()).error||'';}catch{}
      showSaveError(detail||L10N.t('无法读取配置，已停止初始化'));return;
    }
    config=await res.json();
    config.updatedAt=Number(config.updatedAt||0);
    savedBase=copyConfig(config);
    if(L10N.syncFromConfig(config.uiLocale)){location.reload();return;}

    document.getElementById('portalTitle').textContent = config.title || L10N.t('本地服务中心');
    document.getElementById('hostBadge').textContent = window.location.hostname;
    document.getElementById('searchEngine').value = config.searchEngine || 'bing';

    // Populate preset icon grid & color swatches
    const presetGrid = document.getElementById('presetIconGrid');
    Object.entries(PRESET_ICONS).forEach(([key, svg]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-icon-btn';
      btn.dataset.icon = key;
      btn.innerHTML = svg;
      btn.onclick = () => {
        selectedPresetIcon = key;
        document.querySelectorAll('.preset-icon-btn').forEach((b) => b.classList.toggle('selected', b.dataset.icon === key));
      };
      presetGrid.appendChild(btn);
    });

    const swatchBox = document.getElementById('colorSwatches');
    COLOR_SWATCHES.forEach((c) => {
      const s = document.createElement('button');
      s.type = 'button';
      s.className = 'swatch';
      s.dataset.color = c;
      s.title = c === 'transparent' ? L10N.t('透明（无底色）') : c;
      s.setAttribute('aria-label', s.title);
      if (c === 'transparent') s.classList.add('swatch-transparent');
      else s.style.backgroundColor = c;
      s.onclick = () => setServiceIconColor(c === 'transparent' && serviceIconColor === c
        ? document.getElementById('svcColor').value : c);
      swatchBox.appendChild(s);
    });

    document.getElementById('svcColor').addEventListener('input', (event) => setServiceIconColor(event.target.value));
    setServiceIconColor('#3b82f6');

    // Top bar bindings (click title or switcher pill to open page switcher)
    const togglePagePopover = (e) => {
      e.stopPropagation();
      const pop = document.getElementById('pagePopover');
      const btn = document.getElementById('btnPageSwitcher');
      if (!pop || !btn) return;
      const willOpen = pop.classList.contains('hidden');
      if (willOpen) renderPageSwitcher();
      pop.classList.toggle('hidden', !willOpen);
      btn.classList.toggle('open', willOpen);
    };
    document.getElementById('portalTitle').onclick = togglePagePopover;
    document.getElementById('btnPageSwitcher').onclick = togglePagePopover;
    document.addEventListener('click', (e) => {
      const pop = document.getElementById('pagePopover');
      const brand = document.querySelector('.brand');
      if (pop && !pop.classList.contains('hidden') && brand && !brand.contains(e.target)) {
        closePagePopover();
      }
    });

    function openAiSettingsModal() {
      const ai = config.ai || {};
      document.getElementById('hubAiUrl').value = ai.url || '';
      document.getElementById('hubAiMode').value = ai.mode || 'openai';
      document.getElementById('hubAiModel').value = ai.model || 'gpt-4o-mini';
      document.getElementById('hubAiKey').value='';
      document.getElementById('hubAiKey').placeholder=ai.apiKeyConfigured?L10N.t('已配置；留空保留'):L10N.t('未配置（可留空）');
      document.getElementById('hubAiClearKey').checked=false;
      document.getElementById('hubAiTemperature').value=ai.temperature??'';
      document.getElementById('hubAiMaxTokens').value=ai.maxOutputTokens??'';
      document.getElementById('hubAiTokenParameter').value=ai.tokenParameter||'max_completion_tokens';
      document.getElementById('hubAiTestStatus').textContent='';document.getElementById('hubAiModelList').replaceChildren();
      showModal('aiConfigModal');
    }

    function setEditMode(active) {
      editMode = active;
      editBtn.classList.toggle('active', editMode);
      settingsHubBtn.classList.toggle('active', editMode);
      document.getElementById('hubEditTitle').textContent = editMode ? L10N.t('退出编辑模式') : L10N.t('编辑模式');
      document.getElementById('hubEditSub').textContent = editMode ? L10N.t('当前已开启，单击空白处可退出') : L10N.t('开启后可调整大小、拖动对齐或删除');
      document.getElementById('servicesGrid').classList.toggle('editing', editMode);
      window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
      renderPageTabs();
    }

    document.getElementById('btnAiAssistant').onclick = () => {
      window.PortalAI.toggle({
        getConfig: () => config,
        getActivePageId: () => currentPageId,
        getStatusMap: () => Object.fromEntries([...statusSamples].map(([id,s])=>[id,s.ok])),
        snapshotConfig: configSnapshot,
        commitAIConfig,
        getBingImages: () => bingImages,
        getSearchQuery: () => searchQuery,
        getEditMode: () => editMode,
        switchPage,
        saveConfig,
        renderGrid,
        resolveUrl,
        checkStatuses: checkAllStatuses,
        openAiSettings: openAiSettingsModal
      });
    };
    const lang=document.getElementById('portalLanguage'),langSave=document.getElementById('portalLanguageSave');
    lang.value=L10N.locale();
    langSave.onclick=async()=>{
      const next=L10N.normalize(lang.value),old=config.uiLocale;
      if(next===L10N.locale())return;
      langSave.disabled=true;config.uiLocale=next;
      if(await saveConfig()){L10N.remember(next);location.reload();}
      else{if(old===undefined)delete config.uiLocale;else config.uiLocale=old;lang.value=L10N.locale();langSave.disabled=false;}
    };
    document.getElementById('btnSettingsHub').onclick = () => showModal('settingsHubModal');
    document.getElementById('btnAddService').onclick = () => openServiceModal(null, null);
    document.getElementById('btnAddFolder').onclick = () => openFolderModal(null);
    document.getElementById('btnBgSettings').onclick = () => { renderBgModal(); showModal('bgModal'); };
    document.getElementById('btnAiSettings').onclick = () => openAiSettingsModal();
    document.getElementById('btnLockSettings').onclick = () => showModal('lockSettingsModal');
    document.getElementById('btnLockNow').onclick = () => window.PortalAuth.lockNow();
    document.getElementById('btnLockQuick').onclick = () => window.PortalAuth.lockNow();
    document.getElementById('lockSettingsForm').onsubmit = async (e) => {
      e.preventDefault();
      const currentPin = document.getElementById('oldPinInput').value.trim();
      const pin = document.getElementById('newPinInput').value.trim();
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPin, pin })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        alert(data.error || L10N.t('修改失败'));
        return;
      }
      document.getElementById('lockSettingsForm').reset();
      closeModals();
      alert(L10N.t('锁屏密码已更新'));
    };
    document.getElementById('btnWidgets').onclick = () => { renderWidgetsModal(); showModal('widgetsModal'); };
    let moduleDraft=[];
    document.getElementById('btnOptionalModules').onclick=()=>{
      moduleDraft=copyConfig(config.modules||[]);
      const host=document.getElementById('moduleOptions'),error=document.getElementById('moduleError');
      const onEdit=(id,patch)=>{
        try{moduleDraft=window.PortalModules.update(moduleDraft,id,patch);error.textContent='';}
        catch(e){error.textContent=e.message;window.PortalModules.renderSettings(host,moduleDraft,onEdit);}
      };
      error.textContent='';window.PortalModules.renderSettings(host,moduleDraft,onEdit);showModal('modulesModal');
    };
    document.getElementById('modulesForm').onsubmit=async e=>{
      e.preventDefault();
      if(document.getElementById('moduleError').textContent)return;
      config.modules=moduleDraft;
      if(await saveConfig()){closeModals();window.PortalWidgets.renderWidgets(config,saveConfig,resolveUrl,editMode);renderGrid();checkAllStatuses();}
    };
    document.getElementById('btnNextBg').onclick = () => refreshBackground(true);

    document.getElementById('hubAiModels').onclick=async()=>{
      const btn=document.getElementById('hubAiModels'),status=document.getElementById('hubAiTestStatus'),list=document.getElementById('hubAiModelList');btn.disabled=true;status.textContent=L10N.t('正在获取模型…');
      try{const r=await fetch('/api/ai/models',{cache:'no-store'}),j=await r.json();if(!r.ok)throw Error(j.error||L10N.t('模型列表获取失败'));list.replaceChildren();for(const name of j.models||[]){const option=document.createElement('option');option.value=name;list.append(option);}status.textContent=L10N.t('已获取 ')+list.children.length+L10N.t(' 个模型，可在模型名称框选择');document.getElementById('hubAiModel').focus();}catch(e){status.textContent=e.message;}finally{btn.disabled=false;}
    };
    document.getElementById('hubAiTest').onclick=async()=>{
      const btn=document.getElementById('hubAiTest'),status=document.getElementById('hubAiTestStatus');btn.disabled=true;status.textContent=L10N.t('正在测试…');
      try{const r=await fetch('/api/ai/test',{method:'POST',cache:'no-store'}),j=await r.json();status.textContent=r.ok&&j.ok?L10N.t('连接成功 · ')+j.elapsedMs+' ms':(j.error||L10N.t('连接失败'));}catch{status.textContent=L10N.t('连接失败，请检查网络');}finally{btn.disabled=false;}
    };
    document.getElementById('aiConfigForm').onsubmit = async (e) => {
      e.preventDefault();
      const key=document.getElementById('hubAiKey').value.trim();
      config.ai={...(config.ai||{}),url:document.getElementById('hubAiUrl').value.trim(),
        mode:document.getElementById('hubAiMode').value,model:document.getElementById('hubAiModel').value.trim()||'gpt-4o-mini'};
      if(key)config.ai.apiKey=key;else delete config.ai.apiKey;
      config.ai.clearApiKey=document.getElementById('hubAiClearKey').checked;
      const temperature=document.getElementById('hubAiTemperature').value,tokens=document.getElementById('hubAiMaxTokens').value;
      if(temperature==='')delete config.ai.temperature;else config.ai.temperature=Number(temperature);
      if(tokens==='')delete config.ai.maxOutputTokens;else config.ai.maxOutputTokens=Number(tokens);
      config.ai.tokenParameter=document.getElementById('hubAiTokenParameter').value;
      if(await saveConfig()){document.getElementById('hubAiKey').value='';closeModals();}
    };

    const editBtn = document.getElementById('btnEditMode');
    const settingsHubBtn = document.getElementById('btnSettingsHub');
    editBtn.onclick = (e) => {
      e.stopPropagation();
      setEditMode(!editMode);
      closeModals();
    };

    // Search bindings
    const searchInput = document.getElementById('searchInput');
    const searchClear = document.getElementById('searchClear');
    const omniResults = document.getElementById('omniSearchResults');
    let omniDebounce = null;

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function highlightKw(text, kw) {
      const s = escapeHtml(String(text ?? ''));
      if (!kw) return s;
      const idx = s.toLowerCase().indexOf(kw.toLowerCase());
      if (idx === -1) return s;
      return s.slice(0, idx) + '<span class="omni-hl">' + s.slice(idx, idx + kw.length) + '</span>' + s.slice(idx + kw.length);
    }

    async function updateOmniResults(fetchMissing = false) {
      const raw = searchInput.value.trim();
      const kw = raw.toLowerCase();
      if (!kw || !omniResults) {
        if (omniResults) {
          omniResults.classList.add('hidden');
          omniResults.innerHTML = '';
        }
        return;
      }

      const allItems = (config.pages || []).flatMap(p => p.items || [])
        .flatMap(item => item.type === 'folder' ? item.items || [] : [item]);
      const bookmarks = window.PortalBookmarks.search(raw);
      const svcMatches = allItems.filter((s) =>
        s && s.type !== 'folder' && (
          (s.name || '').toLowerCase().includes(kw) ||
          (s.desc || '').toLowerCase().includes(kw) ||
          (s.url || '').toLowerCase().includes(kw)
        )
      ).slice(0, 5);

      const reportMatches = window.PortalWidgets?.searchReports
        ? await window.PortalWidgets.searchReports(raw, config, fetchMissing)
        : [];

      if (searchInput.value.trim().toLowerCase() !== kw) return;

      if (!bookmarks.length && svcMatches.length === 0 && reportMatches.length === 0) {
        const hasUnloaded = (config.widgets?.dataPlugins || []).some((p) => !window.__dpCache?.[p.id]);
        omniResults.innerHTML = L10N.tpl`
          <div class="omni-group-title">
            <span>未找到“${escapeHtml(raw)}”的匹配项</span>
            ${hasUnloaded && !fetchMissing ? L10N.t('<button type="button" class="btn glass-btn omni-load-all" style="padding:2px 8px;font-size:11px;">搜索跨页全部报表</button>') : ''}
          </div>
        `;
        omniResults.classList.remove('hidden');
        const loadBtn = omniResults.querySelector('.omni-load-all');
        if (loadBtn) {
          loadBtn.onclick = (e) => {
            e.stopPropagation();
            loadBtn.textContent = L10N.t('加载中...');
            updateOmniResults(true);
          };
        }
        return;
      }

      let html = '';
      if (bookmarks.length) {
        html += L10N.t('<div class="omni-group-title"><span>书签 (') + bookmarks.length +
          L10N.t(')</span><button class="btn glass-btn bm-show-all" type="button">查看全部</button></div>');
        bookmarks.slice(0, 5).forEach((b, i) => {
          html += '<div class="omni-item" data-bm-idx="' + i + '"><div class="omni-item-head"><span class="omni-item-title">' +
            highlightKw(b.title, raw) + '</span></div><div class="omni-item-sub">' +
            escapeHtml((b.path.join(' / ') || L10N.t('根目录')) + ' · ' + new URL(b.url).host) + '</div></div>';
        });
      }
      if (reportMatches.length > 0) {
        const hasUnloaded = (config.widgets?.dataPlugins || []).some((p) => !window.__dpCache?.[p.id]);
        html += L10N.tpl`<div class="omni-group-title"><span>📋 巡检报表与指标 (${reportMatches.length})</span>${hasUnloaded && !fetchMissing ? L10N.t('<button type="button" class="btn glass-btn omni-load-all" style="padding:2px 8px;font-size:11px;">搜跨页全部报表</button>') : ''}</div>`;
        reportMatches.slice(0, 12).forEach((m, idx) => {
          const sample = m.sampleRows.map((r) => r.join(' · ')).join(' | ');
          html += `
            <div class="omni-item" data-report-idx="${idx}">
              <div class="omni-item-head">
                <span class="omni-item-title">${m.plugin.type === 'report' ? '📋' : '📊'} ${highlightKw(m.title, raw)}</span>
                <span class="omni-item-badge">${m.matchCount > 0 ? L10N.tpl`命中 ${m.matchCount} 行` : L10N.t('标题匹配')}</span>
              </div>
              ${sample ? `<div class="omni-item-sub">${highlightKw(sample, raw)}</div>` : ''}
            </div>
          `;
        });
      }
      if (svcMatches.length > 0) {
        html += L10N.tpl`<div class="omni-group-title"><span>🔗 服务快捷方式 (${svcMatches.length})</span></div>`;
        svcMatches.forEach((s, idx) => {
          html += L10N.tpl`
            <div class="omni-item" data-svc-idx="${idx}">
              <div class="omni-item-head">
                <span class="omni-item-title">${highlightKw(s.name, raw)}</span>
                <span class="omni-item-badge">打开服务</span>
              </div>
              ${s.desc || s.url ? `<div class="omni-item-sub">${highlightKw(s.desc || s.url, raw)}</div>` : ''}
            </div>
          `;
        });
      }

      omniResults.innerHTML = html;
      omniResults.querySelectorAll('[data-bm-idx], .bm-show-all').forEach(el => {
        el.onclick = () => {
          omniResults.classList.add('hidden');
          if (el.dataset.bmIdx != null) window.PortalBookmarks.visit(bookmarks[Number(el.dataset.bmIdx)]);
          else window.PortalBookmarks.open('all', raw);
        };
      });
      omniResults.classList.remove('hidden');

      const loadBtn = omniResults.querySelector('.omni-load-all');
      if (loadBtn) {
        loadBtn.onclick = (e) => {
          e.stopPropagation();
          loadBtn.textContent = L10N.t('加载中...');
          updateOmniResults(true);
        };
      }
      omniResults.querySelectorAll('[data-report-idx]').forEach((el) => {
        el.onclick = (e) => {
          e.stopPropagation();
          const item = reportMatches[Number(el.dataset.reportIdx)];
          if (item && item.openModal) {
            omniResults.classList.add('hidden');
            item.openModal(item.matchCount > 0 ? raw : '');
          }
        };
      });
      omniResults.querySelectorAll('[data-svc-idx]').forEach((el) => {
        el.onclick = (e) => {
          e.stopPropagation();
          const svc = svcMatches[Number(el.dataset.svcIdx)];
          if (svc) {
            omniResults.classList.add('hidden');
            if (svc.kind === 'widget' || svc.widgetId) {
              launchWidgetItem(svc);
            } else {
              openServiceUrl(svc.url);
            }
          }
        };
      });
    }

    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value.trim().toLowerCase();
      searchClear.classList.toggle('hidden', !searchQuery);
      renderGrid();
      clearTimeout(omniDebounce);
      updateOmniResults(false);
      if (searchQuery) {
        const hasUnloaded = (config.widgets?.dataPlugins || []).some((p) => !window.__dpCache?.[p.id]);
        if (hasUnloaded) {
          omniDebounce = setTimeout(() => updateOmniResults(true), 250);
        }
      }
    });
    searchInput.addEventListener('focus', () => {
      if (searchInput.value.trim()) updateOmniResults(false);
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && searchInput.value.trim()) {
        const engine = document.getElementById('searchEngine').value;
        if (engine === 'portal') {
          e.preventDefault();
          updateOmniResults(true);
        } else {
          window.open((SEARCH_URLS[engine] || SEARCH_URLS.bing) + encodeURIComponent(searchInput.value.trim()), '_blank', 'noopener');
        }
      }
    });
    searchClear.onclick = () => {
      searchInput.value = '';
      searchQuery = '';
      searchClear.classList.add('hidden');
      if (omniResults) {
        omniResults.classList.add('hidden');
        omniResults.innerHTML = '';
      }
      renderGrid();
    };
    document.getElementById('searchEngine').onchange = async (e) => {
      config.searchEngine = e.target.value;
      await saveConfig();
    };

    // Global shortcuts & click blank space to close folder / exit edit mode
    document.addEventListener('click', (e) => {
      if (omniResults && !e.target.closest('.search-section')) {
        omniResults.classList.add('hidden');
      }
      if (openFolderId) {
        closeFolderAnimated();
      }
      if (editMode) {
        const insideInteractive = e.target.closest('.grid-item, .widget-slot, .widget-size-menu, .dp-modal-overlay, .ios6-folder-drawer, .modal, .top-actions, .ai-window, .floating-window, .sticky-note, .portal-note-popover, .mobile-note-card, .page-tabs-bar');
        if (!insideInteractive) {
          setEditMode(false);
        }
      }
    });
    window.addEventListener('resize', () => {
      if (openFolderId) renderGrid(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInput.focus();
      } else if (e.key === 'Escape') {
        closeModals();
        if (openFolderId) closeFolderAnimated();
        if (editMode) setEditMode(false);
      }
    });

    // Modal close buttons
    document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = closeModals; });
    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeModals();
    });

    // Icon type tabs
    document.querySelectorAll('#iconTypeTabs .pill').forEach((p) => {
      p.onclick = () => setIconTab(p.dataset.icontype);
    });

    document.getElementById('svcIconFile').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if(file.size>5*1024*1024){showSaveError(L10N.t('图片最大 5 MiB'));return;}
      const dataUrl = await readFileAsDataUrl(file);
      const up = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'icon', filename: file.name, dataUrl })
      });
      const resData = await up.json();
      if (resData.url) {
        uploadedIconUrl = resData.url;
        document.getElementById('svcIconUploadPreview').innerHTML = `<img src="${uploadedIconUrl}" style="width:48px;height:48px;border-radius:10px;margin-top:8px;" />`;
      } else {
        showSaveError(L10N.t('图标上传失败：') + (resData.error || `HTTP ${up.status}`));
      }
    });

    // Service Form Submit
    document.getElementById('serviceForm').onsubmit = async (e) => {
      e.preventDefault();
      const id = document.getElementById('svcId').value || `svc-${Date.now()}`;
      const oldFolderId = document.getElementById('svcFolderId').value || '';
      const targetFolderId = document.getElementById('svcTargetFolder').value || '';

      let iconValue = selectedPresetIcon;
      if (selectedIconType === 'emoji') iconValue = document.getElementById('svcEmojiInput').value.trim() || '🔗';
      if (selectedIconType === 'url') iconValue = document.getElementById('svcIconUrl').value.trim();
      if (selectedIconType === 'upload') iconValue = uploadedIconUrl;

      const svcObj = editingWidgetId ? {
        id,
        type: 'widget',
        widgetId: editingWidgetId,
        name: document.getElementById('svcName').value.trim(),
        desc: document.getElementById('svcDesc').value.trim(),
        iconType: selectedIconType,
        iconValue,
        color: serviceIconColor
      } : {
        id,
        type: 'service',
        name: document.getElementById('svcName').value.trim(),
        url: document.getElementById('svcUrl').value.trim(),
        monitor:document.getElementById('svcMonitor').checked,
        desc: document.getElementById('svcDesc').value.trim(),
        iconType: selectedIconType,
        iconValue,
        color: serviceIconColor
      };

      const oldItem = config.items.flatMap(x => x.type === 'folder' ? x.items : [x]).find(x => x.id === id);
      if (oldItem?.bookmarkId) {
        svcObj.bookmarkId = oldItem.bookmarkId;
      }
      // Editing in place must not reorder the icon array; moving only when location changes.
      if(oldItem&&oldFolderId===targetFolderId){
        const siblings=oldFolderId?(config.items.find(x=>x.type==='folder'&&x.id===oldFolderId)?.items||[]):config.items;
        const index=siblings.findIndex(x=>x.id===id);
        if(index<0){showSaveError(L10N.t('原服务位置已变化，请刷新后重试'));return;}
        siblings[index]=svcObj;
        if(targetFolderId)openFolderId=targetFolderId;
      }else{
        config.items=config.items.filter(i=>i.id!==id);
        config.items.forEach(i=>{if(i.type==='folder'&&Array.isArray(i.items))i.items=i.items.filter(sub=>sub.id!==id);});
        const folder=targetFolderId?config.items.find(i=>i.id===targetFolderId&&i.type==='folder'):null;
        if(folder){folder.items=folder.items||[];folder.items.push(svcObj);openFolderId=folder.id;}
        else config.items.push(svcObj);
      }

      let saved = false;
      try {
        saved = await saveConfig();
      } catch (err) {
        showSaveError(L10N.t('保存失败：') + ((err && err.message) || err));
        return;
      }
      if (!saved) return;
      closeModals();
      renderGrid();
      checkAllStatuses();
    };

    document.getElementById('btnDeleteService').onclick = async () => {
      const id = document.getElementById('svcId').value;
      if (!id) return;
      config.items = config.items.filter((i) => i.id !== id);
      config.items.forEach((i) => {
        if (i.type === 'folder' && Array.isArray(i.items)) {
          i.items = i.items.filter((sub) => sub.id !== id);
        }
      });
      const deleted = await saveConfig();
      if (!deleted) return;
      closeModals();
      renderGrid();
    };

    // Folder Form Submit
    document.getElementById('folderForm').onsubmit = async (e) => {
      e.preventDefault();
      const id = document.getElementById('fldId').value;
      const name = document.getElementById('fldName').value.trim();
      if (id) {
        const fld = config.items.find((i) => i.id === id);
        if (fld) fld.name = name;
      } else {
        config.items.push({ id: `folder-${Date.now()}`, type: 'folder', name, items: [] });
      }
      await saveConfig();
      closeModals();
      renderGrid();
    };

    document.getElementById('btnDeleteFolder').onclick = async () => {
      const id = document.getElementById('fldId').value;
      const fld = config.items.find((i) => i.id === id);
      if (!fld) return;
      const children = fld.items || [];
      config.items = config.items.filter((i) => i.id !== id);
      config.items.push(...children);
      if (openFolderId === id) openFolderId = null;
      await saveConfig();
      closeModals();
      renderGrid();
    };

    // Background Modal Bindings
    document.querySelectorAll('#bgModeTabs .pill').forEach((p) => {
      p.onclick = async () => {
        config.background.mode = p.dataset.bgmode;
        await saveConfig();
        refreshBackground(false);
        renderBgModal();
      };
    });

    document.getElementById('bgFileInput').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      for (const file of files) {
        if(file.size>5*1024*1024){showSaveError(L10N.t('图片最大 5 MiB'));continue;}
        const dataUrl = await readFileAsDataUrl(file);
        const up = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'background', filename: file.name, dataUrl })
        });
        const data = await up.json();
        if (data.url) {
          config.background.customImages = config.background.customImages || [];
          config.background.customImages.push(data.url);
          config.background.customIndex = config.background.customImages.length - 1;
        } else {
          showSaveError(L10N.t('背景上传失败：') + (data.error || `HTTP ${up.status}`));
        }
      }
      await saveConfig();
      refreshBackground(false);
      renderBgModal();
    });

    document.getElementById('btnAddBgUrl').onclick = async () => {
      const url = document.getElementById('bgUrlInput').value.trim();
      if (!url) return;
      config.background.customImages = config.background.customImages || [];
      config.background.customImages.push(url);
      config.background.customIndex = config.background.customImages.length - 1;
      document.getElementById('bgUrlInput').value = '';
      await saveConfig();
      refreshBackground(false);
      renderBgModal();
    };

    document.getElementById('bgRefreshSelect').onchange = async (e) => {
      config.background.refreshMinutes = parseInt(e.target.value, 10);
      await saveConfig();
      setupBgRefreshTimer();
    };

    document.getElementById('bgBlurRange').oninput = async (e) => {
      config.background.blur = parseInt(e.target.value, 10);
      document.getElementById('bgBlurVal').textContent = e.target.value;
      applyBackgroundVisuals();
      await saveConfig();
    };

    document.getElementById('bgDimRange').oninput = async (e) => {
      config.background.dim = parseInt(e.target.value, 10) / 100;
      document.getElementById('bgDimVal').textContent = e.target.value;
      applyBackgroundVisuals();
      await saveConfig();
    };

    document.getElementById('btnExportConfig').onclick = () => {
      const blob = new Blob([JSON.stringify(sanitizedSnapshot(config), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'local-portal-config.json';
      a.click();
    };

    document.getElementById('importConfigInput').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if(parsed&&(Array.isArray(parsed.items)||Array.isArray(parsed.pages))){
          if(!confirm(L10N.t('导入将替换当前门户配置，并在服务器保留原配置备份。继续？')))return;
          const before=config,oldPage=currentPageId;
          config=parsed;config.updatedAt=Number(savedBase?.updatedAt||0);currentPageId=null;ensurePages();
          if(await saveConfig(true))location.reload();
          else{config=before;currentPageId=oldPage;ensurePages();}
        }else alert(L10N.t('配置文件格式无效'));
      } catch {
        alert(L10N.t('配置文件格式无效'));
      }
    };

    // Data Plugin Form (Chart / Report fed by n8n URL)
    const dpTypeEl = document.getElementById('dpType');
    if (dpTypeEl) {
      dpTypeEl.onchange = () => {
        const wrap = document.getElementById('dpChartTypeWrap');
        if (wrap) wrap.style.display = dpTypeEl.value === 'report' ? 'none' : '';
      };
    }

    const btnTestDp = document.getElementById('btnTestDataPlugin');
    if (btnTestDp) {
      btnTestDp.onclick = async () => {
        const url = document.getElementById('dpUrl').value.trim();
        const fallbackUrl = document.getElementById('dpFallbackUrl')?.value.trim() || '';
        const authHeader = document.getElementById('dpAuth').value.trim();
        const statusEl = document.getElementById('dpTestStatus');
        const previewEl = document.getElementById('dpTestPreview');
        if (!url && !fallbackUrl) {
          statusEl.textContent = L10N.t('请先填写内网或外网数据接口 URL');
          return;
        }
        statusEl.textContent = L10N.t('正在测试连接...');
        previewEl.classList.add('hidden');
        try {
          const res = await fetch('/api/data-plugin/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url, fallbackUrl, authHeader,allowFallbackAuth:document.getElementById('dpFallbackAuth').checked })
          });
          const data = await res.json();
          if (!res.ok || !data.ok) throw new Error(data.error || L10N.t('请求失败'));
          statusEl.textContent = data.route === 'extranet'
            ? L10N.t('⚠️ 内网不通，已自动切换外网连接成功')
            : L10N.t('✅ 内网连接成功');
          previewEl.textContent = JSON.stringify(data.data, null, 2).slice(0, 1200);
          previewEl.classList.remove('hidden');
        } catch (err) {
          statusEl.textContent = `❌ ${err.message}`;
        }
      };
    }

    const dpForm = document.getElementById('dataPluginForm');
    if (dpForm) {
      dpForm.onsubmit = async (e) => {
        e.preventDefault();
        config.widgets.dataPlugins = config.widgets.dataPlugins || [];
        const dp = {
          id: `dp-${Date.now()}`,
          title: document.getElementById('dpTitle').value.trim(),
          type: document.getElementById('dpType').value,
          chartType: document.getElementById('dpChartType').value,
          size: document.getElementById('dpSize').value || '2x2',
          url: document.getElementById('dpUrl').value.trim(),
          fallbackUrl: document.getElementById('dpFallbackUrl')?.value.trim() || '',
          refreshSec: parseInt(document.getElementById('dpRefresh').value || '60', 10),
          allowAI:document.getElementById('dpAllowAI').checked,
          allowFallbackAuth:document.getElementById('dpFallbackAuth').checked,
          authHeader: document.getElementById('dpAuth').value.trim()
        };
        config.widgets.dataPlugins.push(dp);
        config.widgets.enabled = config.widgets.enabled || [];
        if (!config.widgets.enabled.includes(dp.id)) config.widgets.enabled.push(dp.id);
        await saveConfig();
        dpForm.reset();
        document.getElementById('dpSize').value = '2x2';
        document.getElementById('dpRefresh').value = '60';
        document.getElementById('dpTestStatus').textContent = '';
        document.getElementById('dpTestPreview').classList.add('hidden');
        window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
        renderWidgetsModal();
      };
    }

    // Custom Widget Form
    document.getElementById('cwKind').onchange = (e) => {
      document.getElementById('cwSourceLabel').textContent = e.target.value === 'iframe' ? L10N.t('网页 URL') : L10N.t('HTML / JS 代码');
    };

    document.getElementById('customWidgetForm').onsubmit = async (e) => {
      e.preventDefault();
      config.widgets.customWidgets = config.widgets.customWidgets || [];
      const cw = {
        id: `cw-${Date.now()}`,
        title: document.getElementById('cwTitle').value.trim(),
        display: document.getElementById('cwDisplay').value,
        kind: document.getElementById('cwKind').value,
        size: document.getElementById('cwSize')?.value || '1x1',
        source: document.getElementById('cwSource').value
      };
      config.widgets.customWidgets.push(cw);
      if (cw.display === 'modal') {
        addWidgetIconToGrid(cw.id, cw.title, 'layers', '#6366f1');
      } else {
        config.widgets.enabled = config.widgets.enabled || [];
        if (!config.widgets.enabled.includes(cw.id)) config.widgets.enabled.push(cw.id);
      }
      await saveConfig();
      document.getElementById('customWidgetForm').reset();
      window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl, editMode);
      renderGrid();
      renderWidgetsModal();
    };

    // Ensure Calculator app icon & Daily News widget are added once for existing configs
    let changed = false;
    if (!config.widgets.calcIconInitialized) {
      config.widgets.calcIconInitialized = true;
      addWidgetIconToGrid('calculator', L10N.t('计算器'), 'calculator', '#f59e0b');
      changed = true;
    }
    // Preserve the existing enabled list. Never force optional widgets into old/new profiles.
    for(const flag of ['newsWidgetInitialized','filesWidgetInitialized','clipboardWidgetInitialized']){
      if(!config.widgets[flag]){config.widgets[flag]=true;changed=true;}
    }
    ensurePages();
    if (changed) await saveConfig();

    // Swipe horizontally on services section to switch desktop pages
    const sec = document.getElementById('servicesSection');
    if (sec) {
      let sx = 0, sy = 0;
      sec.addEventListener('touchstart', (e) => {
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
      }, { passive: true });
      sec.addEventListener('touchend', (e) => {
        if (!config.pages || config.pages.length <= 1) return;
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          const idx = config.pages.findIndex((p) => p.id === currentPageId);
          const nextIdx = dx < 0 ? Math.min(config.pages.length - 1, idx + 1) : Math.max(0, idx - 1);
          if (nextIdx !== idx) switchPage(config.pages[nextIdx].id, true);
        }
      }, { passive: true });
    }

    window.PortalBookmarks.init({
      pages: () => config.pages,
      active: () => currentPageId,
      async pin(b, pageId, folderId, monitor) {
        const page = config.pages.find(p => p.id === pageId);
        if (!page) throw Error(L10N.t('桌面已变更，请重试'));
        const dst = folderId ? page.items.find(i => i.id === folderId && i.type === 'folder')?.items : page.items;
        if (!dst) throw Error(L10N.t('目标文件夹已变更'));
        const urlKey = window.BookmarkCore.address(b.url).key;
        const entries = page.items.flatMap(x => x.type === 'folder' ? x.items : [x]);
        if (entries.some(x => window.BookmarkCore.address(resolveUrl(x.url))?.key === urlKey)) {
          throw Error(L10N.t('该网址已在此桌面或其文件夹内'));
        }
        const item = {
          id: 'bm-' + b.id + '-' + Date.now(), type:'service', name:b.title, url:b.url,
          bookmarkId:b.id, monitor, desc:'', iconType:b.icon?'upload':'preset',
          iconValue:b.icon || 'globe', color:'#316ba5'
        };
        dst.push(item);
        if (!await saveConfig(false, true)) {
          const i = dst.indexOf(item);
          if (i !== -1) dst.splice(i, 1);
          throw Error(L10N.t('桌面保存失败，请刷新后重试'));
        }
        renderGrid();
        if (monitor) checkAllStatuses();
      }
    });

    // Initial render
    await refreshBackground(false);
    setupBgRefreshTimer();
    window.PortalWidgets.renderWidgets(config, saveConfig, resolveUrl);
    renderGrid();
    checkAllStatuses();
    setInterval(checkAllStatuses, 30000);
    setInterval(() => syncFromServerIfUpdated(false), 10000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncFromServerIfUpdated(false);
    });
    window.addEventListener('focus', () => syncFromServerIfUpdated(false));
    window.addEventListener('pageshow', () => syncFromServerIfUpdated(false));

    // Global auto-hide scrollbar helper for all inner scrollable elements
    const scrollTimers = new WeakMap();
    document.addEventListener('scroll', (e) => {
      const target = e.target;
      if (!target || target === document || target === document.documentElement || target === document.body || !target.classList) return;
      target.classList.add('is-scrolling');
      clearTimeout(scrollTimers.get(target));
      scrollTimers.set(target, setTimeout(() => target.classList.remove('is-scrolling'), 1000));
    }, true);
  }

  if (window.PortalAuth) {
    window.PortalAuth.ensureUnlocked(init);
  } else {
    init();
  }
})();
