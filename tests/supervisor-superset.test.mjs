import test from 'node:test';
import assert from 'node:assert/strict';
import {can,modules} from '../src/server/permissions.js';
import {fixture} from './support.mjs';
import {setup,request,mutate,pack,lesson,status} from './fixtures-credit.mjs';
import {growthSchool,call,ok,batch,readyDoc,submitFeedback,confirmFeedback} from './fixtures-growth.mjs';
import {growthAiContext} from '../src/server/growth-ai.js';
const checked=r=>{assert.equal(r.status,200,r.text);return r.body;};
test('#48 主管覆盖所有机构动作，禁用模块与账号自改保护仍生效',()=>{
 const user={id:'boss',roles:['supervisor']},policy={modules:Object.fromEntries(modules.map(m=>[m,true])),settings:{teacher_self_checkin:false},rights:[]};
 const actions={settlements:['submit','approve','reject','unlock'],attendance:['submit','confirm','return'],comments:['create','update','correct'],feedback:['write','confirm'],students:['read_balance'],settings:['read','write','propose','configure_absence'],accounts:['manage_rights','create_personal','reset_personal'],plans:['read','write','share'],growth_reports:['read','write','publish','unpublish'],content:['read','write'],ai:['use']};
 for(const [module,values] of Object.entries(actions))for(const action of values)
  assert.equal(can(user,policy,module,action,{id:'other',teacher_id:'teacher',settings_scope:'tools'}),true,module+'/'+action);
 assert.equal(can(user,policy,'accounts','update',{id:user.id}),false);
 assert.equal(can(user,{...policy,modules:{...policy.modules,tuition:false}},'tuition','read'),false);
 assert.equal(can(user,{...policy,modules:{...policy.modules,packages:false}},'students','read_balance'),false);
 assert.equal(can(user,policy,'unknown','read'),false);
});
test('#48 单主管收款核对、销课、成本、月结自批并审计，锁月保护保留',async()=>{
 const f=await fixture();try{
  const s={...(await setup(f,1)),f};assert.deepEqual(JSON.parse(s.user.roles),['supervisor']);
  const pid=await pack(s),payment=checked(await mutate(s,'credits/payments',{student_id:s.students[0],amount:100,paid_at:'2026-11-02'}));
  assert.ok(checked(await request(s,'credits/payments/pending')).unlinked_payments.some(x=>x.id===payment.id));
  checked(await mutate(s,'credits/payments/'+payment.id+'/resolve',{version:1,action:'link',allocations:[{package_id:pid,amount:100}]}));
  const lid=await lesson(s);await status(s,lid,'completed');
  checked(await mutate(s,'finance/costs',{date:'2026-11-02',category:'房租',amount:10}));
  checked(await request(s,'finance/payroll?month=2026-11'));checked(await request(s,'finance/report?month=2026-11'));
  checked(await mutate(s,'finance/settlements/submit',{month:'2026-11',version:0}));
  const approved=checked(await mutate(s,'finance/settlements/approve',{month:'2026-11',version:1}));assert.equal(approved.status,'locked');
  const row=f.db.raw.prepare('SELECT * FROM settlements WHERE tenant_id=?').get(s.t.id);assert.equal(row.submitted_by,s.user.id);assert.equal(row.approved_by,s.user.id);
  const audit=f.db.raw.prepare("SELECT * FROM audit_log WHERE tenant_id=? AND module='settlements' AND action='approve'").get(s.t.id);assert.match(audit.summary,/同一人提交并批准/);
  assert.equal((await mutate(s,'finance/costs',{date:'2026-11-03',category:'锁月保护',amount:1})).status,409);
  checked(await mutate(s,'finance/settlements/unlock',{month:'2026-11',version:2,reason:'核对后调整'}));
 }finally{f.restore();}
});
test('#48 主管提交出勤点评、反馈AI及成长报告评分模拟考，无需教师角色',()=>growthSchool(async s=>{
 const policy=await s.r.policy(),user={...s.user,roles:['supervisor']};
 const ctx=await growthAiContext(s.r,'feedback','compose',{lesson_id:s.lid,student_id:s.students[0],note:'节奏练习'},user,policy);assert.equal(ctx.teacher_id,s.teacher);
 assert.ok(ok(await call(s,'feedback/today')).items.some(x=>x.lesson_id===s.lid && x.can_submit));
 const proposed=ok(await submitFeedback(s,{token:s.token}));ok(await confirmFeedback(s,proposed.id));
 const comments=ok(await submitFeedback(s,{kind:'comments',token:s.token}));ok(await confirmFeedback(s,comments.id));
 const b=await batch(s);let report=await readyDoc(s,b.reports[0],s.token);
 report=ok(await call(s,'reports/'+report.id,'PUT',{version:report.version,mock_exams:[{month:'2026-11',items:[{subject:'乐理',score:80,full:100}],image_ids:[]}]}));assert.equal(report.mock_exams[0].items[0].score,80);
 ok(await call(s,'reports/'+report.id+'/ready','POST',{}));
 ok(await call(s,'reports/'+report.id+'/publish','POST',{}));
}));
