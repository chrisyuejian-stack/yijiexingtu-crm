import test from 'node:test';
import assert from 'node:assert/strict';
import {school,call,ok,content,model,ai,accountToken} from './fixtures-ai.mjs';
import {setup} from './fixtures-credit.mjs';
import {articleMetadata,contentImageIds,momentsCardTemplates} from '../src/server/content-document.js';
import {contentFlags,suggestionText} from '../src/server/content-flags.js';

const brand=s=>call(s,'settings/brand');
const put=(s,c,article)=>call(s,'content/'+c.id,'PUT',{version:c.version,article});
const cards=tpl=>({tpl,kicker:'',title:'',body:'',items:[],badge:'',image_id:null,pan_y:50,fit:'cover'});
async function image(s,id='img_card136') {
 await s.r.settingsGalleryCreate({id,r2_key:'local/'+id,mime:'image/png',width:100,height:100,tags:[],consent:false},s.user);return id;
}
async function promo(s) {
 const db=s.f.db.raw;
 for(const id of ['logo136_'+s.t.id,'qr136_'+s.t.id])db.prepare('INSERT INTO promo_images(id,tenant_id,owner_id,kind,created_at) VALUES(?,?,?,?,0)').run(id,s.t.id,s.user.id,'brand');
 db.prepare('INSERT INTO tenant_promo_assets(tenant_id,logo_key,qr_key,updated_by,updated_at) VALUES(?,?,?,?,0)').run(s.t.id,'logo136_'+s.t.id,'qr136_'+s.t.id,s.user.id);
 return {logo:'logo136_'+s.t.id,qr:'qr136_'+s.t.id};
}

test('#136 品牌三表回退、二维码来源标记、空配置旧DTO兼容，聚合只读不写库',()=>school(async s=>{
 const db=s.f.db.raw,base='/'+s.t.slug+'/api';
 const empty=ok(await brand(s));assert.equal(empty.qr_image_id,null);assert.equal('qr_url' in empty,false);assert.equal('qr_source' in empty,false);
 assert.deepEqual(Object.keys(empty).sort(),['version','name','logo','login_bg','primary_color','qr_image_id'].sort());
 db.prepare('UPDATE tenant_branding SET consultant_qr=? WHERE tenant_id=?').run('https://example.test/institution-qr',s.t.id);
 let dto=ok(await brand(s));assert.equal(dto.qr_url,'https://example.test/institution-qr');assert.equal(dto.qr_source,'institution_settings');
 const assets=await promo(s);dto=ok(await brand(s));assert.equal(dto.logo,base+'/promo/images/'+assets.logo);assert.equal(dto.qr_url,base+'/promo/images/'+assets.qr);assert.equal(dto.qr_source,'promo_assets');
 db.prepare('UPDATE tenant_branding SET logo=?,login_bg=? WHERE tenant_id=?').run('https://example.test/original-logo','https://example.test/bg',s.t.id);
 const id=await image(s);dto=ok(await call(s,'settings/brand','PATCH',{version:dto.version,qr_image_id:id}));
 assert.equal(dto.logo,'https://example.test/original-logo');assert.equal(dto.login_bg,'https://example.test/bg');assert.equal(dto.qr_url,base+'/gallery/'+id+'/file');assert.equal(dto.qr_source,'brand_gallery');
 const rows=()=>['tenant_branding','tenant_brand','tenant_promo_assets'].map(t=>db.prepare('SELECT * FROM '+t).all());const before=rows();
 const raw=await s.r.settingsBrand();assert.equal(raw.consultant_qr,'https://example.test/institution-qr');assert.equal(raw.logo_key,assets.logo);
 assert.equal(ok(await brand(s)).qr_source,'brand_gallery');assert.deepEqual(rows(),before);
 dto=ok(await call(s,'settings/brand','PATCH',{version:dto.version,qr_image_id:null}));assert.equal(dto.qr_source,'promo_assets');
 db.prepare('UPDATE tenant_promo_assets SET qr_key=NULL WHERE tenant_id=?').run(s.t.id);assert.equal(ok(await brand(s)).qr_source,'institution_settings');
 db.prepare('UPDATE tenant_branding SET consultant_qr=NULL WHERE tenant_id=?').run(s.t.id);assert.equal('qr_url' in ok(await brand(s)),false);
}));

test('#136 非管理员按内容/方案/成长报告只读品牌，PATCH权限不放宽，独立模块仍可读',()=>school(async s=>{
 const consultant=await accountToken(s,['consultant']),academic=await accountToken(s,['academic']);
 for(const token of [consultant.token,academic.token]) {
  assert.equal(ok(await call(s,'settings/brand','GET',undefined,token)).name,s.t.name);
  const current=ok(await brand(s));
  ok(await call(s,'settings/brand','PATCH',{version:current.version,primary_color:'#123456'},token));
 }
 const finance=await accountToken(s,['finance']);
 ok(await call(s,'settings/brand','GET',undefined,finance.token));
 ok(await call(s,'settings/brand','PATCH',{version:1,primary_color:'#123456'},finance.token),403);
 const db=s.f.db.raw;
 db.prepare("UPDATE tenant_modules SET enabled=0 WHERE tenant_id=? AND id IN('settings','plans','growth_reports')").run(s.t.id);
 ok(await call(s,'settings/brand','GET',undefined,consultant.token));ok(await call(s,'settings/profile','GET',undefined,consultant.token),404);
 ok(await call(s,'settings/brand','PATCH',{version:1,primary_color:'#123456'},consultant.token),404);
 db.prepare("UPDATE tenant_modules SET enabled=CASE WHEN id='plans' THEN 1 ELSE 0 END WHERE tenant_id=? AND id IN('content','plans','growth_reports')").run(s.t.id);
 ok(await call(s,'settings/brand','GET',undefined,consultant.token));
 db.prepare("UPDATE tenant_modules SET enabled=CASE WHEN id='growth_reports' THEN 1 ELSE 0 END WHERE tenant_id=? AND id IN('content','plans','growth_reports')").run(s.t.id);
 ok(await call(s,'settings/brand','GET',undefined,academic.token));
 db.prepare("UPDATE tenant_modules SET enabled=0 WHERE tenant_id=? AND id='growth_reports'").run(s.t.id);
 ok(await call(s,'settings/brand','GET',undefined,consultant.token),404);
}));

test('#136 品牌聚合多租户隔离，路径与根路由链接均同源',()=>school(async s=>{
 const login=await call(s,'/api/auth/login','POST',{phone:'13911112222',password:'PhaseTwoSecure9',turnstile:'fixture-valid'},null);ok(login);
 const rootToken=login.headers.get('set-cookie').split(';')[0].split('=').slice(1).join('=');
 const a=await promo(s),other={...await setup(s.f,1,'otherbrand136'),f:s.f};
 const b=await promo(other);assert.notEqual(a.logo,b.logo);
 assert.equal(ok(await brand(s)).logo,'/'+s.t.slug+'/api/promo/images/'+a.logo);
 assert.equal(ok(await brand(other)).logo,'/'+other.t.slug+'/api/promo/images/'+b.logo);
 assert.equal(ok(await call(s,'/api/settings/brand','GET',undefined,rootToken)).qr_url,'/api/promo/images/'+a.qr);
}));

test('#136 卡片默认值、九张卡片、可选/null/空数组与footer.logo兼容',()=>school(async s=>{
 assert.deepEqual(articleMetadata({author:'旧作者'}),{author:'旧作者'});
 assert.deepEqual(articleMetadata({moments_cards:undefined}),{});
 assert.deepEqual(articleMetadata({moments_cards:null}),{moments_cards:null});
 assert.deepEqual(articleMetadata({moments_cards:[]}),{moments_cards:[]});
 const input=momentsCardTemplates.map(tpl=>({tpl,unknown:'剔除'}));
 const expected=momentsCardTemplates.map(cards);let c=await content(s,{type:'moments',article:{moments_cards:input,footer:{qr:true,address:false,logo:true,unknown:true}}});
 assert.deepEqual(c.article,{moments_cards:expected,footer:{qr:true,address:false,logo:true}});
 c=ok(await call(s,'content/'+c.id,'PUT',{version:c.version,title:'继续编辑'}));assert.deepEqual(c.article.moments_cards,expected);
 c=ok(await put(s,c,{moments_cards:Array.from({length:9},(_,i)=>({tpl:'cover',pan_y:i===0?0:i===8?100:33.3,fit:'contain'})),footer:{logo:false}}));assert.equal(c.article.moments_cards.length,9);assert.equal(c.article.moments_cards[1].pan_y,33.3);
 c=ok(await put(s,c,{moments_cards:null}));assert.deepEqual(c.article,{moments_cards:null});
}));

test('#136 卡片纯文本与所有字段边界校验，非法值422且不产生修订',()=>school(async s=>{
 const c=await content(s),db=s.f.db.raw,before=db.prepare('SELECT COUNT(*) n FROM content_revisions').get().n;
 const invalid=[null,[],{tpl:'unknown'},{tpl:'cover',image_id:''},{tpl:'cover',image_id:1},{tpl:'cover',fit:'stretch'},{tpl:'cover',fit:null},...[-1,101,null,'50'].map(pan_y=>({tpl:'cover',pan_y})),{tpl:'cover',items:'text'},{tpl:'cover',items:[null]},{tpl:'cover',items:Array(5).fill('x')},{tpl:'cover',items:['x'.repeat(81)]}];
 for(const [key,max] of [['kicker',30],['title',80],['body',300],['badge',30]]) {
  assert.equal(articleMetadata({moments_cards:[{tpl:'cover',[key]:'字'.repeat(max)}]}).moments_cards[0][key].length,max);
  invalid.push({tpl:'cover',[key]:'字'.repeat(max+1)},{tpl:'cover',[key]:'<b>注入</b>'},{tpl:'cover',[key]:null});
 }
 for(const value of invalid)ok(await put(s,c,{moments_cards:[value]}),422);
 for(const value of [NaN,Infinity,-Infinity])assert.throws(()=>articleMetadata({moments_cards:[{tpl:'cover',pan_y:value}]}),e=>e.status===422);
 for(const article of [{moments_cards:{}},{moments_cards:Array(10).fill({tpl:'cover'})},{footer:{logo:'true'}}])ok(await put(s,c,article),422);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM content_revisions').get().n,before);
}));

test('#136 卡片图片归属/隐藏/修订引用保护、去重与清空后历史保留',()=>school(async s=>{
 const id=await image(s),other={...await setup(s.f,1,'othercard136'),f:s.f},foreign=await image(other,'img_foreign136');
 let c=await content(s,{type:'moments',article:{moments_cards:[{tpl:'cover',image_id:id},{tpl:'qr_end',image_id:id}],header_image_id:id,qr_image_id:id}});
 assert.deepEqual(contentImageIds(c),[id]);
 assert.equal(s.f.db.raw.prepare('SELECT COUNT(*) n FROM setting_asset_refs WHERE tenant_id=? AND image_id=?').get(s.t.id,id).n,1);
 for(const image_id of ['missing',foreign])assert.equal(ok(await put(s,c,{moments_cards:[{tpl:'cover',image_id}]}),422).error,'invalid_image');
 assert.equal(ok(await call(s,'gallery/'+id,'DELETE',{version:1})).hidden,true);
 c=ok(await call(s,'content/'+c.id,'PUT',{version:c.version,title:'绑定隐藏图仍可保存'}));
 c=ok(await call(s,'content/'+c.id+'/status','POST',{version:c.version,status:'ready'}));
 assert.equal(c.article.moments_cards[0].image_id,id);
 const fresh=await content(s);assert.equal(ok(await put(s,fresh,{moments_cards:[{tpl:'cover',image_id:id}]}),422).error,'invalid_image');
 c=ok(await put(s,c,{moments_cards:[]}));assert.deepEqual(contentImageIds(c),[]);
 assert.equal((await s.r.settingsGallery(id)).deleted_at,null);
 assert.equal(s.f.db.raw.prepare('SELECT COUNT(*) n FROM setting_asset_refs WHERE tenant_id=? AND image_id=?').get(s.t.id,id).n,3);
}));

test('#136 卡片图片并发删除回滚内容、修订与引用',()=>school(async s=>{
 const id=await image(s),c=await content(s),batch=s.f.db.batch.bind(s.f.db);let raced=false;
 const before=s.f.db.raw.prepare('SELECT COUNT(*) n FROM content_revisions').get().n;
 s.f.db.batch=async ops=>{if(!raced&&ops.some(x=>x.query.startsWith('UPDATE content_items SET'))){raced=true;s.f.db.raw.prepare('UPDATE gallery_images SET deleted_at=1 WHERE tenant_id=? AND id=?').run(s.t.id,id);}return batch(ops);};
 try {assert.equal(ok(await put(s,c,{moments_cards:[{tpl:'cover',image_id:id}]}),422).error,'invalid_image');}finally{s.f.db.batch=batch;}
 assert.equal(ok(await call(s,'content/'+c.id)).article,null);assert.equal(s.f.db.raw.prepare('SELECT COUNT(*) n FROM content_revisions').get().n,before);
 assert.equal(s.f.db.raw.prepare('SELECT COUNT(*) n FROM setting_asset_refs WHERE tenant_id=? AND image_id=?').get(s.t.id,id).n,0);
}));

test('#136 文档与AI卡片文字均进入广告法扫描，含items、badge与caption',()=>{
 const doc={blocks:[{type:'paragraph',text:'普通正文'}],article:{moments_cards:[{tpl:'metric',kicker:'第一',title:'最佳',body:'最专业',badge:'保过',items:['国家级']}]}};
 const text=suggestionText(doc);for(const term of ['第一','最佳','最专业','保过','国家级']){assert.ok(text.includes(term));assert.ok(contentFlags(doc).some(x=>x.kind==='ad_law'&&x.quote===term));}
 assert.ok(contentFlags({caption:'顶级课堂',cards:[]}).some(x=>x.quote==='顶级'));
});

test('#136 moments-cards默认六槽、模板协议、幂等只计一次且不写原内容',()=>school(async s=>{
 const defaultSlots=['cover','checklist','photo_caption','quote','metric','qr_end'];
 const c=await content(s,{type:'moments',article:{theme:'元数据不发给AI'}}),before=await s.r.contentGet(c.id);
 model(s,request=>{
  const prompt=JSON.parse(request.messages[1].content);assert.deepEqual(prompt.slots,defaultSlots.map(tpl=>({tpl})));assert.equal(prompt.tone,'playful');assert.equal(prompt.instruction,'寒假体验邀请');assert.equal(prompt.user_references,'原创素材');
  assert.equal(request.max_tokens,8192);assert.ok(request.deadline_at-Date.now()>115000);assert.ok(request.messages[0].content.includes('120字'));
  assert.equal(JSON.stringify(request).includes('元数据不发给AI'),false);
  return {suggestions:[{payload:{caption:'一起开启艺术之旅',cards:prompt.slots.map(x=>({...x,title:'体验艺术',body:'【待填：时间】'})),article:{theme:'篡改'}}}]};
 });
 const input={content_id:c.id,tone:'playful',instruction:'寒假体验邀请',references:'原创素材'},key=crypto.randomUUID();
 const result=ok(await ai(s,'content/moments-cards',input,key));assert.equal(result.suggestions.length,1);
 const suggestion=result.suggestions[0];assert.equal(suggestion.kind,'content.moments_cards');assert.deepEqual(suggestion.payload.cards.map(x=>x.tpl),defaultSlots);assert.equal(suggestion.payload.article,undefined);
 assert.ok(suggestion.flags.some(x=>x.kind==='placeholder'));
 assert.deepEqual(ok(await ai(s,'content/moments-cards',input,key)),result);assert.equal(s.modelCalls.length,1);assert.deepEqual(await s.r.contentGet(c.id),before);
 ok(await ai(s,'content/moments-cards',{...input,slots:[{tpl:'cover'}]},key),422);
}));

test('#136 AI槽位强制对齐、清洗/裁剪/脱敏/评分剥离，建议可以手动保存',()=>school(async s=>{
 const c=await content(s,{type:'moments'}),slots=[{tpl:'quote',image_id:'客户端忽略'},{tpl:'cover'},{tpl:'qr_end'}];
 model(s,{suggestions:[{payload:{caption:'<b>最佳</b>咨询 13800001111 user@example.test '+ '字'.repeat(400),scores:100,cards:[{tpl:'metric',kicker:'<i>'+ '字'.repeat(40)+'</i>',title:{text:'字'.repeat(100),score:100},body:'<p>字</p>'.repeat(350),badge:'字'.repeat(50),items:['<b>第一</b>',...Array(5).fill('字'.repeat(90))],image_id:'伪造',pan_y:0,score:999},null,{tpl:'cover',title:'扫码开始'}, {tpl:'quote',title:'多余'}]},basis:[{type:'ai_judgement',text:'联系 13800001111'}]}]});
 const result=ok(await ai(s,'content/moments-cards',{content_id:c.id,slots})),pick=result.suggestions[0],p=pick.payload;
 assert.equal(p.caption.length,300);assert.equal(p.cards.length,3);assert.deepEqual(p.cards.map(x=>x.tpl),slots.map(x=>x.tpl));
 assert.equal(p.cards[0].kicker.length,30);assert.equal(p.cards[0].title.length,80);assert.equal(p.cards[0].body.length,300);assert.equal(p.cards[0].badge.length,30);assert.equal(p.cards[0].items.length,4);assert.equal(p.cards[0].items[1].length,80);
 assert.deepEqual(p.cards[1],{tpl:'cover',kicker:'',title:'',body:'',items:[],badge:''});
 const serialized=JSON.stringify(result);for(const bad of ['<b>','<p>','13800001111','user@example.test','"score"','"scores"','image_id','pan_y'])assert.equal(serialized.includes(bad),false,bad);
 assert.ok(pick.flags.some(x=>x.kind==='ad_law'&&x.quote==='最佳'));assert.ok(pick.flags.some(x=>x.kind==='ad_law'&&x.quote==='第一'));
 const saved=ok(await put(s,c,{moments_cards:p.cards,footer:{logo:true}}));assert.equal(saved.article.moments_cards.length,3);assert.equal(saved.article.moments_cards[0].image_id,null);
}));

test('#136 AI请求槽位校验先于模型，九槽/缺项容错，权限/多租户/资料范围不放宽',()=>school(async s=>{
 const c=await content(s,{type:'moments'});model(s,{suggestions:[{payload:{caption:'配文',cards:[]}}]});
 for(const slots of [[],null,{},[null],[{tpl:'bad'}],Array(10).fill({tpl:'cover'})])ok(await ai(s,'content/moments-cards',{content_id:c.id,slots}),422);
 assert.equal(s.modelCalls.length,0);
 const result=ok(await ai(s,'content/moments-cards',{content_id:c.id,slots:Array(9).fill({tpl:'photo_caption'})}));assert.equal(result.suggestions[0].payload.cards.length,9);
 const other={...await setup(s.f,1,'otherai136'),f:s.f};ok(await ai(other,'content/moments-cards',{content_id:c.id}),404);
 const finance=await accountToken(s,['finance']);ok(await ai(s,'content/moments-cards',{content_id:c.id},crypto.randomUUID(),finance.token),403);
 ok(await ai(s,'content/moments-cards',{content_id:c.id,sources:{course_ids:['foreign']}}),404);
 model(s,{suggestions:[{payload:{caption:'',cards:[{title:'出售毒品'}]}}]});assert.equal(ok(await ai(s,'content/moments-cards',{content_id:c.id})).suggestions.length,0);
}));
