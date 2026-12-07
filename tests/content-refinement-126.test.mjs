import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './support.mjs';
import {setup} from './fixtures-credit.mjs';
import {school,call,ok,seed,content,model,ai,accountToken} from './fixtures-ai.mjs';
import {articleMetadata,contentImageIds,contentTypes} from '../src/server/content-document.js';
import {builtinContentStyles} from '../src/server/builtin-styles.js';
import {contentScene} from '../src/server/ai-filter.js';
import {subjectPacks} from '../src/server/subject-packs.js';

const packs = {
 stp_article:['极简画廊',['#23425E','#1E242B','#FAF8F5','#B8956A','#68707A'],'noto-serif-sc'],
 stp_content_salon:['黑金音乐厅',['#1C1926','#1D1B22','#FCFBF8','#C9A55C','#6E6878'],'noto-serif-sc'],
 stp_content_coral:['元气珊瑚集',['#C84B61','#2B1E22','#FFF9F7','#F08A5D','#7A636A'],'noto-sans-sc'],
 stp_content_sage:['森系美育志',['#235E4E','#1D2A24','#F7FAF8','#2F7A62','#5F736B'],'noto-serif-sc']
};
const metadata={contact_name:'课程顾问',contact_phone:'咨询分机 123',address:'测试艺术中心',event_time:'周末下午',theme:'gallery',qr_image_id:null};
const put=(s,c,data)=>call(s,'content/'+c.id,'PUT',{version:c.version,...data});
async function image(s,id='img_qr126') {
 await s.r.settingsGalleryCreate({id,r2_key:'local/'+id,mime:'image/png',width:100,height:100,tags:[],consent:false},s.user);
 return id;
}
const count=(s,table)=>s.f.db.raw.prepare('SELECT COUNT(*) n FROM '+table).get().n;

test('#126 poster及历史渠道可创建与保存，全渠道元数据保持整体替换、省略保留和null清除',()=>school(async s=>{
 assert.deepEqual(contentTypes,['article','moments','xhs','poster','poster_text','group_notice','event_invite']);
 for(const type of contentTypes) {
  let c=await content(s,{type,article:{...metadata,unknown:'剔除'}});
  assert.equal(c.type,type);assert.deepEqual(c.article,metadata);
  c=ok(await put(s,c,{title:'更新渠道内容'}));assert.deepEqual(c.article,metadata);
  const stale=c.version;c=ok(await put(s,c,{article:{theme:'salon'}}));assert.deepEqual(c.article,{theme:'salon'});
  assert.deepEqual(ok(await call(s,'content/'+c.id,'PUT',{version:stale}),409).details.latest.article,{theme:'salon'});
  c=ok(await put(s,c,{article:null}));assert.equal(c.article,null);
 }
}));

test('#126 可选白名单不填不返回，边界长度/类型/HTML严格校验且失败不写入',()=>school(async s=>{
 assert.deepEqual(articleMetadata({column:'栏目',author:'作者',unknown:1,theme:undefined}),{column:'栏目',author:'作者'});
 const limits={contact_name:60,contact_phone:60,address:200,event_time:100,theme:40};
 const c=await content(s),before=count(s,'content_revisions');
 for(const [key,max] of Object.entries(limits)) {
  assert.deepEqual(articleMetadata({[key]:'字'.repeat(max)}),{[key]:'字'.repeat(max)});
  for(const value of ['字'.repeat(max+1),null,123,{},'<script>bad</script>'])ok(await put(s,c,{article:{[key]:value}}),422);
 }
 for(const value of ['', ' ', 'x'.repeat(101),123,{},'<img src=x>'])ok(await put(s,c,{article:{qr_image_id:value}}),422);
 assert.deepEqual(articleMetadata({qr_image_id:null}),{qr_image_id:null});
 assert.deepEqual(articleMetadata({qr_image_id:'x'.repeat(100)}),{qr_image_id:'x'.repeat(100)});
 assert.equal(count(s,'content_revisions'),before);assert.equal(ok(await call(s,'content/'+c.id)).version,c.version);
}));

test('#126 二维码缺失/跨机构/已删/新选隐藏均422，隔离与内容权限不变',()=>school(async s=>{
 const other={...await setup(s.f,1,'qr-foreign126'),f:s.f},foreign=await image(other,'img_foreign126');
 const deleted=await image(s,'img_deleted126'),hidden=await image(s,'img_hidden126');
 s.f.db.raw.prepare('UPDATE gallery_images SET deleted_at=1 WHERE tenant_id=? AND id=?').run(s.t.id,deleted);
 s.f.db.raw.prepare('UPDATE gallery_images SET hidden=1 WHERE tenant_id=? AND id=?').run(s.t.id,hidden);
 const c=await content(s),before=count(s,'content_revisions');
 for(const id of ['img_missing126',foreign,deleted,hidden]) {
  assert.equal(ok(await put(s,c,{article:{qr_image_id:id},tenant_id:other.t.id}),422).error,'invalid_image');
  assert.equal(ok(await call(s,'content','POST',{type:'poster',subject:'music_interest',title:'新海报',article:{qr_image_id:id}}),422).error,'invalid_image');
 }
 assert.equal(count(s,'content_revisions'),before);assert.equal(ok(await call(s,'content/'+c.id)).version,c.version);
 ok(await call(other,'content/'+c.id),404);
 const fin=await accountToken(s,['finance']);ok(await call(s,'content/'+c.id,'PUT',{version:c.version,article:metadata},fin.token),403);
}));

test('#126 二维码与封面/正文共用图去重，隐藏后保存和状态更新均保留不可变修订引用',()=>school(async s=>{
 const id=await image(s);let c=await content(s,{type:'poster',article:{header_image_id:id,qr_image_id:id},blocks:[{type:'image',image_id:id,caption:'配图'}]});
 assert.deepEqual(contentImageIds(c),[id]);
 s.f.db.raw.prepare('UPDATE gallery_images SET hidden=1 WHERE tenant_id=? AND id=?').run(s.t.id,id);
 c=ok(await put(s,c,{title:'已绑定隐藏图继续保存'}));
 c=ok(await call(s,'content/'+c.id+'/status','POST',{version:c.version,status:'ready'}));
 const rows=s.f.db.raw.prepare('SELECT id,doc_json FROM content_revisions WHERE tenant_id=? AND content_id=?').all(s.t.id,c.id);
 assert.equal(rows.length,3);
 for(const row of rows) {
  assert.equal(JSON.parse(row.doc_json).article.qr_image_id,id);
  assert.equal(s.f.db.raw.prepare("SELECT COUNT(*) n FROM setting_asset_refs WHERE tenant_id=? AND entity='content_revision' AND entity_id=? AND image_id=?").get(s.t.id,row.id,id).n,1);
 }
 const qr=await image(s,'img_onlyqr126');const q=await content(s,{article:{qr_image_id:qr}});
 assert.equal(s.f.db.raw.prepare('SELECT COUNT(*) n FROM setting_asset_refs WHERE tenant_id=? AND image_id=?').get(s.t.id,qr).n,1);
 assert.equal(ok(await call(s,'gallery/'+qr,'DELETE',{version:1})).hidden,true);
 assert.equal((await s.r.settingsGallery(qr)).deleted_at,null);
 ok(await call(s,'content/'+q.id,'DELETE',{version:q.version}));
 assert.equal(ok(await call(s,'gallery/'+qr,'DELETE',{version:2})).hidden,true);
 assert.equal((await s.r.settingsGallery(qr)).deleted_at,null);
}));

test('#126 二维码检查后并发删除，新增和修改均回滚内容/修订/图片引用/审计',()=>school(async s=>{
 for(const create of [false,true]) {
  const id=await image(s,'img_race126_'+create),c=await content(s),batch=s.f.db.batch.bind(s.f.db);
  const tables=['content_items','content_revisions','setting_asset_refs','audit_log'],before=tables.map(t=>count(s,t));let injected=false;
  s.f.db.batch=async ops=>{
   if(!injected&&ops.some(x=>x.query.startsWith(create?'INSERT INTO content_items':'UPDATE content_items SET'))) {
    injected=true;s.f.db.raw.prepare('UPDATE gallery_images SET deleted_at=1 WHERE tenant_id=? AND id=?').run(s.t.id,id);
   }
   return batch(ops);
  };
  try {
   const r=create?await call(s,'content','POST',{type:'poster',subject:'music_interest',title:'并发海报',article:{qr_image_id:id}}):await put(s,c,{article:{qr_image_id:id}});
   assert.equal(ok(r,422).error,'invalid_image');assert.equal(injected,true);
  } finally {s.f.db.batch=batch;}
  assert.deepEqual(tables.map(t=>count(s,t)),before);assert.equal(ok(await call(s,'content/'+c.id)).article,null);
 }
}));

for(const migratePlatform of [false,true])test('#126 四套内置内容包可列出/选用/切换/读取历史，platform='+migratePlatform,async()=>{
 const f=await fixture({migratePlatform});try {
  const s={...await setup(f,1,'styles126'),f},before=f.db.raw.prepare('SELECT * FROM style_pack_versions ORDER BY id').all();
  const items=ok(await call(s,'styles?doc_type=article')).items;
  assert.deepEqual(items.map(x=>x.id).sort(),Object.keys(packs).sort());
  let previous;
  for(const [id,[name,colors,display]] of Object.entries(packs)) {
   const row=await s.r.planStyle(id),m=JSON.parse(row.manifest_json);
   assert.equal(m.name,name);assert.equal(m.version,'1.0.0');assert.deepEqual(m.doc_types,['article']);assert.deepEqual(m.subjects,['*']);
   assert.deepEqual(['primary','ink','paper','accent','muted'].map(k=>m.tokens.color[k]),colors);assert.equal(m.tokens.font.display,display);
   assert.equal((await s.r.planStyle(id,'1.0.0',true)).version,'1.0.0');assert.equal(await s.r.planStyle(id,'9.9.9'),null);
   const style={pack_id:id,pack_version:'1.0.0'};
   const c=await content(s,{style,type:'poster'});assert.deepEqual(c.style,style);
   if(previous)assert.deepEqual(ok(await put(s,previous,{style})).style,style);
   previous=c;
   assert.deepEqual(ok(await call(s,'styles/'+id+'/versions/1.0.0')).manifest,m);
  }
  assert.deepEqual(f.db.raw.prepare('SELECT * FROM style_pack_versions ORDER BY id').all(),before);
 } finally {f.restore();}
});

for(const migratePlatform of [false,true])test('#126 库内新版优先，停用或撤销范围不被虚拟包复活，platform='+migratePlatform,async()=>{
 const f=await fixture({migratePlatform});try {
  const s={...await setup(f,1,'override126'),f},db=f.db.raw,id='stp_content_salon';
  const m=JSON.parse(builtinContentStyles().find(x=>x.id===id).manifest_json);m.version='2.0.0';m.name='平台上传新版';m.tokens.color.primary='#123456';
  db.prepare('INSERT INTO style_packs(id,name,current_version,active,scope_all,default_plan,created_at) VALUES(?,?,?,1,1,0,0)').run(id,m.name,m.version);
  db.prepare('INSERT INTO style_pack_versions(id,pack_id,version,manifest_json,created_at) VALUES(?,?,?,?,0)').run('sv_override126',id,m.version,JSON.stringify(m));
  assert.deepEqual(JSON.parse((await s.r.planStyle(id)).manifest_json),m);
  const listed=ok(await call(s,'styles?doc_type=article')).items.filter(x=>x.id===id);assert.equal(listed.length,1);assert.equal(listed[0].version,'2.0.0');
  const c=await content(s,{style:{pack_id:id}});assert.equal(c.style.pack_version,'2.0.0');
  db.prepare('UPDATE style_packs SET active=0,scope_all=0 WHERE id=?').run(id);
  assert.equal(ok(await call(s,'styles?doc_type=article')).items.some(x=>x.id===id),false);
  assert.deepEqual(JSON.parse((await s.r.planStyle(id,'2.0.0',true)).manifest_json),m);
  const other={...await setup(f,1,'other126'),f};assert.equal(await other.r.planStyle(id,'2.0.0',true),null);
  ok(await call(other,'content','POST',{type:'poster',subject:'music_interest',title:'不可越权',style:{pack_id:id}}),404);
 } finally {f.restore();}
});

test('#126 场景去噪只作用于投影，原索引和导入定义不变，所有推荐渠道合法',()=>school(async s=>{
 const original=structuredClone(subjectPacks);await seed(s);
 const scenes=ok(await call(s,'content/scenes?subject=music_interest')).items,types=subjectPacks.music_interest.content_types;
 assert.equal(scenes.some(x=>x.name==='家长群学习通知'),false);
 for(const [i,type] of types.entries())if(type.name!=='家长群学习通知')assert.equal(scenes.find(x=>x.id==='music_interest:type:'+i).name,type.name);
 const expected=[['课程介绍 / 招生简章',['article','xhs']],['体验课邀约',['poster','moments']],['考级 / 比赛喜报',['poster','moments']],['演出预告 / 回顾',['event_invite','poster']],['教师风采',['article','xhs']]];
 for(const [name,recommended] of expected)assert.deepEqual(scenes.find(x=>x.name===name).recommended_types,recommended);
 assert.deepEqual(scenes.find(x=>x.id==='showcase').recommended_types,['event_invite','poster']);
 for(const scene of scenes){assert.ok(scene.recommended_types.length);assert.ok(scene.recommended_types.every(x=>['article','moments','xhs','poster','event_invite'].includes(x)));}
 assert.deepEqual(subjectPacks,original);
}));

test('#126 AI精确匹配索引/id/key/name和日历，不误用其他学科或第一场景',()=>{
 const types=[{name:'第一场景',required:['课程']},{id:'explicit',name:'显式场景',required:['特定事项']},{key:'keyed',name:'键场景'}],calendar=[{key:'showcase',name:'汇报演出',required:['节目单']}];
 const ctx=scene=>({doc:{scene,subject:'music_interest'},public:{content_types:types,calendar}});
 for(const scene of ['music_interest:type:1','explicit','显式场景'])assert.equal(contentScene(ctx(scene)),types[1]);
 for(const scene of ['keyed','键场景'])assert.equal(contentScene(ctx(scene)),types[2]);
 for(const scene of ['showcase','汇报演出'])assert.equal(contentScene(ctx(scene)),calendar[0]);
 for(const scene of ['art_interest:type:1','music_interest:type:01','music_interest:type:-1','music_interest:type:9','unknown'])assert.equal(contentScene(ctx(scene)),undefined);
 assert.equal(contentScene(ctx(null)),types[0]);
});

test('#126 五大渠道AI提示与结构、场景必填项准确，仅发送公开元数据且伪造值不返回',()=>school(async s=>{
 await seed(s);const types=subjectPacks.music_interest.content_types;
 for(const [type,marker] of [['article','公众号专栏'],['moments','九宫格'],['xhs','3:4'],['poster','9:16'],['event_invite','席位预约']]) {
  const c=await content(s,{type,scene:'music_interest:type:2',article:{...metadata,contact_name:'本单顾问隐私标记'}}),before=await s.r.contentGet(c.id);
  model(s,{suggestions:[{payload:{sections:[{key:'intro',title:'开场',points:[]}],article:{theme:'模型篡改'}}}]});
  const result=ok(await ai(s,'content/outline',{content_id:c.id}));assert.equal(result.suggestions.length,1);
  const p=result.suggestions[0].payload;
  for(const title of types[2].required)assert.ok(p.sections.some(x=>x.title===title&&x.required));
  for(const title of types[0].required)assert.equal(p.sections.some(x=>x.title===title),false);
  assert.equal(p.article,undefined);assert.ok(JSON.stringify(s.modelCalls[0].messages).includes(marker));
  assert.equal(JSON.parse(s.modelCalls[0].messages[1].content).article_meta.contact_name,'本单顾问隐私标记');
  if(type==='poster')for(const title of ['主标题','导语副标','核心卖点','行动号召'])assert.ok(p.sections.some(x=>x.title===title));
  assert.deepEqual(await s.r.contentGet(c.id),before);
 }
 const c=await content(s,{type:'poster',scene:'showcase'});
 model(s,{suggestions:[{payload:{sections:[{key:'event',title:'演出',points:[]}]}}]});
 const result=ok(await ai(s,'content/outline',{content_id:c.id}));
 assert.equal(result.suggestions[0].payload.sections.some(x=>types[0].required.includes(x.title)),false);
 model(s,{suggestions:[{payload:{blocks:[{type:'paragraph',text:'一起开启艺术之旅'}],article:{theme:'篡改'}}}]});
 const section=ok(await ai(s,'content/section',{content_id:c.id,section_key:'cta'}));assert.equal(section.suggestions[0].payload.blocks[0].text,'一起开启艺术之旅');assert.equal(section.suggestions[0].payload.article,undefined);
}));
