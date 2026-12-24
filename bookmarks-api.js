'use strict';
const fs = require('fs');
const path = require('path');
const core = require('./public/bookmark-core');
const MAX = 40 * 1024 * 1024;
module.exports = function bookmarksApi(dir, send) {
  const file = path.join(dir,'bookmarks.json');
  const stats = path.join(dir,'bookmark-history.json');
  const backups = path.join(dir,'bookmark-backups');
  const read = (f,def) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f,'utf8')) : def;
  const list = () => fs.existsSync(backups) ? fs.readdirSync(backups).filter(s=>/^\d+\.json$/.test(s)).sort().reverse() : [];
  const write = (f,raw) => {
    const tmp = f+'.tmp';
    fs.writeFileSync(tmp,raw,{mode:0o600});
    fs.renameSync(tmp,f);
  };
  let current, history;
  function load() {
    if (!current) {
      const doc = read(file,core.empty());
      current = {...core.validate(doc), version:doc.version || 0};
    }
    history ||= Object.assign(Object.create(null),read(stats,{}));
  }
  return async function handle(req,res,route) {
    const reply = (code,obj) => send(res,code,obj);
    const ok = data => reply(200,data);
    if (req.method === 'GET') {
      load();
      if (route === '/api/bookmarks') return ok({...current, history});
      if (route === '/api/bookmarks/version') return ok({version:current.version});
      if (route === '/api/bookmarks/backups') return ok({files:list().map(f=>Number(f.split('.')[0]))});
      return reply(404,{error:'未知操作'});
    }
    if (!['POST','PUT'].includes(req.method) || !/^application\/json\b/i.test(req.headers['content-type']||'')) {
      return reply(415,{error:'只接受 JSON'});
    }
    const chunks = [];
    let size=0, body;
    for await (const chunk of req) {
      size+=chunk.length;
      if(size>MAX) return reply(413,{error:'书签库过大，请去掉图标或减少书签'});
      chunks.push(chunk);
    }
    try { body=JSON.parse(Buffer.concat(chunks).toString()); }
    catch { return reply(400,{error:'无效的 JSON'}); }
    load();
    // No await between the revision check and atomic rename.
    if (route==='/api/bookmarks/visit' && req.method==='POST') {
      if (!current.items.some(b=>b.id===body?.id && !b.deleted)) return reply(404,{error:'书签不存在'});
      const last=Date.now(), count=(history[body.id]?.count||0)+1;
      history[body.id]={last,count};
      write(stats,JSON.stringify(history));
      return ok({last,count});
    }
    if (body?.version!==current.version) return reply(409,{error:'其他设备已更新书签，请刷新后重试'});
    let next;
    try {
      if (route === '/api/bookmarks/restore' && req.method==='POST') {
        const name=String(body.backup)+'.json';
        if (!list().includes(name)) throw Error('该备份已过期');
        next=core.validate(read(path.join(backups,name)));
      } else if (route==='/api/bookmarks' && req.method==='PUT') {
        next=core.validate(body);
      } else return reply(404,{error:'未知操作'});
    } catch(err) {return reply(400,{error:err.message});}
    next.version=Math.max(Date.now(),current.version+1);
    const raw=JSON.stringify(next);
    if (Buffer.byteLength(raw)>MAX) return reply(413,{error:'超出 40 MB 容量，请取消导入图标或减少书签'});
    fs.mkdirSync(backups,{recursive:true,mode:0o700});
    write(path.join(backups,next.version+'.json'),JSON.stringify(current));
    write(file,raw);
    current=next;
    for (const name of list().slice(12)) {
      try { fs.unlinkSync(path.join(backups,name)); } catch {}
    }
    return ok({version:next.version});
  };
};
