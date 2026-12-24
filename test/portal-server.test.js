'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),http=require('node:http'),net=require('node:net'),{spawn}=require('node:child_process');

async function freePort(){
 const sock=net.createServer();await new Promise(r=>sock.listen(0,'127.0.0.1',r));const port=sock.address().port;await new Promise(r=>sock.close(r));return port;
}
async function fixture(run){
 const data=await fs.mkdtemp(path.join(os.tmpdir(),'portal-test-data-'));
 const port=await freePort(),base='http://127.0.0.1:'+port;
 const p=spawn(process.execPath,[path.join(__dirname,'../server.js')],{env:{...process.env,PORT:String(port),PORTAL_HOST:'127.0.0.1',PORTAL_DATA_DIR:data,PORTAL_OPEN:'0',PORTAL_COOKIE_SECURE:'0'},stdio:['ignore','ignore','pipe']});
 let logs='';p.stderr.on('data',c=>logs+=c);
 const req=async(method,route,body,cookie,headers={})=>{
  const r=await fetch(base+route,{method,headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(cookie?{Cookie:cookie}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)});
  let json;try{json=await r.json();}catch{json={};}
  return {status:r.status,json,cookie:(r.headers.get('set-cookie')||'').split(';')[0]};
 };
 try {
  for(let i=0;i<80;i++){if((await req('GET','/api/auth/status').catch(()=>null))?.status===200)break;if(i===79)throw Error('startup '+logs);await new Promise(r=>setTimeout(r,75));}
  const initial=await req('POST','/api/auth/setup',{pin:'123456'});
  assert.equal(initial.status,200);await run({data,req,session:initial.cookie,base});
 }finally{if(p.exitCode===null){p.kill();await new Promise(r=>p.once('exit',r));}await fs.rm(data,{recursive:true,force:true});}
}
test('authenticated lock anywhere, password change revokes old sessions, corrupt auth cannot become fresh setup',async()=>fixture(async({data,req,session:a})=>{
 const {cookie:b}=await req('POST','/api/auth/verify',{pin:'123456'});
 assert.equal((await req('POST','/api/auth/logout',{})).status,401);
 assert.equal((await req('GET','/api/config',undefined,a)).status,200);
 assert.equal((await req('POST','/api/auth/logout',{},a,{Origin:'https://other.invalid'})).status,403);
 assert.equal((await req('POST','/api/auth/logout',{},a)).status,200);
 assert.equal((await req('GET','/api/config',undefined,b)).status,401);
 const {cookie:c}=await req('POST','/api/auth/verify',{pin:'123456'});
 const {cookie:d}=await req('POST','/api/auth/verify',{pin:'123456'});
 const changed=await req('POST','/api/auth/setup',{pin:'234567',currentPin:'123456'},c);assert.equal(changed.status,200);
 assert.equal((await req('GET','/api/config',undefined,d)).status,401);
 assert.equal((await req('GET','/api/config',undefined,changed.cookie)).status,200);
 await fs.writeFile(path.join(data,'auth.json'),'{broken');
 assert.equal((await req('GET','/api/auth/status')).status,503);
 assert.equal((await req('POST','/api/auth/setup',{pin:'345678'})).status,503);
 assert.equal(await fs.readFile(path.join(data,'auth.json'),'utf8'),'{broken');
 await fs.unlink(path.join(data,'auth.json'));
 assert.equal((await req('GET','/api/auth/status')).status,503);
 assert.equal((await req('POST','/api/auth/setup',{pin:'456789'})).status,503);
}));
test('strict revision, redaction, server-only retention, backup and fail-closed corrupt config',async()=>fixture(async({data,req,session})=>{
 const initial=(await req('GET','/api/config',undefined,session)).json;
 assert.deepEqual(initial.items,[]);assert.equal(initial.pages.length,1);assert.deepEqual(initial.modules,[]);
 initial.title='fixture';initial.ai={url:'http://127.0.0.1:19/v1',apiKey:'fixture-private-key',model:'fixture',mode:'openai'};
 initial.widgets.dataPlugins=[{id:'p',title:'fixture',url:'http://127.0.0.1:20/data',authHeader:'fixture-private-header'}];
 const put=await req('PUT','/api/config',initial,session);assert.equal(put.status,200,JSON.stringify(put.json));
 const clean=put.json.config;assert.equal(clean.ai.apiKeyConfigured,true);assert.equal(clean.widgets.dataPlugins[0].authHeaderConfigured,true);
 const ret=JSON.stringify(clean);assert.ok(!ret.includes('fixture-private-key')&&!ret.includes('fixture-private-header'));
 const stale=await req('PUT','/api/config?force=1',initial,session);assert.equal(stale.status,409);assert.ok(!JSON.stringify(stale.json).includes('fixture-private'));
 const future=await req('PUT','/api/config',{...clean,updatedAt:clean.updatedAt+100},session);assert.equal(future.status,409);
 const updated=await req('PUT','/api/config',{...clean,title:'edited'},session);assert.equal(updated.status,200);
 let raw=JSON.parse(await fs.readFile(path.join(data,'config.json'),'utf8'));assert.equal(raw.ai.apiKey,'fixture-private-key');assert.equal(raw.widgets.dataPlugins[0].authHeader,'fixture-private-header');
 assert.ok((await fs.readdir(path.join(data,'config-backups'))).length>=2);
 const changed=updated.json.config;changed.ai.url='http://127.0.0.1:21/v1';changed.widgets.dataPlugins[0].url='http://127.0.0.1:22/data';
 const r=await req('PUT','/api/config',changed,session);assert.equal(r.status,200);assert.equal(r.json.config.ai.apiKeyConfigured,false);assert.equal(r.json.config.widgets.dataPlugins[0].authHeaderConfigured,false);
 await fs.writeFile(path.join(data,'config.json'),'{broken');
 assert.equal((await req('GET','/api/config',undefined,session)).status,503);
 assert.equal((await req('PUT','/api/config',r.json.config,session)).status,503);
 assert.equal(await fs.readFile(path.join(data,'config.json'),'utf8'),'{broken');
}));
test('opt-in generic JSON modules, AI receives only authorized context, configured port check only',async()=>fixture(async({req,session})=>{
 let providerRequests=[],newsRequests=0;
 const provider=http.createServer(async(q,r)=>{
  if(q.url.startsWith('/news')){newsRequests++;r.setHeader('Content-Type','application/json');r.end(JSON.stringify({items:[{title:'fixture-news',url:'https://example.org/a',source:'fixture'}]}));return;}
  let raw='';for await(const chunk of q)raw+=chunk;providerRequests.push({auth:q.headers.authorization,body:JSON.parse(raw)});r.setHeader('Content-Type','application/json');r.end(JSON.stringify({choices:[{message:{content:'fixture response'}}]}));
 });
 await new Promise(r=>provider.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+provider.address().port;
 try{
  let cfg=(await req('GET','/api/config',undefined,session)).json;
  cfg.ai={url:origin+'/v1',apiKey:'fixture-key',model:'dummy',mode:'openai'};
  cfg.widgets.dataPlugins=[{id:'allowed',title:'示例报表',allowAI:true,inlineData:{title:'示例报表',rows:[['fixture-allowed']]}},{id:'notallowed',title:'其他报表',allowAI:false,inlineData:{rows:[['fixture-denied']]}}];
  cfg.pages[0].items=[{id:'monitored',name:'示例',url:origin,monitor:true,type:'service'}];cfg.items=cfg.pages[0].items;
  let put=await req('PUT','/api/config',cfg,session);assert.equal(put.status,200);cfg=put.json.config;
  assert.equal((await req('GET','/api/daily-news?q=fixture',undefined,session)).status,409);assert.equal(newsRequests,0);
  const status=await req('POST','/api/check-status',{targets:[{id:'monitored',url:origin},{id:'unconfigured',url:origin}]},session);assert.equal(status.status,200);assert.deepEqual(status.json.results,{monitored:true});
  async function chat(){
    const job=await req('POST','/api/ai/chat',{message:'统计示例报表',history:[],portalSummary:{pages:[{name:'fixture-layout'}],readonlyContext:{clipboard:{recent:[{excerpt:'fixture-private-clipboard'}]},notes:{items:['fixture-private-note']}}}},session);
    assert.equal(job.status,200);
    for(let i=0;i<50;i++){const j=await req('GET','/api/ai/job?id='+job.json.jobId,undefined,session);if(j.json.status==='done')return;assert.notEqual(j.json.status,'error',JSON.stringify(j.json));await new Promise(r=>setTimeout(r,50));}
    throw Error('fixture AI job did not complete');
  }
  await chat();assert.equal(providerRequests.length,1);assert.equal(providerRequests[0].auth,'Bearer fixture-key');
  let raw=JSON.stringify(providerRequests[0].body);for(const value of ['fixture-layout','fixture-allowed','fixture-denied','fixture-private-clipboard','fixture-private-note','fixture-key'])assert.ok(!raw.includes(value),value);
  cfg.modules=[{id:'daily-news',enabled:true,settings:{url:origin+'/news'}},{id:'ai-context',enabled:true,settings:{layout:true,reports:true,clipboard:false,notes:false}}];
  put=await req('PUT','/api/config',cfg,session);assert.equal(put.status,200);
  const news=await req('GET','/api/daily-news?q=fixture',undefined,session);assert.equal(news.status,200);assert.equal(news.json.items[0].title,'fixture-news');assert.equal(newsRequests,1);
  await chat();assert.equal(providerRequests.length,2);
  raw=JSON.stringify(providerRequests[1].body);for(const value of ['fixture-layout','fixture-allowed'])assert.ok(raw.includes(value),value);
  for(const value of ['fixture-denied','fixture-private-clipboard','fixture-private-note','fixture-key'])assert.ok(!raw.includes(value),value);
 }finally{await new Promise(r=>provider.close(r));}
}));


test('private note image upload and strict raster route',async()=>fixture(async({req,session,base})=>{
 const dataUrl='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR9sAAAAASUVORK5CYII=';
 assert.equal((await req('POST','/api/notes/image',{dataUrl})).status,401);
 assert.equal((await req('POST','/api/notes/image',{dataUrl:'data:image/svg+xml;base64,PHN2Zz4='},session)).status,400);
 assert.equal((await req('POST','/api/notes/image',{dataUrl:'data:image/png;base64,PHN2Zz4='},session)).status,400);
 const up=await req('POST','/api/notes/image',{dataUrl},session);assert.equal(up.status,200);assert.match(up.json.url,/^\/uploads\/notes\/[a-f0-9]{32}\.png$/);
 assert.equal((await fetch(base+up.json.url)).status,401);
 const r=await fetch(base+up.json.url,{headers:{Cookie:session}});assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/png');assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(Buffer.from(await r.arrayBuffer()).toString('base64'),dataUrl.split(',')[1]);
 assert.equal((await req('GET','/uploads/notes/not.png',undefined,session)).status,404);
}));

test('AI job session isolation, abort, validation and context-free connectivity test',async()=>fixture(async({req,session})=>{
 let count=0,entered,seen;const fake=http.createServer(async(q,r)=>{let b='';for await(const c of q)b+=c;seen=JSON.parse(b);count++;if(seen.messages.at(-1).content==='slow'){entered?.();return;}r.setHeader('Content-Type','application/json');r.end(JSON.stringify({choices:[{message:{content:'OK'}}]}));});
 await new Promise(r=>fake.listen(0,'127.0.0.1',r));
 try{
 let cfg=(await req('GET','/api/config',undefined,session)).json;cfg.ai={url:'http://127.0.0.1:'+fake.address().port+'/v1',mode:'openai',model:'fixture'};cfg.modules=[{id:'ai-context',enabled:true,settings:{layout:true}}];
 assert.equal((await req('PUT','/api/config',cfg,session)).status,200);
 assert.equal((await req('POST','/api/ai/chat',{message:'x',history:[{role:'system',content:'bad'}]},session)).status,400);assert.equal(count,0);
 assert.equal((await req('POST','/api/ai/test',{},session)).status,200);assert.equal(count,1);assert.ok(!JSON.stringify(seen).includes('fixture-secret'));
 const ready=new Promise(r=>entered=r),j=await req('POST','/api/ai/chat',{message:'slow',history:[],useContext:false,portalSummary:{pages:[{name:'fixture-secret'}]}},session);assert.equal(j.status,200);await ready;
 assert.ok(!JSON.stringify(seen).includes('fixture-secret'));const other=(await req('POST','/api/auth/verify',{pin:'123456'})).cookie;
 assert.equal((await req('GET','/api/ai/job?id='+j.json.jobId,undefined,other)).status,404);
 assert.equal((await req('DELETE','/api/ai/job?id='+j.json.jobId,undefined,session)).json.status,'cancelled');
 assert.equal((await req('GET','/api/ai/job?id='+j.json.jobId,undefined,session)).json.status,'cancelled');
 }finally{fake.closeAllConnections?.();await new Promise(r=>fake.close(r));}
}));
