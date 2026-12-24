// Shared browser / Node rules. A folder path never participates in URL identity.
(function (root) {
  'use strict';
  const keyPath = path => JSON.stringify(path);
  const under = (path, parent) => parent.every((part,i) => path[i] === part);
  const empty = () => ({ version: 0, folders: [], items: [] });
  const clean = (s,n) => String(s ?? '').trim().slice(0,n);
  function address(raw) {
    try {
      const s = String(raw || '').trim();
      if (s.length > 8192 || !/^https?:\/\//i.test(s) || /[\x00-\x1f]/.test(s)) return null;
      const u = new URL(s);
      if (u.username || u.password || !u.hostname) return null;
      // Compare canonical browser URLs across folders without dropping path or query data.
      const url = u.href;
      return { url, key: url };
    } catch { return null; }
  }
  function image(s) {
    return typeof s === 'string' && s.length <= 32768 &&
      /^data:image\/(?:png|gif|jpeg|webp|x-icon|vnd\.microsoft\.icon|ico);base64,[a-z0-9+/]+=*$/i.test(s) ? s : '';
  }
  function validPath(p) {
    if (!Array.isArray(p) || p.length > 64 || p.some(x => typeof x !== 'string' || !x.trim() || x.length > 256)) {
      throw Error('目录名称无效或超过 64 层');
    }
    return p.map(x => x.trim());
  }
  function tree(db) {
    const paths = new Map();
    function add(p) {
      if (!p.length || paths.has(keyPath(p))) return;
      add(p.slice(0,-1));
      paths.set(keyPath(p),p);
      if (paths.size > 15000) throw Error('目录过多，请分批整理');
    }
    db.folders.forEach(add);
    db.items.forEach(b => { if (!b.deleted) add(b.path); });
    return Array.from(paths.values());
  }
  function validate(data) {
    if (!Array.isArray(data?.items) || !Array.isArray(data.folders) || data.items.length > 50000 ||
        data.folders.length > 15000) throw Error('书签库格式不正确或超过容量（5 万条）');
    const db = empty(), ids = new Set(), keys = new Set();
    db.folders = data.folders.map(validPath);
    db.items = data.items.map(b => {
      const a = address(b.url);
      if (!a || !/^[a-z0-9_-]{1,80}$/i.test(b.id) || typeof b.id !== 'string' || ids.has(b.id)) throw Error('网址或书签编号无效');
      if (keys.has(a.key)) throw Error('该网址已存在，请检查其他目录和回收站');
      ids.add(b.id);
      keys.add(a.key);
      return { id:b.id, title:clean(b.title,512) || new URL(a.url).hostname,
        url:a.url, path:validPath(b.path), icon:image(b.icon), tags:clean(b.tags,512),
        desc:clean(b.desc,2048), star:!!b.star, added:Number(b.added)||Date.now(), deleted:Number(b.deleted)||0 };
    });
    db.folders = tree(db);
    return db;
  }
  // Only newly accepted entries create folders. Defer allocating IDs until commit.
  function plan(db, rows, mode, target) {
    const replace = mode === 'replace';
    if (replace && !target.length) throw Error('覆盖时请选择具体目录');
    const kept = [], removed = [], seen = new Map(), trash = new Map();
    for (const b of db.items) {
      if (!b.deleted && replace && under(b.path,target)) { removed.push(b); continue; }
      kept.push(b);
      (b.deleted ? trash : seen).set(address(b.url).key,b);
    }
    const accepted = [], duplicates = [], invalid = [], revived = new Set();
    for (const row of rows) {
      const a = address(row.url);
      if (!a) { invalid.push(row); continue; }
      const path = validPath([...target,...(mode === 'separate' ? [row.source] : []),...row.path]);
      const old = seen.get(a.key);
      if (old) { duplicates.push({row, path, old}); continue; }
      const prior = trash.get(a.key);
      if (prior) revived.add(prior.id);
      const b = { id:prior?.id, title:clean(row.title,512)||new URL(a.url).hostname,
        url:a.url, path, icon:image(row.icon)||prior?.icon||'', star:prior?.star||false,
        desc:prior?.desc||'', tags:prior?.tags||'', added:Date.now(), deleted:0 };
      seen.set(a.key,b);
      accepted.push(b);
    }
    return {accepted,duplicates,invalid,removed,revived:revived.size,
      build(id) {
        const items = kept.filter(b => !revived.has(b.id)).concat(accepted.map(b=>({...b,id:b.id||id()})));
        const folders = db.folders.filter(p=>!replace || !under(p,target) || p.length===target.length);
        return validate({items,folders});
      }
    };
  }
  const api = { address,image,empty,validate,plan,tree,keyPath,under };
  if (typeof module !== 'undefined' && module.exports) module.exports=api;
  else root.BookmarkCore=api;
})(globalThis);
