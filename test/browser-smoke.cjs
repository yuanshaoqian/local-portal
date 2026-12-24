'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),net=require('node:net'),http=require('node:http'),{spawn}=require('node:child_process');
const {chromium}=require(process.env.PORTAL_PLAYWRIGHT_MODULE||'playwright-core');
const root=path.join(__dirname,'..');
const freePort=async()=>{const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const n=s.address().port;await new Promise(r=>s.close(r));return n;};
(async()=>{
 const data=await fs.mkdtemp(path.join(os.tmpdir(),'portal-browser-')),port=await freePort(),closed=await freePort(),url='http://127.0.0.1:'+port;
 let providerCalls=[];
 const provider=http.createServer(async(q,r)=>{let body='';for await(const c of q)body+=c;providerCalls.push(JSON.parse(body||'{}'));r.setHeader('Content-Type','application/json');r.end(JSON.stringify({choices:[{message:{content:'fixture reply'}}]}));});
 await new Promise(r=>provider.listen(0,'127.0.0.1',r));const providerUrl='http://127.0.0.1:'+provider.address().port;
 const p=spawn(process.execPath,[path.join(root,'server.js')],{cwd:root,env:{...process.env,PORT:String(port),PORTAL_HOST:'127.0.0.1',PORTAL_DATA_DIR:data,PORTAL_OPEN:'0',PORTAL_COOKIE_SECURE:'0'},stdio:['ignore','ignore','pipe']});
 let logs='';p.stderr.on('data',c=>logs+=c);let browser;
 const errors=[];
 try{
  for(let i=0;i<60;i++){if((await fetch(url+'/api/auth/status').catch(()=>null))?.ok)break;if(i===59)throw Error('startup '+logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch(process.env.PORTAL_CHROME_PATH?{executablePath:process.env.PORTAL_CHROME_PATH}:{channel:'chrome'});
  const ca=await browser.newContext({viewport:{width:1440,height:900}}),cb=await browser.newContext({viewport:{width:1440,height:900}});
  const a=await ca.newPage(),b=await cb.newPage();
  for(const pg of [a,b]){pg.on('pageerror',e=>errors.push(e.message));await pg.route('**/*',r=>r.request().url().startsWith(url)||r.request().url().startsWith('data:')?r.continue():r.abort());}
  assert.ok((await a.request.post(url+'/api/auth/setup',{data:{pin:'123456'}})).ok());
  assert.ok((await b.request.post(url+'/api/auth/verify',{data:{pin:'123456'}})).ok());
  const cfg=await (await a.request.get(url+'/api/config')).json();
  assert.deepEqual(cfg.items,[]);assert.deepEqual(cfg.modules,[]);
  const items=[{id:'svc-a',type:'service',name:'演示 A',url:providerUrl,iconType:'preset',iconValue:'globe',color:'transparent',desc:'',monitor:true},
    {id:'svc-b',type:'service',name:'演示 B',url:'http://127.0.0.1:'+closed,iconType:'preset',iconValue:'server',color:'#3b82f6',desc:'',monitor:true}];
  cfg.items=items;cfg.pages=[{id:'home',name:'主桌面',items,widgets:{enabled:['clock'],layout:[]}},{id:'ops',name:'运维测试页',items:[],widgets:{enabled:[],layout:[]}}];
  cfg.ai={url:providerUrl+'/v1',model:'fixture',mode:'openai',apiKey:'fixture-private'};
  assert.ok((await a.request.put(url+'/api/config',{data:cfg})).ok());
  async function openDesktop(pg){await pg.goto(url,{waitUntil:'domcontentloaded'});await pg.locator('.grid-item[data-id=svc-a]').waitFor();assert.ok(await pg.locator('#portalStatusSummary').isHidden());}
  async function editService(pg,id){
    await pg.locator('#btnSettingsHub').click();await pg.locator('#btnEditMode').click();
    await pg.locator('.grid-item[data-id="'+id+'"]').click();await pg.locator('#serviceModal').waitFor({state:'visible'});
  }
  await Promise.all([openDesktop(a),openDesktop(b)]);
  await Promise.all([editService(a,'svc-a'),editService(b,'svc-b')]);
  await a.locator('#svcName').fill('演示 A 改');await b.locator('#svcName').fill('演示 B 改');
  const commitA=a.waitForResponse(r=>r.request().method()==='PUT'&&r.url().endsWith('/api/config')&&r.status()===200);
  await a.locator('#serviceForm button[type=submit]').click();await commitA;
  const conflictB=b.waitForResponse(r=>r.request().method()==='PUT'&&r.url().endsWith('/api/config')&&r.status()===409);
  const commitB=b.waitForResponse(r=>r.request().method()==='PUT'&&r.url().endsWith('/api/config')&&r.status()===200);
  await b.locator('#serviceForm button[type=submit]').click();await conflictB;await commitB;
  await b.locator('#serviceModal').waitFor({state:'hidden'});
  let live=await (await a.request.get(url+'/api/config')).json();
  assert.deepEqual(live.pages[0].items.map(x=>x.name),['演示 A 改','演示 B 改']);
  assert.equal(live.ai.apiKey,undefined);assert.equal(live.ai.apiKeyConfigured,true);
  // A focused idle tab follows remote revisions rather than remaining pinned to an old desktop.
  await a.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await a.locator('.grid-item[data-id=svc-b] .app-label').getByText('演示 B 改',{exact:true}).waitFor({timeout:5000});
  // Same record conflict stays visible and cannot be forced over the other tab.
  await Promise.all([openDesktop(a),openDesktop(b)]);await Promise.all([editService(a,'svc-a'),editService(b,'svc-a')]);
  await a.locator('#svcName').fill('A 正常保存');await b.locator('#svcName').fill('A 冲突不能覆盖');
  const x=a.waitForResponse(r=>r.request().method()==='PUT'&&r.url().endsWith('/api/config')&&r.status()===200);await a.locator('#serviceForm button[type=submit]').click();await x;
  const y=b.waitForResponse(r=>r.request().method()==='PUT'&&r.url().endsWith('/api/config')&&r.status()===409);await b.locator('#serviceForm button[type=submit]').click();await y;
  await b.locator('#portalSaveError').getByText(/其他设备修改/).waitFor();assert.ok(await b.locator('#serviceModal').isVisible());
  live=await (await a.request.get(url+'/api/config')).json();assert.equal(live.pages[0].items[0].name,'A 正常保存');
  await openDesktop(b);
  await b.locator('#btnSettingsHub').click();await b.locator('#btnOptionalModules').click();
  await b.getByLabel('服务连通状态 启用',{exact:true}).check();
  await b.getByLabel('向 AI 提供门户上下文 启用',{exact:true}).check();
  await b.getByLabel('向 AI 提供门户上下文 桌面、服务和页面',{exact:true}).check();
  const moduleSaved=b.waitForResponse(r=>r.request().method()==='PUT'&&r.url().endsWith('/api/config')&&r.status()===200);
  await b.locator('#modulesForm button[type=submit]').click();await moduleSaved;
  const bar=b.locator('#portalStatusSummary');await bar.waitFor({state:'visible'});
  await bar.getByText(/端口可达 1 · 未连通 1/).waitFor({timeout:12000});
  await bar.locator('summary').click();await bar.getByText(/演示 B 改：端口未连通/).waitFor();
  await b.setViewportSize({width:390,height:844});
  assert.equal(await b.evaluate(()=>document.documentElement.scrollWidth),390);
  await b.locator('#btnAiAssistant').click();await b.locator('#aiChatInput').fill('当前页面测试');await b.locator('#aiChatForm button[type=submit]').click();
  await b.locator('#aiMessages').getByText('fixture reply',{exact:true}).waitFor({timeout:12000});
  assert.equal(providerCalls.length,1);assert.ok(JSON.stringify(providerCalls[0]).includes('主桌面'));assert.ok(!JSON.stringify(providerCalls[0]).includes('fixture-private'));
  assert.deepEqual(errors,[]);
  console.log('PASS: concurrent different icon edits, overlap conflict, redacted secrets, opt-in status/AI, mobile and real browser API');
 }catch(e){console.error('browser audit failed',e);console.error(logs);process.exitCode=1;}
 finally{await browser?.close();if(p.exitCode===null){p.kill();await new Promise(r=>p.once('exit',r));}await new Promise(r=>provider.close(r));await fs.rm(data,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});

