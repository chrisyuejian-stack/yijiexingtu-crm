import test from 'node:test';
import {repo} from '../src/server/repo.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {school,call,ok,accountToken} from './fixtures-plans.mjs';
import {teacherToken} from './fixtures-mobile.mjs';
import {setup,lesson,pack,mutate} from './fixtures-credit.mjs';
const clock=Date.parse('2026-12-10T12:00:00+08:00');
async function fixed(fn,at=clock){const old=Date.now;Date.now=()=>at;try{return await school(fn);}finally{Date.now=old;}}
async function task(s,due='2026-12-10',extra={}){return ok(await call(s,'tools/followup_tasks','POST',{title:'待跟进',due_date:due,student_id:s.students[0],assignee_id:s.user.id,...extra})).id;}

test('#162 四组北京时间分桶，分页/type不改变分类型计数',()=>fixed(async s=>{
 for(const d of ['2026-12-09','2026-12-10','2026-12-12','2026-12-18'])await task(s,d);
 const out=ok(await call(s,'todo/inbox?scope=all&type=student_followup&limit=2'));
 assert.equal(out.total,4);assert.equal(out.counts.student_followup.total,4);assert.equal(out.counts.student_followup.overdue,1);assert.equal(out.next_offset,2);assert.deepEqual(out.items.map(x=>x.group),['overdue','today']);assert.equal(out.items[0].overdue_days,1);
 const next=ok(await call(s,'todo/inbox?scope=all&type=student_followup&offset=2'));assert.deepEqual(next.items.map(x=>x.group),['later','future']);
 const empty=ok(await call(s,'todo/inbox?scope=all&type=student_followup&offset=100'));assert.equal(empty.total,4);assert.equal(empty.items.length,0);
}));

test('#162 六类待办均聚合，私有字段不返回',()=>fixed(async s=>{
 const lid=await lesson(s,'2026-12-09T10:00');s.f.db.raw.prepare("UPDATE lesson_participants SET attendance='student_leave' WHERE tenant_id=? AND lesson_id=? AND student_id=?").run(s.t.id,lid,s.students[0]);await task(s);ok(await call(s,'tools/leads','POST',{name:'新咨询',phone:'13912345678',stage:'new'}));const pid=await pack(s,s.students[0],1);s.f.db.raw.prepare('UPDATE packages SET amount=NULL WHERE tenant_id=? AND id=?').run(s.t.id,pid);
 const payment=ok(await mutate(s,'credits/payments',{student_id:s.students[0],amount:12.34,paid_at:'2026-12-10'}));
 const out=ok(await call(s,'todo/inbox?scope=all'));assert.ok(out.items.some(x=>x.type==='attendance'));assert.equal(out.items.find(x=>x.id===payment.id&&x.subtype==='payment').due_at,'2026-12-10T09:00:00+08:00');assert.ok(out.items.some(x=>x.type==='lead_followup'));assert.ok(out.items.some(x=>x.type==='student_followup'));assert.ok(out.items.some(x=>x.type==='payment_check'));assert.ok(out.items.some(x=>x.type==='renewal'));assert.ok(out.items.some(x=>x.type==='makeup'));
 assert.equal(JSON.stringify(out).includes('phone_enc'),false);assert.equal(JSON.stringify(out).includes('13912345678'),false);
 s.f.db.raw.prepare("UPDATE tenant_modules SET enabled=0 WHERE tenant_id=? AND id='packages'").run(s.t.id);const restricted=ok(await call(s,'todo/inbox?scope=all'));assert.ok(!restricted.items.some(x=>x.type==='renewal'||x.type==='payment_check'&&x.subtype==='package'));
}));

test('#162 共享日期稍后修改业务版本但不完成任务，旧令牌409、clear不回滚',()=>fixed(async s=>{
 const id=await task(s);let item=ok(await call(s,'todo/inbox?scope=all&type=student_followup')).items.find(x=>x.id===id),version=item.primary_action.version;
 const changed=ok(await call(s,'todo/snooze','POST',{item_key:item.item_key,version:item.version,until:'tomorrow'})).item;assert.equal(changed.effective_due_at,'2026-12-11T09:00:00+08:00');assert.equal(changed.primary_action.version,version+1);
 ok(await call(s,'todo/snooze','POST',{item_key:item.item_key,version:item.version,until:'next_week'}),409);
 const raw=await s.r.businessGet('followup_tasks',id);assert.equal(raw.done,0);assert.equal(raw.due_date,'2026-12-11');
 const cleared=ok(await call(s,'todo/snooze','POST',{item_key:changed.item_key,version:changed.version,until:'clear'})).item;assert.equal(cleared.effective_due_at,changed.effective_due_at);
 const lead=ok(await call(s,'tools/leads','POST',{name:'待回访线索',phone:'13900001234',stage:'new'})),leadItem=ok(await call(s,'todo/inbox?scope=all&type=lead_followup')).items.find(x=>x.id===lead.id);
 const next=ok(await call(s,'todo/snooze','POST',{item_key:leadItem.item_key,version:leadItem.version,until:'next_week'})).item;assert.equal(next.effective_due_at,'2026-12-14T09:00:00+08:00');assert.equal((await s.r.businessGet('leads',lead.id)).stage,'new');
}));

test('#162 个人稍后跨请求持久化、同事不受影响、clear与业务变更使旧推迟失效',()=>fixed(async s=>{
 await lesson(s,'2026-12-09T10:00');const other=await accountToken(s,['academic']);let item=ok(await call(s,'todo/inbox?scope=all&type=attendance')).items[0];
 const saved=ok(await call(s,'todo/snooze','POST',{item_key:item.item_key,version:item.version,until:'next_week'})).item;assert.equal(saved.snoozed_until,'2026-12-14T09:00:00+08:00');
 await repo(s.f.env,null).beginBackup('bak_todo162',clock,{});const snapshot=s.f.db.raw.prepare("SELECT row_json FROM backup_snapshot_rows WHERE tenant_id=? AND table_name='todo_snoozes'").get(s.t.id);assert.equal(JSON.parse(snapshot.row_json).user_id,s.user.id);assert.equal(JSON.parse(snapshot.row_json).until_at,saved.snoozed_until);
 assert.equal(ok(await call(s,'todo/inbox?scope=all&type=attendance')).total,0);assert.equal(ok(await call(s,'todo/inbox?scope=all&type=attendance&include_snoozed=1')).total,1);assert.equal(ok(await call(s,'todo/inbox?scope=all&type=attendance','GET',undefined,other.token)).total,1);
 ok(await call(s,'todo/snooze','POST',{item_key:saved.item_key,version:saved.version,until:'clear'}));assert.equal(ok(await call(s,'todo/inbox?scope=all&type=attendance')).total,1);
 item=ok(await call(s,'todo/inbox?scope=all&type=attendance')).items[0];ok(await call(s,'todo/snooze','POST',{item_key:item.item_key,version:item.version,until:'tomorrow'}));
 s.f.db.raw.prepare('UPDATE lessons SET version=version+1 WHERE tenant_id=? AND id=?').run(s.t.id,item.id);assert.equal(ok(await call(s,'todo/inbox?scope=all&type=attendance')).total,1);
}));

test('#162 角色/模块/跨机构隔离，教师仅主讲，学员403',()=>fixed(async s=>{
 const lid=await lesson(s,'2026-12-09T10:00');await task(s);const foreign={...await setup(s.f,1,'todoforeign'),f:s.f};await task(foreign);
 const student=await accountToken(s,['student'],s.students[0]);ok(await call(s,'todo/inbox','GET',undefined,student.token),403);
 const finance=await accountToken(s,['finance']),out=ok(await call(s,'todo/inbox?scope=all','GET',undefined,finance.token));assert.equal(out.items.some(x=>x.type==='student_followup'),false);
 const teacher=await teacherToken(s);
 const own=ok(await call(s,'todo/inbox?scope=all','GET',undefined,teacher.token));assert.ok(own.items.every(x=>x.type==='attendance'));assert.ok(own.items.some(x=>x.id===lid));
 const item=ok(await call(foreign,'todo/inbox?scope=all&type=student_followup')).items[0];ok(await call(s,'todo/snooze','POST',{item_key:item.item_key,version:item.version,until:'tomorrow'}),404);
 s.f.db.raw.prepare("UPDATE tenant_modules SET enabled=0 WHERE tenant_id=? AND id='followup'").run(s.t.id);assert.equal(ok(await call(s,'todo/inbox?scope=all')).items.some(x=>x.type==='student_followup'),false);
}));

test('#162 并发稍后仅一条成功，非法入参不写状态',()=>fixed(async s=>{
 await lesson(s,'2026-12-09T10:00');const item=ok(await call(s,'todo/inbox?scope=all&type=attendance')).items[0],d={item_key:item.item_key,version:item.version,until:'tomorrow'};
 const results=await Promise.all([call(s,'todo/snooze','POST',d),call(s,'todo/snooze','POST',d)]);assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);
 for(const query of ['limit=101','offset=-1','scope=foreign','type=bad','include_snoozed=x'])ok(await call(s,'todo/inbox?'+query),400);
 const latest=ok(await call(s,'todo/inbox?scope=all&type=attendance&include_snoozed=1')).items[0];ok(await call(s,'todo/snooze','POST',{item_key:latest.item_key,version:latest.version,until:'never'}),400);
}));

test('#162 CSS白标底座与抽屉保持现有结构约定',async()=>{
 const css=await readFile(new URL('../src/tenant/yx-theme.css',import.meta.url),'utf8'),skin=css.slice(css.indexOf('/* #162')),ui=await readFile(new URL('../src/ui/components.css',import.meta.url),'utf8');
 for(const marker of ['#f4efe8','rgba(255, 253, 249, .72)','blur(12px)','244px','200px','.v-fin-table','.v-chip::before'])assert.ok(skin.includes(marker));
 assert.ok(skin.includes('var(--theme, var(--ui-primary))'));assert.doesNotMatch(skin,/fq-logo|fq-ribbon|fantasme|枫琴教务中心|杭州校区/i);assert.ok(ui.includes('.ui-overlay--drawer > .ui-sheet'));assert.ok(ui.includes('.fq-drawer-row:is(:hover, :focus-within)'));
});

test('#162 mine仅本人任务/角色队列，read-batch与直接读取相同，完成后自动消失',()=>fixed(async s=>{
 const other=await accountToken(s,['academic']),mine=await task(s),theirs=await task(s,'2026-12-10',{assignee_id:other.id});
 let out=ok(await call(s,'todo/inbox?type=student_followup'));assert.ok(out.items.some(x=>x.id===mine));assert.ok(!out.items.some(x=>x.id===theirs));
 assert.equal(ok(await call(s,'todo/inbox?scope=all&type=student_followup')).total,2);
 const result=ok(await call(s,'read-batch','POST',{paths:['todo/inbox?type=student_followup']}));assert.ok(JSON.stringify(result).includes(mine));assert.ok(!JSON.stringify(result).includes(theirs));
 const taskRow=await s.r.businessGet('followup_tasks',mine);ok(await call(s,'tools/followup_tasks/'+mine,'PATCH',{...taskRow,version:taskRow.version,done:true}));out=ok(await call(s,'todo/inbox?type=student_followup'));assert.equal(out.total,0);
}));

test('#162 待确认出勤只出现确认条目，教师及scope=all不能看到其他主讲课',()=>fixed(async s=>{
 const lid=await lesson(s,'2026-12-09T10:00'),foreignTeacher=await s.create('teachers',{name:'其他老师'}),foreignLesson=await lesson(s,'2026-12-09T12:00');
 s.f.db.raw.prepare('UPDATE lessons SET teacher_id=? WHERE tenant_id=? AND id=?').run(foreignTeacher,s.t.id,foreignLesson);
 const sub='sub_todo162';s.f.db.raw.prepare("INSERT INTO lesson_submissions(tenant_id,id,lesson_id,kind,status,base_fingerprint,comment_fingerprint,submitted_by,submitted_at,created_at,created_by,updated_at,updated_by) VALUES(?,?,?,'attendance','pending','','',?,?,?,?,?,?)").run(s.t.id,sub,lid,s.user.id,clock,clock,s.user.id,clock,s.user.id);
 s.f.db.raw.prepare('UPDATE lessons SET current_submission_id=? WHERE tenant_id=? AND id=?').run(sub,s.t.id,lid);
 const items=ok(await call(s,'todo/inbox?scope=all&type=attendance')).items;assert.equal(items.filter(x=>x.primary_action.lesson_id===lid).length,1);assert.equal(items.find(x=>x.id===sub).subtype,'confirm');
 const teacher=await teacherToken(s),own=ok(await call(s,'todo/inbox?scope=all','GET',undefined,teacher.token));assert.ok(!own.items.some(x=>x.primary_action.lesson_id===foreignLesson));
 const foreignItem=items.find(x=>x.id===foreignLesson);ok(await call(s,'todo/snooze','POST',{item_key:foreignItem.item_key,version:foreignItem.version,until:'tomorrow'},teacher.token),404);
}));

test('#162 只读跟进权限不能修改共享期限，模块关闭不能读取/写入原条目',()=>fixed(async s=>{
 await task(s);const actor=await accountToken(s,['academic']);
 s.f.db.raw.prepare("INSERT INTO tenant_role_rights(tenant_id,id,role,module,action,allowed,created_at,created_by,updated_at,updated_by) VALUES(?,?,'academic','followup','update',0,?,?,?,?)").run(s.t.id,'right_todo162',clock,s.user.id,clock,s.user.id);
 const item=ok(await call(s,'todo/inbox?scope=all&type=student_followup','GET',undefined,actor.token)).items[0];assert.equal(item.primary_action.enabled,false);
 ok(await call(s,'todo/snooze','POST',{item_key:item.item_key,version:item.version,until:'tomorrow'},actor.token),404);
 s.f.db.raw.prepare("UPDATE tenant_modules SET enabled=0 WHERE tenant_id=? AND id='followup'").run(s.t.id);
 ok(await call(s,'todo/snooze','POST',{item_key:item.item_key,version:item.version,until:'tomorrow'}),404);
}));


test('#162 非整秒时钟仍输出正确的北京时间偏移',()=>fixed(async s=>{
 const out=ok(await call(s,'todo/inbox'));assert.match(out.generated_at,/\+08:00$/);assert.equal(Date.parse(out.generated_at),clock);
},clock+321));
