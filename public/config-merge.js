(function (root, make) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.PortalConfigMerge = make();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const M=Symbol('missing');
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const bad=k=>k==='__proto__'||k==='constructor'||k==='prototype';
  const part=k=>String(k).replace(/~/g,'~0').replace(/\//g,'~1');
  function invalid(){throw new TypeError('Invalid JSON config');}
  function copy(x,depth=0){
    if(depth>64)invalid();
    if(x===null||typeof x==='string'||typeof x==='boolean'||Number.isFinite(x))return x;
    if(Array.isArray(x)){
      const a=[];
      for(let i=0;i<x.length;i++){const d=Object.getOwnPropertyDescriptor(x,i);if(!d||!own(d,'value'))invalid();a.push(copy(d.value,depth+1));}
      return a;
    }
    if(!obj(x)||![Object.prototype,null].includes(Object.getPrototypeOf(x)))invalid();
    const out={};for(const k of Object.keys(x)){const d=Object.getOwnPropertyDescriptor(x,k);if(bad(k)||!own(d,'value'))invalid();out[k]=copy(d.value,depth+1);}return out;
  }
  function eq(a,b){
    if(a===b)return true;
    if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
    const ak=Object.keys(a);return ak.length===Object.keys(b).length&&ak.every(k=>own(b,k)&&eq(a[k],b[k]));
  }
  const field=(o,k)=>obj(o)&&own(o,k)?o[k]:M;
  const at=(o,path)=>path.reduce((v,k)=>field(v,k),o);
  function drop(o,path){const p=at(o,path.slice(0,-1));if(obj(p))delete p[path[path.length-1]];}
  function set(o,path,value){
    let p=o;for(const k of path.slice(0,-1)){if(!own(p,k))p[k]={};if(!obj(p[k]))invalid();p=p[k];}
    p[path[path.length-1]]=value;
  }
  function keyed(a){
    const seen=new Set();return a.every(x=>{const id=field(x,'id');if(!((typeof id==='string'&&id.length>0)||Number.isFinite(id))||seen.has(id))return false;seen.add(id);return true;});
  }
  const validPath=p=>Array.isArray(p)&&p.length>0&&p.every(k=>typeof k==='string'&&k.length>0&&!bad(k));
  const permittedTop=p=>p.length===1&&p[0]==='items'||p.length===2&&p[0]==='widgets'&&['enabled','layout'].includes(p[1]);
  function withoutSecrets(d){
    drop(d,['ai','apiKey']);drop(d,['ai','clearApiKey']);
    const plugins=at(d,['widgets','dataPlugins']);
    if(Array.isArray(plugins))for(const p of plugins)if(obj(p)){delete p.authHeader;delete p.clearAuthHeader;}
  }
  function merge(base,local,remote,options={}){
    try{
      const docs=[base,local,remote].map(x=>{const v=copy(x);if(!obj(v))invalid();return v;});
      const ts=field(docs[2],'updatedAt');
      for(const d of docs){delete d.updatedAt;withoutSecrets(d);drop(d,['widgets','_perPage']);}
      const mirrors=[];
      for(const s of (options.mirrors||[])){
        if(!s||!validPath(s.top)||!permittedTop(s.top)||!validPath(s.page))invalid();
        const backed=docs.every(d=>Array.isArray(d.pages)&&d.pages.length>0&&keyed(d.pages)&&d.pages.every(p=>at(p,s.page)!==M)&&
          (at(d,s.top)===M||d.pages.some(p=>eq(at(p,s.page),at(d,s.top)))));
        if(backed&&docs.some(d=>at(d,s.top)!==M)){mirrors.push(s);for(const d of docs)drop(d,s.top);}
      }
      const conflicts=new Set();
      function clash(path){conflicts.add(path);return M;}
      function walk(b,l,r,path){
        if(eq(l,r))return l;if(eq(l,b))return r;if(eq(r,b))return l;
        if([b,l,r].every(obj)){
          const out={};for(const k of new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])){
            const v=walk(field(b,k),field(l,k),field(r,k),path+'/'+part(k));if(v!==M)out[k]=v;
          }return out;
        }
        if([b,l,r].every(x=>Array.isArray(x)&&keyed(x))){
          const maps=[b,l,r].map(a=>new Map(a.map(x=>[x.id,x])));const kept=new Map();let i=0;
          for(const id of new Set(maps.flatMap(m=>Array.from(m.keys())))){
            const [bv,lv,rv]=maps.map(m=>m.has(id)?m.get(id):M);const v=walk(bv,lv,rv,path+'/'+i++);if(v!==M)kept.set(id,v);
          }
          const [bo,lo,ro]=[b,l,r].map(a=>a.map(x=>x.id).filter(id=>kept.has(id)));
          const order=eq(lo,ro)?lo:eq(lo,bo)?ro:eq(ro,bo)?lo:null;
          if(!order||order.length!==kept.size)return clash(path);return order.map(id=>kept.get(id));
        }
        return clash(path);
      }
      const config=walk(docs[0],docs[1],docs[2],'');
      if(conflicts.size)return {ok:false,reason:'conflict',conflicts:[...conflicts]};
      if(mirrors.length){
        const pages=config.pages;if(!Array.isArray(pages)||!pages.length)return {ok:false,reason:'conflict',conflicts:['/pages']};
        const page=options.pageId===undefined?pages[0]:pages.find(p=>p.id===options.pageId);
        if(!page)return {ok:false,reason:'conflict',conflicts:['/pages']};
        for(const s of mirrors){const v=at(page,s.page);if(v===M)return {ok:false,reason:'conflict',conflicts:['/pages']};set(config,s.top,copy(v));}
      }
      if(ts!==M)config.updatedAt=ts;return {ok:true,config};
    }catch(_){return {ok:false,reason:'invalid_input',conflicts:['']};}
  }
  return Object.freeze({merge,equal:eq});
});

