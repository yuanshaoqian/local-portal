'use strict';
const a=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),net=require('node:net'),{spawn}=require('node:child_process');
const {chromium}=require(process.env.PORTAL_PLAYWRIGHT_MODULE||'playwright-core'),root=path.join(__dirname,'..');
async function run(){const data=await fs.mkdtemp(path.join(os.tmpdir(),'portal-i18n-demo-')),sock=net.createServer();await new Promise(r=>sock.listen(0,'127.0.0.1',r));const port=sock.address().port;await new Promise(r=>sock.close(r));const url='http://127.0.0.1:'+port;
 const p=spawn(process.execPath,[path.join(root,'server.js')],{cwd:root,env:{...process.env,PORT:String(port),PORTAL_HOST:'127.0.0.1',PORTAL_DATA_DIR:data,PORTAL_OPEN:'0'},stdio:['ignore','ignore','pipe']});let browser,logs='';p.stderr.on('data',c=>logs+=c);
 try{
  for(let i=0;i<60;i++){if((await fetch(url+'/api/auth/status').catch(()=>null))?.ok)break;await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch(process.env.PORTAL_CHROME_PATH?{executablePath:process.env.PORTAL_CHROME_PATH}:{channel:'chrome'});
  const pg=await browser.newPage({viewport:{width:1440,height:980},deviceScaleFactor:1}),errors=[];pg.on('pageerror',e=>errors.push(e.message));await pg.route('**/*',r=>r.request().url().startsWith(url)||r.request().url().startsWith('data:')||r.request().url().startsWith('about:')?r.continue():r.abort());
  a.ok((await pg.request.post(url+'/api/auth/setup',{data:{pin:'123456'}})).ok());
  const cfg=JSON.parse(await fs.readFile(path.join(root,'examples/demo-config.json'),'utf8'));const fresh=await (await pg.request.get(url+'/api/config')).json();cfg.updatedAt=fresh.updatedAt;
  // Deliberate names that match UI labels; verify they are never translated.
  cfg.pages[1].items.push({id:'user-cn',type:'service',name:'设置',url:'https://example.org',iconType:'preset',iconValue:'globe',color:'transparent',monitor:false});
  cfg.widgets.stickyNotes.push({id:'user-note',pageId:'demo-workspace',title:'关闭',content:'设置 · 删除 · 正常',x:600,y:300,width:300,height:200,hidden:false});
  cfg.pages[1].widgets.enabled.push('notes');
  a.ok((await pg.request.put(url+'/api/config',{data:cfg})).ok());
  await pg.goto(url,{waitUntil:'domcontentloaded'});await pg.locator('.grid-item[data-id=demo-files]').waitFor();
  const to=async lang=>{await pg.locator('#btnSettingsHub').click();await pg.locator('#portalLanguage').selectOption(lang);await pg.locator('#portalLanguageSave').click();await pg.waitForFunction(v=>document.documentElement.lang===v&&!document.documentElement.classList.contains('auth-pending'),lang);await pg.locator('#btnSettingsHub').waitFor();};
  await to('en');await pg.locator('.grid-item[data-id=demo-files]').waitFor();
  a.equal(await pg.locator('#btnSettingsHub').getAttribute('aria-label'),'Manage & settings');a.equal(await pg.locator('#btnAiAssistant').getAttribute('aria-label'),'AI assistant');
  await pg.locator('#btnSettingsHub').click();await pg.locator('#settingsHubModal').getByText('Widget library',{exact:true}).waitFor();
  const shots=process.env.PORTAL_SCREENSHOTS_DIR;if(shots){await fs.mkdir(shots,{recursive:true});await pg.screenshot({path:path.join(shots,'settings-en.png'),animations:'disabled'});}
  await pg.locator('#settingsHubModal .modal-close').click();await pg.locator('#btnPageSwitcher').click();await pg.locator('#pagePopover').getByText('Workspace · Demo',{exact:true}).click();
  await pg.locator('.grid-item[data-id=user-cn]').waitFor();a.equal(await pg.locator('.grid-item[data-id=user-cn] .app-label').innerText(),'设置');
  await pg.locator('.sticky-note[data-note-id=user-note]').waitFor();a.equal(await pg.locator('.sticky-note[data-note-id=user-note] .sticky-note-title').inputValue(),'关闭');a.equal(await pg.locator('.sticky-note[data-note-id=user-note] textarea').inputValue(),'设置 · 删除 · 正常');
  await pg.locator('#btnPageSwitcher').click();await pg.locator('#pagePopover').getByText('Home · Demo',{exact:true}).click();
  await pg.locator('.grid-item[data-id=demo-files]').waitFor();await pg.locator('#widgetsContainer').getByText(/DEMO · Traffic trend/).first().waitFor();await pg.waitForTimeout(700);
  if(shots)await pg.screenshot({path:path.join(shots,'desktop-en.png'),animations:'disabled'});
  // Actual English exposure in optional module and notes UI.
  await pg.locator('#btnNoteCount').click();await pg.getByRole('button',{name:'New note',exact:true}).waitFor();await pg.keyboard.press('Escape');
  await pg.locator('#btnSettingsHub').click();await pg.locator('#btnOptionalModules').click();await pg.getByText('Service connectivity',{exact:true}).first().waitFor();await pg.locator('#modulesModal .modal-close').click();
  await pg.reload({waitUntil:'domcontentloaded'});await pg.locator('.grid-item[data-id=demo-files]').waitFor();a.equal(await pg.locator('html').getAttribute('lang'),'en');
  if(shots){await pg.setViewportSize({width:390,height:844});await pg.waitForTimeout(400);a.equal(await pg.evaluate(()=>document.documentElement.scrollWidth),390);await pg.screenshot({path:path.join(shots,'mobile-en.png'),animations:'disabled'});await pg.setViewportSize({width:1440,height:980});}
  await to('zh-CN');await pg.locator('.grid-item[data-id=demo-files]').waitFor();a.equal(await pg.locator('#btnSettingsHub').getAttribute('aria-label'),'管理与设置');
  const c=await (await pg.request.get(url+'/api/config')).json();a.equal(c.uiLocale,'zh-CN');a.equal(c.pages[1].items.find(x=>x.id==='user-cn').name,'设置');a.equal(c.widgets.stickyNotes.find(x=>x.id==='user-note').content,'设置 · 删除 · 正常');
  if(shots){await pg.waitForTimeout(500);await pg.screenshot({path:path.join(shots,'desktop-zh.png'),animations:'disabled'});}
  a.deepEqual(errors,[]);console.log('PASS: zh/en settings, reload persistence, widget/module/note labels, untouched user data, mobile geometry, demo screenshots');
 }catch(e){console.error(e,logs);process.exitCode=1;}finally{await browser?.close();if(p.exitCode===null){p.kill();await new Promise(r=>p.once('exit',r));}await fs.rm(data,{recursive:true,force:true});}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
