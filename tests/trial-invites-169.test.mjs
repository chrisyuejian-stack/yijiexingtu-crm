import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './support.mjs';
import {ops} from './fixtures-platform.mjs';
import {repo} from '../src/server/repo.js';
import {b64,bytes,sha} from '../src/server/core.js';
import {setup} from './fixtures-credit.mjs';
import {writeDoc} from './fixtures-v2.mjs';
import {validSlug} from '../src/server/tenant.js';
import {trialExpiry} from '../src/server/trial.js';
import {model,ai} from './fixtures-ai.mjs';
import {call as tenantCall} from './fixtures-plans.mjs';
const password='TrialSecurePass9';
const ok=(r,n=200)=>{assert.equal(r.status,n,r.text||JSON.stringify(r.body));return r.body;};
async function run(fn){const f=await fixture();f.env.TURNSTILE_MODE='off';try{await fn(f);}finally{f.restore();}}
async function request(f,path,method='GET',data,cookie='',ip='169-test-ip') {const r=await f.request('https://school.test'+path,{method,headers:{Origin:'https://school.test','Content-Type':'application/json','CF-Connecting-IP':ip,...cookie?{Cookie:cookie}:{}},body:data===undefined?undefined:JSON.stringify(data)});let body;const text=await r.text();try{body=JSON.parse(text);}catch{body=text;}return {status:r.status,body,text,cookie:r.headers.get('set-cookie'),queries:Number(r.headers.get('x-test-d1-queries'))};}
async function invite(f,data={}){return ok(await ops(f,'trial-invites','POST',data),201);}
const input=(code,phone='13970001111',extra={})=>({code,org_name:'试用机构',name:'体验主管',phone,password,subject:'music_interest',idem_key:crypto.randomUUID(),...extra});
async function redeem(f,code,phone,extra){const d=input(code,phone,extra),r=await request(f,'/api/trial/redeem','POST',d);return {d,r};}

test('#169 原子注册、零账本示例、must_change=0、路径会话及保留字',()=>run(async f=>{
 const code=await invite(f),preview=ok(await request(f,'/api/trial/preview?code='+code.code));assert.equal(preview.subjects.length,4);ok(await request(f,'/trial?code='+code.code));assert.equal(ok(await request(f,'/api/trial/preview?code=BAD')).ok,false);
 const {r}=await redeem(f,code.code,undefined,{slug:'trial'}),out=ok(r,201);assert.match(out.slug,/^s[a-z0-9]{8}$/);assert.notEqual(out.slug,'trial');assert.equal(validSlug('trial'),false);assert.ok(r.cookie.includes('Path=/'+out.slug+'/'));
 const p=repo(f.env,null),saved=await p.trialInvite(code.id);assert.equal(saved.used_count,1);
 const tenant=f.db.raw.prepare('SELECT * FROM tenants WHERE slug=?').get(out.slug),u=f.db.raw.prepare('SELECT * FROM users WHERE tenant_id=?').get(tenant.id);assert.equal(u.must_change,0);assert.equal(tenant.staff_seat_limit,5);assert.equal(tenant.student_seat_limit,50);
 const profile=await repo(f.env,tenant.id).trialProfile();assert.equal(profile.fast_budget,30);assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM trial_demo_refs WHERE tenant_id=?').get(tenant.id).n,4);
 for(const table of ['students','packages','package_transactions','lessons','student_payments','teacher_payments'])assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM '+table+' WHERE tenant_id=?').get(tenant.id).n,0);
 const dto=ok(await request(f,'/'+out.slug+'/api/trial/onboarding','GET',undefined,r.cookie.split(';')[0]));assert.equal(dto.step,'brand');assert.equal(dto.has_demo,true);
 const me=ok(await request(f,'/'+out.slug+'/api/me','GET',undefined,r.cookie.split(';')[0]));assert.equal(me.user.must_change,false);
 const audit=JSON.stringify(f.db.raw.prepare("SELECT * FROM platform_audit WHERE action='redeem_trial_invite'").all());assert.ok(!audit.includes('13970001111'));assert.ok(!audit.includes(password));
}));

test('#169 最后一个名额并发仅1个201，失败开通无部分机构/示例',()=>run(async f=>{
 const code=await invite(f,{use_limit:1});const results=await Promise.all(['13970002221','13970002222'].map(phone=>request(f,'/api/trial/redeem','POST',input(code.code,phone))));assert.deepEqual(results.map(x=>x.status).sort(),[201,429]);assert.equal((await repo(f.env,null).trialInvite(code.id)).used_count,1);assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM trial_profiles').get().n,1);assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM tenants').get().n,1);
}));

test('#169 幂等重签会话、同键换号/同码同号拒绝、同码异号共用',()=>run(async f=>{
 const code=await invite(f),d=input(code.code),first=await request(f,'/api/trial/redeem','POST',d);ok(first,201);const replay=await request(f,'/api/trial/redeem','POST',d);assert.deepEqual(ok(replay),first.body);assert.notEqual(first.cookie,replay.cookie);assert.equal((await repo(f.env,null).trialInvite(code.id)).used_count,1);
 ok(await request(f,'/api/trial/redeem','POST',{...d,password:'WrongSecurePass8'}),429);assert.equal(f.db.raw.prepare("SELECT count FROM security_limits WHERE key='trial-fail-ip:169-test-ip'").get().count,1);
 assert.equal(ok(await request(f,'/api/trial/redeem','POST',{...d,phone:'13970003333'}),429).code,'trial_unavailable');assert.equal(ok(await request(f,'/api/trial/redeem','POST',{...d,idem_key:crypto.randomUUID()}),429).code,'trial_unavailable');ok((await redeem(f,code.code,'13970004444')).r,201);
 const concurrent=input(code.code,'13970005556'),both=await Promise.all([request(f,'/api/trial/redeem','POST',concurrent),request(f,'/api/trial/redeem','POST',concurrent)]);assert.deepEqual(both.map(x=>x.status).sort(),[200,201]);assert.deepEqual(both[0].body,both[1].body);
}));

test('#169 引导乐观锁、示例幂等补建和安全清理保留真实线索/已发布文案',()=>run(async f=>{
 const code=await invite(f),{r}=await redeem(f,code.code),out=ok(r,201),base='/'+out.slug+'/api',cookie=r.cookie.split(';')[0],state=ok(await request(f,base+'/trial/onboarding','GET',undefined,cookie));
 const next=ok(await request(f,base+'/trial/onboarding','PATCH',{version:state.version,step:'enrol',steps:{brand:true},skipped:true},cookie));assert.equal(next.step,'enrol');ok(await request(f,base+'/trial/onboarding','PATCH',{version:state.version,step:'done'},cookie),409);
 assert.deepEqual(ok(await request(f,base+'/trial/demo','POST',{},cookie)).demo_ids,state.demo_ids);
 const tid=f.db.raw.prepare('SELECT id FROM tenants WHERE slug=?').get(out.slug).id;f.db.raw.prepare("UPDATE leads SET source='真实来访',version=version+1 WHERE tenant_id=? AND id=?").run(tid,state.demo_ids.leads);f.db.raw.prepare("UPDATE content_items SET version=version+1 WHERE tenant_id=? AND id=?").run(tid,state.demo_ids.content_items);
 f.db.raw.prepare("UPDATE content_items SET status='published' WHERE tenant_id=? AND id=?").run(tid,state.demo_ids.content_poster);const cleared=ok(await request(f,base+'/trial/demo/clear','POST',{},cookie));assert.equal(f.db.raw.prepare('SELECT deleted_at FROM leads WHERE tenant_id=? AND id=?').get(tid,state.demo_ids.leads).deleted_at,null);assert.notEqual(f.db.raw.prepare('SELECT deleted_at FROM content_items WHERE tenant_id=? AND id=?').get(tid,state.demo_ids.content_items).deleted_at,null);assert.ok(cleared.kept.some(x=>x.id===state.demo_ids.content_poster));assert.equal(f.db.raw.prepare('SELECT deleted_at FROM content_items WHERE tenant_id=? AND id=?').get(tid,state.demo_ids.content_poster).deleted_at,null);assert.equal(ok(await request(f,base+'/trial/onboarding','GET',undefined,cookie)).has_demo,false);
 ok(await request(f,base+'/trial/demo','POST',{},cookie));assert.equal(ok(await request(f,base+'/trial/onboarding','GET',undefined,cookie)).has_demo,true);
}));

test('#169 月底顺延与到期暂停/索引清理，试用次数不随机构删除回退',()=>run(async f=>{
 assert.equal(trialExpiry('2026-01-31',1),'2026-02-28');assert.equal(trialExpiry('2028-01-31',1),'2028-02-29');
 const code=await invite(f),{r}=await redeem(f,code.code),out=ok(r,201),tid=f.db.raw.prepare('SELECT id FROM tenants WHERE slug=?').get(out.slug).id;
 f.db.raw.prepare("UPDATE trial_profiles SET expires_at='2020-01-01' WHERE tenant_id=?").run(tid);await repo(f.env,null).trialPauseExpired(Date.now());const tenant=await repo(f.env,tid).tenant();assert.equal(tenant.status,'paused');assert.equal(tenant.disabled_reason,'试用到期');assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM platform_phone_index WHERE tenant_id=?').get(tid).n,0);assert.equal((await repo(f.env,null).trialInvite(code.id)).used_count,1);
}));

async function aiSchool(f,budget=1){const code=await invite(f,{fast_budget:budget,fast_daily:20}),{r}=await redeem(f,code.code),out=ok(r,201),tenant=f.db.raw.prepare('SELECT * FROM tenants WHERE slug=?').get(out.slug),user=f.db.raw.prepare('SELECT * FROM users WHERE tenant_id=?').get(tenant.id),s={f,t:tenant,user,r:repo(f.env,tenant.id),token:r.cookie.split(';')[0].slice('channel_session='.length)};const refs=await s.r.trialDemoRefs();s.contentId=refs.find(x=>x.entity==='content_items'&&x.type==='moments').entity_id;return s;}
const aiOutput={suggestions:[{payload:{caption:'欢迎体验课程',cards:[{title:'课程特色',body:'逐步体验学习乐趣'}]}}]};
test('#169 终身额度在跨日保持，失败释放不扣次，正式日额度仍同时生效',()=>run(async f=>{
 const s=await aiSchool(f);model(s,()=>{throw Error('fake provider failure');});ok(await ai(s,'content/moments-cards',{content_id:s.contentId}),502);assert.equal((await s.r.trialProfile()).fast_used,0);
 model(s,aiOutput);ok(await ai(s,'content/moments-cards',{content_id:s.contentId}));assert.equal((await s.r.trialProfile()).fast_used,1);
 f.db.raw.prepare('DELETE FROM ai_quota_daily WHERE tenant_id=?').run(s.t.id);ok(await ai(s,'content/moments-cards',{content_id:s.contentId}),429);assert.equal((await s.r.trialProfile()).fast_used,1);
}));
test('#169 终身最后一次的并发hold只允许一个模型请求',()=>run(async f=>{
 const s=await aiSchool(f);let release,started;const gate=new Promise(r=>release=r),ready=new Promise(r=>started=r);model(s,async()=>{started();await gate;return aiOutput;});
 const first=ai(s,'content/moments-cards',{content_id:s.contentId});await ready;try{ok(await ai(s,'content/moments-cards',{content_id:s.contentId}),429);assert.equal(s.modelCalls.length,1);}finally{release();}ok(await first);assert.equal((await s.r.trialProfile()).fast_used,1);
}));
test('#169 同手机号跨码最多三次、用尽/停用/坏码统一429，格式422',()=>run(async f=>{
 const phone='13970005555';for(let i=0;i<3;i++){const c=await invite(f);ok((await redeem(f,c.code,phone)).r,201);}const c=await invite(f);assert.equal(ok((await redeem(f,c.code,phone)).r,429).code,'trial_unavailable');
 for(const code of ['INVALID',c.code]){if(code===c.code)ok(await ops(f,'trial-invites/'+c.id,'PATCH',{version:c.version,enabled:false}));assert.equal(ok((await redeem(f,code,'13970006666')).r,429).code,'trial_unavailable');}
 ok((await redeem(f,c.code,'bad-phone')).r,422);
}));
test('#169 owner配置与版本冲突、月份和配额边界，不改变used_count',()=>run(async f=>{
 const c=await invite(f,{code:'test9',deep_budget:0,deep_daily:0});assert.equal(c.code,'TEST9');assert.ok(c.url.endsWith('/trial?code=TEST9'));ok(await ops(f,'trial-invites/'+c.id,'PATCH',{version:c.version,use_limit:1}));ok(await ops(f,'trial-invites/'+c.id,'PATCH',{version:c.version,enabled:false}),409);
 ok(await ops(f,'trial-invites','POST',{trial_months:4}),400);ok(await ops(f,'trial-invites','POST',{code_expires_at:'2028-01-01'}),422);
}));

test('#169 同会场IP的100人可共用一码开通，422与有效码重复不误锁，坏码达到阈值后才锁失败IP',()=>run(async f=>{
 const c=await invite(f,{use_limit:150});for(let i=0;i<100;i++)ok((await redeem(f,c.code,'138'+String(70000000+i))).r,201);assert.equal((await repo(f.env,null).trialInvite(c.id)).used_count,100);
 // 共享会场 IP 上多次 422 表单填写失误或同码同号重复提交不得误锁其他合法听众。
 for(let i=0;i<12;i++)ok(await request(f,'/api/trial/redeem','POST',{...input(c.code,'13870000001'),password:'123456'},'', 'venue-ip'),422);
 for(let i=0;i<12;i++)ok(await request(f,'/api/trial/redeem','POST',input(c.code,'13870000000'),'', 'venue-ip'),429);
 ok(await request(f,'/api/trial/redeem','POST',input(c.code,'13972223333'),'', 'venue-ip'),201);
 for(let i=0;i<10;i++)ok(await request(f,'/api/trial/redeem','POST',input('BADCODE','13971112222'),'', 'bad-ip'),429);
 assert.equal(ok(await request(f,'/api/trial/redeem','POST',input(c.code,'13973334444'),'', 'bad-ip'),429).code,'trial_unavailable');
 ok(await request(f,'/api/trial/redeem','POST',input(c.code,'13973334444'),'', 'fresh-ip'),201);
 const offPage=await f.request('https://'+f.env.TENANT_HOST+'/trial');assert.equal(offPage.status,200);assert.doesNotMatch(offPage.headers.get('content-security-policy')||'',/challenges\.cloudflare\.com/);
 f.env.TURNSTILE_MODE='on';try{const onPage=await f.request('https://'+f.env.TENANT_HOST+'/trial');assert.equal(onPage.status,200);assert.match(onPage.headers.get('content-security-policy')||'',/script-src 'self' https:\/\/challenges\.cloudflare\.com/);assert.match(onPage.headers.get('content-security-policy')||'',/frame-src https:\/\/challenges\.cloudflare\.com/);}finally{f.env.TURNSTILE_MODE='off';}
}));

test('#169 开通事务后段失败全部回滚，原幂等键可安全重试',()=>run(async f=>{
 const c=await invite(f),d=input(c.code),batch=f.db.batch.bind(f.db);f.db.batch=async ops=>batch(ops.some(x=>x.query.includes('INSERT INTO invite_redemptions'))?[...ops,f.db.prepare('SELECT missing_trial_column')]:ops);
 try{ok(await request(f,'/api/trial/redeem','POST',d),500);}finally{f.db.batch=batch;}
 assert.equal((await repo(f.env,null).trialInvite(c.id)).used_count,0);assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM tenants').get().n,0);assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM trial_demo_refs').get().n,0);ok(await request(f,'/api/trial/redeem','POST',d),201);
}));

test('#169 Turnstile校验trial动作和本站hostname；无效码与过期码同一错误',()=>run(async f=>{
 const c=await invite(f),oldFetch=globalThis.fetch;f.env.TURNSTILE_MODE='on';try{globalThis.fetch=async()=>Response.json({success:true,action:'login',hostname:'school.test'});ok((await redeem(f,c.code)).r,400);globalThis.fetch=async()=>Response.json({success:true,action:'trial',hostname:'elsewhere.test'});ok((await redeem(f,c.code)).r,400);globalThis.fetch=async()=>Response.json({success:true,action:'trial',hostname:'school.test'});ok((await redeem(f,c.code)).r,201);}finally{globalThis.fetch=oldFetch;f.env.TURNSTILE_MODE='off';}
 const expired=await invite(f,{code_expires_at:'2020-01-01'});const a=ok((await redeem(f,'NOCODE','13974445555')).r,429),b=ok((await redeem(f,expired.code,'13974445555')).r,429);assert.deepEqual(a,b);
}));

test('#169 删除示例线索后补建有效的线索与关联方案，并发补建不重复',()=>run(async f=>{
 const {r}=await redeem(f,(await invite(f)).code),out=ok(r,201),cookie=r.cookie.split(';')[0],base='/'+out.slug+'/api',initial=ok(await request(f,base+'/trial/onboarding','GET',undefined,cookie)),tid=f.db.raw.prepare('SELECT id FROM tenants WHERE slug=?').get(out.slug).id;
 f.db.raw.prepare('UPDATE leads SET deleted_at=? WHERE tenant_id=? AND id=?').run(Date.now(),tid,initial.demo_ids.leads);
 const before=f.db.raw.prepare('SELECT version FROM tenant_data_versions WHERE tenant_id=?').get(tid).version;
 const results=await Promise.all([request(f,base+'/trial/demo','POST',{},cookie),request(f,base+'/trial/demo','POST',{},cookie)]);for(const x of results)ok(x);
 const refs=ok(await request(f,base+'/trial/onboarding','GET',undefined,cookie)).demo_ids;assert.notEqual(refs.leads,initial.demo_ids.leads);assert.notEqual(refs.plans,initial.demo_ids.plans);const plan=f.db.raw.prepare('SELECT source_lead_id FROM plans WHERE tenant_id=? AND id=?').get(tid,refs.plans);assert.equal(plan.source_lead_id,refs.leads);assert.equal(f.db.raw.prepare('SELECT version FROM tenant_data_versions WHERE tenant_id=?').get(tid).version,before+1);assert.equal(f.db.raw.prepare("SELECT COUNT(*) n FROM plans WHERE tenant_id=? AND deleted_at IS NULL").get(tid).n,1);
}));


test('#169 批量报告按剩余终身次数部分占用，失败释放后旧批量路径也守卫',()=>run(async f=>{
 const s={...await setup(f,2,'trialbatch'),f},c=await invite(f);f.db.raw.prepare("INSERT INTO trial_profiles(tenant_id,code_id,trial_months,expires_at,fast_budget,deep_budget,created_at) VALUES(?,?,1,'2099-01-01',1,0,?)").run(s.t.id,c.id,Date.now());
 const parent=()=>({id:'air_'+crypto.randomUUID(),hold_id:'hold_'+crypto.randomUUID(),user_id:s.user.id,idem_key:crypto.randomUUID(),request_hash:'test',path:'/api/ai/report/batch-draft',date:'2026-12-10',tier:'fast',deadline_at:Date.now()+45000});
 const p=parent(),reserved=await s.r.growthAiReserve(p,s.students,null,20,Date.now());assert.equal(reserved.ok,true);assert.equal(reserved.records.length,1);assert.equal(reserved.skipped.length,1);await s.r.growthAiAbort(p,reserved.records,'test',Date.now());assert.equal((await s.r.trialProfile()).fast_used,0);
 const legacy=await s.r.aiReserveBatch(parent(),s.students,20,Date.now());assert.equal(legacy.records.length,1);assert.equal(legacy.skipped.length,1);
}));

test('#169 新主管的引导初始版本0可创建，示例草稿可正常打开编辑',()=>run(async f=>{
 const {r}=await redeem(f,(await invite(f)).code),out=ok(r,201),cookie=r.cookie.split(';')[0],base='/'+out.slug+'/api',state=ok(await request(f,base+'/trial/onboarding','GET',undefined,cookie));
 const plan=ok(await request(f,base+'/plans/'+state.demo_ids.plans,'GET',undefined,cookie));ok(await request(f,base+'/content/'+state.demo_ids.content_items,'GET',undefined,cookie));const doc=writeDoc(plan);doc.title='真实沟通方案';ok(await request(f,base+'/plans/'+plan.id,'PUT',{version:plan.version,doc},cookie));ok(await request(f,base+'/trial/demo/clear','POST',{},cookie));assert.notEqual(f.db.raw.prepare('SELECT deleted_at FROM leads WHERE id=?').get(state.demo_ids.leads).deleted_at,null);assert.notEqual(f.db.raw.prepare('SELECT deleted_at FROM plans WHERE id=?').get(plan.id).deleted_at,null);
 const tid=f.db.raw.prepare('SELECT id FROM tenants WHERE slug=?').get(out.slug).id;f.db.raw.prepare('DELETE FROM trial_onboarding WHERE tenant_id=?').run(tid);assert.equal(ok(await request(f,base+'/trial/onboarding','GET',undefined,cookie)).version,0);assert.equal(ok(await request(f,base+'/trial/onboarding','PATCH',{version:0,step:'material'},cookie)).version,1);
}));

test('#169 五张表进入备份，租户状态按登记顺序清理不回减平台用量',()=>run(async f=>{
 const c=await invite(f),{r}=await redeem(f,c.code),out=ok(r,201),tid=f.db.raw.prepare('SELECT id FROM tenants WHERE slug=?').get(out.slug).id;
 await repo(f.env,null).beginBackup('bak_trial169',Date.now(),{});
 for(const table of ['invite_codes','invite_redemptions','trial_profiles','trial_onboarding','trial_demo_refs'])assert.ok(f.db.raw.prepare('SELECT COUNT(*) n FROM backup_snapshot_rows WHERE table_name=?').get(table).n>0,table);
 const {PURGE_TABLES}=await import('../src/server/purge-schema.js'),names=['invite_redemptions','trial_profiles','trial_onboarding','trial_demo_refs'];
 for(const table of PURGE_TABLES.filter(x=>names.includes(x)))f.db.raw.prepare('DELETE FROM '+table+' WHERE tenant_id=?').run(tid);
 assert.equal((await repo(f.env,null).trialInvite(c.id)).used_count,1);assert.equal(f.db.raw.prepare('PRAGMA foreign_key_check').all().length,0);
}));

test('#169 owner独占控制台、租户引导仅主管、跨租户会话不可读取',()=>run(async f=>{
 const c=await invite(f),{r}=await redeem(f,c.code),out=ok(r,201),cookie=r.cookie.split(';')[0],base='/'+out.slug+'/api',tid=f.db.raw.prepare('SELECT id FROM tenants WHERE slug=?').get(out.slug).id;
 const listing=ok(await ops(f,'trial-invites/'+c.id+'/tenants'));assert.equal(listing.items.length,1);assert.equal(listing.items[0].phone_last4,'1111');assert.ok(!JSON.stringify(listing).includes('13970001111'));
 const other={...await setup(f,0,'trialother'),f};ok(await request(f,base+'/trial/onboarding','GET',undefined,'channel_session='+other.token),404);
 assert.deepEqual(ok(await request(f,'/'+other.t.slug+'/api/trial/onboarding','GET',undefined,'channel_session='+other.token)),{is_trial:false});
 f.db.raw.prepare('UPDATE users SET roles=? WHERE tenant_id=?').run('["academic"]',tid);const academic=b64(bytes(32)),scoped=repo(f.env,tid),user=f.db.raw.prepare('SELECT * FROM users WHERE tenant_id=?').get(tid);await scoped.createSession(await sha(academic),user,{ip:'test',ua:'trial'});const academicCookie='channel_session='+academic;ok(await request(f,base+'/trial/onboarding','GET',undefined,academicCookie),403);ok(await request(f,base+'/trial/demo/clear','POST',{},academicCookie),403);
 f.db.raw.prepare("UPDATE platform_admins SET role='consultant'").run();ok(await ops(f,'trial-invites'),403);ok(await ops(f,'trial-invites','POST',{}),403);
}));

const ledgerTables=['students','lessons','lesson_participants','packages','package_transactions','student_payments','teacher_payments'];
function zeroLedger(f,tid){for(const table of ledgerTables)assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM '+table+' WHERE tenant_id=?').get(tid).n,0,table);}
async function demoSchool(f,subject='music_interest',phone,org_name){const {r}=await redeem(f,(await invite(f)).code,phone,{subject,...org_name?{org_name}:{}}),out=ok(r,201),tid=f.db.raw.prepare('SELECT id FROM tenants WHERE slug=?').get(out.slug).id,cookie=r.cookie.split(';')[0],base='/'+out.slug+'/api';return{tid,cookie,base,state:ok(await request(f,base+'/trial/onboarding','GET',undefined,cookie))};}
const demoRow=(f,table,s,id)=>f.db.raw.prepare('SELECT * FROM '+table+' WHERE tenant_id=? AND id=?').get(s.tid,id);

test('#181 四学科成品方案可保存、九宫格与海报元信息读回，跨年周六日期与零账本',t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-26T02:00:00Z')});
 return run(async f=>{
  let index=0;for(const [subject,total] of Object.entries({music_interest:8320,music_exam:8520,art_interest:3840,art_exam:6120})){
   const s=await demoSchool(f,subject,'1397000200'+index++,index===1?'第一艺术13912345678':undefined),ids=s.state.demo_ids;assert.deepEqual(Object.keys(ids).sort(),['content_items','content_poster','leads','plans']);assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM trial_demo_refs WHERE tenant_id=?').get(s.tid).n,4);
   const lead=demoRow(f,'leads',s,ids.leads);assert.equal(lead.name,'林晓桐（示例）');assert.equal(lead.source,'trial_demo');assert.equal(lead.stage,'new');assert.equal(lead.phone_enc,null);assert.equal(lead.parent_phone_enc,null);assert.equal(lead.phone_last4,'');assert.equal(lead.next_followup,'2026-12-27');assert.equal(lead.trial_at,'2027-01-02T10:00+08:00');assert.equal(lead.note.split('\n').filter(x=>/^12-26 回访：.+/.test(x)).length,2);assert.equal(lead.grade,subject.endsWith('_exam')?'高二':'小学三年级');
   const plan=ok(await request(f,s.base+'/plans/'+ids.plans,'GET',undefined,s.cookie));assert.equal(plan.student_id,null);assert.equal(plan.source_lead_id,ids.leads);assert.equal(plan.style.show_unit_price,true);assert.equal(plan.computed.total.amount,total);assert.equal(plan.modules.path.stages.length,3);assert.equal(plan.modules.path.stages[0].start_month,'2026-12');for(let j=1;j<3;j++){const [y,m]=plan.modules.path.stages[j-1].end_month.split('-').map(Number);assert.equal(plan.modules.path.stages[j].start_month,new Date(Date.UTC(y,m,1)).toISOString().slice(0,7));}assert.ok(plan.modules.path.stages.every(x=>x.end_month>=x.start_month&&x.teaching_weeks===null&&x.stage_type_id===null&&!x.key.startsWith('tmp_')));assert.ok(plan.modules.courses.lines.length>=2);assert.ok(plan.modules.courses.lines.every(x=>x.pricing_source==='manual'&&x.course_id===null&&!x.price_tbd&&!x.line_id.startsWith('tmp_')));assert.equal(plan.modules.timeline.items.length,1);assert.equal(plan.modules.goals.groups[0].items.length,2);assert.equal(plan.modules.teachers.groups[0].members[0].proposed,true);assert.equal(plan.modules.teachers.groups[0].members[0].teacher_id,null);assert.deepEqual(plan.modules.photos.pages,[]);assert.equal(plan.modules.basic.student_name,lead.name);assert.equal(plan.modules.basic.direction,lead.direction);assert.ok(plan.modules.basic.cover_subtitle);
   const saved=ok(await request(f,s.base+'/plans/'+ids.plans,'PUT',{version:plan.version,doc:writeDoc(plan)},s.cookie));assert.equal(saved.computed.total.amount,total);
   const moments=ok(await request(f,s.base+'/content/'+ids.content_items,'GET',undefined,s.cookie)),poster=ok(await request(f,s.base+'/content/'+ids.content_poster,'GET',undefined,s.cookie));assert.equal(moments.type,'moments');assert.equal(poster.type,'poster');assert.equal(moments.status,'draft');assert.equal(poster.status,'draft');assert.equal(moments.style.pack_id,'stp_content_coral');assert.equal(poster.style.pack_id,'stp_content_salon');assert.equal(moments.title,'新学期体验课 · 九宫格（示例）');assert.equal(poster.title,'春季体验课 · 海报（示例）');assert.equal(moments.article.moments_cards.length,9);assert.ok(moments.article.moments_cards.every(x=>x.image_id===null&&x.pan_y===50&&x.fit==='cover'));assert.deepEqual(poster.article.footer,{qr:true,address:true,logo:true});assert.equal(poster.article.theme,'stp_content_salon');assert.ok(poster.article.column&&poster.article.event_time);assert.ok(moments.blocks.some(x=>x.type==='paragraph')&&moments.blocks.some(x=>x.type==='list'));assert.deepEqual(poster.blocks.map(x=>x.type),['quote','list','paragraph']);
   for(const content of [moments,poster]){const row=demoRow(f,'content_items',s,content.id);assert.notEqual(row.article_json,'null');assert.deepEqual(JSON.parse(row.article_json),content.article);assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM content_revisions WHERE tenant_id=? AND content_id=?').get(s.tid,content.id).n,1);ok(await request(f,s.base+'/content/'+content.id,'PUT',{...content,title:content.title+' 已体验'},s.cookie));}
   const text=JSON.stringify({lead:[lead.name,lead.direction,lead.note],plan:[plan.title,plan.modules.basic,plan.modules.assessment.text,plan.modules.strategy.text],content:[moments.article,moments.blocks,poster.article,poster.blocks]});assert.doesNotMatch(text,/包过|保录|100%\s*合格|第一|最好|1[3-9]\d{9}/);
   zeroLedger(f,s.tid);const clear=ok(await request(f,s.base+'/trial/demo/clear','POST',{},s.cookie));assert.deepEqual(clear.kept,[]);for(const [key,table] of [['leads','leads'],['plans','plans'],['content_items','content_items'],['content_poster','content_items']])assert.ok(demoRow(f,table,s,ids[key]).deleted_at);zeroLedger(f,s.tid);
  }
 });
});

test('#181 旧空壳同ID升级与并发幂等，已有朋友圈不覆盖，缺失海报键省略',()=>run(async f=>{
 const s=await demoSchool(f),ids=s.state.demo_ids,row=demoRow(f,'plans',s,ids.plans),old=JSON.parse(row.doc_json);old.title='旧版空壳';old.modules.path.stages=[];old.modules.courses.lines=[];old.modules.courses.groups=[];old.modules.timeline.items=[];old.modules.teachers.groups=[];old.modules.goals.groups=[];
 f.db.raw.prepare('UPDATE plans SET title=?,doc_json=? WHERE tenant_id=? AND id=?').run(old.title,JSON.stringify(old),s.tid,ids.plans);const legacyContext='ctx_legacy_seed';f.db.raw.prepare('INSERT INTO plan_contexts(tenant_id,id,plan_id,doc_json,created_at) VALUES(?,?,?,?,?)').run(s.tid,legacyContext,row.id,'{"student":{"name":"旧名字"}}',Date.now());f.db.raw.prepare('UPDATE plans SET context_id=? WHERE tenant_id=? AND id=?').run(legacyContext,s.tid,row.id);f.db.raw.prepare('UPDATE content_items SET deleted_at=? WHERE tenant_id=? AND id=?').run(Date.now(),s.tid,ids.content_poster);
 const before=demoRow(f,'content_items',s,ids.content_items),state=ok(await request(f,s.base+'/trial/onboarding','GET',undefined,s.cookie));assert.ok(!Object.hasOwn(state.demo_ids,'content_poster'));const version=f.db.raw.prepare('SELECT version FROM tenant_data_versions WHERE tenant_id=?').get(s.tid).version;
 const results=await Promise.all([request(f,s.base+'/trial/demo','POST',{},s.cookie),request(f,s.base+'/trial/demo','POST',{},s.cookie)]);for(const r of results)ok(r);assert.deepEqual(results[0].body.demo_ids,results[1].body.demo_ids);const next=results[0].body.demo_ids;assert.equal(next.plans,ids.plans);assert.equal(next.leads,ids.leads);assert.equal(next.content_items,ids.content_items);assert.notEqual(next.content_poster,ids.content_poster);
 const upgraded=demoRow(f,'plans',s,ids.plans);assert.equal(upgraded.version,2);assert.notEqual(upgraded.context_id,legacyContext);assert.equal(JSON.parse(f.db.raw.prepare('SELECT doc_json FROM plan_contexts WHERE tenant_id=? AND id=?').get(s.tid,legacyContext).doc_json).student.name,'旧名字');assert.equal(JSON.parse(upgraded.doc_json).modules.path.stages.length,3);assert.ok(JSON.parse(upgraded.doc_json).computed.total.amount>0);assert.equal(JSON.parse(f.db.raw.prepare('SELECT doc_json FROM plan_contexts WHERE tenant_id=? AND id=?').get(s.tid,upgraded.context_id).doc_json).student.name,'林晓桐（示例）');assert.equal(f.db.raw.prepare("SELECT COUNT(*) n FROM plan_revisions WHERE tenant_id=? AND plan_id=? AND action='trial_demo'").get(s.tid,ids.plans).n,2);assert.deepEqual(demoRow(f,'content_items',s,ids.content_items),before);assert.equal(f.db.raw.prepare('SELECT version FROM tenant_data_versions WHERE tenant_id=?').get(s.tid).version,version+1);assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM trial_demo_refs WHERE tenant_id=?').get(s.tid).n,4);
 const plan=ok(await request(f,s.base+'/plans/'+ids.plans,'GET',undefined,s.cookie));ok(await request(f,s.base+'/plans/'+ids.plans,'PUT',{version:plan.version,doc:writeDoc(plan)},s.cookie));const frozen=demoRow(f,'plans',s,ids.plans);ok(await request(f,s.base+'/trial/demo','POST',{},s.cookie));assert.deepEqual(demoRow(f,'plans',s,ids.plans),frozen);zeroLedger(f,s.tid);
}));

test('#181 已修改或已有阶段的方案不覆盖，海报补建只操作登记的本机构记录',()=>run(async f=>{
 const s=await demoSchool(f),ids=s.state.demo_ids;for(const edited of [false,true]){
  const row=demoRow(f,'plans',s,ids.plans),doc=JSON.parse(row.doc_json);if(edited)doc.modules.path.stages=[];
  f.db.raw.prepare('UPDATE plans SET doc_json=?,version=? WHERE tenant_id=? AND id=?').run(JSON.stringify(doc),edited?2:1,s.tid,ids.plans);f.db.raw.prepare('UPDATE content_items SET deleted_at=? WHERE tenant_id=? AND type=?').run(Date.now(),s.tid,'poster');const before=demoRow(f,'plans',s,ids.plans);ok(await request(f,s.base+'/trial/demo','POST',{},s.cookie));assert.deepEqual(demoRow(f,'plans',s,ids.plans),before);
 }assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM content_items WHERE tenant_id=? AND type=? AND deleted_at IS NULL').get(s.tid,'poster').n,1);zeroLedger(f,s.tid);
}));

test('#181 精准清空矩阵：真实来源/电话/转学员/已发/任意分享/就绪复制发布保留并报告kept',async()=>{
 for(const kind of ['source','phone','parent_phone','enrolled','student_plan','sent','shared','ready','copied','published','unregistered_plan'])await run(async f=>{
  const s=await demoSchool(f),ids=s.state.demo_ids,lead=demoRow(f,'leads',s,ids.leads),plan=demoRow(f,'plans',s,ids.plans);zeroLedger(f,s.tid);
  if(kind==='source')f.db.raw.prepare("UPDATE leads SET source='真实来访' WHERE tenant_id=? AND id=?").run(s.tid,lead.id);
  if(kind==='phone'||kind==='parent_phone')f.db.raw.prepare('UPDATE leads SET '+(kind==='phone'?'phone_enc':'parent_phone_enc')+'=? WHERE tenant_id=? AND id=?').run('fixture-phone-cipher',s.tid,lead.id);
  if(kind==='enrolled'||kind==='student_plan'){const student=ok(await request(f,s.base+'/data/students','POST',{name:'真实学员'},s.cookie));f.db.raw.prepare('UPDATE '+(kind==='enrolled'?'leads':'plans')+' SET student_id=? WHERE tenant_id=? AND id=?').run(student.id,s.tid,kind==='enrolled'?lead.id:plan.id);}
  if(kind==='sent')f.db.raw.prepare("UPDATE plans SET status='sent' WHERE tenant_id=? AND id=?").run(s.tid,plan.id);
  if(kind==='shared')f.db.raw.prepare('INSERT INTO share_links(tenant_id,id,plan_id,revision_id,token_hash,expires_at,revoked_at,created_at,created_by) VALUES(?,?,?,?,?,?,?,?,?)').run(s.tid,'share_demo',plan.id,plan.current_revision_id,crypto.randomUUID(),1,1,Date.now(),plan.created_by);
  if(['ready','copied','published'].includes(kind))f.db.raw.prepare('UPDATE content_items SET status=? WHERE tenant_id=? AND id=?').run(kind,s.tid,ids.content_poster);
  if(kind==='unregistered_plan'){ok(await request(f,s.base+'/plans/'+plan.id+'/duplicate','POST',{version:plan.version,revision_id:plan.current_revision_id},s.cookie),201);}
  const keepParents=!['ready','copied','published'].includes(kind),out=ok(await request(f,s.base+'/trial/demo/clear','POST',{},s.cookie)),kept=out.kept.map(x=>x.entity+':'+x.id).sort();
  const expected=keepParents?['leads:'+lead.id,'plans:'+plan.id]:['content_items:'+ids.content_poster];assert.deepEqual(kept,expected.sort(),kind);assert.equal(demoRow(f,'leads',s,lead.id).deleted_at===null,keepParents,kind);assert.equal(demoRow(f,'plans',s,plan.id).deleted_at===null,keepParents,kind);assert.ok(demoRow(f,'content_items',s,ids.content_items).deleted_at);assert.equal(demoRow(f,'content_items',s,ids.content_poster).deleted_at===null,!keepParents,kind);assert.deepEqual(out.demo_ids,{});assert.equal(out.has_demo,false);assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM trial_demo_refs WHERE tenant_id=?').get(s.tid).n,0);for(const table of ledgerTables.filter(x=>x!=='students'))assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM '+table+' WHERE tenant_id=?').get(s.tid).n,0,table);
 });
});
