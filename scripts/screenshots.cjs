'use strict';

/*
 * Generate the README screenshots from an isolated demo instance.
 *
 * Everything shown is simulated: the portal runs in a temporary data
 * directory, news/AI traffic goes to a loopback mock provider, service
 * probes only touch loopback ports, and no real account or private data is
 * read. Requires playwright-core plus Chrome/Chromium:
 *
 *   npm install --no-save playwright-core
 *   node scripts/screenshots.cjs
 *
 * Set PORTAL_PLAYWRIGHT_MODULE / PORTAL_CHROME_PATH when those are not in
 * the default locations, and PORTAL_SCREENSHOTS_DIR to change the output.
 */

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require(process.env.PORTAL_PLAYWRIGHT_MODULE || 'playwright-core');

const root = path.join(__dirname, '..');
const outDir = path.resolve(process.env.PORTAL_SCREENSHOTS_DIR || path.join(root, 'docs', 'screenshots'));

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

function json(res, value) {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(value));
}

async function startMockProvider() {
  let locale = 'zh';
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/news') {
      const titles = locale === 'en' ? [
        'Demo news: a self-hosted dashboard brings everyday services into one place',
        'Demo news: local-first tools keep data boundaries and portability in view',
        'Demo news: widget desktops put operations metrics beside personal focus',
        'Demo news: preview-first AI actions become a safer default',
        'Demo news: bookmarks, notes, and file transfer share one workspace',
      ] : [
        '模拟资讯：自托管仪表盘把常用服务收进一个入口',
        '模拟资讯：本地优先工具更重视数据边界与可迁移性',
        '模拟资讯：组件化桌面让运维指标和个人效率并排出现',
        '模拟资讯：AI 操作先预览、再确认，成为个人工具新常态',
        '模拟资讯：书签、便签与文件快传开始共享同一工作台',
      ];
      const slugs = ['dashboard', 'local-first', 'widgets', 'ai-actions', 'workspace'];
      const sources = ['DEMO Wire', 'DEMO Tech', 'DEMO Lab', 'DEMO AI', 'DEMO Daily'];
      return json(res, {
        items: titles.map((title, index) => ({
          title,
          url: `https://example.org/news/${slugs[index]}`,
          source: sources[index],
          content: 'Simulated item',
        })),
      });
    }
    if (url.pathname.endsWith('/models')) {
      return json(res, { data: [{ id: 'demo-assistant' }] });
    }
    if (url.pathname.endsWith('/chat/completions')) {
      for await (const _chunk of req) { /* drain the simulated request */ }
      return json(res, {
        choices: [{
          message: {
            content: (locale === 'en' ? [
              '## Simulated analysis',
              '',
              '- **Traffic**: Sunday requests reached 74k, **+12%** above the sample baseline.',
              '- **Risk**: Worker latency is 124 ms, the clearest signal to follow up.',
              '- **Suggestion**: keep current capacity and watch whether queue depth keeps rising.',
              '',
              'I also prepared a follow-up note. It will only be written after you confirm.',
              '',
              '```portal-actions',
              JSON.stringify([{ action: 'create_note', title: 'DEMO · Follow up Worker latency', content: '## Follow-up\n\n- [ ] Recheck Worker p95 latency\n- [ ] Compare queue depth\n- [ ] Record the result\n\nSimulated data for screenshots only.', pinned: false }]),
              '```',
            ] : [
              '## 模拟分析结果',
              '',
              '- **流量**：周日请求量 74k，较样本基线 **+12%**。',
              '- **风险**：Worker 延迟 124 ms，是当前最值得跟进的信号。',
              '- **建议**：先保留现有容量，观察队列深度是否继续上升。',
              '',
              '我还准备了一张跟进便签，确认后才会写入门户。',
              '',
              '```portal-actions',
              JSON.stringify([{ action: 'create_note', title: 'DEMO · 跟进 Worker 延迟', content: '## 跟进事项\n\n- [ ] 复查 Worker p95 延迟\n- [ ] 对照队列深度\n- [ ] 记录处理结果\n\n模拟数据，仅用于截图演示。', pinned: false }]),
              '```',
            ]).join('\n'),
          },
        }],
      });
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'mock route not found' }));
  });
  await new Promise((resolve) => {
    server.once('error', () => server.listen(0, '127.0.0.1', resolve));
    server.listen(18887, '127.0.0.1', resolve);
  });
  return { server, url: `http://127.0.0.1:${server.address().port}`, setLocale: (value) => { locale = value; } };
}

function demoBookmarks(now, locale = 'zh') {
  const rows = locale === 'en' ? [
    ['Node.js Docs', 'https://nodejs.org/docs', ['Development', 'Runtime'], 'Node runtime reference', true],
    ['MDN Web Docs', 'https://developer.mozilla.org/', ['Development', 'Frontend'], 'Web platform documentation', true],
    ['GitHub', 'https://github.com/', ['Development', 'Code hosting'], 'Code and collaboration', true],
    ['Docker Docs', 'https://docs.docker.com/', ['Operations', 'Containers'], 'Container runtime reference', true],
    ['Kubernetes Docs', 'https://kubernetes.io/docs/', ['Operations', 'Orchestration'], 'Cluster operations reference', false],
    ['Linux Kernel Docs', 'https://www.kernel.org/doc/html/latest/', ['Operations', 'Linux'], 'Kernel and system reference', false],
    ['Grafana', 'https://grafana.com/docs/', ['Operations', 'Observability'], 'Metrics and dashboards', true],
    ['Prometheus', 'https://prometheus.io/docs/', ['Operations', 'Observability'], 'Metrics collection and alerts', false],
    ['OpenAI API Docs', 'https://platform.openai.com/docs', ['AI', 'API'], 'Model API reference', true],
    ['Hugging Face', 'https://huggingface.co/', ['AI', 'Models'], 'Models and datasets', false],
    ['arXiv', 'https://arxiv.org/', ['Reading', 'Papers'], 'Preprint papers', false],
    ['Wikipedia', 'https://www.wikipedia.org/', ['Reading', 'Reference'], 'General reference', false],
    ['Example Domain', 'https://example.org/', ['Life', 'Examples'], 'Reserved example domain', false],
    ['IANA', 'https://www.iana.org/', ['Reading', 'Internet'], 'Protocols and number resources', false],
    ['W3C', 'https://www.w3.org/', ['Development', 'Standards'], 'Web standards', false],
    ['Old demo link', 'https://example.com/old-demo', ['Life'], 'Trash demo', false],
  ] : [
    ['Node.js 文档', 'https://nodejs.org/docs', ['开发', '运行时'], 'Node 运行时参考', true],
    ['MDN Web Docs', 'https://developer.mozilla.org/', ['开发', '前端'], 'Web 平台文档', true],
    ['GitHub', 'https://github.com/', ['开发', '代码托管'], '代码与协作', true],
    ['Docker 文档', 'https://docs.docker.com/', ['运维', '容器'], '容器运行参考', true],
    ['Kubernetes 文档', 'https://kubernetes.io/docs/', ['运维', '编排'], '集群运维参考', false],
    ['Linux 内核文档', 'https://www.kernel.org/doc/html/latest/', ['运维', 'Linux'], '内核与系统参考', false],
    ['Grafana', 'https://grafana.com/docs/', ['运维', '可观测性'], '指标与看板', true],
    ['Prometheus', 'https://prometheus.io/docs/', ['运维', '可观测性'], '指标采集与告警', false],
    ['OpenAI API 文档', 'https://platform.openai.com/docs', ['AI', 'API'], '模型接口参考', true],
    ['Hugging Face', 'https://huggingface.co/', ['AI', '模型'], '模型与数据集', false],
    ['arXiv', 'https://arxiv.org/', ['阅读', '论文'], '预印本论文', false],
    ['Wikipedia', 'https://www.wikipedia.org/', ['阅读', '百科'], '通用参考', false],
    ['Example Domain', 'https://example.org/', ['生活', '示例'], '保留示例域名', false],
    ['IANA', 'https://www.iana.org/', ['阅读', '互联网'], '协议与号码资源', false],
    ['W3C', 'https://www.w3.org/', ['开发', '标准'], 'Web 标准', false],
    ['旧版演示链接', 'https://example.com/old-demo', ['生活'], '回收站演示', false],
  ];
  return {
    version: 0,
    folders: locale === 'en' ? [['Development'], ['Operations'], ['AI'], ['Reading'], ['Life']] : [['开发'], ['运维'], ['AI'], ['阅读'], ['生活']],
    items: rows.map(([title, url, pathParts, desc, star], index) => ({
      id: `demo-bookmark-${index + 1}`,
      title,
      url,
      path: pathParts,
      icon: '',
      tags: pathParts.join(' '),
      desc,
      star,
      added: now - index * 86400000,
      deleted: title.startsWith('旧版') || title.startsWith('Old demo') ? now - 3600000 : 0,
    })),
  };
}

async function main() {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'local-portal-screenshots-'));
  const port = await freePort();
  const closedPort = await freePort();
  const portalUrl = `http://127.0.0.1:${port}`;
  const mock = await startMockProvider();
  const portal = spawn(process.execPath, [path.join(root, 'server.js')], {
    cwd: root,
    env: {
      ...process.env,
      PORT: String(port),
      PORTAL_HOST: '127.0.0.1',
      PORTAL_DATA_DIR: dataDir,
      PORTAL_OPEN: '0',
      PORTAL_COOKIE_SECURE: '0',
      PORTAL_SESSION_COOKIE: 'portal_screenshots',
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let logs = '';
  portal.stderr.on('data', (chunk) => { logs += chunk; });
  let browser;
  const pageErrors = [];

  try {
    for (let i = 0; i < 80; i++) {
      if ((await fetch(`${portalUrl}/api/auth/status`).catch(() => null))?.ok) break;
      if (i === 79) throw new Error(`portal did not start: ${logs}`);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    browser = await chromium.launch(
      process.env.PORTAL_CHROME_PATH
        ? { executablePath: process.env.PORTAL_CHROME_PATH, args: ['--no-sandbox'] }
        : { channel: 'chrome', args: ['--no-sandbox'] },
    );
    const context = await browser.newContext({ viewport: { width: 1440, height: 1020 }, deviceScaleFactor: 1 });
    await context.addInitScript(() => {
      try { localStorage.setItem('bm-layout', 'grid'); } catch { /* sandboxed custom-widget iframe */ }
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.route('**/*', async (route) => {
      const requestUrl = route.request().url();
      if (requestUrl.startsWith(portalUrl) || requestUrl.startsWith('data:') || requestUrl.startsWith('blob:') || requestUrl.startsWith('about:')) {
        if (requestUrl.startsWith(`${portalUrl}/api/system-stats`)) {
          return route.fulfill({
            contentType: 'application/json',
            body: JSON.stringify({
              hostname: 'demo-host', platform: 'Linux demo', uptime: 86400 * 6 + 3600 * 7,
              loadavg: [0.42, 0.35, 0.28], cpuCount: 8,
              memTotal: 16 * 1024 ** 3, memUsed: 7 * 1024 ** 3, memUsedPct: 44,
              disk: { total: 512 * 1024 ** 3, used: 323 * 1024 ** 3, usedPct: 63 },
            }),
          });
        }
        return route.continue();
      }
      return route.abort();
    });

    assert.ok((await page.request.post(`${portalUrl}/api/auth/setup`, { data: { pin: '123456' } })).ok());
    const fresh = await (await page.request.get(`${portalUrl}/api/config`)).json();
    const cfg = JSON.parse(await fs.readFile(path.join(root, 'examples', 'demo-config.json'), 'utf8'));
    cfg.updatedAt = fresh.updatedAt;
    cfg.modules = [
      { id: 'service-status', enabled: true, settings: { staleAfterSec: 120 } },
      { id: 'daily-news', enabled: true, settings: { url: `${mock.url}/news` } },
      {
        id: 'ai-context', enabled: true,
        settings: { layout: true, serviceStatus: true, reports: true, notes: true, files: true, clipboard: true, news: true },
      },
    ];
    cfg.ai = { url: `${mock.url}/v1`, model: 'demo-assistant', mode: 'openai', apiKey: 'demo-only' };
    for (const plugin of cfg.widgets.dataPlugins) {
      if (['dp-demo-traffic', 'dp-demo-operations'].includes(plugin.id)) plugin.allowAI = true;
    }
    const monitored = new Map([
      ['demo-files', portalUrl],
      ['demo-git', mock.url],
      ['demo-db', `http://127.0.0.1:${closedPort}`],
      ['demo-monitor', portalUrl],
      ['demo-gateway', portalUrl],
      ['demo-metrics', mock.url],
      ['demo-logs', `http://127.0.0.1:${closedPort}`],
      ['demo-backups', portalUrl],
      ['demo-automation', mock.url],
      ['demo-tools', portalUrl],
      ['demo-board', mock.url],
      ['demo-ai', `http://127.0.0.1:${closedPort}`],
      ['demo-media', portalUrl],
      ['demo-home-lab', mock.url],
      ['demo-security', `http://127.0.0.1:${closedPort}`],
    ]);
    for (const scene of cfg.pages) {
      for (const item of scene.items) {
        if (monitored.has(item.id)) {
          item.url = monitored.get(item.id);
          item.monitor = true;
        }
      }
    }
    assert.ok((await page.request.put(`${portalUrl}/api/config`, { data: cfg })).ok());

    const bookmarks = await page.request.put(`${portalUrl}/api/bookmarks`, { data: demoBookmarks(Date.now()) });
    assert.ok(bookmarks.ok(), await bookmarks.text());
    for (const text of [
      'DEMO · docker compose ps',
      'DEMO · 发布检查清单已同步',
      'DEMO · https://example.org/runbook',
      'DEMO · 明早先看 Worker 延迟',
    ]) {
      assert.ok((await page.request.post(`${portalUrl}/api/clipboard`, { data: { text, from: '演示电脑' } })).ok());
    }
    for (const [name, body] of [
      ['demo-report.txt', 'Local Portal simulated report\nAll values are fictional.\n'],
      ['release-notes-demo.md', '# Demo release notes\n\n- Simulated screenshot data\n'],
      ['inventory-sample.csv', 'service,status\nGateway,Online\nWorker,Warning\n'],
    ]) {
      const upload = await page.request.post(`${portalUrl}/api/files/upload?name=${encodeURIComponent(name)}`, {
        headers: { 'Content-Type': 'application/octet-stream' },
        data: Buffer.from(body),
      });
      assert.ok(upload.ok(), await upload.text());
    }

    await fs.mkdir(outDir, { recursive: true });
    const shot = async (name) => {
      await page.waitForTimeout(650);
      await page.screenshot({ path: path.join(outDir, name), animations: 'disabled' });
      console.log(`wrote ${name}`);
    };
    const gotoHome = async () => {
      await page.goto(portalUrl, { waitUntil: 'domcontentloaded' });
      await page.locator('.grid-item[data-id=demo-files]').waitFor();
      await page.locator('#widgetsContainer').getByText(/DEMO · Traffic trend/).first().waitFor();
    };
    const switchPage = async (name, marker) => {
      await page.locator('#btnPageSwitcher').click();
      await page.locator('#pagePopover').getByText(name, { exact: true }).click();
      await page.locator(marker).waitFor();
    };
    const closeModal = async (selector) => {
      await page.locator(`${selector} .modal-close`).first().click();
      await page.locator(selector).waitFor({ state: 'hidden' });
    };

    await gotoHome();
    await page.locator('#portalStatusSummary').getByText(/端口可达/).waitFor({ timeout: 12000 });
    await shot('desktop-zh.png');

    await page.setViewportSize({ width: 1440, height: 1180 });
    await switchPage('Workspace · Demo', '.grid-item[data-id=demo-tools]');
    await page.locator('#widgetsContainer').getByText(/模拟资讯/).first().waitFor({ timeout: 12000 });
    await page.locator('#widgetsContainer').getByText('demo-report.txt').waitFor();
    await page.locator('#widgetsContainer').getByText(/发布检查清单/).waitFor();
    await page.locator('#widgetsContainer').getByText('Node.js 文档').waitFor();
    await shot('workspace-zh.png');

    await page.setViewportSize({ width: 1440, height: 1020 });
    await switchPage('Operations · Demo', '.grid-item[data-id=demo-gateway]');
    await page.locator('#widgetsContainer').getByText(/DEMO · Latency by service/).first().waitFor();
    await page.locator('#widgetsContainer').getByText(/DEMO · Alert queue/).first().waitFor();
    await shot('operations-zh.png');

    await switchPage('Home · Demo', '.grid-item[data-id=demo-files]');
    await page.setViewportSize({ width: 1440, height: 1120 });
    await page.locator('#btnBookmarks').click();
    await page.locator('dialog.bm-main').getByText('Node.js 文档').waitFor();
    await shot('bookmarks-zh.png');
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1440, height: 1020 });
    await page.locator('.sticky-note[data-note-id=demo-note]').getByRole('button', { name: '隐藏便签' }).click();
    await page.locator('#btnAiAssistant').click();
    await page.locator('#aiChatInput').fill('根据模拟报表总结风险，并新建一张跟进便签');
    await page.locator('#aiChatForm button[type=submit]').click();
    await page.locator('#aiMessages').getByText(/模拟分析结果/).waitFor({ timeout: 12000 });
    await page.locator('#aiMessages').getByRole('button', { name: '执行', exact: true }).waitFor();
    await shot('ai-assistant-zh.png');
    await page.locator('#aiWinClose').click();
    await page.locator('#btnNoteCount').click();
    await page.getByRole('button', { name: '恢复：DEMO · Today' }).click();
    await page.locator('.sticky-note[data-note-id=demo-note]').waitFor();
    await page.setViewportSize({ width: 1440, height: 1180 });
    await page.locator('#btnSettingsHub').click();
    await page.locator('#btnWidgets').click();
    await page.locator('#widgetsModal').getByText('组件中心').first().waitFor();
    await shot('widget-library-zh.png');
    await closeModal('#widgetsModal');

    await page.locator('#btnSettingsHub').click();
    await page.locator('#btnOptionalModules').click();
    await page.locator('#modulesModal').getByText('服务连通状态').first().waitFor();
    await shot('optional-modules-zh.png');
    await closeModal('#modulesModal');
    await page.setViewportSize({ width: 1440, height: 1020 });
    await page.locator('#btnLockQuick').click();
    await page.locator('#iosLockScreen').waitFor({ state: 'visible' });
    await shot('lockscreen-zh.png');

    // Unlock through the keypad UI, then capture the English UI.
    await page.locator('#iosLockScreen').waitFor({ state: 'visible' });
    for (const digit of '123456') {
      await page.locator(`#iosLockScreen [data-key="${digit}"]`).click();
    }
    await page.locator('.grid-item[data-id=demo-files]').waitFor({ timeout: 12000 });
    await page.locator('#btnSettingsHub').click();
    await page.locator('#portalLanguage').selectOption('en');
    await page.locator('#portalLanguageSave').click();
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    await page.locator('.grid-item[data-id=demo-files]').waitFor();
    await page.locator('#btnSettingsHub').click();
    await page.locator('#settingsHubModal').getByText('Widget library', { exact: true }).waitFor();
    await shot('settings-en.png');
    await closeModal('#settingsHubModal');
    await page.locator('#widgetsContainer').getByText(/DEMO · Traffic trend/).first().waitFor();
    await shot('desktop-en.png');


    // Replace simulated user content with English equivalents, then capture
    // the full English feature set. Built-in UI is already in English; this
    // proves no Chinese demo content leaks into the English screenshots.
    const assertNoCjk = async (label) => {
      const lines = await page.evaluate(() => [...new Set(
        document.body.innerText.split('\n').map((line) => line.trim()).filter((line) => /[\u3400-\u9fff]/.test(line)),
      )]);
      assert.deepEqual(lines, [], `${label} still contains Chinese text: ${lines.join(' | ')}`);
    };
    mock.setLocale('en');
    const bookmarkVersion = (await (await page.request.get(`${portalUrl}/api/bookmarks/version`)).json()).version;
    const englishBookmarkData = demoBookmarks(Date.now(), 'en');
    englishBookmarkData.version = bookmarkVersion;
    const englishBookmarks = await page.request.put(`${portalUrl}/api/bookmarks`, { data: englishBookmarkData });
    assert.ok(englishBookmarks.ok(), await englishBookmarks.text());
    assert.ok((await page.request.delete(`${portalUrl}/api/clipboard?all=1`)).ok());
    for (const text of [
      'DEMO · docker compose ps',
      'DEMO · Release checklist synced',
      'DEMO · https://example.org/runbook',
      'DEMO · Check Worker latency first tomorrow',
    ]) {
      assert.ok((await page.request.post(`${portalUrl}/api/clipboard`, { data: { text, from: 'Demo computer' } })).ok());
    }
    assert.ok((await page.request.get(`${portalUrl}/api/daily-news?q=${encodeURIComponent('今日热点新闻')}&refresh=1`)).ok());
    await gotoHome();
    await page.locator('#portalStatusSummary').getByText(/reachable/).first().waitFor({ timeout: 12000 });
    await assertNoCjk('desktop-en');

    await page.setViewportSize({ width: 1440, height: 1180 });
    await switchPage('Workspace · Demo', '.grid-item[data-id=demo-tools]');
    await page.locator('#widgetsContainer').getByText(/Demo news:/).first().waitFor({ timeout: 12000 });
    await page.locator('#widgetsContainer').getByText('Node.js Docs').waitFor();
    await assertNoCjk('workspace-en');
    await shot('workspace-en.png');

    await page.setViewportSize({ width: 1440, height: 1020 });
    await switchPage('Operations · Demo', '.grid-item[data-id=demo-gateway]');
    await page.locator('#widgetsContainer').getByText(/DEMO · Latency by service/).first().waitFor();
    await assertNoCjk('operations-en');
    await shot('operations-en.png');

    await switchPage('Home · Demo', '.grid-item[data-id=demo-files]');
    await page.setViewportSize({ width: 1440, height: 1120 });
    await page.locator('#btnBookmarks').click();
    await page.locator('dialog.bm-main').getByText('Node.js Docs').waitFor();
    await assertNoCjk('bookmarks-en');
    await shot('bookmarks-en.png');
    await page.keyboard.press('Escape');

    await page.setViewportSize({ width: 1440, height: 1020 });
    await page.locator('.sticky-note[data-note-id=demo-note]').getByRole('button', { name: 'Hide note' }).click();
    await page.locator('#btnAiAssistant').click();
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('#aiClearHistory').click();
    await page.locator('#aiChatInput').fill('Summarize risk and create a follow-up note');
    await page.locator('#aiChatForm button[type=submit]').click();
    await page.locator('#aiMessages').getByText(/Simulated analysis/).waitFor({ timeout: 12000 });
    await page.locator('#aiMessages').getByRole('button', { name: 'Execute', exact: true }).waitFor();
    await page.locator('#aiMessages').evaluate((el) => { el.scrollTop = 0; });
    await assertNoCjk('ai-assistant-en');
    await shot('ai-assistant-en.png');
    await page.locator('#aiWinClose').click();
    await page.locator('#btnNoteCount').click();
    await page.getByRole('button', { name: 'Restore: DEMO · Today' }).click();
    await page.locator('.sticky-note[data-note-id=demo-note]').waitFor();

    await page.setViewportSize({ width: 1440, height: 1180 });
    await page.locator('#btnSettingsHub').click();
    await page.locator('#btnWidgets').click();
    await page.locator('#widgetsModal').getByText('Widget library').first().waitFor();
    await assertNoCjk('widget-library-en');
    await shot('widget-library-en.png');
    await closeModal('#widgetsModal');

    await page.locator('#btnSettingsHub').click();
    await page.locator('#btnOptionalModules').click();
    await page.locator('#modulesModal').getByText('Service connectivity').first().waitFor();
    await assertNoCjk('optional-modules-en');
    await shot('optional-modules-en.png');
    await closeModal('#modulesModal');

    await page.setViewportSize({ width: 1440, height: 1020 });
    await page.locator('#btnLockQuick').click();
    await page.locator('#iosLockScreen').waitFor({ state: 'visible' });
    await assertNoCjk('lockscreen-en');
    await shot('lockscreen-en.png');
    for (const digit of '123456') {
      await page.locator(`#iosLockScreen [data-key="${digit}"]`).click();
    }
    await page.locator('.grid-item[data-id=demo-files]').waitFor({ timeout: 12000 });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(450);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await shot('mobile-en.png');

    assert.deepEqual(pageErrors, []);
    console.log(`PASS: generated feature screenshots in ${outDir}`);
  } finally {
    await browser?.close();
    if (portal.exitCode === null) {
      portal.kill();
      await new Promise((resolve) => portal.once('exit', resolve));
    }
    await new Promise((resolve) => mock.server.close(resolve));
    await fs.rm(dataDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
