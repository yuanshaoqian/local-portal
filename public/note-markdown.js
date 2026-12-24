(function(root,make){
  'use strict';
  if(typeof module==='object'&&module.exports) module.exports=make();
  else root.PortalNoteMarkdown=make();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const MAX=65536;
  const imagePath=/^\/uploads\/notes\/[a-f0-9]{32}\.(?:png|jpg|gif|webp)$/;
  function isNoteImagePath(s){return typeof s==='string'&&s.length<80&&imagePath.test(s)&&!/[\r\n]/.test(s);}
  function imageMarkdown(path,alt='粘贴图片'){
    if(!isNoteImagePath(path))throw new TypeError('无效的便签图片地址');
    alt=String(alt).replace(/[\\\[\]\r\n]/g,' ').trim().slice(0,180)||'图片';return '!['+alt+']('+path+')';
  }
  const chars={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
  const esc=s=>s.replace(/[&<>"']/g,c=>chars[c]);
  function externalLink(s){
    if(!/^https?:\/\//i.test(s)||/[\s\\\x00-\x1f\x7f]/.test(s))return null;
    try{const u=new URL(s);if(!u.hostname||u.username||u.password||!['https:','http:'].includes(u.protocol))return null;return u.href;}catch(_){return null;}
  }
  function inline(s,allowImages=true){
    const re=/\\([\\\x60*!_\[\]()#])|\x60([^\x60\n]{1,1024})\x60|(!?)\[([^\]\n]{0,180})\]\(([^()\s]{1,2048})\)|\*\*([^*\n]{1,1024})\*\*|\*([^*\n]{1,1024})\*/g;
    let out='',pos=0,m;
    while((m=re.exec(s))){out+=esc(s.slice(pos,m.index));pos=re.lastIndex;
      if(m[1]!==undefined)out+=esc(m[1]);
      else if(m[2]!==undefined)out+='<code>'+esc(m[2])+'</code>';
      else if(m[3]!==undefined){const label=m[4],url=m[5];
        if(m[3]==='!'){out+=allowImages&&isNoteImagePath(url)?'<img class="note-md-image" src="'+esc(url)+'" alt="'+esc(label)+'" loading="lazy" decoding="async">':esc(m[0]);}
        else{const href=externalLink(url);out+=href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(label||url)+'</a>':esc(m[0]);}
      }else if(m[6]!==undefined)out+='<strong>'+esc(m[6])+'</strong>';
      else out+='<em>'+esc(m[7])+'</em>';
    }return out+esc(s.slice(pos));
  }
  function renderMarkdown(input,options={}){
    const parseInline=s=>inline(s,options.allowImages!==false);
    if(typeof input!=='string'||!input)return '';
    const cut=input.length>MAX,lines=input.slice(0,MAX).replace(/\r\n?/g,'\n').split('\n');
    let out=[],para=[],list='',fence=false,code=[];
    function endPara(){if(para.length){out.push('<p>'+para.map(parseInline).join('<br>')+'</p>');para=[];}}
    function endList(){if(list){out.push('</'+list+'>');list='';}}
    function flush(){endPara();endList();}
    function endCode(){out.push('<pre><code>'+esc(code.join('\n'))+'</code></pre>');code=[];fence=false;}
    const cells=line=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(c=>c.trim());
    for(let at=0;at<lines.length;at++){const line=lines[at];
      if(fence){if(/^ {0,3}\x60\x60\x60[ \t]*$/.test(line))endCode();else code.push(line);continue;}
      if(/^ {0,3}\x60\x60\x60(?:[\w.+-]{1,32})?[ \t]*$/.test(line)){flush();fence=true;continue;}
      if(!line.trim()){flush();continue;}
      if(line.includes('|')&&at+1<lines.length&&lines[at+1].includes('|')){
        const head=cells(line),rule=cells(lines[at+1]);
        if(head.length>=2&&head.length<=30&&rule.length===head.length&&rule.every(x=>/^:?-{3,}:?$/.test(x))){
          flush();out.push('<div class="md-table-wrap"><table><thead><tr>'+head.map(x=>'<th>'+parseInline(x)+'</th>').join('')+'</tr></thead><tbody>');at++;
          while(at+1<lines.length&&lines[at+1].includes('|')){const row=cells(lines[at+1]);if(row.length!==head.length)break;at++;out.push('<tr>'+row.map(x=>'<td>'+parseInline(x)+'</td>').join('')+'</tr>');}
          out.push('</tbody></table></div>');continue;
        }
      }
      const quote=/^ {0,3}>[ \t]?(.*)$/.exec(line);if(quote){flush();out.push('<blockquote>'+parseInline(quote[1])+'</blockquote>');continue;}
      const h=/^ {0,3}(#{1,6})[ \t]+(.+)$/.exec(line);
      if(h){flush();const t='h'+h[1].length;out.push('<'+t+'>'+parseInline(h[2])+'</'+t+'>');continue;}
      const li=/^ {0,3}([-*+]|\d{1,6}\.)[ \t]+(.*)$/.exec(line);
      if(li){endPara();const kind=/\d/.test(li[1])?'ol':'ul';if(kind!==list){endList();list=kind;out.push('<'+list+'>');}
        const task=/^\[([ xX])\](?:[ \t]+|$)(.*)$/.exec(li[2]);
        if(task){const checked=task[1]!==' ';out.push('<li class="note-md-task"><input type="checkbox" disabled'+(checked?' checked':'')+' aria-label="'+(checked?'已完成':'未完成')+'"> '+parseInline(task[2])+'</li>');}
        else out.push('<li>'+parseInline(li[2])+'</li>');continue;
      }
      endList();para.push(line);
    }
    if(fence)endCode();flush();if(cut)out.push('<p class="note-md-limit">预览仅显示前 65536 个字符，原文不变。</p>');
    return out.join('');
  }
  return Object.freeze({render:renderMarkdown,renderMarkdown,isNoteImagePath,imageMarkdown});
});
