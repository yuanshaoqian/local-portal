'use strict';
const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),net=require('node:net'),http=require('node:http'),{spawn}=require('node:child_process');
const root=path.join(__dirname,'..'),png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR9sAAAAASUVORK5CYII=';
async function port(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
function launch(data,p,extra={}){
 const env={...process.env,PORT:String(p),PORTAL_DATA_DIR:data,PORTAL_OPEN:'0',PORTAL_COOKIE_SECURE:'0',PORTAL_ALLOWED_HOSTS:'',PORTAL_HOST:'',PORTAL_ALLOW_REMOTE_SETUP:'0',...extra};
 const child=spawn(process.execPath,[path.join(root,'server.js')],{cwd:root,env,stdio:['ignore','pipe','pipe']});let logs='';child.stdout.on('data',c=>logs+=c);child.stderr.on('data',c=>logs+=c);
 return {child,base:'http://127.0.0.1:'+p,get logs(){return logs;}};
}
async function wait(s){for(let i=0;i<80;i++){if((await fetch(s.base+'/api/auth/status').catch(()=>null))?.ok)return;if(s.child.exitCode!==null)throw Error(s.logs);await new Promise(r=>setTimeout(r,60));}throw Error('start timeout '+s.logs);}
async function stop(s){if(s.child.exitCode===null&&s.child.signalCode===null){s.child.kill();await new Promise(r=>s.child.once('exit',r));}}
async function expectExit(s){if(s.child.exitCode===null)await new Promise(r=>s.child.once('exit',r));a.notEqual(s.child.exitCode,0,s.logs);}
async function temp(fn){const d=await fs.mkdtemp(path.join(os.tmpdir(),'portal release 中文 '));try{await fn(d);}finally{await fs.rm(d,{recursive:true,force:true});}}
async function setup(s){const r=await fetch(s.base+'/api/auth/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:'123456'})});a.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];}
async function request(s,method,route,cookie,body,headers={}){return fetch(s.base+route,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(body===undefined?{}:{'Content-Type':'application/json'}),...headers},body:body===undefined?undefined:JSON.stringify(body)});}
t('fresh localhost default, DNS rebind rejection, protected Bing and rate-limited PIN',()=>temp(async d=>{
 const s=launch(d,await port());try{await wait(s);a.ok(s.logs.includes('127.0.0.1'));a.equal((await request(s,'GET','/api/bing')).status,401);
 const rebinding=await new Promise((resolve,reject)=>{const q=http.get(s.base+'/api/auth/status',{headers:{Host:'rebind.invalid'}},r=>{r.resume();resolve(r.statusCode);});q.on('error',reject);});a.equal(rebinding,403);
 const c=await setup(s);a.equal((await request(s,'GET','/api/config',c,undefined,{'Sec-Fetch-Site':'cross-site'})).status,403);
 const cfg=await (await request(s,'GET','/api/config',c)).json();a.deepEqual(cfg.items,[]);a.deepEqual(cfg.modules,[]);a.equal(cfg.widgets.calcIconInitialized,true);
 for(let i=0;i<5;i++)a.equal((await request(s,'POST','/api/auth/verify',null,{pin:'999999'})).status,401);
 a.equal((await request(s,'POST','/api/auth/verify',null,{pin:'123456'})).status,429);
 }finally{await stop(s);}
}));
t('explicit LAN bind refuses unprotected first setup',()=>temp(async d=>{const s=launch(d,await port(),{PORTAL_HOST:'0.0.0.0'});try{await wait(s);a.equal((await request(s,'POST','/api/auth/setup',null,{pin:'123456'})).status,403);}finally{await stop(s);}}));
t('exclusive data directory and busy port fail without touching running server; graceful restart preserves PIN',()=>temp(async d=>{
 const p=await port(),data=path.join(d,'actual'),s=launch(data,p);try{await wait(s);const cookie=await setup(s);let other=launch(data,await port());await expectExit(other);a.match(other.logs,/数据目录已锁定/);
 other=launch(path.join(d,'other'),p);await expectExit(other);a.match(other.logs,/already in use/);a.equal((await request(s,'GET','/api/config',cookie)).status,200);
 await stop(s);if(process.platform==='win32'){// child.kill on Windows is forced termination, so emulate documented recovery after verifying the child exited.
  try{await fs.unlink(path.join(data,'.portal-running.lock'));}catch(e){if(e.code!=='ENOENT')throw e;}
 }
 const next=launch(data,p);try{await wait(next);a.equal((await request(next,'GET','/api/auth/status')).status,200);a.equal((await (await request(next,'GET','/api/auth/status')).json()).configured,true);a.equal((await request(next,'POST','/api/auth/verify',null,{pin:'123456'})).status,200);}finally{await stop(next);}
 }finally{await stop(s);}
}));
t('image uploads reject active formats and legacy SVG has sandbox/no-store; file transfer has no overwrite or traversal',()=>temp(async d=>{
 const s=launch(d,await port());try{await wait(s);const c=await setup(s);
 for(const url of ['data:image/svg+xml;base64,PHN2Zz4=','data:image/unknown;base64,PGh0bWw+','data:image/png;base64,PGh0bWw+'])a.equal((await request(s,'POST','/api/upload',c,{type:'icon',filename:'bad.html',dataUrl:url})).status,400);
 const up=await request(s,'POST','/api/upload',c,{type:'icon',dataUrl:png});a.equal(up.status,200);const icon=(await up.json()).url;a.equal((await request(s,'GET',icon)).status,401);const img=await request(s,'GET',icon,c);a.equal(img.status,200);a.equal(img.headers.get('cache-control'),'private, no-store');a.equal(img.headers.get('content-type'),'image/png');
 await fs.writeFile(path.join(d,'icons','legacy.svg'),'<svg xmlns="http://www.w3.org/2000/svg"></svg>');const svg=await request(s,'GET','/uploads/icons/legacy.svg',c);a.equal(svg.status,200);a.match(svg.headers.get('content-security-policy'),/sandbox/);
 const upload=name=>fetch(s.base+'/api/files/upload?name='+encodeURIComponent(name),{method:'POST',headers:{Cookie:c},body:Buffer.from('fixture '+Math.random())});
 a.equal((await upload('../config.json')).status,400);a.equal((await upload('NUL.txt')).status,400);
 const res=await Promise.all([upload('重复 中文.txt'),upload('重复 中文.txt')]);a.ok(res.every(r=>r.status===200));const names=await Promise.all(res.map(r=>r.json()));a.notEqual(names[0].name,names[1].name);
 for(const n of names){const x=await request(s,'GET','/api/files/download?name='+encodeURIComponent(n.name),c);a.equal(x.status,200);a.match(x.headers.get('content-disposition'),/attachment/);a.match(await x.text(),/^fixture /);}
 a.equal((await request(s,'DELETE','/api/files?name=..%2Fconfig.json',c)).status,400);a.equal((await request(s,'GET','/api/files/download?name=..%2Fconfig.json',c)).status,404);a.equal((await fs.readdir(path.join(d,'shared'))).filter(n=>n.startsWith('.portal-upload-')).length,0);
 }finally{await stop(s);}
}));
t('fallback auth never sent to different origin without opt-in',()=>temp(async d=>{
 let received=[];const backup=http.createServer((q,r)=>{received.push(q.headers.authorization||null);r.setHeader('Content-Type','application/json');r.end('{"items":[]}');});await new Promise(r=>backup.listen(0,'127.0.0.1',r));const backupUrl='http://127.0.0.1:'+backup.address().port;
 const primary=http.createServer((q,r)=>{r.writeHead(503);r.end();});await new Promise(r=>primary.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+primary.address().port;
 const s=launch(d,await port());try{await wait(s);const c=await setup(s);
 const data={url,fallbackUrl:backupUrl,authHeader:'Bearer fixture'};a.equal((await request(s,'POST','/api/data-plugin/test',c,data)).status,200);
 a.equal((await request(s,'POST','/api/data-plugin/test',c,{...data,allowFallbackAuth:true})).status,200);a.deepEqual(received,[null,'Bearer fixture']);
 }finally{await stop(s);for(const p of [primary,backup]){p.closeAllConnections?.();await new Promise(r=>p.close(r));}}
}));
