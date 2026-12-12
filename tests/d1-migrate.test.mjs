import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,rm,writeFile,readFile,copyFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {loadMigrations,migrate,schemaQuery,schemaSignature,ledgerDDL} from '../scripts/d1-migration-core.mjs';
import {configuration,remoteStore} from '../scripts/d1-migrate.mjs';
const all=await loadMigrations(new URL('../migrations',import.meta.url)),base=all.slice(0,28);
const added=(number,sql)=>({number,file:String(number).padStart(4,'0')+'_demo.sql',sql,sha256:createHash('sha256').update(sql).digest('hex')});
function fixture(files=base){
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');for(const m of files)db.exec(m.sql);
 const store={db,writes:[],backups:0,fail:null,async query(sql){return db.prepare(sql).all();},async backup(){this.backups++;return {bookmark:'local-before-write',restore:'wrangler d1 time-travel restore demo --bookmark local-before-write'};},async atomic(sql,label){this.writes.push(label);db.exec('BEGIN IMMEDIATE');try{if(this.fail===label){db.exec('CREATE TABLE half_applied(id TEXT)');throw Error('模拟导入失败');}db.exec(sql);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}};
 return store;
}
const run=(store,files=base,log=()=>{})=>migrate({store,files,log});
test('#40 首次只登记0001–0028，旧表数据/结构不变，重复运行零写入',async()=>{
 const s=fixture();try{
  const schema=schemaSignature(await s.query(schemaQuery)),tables=schema.filter(r=>r.type==='table').map(r=>r.name);
  const data=()=>tables.map(t=>[t,s.db.prepare('SELECT * FROM "'+t.replaceAll('"','""')+'"').all()]);const before=data();
  const first=await run(s);assert.deepEqual(first.applied,[]);assert.deepEqual(s.writes,['bootstrap-0028']);assert.equal(s.backups,1);
  assert.deepEqual(data(),before);assert.deepEqual(schemaSignature(await s.query(schemaQuery)),schema);
  assert.equal((await s.query('SELECT * FROM schema_migrations')).length,28);
  await run(s);assert.deepEqual(s.writes,['bootstrap-0028']);assert.equal(s.backups,1);
 }finally{s.db.close();}
});
test('#40 按顺序仅执行新增DDL；真实0029–0032升级，哈希登记与重跑幂等',async()=>{
 const s=fixture();try{
  await run(s);const result=await run(s,all);assert.deepEqual(result.applied,all.filter(m=>m.number>28).map(m=>m.number));assert.deepEqual(s.writes,['bootstrap-0028',...all.filter(m=>m.number>28).map(m=>'migration-'+String(m.number).padStart(4,'0'))]);
  assert.ok(s.db.prepare('PRAGMA table_info(lessons)').all().some(r=>r.name==='unit_minutes'));
  assert.ok(s.db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='channels'").get());
  assert.ok(s.db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='todo_snoozes'").get());
  await run(s,all);assert.equal(s.writes.length,1+all.filter(m=>m.number>28).length);
 }finally{s.db.close();}
});
test('#40 临时测试迁移顺序执行，篡改已登记文件立即失败且无备份/写入',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'d1-ledger-')),s=fixture();try{
  for(const m of base)await copyFile(new URL('../migrations/'+m.file,import.meta.url),path.join(dir,m.file));
  await writeFile(path.join(dir,'0029_test_only.sql'),'CREATE TABLE migration_demo(id INTEGER PRIMARY KEY);');
  await writeFile(path.join(dir,'0030_test_only.sql'),'ALTER TABLE migration_demo ADD COLUMN note TEXT;');
  const files=await loadMigrations(dir);assert.deepEqual((await run(s,files)).applied,[29,30]);
  const backups=s.backups,writes=s.writes.length;
  await writeFile(path.join(dir,base[0].file),base[0].sql+'\n-- changed published migration\n');
  await assert.rejects(run(s,await loadMigrations(dir)),/sha256/);assert.equal(s.backups,backups);assert.equal(s.writes.length,writes);
 }finally{s.db.close();await rm(dir,{recursive:true,force:true});}
});
test('#40 残缺0028与空台账均拒绝，只有只读查询',async()=>{
 for(const mutate of [s=>s.db.exec('DROP TRIGGER plan_v2_conversion_identity'),s=>s.db.exec(ledgerDDL)]){
  const s=fixture();try{mutate(s);await assert.rejects(run(s,all),/结构核验失败|台账为空/);assert.equal(s.backups,0);assert.deepEqual(s.writes,[]);}finally{s.db.close();}
 }
});
test('#40 禁止业务数据写入/附加数据库/修改台账，语法失败不触碰远端',async()=>{
 for(const sql of ["UPDATE tenants SET name='bad'",'ATTACH DATABASE ":memory:" AS extra','CREATE TABLE schema_migrations(id TEXT)','CREATE TABLE broken(']){
  const s=fixture();try{await assert.rejects(run(s,[...base,added(29,sql)]),/本地DDL校验失败/);assert.equal(s.backups,0);assert.deepEqual(s.writes,[]);}finally{s.db.close();}
 }
});
test('#40 备份失败或空书签时零DDL与登记',async()=>{
 for(const backup of [async()=>{throw Error('备份不可用');},async()=>({bookmark:'',restore:'bad'})]){
  const s=fixture();try{s.backup=backup;await assert.rejects(run(s),/备份|书签/);assert.deepEqual(s.writes,[]);}finally{s.db.close();}
 }
});
test('#40 导入中途失败原子回滚台账与DDL、部署不执行；恢复后仅重试失败迁移',async()=>{
 const s=fixture(),logs=[],files=[...base,added(29,'CREATE TABLE first_demo(id TEXT);'),added(30,'CREATE TABLE second_demo(id TEXT);')];let deployed=false;
 try{
  s.fail='migration-0030';
  await assert.rejects(async()=>{await run(s,files,x=>logs.push(x));deployed=true;},/模拟导入失败/);
  assert.equal(deployed,false);assert.equal(s.db.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE name='half_applied'").get().n,0);
  assert.equal(s.db.prepare('SELECT MAX(number) n FROM schema_migrations').get().n,29);assert.match(logs.at(-1),/恢复命令.*bookmark/);
  s.fail=null;assert.deepEqual((await run(s,files)).applied,[30]);assert.equal(s.writes.filter(x=>x==='migration-0029').length,1);
 }finally{s.db.close();}
});
test('#40 缺变量和D1权限明确失败，Wrangler配置与备份不含令牌',async()=>{
 assert.throws(()=>configuration({}),/D1_DATABASE_NAME.*D1_DATABASE_ID/);
 const env={CLOUDFLARE_API_TOKEN:'secret-only-for-test',CLOUDFLARE_ACCOUNT_ID:'account',D1_DATABASE_ID:'database'},dir=await mkdtemp(path.join(tmpdir(),'d1-adapter-'));
 try{
  const calls=[],store=await remoteStore({env,reportDir:dir,fetcher:async()=>Response.json({success:false},{status:403}),run:async(cmd,args)=>{
   calls.push([cmd,args]);return {stdout:JSON.stringify(args.includes('info')?{bookmark:'before-1'}:[{success:true}])};
  }});
  await assert.rejects(store.query(schemaQuery),/HTTP 403.*D1 编辑/);
  const b=await store.backup();assert.match(b.restore,/time-travel restore.*before-1/);
  await store.atomic('CREATE TABLE demo(id TEXT);','demo');assert.ok(calls[1][1].includes('--remote'));assert.ok(calls[1][1].includes('--file'));assert.ok(calls[1][1].includes('--yes'));
  assert.doesNotMatch(await readFile(path.join(dir,'wrangler.json'),'utf8'),/secret-only-for-test/);
  assert.doesNotMatch(await readFile(path.join(dir,'backup.json'),'utf8'),/secret-only-for-test/);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('#40 工作流串行部署必须依赖迁移成功，迁移失败沿用通知，不以always部署',async()=>{
 const workflow=await readFile('.github/workflows/deploy.yml','utf8');
 const job=name=>workflow.split('  '+name+':\n')[1]?.split(/\n  [a-z_]+:\n/)[0];
 assert.match(workflow,/group: deploy\s+cancel-in-progress: false/);
 assert.match(job('migrate'),/needs: build/);assert.match(job('migrate'),/node scripts\/d1-migrate\.mjs/);
 assert.match(job('migrate'),/D1_DATABASE_NAME:.*vars\.D1_DATABASE_NAME/);
 assert.match(job('cloudflare'),/needs: \[build, migrate\]/);assert.doesNotMatch(job('cloudflare'),/always\(\)/);
 assert.match(job('notify_failure'),/needs: \[build, migrate, cloudflare, tencent, smoke\]/);assert.match(job('notify_failure'),/failure\(\)/);
 assert.match(job('smoke'),/needs\.migrate\.result == 'success'/);
});
