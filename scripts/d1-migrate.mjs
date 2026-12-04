import {loadMigrations,migrate} from './d1-migration-core.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const exec=promisify(execFile);
export const WRANGLER='wrangler@4.169.1';
const shellQuote=s=>"'"+s.replaceAll("'","'\\''")+"'";
export function configuration(env){
 const missing=['CLOUDFLARE_API_TOKEN','CLOUDFLARE_ACCOUNT_ID'].filter(k=>!env[k]?.trim());
 if(!env.D1_DATABASE_NAME?.trim()&&!env.D1_DATABASE_ID?.trim())missing.push('D1_DATABASE_NAME 或 D1_DATABASE_ID（仓库变量）');
 if(missing.length)throw Error('缺少配置：'+missing.join('、')+'；令牌必须有 D1 编辑权限，不能静默跳过迁移');
 return {token:env.CLOUDFLARE_API_TOKEN,account:env.CLOUDFLARE_ACCOUNT_ID,name:env.D1_DATABASE_NAME?.trim(),id:env.D1_DATABASE_ID?.trim()};
}
export async function remoteStore({env=process.env,fetcher=fetch,run=exec,reportDir='work/d1-migrate'}={}){
 const config=configuration(env);await mkdir(reportDir,{recursive:true});
 const api=async(route,options={})=>{
  let response;try{response=await fetcher('https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(config.account)+'/d1/database'+route,{...options,headers:{Authorization:'Bearer '+config.token,'Content-Type':'application/json'},signal:AbortSignal.timeout(60000)});}catch{throw Error('无法连接Cloudflare D1 API，停止部署');}
  const value=await response.json().catch(()=>({}));
  if(!response.ok||value.success!==true)throw Error(`Cloudflare D1 请求失败（HTTP ${response.status}）；检查数据库名称/ID、账号以及令牌的 D1 编辑权限。`);
  return value.result;
 };
 if(!config.id){
  const databases=await api('?name='+encodeURIComponent(config.name)),matches=databases.filter(x=>x.name===config.name);
  if(matches.length!==1)throw Error('D1_DATABASE_NAME 未匹配到唯一数据库；请配置 D1_DATABASE_ID');config.id=matches[0].uuid;
 }
 const wranglerFile=path.resolve(reportDir,'wrangler.json');
 await writeFile(wranglerFile,JSON.stringify({name:'crm-d1-migration',compatibility_date:'2026-11-30',d1_databases:[{binding:'MIGRATION_DB',database_name:config.name||config.id,database_id:config.id}]},null,2));
 const command=async args=>{
  try{
   const {stdout}=await run('npx',['--yes',WRANGLER,'d1',...args,'--config',wranglerFile],{env:{...env,CI:'true',WRANGLER_SEND_METRICS:'false'},timeout:15*60*1000,maxBuffer:4*1024*1024});
   return JSON.parse(stdout.trim());
  }catch{throw Error('Wrangler D1 命令失败；检查数据库权限（需 D1 编辑）、网络及迁移SQL。停止部署，详见本任务备份与恢复日志。');}
 };
 return {
  async query(sql){
   const result=await api('/'+encodeURIComponent(config.id)+'/query',{method:'POST',body:JSON.stringify({sql})});
   if(!Array.isArray(result)||!result.length||result.some(r=>r.success===false))throw Error('D1只读核验查询失败，停止部署');
   return result[0].results;
  },
  async backup(){
   const result=await command(['time-travel','info','MIGRATION_DB','--json']);
   if(typeof result.bookmark!=='string'||!result.bookmark.trim())throw Error('未取得Time Travel书签，拒绝执行迁移');
   const restore='npx --yes '+WRANGLER+' d1 time-travel restore MIGRATION_DB --bookmark '+shellQuote(result.bookmark)+' --config '+shellQuote(path.join(reportDir,'wrangler.json'));
   const record={bookmark:result.bookmark,taken_at:new Date().toISOString(),restore};
   await writeFile(path.join(reportDir,'backup.json'),JSON.stringify(record,null,2));
   return record;
  },
  async atomic(sql,label){
   const file=path.resolve(reportDir,label+'.sql');await writeFile(file,sql);
   // --file uses D1's import endpoint; ledger and DDL travel in the same import.
   const result=await command(['execute','MIGRATION_DB','--remote','--file',file,'--yes','--json']);
   if(!Array.isArray(result)||!result.length||result.some(r=>r.success!==true))throw Error('D1 SQL导入未确认成功，停止部署');
  },
 };
}
export async function main(env=process.env){
 const root=fileURLToPath(new URL('../',import.meta.url)),reportDir=path.join(root,'work/d1-migrate');
 const store=await remoteStore({env,reportDir});
 const result=await migrate({store,files:await loadMigrations(path.join(root,'migrations'))});
 await writeFile(path.join(reportDir,'result.json'),JSON.stringify(result,null,2));
 console.log('D1迁移完成：'+JSON.stringify({registered:result.registered,applied:result.applied}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main().catch(e=>{console.error('::error::'+e.message);process.exitCode=1;});
