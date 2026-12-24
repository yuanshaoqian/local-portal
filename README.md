# Local Portal 1.3.0

**把散落在浏览器、内网和各种工具里的入口，收进一个自己掌控的桌面。**

Local Portal 是一个自托管、可配置的个人服务门户：用多场景页面管理服务与文件夹，用书签中心沉淀链接，用组件和数据插件把指标、报表、便签、文件与剪贴板放到同一块桌面上；需要时，还可以接入可选的服务状态、资讯数据源和 AI 助手。它适合家庭服务器、NAS、个人云主机、办公室电脑和可信局域网，不依赖特定业务平台，也不要求把私人配置交给第三方 SaaS。

新安装默认是空桌面、时钟和渐变背景，不主动连接示例服务或外部数据源。服务状态、新闻、AI 上下文等能力都属于**可选模块**，默认关闭，由使用者逐项启用和授权。

> Self-hosted personal dashboard · Multi-scene desktop · Bookmarks · Markdown notes · Data widgets · Optional AI assistant
>
> **简体中文 / [English](README.en.md)** — change the interface language in Manage & settings. Your own content is never translated.

![Local Portal 中文模拟桌面：服务状态、流量趋势、服务清单、自定义卡片与 Markdown 便签](docs/screenshots/desktop-zh.png)

## 为什么用 Local Portal

- **一个入口，多个场景**：为日常、项目、运维、家庭等用途建立独立页面；每页拥有自己的服务、文件夹、组件布局和便签。
- **本地优先，边界清楚**：运行数据保存在自己的数据目录；外部接口、AI 上下文和报表授权都必须显式开启。
- **不只是链接墙**：书签、Markdown 便签、文件快传、云剪贴板、主机状态、番茄钟、资讯、图表和报表可以组合成真正的工作台。
- **可扩展但不失控**：数据插件支持折线图、柱状图、环形图和表格；自定义 HTML 组件运行在隔离 iframe 中，AI 修改门户前必须先预览并由用户确认。
- **轻量部署**：只需要 Node.js 24.x，不需要数据库或第三方运行时依赖；默认只监听 `127.0.0.1`，并提供 PIN 锁屏与中英文界面。

## 功能一览

| 能力 | 可以做什么 |
| --- | --- |
| 多场景桌面 | 页面切换、服务与文件夹、站内搜索、搜索引擎切换、壁纸与渐变背景、响应式布局 |
| 书签中心 | 目录、标签、收藏、最近添加/访问、回收站、浏览器书签导入、JSON 备份与恢复，以及多种书签组件 |
| 内置组件 | 时钟、主机状态、番茄钟、每日新闻、文件快传、云剪贴板、快捷便签和书签组件；支持尺寸调整与同尺寸叠放 |
| 数据插件 | 静态内嵌数据或自定义 JSON 接口；折线图、柱状图、环形图、数据表；支持刷新周期、备用接口和认证头 |
| 自定义组件 | 添加 HTML / iframe 卡片，把自己的小工具、状态页或可视化嵌入桌面 |
| Markdown 便签 | 按页面保存，支持任务列表、代码、链接和图片；可置顶、换色、隐藏与恢复 |
| 可选模块 | 服务端口连通状态、JSON 资讯数据源、AI 上下文分类授权，默认全部关闭 |
| AI 助手 | 支持 OpenAI 兼容接口与 n8n / Webhook；可分析已授权报表，并生成需确认后才执行的门户操作计划 |
| 安全与迁移 | PIN 锁屏、默认回环监听、Host 限制、配置冲突保护、本地备份、普通配置导出不包含密钥 |

## 界面预览 / Screenshots

以下截图由 `scripts/screenshots.cjs` 在隔离的临时实例中自动生成。服务、指标、报表、资讯、书签、文件、剪贴板、便签和 AI 回复全部为模拟数据；截图实例额外启用了本机模拟的服务探测、资讯接口和 AI 接口。真实的新安装仍保持空白桌面，不会自动启用这些模块，也不会导入私人配置。

### 日常桌面：状态、趋势、清单与便签

页首大图就是日常桌面：服务连通摘要、时钟、自定义 KPI、任务卡、流量折线图、服务清单、服务图标、文件夹和 Markdown 便签可以出现在同一页。

### 工作台：主机、专注、资讯、文件与剪贴板

第二个场景组合了主机状态、番茄钟、容量环形图、模拟资讯、文件快传、云剪贴板、常用书签、自定义专注卡和便签。

![Local Portal 工作台模拟截图](docs/screenshots/workspace-zh.png)

### 运维场景：快捷导航、延迟、告警与错误预算

运维页展示书签快捷导航、自定义错误预算卡、服务延迟柱状图、告警队列表格、端口状态和值班便签。

![Local Portal 运维场景模拟截图](docs/screenshots/operations-zh.png)

### 书签中心：目录、标签、收藏与导入

书签可按目录和标签组织，支持搜索、收藏、最近添加/访问、回收站、浏览器导入和备份恢复；桌面上还能使用常用书签、书签文件夹、最近收藏、快捷导航等组件。

![Local Portal 书签中心模拟截图](docs/screenshots/bookmarks-zh.png)

### AI 助手：先分析，再确认操作

AI 可以基于已授权的模拟报表给出结论，并把新建便签等门户操作生成待确认计划。计划会展示目标和参数，只有点击「执行」后才写入配置。

![Local Portal AI 助手模拟截图](docs/screenshots/ai-assistant-zh.png)

### 组件中心与可选模块

组件中心统一管理内置组件、布局叠放、数据插件和自定义组件；可选模块则把服务状态、资讯数据源和 AI 上下文授权分开控制。

<p align="center">
  <img src="docs/screenshots/widget-library-zh.png" alt="Local Portal 组件中心与数据插件" width="49%" />
  <img src="docs/screenshots/optional-modules-zh.png" alt="Local Portal 可选模块与 AI 上下文授权" width="49%" />
</p>

### 锁屏、英文界面与移动端

界面语言只翻译内置 UI，不翻译用户录入的服务名、书签、便签和报表内容。桌面布局会自动适配手机宽度。

<p align="center">
  <img src="docs/screenshots/lockscreen-zh.png" alt="Local Portal PIN 锁屏" width="49%" />
  <img src="docs/screenshots/settings-en.png" alt="Local Portal English settings and language selector" width="49%" />
</p>

<p align="center">
  <img src="docs/screenshots/desktop-en.png" alt="English Local Portal desktop with simulated data" width="72%" />
  <img src="docs/screenshots/mobile-en.png" alt="Mobile Local Portal dashboard with simulated data" width="24%" />
</p>

英文截图使用英文模拟资讯、书签、剪贴板和 AI 对话；截图脚本会检查这些页面没有中文残留。

<p align="center">
  <img src="docs/screenshots/workspace-en.png" alt="English Local Portal workspace with simulated data" width="49%" />
  <img src="docs/screenshots/operations-en.png" alt="English Local Portal operations scene with simulated data" width="49%" />
</p>

<p align="center">
  <img src="docs/screenshots/bookmarks-en.png" alt="English Local Portal bookmarks with simulated data" width="49%" />
  <img src="docs/screenshots/ai-assistant-en.png" alt="English Local Portal AI assistant with simulated data" width="49%" />
</p>

## 演示数据 / Try the demo

`examples/demo-config.json` 现在包含 **Home、Workspace、Operations** 三个模拟场景，以及服务、文件夹、折线图、柱状图、环形图、数据表、自定义 HTML 卡片和 Markdown 便签。示例图表为静态数据，服务链接仅指向 `example.org`，且不启用端口探测；可选模块保持关闭。因此直接运行 demo 时，新闻组件会提示先配置资讯接口，文件、剪贴板和书签组件也需要你自行添加内容。README 截图则由截图脚本在隔离实例中补齐这些模拟数据。

在一个新的专用数据目录中运行 demo，首次打开仍需自行设置 PIN。不要覆盖正在使用的 `data` 目录：

~~~bash
# Linux / macOS (from the project folder)
DEMO="$HOME/.local/share/local-portal-demo"
mkdir -p "$DEMO"
test ! -e "$DEMO/config.json" || { echo "Demo already configured; choose a new folder."; exit 1; }
cp examples/demo-config.json "$DEMO/config.json"
PORTAL_DATA_DIR="$DEMO" PORT=8887 ./start.sh
~~~

~~~powershell
# Windows (from the project folder)
$demo = Join-Path $env:LOCALAPPDATA "LocalPortalDemo"
New-Item -ItemType Directory -Path $demo -Force | Out-Null
if (Test-Path (Join-Path $demo "config.json")) { throw "Choose a new demo folder." }
Copy-Item examples/demo-config.json (Join-Path $demo "config.json")
$env:PORTAL_DATA_DIR = $demo
$env:PORT = "8887"
.\run.cmd
~~~

打开 http://127.0.0.1:8887。停止演示不影响自己的门户。

重新生成 README 截图需要 `playwright-core` 和本机 Chrome / Chromium。脚本使用临时数据目录和回环模拟接口，不读取真实门户数据：

~~~bash
npm install --no-save playwright-core
npm run screenshots
# 如需指定模块或浏览器路径：
# PORTAL_PLAYWRIGHT_MODULE=/path/to/playwright-core PORTAL_CHROME_PATH=/path/to/chrome npm run screenshots
~~~

## 界面语言 / Interface language

管理与设置 → 界面语言 → 简体中文 / English → 保存。语言偏好跟随门户配置，切换后刷新并跨设备同步。旧配置缺省为简体中文。内置导航、设置、组件、书签、便签、锁屏和 AI 操作界面采用本地词表；用户录入内容、报表数据、书签名称与 AI 回复原样保留。外部接口返回的错误/文本可能保留来源语言。

Translations are local and dependency-free. Add or adjust trusted UI strings in `public/locales-en.js`. The UI translates static strings only, never rendered user data.

## 快速开始

### Docker（推荐）

~~~bash
mkdir local-portal && cd local-portal
curl -O https://raw.githubusercontent.com/yuanshaoqian/local-portal/main/docker-compose.yml
docker compose up -d
~~~

浏览器访问 http://127.0.0.1:8888，首次设置 4–6 位锁屏 PIN。默认只绑定本机环回地址；设置好 PIN 后，如需局域网访问，把 `docker-compose.yml` 里的端口改为 `"8888:8888"`，并把你的局域网 IP/主机名加进 `PORTAL_ALLOWED_HOSTS`，同时用防火墙限制访问范围。运行数据保存在当前目录的 `data/`，**不要提交 Git 或分享**。镜像由 GitHub Actions 发布到 `ghcr.io/yuanshaoqian/local-portal:latest`，也可以用仓库里的 `Dockerfile` 自行构建。

### 源码运行

需要 Node.js 24.x（不需要 npm install、数据库或第三方运行时依赖）。下载并解压源码 ZIP，进入 local-portal 目录。Windows 可双击 run.cmd；Linux/macOS 在目录里执行 ./start.sh 或 node server.js。Windows 便携包若发布则内置 Node.js x64，无需事先安装。启动命令以前台运行，Ctrl+C 结束当前实例，不会杀掉其他 Node 进程。

~~~bash
PORTAL_HOST=127.0.0.1 PORT=8888 npm start
~~~

浏览器访问 http://127.0.0.1:8888，首次设置 4–6 位锁屏 PIN。局域网部署可明确设置 PORTAL_HOST=0.0.0.0 / 指定绑定地址，并限制防火墙访问。服务器默认只绑定 127.0.0.1；先用本机浏览器设置 PIN，再按需显式启用局域网监听。非环回监听的新实例拒绝未认证的首次初始化；只有在可信隔离网络中才可临时设置 PORTAL_ALLOW_REMOTE_SETUP=1 完成初始化。反代可通过 PORTAL_ALLOWED_HOSTS（逗号分隔，不含端口）限制 Host，避免直接暴露公网。使用 HTTPS 反代时设置 PORTAL_COOKIE_SECURE=1，并为反代保留原始 Host。该版本不是开放互联网的多租户认证系统，不建议将 PIN 服务直接公开暴露。

运行数据默认在 data/，可通过 PORTAL_DATA_DIR 改为独立目录。该目录包含密码哈希、会话密钥、接口凭据、私有书签、配置备份及上传文件，**不要提交 Git 或分享发布包中的 data**。使用 HTTPS 或可信隔离网络；凭据不加密存储在服务端配置和备份中，文件权限提供本机隔离，不承诺抵御拥有服务器文件权限的管理员。默认运行目录专用且私有；Windows 继承本地目录 ACL，请勿解压到公用目录。Linux 可自行配置专用 systemd 服务（ExecStart 指向 node server.js），不得与其他进程共用数据目录。

## 可选模块和插件

通过「管理与设置 → 可选模块」选择功能，默认关闭：

- **服务连通状态**：当前页启用监测的服务的端口可达、未连通、未知/过期和最近采样时间；不是业务 SLA。每个服务编辑时独立选择是否探测。
- **资讯数据源**：配置任意兼容 JSON 新闻接口，启用后再在组件中心添加每日新闻卡片。适配器请求 URL 带有 q 查询字段，响应例如 {"items":[{"title":"示例","url":"https://example.org/article","source":"示例来源","content":"摘要"}]}。无配置时不请求网络。
- **AI 上下文**：独立选择是否附加桌面信息、端口状态、报表、便签、文件名、剪贴板、新闻摘要。默认全部关闭；报表还需逐个勾选允许 AI，开启前确认目标 AI 服务可信。用户主动输入的消息和历史对话仍发送给配置的模型。
- **数据插件**：已有图表/报表支持自定义 JSON 数据源、备用 URL、认证头、刷新周期和页面位置。业务数据适配由自有 API 完成，无固定的业务名称、主机、报表 ID 或 URL。授权头由本机服务端使用；导出的普通配置不包含凭据。跨来源备用接口默认不接收主接口认证头；确认备用接口可信后，可在组件中心显式授权，旧配置也需核对。

模块定义集中在 public/portal-modules.js，配置示例见 examples/modules.example.json。现有 layouts/widgets 继续使用，未知模块字段保留但不执行。新增模块应注册稳定 ID、经过校验的 settings schema 和可信渲染代码；不从配置下载或执行脚本模块。自定义 HTML 组件仍可在 iframe 内运行，但不再允许其访问门户同源 DOM/会话。不要导入不可信的 HTML/数据配置。

## 迁移与回滚

1. 停止旧实例写入后，备份整个运行数据目录，保留旧版本源码及启动参数。
2. 在独立测试目录运行新版本并用备份的专用副本验证；不要同时让两个服务写入同一个 data 目录。
3. 保留原服务监听地址、端口及反代条件；如使用每日新闻，原来的接口地址需要显式填入可选「资讯数据源」。如使用 AI 报表能力，按需求启用相应上下文并逐个授权。
4. 新版本拒绝陈旧的整份配置写入；不同字段可三方合并，同字段冲突停止保存并保留本地编辑，需导出本地副本或刷新后重试。导入全量配置也要求确认及匹配版本。服务器保存前生成最近 20 份本地配置备份（含敏感配置，只供管理员本地恢复）。损坏配置/认证不会自动退回默认值或重新设置 PIN。恢复应先停止进程并保留损坏原件，选取经过确认的本地备份恢复。
5. 普通配置导出不包含 AI 密钥和数据插件授权头，完整迁移须通过安全的整个 data 目录备份；改变 API 地址后需要重新明确配置凭据。回滚时建议恢复对应旧版本完整数据备份，避免旧前端误解新模块与版本控制。

## 测试

~~~bash
npm test
# 可选浏览器验收，需要 playwright-core 和本机 Chrome；
# npm install --no-save playwright-core
npm run test:browser
# 重新生成 README 的全功能模拟截图（隔离临时实例 + 回环模拟接口）
npm run screenshots
~~~

测试使用独立临时数据、回环模拟端点，不访问已有书签、业务系统或真实 AI 接口。浏览器脚本可用 PORTAL_PLAYWRIGHT_MODULE 指定已安装的 playwright-core 路径，用 PORTAL_CHROME_PATH 指定浏览器路径。

发布工程：scripts/source-release.py 从已提交且显式审阅的 release-files.txt 生成纯源码 ZIP 和 SHA256 清单；scripts/build-release.sh NEW_DEST_DIR 从官方 Node 分发站获取固定版本 Windows x64 运行时、核对官方 SHA256，附完整 LICENSE，构建便携包。构建机需要 Python 3.11+、Git、curl；运行用户不需要 Python。Windows 包在真机验证后才应作为已支持的发布资产。

## 发布前检查

本目录为开发源代码。开源前单独审核历史提交、配置样例、第三方资源以及许可选择，不把私有 Git 历史直接公开；发布无运行时数据的源码快照。应用源码采用 MIT 许可证，详见 LICENSE；第三方资源沿用其各自许可证。正式发布使用经过审阅的干净源码快照，不附带运行数据。第三方声明见 THIRD_PARTY_NOTICES.md，安全边界见 SECURITY.md，验收条件见 RELEASE-CHECKLIST.md。


### 快捷便签

在任何页面的组件中心启用「快捷便签」，右上角设置按钮旁即显示该页面的便签总数（包含隐藏项），点击可新建、隐藏和恢复便签。每条便签按页面 ID 保存，旧全局便签迁移到原本启用便签的首个页面；删除页面时便签移入首个剩余页面并隐藏，避免丢失。Markdown 编辑和预览互相切换，支持标题、粗斜体、列表、任务项、代码、HTTP(S) 链接和内置图片。不执行 HTML，也不自动读取外站图片。

在编辑区直接粘贴图片，或点击「图片」选择文件。支持 PNG/JPEG/GIF/WebP，单张 ≤5 MiB，图片目录总量 ≤256 MiB。图片保存在运行数据目录的 notes/ 下，通过需要解锁的接口读取；隐藏便签不删除内容。配置 JSON 导出仅保存图片引用，完整备份/迁移请复制整个 data 目录（包括 notes/）。

独立验收实例建议指定不同的 PORT、PORTAL_DATA_DIR 和 PORTAL_SESSION_COOKIE（仅英文字母、数字、下划线），并使用独立的会话签名密钥；不要共用生产实例的数据目录。

### AI 助手

支持 OpenAI 兼容接口（根地址、版本根路径或完整 Chat Completions URL）及 n8n/Webhook。设置支持按需填写温度、最大输出 token 与兼容参数名；获取模型列表、连接测试只使用已保存接口，测试发送固定语句，不附带真实门户数据。模型列表需服务端支持相应端点。默认保留最近 40 条对话，输入支持换行、Markdown 预览、复制、取消与重试；不进行流式推理显示。

每次请求可以取消附加上下文；默认未授权任何门户数据。可选模块的分类授权和独立报表授权继续有效。服务端验证历史角色、限制请求与回复大小、将密钥留在服务器，并限制并发、超时和重定向；取消本地连接不保证模型供应商停止计费。

门户操作计划在浏览器中先整体模拟，展示目标及完整参数，必须点击执行才按确认时的配置版本原子保存。增加新建/重命名页面、更新/隐藏/恢复便签；支持服务、文件夹、组件与报表原有操作。无效或歧义目标不会部分执行；如其他设备更新配置，需要重新生成计划。仅最近一次成功配置操作可撤销，配置已有更新时拒绝覆盖。AI 生成组件的内联 HTML 使用独立 iframe 沙箱和 CSP；外部组件/数据接口需核对 URL、代码及访问范围后再确认，切勿在生成组件中录入敏感信息。

验证：npm test；使用 Chrome 和本地模拟接口运行 test/browser-ai.cjs、test/browser-smoke.cjs、test/browser-notes.cjs。测试不使用真实 AI 账号、真实门户数据、外部模型服务。

## 部署参数及恢复

| 环境变量 | 默认值 / 说明 |
| --- | --- |
| PORT | 8888；可指定其他空闲端口 |
| PORTAL_HOST | 127.0.0.1；仅在受信内网和防火墙限制下改为指定 LAN 地址 |
| PORTAL_DATA_DIR | 程序目录下 data；必须专用、不可位于 public 内、不能同时由多个实例写入 |
| PORTAL_ALLOWED_HOSTS | 环回监听默认只允许 localhost、127.0.0.1、[::1]；指定域名时用逗号分隔，无端口 |
| PORTAL_COOKIE_SECURE | 0；HTTPS 反向代理部署改为 1 |
| PORTAL_SESSION_COOKIE | portal_session；同一主机不同实例使用不同名称 |
| PORTAL_ALLOW_REMOTE_SETUP | 0；仅可信隔离环境必要时临时开启，完成初始 PIN 设置后关闭 |
| PORTAL_SHARED_MAX_BYTES | 2 GiB；文件快传总量上限，单次上传 ≤200 MiB |

程序使用 data/.portal-running.lock 防止两个实例同时写入；正常停止会自动移除。若因断电或强制结束留下锁，先核对锁文件中的 PID、对应程序和端口，确认**没有任何实例正在使用目录**，备份数据后仅移除该遗留锁，再启动。不要删除其他数据或强制终止未知进程。端口冲突会明确报错并退出，不假定已有进程是 Portal，不更改端口。

配置、书签和文件等运行数据必须整目录私有备份。新上传图标、背景与便签支持常见安全栅格格式，单张 ≤5 MiB；图标、背景目录分别 ≤256 MiB。历史 SVG 只在受限资源策略下显示，新上传不接受 SVG 或 HTML。

### Quick start (English)

Local Portal is a self-hosted personal dashboard for trusted local networks. Extract the source archive, install Node.js 24.x if needed, then run npm start (Windows: run.cmd; Linux/macOS: ./start.sh). Open http://127.0.0.1:8888, initialize a 4–6 digit PIN on the local machine, and add services/widgets. No npm installation or database is required. Optional integrations are disabled by default. Keep runtime data private and back it up before migration. Do not directly expose the PIN-based service to the public Internet. The complete license notices and security guidance are in THIRD_PARTY_NOTICES.md and SECURITY.md.
