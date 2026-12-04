// Explicitly disposable Wrangler --local only. No production bindings or tokens are used.
import assert from 'node:assert/strict';
import {mkdir,writeFile,cp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {loadMigrations,migrate} from './d1-migration-core.mjs';
import {WRANGLER} from './d1-migrate.mjs';
const exec=promisify(execFile),directory=path.resolve('work/d1-migrate-demo'),persist=path.join(directory,'state');
await rm(directory,{recursive:true,force:true});await mkdir(directory,{recursive:true});
const config=path.join(directory,'wrangler.json');
await writeFile(config,JSON.stringify({name:'crm-local-migration-demo',compatibility_date:'2026-11-30',d1_databases:[{binding:'DEMO',database_name:'disposable-local-demo',database_id:'11111111-1111-4111-8111-111111111111'}]}));
let seq=0,backups=0;const writes=[];
async function command(args){
 const {stdout}=await exec('npx',['--yes',WRANGLER,'d1','execute','DEMO','--local','--persist-to',persist,'--config',config,'--json','--yes',...args],{env:{...process.env,CI:'true',WRANGLER_SEND_METRICS:'false'},timeout:120000,maxBuffer:16*1024*1024});
 const value=JSON.parse(stdout);assert.ok(value.every(r=>r.success));return value;
}
async function file(sql){const target=path.join(directory,'statement-'+(++seq)+'.sql');await writeFile(target,sql);await command(['--file',target]);}
const base=(await loadMigrations(new URL('../migrations',import.meta.url))).slice(0,28);
for(const m of base){await file(m.sql);console.log('本地准备 '+m.file);}
const store={async query(sql){return (await command(['--command',sql]))[0].results;},async atomic(sql,label){writes.push(label);await file(sql);},async backup(){const target=path.join(directory,'snapshot-'+(++backups));await cp(persist,target,{recursive:true});return {bookmark:'local-snapshot-'+backups,restore:`停止本地服务后从 ${target} 复制回 ${persist}`};}};
const first=await migrate({store,files:base});assert.deepEqual(writes,['bootstrap-0028']);assert.deepEqual(first.applied,[]);
console.log('PASS 首次仅登记0001–0028');
const migrationDir=path.join(directory,'migrations');await mkdir(migrationDir);
for(const m of base)await writeFile(path.join(migrationDir,m.file),m.sql);
await writeFile(path.join(migrationDir,'0029_demo_only.sql'),'CREATE TABLE migration_demo(id INTEGER PRIMARY KEY,label TEXT);');
const files=await loadMigrations(migrationDir);assert.deepEqual((await migrate({store,files})).applied,[29]);
const count=writes.length;await migrate({store,files});assert.equal(writes.length,count);
console.log('PASS 只执行新增0029；重复运行不写入');
await writeFile(path.join(migrationDir,base[0].file),base[0].sql+'\n-- tampered\n');
await assert.rejects(migrate({store,files:await loadMigrations(migrationDir)}),/sha256/);assert.equal(writes.length,count);
console.log('PASS 篡改已登记文件被阻断');
// Local test data makes the remote-store model fail at execution, after dry-run passes.
await command(['--command',"INSERT INTO migration_demo(id,label) VALUES(1,'duplicate'),(2,'duplicate')"]);
const sql='CREATE UNIQUE INDEX demo_unique ON migration_demo(label);',bad={number:30,file:'0030_demo_only.sql',sql,sha256:createHash('sha256').update(sql).digest('hex')};
let deployed=false;
await assert.rejects(async()=>{await migrate({store,files:[...files,bad]});deployed=true;},/迁移失败/);
assert.equal(deployed,false);assert.equal((await store.query('SELECT MAX(number) n FROM schema_migrations'))[0].n,29);
assert.equal((await store.query("SELECT COUNT(*) n FROM sqlite_master WHERE name='demo_unique'"))[0].n,0);
console.log('PASS 实际D1执行失败时台账未前进，部署未执行');
const report={scope:'Wrangler --local disposable database only',wrangler:WRANGLER,baselineRegistered:28,newApplied:[29],repeatWrites:0,tamperBlocked:true,failureBlockedDeploy:true,backups};
await writeFile(path.join(directory,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
