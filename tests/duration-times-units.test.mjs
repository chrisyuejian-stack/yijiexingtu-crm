import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './support.mjs';
import {setup,details,pack,status,balance,mutate} from './fixtures-credit.mjs';
import {lessonWindow,SUBMISSION_GRACE_MS} from '../src/server/presentation.js';
import {backupTables} from '../src/server/backup-model.js';
const row=s=>({teacher_id:s.teacher,course_type_id:s.type,location_id:s.room,start_at:'2026-11-10T16:00',unit_minutes:45,units:2,student_ids:s.students});
const withSchool=async fn=>{const f=await fixture();try{const s={...await setup(f,1),f};await fn(s);}finally{f.restore();}};
const ok=r=>{assert.equal(r.status,200,r.text);return r.body;};
test('#39 45×2占90分钟，尾段冲突和并发排课被拒，点名窗口及扣课口径分别正确',()=>withSchool(async s=>{
 const packageId=await pack(s);const created=ok(await s.call('data/lessons','POST',row(s)));assert.equal(created.committed,true);
 const l=await details(s,created.id);assert.equal(l.duration,90);assert.equal(l.unit_minutes,45);assert.equal(l.units,2);
 const conflict=ok(await s.call('data/lessons','POST',{...row(s),start_at:'2026-11-10T17:00',units:1}));assert.equal(conflict.committed,false);assert.ok(conflict.conflicts.length);
 const at=Date.parse(l.start_at)+90*60000+SUBMISSION_GRACE_MS;assert.equal(lessonWindow(l,at).open,true);assert.equal(lessonWindow(l,at+1).open,false);
 await status(s,l.id,'completed');assert.equal(await balance(s,packageId),8);
 const both=await Promise.all([s.call('data/lessons','POST',{...row(s),start_at:'2026-11-11T16:00'}),s.call('data/lessons','POST',{...row(s),start_at:'2026-11-11T17:00',units:1})]);assert.equal(both.filter(r=>r.body.committed).length,1);
}));
test('#39 半课时步长、四舍五入、持久化回显、跨午夜及总时长一致性',()=>withSchool(async s=>{
 for(const [unit,units,expected] of [[60,1.5,90],[30,1.5,45],[45,1.5,68],[45,2.5,113]]){
  const r=ok(await s.call('data/lessons','POST',{...row(s),unit_minutes:unit,units,start_at:`2026-11-${12+unit/15+units*2}T09:00`,force:true}));
  const saved=await details(s,r.id);assert.equal(saved.duration,expected);assert.equal(saved.unit_minutes,unit);assert.equal(saved.units,units);
  const edited=ok(await s.call('data/lessons/'+r.id,'PATCH',{version:saved.version,note:'编辑回显'}));assert.equal(edited.committed,true);assert.equal((await details(s,r.id)).unit_minutes,unit);
 }
 for(const units of [1.25,0.5]){const r=await s.call('data/lessons','POST',{...row(s),units});assert.equal(r.status,400);assert.match(r.text,units===1.25?/0.5/:/至少 1/);}
 for(const patch of [{duration:45},{start_at:'2026-11-10T23:00'},{unit_minutes:40}])assert.equal((await s.call('data/lessons','POST',{...row(s),...patch})).status,400);
 const l=ok(await s.call('data/lessons','POST',{...row(s),units:1.5,start_at:'2026-11-20T16:00'}));
 assert.equal(ok(await s.call('data/lessons','POST',{...row(s),units:1,start_at:'2026-11-20T17:07'})).committed,false);
 assert.equal(ok(await s.call('data/lessons','POST',{...row(s),units:1,start_at:'2026-11-20T17:08'})).committed,true);
}));
test('#39 0029保留触发器名称，接受90且拒绝0/1441/非整数及小于1课时',async()=>{
 const f=await fixture({migrateDurations:false});try{
  const before=f.db.raw.prepare("SELECT name,sql FROM sqlite_master WHERE type='trigger' ORDER BY name").all();
  f.db.raw.exec(await readFile('migrations/0029_lesson_unit_minutes.sql','utf8'));
  const s={...await setup(f,1),f};
  const ddl=await readFile('migrations/0003_scheduling.sql','utf8');assert.doesNotMatch(ddl,/duration INTEGER NOT NULL\s+CHECK/);
  const id=ok(await s.call('data/lessons','POST',row(s))).id;
  assert.doesNotThrow(()=>f.db.raw.prepare('UPDATE lessons SET duration=90 WHERE id=?').run(id));
  for(const value of [0,1441,67.5])assert.throws(()=>f.db.raw.prepare('UPDATE lessons SET duration=? WHERE id=?').run(value,id),/course_duration_or_units/);
  assert.throws(()=>f.db.raw.prepare('UPDATE lessons SET units=0.5 WHERE id=?').run(id),/course_duration_or_units/);
  const current=f.db.raw.prepare("SELECT name,sql FROM sqlite_master WHERE type='trigger' ORDER BY name").all();
  assert.deepEqual(current.map(x=>x.name),before.map(x=>x.name));
  const replaced=/^course_limits_(lessons|schedule_templates)_(insert|update)$/;
  assert.deepEqual(current.filter(x=>!replaced.test(x.name)),before.filter(x=>!replaced.test(x.name)));
  const template=ok(await s.call('data/schedule_templates','POST',{...row(s),weekday:1,start_time:'16:00',date_from:'2026-11-10',date_to:'2026-11-10'})).id;
  for(const [table,key] of [['lessons',id],['schedule_templates',template]]){
   assert.doesNotThrow(()=>f.db.raw.prepare('UPDATE '+table+' SET duration=90 WHERE id=?').run(key));
   for(const value of [0,1441,67.5])assert.throws(()=>f.db.raw.prepare('UPDATE '+table+' SET duration=? WHERE id=?').run(value,key),/course_duration_or_units/);
   assert.throws(()=>f.db.raw.prepare('UPDATE '+table+' SET units=0.5 WHERE id=?').run(key),/course_duration_or_units/);
  }
  for(const table of ['lessons','schedule_templates'])assert.ok(backupTables[table].columns.includes('unit_minutes'));
 }finally{f.restore();}
});

test('#39 固定模板生成及备份恢复往返保留45×1.5的选择与68分钟',()=>withSchool(async s=>{
 const data={...row(s),units:1.5,weekday:1,start_time:'16:00',date_from:'2026-11-10',date_to:'2026-11-10'};
 const id=ok(await s.call('data/schedule_templates','POST',data)).id;
 ok(await s.call('data/schedule_enrollments','POST',{template_id:id,student_id:s.students[0],date_from:data.date_from,date_to:data.date_to}));
 const preview=ok(await s.call('templates/generate','POST',{from:data.date_from,to:data.date_to,preview:true}));
 assert.equal(preview.items[0].duration,68);assert.equal(preview.items[0].unit_minutes,45);assert.equal(preview.items[0].units,1.5);
 assert.equal(s.f.db.raw.prepare('SELECT COUNT(*) n FROM lessons WHERE template_id=?').get(id).n,0);
 const generated=ok(await s.call('templates/generate','POST',{from:data.date_from,to:data.date_to}));assert.equal(generated.generated,1);
 const l=s.f.db.raw.prepare('SELECT * FROM lessons WHERE template_id=?').get(id);assert.equal(l.duration,68);assert.equal(l.unit_minutes,45);assert.equal(l.units,1.5);
 const {startBackup,continueBackup}=await import('../src/server/backup.js');const {adminCall}=await import('./fixtures-admin.mjs');
 const backup=await startBackup(s.f.env);while(!(await continueBackup(s.f.env)).done){}
 s.f.db.raw.prepare('UPDATE lessons SET unit_minutes=60 WHERE id=?').run(l.id);
 const job=ok(await adminCall(s.f,'tenants/'+s.t.id+'/jobs','POST',{kind:'restore',backup_id:backup.id,reason:'验证每课时时长往返'}));
 for(const page of job.manifest.required)ok(await adminCall(s.f,'tenants/'+s.t.id+'/jobs/'+job.id+'/page','POST',page));
 ok(await adminCall(s.f,'tenants/'+s.t.id+'/jobs/'+job.id+'/commit','POST',{}));
 for(const [table,key] of [['lessons',l.id],['schedule_templates',id]]){const saved=s.f.db.raw.prepare('SELECT duration,unit_minutes,units FROM '+table+' WHERE id=?').get(key);assert.equal(saved.duration,68);assert.equal(saved.unit_minutes,45,table);assert.equal(saved.units,1.5);}
}));


test('#39 补课规划和新补课保留原课90分钟及2课时',()=>withSchool(async s=>{
 await pack(s);const id=ok(await s.call('data/lessons','POST',row(s))).id;
 await status(s,id,'student_leave');const original=await details(s,id),part=original.participants[0];
 const plan=ok(await s.call('c2/makeups/'+part.id+'/suggestions'));assert.equal(plan.context.original.duration,90);
 const result=ok(await mutate(s,'credits/makeups',{original_participant_id:part.id,new_lesson:{start_at:'2026-11-12T16:00',teacher_id:s.teacher,location_id:s.room}}));
 const next=await details(s,result.lesson_id);assert.equal(next.duration,90);assert.equal(next.unit_minutes,45);assert.equal(next.units,2);
}));

test('#39 旧模板空unit_minutes按总时长推断或课程默认值生成新课次',()=>withSchool(async s=>{
 const cases=[{date:'2026-11-10',weekday:1,total:60,unit:30,expected:60},{date:'2026-11-11',weekday:2,total:45,unit:45,expected:90}];
 const templates=[];
 for(const c of cases){
  const id=ok(await s.call('data/schedule_templates','POST',{...row(s),weekday:c.weekday,start_time:'16:00',date_from:c.date,date_to:c.date})).id;
  s.f.db.raw.prepare('UPDATE schedule_templates SET unit_minutes=NULL,duration=? WHERE id=?').run(c.total,id);
  ok(await s.call('data/schedule_enrollments','POST',{template_id:id,student_id:s.students[0],date_from:c.date,date_to:c.date}));templates.push(id);
 }
 const generated=ok(await s.call('templates/generate','POST',{from:cases[0].date,to:cases[1].date}));assert.equal(generated.generated,2);
 for(const [i,id] of templates.entries()){const saved=s.f.db.raw.prepare('SELECT duration,unit_minutes,units FROM lessons WHERE template_id=?').get(id);assert.equal(saved.duration,cases[i].expected);assert.equal(saved.unit_minutes,cases[i].unit);assert.equal(saved.units,2);}
}));
