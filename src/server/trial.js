import {repo} from './repo.js';
import {subjectPacks} from './subject-packs.js';
import {modules} from './permissions.js';
import {validatePassword,newPassword,digestPassword,phoneIndex,platformPhoneIndex,encrypt} from './crypto.js';
import {sessionCookie} from './auth.js';
import {body,json,fail,HttpError,string,integer,version,randomId,now,sha,b64,bytes,clientInfo,turnstileMode,equal} from './core.js';
import {blankV2} from './plan-v2-convert.js';
import {computeV2} from './plan-v2-math.js';
import {prepareContent} from './content-document.js';
const subjects=['music_interest','music_exam','art_interest','art_exam'];
const fields={trial_months:[1,1,3],use_limit:[100,1,5000],fast_budget:[30,1,100],deep_budget:[8,0,20],fast_daily:[10,1,20],deep_daily:[3,0,5],staff_seat_limit:[5,1,20],student_seat_limit:[50,0,200]};
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const day=at=>new Date(at+8*3600000).toISOString().slice(0,10);
export function trialExpiry(today,months){const [y,m,d]=today.split('-').map(Number),end=new Date(Date.UTC(y,m-1+months+1,0)),target=new Date(Date.UTC(y,m-1+months,Math.min(d,end.getUTCDate())));return target.toISOString().slice(0,10);}
function unavailable(){fail(429,'暂时无法开通，请核对邀请码或稍后再试','trial_unavailable');}
const conflict=latest=>{const e=new HttpError(409,'记录已修改，请刷新','version_conflict');e.details={latest};throw e;};
const coded=(req,env,fn)=>fn().catch(e=>{if(!e.status)throw e;env.__identityContract=false;return json({error:e.message,code:e.code,...e.details?{details:e.details}:{}},e.status);});
function inviteInput(d,old){const out={};for(const [k,[value,min,max]] of Object.entries(fields))out[k]=integer(d[k]??old?.[k]??value,k,min,max);out.note=string(d.note??old?.note??'','备注',200,0);const today=day(now());out.code_expires_at=d.code_expires_at??old?.code_expires_at??day(now()+30*86400000);if(typeof out.code_expires_at!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(out.code_expires_at)||!Number.isFinite(Date.parse(out.code_expires_at))||day(Date.parse(out.code_expires_at))!==out.code_expires_at||out.code_expires_at>day(now()+366*86400000))fail(422,'邀请码到期日不正确','validation_failed');if(d.enabled!==undefined&&![true,false,0,1].includes(d.enabled))fail(422,'启停状态不正确','validation_failed');out.enabled=Number(d.enabled??old?.enabled??1);let code=old?.code??d.code;if(!code)code=Array.from(bytes(8),x=>alphabet[x%alphabet.length]).join('');if(typeof code!=='string'||!/^[A-Z0-9]{4,16}$/i.test(code))fail(422,'邀请码为4–16位字母数字','validation_failed');out.code=code.toUpperCase();return out;}
const inviteDto=(row,env)=>({...row,url:'https://'+env.TENANT_HOST+'/trial?code='+encodeURIComponent(row.code)});
export async function trialOps(req,env,url,admin){
 const m=/^\/api\/ops\/trial-invites(?:\/([^/]+)(?:\/(tenants))?)?$/.exec(url.pathname);if(!m)return undefined;
 const p=repo(env,null),offset=integer(Number(url.searchParams.get('offset')||0),'offset',0,1000000);
 if(req.method==='GET'){if(m[2]){if(!await p.trialInvite(m[1]))fail(404,'不存在','not_found');return json(await p.trialInviteTenants(m[1],offset));}if(m[1])fail(404,'不存在','not_found');const out=await p.trialInviteList(offset);return json({...out,items:out.items.map(x=>inviteDto(x,env))});}
 if((req.method==='POST'&&!m[1])||(req.method==='PATCH'&&m[1]&&!m[2])){const d=await body(req),old=m[1]?await p.trialInvite(m[1]):null;if(m[1]&&!old)fail(404,'不存在','not_found');if(old&&version(d.version)!==old.version)conflict(inviteDto(old,env));const next={...inviteInput(d,old),id:old?.id||randomId('ivc')};try{await p.trialInviteSave(next,old,admin);}catch(e){if(/expected=actual/.test(String(e)))conflict(inviteDto(await p.trialInvite(next.id),env));if(/UNIQUE/.test(String(e)))fail(409,'邀请码已存在','duplicate');throw e;}return json(inviteDto(await p.trialInvite(next.id),env),old?200:201);}
 fail(404,'不存在','not_found');
}
export async function trialDemoPayload(r,tenant,subject,leadId=null){
 const lead={id:leadId||randomId('lead'),name:'体验学员（示例）'},planId=randomId('plan'),contentId=randomId('cnt'),contextId=randomId('ctx'),revisionId=randomId('prv');
 const pack=await r.planStyle(null,null),article=await r.planStyle('stp_article',null);if(!pack||!article)fail(503,'示例风格暂不可用','configuration_missing');
 const style={pack_id:pack.id,pack_version:pack.version,text_mode:'auto',text_mode_resolved:null,cover_image_id:null,focal_point:{x:.5,y:.5},show_unit_price:false,show_latin_eyebrow:false,show_consultant:true};
 const doc=blankV2({subject,title:'体验学习方案（示例）',source_lead_id:lead.id,style,date:day(now())});doc.modules.basic.student_name=lead.name;doc.modules.assessment.text='这是示例，请结合真实沟通情况编辑。';doc.applied_suggestion_ids=[];doc.computed=computeV2(doc);
 const context={student:{id:null,name:lead.name,nickname:'体验同学',grade:'',direction:'',birth_year:null,parent_consent_media:false},brand:{name:tenant.name,logo:null,primary_color:tenant.theme_color||'#2b4c7e',qr_image_id:null},profile:{introduction:'',features:[],address:'',class_hours:'',contact_phone:'',selling_points:[]},teachers:[],consultant:null};
 const content=prepareContent({type:'moments',subject,title:'招生体验文案（示例）',brief:'介绍本机构课程特色',blocks:[{type:'paragraph',text:'欢迎一起体验学习的乐趣。此内容为示例，请编辑后使用。'}]},null,{pack_id:article.id,pack_version:article.version});content.trial_demo=true;
 return {lead,plan:{id:planId,contextId,revisionId,doc,context,manifest:JSON.parse(pack.manifest_json)},content:{id:contentId,doc:content,manifest:JSON.parse(article.manifest_json)}};
}
async function signTrial(req,env,redemption,status,password){
 const r=repo(env,redemption.tenant_id),t=await r.tenant(),u=await r.user(redemption.user_id);if(!t||t.deleted_at||t.status!=='active'||Date.parse(t.expires_at+'T23:59:59+08:00')<=now()||!u||!u.active||u.deleted_at||u.platform_phone_hmac!==redemption.phone_hmac_platform)unavailable();
 if(!equal(await digestPassword(env,password,u.salt),u.digest))unavailable();
 const token=b64(bytes(32));await r.createSession(await sha(token),u,clientInfo(req),t.version);return json({slug:t.slug,api_base:'/'+t.slug+'/api',next:'/'+t.slug+'/app/'},status,{'Set-Cookie':sessionCookie(token,'/'+t.slug+'/')});
}
export async function trialPublic(req,env,url){
 if(!['/api/trial/preview','/api/trial/redeem'].includes(url.pathname))return undefined;
 return coded(req,env,async()=>{
 const p=repo(env,null),info=clientInfo(req),key='trial-fail-ip:'+info.ip;
 if(url.pathname.endsWith('/preview')&&req.method==='GET'){const value=url.searchParams.get('code')||'',row=/^[a-z0-9]{4,16}$/i.test(value)?await p.trialInviteCode(value):null;return json(row&&row.enabled&&row.code_expires_at>=day(now())&&row.used_count<row.use_limit?{ok:true,trial_months:row.trial_months,note:row.note,subjects:subjects.map(key=>({key,name:subjectPacks[key].name}))}:{ok:false});}
 if(!url.pathname.endsWith('/redeem')||req.method!=='POST')fail(404,'不存在','not_found');
 if(await p.limit(key,900000,10,1800000,false))unavailable();
 let countFail=false;
 try{
 const d=await body(req);let name,org,phone,idem;
 try{name=string(d.name,'姓名',100,1);org=string(d.org_name,'机构名称',100,1);phone=string(d.phone,'手机号',30,1);idem=string(d.idem_key,'幂等键',200,16);if(!name.trim()||!org.trim()||!idem.trim()||!/^1[3-9]\d{9}$/.test(phone)||!subjects.includes(d.subject))throw Error('format');validatePassword(d.password,phone);if(d.theme_color!==undefined&&!/^#[0-9a-f]{6}$/i.test(d.theme_color))throw Error('color');}catch{fail(422,'请检查注册资料与密码格式','validation_failed');}
 const hash=await sha(idem),phoneHash=await platformPhoneIndex(env,phone),replay=await p.trialReplay(hash);
 if(replay){countFail=true;if(replay.phone_hmac_platform!==phoneHash)unavailable();return await signTrial(req,env,replay,200,d.password);}
 countFail=true;
 if(turnstileMode(env)!=='off'){let passed=false;try{const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:String(d.turnstile||'').slice(0,4096),remoteip:info.ip}),signal:AbortSignal.timeout(10000)}),out=await response.json();passed=out.success===true&&out.action==='trial'&&out.hostname===env.TENANT_HOST;}catch{}if(!passed)fail(400,'请完成人机验证','turnstile_failed');}
 const code=typeof d.code==='string'&&/^[a-z0-9]{4,16}$/i.test(d.code)?await p.trialInviteCode(d.code):null;if(!code||!code.enabled||code.code_expires_at<day(now())||code.used_count>=code.use_limit)unavailable();
 countFail=false;
 if(await p.limit('trial-ok-ip:'+info.ip,3600000,201,3600000))unavailable();
 const id=randomId('ten'),userId=randomId('usr');let slug;for(let i=0;i<5;i++){slug='s'+Array.from(bytes(8),x=>'abcdefghijklmnopqrstuvwxyz0123456789'[x%36]).join('');if(!await p.slugTaken(slug))break;if(i===4)unavailable();}
 const expires=trialExpiry(day(now()),code.trial_months),tenant={id,slug,name:org,type:{music_interest:'音乐培训',music_exam:'音乐艺考',art_exam:'美术艺考',art_interest:'其他'}[d.subject],theme_color:d.theme_color||'#2b4c7e',expires_at:expires},user={id:userId,name,phone_hmac:await phoneIndex(env,id,phone),phone_enc:await encrypt(env,phone,id+':phone'),phone_last4:phone.slice(-4),platform_phone_hmac:phoneHash,...await newPassword(env,d.password)},demo=await trialDemoPayload(repo(env,id),tenant,d.subject);
 try{await p.trialRedeem(code,tenant,user,{idem_hash:hash,phone_hmac_platform:phoneHash,ip:info.ip},d.subject,modules,demo);}catch(e){if(!/expected=actual|UNIQUE/.test(String(e)))throw e;const saved=await p.trialReplay(hash);if(saved&&saved.phone_hmac_platform===phoneHash)return await signTrial(req,env,saved,200,d.password);unavailable();}
 return await signTrial(req,env,{tenant_id:id,user_id:userId,phone_hmac_platform:phoneHash},201,d.password);
 }catch(e){if(countFail&&e.status&&e.status<500)await p.limit(key,900000,10,1800000);throw e;}
 });
}
export async function trialTenant(req,env,resolved,user,url){
 const path=resolved.relative;if(!/^\/api\/trial\/(onboarding|demo(?:\/clear)?)$/.test(path))return undefined;
 if(!user.roles.includes('supervisor'))fail(403,'没有权限','forbidden');const r=repo(env,resolved.tenant.id),profile=await r.trialProfile();if(!profile){if(req.method==='GET'&&path.endsWith('/onboarding'))return json({is_trial:false});fail(404,'不存在','not_found');}
 const dto=async()=>{const row=await r.trialOnboarding(user.id),refs=await r.trialDemoRefs();return {is_trial:true,expires_at:profile.expires_at,days_left:Math.max(0,Math.ceil((Date.parse(profile.expires_at+'T23:59:59+08:00')-now())/86400000)),step:row?.step||'brand',steps:row?JSON.parse(row.steps_json):{},skipped:!!row?.skipped,completed_at:row?.completed_at??null,version:row?.version||0,has_demo:refs.length>0,demo_ids:Object.fromEntries(refs.map(x=>[x.entity,x.entity_id]))};};
 if(path.endsWith('/onboarding')){if(req.method==='GET')return json(await dto());if(req.method==='PATCH'){const d=await body(req),old=await r.trialOnboarding(user.id);if(integer(d.version,'版本',0,2147483647)!==(old?.version||0))conflict(await dto());const step=d.step??old?.step??'brand',steps=d.steps??(old?JSON.parse(old.steps_json):{});if(!['brand','enrol','material','done'].includes(step)||!steps||typeof steps!=='object'||Array.isArray(steps)||Object.keys(steps).some(k=>!['brand','enrol','material'].includes(k)||typeof steps[k]!=='boolean')||d.skipped!==undefined&&typeof d.skipped!=='boolean'||d.completed_at!==undefined&&d.completed_at!==null&&(!Number.isSafeInteger(d.completed_at)||d.completed_at<0||d.completed_at>now()))fail(422,'引导进度格式不正确','validation_failed');try{await r.trialOnboardingSave(user.id,old,{step,steps,skipped:d.skipped??!!old?.skipped,completed_at:d.completed_at===undefined?(step==='done'?now():old?.completed_at??null):d.completed_at});}catch(e){if(/expected=actual|UNIQUE/.test(String(e)))conflict(await dto());throw e;}return json(await dto());}}
 if(req.method==='POST'&&path.endsWith('/clear')){await body(req);await r.trialDemoClear();return json({demo_ids:{},has_demo:false});}
 if(req.method==='POST'&&path.endsWith('/demo')){await body(req);for(let i=0;i<3;i++){const refs=await r.trialDemoRefs();if(refs.length===3)return json({demo_ids:Object.fromEntries(refs.map(x=>[x.entity,x.entity_id]))});const subject=await r.trialSubject(),demo=await trialDemoPayload(r,resolved.tenant,subject,refs.find(x=>x.entity==='leads')?.entity_id);try{await r.trialDemoEnsure(user,refs,demo);return json({demo_ids:Object.fromEntries((await r.trialDemoRefs()).map(x=>[x.entity,x.entity_id]))});}catch(e){if(!/expected=actual|UNIQUE/.test(String(e)))throw e;}}fail(409,'示例正在创建，请重试','version_conflict');}
 fail(404,'不存在','not_found');
}
