import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {loadMigrations,migrate,ledgerDDL} from '../scripts/d1-migration-core.mjs';
import {migrationProbes} from '../scripts/d1-migration-probes.mjs';
const files=await loadMigrations(new URL('../migrations',import.meta.url));
const files29=files.slice(0,29);
function fixture(version=28){
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');for(const m of files.slice(0,version))db.exec(m.sql);
 const s={db,writes:[],queries:[],backups:0,async query(sql){this.queries.push(sql);return db.prepare(sql).all();},async backup(){this.backups++;return {bookmark:'fixture-only',restore:'fixture restore'};},async atomic(sql,label){this.writes.push(label);db.exec('BEGIN');try{db.exec(sql);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}};return s;
}
const run=(s,log=()=>{})=>migrate({store:s,files:files29,log});
const ledger=s=>s.db.prepare('SELECT number,sha256,source FROM schema_migrations ORDER BY number').all();
test('#40 裁决：0028无台账登记历史后正常执行0029，来源分别bootstrap/ci',async()=>{
 const s=fixture();try{
  const logs=[],result=await run(s,x=>logs.push(x));assert.deepEqual(result.applied,[29]);assert.deepEqual(s.writes,['bootstrap-0028','migration-0029']);
  const rows=ledger(s);assert.equal(rows.length,29);assert.ok(rows.slice(0,28).every(r=>r.source==='bootstrap'));assert.equal(rows[28].source,'ci');
  assert.deepEqual(rows.map(r=>r.sha256),files29.map(m=>m.sha256));assert.ok(logs.some(x=>x.includes('历史内容无法逐字节核对，仅核对结构')));
 }finally{s.db.close();}
});
test('#40 裁决：完整0029无台账一次登记0001–0029，不重跑迁移',async()=>{
 const s=fixture(29);try{
  const schema=s.db.prepare("SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY name").all();
  const result=await run(s);assert.deepEqual(result.applied,[]);assert.deepEqual(s.writes,['bootstrap-0029']);assert.equal(s.backups,1);
  assert.equal(ledger(s).length,29);assert.ok(ledger(s).every(r=>r.source==='bootstrap'));
  assert.deepEqual(s.db.prepare("SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL AND name<>'schema_migrations' ORDER BY name").all(),schema);
  await run(s);assert.deepEqual(s.writes,['bootstrap-0029']);assert.equal(s.backups,1);
 }finally{s.db.close();}
});
test('#40 裁决：0029探针只读，列和触发器各类部分应用均失败且零写入',async()=>{
 assert.deepEqual(migrationProbes.map(p=>p.number),[29]);const p=migrationProbes[0];
 for(const [version,want] of [[28,{unit_columns:0,duration_triggers:0,state:'absent'}],[29,{unit_columns:2,duration_triggers:4,state:'applied'}]]){
  const s=fixture(version);try{const before=s.db.prepare('SELECT total_changes() n').get().n;assert.deepEqual({...s.db.prepare(p.sql).get()},{number:29,...want});assert.equal(s.db.prepare('SELECT total_changes() n').get().n,before);}finally{s.db.close();}
 }
 for(const sql of [
  'ALTER TABLE lessons ADD COLUMN unit_minutes INTEGER;',
  'ALTER TABLE lessons ADD COLUMN unit_minutes INTEGER; ALTER TABLE schedule_templates ADD COLUMN unit_minutes INTEGER;',
  "DROP TRIGGER course_limits_lessons_insert; CREATE TRIGGER course_limits_lessons_insert BEFORE INSERT ON lessons WHEN typeof(NEW.duration)<>'integer' BEGIN SELECT RAISE(ABORT,'bad'); END;",
 ]){
  const s=fixture();try{s.db.exec(sql);await assert.rejects(run(s),/0029.*部分应用/);assert.deepEqual(s.writes,[]);assert.equal(s.backups,0);}finally{s.db.close();}
 }
 const s=fixture(29);try{s.db.exec('DROP TRIGGER course_limits_lessons_update');await assert.rejects(run(s),/0029.*部分应用/);assert.deepEqual(s.writes,[]);}finally{s.db.close();}
});
test('#40 裁决：0028缺失但0029探针完整，以及其他未知结构，均拒绝登记',async()=>{
 for(const [version,sql] of [[29,'DROP TRIGGER plan_v2_conversion_identity'],[29,'CREATE TABLE unexpected_future(id TEXT)'],[27,files[28].sql],[27,'']]){
  const s=fixture(version);try{if(sql)s.db.exec(sql);await assert.rejects(run(s),/不连续|未知|结构核验失败/);assert.deepEqual(s.writes,[]);assert.equal(s.backups,0);}finally{s.db.close();}
 }
});
test('#40 裁决：台账存在时不调用初始化探针，仍检查哈希与实际结构',async()=>{
 for(const version of [28,29]){
  const s=fixture(version),selected=files.slice(0,version);
  try{
   await migrate({store:s,files:selected,log:()=>{}});s.queries=[];
   await migrate({store:s,files:selected,log:()=>{}});
   assert.equal(s.queries.some(sql=>migrationProbes.some(p=>p.sql===sql)),false);
   s.db.exec(version===28?files[28].sql:'DROP TRIGGER course_limits_lessons_update');s.queries=[];
   await assert.rejects(run(s),/结构核验失败/);
   assert.equal(s.queries.some(sql=>migrationProbes.some(p=>p.sql===sql)),false);assert.deepEqual(s.writes,['bootstrap-'+String(version).padStart(4,'0')]);
  }finally{s.db.close();}
 }
 const empty=fixture();try{empty.db.exec(ledgerDDL);await assert.rejects(run(empty),/台账为空/);assert.equal(empty.queries.some(sql=>migrationProbes.some(p=>p.sql===sql)),false);assert.deepEqual(empty.writes,[]);}finally{empty.db.close();}
});
test('#109：0029基线可正常执行纯DDL迁移0030–0031',async()=>{
 const s=fixture(29);try{
  const result=await migrate({store:s,files,log:()=>{}});
  assert.deepEqual(result.applied,files.filter(m=>m.number>29).map(m=>m.number));
  assert.deepEqual(s.writes,['bootstrap-0029',...files.filter(m=>m.number>29).map(m=>'migration-'+String(m.number).padStart(4,'0'))]);
  const rows=ledger(s);assert.equal(rows.length,files.length);assert.equal(rows[29].source,'ci');assert.equal(rows.at(-1).number,31);
  assert.ok(s.db.prepare('PRAGMA table_info(leads)').all().some(r=>r.name==='channel_id'));
  assert.ok(s.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='channels'").get());
  assert.ok(s.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='channel_messages'").get());
 }finally{s.db.close();}
});
