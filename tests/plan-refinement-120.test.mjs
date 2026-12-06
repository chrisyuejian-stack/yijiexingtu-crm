import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {school,call,ok,filled,parent,accountToken} from './fixtures-plans.mjs';
import {createV2,manualDoc,writeDoc} from './fixtures-v2.mjs';
import {upload} from './fixtures-v041.mjs';
import {builtinPlanSamples,builtinPlanStyle} from '../src/server/builtin-plan-samples.js';
import {builtinStyle} from '../src/server/builtin-styles.js';
import {computeV2} from '../src/server/plan-v2-math.js';
import {blankV2} from '../src/server/plan-v2-convert.js';
const ack={acknowledgements:{manual_pricing:true}};
const colors={stp_folio:['#1E1B26','#211E29','#FCFBF7','#B88D3E','#6B6475'],stp_stage:['#3B1F54','#231B30','#FAF8FD','#D48436','#695E7A'],stp_journal:['#9A4326','#2E231E','#FFFDF9','#C97E34','#746158'],stp_article:['#23425E','#1E242B','#FAF8F5','#B8956A','#68707A'],stp_growth_folio:['#5B3E7A','#261E35','#FCFAFF','#9F73C8','#685C78']};
function lum(hex){const c=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];}
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);

test('#120 五套浅色纸张深色正文至少7:1，组件和文档用途保持兼容',()=>school(async s=>{
 for(const [id,wanted] of Object.entries(colors)){
  const raw=s.f.db.raw.prepare('SELECT manifest_json FROM style_pack_versions WHERE pack_id=? AND version=?').get(id,'1.0.0'),before=JSON.parse(raw.manifest_json);
  const row=await s.r.planStyle(id),m=JSON.parse(row.manifest_json),c=m.tokens.color;
  assert.deepEqual([c.primary,c.ink,c.paper,c.accent,c.muted],wanted);assert.ok(lum(c.paper)>.9);assert.ok(contrast(c.paper,c.ink)>=7);assert.ok(contrast(c.paper,c.muted)>=4.5);
  assert.deepEqual(m.doc_types,before.doc_types);assert.equal(s.f.db.raw.prepare('SELECT manifest_json FROM style_pack_versions WHERE pack_id=? AND version=?').get(id,'1.0.0').manifest_json,raw.manifest_json);
  const custom={id,version:'2.0.0',manifest_json:raw.manifest_json};assert.deepEqual(builtinStyle(custom),custom);
 }
 assert.equal(JSON.parse((await s.r.planStyle('stp_stage')).manifest_json).components['plan.section_header'],'numeral');assert.equal(JSON.parse((await s.r.planStyle('stp_growth_folio')).manifest_json).components['report.header'],'photo');
}));

test('#120 保存当前1.0.0旧深色方案升级内页，指定旧修订仍冻结；已发布2.0.0不被覆盖',()=>school(async s=>{
 let p=await createV2(s),row=await s.r.planGet(p.id),old=JSON.parse(row.manifest_json);old.tokens.color.paper='#16151b';old.tokens.color.ink='#fff8e7';const serialized=JSON.stringify(old),rid='rev_legacy120';
 s.f.db.raw.prepare("INSERT INTO plan_revisions(tenant_id,id,plan_id,seq,student_id,source_lead_id,doc_json,context_id,manifest_json,image_ids_json,action,sent_at,created_at,created_by) SELECT tenant_id,?,plan_id,2,student_id,source_lead_id,doc_json,context_id,?,image_ids_json,action,sent_at,created_at,created_by FROM plan_revisions WHERE tenant_id=? AND id=?").run(rid,serialized,s.t.id,p.current_revision_id);
 s.f.db.raw.prepare('UPDATE plans SET manifest_json=?,current_revision_id=?,version=2 WHERE tenant_id=? AND id=?').run(serialized,rid,s.t.id,p.id);
 assert.equal(ok(await call(s,'plans/'+p.id+'/export','POST',ack)).manifest.tokens.color.paper,'#16151b');
 p=ok(await call(s,'plans/'+p.id));p=ok(await call(s,'plans/'+p.id,'PUT',{version:p.version,doc:writeDoc(p)}));
 assert.equal(ok(await call(s,'plans/'+p.id+'/export','POST',ack)).manifest.tokens.color.paper,colors.stp_folio[2]);
 assert.equal(ok(await call(s,'plans/'+p.id+'/export','POST',{...ack,revision_id:rid})).manifest.tokens.color.paper,'#16151b');
 const newer={...old,version:'2.0.0',name:'机构发布的新版本'};
 s.f.db.raw.prepare('INSERT INTO style_pack_versions(id,pack_id,version,manifest_json,created_at) VALUES(?,?,?,?,?)').run('sv_new120','stp_folio','2.0.0',JSON.stringify(newer),Date.now());s.f.db.raw.prepare("UPDATE style_packs SET current_version='2.0.0' WHERE id='stp_folio'").run();
 const input=manualDoc(s);input.style.pack_version='2.0.0';const fresh=await createV2(s,input);assert.deepEqual(ok(await call(s,'plans/'+fresh.id+'/export','POST',ack)).manifest,newer);
}));

test('#120 四格指标首项不变，按阶段/已知课时/节点条件追加，可选课程不混入课时',()=>{
 const doc=JSON.parse(builtinPlanSamples(Date.parse('2026-12-31T16:00:00Z'))[0].doc_json),c=computeV2(doc);
 assert.deepEqual(c.cover_numbers,[{label:'规划周期',value:'9',unit:'个月',sub:'2027.01 – 2027.09'},{label:'培养阶段',value:'3',unit:'个阶段',sub:'兴趣与基础 · 能力进阶 · 成果展示'},{label:'规划课时',value:'54',unit:'课时',sub:'3 门课程配置'},{label:'关键节点',value:'3',unit:'个里程碑',sub:'基础回顾'}]);
 doc.modules.courses.lines.push({...doc.modules.courses.lines[0],line_id:'tmp_optional',optional:true,qty:{units:999}});assert.equal(computeV2(doc).cover_numbers[2].value,'54');assert.equal(computeV2(doc).cover_numbers[2].sub,'3 门课程配置');
 const empty=blankV2();assert.deepEqual(computeV2(empty).cover_numbers,[{label:'规划周期',value:'',unit:'个月',sub:''}]);
});

test('#120 员工v1/v2导出保留真名与正文，家长和公开分享默认脱敏且不能传参绕过',()=>school(async s=>{
 s.f.db.raw.prepare('UPDATE students SET name=?,nickname=?,parent_consent_media=0 WHERE tenant_id=? AND id=?').run('张三','张同学',s.t.id,s.students[0]);const pa=await parent(s);
 let v1=await filled(s);v1=ok(await call(s,'plans/'+v1.id,'PUT',{...v1,title:'张三的学习方案',modules:{...v1.modules,assessment:{...v1.modules.assessment,text:'张三需要加强节奏练习'}}}));
 const d=manualDoc(s);d.title='张三的学习方案';d.modules.basic.student_name='张三';d.modules.assessment.text='张三需要加强节奏练习';const v2=await createV2(s,d);
 for(let p of [v1,v2]){
  for(const role of ['supervisor','academic','consultant','finance']){
   const token=role==='supervisor'?s.token:(await accountToken(s,[role])).token;
   const r=ok(await call(s,'plans/'+p.id+'/export','POST',ack,token)).render_data;assert.equal(r.student.display_name,'张三');assert.equal(r.title,'张三的学习方案');assert.equal(r.modules.assessment.text,'张三需要加强节奏练习');if(r.doc_version===2)assert.equal(r.modules.basic.student_name,'张三');
  }
  p=ok(await call(s,'plans/'+p.id+'/send','POST',{version:p.version,...ack}));const link=ok(await call(s,'plans/'+p.id+'/share-links','POST',{}),201),url='/api/share/'+link.url.split('/').at(-1);
  for(const r of [ok(await call(s,'parent/plans/'+p.id+'?preserveIdentity=true','GET',undefined,pa.token)),ok(await call(s,url+'?preserveIdentity=true','GET',undefined,null))]){assert.equal(r.render_data.student.display_name,'张同学');assert.ok(!JSON.stringify(r).includes('张三'));}
  ok(await call(s,'plans/'+p.id+'/export','POST',{preserveIdentity:true,...ack},pa.token),403);
  const clean=ok(await call(s,'plans/'+p.id+'/template-preview','POST',{version:p.version}));assert.ok(!JSON.stringify(clean.doc).includes('张三'));
 }
}));

test('#120 隐藏about仍有封底基础联系字段，显式覆盖不被开关吞掉；二维码仍只授权绑定孩子',()=>school(async s=>{
 const profile=ok(await call(s,'settings/profile'));ok(await call(s,'settings/profile','PUT',{...profile,introduction:'隐藏的长介绍',features:['隐藏的机构特色'],address:'机构地址',contact_phone:'13800001200',class_hours:'周一至周五'}));
 const bytes=await readFile(new URL('./assets/promo-qr-a.png',import.meta.url)),qr=ok(await upload(s,bytes),201),unused=ok(await upload(s,bytes),201);
 const d=manualDoc(s);d.style.show_consultant=false;d.meta.contact={name:'咨询顾问',phone:'13800001201',address:'本单校区',qr_image_id:qr.id};let p=await createV2(s,d);
 const out=ok(await call(s,'plans/'+p.id+'/export','POST',ack)).render_data;assert.deepEqual(out.profile,{address:'本单校区',class_hours:'周一至周五',contact_phone:'13800001200'});assert.equal(out.consultant.phone,'13800001201');assert.ok(out.brand.qr_url.includes(qr.id));assert.ok(!JSON.stringify(out).includes('隐藏的长介绍'));assert.equal(out.profile.features,undefined);
 p=ok(await call(s,'plans/'+p.id+'/send','POST',{version:p.version,...ack}));const pa=await parent(s),child=await accountToken(s,['student'],s.students[1]);const view=ok(await call(s,'parent/plans/'+p.id,'GET',undefined,pa.token));assert.ok(view.render_data.brand.qr_url.includes(qr.id));ok(await call(s,view.render_data.brand.qr_url,'GET',undefined,pa.token));ok(await call(s,view.render_data.brand.qr_url,'GET',undefined,child.token),404);ok(await call(s,view.render_data.brand.qr_url.replace(qr.id,unused.id),'GET',undefined,pa.token),404);ok(await call(s,'parent/media/'+qr.id,'GET',undefined,pa.token),404);
 const link=ok(await call(s,'plans/'+p.id+'/share-links','POST',{}),201),url='/api/share/'+link.url.split('/').at(-1);ok(await call(s,url+'/media/'+qr.id,'GET',undefined,null));ok(await call(s,url+'/media/'+unused.id,'GET',undefined,null),404);
 const plain=manualDoc(s);plain.style.show_consultant=false;const no=await createV2(s,plain),noView=ok(await call(s,'plans/'+no.id+'/export','POST',ack)).render_data;assert.deepEqual(noView.profile,{address:'机构地址',class_hours:'周一至周五',contact_phone:'13800001200'});assert.equal(noView.consultant,undefined);assert.equal(noView.brand.qr_url,undefined);
 // A name-only override also freezes the institution QR, even while the switch is off.
 const brand=ok(await call(s,'settings/brand'));ok(await call(s,'settings/brand','PATCH',{version:brand.version,qr_image_id:unused.id}));
 const named=manualDoc(s);named.style.show_consultant=false;named.meta.contact={name:'本单联系顾问'};let card=await createV2(s,named);card=ok(await call(s,'plans/'+card.id+'/send','POST',{version:card.version,...ack}));
 assert.ok(s.f.db.raw.prepare("SELECT COUNT(*) n FROM setting_asset_refs WHERE tenant_id=? AND image_id=? AND entity='plan_revision'").get(s.t.id,unused.id).n>0);
 const changed=ok(await call(s,'settings/brand'));ok(await call(s,'settings/brand','PATCH',{version:changed.version,qr_image_id:null}));ok(await call(s,'gallery/'+unused.id,'DELETE',{version:unused.version}));ok(await call(s,ok(await call(s,'parent/plans/'+card.id,'GET',undefined,pa.token)).render_data.brand.qr_url,'GET',undefined,pa.token));
 // A learner photo used as an explicit QR override still needs exhibition consent.
 ok(await call(s,'gallery/'+qr.id,'PATCH',{version:qr.version,tags:['学员'],consent:false}));assert.ok(ok(await call(s,'plans/'+p.id+'/check')).blocking.some(x=>x.code==='media_consent_required'));ok(await call(s,url+'/media/'+qr.id,'GET',undefined,null),404);ok(await call(s,view.render_data.brand.qr_url,'GET',undefined,pa.token),404);
}));

test('#120 七套完整样例跨年月份连续，每阶段有课有费用，四项测评与里程碑可预览实例化',()=>school(async s=>{
 const at=Date.parse('2030-12-31T16:00:00Z'),samples=builtinPlanSamples(at);assert.equal(samples.length,7);
 for(const row of samples){const doc=JSON.parse(row.doc_json),computed=computeV2(doc);assert.equal(doc.meta.start_month,'2031-01');assert.equal(doc.modules.assessment.scores.length,4);assert.equal(doc.modules.timeline.items.length,3);assert.equal(doc.style.pack_id,builtinPlanStyle(doc.subject));assert.equal(computed.cover_numbers.length,4);assert.ok(computed.total.amount>0);assert.ok(computed.installments.every(x=>x.amount>0));assert.ok(computed.stages.every(x=>x.known_units>0&&x.amount>0));assert.deepEqual(doc.modules.path.stages.map(x=>[x.start_month,x.end_month]),[['2031-01','2031-03'],['2031-04','2031-06'],['2031-07','2031-09']]);assert.ok(!JSON.stringify(doc).match(/寒假|暑假|春节/));}
 const list=ok(await call(s,'plan-templates?origin=platform'));assert.equal(list.total,7);
 for(const item of list.items){const preview=ok(await call(s,'plan-templates/'+encodeURIComponent(item.id)+'/instantiate-preview','POST',{version:item.version,pricing:'current'}));assert.equal(preview.doc.style.pack_id,builtinPlanStyle(preview.doc.subject));assert.deepEqual(preview.checks.blocking,[]);assert.ok(preview.computed.stages.every(x=>x.known_units>0));const doc=preview.doc;doc.student_id=s.students[0];const p=ok(await call(s,'plans','POST',{doc,template:{id:item.id,version:item.version,pricing:'current'}}),201);assert.equal(p.computed.cover_numbers.length,4);}
}));
