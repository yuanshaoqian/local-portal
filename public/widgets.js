(function () {
  const L10N=window.PortalI18n;
  const ALL_WIDGET_SIZES = ['1x1', '2x1', '2x2', '3x2', '4x1', '4x2', '4x4'];

  function normalizeSize(s) {
    if (s === 'small') return '1x1';
    if (s === 'medium') return '2x1';
    return ALL_WIDGET_SIZES.includes(s) ? s : '1x1';
  }

  function formatSizeLabel(s) {
    return normalizeSize(s).replace('x', '×');
  }

  const BUILTIN_WIDGETS = [
    ...window.PortalBookmarks.widgetTypes,
    { id: 'clock', name: L10N.t('实时时钟'), desc: L10N.t('显示当前时间、日期与星期'), size: '1x1', allowedSizes: ['1x1', '2x1', '2x2'] },
    { id: 'system', name: L10N.t('服务器状态'), desc: L10N.t('实时监控本机 CPU、内存与磁盘'), size: '1x1', allowedSizes: ['1x1', '2x1', '2x2'] },
    { id: 'pomodoro', name: L10N.t('番茄钟'), desc: L10N.t('25 分钟专注倒计时'), size: '1x1', allowedSizes: ['1x1', '2x1', '2x2'] },
    { id: 'news', name: L10N.t('每日新闻'), desc: L10N.t('可选 JSON 资讯接口聚合'), size: '2x1', allowedSizes: ['2x1', '2x2', '4x2', '4x4'] },
    { id: 'files', name: L10N.t('文件快传'), desc: L10N.t('局域网 / 多端互传小文件 (最大 200MB)'), size: '2x1', allowedSizes: ['2x1', '2x2', '4x2', '4x4'] },
    { id: 'clipboard', name: L10N.t('云剪贴板'), desc: L10N.t('跨端秒传文本、链接与命令'), size: '2x1', allowedSizes: ['2x1', '2x2', '4x2', '4x4'] },
    { id: 'notes', name: L10N.t('快捷便签'), desc: L10N.t('桌面自由贴 / 手机端卡片备忘'), size: 'special', allowedSizes: [] }
  ];

  function getWidgetMeta(widgetId, config) {
    const builtin = BUILTIN_WIDGETS.find((w) => w.id === widgetId);
    if (builtin) return builtin;
    const dp = (config.widgets?.dataPlugins || []).find((p) => p.id === widgetId);
    if (dp) {
      return {
        id: dp.id,
        name: dp.title,
        size: normalizeSize(dp.size || '2x2'),
        allowedSizes: ALL_WIDGET_SIZES,
        isDataPlugin: true,
        plugin: dp
      };
    }
    const cw = (config.widgets?.customWidgets || []).find((w) => w.id === widgetId);
    if (cw) {
      return {
        id: cw.id,
        name: cw.title,
        size: normalizeSize(cw.size || '1x1'),
        allowedSizes: ALL_WIDGET_SIZES,
        isCustom: true,
        custom: cw
      };
    }
    return null;
  }

  function getAllowedSizesForSlot(slot, config) {
    const sets = (slot.items || []).map((id) => getWidgetMeta(id, config)?.allowedSizes || ALL_WIDGET_SIZES);
    if (sets.length === 0) return ALL_WIDGET_SIZES;
    return ALL_WIDGET_SIZES.filter((sz) => sets.every((arr) => arr.includes(sz)));
  }

  function ensureWidgetLayout(config) {
    config.widgets = config.widgets || {};
    const enabled = config.widgets.enabled || [];
    const cardCustoms = (config.widgets.customWidgets || []).filter((c) => c.display !== 'modal').map((c) => c.id);
    const dataPlugins = (config.widgets.dataPlugins || []).map((p) => p.id);
    const activeIds = new Set(
      config.widgets._perPage
        ? enabled.filter((id) => id !== 'notes')
        : [
            ...enabled.filter((id) => id !== 'notes'),
            ...cardCustoms,
            ...dataPlugins
          ]
    );

    if (!Array.isArray(config.widgets.layout)) {
      config.widgets.layout = [];
      activeIds.forEach((id) => {
        const meta = getWidgetMeta(id, config);
        if (meta && meta.size !== 'special') {
          config.widgets.layout.push({
            id: `slot-${id}`,
            size: normalizeSize(meta.size),
            items: [id],
            activeIndex: 0
          });
        }
      });
    } else {
      // Remove disabled items, normalize sizes & prune empty slots
      config.widgets.layout.forEach((slot) => {
        slot.size = normalizeSize(slot.size);
        slot.items = (slot.items || []).filter((id) => activeIds.has(id));
        if (slot.activeIndex >= slot.items.length) slot.activeIndex = 0;
      });
      config.widgets.layout = config.widgets.layout.filter((slot) => slot.items.length > 0);
      // Add any newly enabled items not yet in layout
      const inLayout = new Set(config.widgets.layout.flatMap((s) => s.items));
      activeIds.forEach((id) => {
        if (!inLayout.has(id)) {
          const meta = getWidgetMeta(id, config);
          if (meta && meta.size !== 'special') {
            config.widgets.layout.push({
              id: `slot-${Date.now()}-${id}`,
              size: normalizeSize(meta.size),
              items: [id],
              activeIndex: 0
            });
          }
        }
      });
    }
    return config.widgets.layout;
  }

  let clockTimer = null;
  let statsTimer = null;
  let pomoTimer = null;
  let pomoRemaining = 25 * 60;
  let pomoRunning = false;

  function formatBytes(bytes) {
    if (!bytes) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0;
    let v = bytes;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return `${v.toFixed(1)} ${units[i]}`;
  }

  function formatUptime(sec) {
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return d > 0 ? L10N.tpl`${d}天 ${h}小时` : L10N.tpl`${h}小时 ${m}分`;
  }

  function makeDraggable(winEl, handleEl) {
    let dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;
    handleEl.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      const rect = winEl.getBoundingClientRect();
      winEl.style.left = `${rect.left}px`;
      winEl.style.top = `${rect.top}px`;
      winEl.style.right = 'auto';
      winEl.style.bottom = 'auto';
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      winEl.style.left = `${Math.max(8, origLeft + (e.clientX - startX))}px`;
      winEl.style.top = `${Math.max(8, origTop + (e.clientY - startY))}px`;
    });
    window.addEventListener('mouseup', () => { dragging = false; });
  }

  function openCalculator() {
    const root = document.getElementById('floatingToolsRoot');
    const existing = document.getElementById('calcWindow');
    if (existing) {
      existing.remove();
      return;
    }
    const win = document.createElement('div');
    win.id = 'calcWindow';
    win.className = 'floating-window';
    win.innerHTML = L10N.tpl`
      <div class="floating-header">
        <span>🧮 计算器</span>
        <button class="modal-close" style="font-size:18px" title="关闭">&times;</button>
      </div>
      <div class="calc-display">
        <div class="calc-expr" id="calcExpr"></div>
        <div class="calc-val" id="calcVal">0</div>
      </div>
      <div class="calc-keys">
        <button class="calc-key op" data-k="C">C</button>
        <button class="calc-key op" data-k="BS">⌫</button>
        <button class="calc-key op" data-k="%">%</button>
        <button class="calc-key op" data-k="/">÷</button>
        <button class="calc-key" data-k="7">7</button>
        <button class="calc-key" data-k="8">8</button>
        <button class="calc-key" data-k="9">9</button>
        <button class="calc-key op" data-k="*">×</button>
        <button class="calc-key" data-k="4">4</button>
        <button class="calc-key" data-k="5">5</button>
        <button class="calc-key" data-k="6">6</button>
        <button class="calc-key op" data-k="-">−</button>
        <button class="calc-key" data-k="1">1</button>
        <button class="calc-key" data-k="2">2</button>
        <button class="calc-key" data-k="3">3</button>
        <button class="calc-key op" data-k="+">+</button>
        <button class="calc-key" data-k="0">0</button>
        <button class="calc-key" data-k=".">.</button>
        <button class="calc-key eq" data-k="=">=</button>
      </div>
    `;
    root.appendChild(win);
    makeDraggable(win, win.querySelector('.floating-header'));
    win.querySelector('.modal-close').onclick = () => win.remove();

    let expr = '';
    const exprEl = win.querySelector('#calcExpr');
    const valEl = win.querySelector('#calcVal');

    const handleKey = (k) => {
      if (k === 'C') {
        expr = '';
        exprEl.textContent = '';
        valEl.textContent = '0';
      } else if (k === 'BS') {
        expr = expr.slice(0, -1);
        valEl.textContent = expr || '0';
      } else if (k === '=') {
        if (!expr) return;
        try {
          if (!/^[0-9+\-*/.%()\s]+$/.test(expr)) throw new Error('Invalid');
          const res = Function(`"use strict"; return (${expr})`)();
          exprEl.textContent = expr + ' =';
          expr = Number.isFinite(res) ? String(Number(res.toFixed(10))) : L10N.t('错误');
          valEl.textContent = expr;
          if (expr === L10N.t('错误')) expr = '';
        } catch {
          valEl.textContent = L10N.t('错误');
          expr = '';
        }
      } else {
        expr += k;
        valEl.textContent = expr;
      }
    };

    win.querySelectorAll('.calc-key').forEach((btn) => {
      btn.addEventListener('click', () => handleKey(btn.dataset.k));
    });
  }

  function aiWidgetDocument(source){
    return '<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; script-src &apos;unsafe-inline&apos;; style-src &apos;unsafe-inline&apos;; img-src data:; connect-src &apos;none&apos;; form-action &apos;none&apos;; frame-src &apos;none&apos;; base-uri &apos;none&apos;">'+String(source||'');
  }

  function openCustomModal(cw, resolveUrl) {
    const root = document.getElementById('floatingToolsRoot');
    const id = `cw-win-${cw.id}`;
    const existing = document.getElementById(id);
    if (existing) { existing.remove(); return; }

    const win = document.createElement('div');
    win.id = id;
    win.className = 'floating-window';
    win.style.width = '420px';
    win.innerHTML = `
      <div class="floating-header">
        <span>🧩 ${escapeHtml(cw.title)}</span>
        <button class="modal-close" style="font-size:18px">&times;</button>
      </div>
      <div class="cw-body" style="padding:10px; max-height:420px; overflow:auto;"></div>
    `;
    const body = win.querySelector('.cw-body');
    if (cw.kind === 'iframe') {
      const iframe = document.createElement('iframe');
      if(cw.aiGenerated)iframe.sandbox="allow-scripts";
      iframe.src = resolveUrl(cw.source);
      iframe.style.cssText = 'width:100%; height:340px; border:none; border-radius:10px; background:#fff;';
      body.appendChild(iframe);
    } else {
      const iframe = document.createElement('iframe');
      iframe.sandbox = cw.aiGenerated ? 'allow-scripts' : 'allow-scripts allow-forms';
      iframe.srcdoc = cw.aiGenerated ? aiWidgetDocument(cw.source) : cw.source;
      iframe.style.cssText = 'width:100%; height:320px; border:none; border-radius:10px;';
      body.appendChild(iframe);
    }
    root.appendChild(win);
    makeDraggable(win, win.querySelector('.floating-header'));
    win.querySelector('.modal-close').onclick = () => win.remove();
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  const CHART_COLORS = ['#38bdf8', '#818cf8', '#34d399', '#fbbf24', '#f472b6', '#fb7185'];

  function renderWidgetBody(widgetId, card, config, resolveUrl) {
    window.__dpNormalize = normalizePluginPayload;
    window.__dpOpenModal = openDataPluginModal;
    if (!card || widgetId === '__init__') return;
    if (card.dataset.bm) {
      delete card.dataset.bm;
      card.onclick = null;
    }
    if (window.PortalBookmarks.widgetTypes.some(w => w.id === widgetId)) {
      return window.PortalBookmarks.renderWidget(card, widgetId);
    }
    if (widgetId === 'clock') {
      card.innerHTML = L10N.tpl`
        <div class="widget-header"><span>时钟</span><span>LOCAL</span></div>
        <div class="widget-clock-time" id="wClockTime">--:--<span class="widget-clock-sec">--</span></div>
        <div class="widget-clock-date" id="wClockDate">----</div>
      `;
      const tick = () => {
        const now = new Date();
        const t = card.querySelector('#wClockTime');
        const d = card.querySelector('#wClockDate');
        if (t) {
          const hhmm = now.toLocaleTimeString(L10N.locale(), { hour12: false, hour: '2-digit', minute: '2-digit' });
          const ss = String(now.getSeconds()).padStart(2, '0');
          t.innerHTML = `${hhmm}<span class="widget-clock-sec">:${ss}</span>`;
        }
        if (d) {
          d.textContent = now.toLocaleDateString(L10N.locale(), { month: 'short', day: 'numeric', weekday: 'short' });
        }
      };
      tick();
      clockTimer = setInterval(tick, 1000);
      return;
    }

    if (widgetId === 'system') {
      card.innerHTML = L10N.tpl`
        <div class="widget-header"><span>主机状态</span><span id="wSysHost">--</span></div>
        <div id="wSysBody" style="font-size:11.5px; color:var(--text-muted)">加载中...</div>
      `;
      const loadStats = async () => {
        try {
          const res = await fetch('/api/system-stats');
          const s = await res.json();
          const hostEl = card.querySelector('#wSysHost');
          const bodyEl = card.querySelector('#wSysBody');
          if (!bodyEl) return;
          if (hostEl) hostEl.textContent = s.hostname.split('-')[0];
          const load1 = (s.loadavg && s.loadavg[0] != null) ? s.loadavg[0].toFixed(2) : '0.00';
          bodyEl.innerHTML = L10N.tpl`
            <div class="stat-row"><span>内存</span><span>${s.memUsedPct}%</span></div>
            <div class="stat-bar"><div class="stat-bar-fill" style="width:${s.memUsedPct}%"></div></div>
            ${s.disk ? L10N.tpl`<div class="stat-row"><span>磁盘</span><span>${s.disk.usedPct}%</span></div>
            <div class="stat-bar"><div class="stat-bar-fill" style="width:${s.disk.usedPct}%"></div></div>` : ''}
            <div class="stat-row" style="margin-top:2px;"><span>负载 ${load1}</span><span>${formatUptime(s.uptime)}</span></div>
          `;
        } catch {}
      };
      loadStats();
      statsTimer = setInterval(loadStats, 6000);
      return;
    }

    if (widgetId === 'pomodoro') {
      const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      card.innerHTML = L10N.tpl`
        <div class="widget-header"><span>番茄专注</span><span>25M</span></div>
        <div class="widget-clock-time" id="wPomoTime">${fmt(pomoRemaining)}</div>
        <div style="display:flex; gap:6px;">
          <button class="btn glass-btn" style="padding:5px 10px; font-size:12px;" id="wPomoToggle">${pomoRunning ? L10N.t('暂停') : L10N.t('开始')}</button>
          <button class="btn glass-btn" style="padding:5px 10px; font-size:12px;" id="wPomoReset">重置</button>
        </div>
      `;
      const timeEl = card.querySelector('#wPomoTime');
      const toggleBtn = card.querySelector('#wPomoToggle');
      const resetBtn = card.querySelector('#wPomoReset');
      toggleBtn.onclick = (e) => {
        e.stopPropagation();
        if (pomoRunning) {
          clearInterval(pomoTimer);
          pomoRunning = false;
          toggleBtn.textContent = L10N.t('开始');
        } else {
          pomoRunning = true;
          toggleBtn.textContent = L10N.t('暂停');
          pomoTimer = setInterval(() => {
            if (pomoRemaining > 0) {
              pomoRemaining--;
              if (timeEl) timeEl.textContent = fmt(pomoRemaining);
            } else {
              clearInterval(pomoTimer);
              pomoRunning = false;
              if (toggleBtn) toggleBtn.textContent = L10N.t('开始');
            }
          }, 1000);
        }
      };
      resetBtn.onclick = (e) => {
        e.stopPropagation();
        clearInterval(pomoTimer);
        pomoRunning = false;
        pomoRemaining = 25 * 60;
        timeEl.textContent = fmt(pomoRemaining);
        toggleBtn.textContent = L10N.t('开始');
      };
      return;
    }

    if (widgetId === 'news') {
      const NEWS_CATS = [
        { label: L10N.t('热点'), query: '今日热点新闻' },
        { label: L10N.t('科技'), query: '今日科技新闻' },
        { label: 'AI', query: '人工智能 AI 最新新闻' },
        { label: L10N.t('财经'), query: '今日财经新闻' }
      ];
      let activeCat = NEWS_CATS[0];
      card.innerHTML = L10N.tpl`
        <div class="widget-header">
          <span>📰 每日新闻</span>
          <div class="news-tabs">
            ${NEWS_CATS.map((c, i) => `<button type="button" class="news-tab ${i === 0 ? 'active' : ''}" data-idx="${i}">${c.label}</button>`).join('')}
            <button type="button" class="news-tab news-refresh" title="刷新新闻">↻</button>
          </div>
        </div>
        <div class="news-list" id="wNewsList"><div class="news-empty">正在读取配置的资讯接口...</div></div>
      `;
      const listEl = card.querySelector('#wNewsList');
      let scrollHideTimer = null;
      listEl.addEventListener('scroll', () => {
        listEl.classList.add('is-scrolling');
        clearTimeout(scrollHideTimer);
        scrollHideTimer = setTimeout(() => listEl.classList.remove('is-scrolling'), 1000);
      }, { passive: true });
      const loadNews = async (force = false) => {
        listEl.innerHTML = L10N.t('<div class="news-empty">加载中...</div>');
        try {
          const url = `/api/daily-news?q=${encodeURIComponent(activeCat.query)}${force ? '&refresh=1' : ''}`;
          const res = await fetch(url);
          const data = await res.json();
          if(!res.ok){listEl.textContent=data.error||L10N.t('请先配置资讯模块');return;}
          const items = data.items || [];
          if (items.length === 0) {
            listEl.innerHTML = L10N.t('<div class="news-empty">暂无新闻结果，点击右上角 ↻ 重试</div>');
            return;
          }
          listEl.innerHTML = items.map((it) => `
            <a class="news-item" href="${escapeHtml(it.url)}" target="_blank" rel="noopener" title="${escapeHtml(it.content || it.title)}">
              <span class="news-item-title">${escapeHtml(it.title)}</span>
              <span class="news-item-src">${escapeHtml(it.source || L10N.t('新闻'))}</span>
            </a>
          `).join('');
        } catch {
          listEl.innerHTML = L10N.t('<div class="news-empty">获取失败，请检查资讯模块配置</div>');
        }
      };
      card.querySelectorAll('.news-tab[data-idx]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const idx = parseInt(btn.dataset.idx, 10);
          activeCat = NEWS_CATS[idx];
          card.querySelectorAll('.news-tab[data-idx]').forEach((b) => b.classList.toggle('active', b === btn));
          loadNews(false);
        };
      });
      card.querySelector('.news-refresh').onclick = (e) => {
        e.stopPropagation();
        loadNews(true);
      };
      loadNews(false);
      return;
    }

    if (widgetId === 'files') {
      card.innerHTML = L10N.tpl`
        <div class="widget-header">
          <span>📁 文件快传</span>
          <div class="news-tabs">
            <label class="news-tab active" style="cursor:pointer;">
              ＋ 上传
              <input type="file" id="wFileUploadInput" multiple hidden />
            </label>
            <button type="button" class="news-tab" id="wFileRefresh" title="刷新列表">↻</button>
          </div>
        </div>
        <div class="news-list" id="wFileList"><div class="news-empty">加载中...</div></div>
      `;
      const listEl = card.querySelector('#wFileList');
      const fileInput = card.querySelector('#wFileUploadInput');

      const loadFiles = async () => {
        try {
          const res = await fetch(`/api/files?_=${Date.now()}`, { cache: 'no-store' });
          const data = await res.json();
          const files = data.files || [];
          if (files.length === 0) {
            listEl.innerHTML = L10N.t('<div class="news-empty">暂无文件，点击「＋ 上传」或拖拽文件到此处</div>');
            return;
          }
          listEl.innerHTML = files.map((f) => L10N.tpl`
            <div class="news-item">
              <a class="news-item-title" style="color:inherit; text-decoration:none;" href="/api/files/download?name=${encodeURIComponent(f.name)}" title="点击下载 ${escapeHtml(f.name)}">
                📄 ${escapeHtml(f.name)}
              </a>
              <span class="news-item-src">${formatBytes(f.size)}</span>
              <a class="news-tab" style="text-decoration:none;" href="/api/files/download?name=${encodeURIComponent(f.name)}" title="下载">⬇</a>
              <button type="button" class="news-tab w-file-del" data-name="${escapeHtml(f.name)}" title="删除">×</button>
            </div>
          `).join('');
          listEl.querySelectorAll('.w-file-del').forEach((btn) => {
            btn.onclick = async (e) => {
              e.stopPropagation();
              await fetch(`/api/files?name=${encodeURIComponent(btn.dataset.name)}`, { method: 'DELETE' });
              loadFiles();
            };
          });
        } catch {
          listEl.innerHTML = L10N.t('<div class="news-empty">获取文件列表失败</div>');
        }
      };

      const uploadFiles = async (fileList) => {
        const files = Array.from(fileList || []);
        if (files.length === 0) return;
        for (const file of files) {
          await new Promise((resolve) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', `/api/files/upload?name=${encodeURIComponent(file.name)}`);
            xhr.upload.onprogress = (ev) => {
              if (ev.lengthComputable) {
                const pct = Math.round((ev.loaded / ev.total) * 100);
                listEl.innerHTML = L10N.tpl`<div class="news-empty">正在上传 ${escapeHtml(file.name)} (${pct}%)...</div>`;
              }
            };
            xhr.onload = () => resolve();
            xhr.onerror = () => resolve();
            xhr.send(file);
          });
        }
        loadFiles();
      };

      fileInput.onchange = (e) => {
        uploadFiles(e.target.files);
        e.target.value = '';
      };
      card.querySelector('#wFileRefresh').onclick = (e) => {
        e.stopPropagation();
        loadFiles();
      };
      card.addEventListener('dragover', (e) => {
        e.preventDefault();
        card.style.borderColor = 'rgba(56, 189, 248, 0.75)';
      });
      card.addEventListener('dragleave', () => {
        card.style.borderColor = '';
      });
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        card.style.borderColor = '';
        if (e.dataTransfer?.files?.length) uploadFiles(e.dataTransfer.files);
      });
      loadFiles();
      return;
    }

    if (widgetId === 'clipboard') {
      card.innerHTML = L10N.tpl`
        <div class="widget-header">
          <span>📋 云剪贴板</span>
          <div class="news-tabs">
            <button type="button" class="news-tab" id="wCbClear" title="清空">清空</button>
            <button type="button" class="news-tab" id="wCbRefresh" title="刷新">↻</button>
          </div>
        </div>
        <form id="wCbForm" style="display:flex; gap:6px; margin-bottom:2px;">
          <input id="wCbInput" type="text" placeholder="输入或粘贴文本发送到云剪贴板..." style="flex:1; min-width:0; background:rgba(0,0,0,0.25); border:1px solid rgba(255,255,255,0.14); border-radius:8px; padding:4px 8px; color:#fff; font-size:12px; outline:none;" />
          <button type="submit" class="news-tab active" style="padding:4px 10px; font-size:11.5px;">发送</button>
        </form>
        <div class="news-list" id="wCbList"><div class="news-empty">加载中...</div></div>
      `;
      const listEl = card.querySelector('#wCbList');
      const inputEl = card.querySelector('#wCbInput');
      const copyTextSafe = async (txt) => {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(txt);
            return true;
          }
        } catch {}
        const ta = document.createElement('textarea');
        ta.value = txt;
        ta.style.cssText = 'position:fixed; left:-9999px; top:0;';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch {}
        ta.remove();
        return ok;
      };

      const renderList = (items) => {
        if (!items || items.length === 0) {
          listEl.innerHTML = L10N.t('<div class="news-empty">暂无剪贴板记录</div>');
          return;
        }
        listEl.innerHTML = items.map((it) => L10N.tpl`
          <div class="news-item">
            <span class="news-item-title" title="${escapeHtml(it.text)}">${escapeHtml(it.text)}</span>
            <button type="button" class="news-tab w-cb-copy" data-id="${escapeHtml(it.id)}">复制</button>
            <button type="button" class="news-tab w-cb-del" data-id="${escapeHtml(it.id)}" title="删除">×</button>
          </div>
        `).join('');
        listEl.querySelectorAll('.w-cb-copy').forEach((btn) => {
          btn.onclick = async (e) => {
            e.stopPropagation();
            const found = items.find((x) => x.id === btn.dataset.id);
            if (!found) return;
            await copyTextSafe(found.text);
            const old = btn.textContent;
            btn.textContent = '✓';
            btn.classList.add('active');
            setTimeout(() => { btn.textContent = old; btn.classList.remove('active'); }, 1200);
          };
        });
        listEl.querySelectorAll('.w-cb-del').forEach((btn) => {
          btn.onclick = async (e) => {
            e.stopPropagation();
            const res = await fetch(`/api/clipboard?id=${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
            const d = await res.json();
            renderList(d.items || []);
          };
        });
      };

      const loadCb = async () => {
        try {
          const res = await fetch(`/api/clipboard?_=${Date.now()}`, { cache: 'no-store' });
          const d = await res.json();
          renderList(d.items || []);
        } catch {
          listEl.innerHTML = L10N.t('<div class="news-empty">加载失败</div>');
        }
      };

      card.querySelector('#wCbForm').onsubmit = async (e) => {
        e.preventDefault();
        const text = inputEl.value.trim();
        if (!text) return;
        inputEl.value = '';
        const device = /iPhone|iPad|Android/i.test(navigator.userAgent) ? L10N.t('手机') : L10N.t('电脑');
        const res = await fetch('/api/clipboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, from: device })
        });
        const d = await res.json();
        renderList(d.items || []);
      };
      card.querySelector('#wCbRefresh').onclick = (e) => { e.stopPropagation(); loadCb(); };
      card.querySelector('#wCbClear').onclick = async (e) => {
        e.stopPropagation();
        const res = await fetch('/api/clipboard?all=1', { method: 'DELETE' });
        const d = await res.json();
        renderList(d.items || []);
      };
      loadCb();
      return;
    }

    function normalizePluginPayload(raw, plugin) {
      let src = raw;
      if (src && typeof src === 'object' && !Array.isArray(src)) {
        if (Array.isArray(src.data)) src = { ...src, _rows: src.data };
        else if (Array.isArray(src.items)) src = { ...src, _rows: src.items };
        else if (Array.isArray(src.rows)) src = { ...src, _rows: src.rows };
      } else if (Array.isArray(src)) {
        src = { _rows: src };
      } else {
        src = {};
      }

      const rawRows = src._rows || [];
      let columns = Array.isArray(src.columns) ? src.columns : [];
      let rows = [];

      if (rawRows.length > 0 && Array.isArray(rawRows[0])) {
        if (columns.length === 0) {
          columns = rawRows[0].map((_, idx) => L10N.tpl`列${idx + 1}`);
        }
        rows = rawRows;
      } else if (rawRows.length > 0 && typeof rawRows[0] === 'object') {
        if (columns.length === 0) {
          columns = Object.keys(rawRows[0]);
        }
        rows = rawRows.map((obj) => columns.map((c) => obj[c] ?? ''));
      }

      let labels = Array.isArray(src.labels) ? src.labels : [];
      let series = Array.isArray(src.series) ? src.series : [];

      if (series.length === 0 && rawRows.length > 0 && typeof rawRows[0] === 'object' && !Array.isArray(rawRows[0])) {
        const keys = Object.keys(rawRows[0]);
        const labelKey = keys.find((k) => typeof rawRows[0][k] === 'string') || keys[0];
        const numKeys = keys.filter((k) => k !== labelKey && !Number.isNaN(Number(rawRows[0][k])));
        if (labels.length === 0) labels = rawRows.map((r) => String(r[labelKey] ?? ''));
        series = numKeys.map((k) => ({
          name: k,
          data: rawRows.map((r) => Number(r[k]) || 0)
        }));
      }

      // Keep only the latest sample per label when a feed stacks every historical
      // timestamp into one chart (e.g. switch/firewall traffic). Collapse only
      // when duplicates dominate, so genuinely repeated names are preserved.
      if (labels.length >= 4 && series.length > 0) {
        const uniqCount = new Set(labels.map((l) => String(l))).size;
        if (uniqCount >= 2 && labels.length >= uniqCount * 2) {
          const lastIdx = new Map();
          labels.forEach((l, i) => lastIdx.set(String(l), i));
          const keep = [];
          for (let i = 0; i < labels.length; i++) {
            if (lastIdx.get(String(labels[i])) === i) keep.push(i);
          }
          labels = keep.map((i) => labels[i]);
          series = series.map((s) => ({ ...s, data: keep.map((i) => Number((s.data || [])[i]) || 0) }));
        }
      }

      const kpi = src.kpi || (series[0]?.data?.length ? {
        value: series[0].data[series[0].data.length - 1],
        unit: src.unit || '',
        delta: src.delta || ''
      } : null);

      return {
        title: src.title || plugin.title,
        chartType: src.chartType || plugin.chartType || 'line',
        kpi,
        labels,
        series,
        columns,
        rows,
        rawText: src.rawText || ''
      };
    }

    function renderChartSvg(containerEl, norm, chartType) {
      containerEl.innerHTML = '';
      const series = norm.series || [];
      const labels = norm.labels || [];
      if (series.length === 0 || !Array.isArray(series[0].data) || series[0].data.length === 0) {
        containerEl.innerHTML = L10N.t('<div class="news-empty">暂无图表数值</div>');
        return;
      }

      const tooltip = document.createElement('div');
      tooltip.className = 'dp-chart-tooltip hidden';
      containerEl.appendChild(tooltip);

      if (chartType === 'donut') {
        const vals = series[0].data.map((v) => Math.max(0, Number(v) || 0));
        const total = vals.reduce((a, b) => a + b, 0) || 1;
        const r = 34, cx = 50, cy = 50, circ = 2 * Math.PI * r;
        let offset = 0;
        const arcs = vals.map((v, idx) => {
          const frac = v / total;
          const dash = frac * circ;
          const color = CHART_COLORS[idx % CHART_COLORS.length];
          const lbl = labels[idx] || L10N.tpl`项 ${idx + 1}`;
          const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="14" stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" data-tip="${escapeHtml(lbl)}: ${v} (${Math.round(frac * 100)}%)" style="cursor:pointer; transition:opacity 0.15s;" />`;
          offset += dash;
          return el;
        }).join('');
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 100 100');
        svg.style.maxHeight = '100%';
        svg.innerHTML = `<g transform="rotate(-90 50 50)">${arcs}</g><text x="50" y="53" text-anchor="middle" fill="#f8fafc" font-size="11" font-weight="700">${total}</text>`;
        svg.querySelectorAll('circle').forEach((c) => {
          c.addEventListener('mouseenter', () => {
            tooltip.textContent = c.dataset.tip;
            tooltip.classList.remove('hidden');
          });
          c.addEventListener('mouseleave', () => tooltip.classList.add('hidden'));
        });
        containerEl.appendChild(svg);
        return;
      }

      const allVals = series.flatMap((s) => (s.data || []).map((v) => Number(v) || 0));
      let minV = Math.min(...allVals);
      let maxV = Math.max(...allVals);
      if (chartType === 'bar') minV = Math.min(0, minV);
      // Guard against one corrupt spike flattening every other bar.
      const finiteVals = allVals.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
      if (finiteVals.length >= 5) {
        const base = Math.abs(finiteVals[Math.floor(finiteVals.length / 2)]) + 1;
        if (maxV > base * 100) {
          const sane = finiteVals.filter((v) => v <= base * 20);
          maxV = Math.max(minV + 1, sane.length ? Math.max(...sane) * 1.15 : base * 20);
        }
      }
      if (maxV === minV) { maxV = minV + 1; }

      // Lines use CSS pixels. The card may resize after the legend/table is mounted.
      const bar = chartType === 'bar';
      const width = containerEl.clientWidth, height = containerEl.clientHeight;
      const H = bar ? 120 : Math.max(1, height);
      const W = bar ? Math.max(200, Math.min(1400, Math.round(120 * (height ? width / height : 320 / 120)))) : Math.max(1, width);
      const padL = 8, padR = 8, padT = bar ? 12 : 9, padB = bar ? 18 : 22;
      const plotW = Math.max(1, W - padL - padR);
      const plotH = Math.max(1, H - padT - padB);
      const n = bar ? Math.max(1,series[0].data.length) : Math.max(1,...series.map(s => s.data?.length || 0));
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      if (bar) {
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
        svg.setAttribute('preserveAspectRatio', 'none');
      } else {
        svg.style.cssText = 'position:absolute;inset:0;overflow:hidden;touch-action:pan-y';
        if (!containerEl._lineObserver) {
          containerEl._lineObserver = new ResizeObserver(() => {
            if (containerEl.isConnected && (containerEl.clientWidth !== containerEl._lineWidth ||
                containerEl.clientHeight !== containerEl._lineHeight)) {
              renderChartSvg(containerEl, norm, chartType);
            }
          });
          containerEl._lineObserver.observe(containerEl);
        }
        containerEl._lineWidth = width;
        containerEl._lineHeight = height;
      }

      // Subtle grid lines
      let gridHtml = '';
      for (let g = 0; g <= 2; g++) {
        const gy = padT + (plotH * g) / 2;
        gridHtml += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="rgba(255,255,255,0.08)" stroke-width="1" />`;
      }

      if (chartType === 'bar') {
        const groupW = plotW / n;
        const sCount = series.length;
        const barW = Math.max(4, Math.min(24, (groupW * 0.72) / sCount));
        let bars = '';
        series.forEach((s, si) => {
          const color = CHART_COLORS[si % CHART_COLORS.length];
          (s.data || []).forEach((val, idx) => {
            const v = Number(val) || 0;
            const vp = Math.min(v, maxV);
            const h = Math.max(2, ((vp - minV) / (maxV - minV)) * plotH);
            const x = padL + idx * groupW + (groupW - barW * sCount) / 2 + si * barW;
            const y = padT + plotH - h;
            const lbl = labels[idx] || `#${idx + 1}`;
            bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${color}" opacity="0.88" data-tip="${escapeHtml(s.name || '')} ${escapeHtml(lbl)}: ${v}" style="cursor:pointer;" />`;
          });
        });
        svg.innerHTML = gridHtml + bars;
        svg.querySelectorAll('rect').forEach((r) => {
          r.addEventListener('mouseenter', () => {
            tooltip.textContent = r.dataset.tip;
            tooltip.classList.remove('hidden');
          });
          r.addEventListener('mouseleave', () => tooltip.classList.add('hidden'));
        });
        containerEl.appendChild(svg);
        return;
      }

      // Line / Area / KPI sparkline
      const defs = series.map((_, si) => {
        const c = CHART_COLORS[si % CHART_COLORS.length];
        return `<linearGradient id="dpGrad-${si}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${c}" stop-opacity="0.38"/><stop offset="100%" stop-color="${c}" stop-opacity="0.02"/></linearGradient>`;
      }).join('');

      let paths = '';
      const traces = [];
      const spacing = plotW / Math.max(1, n - 1);
      let dots = '';
      series.forEach((s, si) => {
        const color = CHART_COLORS[si % CHART_COLORS.length];
        const pts = (s.data || []).map((val, idx) => {
          const v = Number(val) || 0;
          const vp = Math.min(v, maxV);
          const x = n === 1 ? padL + plotW / 2 : padL + (idx / (n - 1)) * plotW;
          const y = padT + plotH - ((vp - minV) / (maxV - minV)) * plotH;
          return { x, y, v, lbl: labels[idx] || `#${idx + 1}` };
        });
        const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        if (si === 0 && pts.length > 1) {
          const areaD = `${lineD} L${pts[pts.length - 1].x.toFixed(1)},${padT + plotH} L${pts[0].x.toFixed(1)},${padT + plotH} Z`;
          paths += `<path d="${areaD}" fill="url(#dpGrad-0)" />`;
        }
        paths += `<path d="${lineD}" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />`;
        traces.push({pts, color, name:s.name || ''});
        // Keep every sample in the polyline, only reduce permanent markers.
        const markers = spacing >= 12 ? pts : pts.slice(-1);
        for (const p of markers) {
          dots += '<circle cx="' + p.x + '" cy="' + p.y + '" r="2" fill="' + color + '" stroke="#112238" stroke-width="0.8"/>';
        }
      });

      const firstLbl = labels[0] || '';
      const lastLbl = labels.length > 1 ? labels[labels.length - 1] : '';
      svg.innerHTML = '<defs>' + defs + '</defs>' + gridHtml + paths + dots;
      const ns = svg.namespaceURI;
      const axis = (x, anchor, label) => {
        const text = document.createElementNS(ns, 'text');
        text.setAttribute('x', x);
        text.setAttribute('y', H - 4);
        text.setAttribute('text-anchor', anchor);
        text.setAttribute('font-size', '11');
        text.setAttribute('fill', 'rgba(241,245,249,.72)');
        text.textContent = label;
        svg.appendChild(text);
        return text;
      };
      const left = axis(padL, 'start', firstLbl);
      const right = axis(W - padR, 'end', lastLbl);
      const focus = document.createElementNS(ns, 'circle');
      focus.setAttribute('r', '3.2');
      focus.setAttribute('stroke', '#fff');
      focus.setAttribute('stroke-width', '1.2');
      svg.appendChild(focus);
      const hide = () => {
        focus.style.display = 'none';
        tooltip.classList.add('hidden');
      };
      hide();
      const inspect = e => {
        const rect = svg.getBoundingClientRect();
        const x = (e.clientX - rect.left) * W / rect.width;
        const y = (e.clientY - rect.top) * H / rect.height;
        const idx = Math.max(0, Math.min(n - 1, Math.round((x - padL) / spacing)));
        let nearest, distance = Infinity;
        for (const trace of traces) {
          const p = trace.pts[idx];
          if (p && Math.abs(p.y - y) < distance) {
            nearest = trace;
            distance = Math.abs(p.y - y);
          }
        }
        if (!nearest) return hide();
        const p = nearest.pts[idx];
        focus.setAttribute('cx', p.x);
        focus.setAttribute('cy', p.y);
        focus.setAttribute('fill', nearest.color);
        focus.style.display = '';
        tooltip.textContent = (nearest.name + ' ' + p.lbl + ': ' + p.v).trim();
        tooltip.style.maxWidth = '95%';
        tooltip.style.overflowWrap = 'anywhere';
        tooltip.style.top = p.y < H / 2 ? 'auto' : '4px';
        tooltip.style.bottom = p.y < H / 2 ? '22px' : 'auto';
        tooltip.classList.remove('hidden');
      };
      svg.addEventListener('pointermove', inspect);
      svg.addEventListener('pointerdown', inspect);
      svg.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hide(); });
      svg.addEventListener('pointercancel', hide);
      svg.addEventListener('pointerup', e => {
        if (e.pointerType === 'touch') {
          clearTimeout(svg._tipTimeout);
          svg._tipTimeout = setTimeout(hide, 2600);
        }
      });
      containerEl.appendChild(svg);
      if (left.getComputedTextLength() + right.getComputedTextLength() + 8 > plotW) left.remove();

    }

    function formatCellBadge(val) {
      const str = String(val ?? '');
      const lower = str.toLowerCase();
      if (['ok', 'online', 'success', 'healthy', '正常', '在线', '成功', '完成'].includes(lower)) {
        return `<span class="dp-badge ok">${escapeHtml(str)}</span>`;
      }
      if (['error', 'fail', 'failed', 'offline', 'down', '异常', '离线', '失败'].includes(lower)) {
        return `<span class="dp-badge err">${escapeHtml(str)}</span>`;
      }
      if (['warn', 'warning', 'pending', '警告', '等待', '进行中'].includes(lower)) {
        return `<span class="dp-badge warn">${escapeHtml(str)}</span>`;
      }
      return escapeHtml(str);
    }

    function renderReportTable(wrapEl, norm, maxRows = 50, searchKeyword = '') {
      const cols = norm.columns || [];
      let rows = norm.rows || [];
      if (cols.length === 0) {
        wrapEl.innerHTML = norm.rawText
          ? `<div style="padding:8px; font-size:12px; white-space:pre-wrap;">${escapeHtml(norm.rawText)}</div>`
          : L10N.t('<div class="news-empty">暂无报表数据</div>');
        return;
      }
      const kw = searchKeyword.trim().toLowerCase();
      if (kw) {
        rows = rows.filter((r) => r.some((cell) => String(cell ?? '').toLowerCase().includes(kw)));
      }
      const shown = rows.slice(0, maxRows);
      wrapEl.innerHTML = `
        <table class="dp-table">
          <thead><tr>${cols.map((c, idx) => `<th data-col="${idx}">${escapeHtml(c)}</th>`).join('')}</tr></thead>
          <tbody>
            ${shown.length === 0
              ? L10N.tpl`<tr><td colspan="${cols.length}" style="text-align:center; color:var(--text-muted); padding:16px;">无匹配记录</td></tr>`
              : shown.map((r) => `<tr>${cols.map((_, ci) => `<td title="${escapeHtml(String(r[ci] ?? ''))}">${formatCellBadge(r[ci])}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      `;
      let sortCol = -1, sortAsc = true;
      wrapEl.querySelectorAll('th[data-col]').forEach((th) => {
        th.onclick = (e) => {
          e.stopPropagation();
          const ci = parseInt(th.dataset.col, 10);
          sortAsc = sortCol === ci ? !sortAsc : true;
          sortCol = ci;
          const sorted = [...rows].sort((a, b) => {
            const va = a[ci], vb = b[ci];
            const na = Number(va), nb = Number(vb);
            if (!Number.isNaN(na) && !Number.isNaN(nb) && va !== '' && vb !== '') {
              return sortAsc ? na - nb : nb - na;
            }
            return sortAsc ? String(va ?? '').localeCompare(String(vb ?? '')) : String(vb ?? '').localeCompare(String(va ?? ''));
          });
          norm.rows = sorted;
          renderReportTable(wrapEl, norm, maxRows, searchKeyword);
        };
      });
    }

    function openDataPluginModal(plugin, norm, onRefresh, initialSearch = '') {
      document.querySelectorAll('.dp-modal-overlay').forEach((el) => el.remove());
      const overlay = document.createElement('div');
      overlay.className = 'dp-modal-overlay';
      overlay.innerHTML = L10N.tpl`
        <div class="dp-modal-card glass-modal">
          <div class="modal-header" style="padding:0 0 8px 0; border-bottom:1px solid rgba(255,255,255,0.12);">
            <h2>${plugin.type === 'report' ? '📋' : '📊'} ${escapeHtml(norm.title || plugin.title)}</h2>
            <div style="display:flex; gap:8px; align-items:center;">
              <button type="button" class="btn glass-btn dp-modal-refresh" style="padding:5px 10px; font-size:12px;">↻ 刷新</button>
              ${(norm.rows || []).length > 0 ? L10N.t('<button type="button" class="btn glass-btn dp-modal-csv" style="padding:5px 10px; font-size:12px;">⬇ 导出 CSV</button>') : ''}
              <button class="modal-close" style="font-size:22px;">&times;</button>
            </div>
          </div>
          ${(norm.rows || []).length > 0 ? L10N.t('<input type="text" class="dp-modal-search" placeholder="搜索过滤报表行..." style="background:rgba(0,0,0,0.28); border:1px solid rgba(255,255,255,0.16); border-radius:10px; padding:7px 12px; color:#fff; font-size:13px; outline:none;" />') : ''}
          ${(norm.series || []).length > 0 ? '<div class="dp-svg-wrap" style="flex:0 0 auto; min-height:200px; max-height:240px;"></div>' : ''}
          ${(norm.rows || []).length > 0 ? `<div class="dp-table-wrap" style="flex:1; min-height:200px; max-height:${(norm.series || []).length > 0 ? 'calc(90vh - 380px)' : 'calc(90vh - 165px)'};"></div>` : ''}
        </div>
      `;
      document.body.appendChild(overlay);
      overlay.querySelector('.modal-close').onclick = () => overlay.remove();
      overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

      const svgWrap = overlay.querySelector('.dp-svg-wrap');
      if (svgWrap) renderChartSvg(svgWrap, norm, norm.chartType);

      const tblWrap = overlay.querySelector('.dp-table-wrap');
      const searchEl = overlay.querySelector('.dp-modal-search');
      if (searchEl && initialSearch) searchEl.value = initialSearch;
      if (tblWrap) renderReportTable(tblWrap, norm, 500, initialSearch || '');

      if (searchEl && tblWrap) {
        searchEl.oninput = () => renderReportTable(tblWrap, norm, 500, searchEl.value);
      }
      const csvBtn = overlay.querySelector('.dp-modal-csv');
      if (csvBtn) {
        csvBtn.onclick = () => {
          const lines = [norm.columns, ...norm.rows].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
          const blob = new Blob(['\ufeff' + lines], { type: 'text/csv;charset=utf-8;' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `${plugin.title || 'report'}.csv`;
          a.click();
        };
      }
      overlay.querySelector('.dp-modal-refresh').onclick = async () => {
        const fresh = await onRefresh();
        if (fresh) {
          overlay.remove();
          openDataPluginModal(plugin, fresh, onRefresh, searchEl ? searchEl.value : initialSearch);
        }
      };
    }
    window.__dpNormalize = normalizePluginPayload;
    window.__dpOpenModal = openDataPluginModal;

    const dp = (config.widgets?.dataPlugins || []).find((p) => p.id === widgetId);
    if (dp) {
      const slotSize = normalizeSize(dp.size || '2x2');
      card.innerHTML = L10N.tpl`
        <div class="widget-header">
          <span>${dp.type === 'report' ? '📋' : '📊'} ${escapeHtml(dp.title)}</span>
          <div class="news-tabs">
            <button type="button" class="news-tab dp-search-toggle hidden" title="搜索本报表">🔍</button>
            <button type="button" class="news-tab dp-expand" title="放大详情">⤢</button>
            <button type="button" class="news-tab dp-refresh" title="立即刷新">↻</button>
          </div>
        </div>
        <div class="dp-card-body"><div class="news-empty">正在请求数据...</div></div>
        <div class="dp-footer-meta"><span class="dp-meta-time">--</span><span>${Number(dp.refreshSec) > 0 ? L10N.tpl`${dp.refreshSec}s 自动更新` : L10N.t('手动更新')}</span></div>
      `;
      const bodyEl = card.querySelector('.dp-card-body');
      const timeEl = card.querySelector('.dp-meta-time');
      const searchToggleBtn = card.querySelector('.dp-search-toggle');
      let latestNorm = null;
      let inlineSearchEl = null;
      let inlineTblWrap = null;

      const fetchAndRender = async (force = false) => {
        try {
          const res = await fetch(`/api/data-plugin/fetch?id=${encodeURIComponent(dp.id)}${force ? '&refresh=1' : ''}`, { cache: 'no-store' });
          const payload = await res.json();
          if (!res.ok || !payload.ok) throw new Error(payload.error || L10N.t('请求失败'));
          latestNorm = normalizePluginPayload(payload.data, dp);
          bodyEl.innerHTML = '';

          if (latestNorm.kpi) {
            const deltaStr = String(latestNorm.kpi.delta || '');
            const trendCls = deltaStr.startsWith('+') ? 'up' : deltaStr.startsWith('-') ? 'down' : '';
            const kpiRow = document.createElement('div');
            kpiRow.className = 'dp-kpi-row';
            kpiRow.innerHTML = `
              <span class="dp-kpi-val">${escapeHtml(latestNorm.kpi.value)}</span>
              ${latestNorm.kpi.unit ? `<span class="dp-kpi-unit">${escapeHtml(latestNorm.kpi.unit)}</span>` : ''}
              ${deltaStr ? `<span class="dp-kpi-delta ${trendCls}">${escapeHtml(deltaStr)}</span>` : ''}
            `;
            bodyEl.appendChild(kpiRow);
          }

          const showTable = dp.type === 'report' || (latestNorm.rows.length > 0 && ['4x2', '4x4', '3x2'].includes(slotSize));
          const showChart = dp.type === 'chart' || (latestNorm.series.length > 0 && latestNorm.chartType !== 'table');

          if (showChart && latestNorm.series.length > 0) {
            const svgWrap = document.createElement('div');
            svgWrap.className = 'dp-svg-wrap';
            bodyEl.appendChild(svgWrap);
            renderChartSvg(svgWrap, latestNorm, dp.chartType || latestNorm.chartType);
            if (latestNorm.series.length > 1 || (dp.chartType === 'donut' && latestNorm.labels.length > 0)) {
              const leg = document.createElement('div');
              leg.className = 'dp-legend';
              const names = dp.chartType === 'donut' ? latestNorm.labels.slice(0, 5) : latestNorm.series.map((s) => s.name);
              leg.innerHTML = names.map((nm, i) => `<span class="dp-legend-item"><span class="dp-legend-dot" style="background:${CHART_COLORS[i % CHART_COLORS.length]}"></span>${escapeHtml(nm)}</span>`).join('');
              bodyEl.appendChild(leg);
            }
          }

          window.__dpCache = window.__dpCache || {};
          window.__dpCache[dp.id] = { plugin: dp, norm: latestNorm, openModal: (kw = '') => openDataPluginModal(dp, latestNorm, () => fetchAndRender(true), kw) };

          if (searchToggleBtn) {
            searchToggleBtn.classList.toggle('hidden', !latestNorm.rows || latestNorm.rows.length === 0);
          }

          if (showTable) {
            inlineSearchEl = document.createElement('input');
            inlineSearchEl.type = 'text';
            inlineSearchEl.className = 'dp-inline-search hidden';
            inlineSearchEl.placeholder = L10N.t('过滤当前报表行...');
            bodyEl.appendChild(inlineSearchEl);

            inlineTblWrap = document.createElement('div');
            inlineTblWrap.className = 'dp-table-wrap';
            bodyEl.appendChild(inlineTblWrap);
            const defaultMax = slotSize === '4x4' ? 40 : 12;
            renderReportTable(inlineTblWrap, latestNorm, defaultMax);
            inlineSearchEl.oninput = () => {
              const kw = inlineSearchEl.value;
              renderReportTable(inlineTblWrap, latestNorm, kw.trim() ? 100 : defaultMax, kw);
            };
          } else {
            inlineSearchEl = null;
            inlineTblWrap = null;
          }

          const dt = new Date(payload.fetchedAt || Date.now());
          const routeTag = payload.route === 'extranet'
            ? L10N.t('<span class="dp-route-badge extranet">外网</span>')
            : L10N.t('<span class="dp-route-badge intranet">内网</span>');
          timeEl.innerHTML = L10N.tpl`${routeTag} 更新于 ${dt.toLocaleTimeString(L10N.locale(), { hour12: false })}`;
          return latestNorm;
        } catch (err) {
          timeEl.innerHTML = L10N.t('<span class="dp-route-badge offline">离线</span> 连接失败');
          bodyEl.innerHTML = L10N.tpl`
            <div class="dp-empty-state">
              <div class="dp-empty-icon">📡</div>
              <div class="dp-empty-title">暂无数据 · 链接失败</div>
              <div class="dp-empty-desc">${escapeHtml(err.message)}</div>
              <button type="button" class="btn glass-btn dp-retry-btn">重新连接</button>
            </div>
          `;
          const retryBtn = bodyEl.querySelector('.dp-retry-btn');
          if (retryBtn) retryBtn.onclick = (e) => { e.stopPropagation(); fetchAndRender(true); };
          return null;
        }
      };

      if (searchToggleBtn) {
        searchToggleBtn.onclick = (e) => {
          e.stopPropagation();
          if (!latestNorm) return;
          if (inlineSearchEl) {
            const willShow = inlineSearchEl.classList.contains('hidden');
            inlineSearchEl.classList.toggle('hidden', !willShow);
            if (willShow) inlineSearchEl.focus();
            else {
              inlineSearchEl.value = '';
              if (inlineTblWrap) renderReportTable(inlineTblWrap, latestNorm, slotSize === '4x4' ? 40 : 12, '');
            }
          } else {
            openDataPluginModal(dp, latestNorm, () => fetchAndRender(true));
          }
        };
      }
      card.querySelector('.dp-refresh').onclick = (e) => {
        e.stopPropagation();
        fetchAndRender(true);
      };
      card.querySelector('.dp-expand').onclick = (e) => {
        e.stopPropagation();
        if (latestNorm) openDataPluginModal(dp, latestNorm, () => fetchAndRender(true), inlineSearchEl ? inlineSearchEl.value : '');
      };
      fetchAndRender(false);

      const sec = Number(dp.refreshSec || 0);
      if (sec > 0) {
        const timer = setInterval(() => {
          if (!document.hidden && card.isConnected) fetchAndRender(false);
        }, Math.max(5, sec) * 1000);
        card._dpTimer = timer;
      }
      return;
    }

    const cw = (config.widgets?.customWidgets || []).find((w) => w.id === widgetId);
    if (cw) {
      card.innerHTML = L10N.tpl`<div class="widget-header"><span>${escapeHtml(cw.title)}</span><span>自定义</span></div>`;
      const iframe = document.createElement('iframe');
      iframe.style.cssText = 'width:100%; flex:1; border:none; border-radius:10px; background:rgba(255,255,255,0.06);';
      if (cw.kind === 'iframe') {
        if(cw.aiGenerated)iframe.sandbox="allow-scripts";
      iframe.src = resolveUrl(cw.source);
      } else {
        iframe.sandbox = cw.aiGenerated ? 'allow-scripts' : 'allow-scripts allow-forms';
        iframe.srcdoc = cw.aiGenerated ? aiWidgetDocument(cw.source) : cw.source;
      }
      card.appendChild(iframe);
    }
  }

  let currentEditMode = false;

  function renderWidgets(config, saveConfig, resolveUrl, isEditMode = currentEditMode) {
    renderWidgetBody('__init__', null, config, resolveUrl);
    currentEditMode = Boolean(isEditMode);
    const container = document.getElementById('widgetsContainer');
    container.querySelectorAll('.widget-card').forEach((c) => { if (c._dpTimer) clearInterval(c._dpTimer); });
    container.innerHTML = '';
    container.classList.toggle('editing', currentEditMode);
    clearInterval(clockTimer);
    clearInterval(statsTimer);

    const enabled = config.widgets?.enabled || [];
    const layout = ensureWidgetLayout(config);
    container.classList.toggle('empty-widgets', layout.length === 0);

    // Render fixed-size & resizable widget slots + iPhone-style Smart Stacks
    layout.forEach((slot) => {
      if (!slot.items || slot.items.length === 0) return;
      const slotSize = normalizeSize(slot.size);
      slot.size = slotSize;
      const slotEl = document.createElement('div');
      slotEl.className = `widget-slot widget-size-${slotSize}` + (slot.items.length > 1 ? ' is-stack' : '');
      slotEl.dataset.slotId = slot.id;

      const card = document.createElement('div');
      card.className = 'widget-card glass-panel';
      slotEl.appendChild(card);

      // Edit-mode size selector & magnetic drag-to-align
      if (currentEditMode) {
        const allowed = getAllowedSizesForSlot(slot, config);
        const toolbar = document.createElement('div');
        toolbar.className = 'widget-edit-toolbar';
        toolbar.innerHTML = L10N.tpl`<button type="button" class="widget-size-pill" title="调整组件大小">${formatSizeLabel(slotSize)} ⤢</button>`;
        const pillBtn = toolbar.querySelector('.widget-size-pill');
        pillBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const existingMenu = toolbar.querySelector('.widget-size-menu');
          if (existingMenu) { existingMenu.remove(); return; }
          container.querySelectorAll('.widget-size-menu').forEach((m) => m.remove());
          const menu = document.createElement('div');
          menu.className = 'widget-size-menu';
          menu.innerHTML = allowed.map((sz) => `<button type="button" class="widget-size-opt ${sz === slotSize ? 'active' : ''}" data-sz="${sz}">${formatSizeLabel(sz)}</button>`).join('');
          menu.querySelectorAll('.widget-size-opt').forEach((opt) => {
            opt.addEventListener('click', async (ev) => {
              ev.stopPropagation();
              slot.size = opt.dataset.sz;
              slot.items.forEach((id) => {
                const dp = (config.widgets?.dataPlugins || []).find((p) => p.id === id);
                if (dp) dp.size = slot.size;
                const cw = (config.widgets?.customWidgets || []).find((w) => w.id === id);
                if (cw) cw.size = slot.size;
              });
              await saveConfig();
              renderWidgets(config, saveConfig, resolveUrl, currentEditMode);
            });
          });
          toolbar.appendChild(menu);
        });
        slotEl.appendChild(toolbar);

        // Magnetic Drag-to-Snap & Smart-Stack Merge
        const startSlotDrag = (startX, startY) => {
          const rect = slotEl.getBoundingClientRect();
          const offsetX = startX - rect.left;
          const offsetY = startY - rect.top;
          let moved = false;
          let clone = null;
          let ghost = null;
          let guideV = null;
          let guideH = null;
          let targetIdx = layout.findIndex((s) => s.id === slot.id);
          let stackTargetId = null;
          let hoverStart = 0;
          let lastHoverId = null;

          const cleanup = () => {
            clone?.remove();
            ghost?.remove();
            guideV?.remove();
            guideH?.remove();
            slotEl.classList.remove('is-dragging');
            container.querySelectorAll('.widget-slot.stack-target').forEach((el) => {
              el.classList.remove('stack-target');
              el.querySelector('.widget-stack-hint')?.remove();
            });
          };

          const onMove = (cx, cy) => {
            if (!moved && Math.hypot(cx - startX, cy - startY) < 6) return;
            if (!moved) {
              moved = true;
              slotEl.classList.add('is-dragging');
              clone = slotEl.cloneNode(true);
              clone.className = 'widget-drag-clone';
              clone.style.width = `${rect.width}px`;
              clone.style.height = `${rect.height}px`;
              document.body.appendChild(clone);

              ghost = document.createElement('div');
              ghost.className = 'widget-snap-ghost';
              document.body.appendChild(ghost);

              guideV = document.createElement('div');
              guideV.className = 'snap-guide-v';
              document.body.appendChild(guideV);

              guideH = document.createElement('div');
              guideH.className = 'snap-guide-h';
              document.body.appendChild(guideH);
            }

            clone.style.left = `${cx - offsetX}px`;
            clone.style.top = `${cy - offsetY}px`;

            // Find closest slot for magnetic snap
            const peerEls = Array.from(container.querySelectorAll('.widget-slot'));
            let bestEl = slotEl;
            let bestDist = Infinity;
            let centerHitEl = null;

            peerEls.forEach((pe) => {
              const pr = pe.getBoundingClientRect();
              const pcx = pr.left + pr.width / 2;
              const pcy = pr.top + pr.height / 2;
              const dist = Math.hypot(cx - pcx, cy - pcy);
              if (dist < bestDist) {
                bestDist = dist;
                bestEl = pe;
              }
              if (pe !== slotEl && cx >= pr.left + pr.width * 0.2 && cx <= pr.right - pr.width * 0.2 && cy >= pr.top + pr.height * 0.2 && cy <= pr.bottom - pr.height * 0.2) {
                centerHitEl = pe;
              }
            });

            // Check steady hover over same-size peer for Smart Stack merge
            const hitSlot = centerHitEl ? layout.find((s) => s.id === centerHitEl.dataset.slotId) : null;
            if (hitSlot && hitSlot.size === slot.size) {
              if (lastHoverId !== hitSlot.id) {
                lastHoverId = hitSlot.id;
                hoverStart = Date.now();
              }
              if (Date.now() - hoverStart > 450) {
                stackTargetId = hitSlot.id;
              } else {
                stackTargetId = null;
              }
            } else {
              lastHoverId = null;
              stackTargetId = null;
            }

            peerEls.forEach((pe) => {
              const isStack = stackTargetId && pe.dataset.slotId === stackTargetId;
              pe.classList.toggle('stack-target', Boolean(isStack));
              const hint = pe.querySelector('.widget-stack-hint');
              if (isStack && !hint) {
                const h = document.createElement('div');
                h.className = 'widget-stack-hint';
                h.textContent = L10N.t('📚 松手叠放合并');
                pe.appendChild(h);
              } else if (!isStack && hint) {
                hint.remove();
              }
            });

            const snapRect = bestEl.getBoundingClientRect();
            ghost.style.left = `${snapRect.left}px`;
            ghost.style.top = `${snapRect.top}px`;
            ghost.style.width = `${snapRect.width}px`;
            ghost.style.height = `${snapRect.height}px`;
            guideV.style.left = `${snapRect.left}px`;
            guideH.style.top = `${snapRect.top}px`;

            targetIdx = layout.findIndex((s) => s.id === bestEl.dataset.slotId);
          };

          const onEnd = async () => {
            window.removeEventListener('mousemove', mm);
            window.removeEventListener('mouseup', mu);
            window.removeEventListener('touchmove', tm);
            window.removeEventListener('touchend', tu);
            cleanup();
            if (!moved) return;

            const srcIdx = layout.findIndex((s) => s.id === slot.id);
            if (stackTargetId) {
              const target = layout.find((s) => s.id === stackTargetId);
              if (target && target !== slot) {
                target.items.push(...slot.items);
                config.widgets.layout = layout.filter((s) => s.id !== slot.id);
                await saveConfig();
                renderWidgets(config, saveConfig, resolveUrl, currentEditMode);
                return;
              }
            }

            if (srcIdx !== -1 && targetIdx !== -1 && srcIdx !== targetIdx) {
              const [movedSlot] = layout.splice(srcIdx, 1);
              layout.splice(targetIdx, 0, movedSlot);
              await saveConfig();
              renderWidgets(config, saveConfig, resolveUrl, currentEditMode);
            }
          };

          const mm = (ev) => onMove(ev.clientX, ev.clientY);
          const mu = () => onEnd();
          const tm = (ev) => {
            if (ev.touches[0]) {
              ev.preventDefault();
              onMove(ev.touches[0].clientX, ev.touches[0].clientY);
            }
          };
          const tu = () => onEnd();

          window.addEventListener('mousemove', mm);
          window.addEventListener('mouseup', mu);
          window.addEventListener('touchmove', tm, { passive: false });
          window.addEventListener('touchend', tu);
        };

        slotEl.addEventListener('mousedown', (e) => {
          if (e.button !== 0 || e.target.closest('button, input, select, a, .widget-size-menu')) return;
          startSlotDrag(e.clientX, e.clientY);
        });
        slotEl.addEventListener('touchstart', (e) => {
          if (e.target.closest('button, input, select, a, .widget-size-menu')) return;
          if (e.touches[0]) startSlotDrag(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });
      }

      const renderActiveInSlot = (animate = false) => {
        if (slotEl._slotTimer) {
          clearInterval(slotEl._slotTimer);
          slotEl._slotTimer = null;
        }
        const idx = (slot.activeIndex || 0) % slot.items.length;
        slot.activeIndex = idx;
        renderWidgetBody(slot.items[idx], card, config, resolveUrl);
        if (animate) {
          card.classList.remove('widget-slide-in');
          card.offsetHeight;
          card.classList.add('widget-slide-in');
        }
        slotEl.querySelectorAll('.stack-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
      };

      const switchSlot = (delta) => {
        if (slot.items.length <= 1) return;
        slot.activeIndex = (slot.activeIndex + delta + slot.items.length) % slot.items.length;
        renderActiveInSlot(true);
        saveConfig();
      };

      if (slot.items.length > 1) {
        const dots = document.createElement('div');
        dots.className = 'stack-dots';
        slot.items.forEach((_, idx) => {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'stack-dot' + (idx === (slot.activeIndex || 0) ? ' active' : '');
          dot.title = L10N.t('切换叠放组件');
          dot.onclick = (e) => {
            e.stopPropagation();
            slot.activeIndex = idx;
            renderActiveInSlot(true);
            saveConfig();
          };
          dots.appendChild(dot);
        });
        slotEl.appendChild(dots);

        // Flip the stack only; never let the gesture scroll the page.
        // Small deltas (trackpad / high-resolution wheels) must also be
        // swallowed, otherwise the browser scrolls the whole document.
        let wheelAcc = 0;
        let lastWheel = 0;
        let wheelIdle = null;
        const WHEEL_STEP = 24;
        slotEl.addEventListener('wheel', (e) => {
          e.preventDefault();
          e.stopPropagation();

          let dy = Number(e.deltaY) || 0;
          if (e.deltaMode === 1) dy *= 16;
          else if (e.deltaMode === 2) dy *= window.innerHeight;
          if (!dy) return;

          clearTimeout(wheelIdle);
          wheelIdle = setTimeout(() => { wheelAcc = 0; }, 160);

          const now = Date.now();
          if (now - lastWheel < 260) return;
          wheelAcc += dy;
          if (Math.abs(wheelAcc) >= WHEEL_STEP) {
            switchSlot(wheelAcc > 0 ? 1 : -1);
            lastWheel = now;
            wheelAcc = 0;
          }
        }, { passive: false });

        // Touch swipe flip (vertical or horizontal). touchmove must be
        // non-passive so the native page scroll can be suppressed.
        let tx = 0, ty = 0;
        slotEl.addEventListener('touchstart', (e) => {
          tx = e.touches[0].clientX;
          ty = e.touches[0].clientY;
        }, { passive: true });
        slotEl.addEventListener('touchmove', (e) => {
          if (e.touches.length !== 1) return;
          const dx = e.touches[0].clientX - tx;
          const dy = e.touches[0].clientY - ty;
          if (Math.abs(dx) > 8 || Math.abs(dy) > 8) e.preventDefault();
        }, { passive: false });
        slotEl.addEventListener('touchend', (e) => {
          const dx = e.changedTouches[0].clientX - tx;
          const dy = e.changedTouches[0].clientY - ty;
          if (Math.abs(dy) > 28 && Math.abs(dy) > Math.abs(dx)) {
            switchSlot(dy < 0 ? 1 : -1);
          } else if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
            switchSlot(dx < 0 ? 1 : -1);
          }
        }, { passive: true });
      }

      renderActiveInSlot(false);
      container.appendChild(slotEl);
    });

    window.PortalNotes.mount(config, saveConfig, container);

  }

  async function searchReports(keyword, config, fetchMissing = false) {
    const kw = String(keyword || '').trim().toLowerCase();
    if (!kw) return [];
    const plugins = config?.widgets?.dataPlugins || [];
    window.__dpCache = window.__dpCache || {};
    if (fetchMissing && window.__dpNormalize && window.__dpOpenModal) {
      const missingCount = plugins.filter((p) => !window.__dpCache[p.id]).length;
      if (missingCount > 0) {
        try {
          const res = await fetch('/api/data-plugin/all', { cache: 'no-store' });
          const payload = await res.json();
          if (res.ok && payload.ok && Array.isArray(payload.items)) {
            const pluginMap = new Map(plugins.map((p) => [p.id, p]));
            payload.items.forEach((it) => {
              const p = pluginMap.get(it.id);
              if (!p || window.__dpCache[p.id]) return;
              const norm = window.__dpNormalize(it.data, p);
              window.__dpCache[p.id] = {
                plugin: p,
                norm,
                openModal: (k = '') => window.__dpOpenModal(p, norm, async () => {
                  const r2 = await fetch(`/api/data-plugin/fetch?id=${encodeURIComponent(p.id)}&refresh=1`, { cache: 'no-store' });
                  const p2 = await r2.json();
                  return (r2.ok && p2.ok) ? window.__dpNormalize(p2.data, p) : null;
                }, k)
              };
            });
          }
        } catch (_) {}
      }
    }
    const results = [];
    plugins.forEach((p) => {
      const entry = window.__dpCache[p.id];
      if (!entry || !entry.norm) return;
      const { norm, openModal } = entry;
      const title = norm.title || p.title || '';
      const titleHit = title.toLowerCase().includes(kw) ||
        String(norm.kpi?.delta || '').toLowerCase().includes(kw) ||
        (norm.labels || []).some((l) => String(l ?? '').toLowerCase().includes(kw));
      const matchedRows = (norm.rows || []).filter((r) => r.some((c) => String(c ?? '').toLowerCase().includes(kw)));
      if (titleHit || matchedRows.length > 0) {
        results.push({
          plugin: p,
          title,
          titleHit,
          matchCount: matchedRows.length,
          sampleRows: matchedRows.slice(0, 2),
          openModal
        });
      }
    });
    results.sort((a, b) => (b.matchCount - a.matchCount) || ((b.titleHit ? 1 : 0) - (a.titleHit ? 1 : 0)));
    return results;
  }

  window.PortalWidgets = {
    BUILTIN_WIDGETS,
    getWidgetMeta,
    ensureWidgetLayout,
    renderWidgets,
    openCalculator,
    openCustomModal,
    searchReports
  };
})();
