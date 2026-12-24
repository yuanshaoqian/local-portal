'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),net=require('node:net'),http=require('node:http'),{spawn}=require('node:child_process');
const {chromium}=require(process.env.PORTAL_PLAYWRIGHT_MODULE||'playwright-core');
const root=path.join(__dirname,'..'),freePort=async()=>{const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const n=s.address().port;await new Promise(r=>s.close(r));return n;};
(async()=>{
 const data=await fs.mkdtemp(path.join(os.tmpdir(),'portal-ai-browser-')),port=await freePort(),url='http://127.0.0.1:'+port,requests=[];
 const fence=String.fromCharCode(96).repeat(3);let slowClosed=false;
 const provider=http.createServer(async(q,r)=>{if(q.method==='GET'&&q.url==='/v1/models'){r.setHeader('Content-Type','application/json');r.end(JSON.stringify({data:[{id:'fixture'},{id:'fixture-two'}]}));return;}let raw='';for await(const c of q)raw+=c;const body=JSON.parse(raw);requests.push(body);const text=body.messages.at(-1).content;if(text==='慢请求'){r.on('close',()=>slowClosed=true);return;}let reply='**回复成功**';
  if(text==='新建测试便签')reply='建议新建便签。\n'+fence+'portal-actions\n'+JSON.stringify([{action:'create_note',title:'AI 验收',content:'测试正文',pageId:'ops'}])+ '\n'+fence;
  if(text==='错误计划')reply='测试非法计划\n'+fence+'portal-actions\n'+JSON.stringify([{action:'add_service',name:'bad',url:'javascript:alert(1)'}])+'\n'+fence;
  r.setHeader('Content-Type','application/json');r.end(JSON.stringify({choices:[{message:{content:reply}}]}));
 });
 await new Promise(r=>provider.listen(0,'127.0.0.1',r));const endpoint='http://127.0.0.1:'+provider.address().port+'/v1';
 const p=spawn(process.execPath,[path.join(root,'server.js')],{cwd:root,env:{...process.env,PORT:String(port),PORTAL_HOST:'127.0.0.1',PORTAL_DATA_DIR:data,PORTAL_OPEN:'0'},stdio:['ignore','ignore','pipe']});let browser,logs='';p.stderr.on('data',c=>logs+=c);
 try{
  for(let i=0;i<60;i++){if((await fetch(url+'/api/auth/status').catch(()=>null))?.ok)break;await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch(process.env.PORTAL_CHROME_PATH?{executablePath:process.env.PORTAL_CHROME_PATH}:{channel:'chrome'});
  const pg=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];pg.on('pageerror',e=>errors.push(e.message));await pg.route('**/*',r=>r.request().url().startsWith(url)||r.request().url().startsWith('data:')?r.continue():r.abort());
  assert.ok((await pg.request.post(url+'/api/auth/setup',{data:{pin:'123456'}})).ok());
  const get=async()=>await (await pg.request.get(url+'/api/config')).json();
  const cfg=await get();cfg.pages=[{id:'home',name:'主桌面',items:[],widgets:{enabled:[],layout:[]}},{id:'ops',name:'第二页',items:[],widgets:{enabled:[],layout:[]}}];cfg.items=[];cfg.widgets.enabled=[];cfg.ai={url:endpoint,model:'fixture',mode:'openai',apiKey:'fixture-key'};cfg.modules=[{id:'ai-context',enabled:true,settings:{layout:true}}];assert.ok((await pg.request.put(url+'/api/config',{data:cfg})).ok());
  await pg.goto(url,{waitUntil:'domcontentloaded'});await pg.locator('#btnAiAssistant').click();const win=pg.locator('#aiAssistantWindow'),input=win.locator('#aiChatInput');
  const send=async(text)=>{await input.fill(text);await win.locator('button[type=submit]').click();};
  await win.locator('#aiUseContext').uncheck();
  await send('新建测试便签');const plan=win.locator('.ai-pending');await plan.waitFor({timeout:12000});assert.equal((await get()).widgets.stickyNotes?.length||0,0);
  assert.equal(requests[0].messages.filter(x=>x.content==='新建测试便签').length,1);assert.ok(!JSON.stringify(requests[0]).includes('主桌面'));
  await plan.getByRole('button',{name:'执行',exact:true}).click();await win.getByText(/已新建便签/).waitFor({timeout:10000});let live=await get();assert.equal(live.widgets.stickyNotes.length,1);assert.equal(live.widgets.stickyNotes[0].pageId,'ops');assert.equal(live.widgets.stickyNotes[0].content,'测试正文');assert.equal(live.pages[0].widgets.enabled.includes('notes'),false);assert.equal(live.pages[1].widgets.enabled.includes('notes'),true);
  await win.getByRole('button',{name:'撤销最近一次 AI 配置操作'}).click();await win.getByText('已撤销最近一次 AI 配置操作。',{exact:true}).waitFor();assert.equal((await get()).widgets.stickyNotes?.length||0,0);
  await send('错误计划');await win.getByText(/操作计划不可执行/).waitFor({timeout:10000});assert.equal(await plan.count(),0);
  await send('慢请求');await win.locator('#aiStop').waitFor();for(let i=0;i<30&&!requests.some(x=>x.messages.at(-1).content==='慢请求');i++)await pg.waitForTimeout(100);await win.locator('#aiStop').click();await win.getByText('已停止等待本次回复。',{exact:true}).waitFor();for(let i=0;i<30&&!slowClosed;i++)await pg.waitForTimeout(100);assert.ok(slowClosed);
  await send('正常问答');await win.locator('.ai-msg-text strong').getByText('回复成功',{exact:true}).waitFor({timeout:10000});
  await pg.setViewportSize({width:390,height:844});assert.equal(await pg.evaluate(()=>document.documentElement.scrollWidth),390);const rect=await win.boundingBox();assert.ok(rect.x>=0&&rect.x+rect.width<=390);
  await win.locator('#aiCfgToggle').click();await pg.locator('#hubAiModels').click();await pg.locator('#hubAiTestStatus').getByText(/已获取 2 个模型/).waitFor();assert.equal(await pg.locator('#hubAiModelList option').count(),2);await pg.locator('#hubAiTest').click();await pg.locator('#hubAiTestStatus').getByText(/连接成功/).waitFor({timeout:10000});assert.equal(requests.at(-1).messages.filter(x=>x.role==='user').length,1);assert.ok(!JSON.stringify(requests.at(-1)).includes('测试正文'));
  assert.deepEqual(errors,[]);console.log('PASS AI: cross-page confirmed transaction, undo, invalid plan, cancellation, Markdown, context off, connectivity test, mobile');
 }catch(e){console.error(e,logs);process.exitCode=1;}finally{await browser?.close();if(p.exitCode===null){p.kill();await new Promise(r=>p.once('exit',r));}provider.closeAllConnections?.();await new Promise(r=>provider.close(r));await fs.rm(data,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
