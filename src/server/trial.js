import {repo} from './repo.js';
import {subjectPacks} from './subject-packs.js';
import {modules} from './permissions.js';
import {validatePassword,newPassword,digestPassword,phoneIndex,platformPhoneIndex,encrypt} from './crypto.js';
import {sessionCookie} from './auth.js';
import {body,json,fail,HttpError,string,integer,version,randomId,now,sha,b64,bytes,clientInfo,turnstileMode,equal} from './core.js';
import {blankV2} from './plan-v2-convert.js';
import {computeV2} from './plan-v2-math.js';
import {prepareV2} from './plan-v2-document.js';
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
export async function trialDemoPayload(r,tenant,subject,leadId=null,consultantId=null){
 const at=now(),today=day(at),exam=subject.endsWith('_exam'),music=subject.startsWith('music'),planId=randomId('plan');
 const specs={
  music_interest:{direction:'钢琴一对一',title:'钢琴兴趣路径',stages:['体验与适应','常规学习','考级冲刺'],months:[1,4,2],courses:[['钢琴一对一45分钟',200,32],['乐理与视唱练耳',120,16]],assessment:'已具备对音乐的兴趣，需要观察节奏与手指协调。建议从熟悉的小曲与听唱练习建立学习习惯。此为示例，可按真实沟通修改。',strategy:'每周安排主课与乐理练习，先建立稳定节奏，再逐步丰富表达。通过课堂回顾与小型演奏记录进展，按实际学习情况调整。此为示例，可按真实沟通修改。'},
  music_exam:{direction:'声乐主项',title:'音乐艺考路径',stages:['专业测评与基础','常规提升','统考冲刺'],months:[2,4,3],courses:[['声乐主项',200,24],['乐理',120,16],['暑期集训',1800,1]],assessment:'需要结合音域、听辨与作品表现了解当前基础。文化课与专业练习时间应统筹安排。此为示例，可按真实沟通修改。',strategy:'主项训练与乐理听辨同步推进，每月回顾练习记录。通过模拟展示检查作品完整度，阶段目标随学习表现调整。此为示例，可按真实沟通修改。'},
  art_interest:{direction:'创意美术',title:'创意美术路径',stages:['体验与适应','常规学习','假期特训'],months:[1,4,2],courses:[['少儿创意美术',120,16],['素描基础',120,16]],assessment:'愿意观察生活并尝试用画面表达，需要建立材料使用与造型习惯。以兴趣体验和作品交流了解学习偏好。此为示例，可按真实沟通修改。',strategy:'从观察、构图和色彩体验逐步过渡到主题创作。保留练习与作品过程，鼓励描述自己的创作想法。此为示例，可按真实沟通修改。'},
  art_exam:{direction:'素描色彩速写',title:'美术艺考路径',stages:['周末基础','统考冲刺','校考集训'],months:[4,3,2],courses:[['素描（石膏 / 头像 / 静物）',120,20],['色彩（静物 / 风景）',120,16],['暑期集训',1800,1]],assessment:'需要通过观察练习了解结构、色彩与速写基础。结合学习时间安排专业训练与文化课复习。此为示例，可按真实沟通修改。',strategy:'素描、色彩与速写交替练习，定期回看作品过程。通过限时练习与讲评逐步建立完整画面的能力。此为示例，可按真实沟通修改。'}
 },spec=specs[subject];
 const weekday=new Date(today+'T00:00:00Z').getUTCDay(),saturday=day(Date.parse(today+'T00:00:00+08:00')+((6-weekday+7)%7||7)*86400000);
 const lead={id:leadId||randomId('lead'),name:'林晓桐（示例）',grade:exam?'高二':'小学三年级',direction:spec.direction,next_followup:day(at+86400000),trial_at:saturday+'T10:00+08:00',note:today.slice(5)+' 回访：希望了解'+spec.direction+'的学习安排，关心频率和总价\n'+today.slice(5)+' 回访：已邀请家长查看示例方案，体验后再沟通学习目标'};
 const [pack,coral,salon]=await Promise.all([r.planStyle(null,null),r.planStyle('stp_content_coral',null),r.planStyle('stp_content_salon',null)]);if(!pack||!coral||!salon)fail(503,'示例风格暂不可用','configuration_missing');
 const style={pack_id:pack.id,pack_version:pack.version,text_mode:'auto',text_mode_resolved:null,cover_image_id:null,focal_point:{x:.5,y:.5},show_unit_price:true,show_latin_eyebrow:false,show_consultant:true};
 const input=blankV2({subject,title:lead.name+' · '+spec.title,source_lead_id:lead.id,style,date:today}),id=(kind,i=0)=>kind+'_demo_'+planId.slice(5)+'_'+i;
 const month=offset=>{const [y,m]=today.slice(0,7).split('-').map(Number);return new Date(Date.UTC(y,m-1+offset,1)).toISOString().slice(0,7);};
 Object.assign(input.modules.basic,{student_name:lead.name,grade:lead.grade,direction:lead.direction,cover_subtitle:'三阶段学习与费用参考 · 可按实际情况调整'});input.meta.consultant_id=consultantId;
 input.modules.assessment.text=spec.assessment;input.modules.strategy.text=spec.strategy;
 input.modules.path.stages=spec.stages.map((name,i)=>({key:id('stk',i),name,stage_type_id:null,start_month:month(spec.months.slice(0,i).reduce((n,x)=>n+x,0)),end_month:month(spec.months.slice(0,i+1).reduce((n,x)=>n+x,0)-1),teaching_weeks:null,weeks_note:'',goals:[['熟悉课程并建立练习习惯','巩固基础并记录进展','整理作品并回顾学习目标'][i]],nodes:[]}));
 input.modules.courses.groups=[{id:id('grp'),stage_key:input.modules.path.stages[0].key,name:'示例课程安排'}];
 input.modules.courses.lines=spec.courses.map(([name,price,qty],i)=>({line_id:id('ln',i),stage_key:input.modules.path.stages[0].key,group_id:id('grp'),pricing_source:'manual',course_id:null,name,billing_mode:price===1800?'per_term':'per_unit',qty:price===1800?{terms:qty}:{units:qty},manual_unit_price:price,price_tbd:false,minutes:price===1800?null:45,note:'示例报价，请按实际沟通调整'}));
 input.modules.timeline.items=[{id:id('nd'),date:month(spec.months.reduce((n,x)=>n+x,0)-1)+'-15',name:exam?'阶段专业展示':'学习成果分享',type:exam?'art_exam':'performance',note:'结合学习情况回顾阶段目标',source_key:null}];
 input.modules.goals.groups=[{id:id('gg'),title:'阶段学习目标',items:['建立稳定练习习惯','完成一份学习成果展示'].map((name,i)=>({id:id('goal',i),name,name_en:'',tier:'阶段',note:'按真实学习表现调整'}))}];
 input.modules.teachers.groups=[{id:id('tgrp'),role:'示例指导',members:[{id:id('tm'),teacher_id:null,name:'示例导师',title:music?(exam?'声乐教师':'钢琴教师'):'美术教师',introduction:'此为示例师资说明，实际安排以机构沟通为准。',photo_image_id:null,proposed:true}]}];
 const {doc}=prepareV2(input,input,{courses:[],stages:[],teachers:[]},[],[],style);doc.computed=computeV2(doc);
 const context={student:{id:null,name:lead.name,nickname:'体验同学',grade:lead.grade,direction:lead.direction,birth_year:null,parent_consent_media:false},brand:{name:tenant.name,logo:null,primary_color:tenant.theme_color||'#2b4c7e',qr_image_id:null},profile:{introduction:'',features:[],address:'',class_hours:'',contact_phone:'',selling_points:[]},teachers:[],consultant:null};
 const templates=['cover','photo_caption','checklist','quote','metric','qr_end','photo_caption','quote','checklist'],titles=['从一次体验开始','看看课堂怎么学','这节课可以体验什么','给学习留一点空间','三个阶段逐步探索','预约一节体验课','记录一点小进步','练习也可以有趣','体验前的小准备'];
 const cards=templates.map((tpl,i)=>({tpl,kicker:spec.direction,title:titles[i],body:'在'+tenant.name+'体验'+spec.direction+'，观察课堂互动，找到适合自己的学习节奏。',badge:'体验参考',items:tpl==='checklist'?['了解课程安排','交流学习目标','带着问题来体验']:[],image_id:null,pan_y:50,fit:'cover'}));
 const build=(type,title,article,blocks,pack)=>{const content=prepareContent({type,subject,scene:null,title,brief:'介绍'+spec.direction+'体验课',article,blocks},null,{pack_id:pack.id,pack_version:pack.version});content.trial_demo=true;return{id:randomId('cnt'),doc:content,manifest:JSON.parse(pack.manifest_json)};};
 const content=build('moments','新学期体验课 · 九宫格（示例）',{moments_cards:cards},[{type:'paragraph',text:'新学期，从一次'+spec.direction+'体验开始。课堂节奏、学习目标与练习方式，都可以当面交流。'},{type:'list',ordered:false,items:['了解课程安排与费用','体验课堂互动','沟通适合自己的学习计划']}],coral);
 const poster=build('poster','春季体验课 · 海报（示例）',{column:'课程体验',event_time:saturday+' 10:00',theme:'stp_content_salon',footer:{qr:true,address:true,logo:true}},[{type:'quote',text:'给兴趣一个开始，让学习有迹可循。'},{type:'list',ordered:false,items:[spec.direction+'课堂体验','交流阶段目标','了解课程与练习安排']},{type:'paragraph',text:'欢迎预约体验。请与机构沟通时间和地点，按实际情况选择课程。'}],salon);
 return {lead,plan:{id:planId,contextId:randomId('ctx'),revisionId:randomId('prv'),doc,context,manifest:JSON.parse(pack.manifest_json)},content,poster};
}
const demoIds=refs=>Object.fromEntries(refs.filter(x=>x.entity!=='content_items'||['moments','poster'].includes(x.type)).map(x=>[x.entity==='content_items'?(x.type==='poster'?'content_poster':'content_items'):x.entity,x.entity_id]));
const emptyDemoPlan=x=>x.entity==='plans'&&x.live&&x.version===1&&x.status==='draft'&&x.student_id===null&&x.empty_stages;
const demoComplete=refs=>{const live=refs.filter(x=>x.live);return ['leads','plans'].every(k=>live.some(x=>x.entity===k))&&['moments','poster'].every(type=>live.some(x=>x.entity==='content_items'&&x.type===type))&&!live.some(emptyDemoPlan);};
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
 const expires=trialExpiry(day(now()),code.trial_months),tenant={id,slug,name:org,type:{music_interest:'音乐培训',music_exam:'音乐艺考',art_exam:'美术艺考',art_interest:'其他'}[d.subject],theme_color:d.theme_color||'#2b4c7e',expires_at:expires},user={id:userId,name,phone_hmac:await phoneIndex(env,id,phone),phone_enc:await encrypt(env,phone,id+':phone'),phone_last4:phone.slice(-4),platform_phone_hmac:phoneHash,...await newPassword(env,d.password)},demo=await trialDemoPayload(repo(env,id),tenant,d.subject,null,userId);
 try{await p.trialRedeem(code,tenant,user,{idem_hash:hash,phone_hmac_platform:phoneHash,ip:info.ip},d.subject,modules,demo);}catch(e){if(!/expected=actual|UNIQUE/.test(String(e)))throw e;const saved=await p.trialReplay(hash);if(saved&&saved.phone_hmac_platform===phoneHash)return await signTrial(req,env,saved,200,d.password);unavailable();}
 return await signTrial(req,env,{tenant_id:id,user_id:userId,phone_hmac_platform:phoneHash},201,d.password);
 }catch(e){if(countFail&&e.status&&e.status<500)await p.limit(key,900000,10,1800000);throw e;}
 });
}
export async function trialTenant(req,env,resolved,user,url){
 const path=resolved.relative;if(!/^\/api\/trial\/(onboarding|demo(?:\/clear)?)$/.test(path))return undefined;
 if(!user.roles.includes('supervisor'))fail(403,'没有权限','forbidden');const r=repo(env,resolved.tenant.id),profile=await r.trialProfile();if(!profile){if(req.method==='GET'&&path.endsWith('/onboarding'))return json({is_trial:false});fail(404,'不存在','not_found');}
 const dto=async()=>{const row=await r.trialOnboarding(user.id),refs=await r.trialDemoRefs();return {is_trial:true,expires_at:profile.expires_at,days_left:Math.max(0,Math.ceil((Date.parse(profile.expires_at+'T23:59:59+08:00')-now())/86400000)),step:row?.step||'brand',steps:row?JSON.parse(row.steps_json):{},skipped:!!row?.skipped,completed_at:row?.completed_at??null,version:row?.version||0,has_demo:refs.length>0,demo_ids:demoIds(refs)};};
 if(path.endsWith('/onboarding')){if(req.method==='GET')return json(await dto());if(req.method==='PATCH'){const d=await body(req),old=await r.trialOnboarding(user.id);if(integer(d.version,'版本',0,2147483647)!==(old?.version||0))conflict(await dto());const step=d.step??old?.step??'brand',steps=d.steps??(old?JSON.parse(old.steps_json):{});if(!['brand','enrol','material','done'].includes(step)||!steps||typeof steps!=='object'||Array.isArray(steps)||Object.keys(steps).some(k=>!['brand','enrol','material'].includes(k)||typeof steps[k]!=='boolean')||d.skipped!==undefined&&typeof d.skipped!=='boolean'||d.completed_at!==undefined&&d.completed_at!==null&&(!Number.isSafeInteger(d.completed_at)||d.completed_at<0||d.completed_at>now()))fail(422,'引导进度格式不正确','validation_failed');try{await r.trialOnboardingSave(user.id,old,{step,steps,skipped:d.skipped??!!old?.skipped,completed_at:d.completed_at===undefined?(step==='done'?now():old?.completed_at??null):d.completed_at});}catch(e){if(/expected=actual|UNIQUE/.test(String(e)))conflict(await dto());throw e;}return json(await dto());}}
 if(req.method==='POST'&&path.endsWith('/clear')){await body(req);const kept=await r.trialDemoClear();return json({demo_ids:{},has_demo:false,kept});}
 if(req.method==='POST'&&path.endsWith('/demo')){await body(req);for(let i=0;i<3;i++){const refs=await r.trialDemoRefs(true);if(demoComplete(refs))return json({demo_ids:demoIds(await r.trialDemoRefs())});const subject=await r.trialSubject(),demo=await trialDemoPayload(r,resolved.tenant,subject,refs.find(x=>x.entity==='leads'&&x.live)?.entity_id,user.id);try{await r.trialDemoEnsure(user,refs,demo);return json({demo_ids:demoIds(await r.trialDemoRefs())});}catch(e){if(!/expected=actual|UNIQUE/.test(String(e)))throw e;}}fail(409,'示例正在创建，请重试','version_conflict');}
 fail(404,'不存在','not_found');
}
