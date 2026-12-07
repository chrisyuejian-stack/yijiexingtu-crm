import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {school,call,ok,seed,accountToken,parent,course} from './fixtures-plans.mjs';
import {createV2,manualDoc,writeDoc} from './fixtures-v2.mjs';
import {growthSchool,batch,readyDoc,submitFeedback,confirmFeedback} from './fixtures-growth.mjs';
import {content,model,ai} from './fixtures-ai.mjs';
import {setup,lesson} from './fixtures-credit.mjs';
import {teacherToken,MOBILE_NOW} from './fixtures-mobile.mjs';
import {upload} from './fixtures-v041.mjs';
import {checkV2} from '../src/server/plan-v2-view.js';

const ack={acknowledgements:{manual_pricing:true}};
const publicPath=url=>'/api/share/'+url.split('/').at(-1);
const prose={texts:{progress:'节奏稳定',focus:'句尾注意',home_practice:['练习两遍'],teacher_note:'继续保持'}};
const generate=(s,out=prose)=>model(s,{suggestions:[{payload:out}]});
async function png(s){return ok(await upload(s,await readFile(new URL('./assets/promo-qr-a.png',import.meta.url))),201);}
async function publish(s,row){let r=await readyDoc(s,row);r=ok(await call(s,'reports/'+r.id+'/ready','POST',{version:r.version}));return ok(await call(s,'reports/'+r.id+'/publish','POST',{version:r.version}));}
async function prospectPlan(s,lead=false){const d=manualDoc(s);d.student_id=null;d.prospect={name:'李小明',grade:'初一',parent_name:'李家长',parent_phone:'13800001001',notes:'喜欢合奏'};d.create_lead=lead;return createV2(s,d);}

for(const signed of [false,true])test('#151 先'+(signed?'签约':'发送')+'后转正：家长列表/动态/详情可见，冻结姓名仍脱敏且其他学员404',()=>school(async s=>{
 let p=await prospectPlan(s);p=ok(await call(s,'plans/'+p.id+'/send','POST',{version:p.version,...ack}));if(signed)p=ok(await call(s,'plans/'+p.id+'/sign','POST',{version:p.version}));
 const revision=p.signed_revision_id||p.sent_revision_id;assert.equal((await s.r.planRevision(p.id,revision)).student_id,null);
 ok(await call(s,'plans/'+p.id+'/convert-student','POST',{version:p.version}));const row=await s.r.planGet(p.id),child=await accountToken(s,['student'],row.student_id),foreign=await accountToken(s,['student'],s.students[1]);
 const view=ok(await call(s,'parent/plans/'+p.id,'GET',undefined,child.token));assert.ok(!JSON.stringify(view).includes('李小明'));assert.equal(view.render_data.revision_id,revision);
 assert.ok(ok(await call(s,'plans','GET',undefined,child.token)).items.some(x=>x.id===p.id));assert.ok(ok(await call(s,'parent/children/'+row.student_id+'/feed','GET',undefined,child.token)).items.some(x=>x.id===p.id));
 ok(await call(s,'parent/plans/'+p.id,'GET',undefined,foreign.token),404);
}));

test('#151 线索转正同步同租户所有方案，转换失败不留下学员或部分回填',()=>school(async s=>{
 const p=await prospectPlan(s,true),other=ok(await call(s,'plans','POST',{lead_id:p.source_lead_id,subject:'music_interest',title:'同线索方案'}),201),before=s.f.db.raw.prepare('SELECT COUNT(*) n FROM students').get().n;
 const run=s.f.db.batch.bind(s.f.db);let injected=false;
 s.f.db.batch=async ops=>{if(ops.some(x=>x.query.startsWith('UPDATE plans SET student_id='))){injected=true;throw Error('conversion failure');}return run(ops);};
 try{ok(await call(s,'tools/leads/'+p.source_lead_id+'/convert','POST',{version:(await s.r.businessGet('leads',p.source_lead_id)).version}),500);}finally{s.f.db.batch=run;}
 assert.equal(injected,true);assert.equal((await s.r.planGet(p.id)).student_id,null);assert.equal(s.f.db.raw.prepare('SELECT COUNT(*) n FROM students').get().n,before);
 const converted=ok(await call(s,'tools/leads/'+p.source_lead_id+'/convert','POST',{version:(await s.r.businessGet('leads',p.source_lead_id)).version}));assert.ok(converted.student_id);for(const id of [p.id,other.id])assert.equal((await s.r.planGet(id)).student_id,converted.student_id);
 assert.equal(ok(await call(s,'tools/leads/'+p.source_lead_id+'/convert','POST',{version:(await s.r.businessGet('leads',p.source_lead_id)).version})).student_id,converted.student_id);
}));

test('#151 v2规则骨架写入完整编辑器响应，保留课程引用和价格，panel不报对比度',()=>school(async s=>{
 await seed(s);let p=await createV2(s),before=p.computed.total.amount;
 p=ok(await call(s,'plans/'+p.id+'/skeleton','POST',{version:p.version,start_month:'2027-01',target:{node_key:'showcase',month:'2027-12',text:'汇报演出'},options:{insert_holiday_camp:true}}));
 assert.equal(p.doc_version,2);assert.ok(p.modules.path.stages.length>1);assert.ok(p.modules.path.stages.every(x=>x.stage_type_id&&x.start_month&&x.end_month));assert.equal(p.computed.total.amount,before);assert.ok(p.modules.path.stages.some(x=>x.key===p.modules.courses.lines[0].stage_key));
 const doc=writeDoc(p);doc.style.text_mode='panel';delete doc.style.text_mode_resolved;doc.style.cover_image_id='test';const row=await s.r.planGet(p.id),ctx=JSON.parse((await s.r.planContext(row.context_id)).doc_json);
 assert.equal(checkV2(doc,ctx,JSON.parse(row.manifest_json),await s.r.planWorkspace(),[]).warnings.some(x=>x.code==='cover_contrast'),false);
}));

test('#151 隐藏顾问保留机构二维码/授权，列表显示分享次数和有效状态',()=>school(async s=>{
 const image=await png(s),brand=ok(await call(s,'settings/brand'));ok(await call(s,'settings/brand','PATCH',{version:brand.version,qr_image_id:image.id}));
 const d=manualDoc(s);d.style.show_consultant=false;let p=await createV2(s,d);const rendered=ok(await call(s,'plans/'+p.id+'/export','POST',ack)).render_data;assert.equal(rendered.consultant,undefined);assert.ok(rendered.brand.qr_url.includes(image.id));
 p=ok(await call(s,'plans/'+p.id+'/send','POST',{version:p.version,...ack}));const pa=await parent(s),view=ok(await call(s,'parent/plans/'+p.id,'GET',undefined,pa.token));ok(await call(s,view.render_data.brand.qr_url,'GET',undefined,pa.token));
 const link=ok(await call(s,'plans/'+p.id+'/share-links','POST',{}),201);ok(await call(s,publicPath(link.url),'GET',undefined,null));let item=ok(await call(s,'plans')).items.find(x=>x.id===p.id);assert.equal(item.share_visits,1);assert.equal(item.has_active_share,true);
 const parentItem=ok(await call(s,'plans','GET',undefined,pa.token)).items.find(x=>x.id===p.id);assert.equal(parentItem.share_visits,undefined);assert.equal(parentItem.has_active_share,undefined);
 const links=ok(await call(s,'plans/'+p.id+'/share-links')).items;ok(await call(s,'plans/'+p.id+'/share-links/'+link.id,'DELETE',{version:links[0].version}));item=ok(await call(s,'plans')).items.find(x=>x.id===p.id);assert.equal(item.has_active_share,false);assert.equal(item.share_visits,1);
}));

test('#151 累计建议滑动保留最近30条，不锁死保存',()=>school(async s=>{
 let p=await createV2(s);const ids=Array.from({length:35},(_,i)=>'sg_plan151_'+i),at=Date.now(),insert=s.f.db.raw.prepare('INSERT INTO ai_suggestions(tenant_id,id,user_id,kind,doc_json,created_at,expires_at) VALUES(?,?,?,?,?,?,?)');
 for(const id of ids)insert.run(s.t.id,id,s.user.id,'plan.text',JSON.stringify({id,payload:{fields:[]}}),at,at+60000);
 p=ok(await call(s,'plans/'+p.id,'PUT',{version:p.version,doc:writeDoc(p),applied_suggestion_ids:ids}));assert.deepEqual(p.applied_suggestion_ids,ids.slice(-30));
}));

test('#151 v2资料上下文和brief摘句真实且脱敏，师资目录可供AI引用，超预算仍返回建议',()=>school(async s=>{
 await seed(s);
 s.f.db.raw.prepare('UPDATE students SET name=?,notes=?,birth_year=? WHERE tenant_id=? AND id=?').run('王小明','王小明偏好合奏，电话13900001111',2015,s.t.id,s.students[0]);
 const teacher=s.teacher,profile=ok(await call(s,'settings/profile'));ok(await call(s,'settings/profile','PUT',{...profile,teachers:[{teacher_id:teacher,introduction:'钢琴教学8年'}]}));
 await call(s,'tools/followup-notes','POST',{student_id:s.students[0],at:'2026-12-01',content:'最近节奏更稳定'});
 let p=await createV2(s);const d=writeDoc(p);d.meta.budget_cap=1;p=ok(await call(s,'plans/'+p.id,'PUT',{version:p.version,doc:d}));
 const quotes=ok(await call(s,'plans/'+p.id+'/brief')).context_quotes;assert.ok(quotes.some(x=>x.source==='student'));assert.equal(JSON.stringify(quotes).includes('王小明'),false);assert.equal(JSON.stringify(quotes).includes('13900001111'),false);
 const brief=ok(await call(s,'plans/'+p.id+'/brief','PUT',{version:0,text:'需要提高节奏'})).brief;
 model(s,req=>{const u=JSON.parse(req.messages[1].content);assert.ok(u.student.note);assert.ok(u.calendar.items);assert.ok(u.stage_rules.rules);assert.ok(u.teachers.some(x=>x.id===teacher&&x.name==='教师'));assert.equal(JSON.stringify(u).includes('王小明'),false);return {suggestions:[{payload:{cards:[{card_id:'card_text151',module:'assessment',entity_type:'module',op:'update',entity_id:null,parent_id:null,field:'text',after:'逐步提高节奏',evidence:{kind:'quote',source:'brief',quote:'需要提高节奏'},depends_on:[]}]}}]};});
 const response=ok(await ai(s,'plan/brief',{plan_id:p.id,doc_version:2,plan_version:p.version,brief_version:brief.version,scope:'auto'}));assert.ok(response.suggestions.length);assert.equal(response.suggestions[0].payload.cards[0].default_selected,true);assert.ok(response.warnings.includes('建议配课总价超出设定预算，采用后可微调课时数'));
}));

test('#151 物料补师资姓名与六个公开本单字段，公开热线保留，私人手机邮箱学员姓名剔除',()=>school(async s=>{
 s.f.db.raw.prepare('UPDATE students SET name=? WHERE tenant_id=? AND id=?').run('王小明',s.t.id,s.students[0]);
 const profile=ok(await call(s,'settings/profile'));ok(await call(s,'settings/profile','PUT',{...profile,contact_phone:'13800001234',teachers:[{teacher_id:s.teacher,introduction:'钢琴导师'}]}));
 const c=await content(s,{type:'moments',article:{column:'活动专栏',event_time:'周六下午',address:'本单校区',contact_name:'公开顾问',contact_phone:'13800005678',publish_date:'2026-12-07',author:'不发送的作者',theme:'不发送的样式'}});
 generate(s);model(s,req=>{const u=JSON.parse(req.messages[1].content);assert.equal(u.profile.contact_phone,'13800001234');assert.equal(u.profile.teachers[0].name,'教师');assert.equal(u.article_meta.contact_phone,'13800005678');assert.equal(u.article_meta.event_time,'周六下午');assert.equal(u.article_meta.theme,undefined);assert.equal(JSON.stringify(u).includes('王小明'),false);assert.equal(JSON.stringify(u).includes('13900009999'),false);return {suggestions:[{payload:{caption:'咨询13800001234或13800005678，私人13900009999 test@example.test 王小明',cards:[{title:'欢迎体验'}]}}]};});
 const response=ok(await ai(s,'content/moments-cards',{content_id:c.id,sources:{profile:true},references:'王小明私人13900009999'})),text=JSON.stringify(response);for(const phone of ['13800001234','13800005678'])assert.ok(text.includes(phone));for(const secret of ['13900009999','test@example.test','王小明'])assert.equal(text.includes(secret),false);
}));

test('#149 批量建议刷新回显，空draft可起草、未采用默认复用，fresh重新扣次，采用后消失',()=>growthSchool(async s=>{
 const submitted=ok(await submitFeedback(s));ok(await confirmFeedback(s,submitted.id));const b=await batch(s),row=b.reports[0];
 ok(await call(s,'reports/'+row.id,'PUT',{version:row.version,texts:{progress:'',focus:'',home_practice:[],teacher_note:''}}));generate(s);
 const input={batch_id:b.batch.id,student_ids:[row.student_id]},first=ok(await ai(s,'report/batch-draft',input));assert.equal(first.usage.used_today,1);assert.equal(s.modelCalls.length,1);
 const doc=ok(await call(s,'reports/'+row.id));assert.equal(doc.pending_suggestion.id,first.suggestions[0].id);assert.equal(ok(await call(s,'report-batches/'+b.batch.id)).reports[0].pending_suggestion.id,first.suggestions[0].id);assert.equal(ok(await call(s,'report-batches')).items[0].reports[0].has_pending_suggestion,true);
 const replay=ok(await ai(s,'report/batch-draft',input));assert.equal(replay.suggestions[0].id,first.suggestions[0].id);assert.equal(replay.usage.used_today,1);assert.equal(s.modelCalls.length,1);
 const fresh=ok(await ai(s,'report/batch-draft',{...input,fresh:true}));assert.equal(fresh.usage.used_today,2);assert.equal(s.modelCalls.length,2);assert.equal(ok(await call(s,'reports/'+row.id)).pending_suggestion.id,fresh.suggestions[0].id);
 const latest=ok(await call(s,'reports/'+row.id));ok(await call(s,'reports/'+row.id,'PUT',{version:latest.version,texts:fresh.suggestions[0].payload.texts,applied_suggestion_ids:[fresh.suggestions[0].id,first.suggestions[0].id]}));assert.equal(ok(await call(s,'reports/'+row.id)).pending_suggestion,null);
}));

test('#151 批量JSON失败重试角色交替，20秒余量可重试且额度只计一次',()=>growthSchool(async s=>{
 const submitted=ok(await submitFeedback(s));ok(await confirmFeedback(s,submitted.id));const b=await batch(s);let clock=Date.now(),original=Date.now;const messages=[];Date.now=()=>clock;
 try{model(s,(req,n)=>{messages.push(structuredClone(req.messages));if(n===1){clock+=25000;return {content:'bad'.repeat(2000)};}return {suggestions:[{payload:prose}]};});const result=ok(await ai(s,'report/batch-draft',{batch_id:b.batch.id,student_ids:[s.students[0]]}));assert.equal(result.usage.used_today,1);assert.deepEqual(messages[1].map(x=>x.role),['system','user','assistant','user']);assert.equal(messages[1][2].content.length,4000);}finally{Date.now=original;}
}));

test('#151 反馈今日items不变，48小时window仅主讲且不重复今日、排除过期与其他老师',()=>growthSchool(async s=>{
 const yesterday=await lesson(s,'2026-11-09T10:00'),old=await lesson(s,'2026-11-07T10:00');
 const otherTeacher=await s.create('teachers',{name:'另一位老师'}),foreignLesson=await lesson(s,'2026-11-09T12:00');s.f.db.raw.prepare('UPDATE lessons SET teacher_id=? WHERE tenant_id=? AND id=?').run(otherTeacher,s.t.id,foreignLesson);
 const response=ok(await call(s,'feedback/today','GET',undefined,s.teacherAccount.token));assert.equal(response.items.length,1);assert.ok(response.window_items.some(x=>x.lesson_id===yesterday));assert.ok(!response.window_items.some(x=>[s.lid,old,foreignLesson].includes(x.lesson_id)));
}));

test('#151 CRM刷新更新非覆盖value，保留人工覆盖值；报告员工详情含曲目/确认反馈/同意状态',()=>growthSchool(async s=>{
 const submitted=ok(await submitFeedback(s));ok(await confirmFeedback(s,submitted.id));const b=await batch(s),row=b.reports[0];let doc=ok(await call(s,'reports/'+row.id));
 await call(s,'students/'+row.student_id+'/repertoire','POST',{name:'小步舞曲',status:'done',completed_date:'2026-11-10'});
 const raw=await s.r.growthGet(row.id),stored=JSON.parse(raw.doc_json);stored.stats.lessons.value=99;stored.stats.attendance={...stored.stats.attendance,value:88,overridden:true};s.f.db.raw.prepare('UPDATE growth_reports SET doc_json=? WHERE tenant_id=? AND id=?').run(JSON.stringify(stored),s.t.id,row.id);
 doc=ok(await call(s,'reports/'+row.id+'/refresh-crm','POST',{version:raw.version}));assert.equal(doc.stats.lessons.value,1);assert.equal(doc.stats.attendance.value,88);
 doc=ok(await call(s,'reports/'+row.id));assert.equal(typeof doc.parent_consent_media,'boolean');assert.ok(doc.completed_repertoire.some(x=>x.name==='小步舞曲'));assert.ok(doc.confirmed_feedback.some(x=>x.text.includes('节奏练习')));
}));

test('#151 报告品牌快照、个人端period修复，公开分享品牌图不受学员同意限制、私图受限',()=>growthSchool(async s=>{
 const brandImage=await png(s),privateImage=await png(s),brand=ok(await call(s,'settings/brand'));ok(await call(s,'settings/brand','PATCH',{version:brand.version,qr_image_id:brandImage.id}));
 const profile=ok(await call(s,'settings/profile'));ok(await call(s,'settings/profile','PUT',{...profile,address:'机构校区',contact_phone:'13800001234'}));
 const b=await batch(s);let r=await readyDoc(s,b.reports[0]);r=ok(await call(s,'reports/'+r.id,'PUT',{version:r.version,style:{...r.style,header_image_id:privateImage.id},artwork_image_ids:[privateImage.id]}));r=ok(await call(s,'reports/'+r.id+'/ready','POST',{version:r.version}));r=ok(await call(s,'reports/'+r.id+'/publish','POST',{version:r.version}));
 const pa=await parent(s),personal=ok(await call(s,'reports/'+r.id,'GET',undefined,pa.token));assert.equal(personal.render_data.style.header_image_id,null);assert.ok(personal.render_data.brand.qr_url.includes(brandImage.id));
 const link=ok(await call(s,'reports/'+r.id+'/share-links','POST',{}),201);assert.match(link.url,/\/s\/r_[A-Za-z0-9_-]{43}$/);const path=publicPath(link.url),out=ok(await call(s,path,'GET',undefined,null));assert.equal(out.doc_type,'report');assert.equal(out.render_data.brand.contact_phone,'13800001234');assert.equal(out.render_data.brand.address,'机构校区');assert.equal(out.render_data.style.header_image_id,null);assert.equal(out.render_data.student_id,undefined);assert.equal(JSON.stringify(out).includes('token_hash'),false);
 ok(await call(s,path+'/media/'+brandImage.id,'GET',undefined,null));ok(await call(s,path+'/media/'+privateImage.id,'GET',undefined,null),404);
 s.f.db.raw.prepare('UPDATE students SET parent_consent_media=1 WHERE tenant_id=? AND id=?').run(s.t.id,r.student_id);
 ok(await call(s,path+'/media/'+privateImage.id,'GET',undefined,null));
 const listed=ok(await call(s,'reports/'+r.id+'/share-links'));assert.equal(listed.items[0].visits,1);assert.equal(listed.items[0].token_hash,undefined);assert.equal(listed.items[0].url,undefined);
 ok(await call(s,'reports/'+r.id+'/share-links/'+link.id,'DELETE',{version:listed.items[0].version}));ok(await call(s,path,'GET',undefined,null),404);ok(await call(s,path+'/media/'+brandImage.id,'GET',undefined,null),404);
}));

test('#151 报告品牌采用机构设置或推广素材回退，公开logo/二维码只读取冻结的本机构资产',()=>growthSchool(async s=>{
 const db=s.f.db.raw;db.prepare('UPDATE tenant_branding SET consultant_qr=? WHERE tenant_id=?').run('https://example.test/institution-qr',s.t.id);
 let b=await batch(s);assert.equal(b.reports[0].brand.qr_url,'https://example.test/institution-qr');
 const data='data:image/png;base64,'+Buffer.from(await readFile(new URL('./assets/promo-qr-a.png',import.meta.url))).toString('base64');
 for(const id of ['img_logo151','img_qr151']){
  db.prepare('INSERT INTO promo_images(id,tenant_id,owner_id,kind,mime,ready,created_at) VALUES(?,?,?,?,?,1,?)').run(id,s.t.id,s.user.id,'brand','image/png',Date.now());
  await s.f.env.CHANNEL_MEDIA.put('promo/'+s.t.id+'/'+id+'/image',data);
 }
 db.prepare('INSERT INTO tenant_promo_assets(tenant_id,logo_key,qr_key,updated_by,updated_at) VALUES(?,?,?,?,?)').run(s.t.id,'img_logo151','img_qr151',s.user.id,Date.now());
 b=await batch(s);assert.ok(b.reports[0].brand.logo.endsWith('/promo/images/img_logo151'));assert.ok(b.reports[0].brand.qr_url.endsWith('/promo/images/img_qr151'));
 const r=await publish(s,b.reports[0]),link=ok(await call(s,'reports/'+r.id+'/share-links','POST',{}),201),path=publicPath(link.url),out=ok(await call(s,path,'GET',undefined,null));
 assert.ok(out.render_data.brand.logo.endsWith('/media/img_logo151'));assert.ok(out.render_data.brand.qr_url.endsWith('/media/img_qr151'));
 ok(await call(s,path+'/media/img_logo151','GET',undefined,null));ok(await call(s,path+'/media/img_qr151','GET',undefined,null));ok(await call(s,path+'/media/img_foreign','GET',undefined,null),404);
}));

test('#151 AI师资采用本机构真实目录，陌生老师仍不能冒充真实师资',()=>school(async s=>{
 const profile=ok(await call(s,'settings/profile'));ok(await call(s,'settings/profile','PUT',{...profile,teachers:[{teacher_id:s.teacher,introduction:'钢琴教学8年'}]}));
 const d=manualDoc(s);d.modules.teachers.groups=[{id:'tmp_teachers',role:'师资',members:[{id:'tmp_member',teacher_id:null,name:'原老师',title:'',introduction:'',photo_image_id:null,proposed:true}]}];
 const p=await createV2(s,d),member=p.modules.teachers.groups[0].members[0],brief=ok(await call(s,'plans/'+p.id+'/brief','PUT',{version:0,text:'安排本机构老师'})).brief;
 const card=name=>({card_id:'teacher151',module:'teachers',entity_type:'teacher',op:'update',entity_id:member.id,parent_id:p.modules.teachers.groups[0].id,field:'name',after:name,evidence:{kind:'inference'},depends_on:[]});
 const input={plan_id:p.id,doc_version:2,plan_version:p.version,brief_version:brief.version,scope:'teachers'};
 model(s,{suggestions:[{payload:{cards:[card('教师')]}}]});const good=ok(await ai(s,'plan/brief',input));assert.equal(good.suggestions[0].payload.cards[0].after,'教师');assert.equal(good.suggestions[0].payload.cards[0].default_selected,false);
 model(s,{suggestions:[{payload:{cards:[card('陌生老师')]}}]});assert.equal(ok(await ai(s,'plan/brief',input)).suggestions.length,0);
}));

test('#151 分享权限/租户/过期/撤回/重发/模块关闭均失效，访问不覆盖发布数据',()=>growthSchool(async s=>{
 const b=await batch(s);ok(await call(s,'reports/'+b.reports[0].id+'/share-links','POST',{}),409);let r=await publish(s,b.reports[0]);
 const finance=await accountToken(s,['finance']);ok(await call(s,'reports/'+r.id+'/share-links','POST',{},finance.token),403);
 const other={...await setup(s.f,1,'foreign151'),f:s.f};ok(await call(other,'reports/'+r.id+'/share-links','POST',{}),404);
 let link=ok(await call(s,'reports/'+r.id+'/share-links','POST',{expires_days:1}),201);const path=publicPath(link.url),raw=await s.r.growthGet(r.id),context=JSON.parse(raw.context_json);context.share_links[0].expires_at=MOBILE_NOW-1;s.f.db.raw.prepare('UPDATE growth_reports SET context_json=? WHERE tenant_id=? AND id=?').run(JSON.stringify(context),s.t.id,r.id);ok(await call(s,path,'GET',undefined,null),404);
 link=ok(await call(s,'reports/'+r.id+'/share-links','POST',{}),201);const active=publicPath(link.url);r=ok(await call(s,'reports/'+r.id));ok(await call(s,'reports/'+r.id+'/unpublish','POST',{version:r.version,reason:'重新核对'}));ok(await call(s,active,'GET',undefined,null),404);
 r=await publish(s,ok(await call(s,'reports/'+r.id)));link=ok(await call(s,'reports/'+r.id+'/share-links','POST',{}),201);const before=(await s.r.growthGet(r.id)).doc_json;ok(await call(s,publicPath(link.url),'GET',undefined,null));assert.equal((await s.r.growthGet(r.id)).doc_json,before);
 r=await publish(s,ok(await call(s,'reports/'+r.id)));ok(await call(s,publicPath(link.url),'GET',undefined,null),404);
 link=ok(await call(s,'reports/'+r.id+'/share-links','POST',{}),201);s.f.db.raw.prepare("UPDATE tenant_modules SET enabled=0 WHERE tenant_id=? AND id='growth_reports'").run(s.t.id);ok(await call(s,publicPath(link.url),'GET',undefined,null),404);
}));


test('#151 公开访问计数原子累加，员工并发保存不覆盖已增加的访问量',()=>growthSchool(async s=>{
 const b=await batch(s),r=await publish(s,b.reports[0]),link=ok(await call(s,'reports/'+r.id+'/share-links','POST',{}),201),path=publicPath(link.url);
 const stale=await s.r.growthGet(r.id),doc=JSON.parse(stale.doc_json),context=JSON.parse(stale.context_json);
 for(const response of await Promise.all(Array.from({length:5},()=>call(s,path,'GET',undefined,null))))ok(response);
 assert.equal(ok(await call(s,'reports/'+r.id+'/share-links')).items[0].visits,5);
 await s.r.growthCommit(stale,doc,context,stale.status,'save',s.user);
 assert.equal(ok(await call(s,'reports/'+r.id+'/share-links')).items[0].visits,5);
}));
