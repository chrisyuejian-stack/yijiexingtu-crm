import test from 'node:test';
import assert from 'node:assert/strict';
import {school,call,ok,content,model,ai,filled,accountToken} from './fixtures-ai.mjs';
import {setup} from './fixtures-credit.mjs';
import {contentChannel,contentSlot} from '../src/server/ai-context.js';
import {prepareContent} from '../src/server/content-document.js';
import {normalizeContentPayload} from '../src/server/ai-filter.js';
import {aiTimeoutMs,aiMaxTokens} from '../src/server/ai-policy.js';

const defaults={article:['lead','body','cta'],moments:['caption',...Array.from({length:9},(_,i)=>'card:'+i)],xhs:['cover',...Array.from({length:8},(_,i)=>'slide:'+i),'caption'],poster:['title','kicker','points','cta'],event_invite:['invite','when_where','agenda','rsvp']};
const paragraph=text=>({type:'paragraph',text});
const counts=s=>['content_items','content_revisions'].map(t=>s.f.db.raw.prepare('SELECT COUNT(*) n FROM '+t).get().n);
function draftModel(s,extra={}) {model(s,req=>{const ctx=JSON.parse(req.messages[1].content);return {suggestions:[{payload:{sections:ctx.slots.map(x=>({section_key:x.key,slot:x.slot,title:x.title,blocks:[paragraph('正文建议')]})),...extra}}]};});}

test('#144 渠道完整槽位白名单、语义推断和新旧动作预算',()=>{
 for(const [type,expected] of Object.entries(defaults))for(const slot of expected)assert.ok(contentChannel(type).slots.includes(slot));
 assert.ok(contentChannel('article').slots.includes('body:12'));assert.deepEqual(contentChannel('group_notice').slots,contentChannel('article').slots);assert.deepEqual(contentChannel('poster_text').slots,defaults.poster);
 for(const [type,title,slot] of [['article','报名预约','cta'],['article','专栏正文','body'],['moments','前3行钩子','caption'],['xhs','3:4封面标题','cover'],['poster','导语副标','kicker'],['event_invite','活动流程表','agenda']])assert.equal(contentSlot(type,'bad',title),slot);
 for(const tier of ['fast','deep']){assert.equal(aiTimeoutMs('content','draft',tier),tier==='fast'?120000:150000);assert.equal(aiMaxTokens('content','draft',tier),6144);assert.equal(aiMaxTokens('content','section',tier),4096);assert.equal(aiMaxTokens('content','moments-cards',tier),8192);assert.equal(aiTimeoutMs('content','outline',tier),tier==='fast'?45000:90000);}
});

test('#144 五渠道旧mock缺失/非法slot均规整，必选标题与唯一key保持，禁止article',()=>school(async s=>{
 for(const type of Object.keys(defaults)){
  const c=await content(s,{type});
  model(s,{suggestions:[{payload:{title_suggestion:'<b>标题建议</b>',article:{author:'伪造'},sections:[{key:'required_1',slot:'foreign:slot',title:'开场',points:['参考']},{key:'last',title:type==='event_invite'?'席位预约':'行动号召',points:[]}]}}]});
  const p=ok(await ai(s,'content/outline',{content_id:c.id})).suggestions[0].payload;
  assert.equal(p.title_suggestion,'标题建议');assert.equal(p.article,undefined);assert.equal(new Set(p.sections.map(x=>x.key)).size,p.sections.length);
  for(const x of p.sections)assert.ok(contentChannel(type).slots.includes(x.slot),type+':'+x.slot);
  for(const title of contentChannel(type).sections)assert.ok(p.sections.some(x=>x.title===title&&x.required));
 }
 const c=await content(s);model(s,{suggestions:[{payload:{sections:Array.from({length:30},(_,i)=>({key:'s'+i,title:'章节'+i,points:[]}))}}]});
 const p=ok(await ai(s,'content/outline',{content_id:c.id})).suggestions[0].payload;assert.equal(p.sections.length,30);for(const title of contentChannel('article').sections)assert.ok(p.sections.some(x=>x.title===title));
}));

test('#144 section五渠道目标与上下文透传脱敏，模型不能改槽位或元数据',()=>school(async s=>{
 for(const [type,slot] of [['article','body:12'],['moments','card:8'],['xhs','slide:7'],['poster','points'],['event_invite','rsvp']]){
  const c=await content(s,{type}),before=await s.r.contentGet(c.id);
  model(s,req=>{const u=JSON.parse(req.messages[1].content);assert.equal(u.slot,slot);assert.equal(u.section_title,'本节主题');assert.deepEqual(u.section_points,['联系 [手机号已隐去]']);assert.equal(u.outline[0].slot,slot);assert.equal(req.temperature,0.8);assert.equal(req.max_tokens,4096);return {suggestions:[{payload:{slot:'model:forgery',section_key:'forged',blocks:[{type:'p',content:'正文建议'}],article:{author:'禁止修改'}}}]};});
  const r=ok(await ai(s,'content/section',{content_id:c.id,section_key:'s1',slot,section_title:'本节主题',section_points:['联系 13800001111'],outline:[{key:'s1',slot,title:'本节主题',points:['给定要点']}]})).suggestions[0];
  assert.equal(r.target.slot,slot);assert.equal(r.payload.slot,slot);assert.equal(r.payload.section_key,'s1');assert.equal(r.payload.article,undefined);assert.equal(r.payload.blocks[0].text,'正文建议');assert.deepEqual(await s.r.contentGet(c.id),before);
 }
}));

test('#144 朋友圈card节按tpl规整，纯card有blocks兜底、裁剪/脱敏/广告法/评分剥离',()=>school(async s=>{
 const c=await content(s,{type:'moments'});
 model(s,{suggestions:[{payload:{card:{tpl:'metric',title:'<b>第一</b>',body:'13800001111 '+'字'.repeat(400),items:['最佳',...Array(5).fill('长'.repeat(90))],scores:99,image_id:'伪造'}}}]});
 const r=ok(await ai(s,'content/section',{content_id:c.id,section_key:'card:3',tpl:'quote'})).suggestions[0];
 assert.equal(r.target.slot,'card:3');assert.equal(r.payload.card.tpl,'quote');assert.equal(r.payload.card.body.length,300);assert.equal(r.payload.card.items.length,4);assert.ok(r.payload.blocks.length);assert.equal(r.payload.card.scores,undefined);assert.equal(r.payload.card.image_id,undefined);assert.equal(JSON.stringify(r).includes('13800001111'),false);assert.ok(r.flags.some(x=>x.kind==='ad_law'&&x.quote==='最佳'));
}));

test('#144 section/draft字段边界与非法跨渠道槽位先于模型拒绝',()=>school(async s=>{
 const c=await content(s);model(s);
 for(const extra of [{slot:'card:0'},{slot:'x'.repeat(41)},{section_title:'字'.repeat(201)},{section_points:Array(21).fill('x')},{section_points:['字'.repeat(501)]},{outline:Array(31).fill({key:'a',title:'a'})},{outline:[{key:'a',title:'a'},{key:'a',title:'b'}]},{tpl:'bad'}])ok(await ai(s,'content/section',{content_id:c.id,section_key:'lead',...extra}),422);
 for(const slots of [[],['card:0'],['lead','lead'],[{slot:'lead',key:'same'},{slot:'body',key:'same'}]])ok(await ai(s,'content/draft',{content_id:c.id,slots}),422);
 assert.equal(s.modelCalls.length,0);
}));

test('#144 全渠道draft一次请求完整原子生成，只落建议、可人工采用并校验建议ID',()=>school(async s=>{
 for(const [type,expected] of Object.entries(defaults)){
  const c=await content(s,{type}),before=await s.r.contentGet(c.id),beforeCounts=counts(s);
  draftModel(s,{title_suggestion:'标题建议',article:{author:'伪造'}});
  const r=ok(await ai(s,'content/draft',{content_id:c.id})),suggestion=r.suggestions[0];assert.equal(suggestion.kind,'content.draft');assert.equal(s.modelCalls.length,1);assert.equal(s.modelCalls[0].max_tokens,6144);assert.ok(s.modelCalls[0].deadline_at-Date.now()>115000);assert.deepEqual(suggestion.payload.sections.map(x=>x.slot),expected);assert.equal(suggestion.payload.article,undefined);assert.deepEqual(counts(s),beforeCounts);assert.deepEqual(await s.r.contentGet(c.id),before);
  const ids=await s.r.contentSuggestionIds([suggestion.id]);assert.equal(ids.length,1);
  const saved=ok(await call(s,'content/'+c.id,'PUT',{version:c.version,title:suggestion.payload.title_suggestion,blocks:suggestion.payload.sections.flatMap(x=>x.blocks),applied_suggestion_ids:[suggestion.id]}));assert.equal(saved.title,'标题建议');assert.deepEqual(saved.applied_suggestion_ids,[suggestion.id]);
 }
}));

test('#144 draft按outline/slots定位并清洗，moments卡片和caption受扫描，缺节/危险内容整篇丢弃',()=>school(async s=>{
 const c=await content(s,{type:'moments'}),before=await s.r.contentGet(c.id);
 model(s,{suggestions:[{payload:{caption:'配文 [请联系] 13800001111',title_suggestion:'<b>标题</b>',sections:[{key:'cap',content:'朋友圈配文',title:'配文'},{key:'photo',card:{tpl:'cover',title:'最佳',body:'<p>艺术体验</p>',score:99}}]}}]});
 const input={content_id:c.id,outline:[{key:'cap',slot:'caption',title:'配文',points:['三行钩子']},{key:'photo',slot:'card:0',title:'首格'}],slots:[{slot:'caption',key:'cap'},{slot:'card:0',key:'photo',tpl:'photo_caption'}]};
 const p=ok(await ai(s,'content/draft',input)).suggestions[0];assert.equal(p.payload.sections[1].card.tpl,'photo_caption');assert.equal(p.payload.sections[1].card.body,'艺术体验');assert.ok(p.payload.sections.every(x=>x.blocks.length));assert.equal(JSON.stringify(p).includes('13800001111'),false);assert.ok(p.flags.some(x=>x.quote==='最佳'));
 model(s,{suggestions:[{payload:{sections:[{slot:'caption',blocks:[paragraph('只有配文')]}]}}]});assert.equal(ok(await ai(s,'content/draft',input)).suggestions.length,0);
 model(s,{suggestions:[{payload:{sections:[{slot:'caption',blocks:[paragraph('配文')]},{slot:'card:0',card:{title:'出售毒品'}}]}}]});assert.equal(ok(await ai(s,'content/draft',input)).suggestions.length,0);assert.deepEqual(await s.r.contentGet(c.id),before);
}));

test('#144 draft支持旧outline无slot、inline正文、权限隔离及失效建议禁止采用',()=>school(async s=>{
 const c=await content(s,{text_format:'inline_v1'});model(s,req=>{const u=JSON.parse(req.messages[1].content);return {suggestions:[{payload:{sections:u.slots.map(x=>({section_key:x.key,slot:x.slot,title:x.title,blocks:[paragraph('最**专业**的体验')]}))}}]};});
 const r=ok(await ai(s,'content/draft',{content_id:c.id,outline:[{key:'intro',title:'导语'},{key:'main',title:'正文'},{key:'end',title:'报名预约'}],text_format:'inline_v1'}));assert.deepEqual(r.suggestions[0].payload.sections.map(x=>x.slot),['lead','body','cta']);assert.ok(r.suggestions[0].flags.some(x=>x.quote==='最专业'));assert.ok(r.suggestions[0].payload.sections[0].blocks[0].text.includes('**专业**'));
 const foreign={...await setup(s.f,1,'foreign144'),f:s.f};ok(await ai(foreign,'content/draft',{content_id:c.id}),404);
 const finance=await accountToken(s,['finance']);ok(await ai(s,'content/draft',{content_id:c.id},crypto.randomUUID(),finance.token),403);
 s.f.db.raw.prepare('UPDATE ai_suggestions SET expires_at=0 WHERE tenant_id=?').run(s.t.id);
 ok(await call(s,'content/'+c.id,'PUT',{version:c.version,applied_suggestion_ids:[r.suggestions[0].id]}),404);
}));

test('#144 moments-cards与draft常见别名规整',()=>school(async s=>{
 const c=await content(s,{type:'moments'});
 for(const key of ['moments_cards','items']){model(s,{suggestions:[{payload:{caption:'配文',[key]:[{title:'模板填词'}]}}]});assert.equal(ok(await ai(s,'content/moments-cards',{content_id:c.id,slots:[{tpl:'cover'}]})).suggestions[0].payload.cards[0].title,'模板填词');}
 assert.deepEqual(normalizeContentPayload('draft',{items:[{key:'lead',heading:'导语',content:'段落'}]}).sections[0].blocks,[paragraph('段落')]);
}));

test('#144 结算后aiFinish抛错全工具回放200，幂等不重复扣点，无不计次误报',()=>school(async s=>{
 const c=await content(s),p=await filled(s);
 for(const [route,input] of [['content/versions',{content_id:c.id}],['plan/polish',{plan_id:p.id}]]){
  const batch=s.f.db.batch.bind(s.f.db);let injected=false;
  s.f.db.batch=async ops=>{const result=await batch(ops);if(!injected&&ops.some(x=>x.query.startsWith("UPDATE ai_requests SET status='done'"))){injected=true;throw Error('post-settlement response failure');}return result;};
  model(s,{suggestions:route.startsWith('content')?[{payload:{versions:{short:'短文',medium:'正文',long:'长文'}}}]:[]});
  const key=crypto.randomUUID();let response;
  try{response=ok(await ai(s,route,input,key));assert.equal(injected,true);}finally{s.f.db.batch=batch;}
  const q=await s.r.aiRequest(s.user.id,key);assert.equal(q.status,'done');assert.equal((await s.r.aiHold(q.hold_id)).status,'settled');assert.deepEqual(ok(await ai(s,route,input,key)),response);assert.equal(s.modelCalls.length,1);
 }
 assert.equal(ok(await call(s,'ai/usage')).fast.used,2);assert.equal(s.f.db.raw.prepare("SELECT COUNT(*) n FROM ai_usage WHERE tenant_id=? AND result<>'ok'").get(s.t.id).n,0);
}));

test('#144 JSON解析重试补assistant/user交替、4000字上限、温度0.8且20秒余量可重试',()=>school(async s=>{
 const c=await content(s),original=Date.now;let clock=original();const messages=[];Date.now=()=>clock;
 try{
  model(s,(request,n)=>{messages.push(structuredClone(request.messages));assert.equal(request.temperature,0.8);if(n===1){clock+=25000;return {content:'bad'.repeat(2000)};}return {suggestions:[{payload:{sections:[{key:'lead',title:'导语',points:[]}]}}]};});
  ok(await ai(s,'content/outline',{content_id:c.id}));assert.equal(s.modelCalls.length,2);assert.deepEqual(messages[1].map(x=>x.role),['system','user','assistant','user']);assert.equal(messages[1][2].content.length,4000);assert.equal(messages[1][3].content,'上一条未能解析，请严格返回指定JSON结构。');assert.equal(s.modelCalls[0].deadline_at,s.modelCalls[1].deadline_at);
  model(s,{content:'invalid'});const failed=ok(await ai(s,'content/outline',{content_id:c.id}),502);assert.deepEqual(Object.keys(failed).sort(),['code','error']);assert.equal(failed.code,'ai_unavailable');assert.equal(s.modelCalls.length,2);assert.equal(ok(await call(s,'ai/usage')).fast.used,1);
 }finally{Date.now=original;}
}));

test('#144 空标题回退且200条建议可保存，201/重复/跨机构建议均拒绝',()=>school(async s=>{
 let c=await content(s,{title:'  '});assert.equal(c.title,'未命名内容');
 c=ok(await call(s,'content/'+c.id,'PUT',{version:c.version,title:'已有标题'}));c=ok(await call(s,'content/'+c.id,'PUT',{version:c.version,title:''}));assert.equal(c.title,'已有标题');
 const ids=Array.from({length:200},(_,i)=>'sg_144_'+i),at=Date.now();
 const insert=s.f.db.raw.prepare('INSERT INTO ai_suggestions(tenant_id,id,user_id,kind,doc_json,created_at,expires_at) VALUES(?,?,?,?,?,?,?)');
 for(const id of ids)insert.run(s.t.id,id,s.user.id,'content.draft',JSON.stringify({id,kind:'content.draft',payload:{sections:[]}}),at,at+60000);
 c=ok(await call(s,'content/'+c.id,'PUT',{version:c.version,applied_suggestion_ids:ids}));assert.equal(c.applied_suggestion_ids.length,200);
 for(const bad of [[...ids,'extra'],[ids[0],ids[0]]])ok(await call(s,'content/'+c.id,'PUT',{version:c.version,applied_suggestion_ids:bad}),422);
 assert.throws(()=>prepareContent({type:'article',subject:'music_interest',applied_suggestion_ids:[...ids,'extra']},null,c.style),e=>e.status===422);
 const other={...await setup(s.f,1,'adopt144'),f:s.f},foreign=await content(other);ok(await call(other,'content/'+foreign.id,'PUT',{version:foreign.version,applied_suggestion_ids:[ids[0]]}),404);
}));
