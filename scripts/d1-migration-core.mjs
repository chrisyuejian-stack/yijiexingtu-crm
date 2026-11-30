// Only the adapter touches D1. Models/authorizer always use disposable, empty SQLite.
import {DatabaseSync,constants} from 'node:sqlite';
import {readdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {migrationProbes} from './d1-migration-probes.mjs';
export const BASELINE=28;
export const schemaQuery="SELECT type,name,tbl_name,sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY type,name";
export const ledgerDDL="CREATE TABLE schema_migrations(number INTEGER PRIMARY KEY,sha256 TEXT NOT NULL CHECK(length(sha256)=64),applied_at TEXT NOT NULL,source TEXT NOT NULL CHECK(source IN ('bootstrap','ci')))";
const quote=s=>"'"+s.replaceAll("'","''")+"'";
const stamp=()=>new Date().toISOString();
const entrySQL=(m,at,source)=>`INSERT INTO schema_migrations(number,sha256,applied_at,source) VALUES(${m.number},${quote(m.sha256)},${quote(at)},${quote(source)});`;
export async function loadMigrations(directory){
 directory=directory instanceof URL?fileURLToPath(directory):directory;
 const names=(await readdir(directory)).filter(f=>/^\d{4}_.+\.sql$/.test(f)).sort();
 const files=[];
 for(const file of names){const buffer=await readFile(path.join(directory,file));files.push({number:Number(file.slice(0,4)),file,sql:buffer.toString('utf8'),sha256:createHash('sha256').update(buffer).digest('hex')});}
 if(files.length<BASELINE||files.some((m,i)=>m.number!==i+1))throw Error('迁移文件必须从0001连续编号，不得重复或缺号');
 return files;
}
// Preserve literals and token boundaries; ignore formatting/comments only.
function normalizedSQL(sql){
 const tokens=sql.match(/'(?:''|[^'])*'|"(?:""|[^"])*"|`(?:``|[^`])*`|\[[^\]]*\]|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/|[A-Za-z_][A-Za-z_0-9]*|\d+(?:\.\d+)?|[^\s]/g)||[];
 return JSON.stringify(tokens.filter(t=>!t.startsWith('--')&&!t.startsWith('/*')).map(t=>/^[A-Za-z_]/.test(t)?t.toLowerCase():t));
}
export function schemaSignature(rows){
 return rows.filter(r=>!r.name.startsWith('sqlite_')&&!r.name.startsWith('_cf_')&&!['schema_migrations','d1_migrations'].includes(r.name)&&!['schema_migrations','d1_migrations'].includes(r.tbl_name))
 .map(r=>({type:r.type,name:r.name,table:r.tbl_name,sql:normalizedSQL(r.sql)})).sort((a,b)=>(a.type+':'+a.name).localeCompare(b.type+':'+b.name));
}
function assertSchema(actual,expected,version){
 const a=schemaSignature(actual),b=schemaSignature(expected);
 if(JSON.stringify(a)!==JSON.stringify(b)){
  const map=new Map(a.map(x=>[x.type+':'+x.name,JSON.stringify(x)])),wanted=new Map(b.map(x=>[x.type+':'+x.name,JSON.stringify(x)]));
  const changed=[...new Set([...map.keys(),...wanted.keys()])].filter(k=>map.get(k)!==wanted.get(k));
  throw Error(`只读结构核验失败：数据库不匹配${String(version).padStart(4,'0')}，未登记/未执行迁移。差异：${changed.slice(0,12).join('、')}；停止登记和部署，不猜测历史状态。`);
 }
}
const dml=new Set([constants.SQLITE_INSERT,constants.SQLITE_UPDATE,constants.SQLITE_DELETE]);
function ddlOnly(action,table){
 if(['schema_migrations','d1_migrations'].includes(table))return constants.SQLITE_DENY;
 if(dml.has(action)&&!['sqlite_master','sqlite_temp_master'].includes(table))return constants.SQLITE_DENY;
 if([constants.SQLITE_ATTACH,constants.SQLITE_DETACH,constants.SQLITE_TRANSACTION,constants.SQLITE_SAVEPOINT].includes(action))return constants.SQLITE_DENY;
 return constants.SQLITE_OK;
}
async function bootstrapVersion(store,files,model,actual,log){
 let current=BASELINE,gap=false;
 for(const probe of migrationProbes){
  const rows=await store.query(probe.sql),result=rows[0];
  if(rows.length!==1||result?.number!==probe.number||!['applied','absent','partial'].includes(result.state))throw Error('初始化只读探针返回未知结果，停止登记和部署');
  log(`初始化探针 ${String(probe.number).padStart(4,'0')}：${result.state}，unit_minutes=${result.unit_columns}/2，duration_triggers=${result.duration_triggers}/4`);
  if(result.state==='partial')throw Error(`${String(probe.number).padStart(4,'0')} 已部分应用，停止登记和执行迁移`);
  if(result.state==='absent'){gap=true;continue;}
  if(gap||probe.number!==current+1)throw Error('初始化迁移状态不连续，停止登记和执行迁移');
  if(probe.number>29||!files[probe.number-1])throw Error('初始化只接受恰好0028或0029，当前结构/仓库版本未知');
  model.setAuthorizer(ddlOnly);model.exec(files[probe.number-1].sql);current=probe.number;
 }
 try{assertSchema(actual,model.prepare(schemaQuery).all(),current);}
 catch(e){throw Error(`初始化无法确认连续0001–${String(current).padStart(4,'0')}：不连续或未知结构。${e.message}`);}
 log(`初始化结构确认：恰好${String(current).padStart(4,'0')}；历史内容无法逐字节核对，仅核对结构`);
 return current;
}
export async function migrate({store,files,log=console.log}){
 const model=new DatabaseSync(':memory:');model.exec('PRAGMA foreign_keys=ON');
 let backup;
 try{
  const actual=await store.query(schemaQuery),hasLedger=actual.some(r=>r.type==='table'&&r.name==='schema_migrations');
  const ledger=hasLedger?await store.query('SELECT number,sha256,applied_at,source FROM schema_migrations ORDER BY number'):[];
  if(hasLedger&&(!ledger.length||ledger.some((r,i)=>r.number!==i+1)||ledger.length<BASELINE))throw Error('迁移台账为空、缺号或未覆盖0001–0028；需人工核对，不自动补写');
  if(ledger.some(r=>!['bootstrap','ci'].includes(r.source)))throw Error('迁移台账source未知，需人工核对，不自动初始化');
  for(const r of ledger){const m=files[r.number-1];if(!m||m.sha256!==r.sha256)throw Error(`已登记迁移${r.number}的sha256与仓库不一致，停止部署`);}
  let current=hasLedger?ledger.length:BASELINE;
  for(const m of files.slice(0,BASELINE))model.exec(m.sql);
  for(const m of files.slice(BASELINE,current)){model.setAuthorizer(ddlOnly);model.exec(m.sql);}
  if(hasLedger)assertSchema(actual,model.prepare(schemaQuery).all(),current);
  else current=await bootstrapVersion(store,files,model,actual,log);
  const pending=files.slice(current),expected=[];
  // Validate every pending file before any remote write, including baseline registration.
  for(const m of pending){
   model.setAuthorizer(ddlOnly);
   try{model.exec(m.sql);}catch(e){throw Error(`${m.file} 本地DDL校验失败（禁止业务数据写入/台账修改/显式事务）：${e.message}`);}
   expected.push(model.prepare(schemaQuery).all());
  }
  if(hasLedger&&!pending.length){log(`台账及结构核验通过：${current}项已执行，无需迁移`);return {registered:current,applied:[],backup:null};}
  backup=await store.backup();
  if(!backup?.bookmark||!backup?.restore)throw Error('未取得有效Time Travel备份书签及恢复命令，拒绝写入');
  log(`迁移前备份 ${stamp()}：${backup.bookmark}`);log(`失败恢复命令（需人工确认后执行）：${backup.restore}`);
  if(!hasLedger){
   await store.atomic(ledgerDDL+';\n'+files.slice(0,current).map(m=>entrySQL(m,stamp(),'bootstrap')).join('\n'),'bootstrap-'+String(current).padStart(4,'0'));
   const recorded=await store.query('SELECT number,sha256,applied_at,source FROM schema_migrations ORDER BY number');
   if(recorded.length!==current||recorded.some((r,i)=>r.number!==i+1||r.source!=='bootstrap'||r.sha256!==files[i].sha256))throw Error('初始化台账核对失败，停止部署');
   log(`已核验${String(current).padStart(4,'0')}结构，仅登记0001–${String(current).padStart(4,'0')}（source=bootstrap），没有重跑历史迁移`);
  }
  const applied=[];
  for(const [i,m] of pending.entries()){
   try{await store.atomic(m.sql+'\n;\n'+entrySQL(m,stamp(),'ci'),'migration-'+String(m.number).padStart(4,'0'));}
   catch(e){throw Error(`${m.file} 迁移失败：${e.message}`);}
   const rows=await store.query('SELECT number,sha256,applied_at,source FROM schema_migrations ORDER BY number');
   if(rows.length!==m.number||rows.at(-1).sha256!==m.sha256||rows.at(-1).source!=='ci')throw Error(`${m.file}执行后台账核对失败，停止部署`);
   assertSchema(await store.query(schemaQuery),expected[i],m.number);
   applied.push(m.number);log(`已执行 ${m.file} sha256=${m.sha256}`);
  }
  return {registered:files.length,applied,backup};
 }catch(e){
  if(backup)log(`迁移失败，不部署代码。恢复命令：${backup.restore}`);
  throw e;
 }finally{model.close();}
}
