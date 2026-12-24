'use strict';
const http=require('node:http'),https=require('node:https');
const MAX_PROMPT=12000,MAX_REPLY=65536;
class AiError extends Error { constructor(status,code,message){super(message);this.name='AiError';this.status=status;this.code=code;} }
function fail(status,code,msg){return new AiError(status,code,msg);}
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function validateChatInput(body){
  if(!plain(body)||typeof body.message!=='string'||!body.message.trim())throw fail(400,'empty_message','请输入消息');
  const message=body.message.trim();if(message.length>MAX_PROMPT)throw fail(400,'message_too_long','单条消息最多 12000 个字符');
  const raw=body.history===undefined?[]:body.history;
  if(!Array.isArray(raw)||raw.length>128)throw fail(400,'invalid_history','对话历史格式无效或过长');
  let history=[];for(const t of raw){
    if(!plain(t)||!['user','assistant'].includes(t.role)||typeof t.content!=='string')throw fail(400,'invalid_role','历史记录仅接受用户或助手的文本消息');
    const content=t.content.trim();if(content)history.push({role:t.role,content:content.slice(0,MAX_PROMPT)});
  }
  const kept=[];let budget=24000;for(const t of history.slice(-10).reverse()){if(t.content.length>budget)break;kept.unshift(t);budget-=t.content.length;}
  return {message,history:kept};
}
function endpoint(raw){
  if(typeof raw!=='string'||!raw.trim()||raw.length>4096||/[\r\n\0]/.test(raw))throw fail(400,'invalid_endpoint','请在 AI 设置中配置有效的 HTTP(S) 接口');
  let u;try{u=new URL(raw.trim().replace(/\{host\}/g,'127.0.0.1'));}catch{throw fail(400,'invalid_endpoint','AI 接口地址格式不正确');}
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.hash)throw fail(400,'invalid_endpoint','接口只接受 HTTP(S)，不能包含用户名、密码或片段');return u;
}
function buildRequest(cfg,chat){
  if(!plain(cfg))throw fail(400,'missing_config','请先配置 AI 接口');const mode=cfg.mode||'openai';
  if(!['openai','webhook'].includes(mode))throw fail(400,'invalid_mode','请选择支持的 AI 接口类型');
  const {message,history}=validateChatInput(chat),systemPrompt=String(chat.systemPrompt||''),url=endpoint(cfg.url),headers={};
  const key=typeof cfg.apiKey==='string'?cfg.apiKey.trim():'';
  if(key){if(key.length>8192||/[^\x20-\x7e]/.test(key))throw fail(400,'invalid_key','AI 密钥格式不正确');headers.Authorization='Bearer '+key;}
  let payload;
  if(mode==='webhook')payload={message,history,systemPrompt,portalSummary:chat.portalSummary||{}};
  else{
    const path=url.pathname.replace(/\/+$/,'');if(!path)url.pathname='/v1/chat/completions';else if(/\/v[0-9]+$/i.test(path))url.pathname=path+'/chat/completions';
    const model=typeof cfg.model==='string'&&cfg.model.trim()?cfg.model.trim():'gpt-4o-mini';
    if(model.length>256||/[\r\n\0]/.test(model))throw fail(400,'invalid_model','请在 AI 设置中填写有效模型名称');
    payload={model,messages:[...(systemPrompt?[{role:'system',content:systemPrompt}]:[]),...history,{role:'user',content:message}]};
    if(cfg.temperature!==undefined&&cfg.temperature!==null&&cfg.temperature!==''){if(typeof cfg.temperature!=='number'||!Number.isFinite(cfg.temperature)||cfg.temperature<0||cfg.temperature>2)throw fail(400,'invalid_temperature','温度应为 0 到 2 之间的数字');payload.temperature=cfg.temperature;}
    if(cfg.maxOutputTokens!==undefined&&cfg.maxOutputTokens!==null&&cfg.maxOutputTokens!==''){if(!Number.isSafeInteger(cfg.maxOutputTokens)||cfg.maxOutputTokens<1||cfg.maxOutputTokens>32768)throw fail(400,'invalid_tokens','最大输出 token 数应为 1–32768 的整数');payload[cfg.tokenParameter==='max_tokens'?'max_tokens':'max_completion_tokens']=cfg.maxOutputTokens;}
  }
  return {url:url.href,payload,headers,mode};
}
function visibleText(x){
  if(typeof x==='string')return x;
  if(!Array.isArray(x))return '';
  return x.filter(v=>plain(v)&&['text','output_text'].includes(v.type)&&typeof v.text==='string').map(v=>v.text).join('');
}
function extractReply(raw,mode='openai'){
  let reply='';if(mode==='webhook'&&Array.isArray(raw)&&raw.length===1)raw=raw[0];
  if(mode==='webhook'&&typeof raw==='string')reply=raw;
  if(plain(raw)){
    if(raw.error)throw fail(502,'provider_error','AI 服务返回错误，请检查接口、模型和密钥');
    const c=Array.isArray(raw.choices)?raw.choices[0]:null;
    reply=visibleText(c?.message?.content)||visibleText(c?.message?.refusal)||visibleText(c?.text);
    if(!reply)for(const k of ['reply','output','response','text','message']){reply=visibleText(raw[k]);if(reply)break;}
  }
  if(!reply.trim())throw fail(502,'missing_reply','接口未返回可显示的回复，请检查协议和模型配置');
  if(reply.length>MAX_REPLY)throw fail(502,'reply_too_long','模型回复过长，请缩小问题范围后重试');return reply.trim();
}
function upstreamStatus(code){
  if(code===401||code===403)return fail(502,'upstream_auth','AI 接口拒绝认证或访问（HTTP '+code+'），请核对密钥和模型权限');
  if(code===429)return fail(503,'upstream_limited','AI 接口达到频率或额度限制（HTTP 429），请稍后重试');
  if(code>=300&&code<400)return fail(502,'upstream_redirect','AI 接口返回重定向；为保护密钥，未跟随跳转');
  return fail(502,'upstream_status','AI 接口返回 HTTP '+code+'，请核对接口路径、模型和请求参数');
}
function requestJsonEndpoint(url,payload,headers={},options={}){
  return new Promise((resolve,reject)=>{
    const method=options.method==='GET'?'GET':'POST';
    let u,body;try{u=endpoint(String(url));body=method==='GET'?Buffer.alloc(0):Buffer.from(JSON.stringify(payload));}catch(e){return reject(e instanceof AiError?e:fail(400,'invalid_request','无法编码 AI 请求'));}
    if(body.length>2*1024*1024)return reject(fail(400,'request_too_large','AI 请求内容过大，请减少上下文'));
    const {signal}=options,max=Math.min(4*1024*1024,Math.max(1,Number(options.maxBytes)||4*1024*1024));
    const timeout=Math.min(180000,Math.max(1,Number(options.timeoutMs)||90000));
    let req,res,timer,settled=false;
    function finish(err,value){if(settled)return;settled=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);if(err){req?.destroy();res?.destroy();reject(err);}else resolve(value);}
    function cancel(){finish(fail(409,'cancelled','本次 AI 请求已停止'));}
    if(signal?.aborted)return cancel();signal?.addEventListener('abort',cancel,{once:true});
    timer=setTimeout(()=>finish(fail(504,'upstream_timeout','AI 接口响应超时，请稍后重试')),timeout);timer.unref?.();
    try{
      const transport=u.protocol==='https:'?https:http;
      req=transport.request(u,{method,headers:{...headers,'Content-Type':'application/json; charset=utf-8','Accept':options.allowText?'application/json, text/plain, text/markdown':'application/json',...(method==='POST'?{'Content-Length':body.length}:{})}},r=>{
        res=r;if(settled){r.destroy();return;}
        const code=r.statusCode||0;if(code<200||code>=300)return finish(upstreamStatus(code));
        if(Number(r.headers['content-length'])>max)return finish(fail(502,'response_too_large','AI 接口返回的数据过大'));
        const chunks=[];let n=0;r.on('data',chunk=>{if(settled)return;n+=chunk.length;if(n>max)return finish(fail(502,'response_too_large','AI 接口返回的数据过大'));chunks.push(chunk);});
        r.on('aborted',()=>finish(fail(502,'upstream_interrupted','AI 接口在回复完成前断开连接')));
        r.on('error',()=>finish(fail(502,'upstream_interrupted','接收 AI 回复时连接中断')));
        r.on('end',()=>{
          if(settled)return;const raw=Buffer.concat(chunks).toString('utf8').trim(),type=String(r.headers['content-type']||'').split(';')[0].trim().toLowerCase();
          if(!raw)return finish(fail(502,'missing_reply','AI 接口返回空响应'));
          try{return finish(null,JSON.parse(raw));}catch{}
          if(options.allowText&&['','text/plain','text/markdown'].includes(type)&&!/^\s*(?:<!doctype|<html\b|<head\b|<body\b)/i.test(raw))return finish(null,raw);
          return finish(fail(502,'invalid_json','AI 接口未返回有效 JSON，请核对接口协议和地址'));
        });
      });
      req.on('error',()=>finish(fail(502,'upstream_network','无法连接 AI 接口，请检查网络、TLS 证书或服务状态')));req.end(method==='GET'?undefined:body);
    }catch{finish(fail(502,'upstream_network','无法建立 AI 接口连接，请核对服务配置'));}
  });
}
async function listModels(cfg,options={}){
 const q=buildRequest(cfg,{message:'models',history:[],systemPrompt:''});
 if(q.mode!=='openai')throw fail(400,'model_listing_unavailable','Webhook 不支持自动获取模型，请手动填写');
 const u=new URL(q.url);if(!/\/chat\/completions\/?$/.test(u.pathname))throw fail(400,'model_listing_unavailable','该自定义路径不支持模型列表，请手动填写');
 u.pathname=u.pathname.replace(/\/chat\/completions\/?$/,'/models');
 const raw=await requestJsonEndpoint(u.href,null,q.headers,{...options,method:'GET',timeoutMs:15000});
 if(!Array.isArray(raw?.data))throw fail(502,'model_listing_unavailable','接口未提供模型列表，请手动填写');
 const ids=raw.data.map(m=>m?.id).filter(x=>typeof x==='string'&&x.length>0&&x.length<=256&&!/[\x00-\x1f]/.test(x));
 return [...new Set(ids)].sort().slice(0,1000);
}
module.exports={AiError,validateChatInput,buildRequest,requestJsonEndpoint,extractReply,listModels};
