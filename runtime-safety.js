'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {PortalStorageError}=require('./portal-store');
const types={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',ico:'image/x-icon',svg:'image/svg+xml'};
function loopback(host){return ['127.0.0.1','::1','localhost'].includes(String(host).toLowerCase());}
function privateDir(dir){fs.mkdirSync(dir,{recursive:true,mode:0o700});if(!fs.lstatSync(dir).isDirectory())throw Error('运行数据目录不是普通目录');if(process.platform!=='win32')fs.chmodSync(dir,0o700);}
function acquireDataLock(dir){
 const file=path.join(dir,'.portal-running.lock'),token=crypto.randomBytes(16).toString('hex');
 try{fs.writeFileSync(file,JSON.stringify({pid:process.pid,startedAt:Date.now(),token}),{flag:'wx',mode:0o600});}
 catch(e){if(e.code==='EEXIST')throw Error('数据目录已锁定：停止其他实例后再启动；若确认没有进程运行，按使用说明检查遗留锁。');throw e;}
 const release=()=>{try{const val=JSON.parse(fs.readFileSync(file,'utf8'));if(val.token===token)fs.unlinkSync(file);}catch{}};
 process.once('exit',release);return release;
}
function safeFileName(name){
 if(typeof name!=='string'||!name||name.length>240||Buffer.byteLength(name,'utf8')>240||name==='.'||name==='..'||/[\/\\:*?"<>|\x00-\x1f]/.test(name)||/[. ]$/.test(name)||/^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/i.test(name)||name.startsWith('.portal-upload-'))return null;
 return name;
}
function getRegularFile(dir,name){if(!safeFileName(name))return null;const file=path.join(dir,name);try{const st=fs.lstatSync(file);return st.isFile()?{file,stat:st}:null;}catch(e){if(e.code==='ENOENT')return null;throw e;}}
function parseImage(dataUrl,maxBytes=5*1024*1024){
 const match=typeof dataUrl==='string'&&/^data:image\/(png|jpeg|gif|webp|x-icon|vnd.microsoft.icon);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
 if(!match||match[2].length>Math.ceil(maxBytes/3)*4)throw new PortalStorageError('仅支持 5 MiB 以内的 PNG、JPEG、GIF、WebP、ICO 图片',400);
 const bytes=Buffer.from(match[2],'base64'),kind=match[1];
 const valid=bytes.length>12&&bytes.length<=maxBytes&&bytes.toString('base64')===match[2]&&
  (kind==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):
   kind==='jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:
   kind==='gif'?['GIF87a','GIF89a'].includes(bytes.subarray(0,6).toString('ascii')):
   kind==='webp'?bytes.subarray(0,4).toString('ascii')==='RIFF'&&bytes.subarray(8,12).toString('ascii')==='WEBP':
   bytes.subarray(0,4).equals(Buffer.from([0,0,1,0]))&&bytes.readUInt16LE(4)>0);
 if(!valid)throw new PortalStorageError('图片格式无效',400);
 return {bytes,ext:kind==='jpeg'?'jpg':kind.endsWith('icon')?'ico':kind};
}
function imageType(name){return types[path.extname(name).slice(1).toLowerCase()]||null;}
function storedBytes(dir){return fs.readdirSync(dir,{withFileTypes:true}).filter(e=>e.isFile()).reduce((n,e)=>n+fs.lstatSync(path.join(dir,e.name)).size,0);}
module.exports={loopback,privateDir,acquireDataLock,safeFileName,getRegularFile,parseImage,imageType,storedBytes};
