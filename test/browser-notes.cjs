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
  cfg.pages=[{id:'home',name:'主桌面',items:[],widgets:{enabled:['notes'],layout:[]}},{id:'ops',name:'运维测试页',items:[],widgets:{enabled:[],layout:[]}}];
  cfg.widgets.enabled=['notes'];cfg.widgets.stickyNotes=[{id:'legacy',title:'旧便签',content:'保留原文'}];
  assert.ok((await a.request.put(url+'/api/config',{data:cfg})).ok());
  await a.goto(url,{waitUntil:'domcontentloaded'});
  await a.locator('.sticky-note[data-note-id=legacy]').waitFor();
  assert.equal(await a.locator('.sticky-note textarea').inputValue(),'保留原文');
  const noteButton=a.locator('#btnNoteCount'),menu=a.locator('#notePopover');
  assert.equal(await noteButton.innerText(),'1');
  assert.equal(await a.locator('.portal-note-control').count(),0);
  assert.equal(await a.locator('#widgetsContainer').evaluate(el=>getComputedStyle(el).display),'none');
  await noteButton.click();await menu.waitFor();await a.keyboard.press('Escape');await menu.waitFor({state:'hidden'});
  async function openNotes(){if(await menu.isHidden())await noteButton.click();await menu.waitFor();}
  async function restore(id){await openNotes();await menu.locator('button[data-note-id="'+id+'"]').click();}

  async function choose(name){await a.locator('#btnPageSwitcher').click();await a.locator('.page-popover-name').getByText(name,{exact:true}).click();}
  await choose('运维测试页');
  assert.equal(await a.locator('.sticky-note').count(),0);assert.ok(await noteButton.isHidden());
  await a.locator('#btnSettingsHub').click();await a.locator('#btnWidgets').click();
  const row=a.locator('.widget-store-item').filter({hasText:'快捷便签'});await row.getByRole('button',{name:'启用',exact:true}).click();
  await row.getByRole('button',{name:'已启用',exact:true}).waitFor();
  await a.keyboard.press('Escape');
  // Modal close control (Escape may be ignored on some releases).
  if(await a.locator('#widgetsModal').isVisible())await a.locator('#widgetsModal .modal-close').click();
  assert.equal(await noteButton.innerText(),'0');await openNotes();await a.getByRole('button',{name:'新建便签',exact:true}).click();assert.equal(await noteButton.innerText(),'1');await menu.waitFor({state:'hidden'});
  const n=a.locator('.sticky-note');await n.waitFor();assert.equal(await n.count(),1);
  await n.getByLabel('便签标题').fill('运维截图');await n.getByLabel('便签内容').fill('# 记录\\n- [x] 完成\\n**重点**');
  await n.getByRole('button',{name:'Markdown 编辑与预览'}).click();await n.locator('.portal-note-preview h1').getByText('记录').waitFor();
  await n.getByRole('button',{name:'Markdown 编辑与预览'}).click();
  await n.getByLabel('便签内容').evaluate(ta=>{const dt=new DataTransfer();const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR9sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));dt.items.add(new File([bytes],'clipboard.png',{type:'image/png'}));ta.setSelectionRange(ta.value.length,ta.value.length);ta.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));});
  await n.locator('.portal-note-preview img').waitFor();await n.locator('.portal-note-preview img').evaluate(img=>img.decode());
  await n.getByText('图片已添加',{exact:true}).waitFor();
  const id=await n.getAttribute('data-note-id');
  const saved=a.waitForResponse(r=>r.request().method()==='PUT'&&r.url().endsWith('/api/config')&&r.status()===200);
  await n.getByRole('button',{name:'隐藏便签',exact:true}).click();await saved;
  assert.equal(await a.locator('.sticky-note').count(),0);
  await a.reload({waitUntil:'domcontentloaded'});
  await noteButton.waitFor();assert.equal(await noteButton.innerText(),'1');await openNotes();await menu.getByText('0 显示 · 1 隐藏').waitFor();await restore(id);await a.locator('.sticky-note .portal-note-preview img').waitFor();
  await choose('主桌面');await a.locator('.sticky-note[data-note-id=legacy]').waitFor();assert.equal(await a.locator('.sticky-note').count(),1);
  await choose('运维测试页');await a.locator('.sticky-note .portal-note-preview img').waitFor();
  await a.setViewportSize({width:390,height:844});await a.locator('.mobile-note-card').waitFor();assert.equal(await a.locator('.mobile-note-card').count(),1);assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth),390);
  await openNotes();const box=await menu.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=390);await noteButton.click();
  await a.locator('.mobile-note-card').getByRole('button',{name:'隐藏便签',exact:true}).click();await restore(id);await a.locator('.mobile-note-card img').waitFor();await menu.getByText('1 显示 · 0 隐藏').waitFor();
  assert.equal(await noteButton.innerText(),'1');
  await a.setViewportSize({width:320,height:640});
  assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth),320);
  await openNotes();const small=await menu.boundingBox();assert.ok(small.x>=0&&small.x+small.width<=320);

  assert.deepEqual(errors,[]);
  console.log('PASS: legacy migration, notes-only non-home page, Markdown, paste actual upload/render, persistent hide/restore, desktop and mobile');
 }catch(e){console.error('browser audit failed',e);console.error(logs);process.exitCode=1;}
 finally{await browser?.close();if(p.exitCode===null){p.kill();await new Promise(r=>p.once('exit',r));}await new Promise(r=>provider.close(r));await fs.rm(data,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});

