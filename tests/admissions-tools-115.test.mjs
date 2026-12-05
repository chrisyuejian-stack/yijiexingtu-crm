import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {school,call,ok,accountToken,seed,course,parent} from './fixtures-plans.mjs';
import {manualDoc,writeDoc,createV2} from './fixtures-v2.mjs';
import {upload} from './fixtures-v041.mjs';
import {setup} from './fixtures-credit.mjs';
import {subjectPacks} from '../src/server/subject-packs.js';
import {can,modules} from '../src/server/permissions.js';
import {builtinStyle} from '../src/server/builtin-styles.js';
const ack={acknowledgements:{manual_pricing:true}};
const image=()=>readFile(new URL('./assets/promo-qr-a.png',import.meta.url));
const policy=()=>({modules:Object.fromEntries(modules.map(k=>[k,true])),settings:{},rights:[]});

test('#115 制作权限默认开启且矩阵可撤回/授予，个人与模块边界保留',()=>{
 for(const role of ['academic','consultant'])for(const [m,actions] of Object.entries({promo:['read','create','update'],content:['read','write'],growth_reports:['read','write','publish','unpublish'],plans:['read','write','share'],students:['read','create','update'],followup:['read','create','update'],referrals:['read','create','update']}))for(const action of actions){
  const u={id:role,roles:[role]},p=policy();assert.equal(can(u,p,m,action),true,role+'/'+m+'/'+action);
  assert.equal(can(u,{...p,rights:[{role,module:m,action,allowed:false}]},m,action),false);
  assert.equal(can(u,{...p,modules:{...p.modules,[m]:false}},m,action),false);
 }
 for(const role of ['teacher','student','parent'])for(const m of ['promo','content','growth_reports','plans'])assert.equal(can({id:role,roles:[role]},policy(),m,'write'),false);
 for(const role of ['academic','consultant']){
  const u={id:role,roles:[role]};assert.equal(can(u,policy(),'settings','write'),false);assert.equal(can(u,policy(),'settings','write',{settings_scope:'tools'}),true);assert.equal(can(u,policy(),'prices','write'),false);
 }
});

test('#115 教务顾问可制作物料、导入新学科、维护资料与上传/标记图库；基准单价仍受控',()=>school(async s=>{
 for(const role of ['academic','consultant']){
  const u=await accountToken(s,[role]),actor={...s,token:u.token};
  const c=ok(await call(s,'content','POST',{type:'article',subject:'music_interest',title:role+'教务通知',blocks:[{type:'paragraph',text:'下周请准时参加课堂展示'}]},u.token),201);
  ok(await call(s,'content/'+c.id,'PUT',{version:c.version,title:'已更新通知'},u.token));
  const pic=ok(await upload(actor,await image()),201);ok(await call(s,'gallery/'+pic.id,'PATCH',{version:pic.version,tags:['咨询二维码'],consent:true},u.token));
  ok(await call(s,'settings/subjects','POST',{key:role==='academic'?'dance_interest':'calligraphy_art'},u.token));
  const profile=ok(await call(s,'settings/profile','GET',undefined,u.token));ok(await call(s,'settings/profile','PUT',{...profile,introduction:'机构教学介绍',teachers:[{teacher_id:s.teacher,introduction:'指导学习与展示'}]},u.token));
  const classes=ok(await call(s,'settings/report-classes','GET',undefined,u.token));assert.ok(classes.items.length);
  const old=classes.items[0];ok(await call(s,'settings/report-classes','PUT',{...old,name:old.name+'修订'},u.token));
  const catalog=ok(await call(s,'settings/courses','GET',undefined,u.token)).items[0];assert.ok(catalog.pricing.amount>0);
  ok(await call(s,'settings/courses/'+catalog.id,'PUT',{...catalog,pricing:{mode:'per_unit',amount:1}},u.token),403);
 }
}));

test('#115 顾问跟进指派、查看线索电话保留审计，线索和方案均可转学员',()=>school(async s=>{
 const u=await accountToken(s,['consultant']);
 const task=ok(await call(s,'tools/followup_tasks','POST',{title:'体验课回访',due_date:'2027-01-02',student_id:s.students[0],assignee_id:u.id},u.token));assert.ok(task.id);
 const lead=ok(await call(s,'tools/leads','POST',{name:'新线索甲',phone:'13800008881',parent_phone:'13800008882',stage:'new'},u.token));
 const row=ok(await call(s,'tools/leads/'+lead.id,'GET',undefined,u.token)).record;
 const phone=ok(await call(s,'tools/leads/'+lead.id+'/contact','POST',{},u.token));assert.equal(phone.phone,'13800008881');assert.equal(phone.parent_phone,'13800008882');
 assert.equal(s.f.db.raw.prepare("SELECT COUNT(*) n FROM audit_log WHERE tenant_id=? AND module='leads' AND action='reveal_contact'").get(s.t.id).n,1);
 assert.ok(ok(await call(s,'tools/leads/'+lead.id+'/convert','POST',{version:row.version},u.token)).student_id);
 const p=ok(await call(s,'plans','POST',{title:'意向方案',subject:'music_interest',prospect:{name:'新方案学员乙',parent_phone:'13800008883'}},u.token),201);
 assert.ok(ok(await call(s,'plans/'+p.id+'/convert-student','POST',{version:p.version},u.token)).student_id);
}));

test('#115 无班型建批次并发懒创建一个默认班型，教务顾问完整编辑评分模拟考与发布',()=>school(async s=>{
 const users=await Promise.all(['academic','consultant'].map(role=>accountToken(s,[role])));
 const body={name:'综合学习报告',from:'2026-11-01',to:'2026-11-30',student_ids:[s.students[0]]};
 const batches=await Promise.all(users.map(u=>call(s,'report-batches','POST',body,u.token)));
 assert.equal(s.f.db.raw.prepare('SELECT COUNT(*) n FROM report_classes WHERE tenant_id=?').get(s.t.id).n,1);
 assert.equal(s.f.db.raw.prepare('SELECT COUNT(*) n FROM report_dimensions WHERE tenant_id=?').get(s.t.id).n,5);
 for(const [i,b] of batches.entries()){
  const actor=users[i],row=ok(b,201).reports[0],doc=ok(await call(s,'reports/'+row.id,'GET',undefined,actor.token));
  let edited=ok(await call(s,'reports/'+row.id,'PUT',{version:doc.version,teacher_id:s.teacher,scores:doc.dimensions_snapshot.map(x=>({key:x.key,value:4})),mock_exams:[{month:'2026-11',items:[{subject:'阶段测评',score:88,full:100}],image_ids:[]}],stats:{lessons:{value:6}},texts:{progress:'基础更加扎实',focus:'加强稳定性',teacher_note:'认真练习',next_goals:['完成下一阶段练习'],home_practice:['每日练习']},renewal:{visible:true,text:'继续巩固'},style:{pack_id:'stp_growth_folio'}},actor.token));
  assert.equal(edited.scores[0].value,4);assert.equal(edited.mock_exams[0].items[0].score,88);assert.equal(edited.stats.lessons.value,6);
  edited=ok(await call(s,'reports/'+row.id+'/ready','POST',{version:edited.version},actor.token));
  edited=ok(await call(s,'reports/'+row.id+'/return','POST',{version:edited.version,reason:'补充报告说明'},actor.token));
  edited=ok(await call(s,'reports/'+row.id+'/ready','POST',{version:edited.version},actor.token));
  edited=ok(await call(s,'reports/'+row.id+'/publish','POST',{version:edited.version},actor.token));assert.equal(edited.status,'published');
  ok(await call(s,'reports/'+row.id+'/unpublish','POST',{version:edited.version,reason:'更新学习阶段'},actor.token));
 }
}));

test('#115 方案库价可原行转自由价格，超预算提示不拦发送导出且不修改机构库价',()=>school(async s=>{
 await seed(s);const catalog=await course(s,'标准方案课程',100),unpriced=await course(s,'未定价课程',100,'per_unit',{pricing:null});
 const free=manualDoc(s);Object.assign(free.modules.courses.lines[0],{origin_course_id:unpriced.id,billing_mode:'per_month',manual_unit_price:125.01,qty:{months:2}});
 assert.equal((await createV2(s,free)).computed.total.amount,250.02);assert.equal(ok(await call(s,'settings/courses/'+unpriced.id)).pricing,null);
 const unavailable=manualDoc(s);unavailable.modules.courses.lines[0]={line_id:'tmp_line',stage_key:'tmp_stage',group_id:null,pricing_source:'catalog',course_id:unpriced.id,qty:{units:2}};
 ok(await call(s,'plans','POST',{doc:unavailable,expected_price_list_rev:(await s.r.planWorkspace()).price_list_rev}),422);
 for(const role of ['academic','consultant']){
  const actor=await accountToken(s,[role]),input=manualDoc(s);input.modules.courses.lines[0]={line_id:'tmp_line',stage_key:'tmp_stage',group_id:null,pricing_source:'catalog',course_id:catalog.id,qty:{units:2}};
  let p=ok(await call(s,'plans','POST',{doc:input,expected_price_list_rev:(await s.r.planWorkspace()).price_list_rev},actor.token),201);
  const doc=writeDoc(p),line=doc.modules.courses.lines[0];line.pricing_source='manual';line.course_id=null;line.manual_unit_price=150;line.qty={units:3};doc.meta.budget_cap=1;
  p=ok(await call(s,'plans/'+p.id,'PUT',{version:p.version,doc},actor.token));assert.equal(p.modules.courses.lines[0].line_id,line.line_id);assert.equal(p.modules.courses.lines[0].origin_course_id,catalog.id);assert.equal(p.computed.total.amount,450);
  const manualRevision=p.current_revision_id,changed=writeDoc(p);changed.modules.courses.lines[0].manual_unit_price=151;p=ok(await call(s,'plans/'+p.id,'PUT',{version:p.version,doc:changed},actor.token));p=ok(await call(s,'plans/'+p.id+'/revisions/'+manualRevision+'/restore','POST',{version:p.version},actor.token));assert.equal(p.computed.total.amount,450);
  const check=ok(await call(s,'plans/'+p.id+'/check','GET',undefined,actor.token));assert.ok(check.warnings.some(x=>x.code==='over_budget'));assert.ok(!check.blocking.some(x=>x.code==='over_budget'));
  ok(await call(s,'plans/'+p.id+'/export','POST',ack,actor.token));ok(await call(s,'plans/'+p.id+'/send','POST',{version:p.version,...ack},actor.token));
  assert.equal(ok(await call(s,'settings/courses/'+catalog.id)).pricing.amount,100);
 }
}));

test('#115 单方案联系信息覆盖、二维码隔离与发送快照；另存模板不携带联系方式',()=>school(async s=>{
 const globalQr=ok(await upload(s,await image()),201),brand=ok(await call(s,'settings/brand')),profile=ok(await call(s,'settings/profile'));
 ok(await call(s,'settings/brand','PATCH',{version:brand.version,qr_image_id:globalQr.id}));ok(await call(s,'settings/profile','PUT',{...profile,address:'原机构地址',contact_phone:'13800009990'}));
 const actor=await accountToken(s,['consultant']),pic=ok(await upload({...s,token:actor.token},await image()),201),input=manualDoc(s);input.modules.about.visible=true;
 input.meta.contact={name:'本单顾问',phone:'13800009991',address:'咨询校区二楼',qr_image_id:pic.id};
 let p=ok(await call(s,'plans','POST',{doc:input},actor.token),201);
 const rendered=ok(await call(s,'plans/'+p.id+'/export','POST',ack,actor.token)).render_data;assert.equal(rendered.consultant.name,'本单顾问');assert.equal(rendered.consultant.phone,'13800009991');assert.equal(rendered.consultant.address,'咨询校区二楼');assert.ok(rendered.brand.qr_url.includes(pic.id));assert.equal(rendered.profile.address,'咨询校区二楼');assert.equal(ok(await call(s,'settings/profile')).address,'原机构地址');assert.equal(ok(await call(s,'settings/brand')).qr_image_id,globalQr.id);
 const hidden=writeDoc(p);hidden.style.show_consultant=false;let hiddenPlan=ok(await call(s,'plans/'+p.id,'PUT',{version:p.version,doc:hidden},actor.token));
 const hiddenView=ok(await call(s,'plans/'+p.id+'/export','POST',ack,actor.token)).render_data;assert.equal(hiddenView.consultant,undefined);assert.equal(hiddenView.brand.qr_url,undefined);assert.ok(!JSON.stringify(hiddenView).includes('13800009991'));assert.equal(hiddenView.profile.contact_phone,'13800009990');
 p=ok(await call(s,'plans/'+p.id,'PUT',{version:hiddenPlan.version,doc:writeDoc(p)},actor.token));
 const clean=ok(await call(s,'plans/'+p.id+'/template-preview','POST',{version:p.version},actor.token));assert.equal(clean.doc.meta.contact,undefined);assert.ok(!JSON.stringify(clean.doc).includes('13800009991'));
 p=ok(await call(s,'plans/'+p.id+'/send','POST',{version:p.version,...ack},actor.token));const revision=p.sent_revision_id;
 const doc=writeDoc(p);doc.meta.contact={name:'工作稿顾问',phone:'13800009992',qr_image_id:null};p=ok(await call(s,'plans/'+p.id,'PUT',{version:p.version,doc},actor.token));
 const old=ok(await call(s,'plans/'+p.id+'/export','POST',{revision_id:revision,...ack},actor.token)).render_data;assert.equal(old.consultant.phone,'13800009991');assert.ok(old.brand.qr_url.includes(pic.id));
 const other={...await setup(s.f,1,'foreign115'),f:s.f},foreign=ok(await upload(other,await image()),201);doc.meta.contact.qr_image_id=foreign.id;
 ok(await call(s,'plans/'+p.id,'PUT',{version:p.version,doc},actor.token),422);
 const cleared=writeDoc(p);cleared.meta.contact=null;p=ok(await call(s,'plans/'+p.id,'PUT',{version:p.version,doc:cleared},actor.token));const view=ok(await call(s,'plans/'+p.id+'/export','POST',ack,actor.token)).render_data;assert.equal(view.consultant,undefined);assert.ok(view.brand.qr_url.includes(globalQr.id));assert.equal(view.profile.address,'原机构地址');
}));

test('#115 七学科参考资料完整且导入幂等；内置平台样例开箱可预览并创建，列表筛选分页准确',()=>school(async s=>{
 for(const [key,pack] of Object.entries(subjectPacks)){
  assert.ok(pack.stages.every(x=>x.goals.length));assert.ok(pack.courses.every(x=>x.pricing.amount_cents>0));assert.ok(pack.classes.every(c=>c.dimensions.every(d=>d.feedback_tags.length)));
  await seed(s,key);
 }
 assert.equal(ok(await call(s,'settings/subjects')).length,7);
 const before=s.f.db.raw.prepare('SELECT COUNT(*) n FROM offer_courses WHERE tenant_id=?').get(s.t.id).n;await seed(s,'vocal_host');assert.equal(s.f.db.raw.prepare('SELECT COUNT(*) n FROM offer_courses WHERE tenant_id=?').get(s.t.id).n,before);
 const all=ok(await call(s,'plan-templates?origin=platform'));assert.equal(all.total,7);assert.ok(all.items.every(x=>x.origin==='platform'&&x.readonly));
 const page=ok(await call(s,'plan-templates?origin=platform&limit=2'));assert.equal(page.items.length,2);assert.equal(page.total,7);assert.equal(page.next_offset,2);
 const filtered=ok(await call(s,'plan-templates?subject=dance_interest'));assert.equal(filtered.total,1);
 for(const item of all.items){
  const preview=ok(await call(s,'plan-templates/'+encodeURIComponent(item.id)+'/instantiate-preview','POST',{version:item.version,pricing:'current',shift_months:0}));assert.equal(preview.checks.blocking.length,0);const doc=preview.doc;doc.student_id=s.students[0];
  ok(await call(s,'plans','POST',{doc,template:{id:item.id,version:item.version,pricing:'current'}}),201);ok(await call(s,'plan-templates/'+encodeURIComponent(item.id),'DELETE',{version:1}),403);
 }
}));

test('#115 内置风格五种配色版式不同，读取不改库；个人与跨机构编辑隔离',()=>school(async s=>{
 const before=s.f.db.raw.prepare('SELECT manifest_json FROM style_pack_versions ORDER BY id').all();
 const ids=['stp_folio','stp_stage','stp_journal','stp_article','stp_growth_folio'],styles=await Promise.all(ids.map(id=>s.r.planStyle(id)));
 assert.equal(new Set(styles.map(x=>JSON.parse(x.manifest_json).tokens.color.paper)).size,5);assert.equal(JSON.parse(styles.at(-1).manifest_json).components['report.header'],'photo');
 assert.deepEqual(s.f.db.raw.prepare('SELECT manifest_json FROM style_pack_versions ORDER BY id').all(),before);
 const custom={id:'custom',version:'1.0.0',manifest_json:'{}'};assert.deepEqual(builtinStyle(custom),custom);
 const p=await createV2(s),other={...await setup(s.f,1,'isolate115'),f:s.f},actor=await accountToken(other,['consultant']);ok(await call(other,'plans/'+p.id,'PUT',{version:p.version,doc:writeDoc(p)},actor.token),404);
 const pupil=await accountToken(s,['student'],s.students[0]),pa=await parent(s);for(const token of [pupil.token,pa.token]){ok(await call(s,'plans/'+p.id,'PUT',{version:p.version,doc:writeDoc(p)},token),403);ok(await call(s,'report-batches','POST',{name:'越权',from:'2026-11-01',to:'2026-11-30',student_ids:s.students},token),403);}
}));
