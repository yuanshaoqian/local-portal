'use strict';
const fs=require('fs');
const path=require('path');
const crypto=require('crypto');

class PortalStorageError extends Error {
  constructor(message,status=503){super(message);this.status=status;}
}
function plain(value){return !!value&&typeof value==='object'&&!Array.isArray(value);}
function validateTree(value,depth=0){
  if(depth>40)throw new PortalStorageError('配置嵌套过深',400);
  if(Array.isArray(value)){for(const x of value)validateTree(x,depth+1);return;}
  if(plain(value))for(const [k,v] of Object.entries(value)){
    if(['__proto__','constructor','prototype'].includes(k))throw new PortalStorageError('配置包含不允许的字段',400);
    validateTree(v,depth+1);
  }
}
function validateConfig(cfg){
  if(!plain(cfg)||(!Array.isArray(cfg.items)&&!Array.isArray(cfg.pages)))
    throw new PortalStorageError('配置缺少桌面数据',400);
  for(const name of ['items','pages','modules'])if(name in cfg&&!Array.isArray(cfg[name]))throw new PortalStorageError('配置字段无效：'+name,400);
  for(const name of ['widgets','ai','background'])if(name in cfg&&!plain(cfg[name]))throw new PortalStorageError('配置字段无效：'+name,400);
  if('uiLocale' in cfg&&!['zh-CN','en'].includes(cfg.uiLocale))throw new PortalStorageError('Unsupported interface language',400);
  if('updatedAt' in cfg&&(!Number.isSafeInteger(cfg.updatedAt)||cfg.updatedAt<0))throw new PortalStorageError('配置版本无效',400);
  if(cfg.widgets?.dataPlugins!==undefined&&(!Array.isArray(cfg.widgets.dataPlugins)||cfg.widgets.dataPlugins.some(x=>!plain(x))))throw new PortalStorageError('数据插件结构无效',400);
  validateTree(cfg);
  return cfg;
}
function readJson(file,description,fallback){
  if(!fs.existsSync(file))return typeof fallback==='function'?fallback():fallback;
  try{return JSON.parse(fs.readFileSync(file,'utf8'));}
  catch{throw new PortalStorageError(description+'损坏或不可读取，已停止写入，请检查备份。');}
}
function atomicWrite(file,value,raw=false){
  const tmp=file+'.tmp-'+crypto.randomBytes(8).toString('hex');
  let fd;
  try{
    fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,raw?value:JSON.stringify(value,null,2),'utf8');fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;
    fs.renameSync(tmp,file);
  }finally{
    if(fd!==undefined)fs.closeSync(fd);
    try{fs.unlinkSync(tmp);}catch(e){if(e.code!=='ENOENT')throw e;}
  }
}
function clone(value){return JSON.parse(JSON.stringify(value));}
function readConfig(file,defaults,backupDir){
  if(!fs.existsSync(file)){
    if(fs.existsSync(backupDir)&&fs.readdirSync(backupDir).some(s=>s.endsWith('.json')))
      throw new PortalStorageError('配置文件缺失但已有备份，已停止自动初始化。');
    const fresh=clone(defaults);fresh.updatedAt=0;atomicWrite(file,fresh);return fresh;
  }
  const value=readJson(file,'门户配置');
  try{return validateConfig(value);}catch{throw new PortalStorageError('门户配置结构损坏，已停止写入，请检查备份。');}
}
function publicConfig(value){
  const clean=clone(value);
  if(plain(clean.ai)){
    clean.ai.apiKeyConfigured=!!clean.ai.apiKey;
    delete clean.ai.apiKey;
    delete clean.ai.clearApiKey;
  }
  for(const p of clean.widgets?.dataPlugins||[]){
    if(!plain(p))continue;
    p.authHeaderConfigured=!!p.authHeader;
    delete p.authHeader;
    delete p.clearAuthHeader;
  }
  return clean;
}
function mergeSecrets(current,incoming){
  const result=clone(incoming);
  const old=plain(current.ai)?current.ai:{};
  result.ai=plain(result.ai)?result.ai:publicConfig({ai:old}).ai;
  const next=result.ai;
  let key='';
  if(next.clearApiKey===true)key='';
  else if(typeof next.apiKey==='string'&&next.apiKey.trim())key=next.apiKey.trim();
  else if(String(next.url||'')===String(old.url||'')&&String(next.mode||'openai')===String(old.mode||'openai'))key=String(old.apiKey||'');
  delete next.apiKeyConfigured;delete next.clearApiKey;next.apiKey=key;
  const previous=new Map((current.widgets?.dataPlugins||[]).filter(plain).map(p=>[p.id,p]));
  for(const p of result.widgets?.dataPlugins||[]){
    if(!plain(p))continue;
    const oldP=previous.get(p.id)||{};
    let header='';
    if(p.clearAuthHeader===true)header='';
    else if(typeof p.authHeader==='string'&&p.authHeader.trim())header=p.authHeader.trim();
    else if(p.url===oldP.url&&String(p.fallbackUrl||'')===String(oldP.fallbackUrl||'')) header=String(oldP.authHeader||'');
    delete p.authHeaderConfigured;delete p.clearAuthHeader;p.authHeader=header;
  }
  return result;
}
function saveConfig(file,backupDir,current,body){
  validateConfig(body);
  const revision=current.updatedAt||0;
  if(body.updatedAt!==revision)throw new PortalStorageError('stale_config',409);
  const cfg=mergeSecrets(current,body);
  cfg.updatedAt=Math.max(Date.now(),revision+1);
  validateConfig(cfg);
  fs.mkdirSync(backupDir,{recursive:true,mode:0o700});
  const name=String(cfg.updatedAt).padStart(16,'0')+'-'+crypto.randomBytes(3).toString('hex')+'.json';
  atomicWrite(path.join(backupDir,name),current);
  atomicWrite(file,cfg);
  const backups=fs.readdirSync(backupDir).filter(s=>/^\d{16}-[0-9a-f]{6}\.json$/.test(s)).sort().reverse();
  for(const s of backups.slice(20))try{fs.unlinkSync(path.join(backupDir,s));}catch{}
  return cfg;
}
module.exports={PortalStorageError,atomicWrite,readJson,validateConfig,readConfig,publicConfig,saveConfig};

