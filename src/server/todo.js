import {can} from './permissions.js';
import {requireCan} from './accounts.js';
import {fail,integer,string,now,sha} from './core.js';

const types=['attendance','lead_followup','renewal','makeup','student_followup','payment_check'];
const modules={attendance:'schedule',lead_followup:'leads',renewal:'packages',makeup:'attendance',student_followup:'followup',payment_check:'tuition'};
const labels={overdue:'已逾期',today:'今天',later:'本周晚些时候',future:'更晚'};
const bj=at=>new Date(at+8*3600000).toISOString().replace(/\.\d{3}Z$/,'+08:00');
const day=at=>bj(at).slice(0,10);
function optionsFor(user,policy,settings,scope){
  const staff=user.roles.some(r=>['supervisor','academic','finance','consultant'].includes(r)),teacherOnly=!staff&&user.roles.includes('teacher');
  if(!staff&&(!teacherOnly||!user.teacher_id))fail(403,'没有权限','forbidden');
  const record=teacherOnly?{teacher_id:user.teacher_id}:undefined;
  requireCan(user,policy,'home','read',record);
  const allowed=types.filter(t=>(!teacherOnly||t==='attendance')&&can(user,policy,modules[t],'read',record)&&(t!=='attendance'||can(user,policy,'attendance','read',record)));
  const queueTypes=allowed.filter(t=>({attendance:can(user,policy,'attendance','update',record)||can(user,policy,'attendance','confirm',record)||can(user,policy,'attendance','submit',record),lead_followup:can(user,policy,'leads','update'),renewal:can(user,policy,'packages','create'),makeup:can(user,policy,'attendance','create'),student_followup:can(user,policy,'followup','update')||can(user,policy,'students','update'),payment_check:can(user,policy,'tuition','update')||can(user,policy,'packages','update')}[t]));
  const at=now();return {types:allowed,stages:!teacherOnly&&can(user,policy,'students','read'),scope,userId:user.id,teacherId:teacherOnly?user.teacher_id:null,teacherOnly,queueTypes,pricePackages:!teacherOnly&&can(user,policy,'packages','read'),settings,today:day(at),at};
}
function enabled(action,user,policy){
  const record={teacher_id:action.teacher_id};
  switch(action.kind){
    case 'lesson_attendance':return can(user,policy,'attendance','update',record)||can(user,policy,'attendance','submit',record);
    case 'confirm_submission':return can(user,policy,'attendance','confirm',record);
    case 'contact_lead':return can(user,policy,'leads','update');
    case 'student_followup':return can(user,policy,'followup','update');
    case 'student_stage':return can(user,policy,'students','update');
    case 'schedule_makeup':return can(user,policy,'attendance','create');
    case 'renewal':return can(user,policy,'packages','create');
    case 'resolve_payment':return can(user,policy,'tuition','update');
    case 'price_package':return can(user,policy,'packages','update');
    default:return false;
  }
}
async function itemDto(row,user,policy,today){
  const action=JSON.parse(row.action_json),due=row.effective_due_at?.slice(0,10),overdue=!!due&&due<today;
  return {id:row.id,item_key:row.item_key,type:row.type,subtype:row.subtype,title:row.title,reason:row.reason,due_at:row.due_at,effective_due_at:row.effective_due_at,overdue,overdue_days:overdue?Math.round((Date.parse(today)-Date.parse(due))/86400000):0,group:row.bucket,
    snooze_mode:row.type==='lead_followup'||row.type==='student_followup'&&row.subtype==='task'?'business_date':'personal',snoozed_until:row.snoozed_until,
    assignee:{id:row.owner_id,name:row.owner_name||({academic:'教务待领取',finance:'财务待领取',consultant:'顾问待领取'}[row.owner_role]),role:row.owner_role},
    primary_action:{...action,enabled:enabled(action,user,policy)},version:await sha(JSON.stringify([row.item_key,row.source_version,row.reminder_version]))};
}
function untilAt(value,at){
  if(value==='clear')return null;
  if(!['tomorrow','next_week'].includes(value))fail(400,'稍后选项不正确','invalid_input');
  const midnight=Date.parse(day(at)+'T00:00:00+08:00'),weekday=new Date(midnight+8*3600000).getUTCDay();
  return bj(midnight+(value==='tomorrow'?1:8-(weekday||7))*86400000+9*3600000);
}
export async function todoApi(req,r,user,policy,path,url,readBody,settings){
  const scope=url.searchParams.get('scope')||'mine';if(!['mine','all'].includes(scope))fail(400,'范围不正确','invalid_input');
  const options=optionsFor(user,policy,settings,scope);
  if(path==='/api/todo/inbox'&&req.method==='GET'){
    const type=url.searchParams.get('type')||'';if(type&&!types.includes(type))fail(400,'待办类型不正确','invalid_input');
    const offset=integer(Number(url.searchParams.get('offset')||0),'分页',0,1000000),limit=integer(Number(url.searchParams.get('limit')||50),'条数',1,100),flag=url.searchParams.get('include_snoozed')||'0';if(!['0','1'].includes(flag))fail(400,'稍后筛选不正确','invalid_input');
    const result=await r.todoInbox(options,{offset,limit,type,include:flag==='1'}),counts=Object.fromEntries(options.types.map(t=>[t,{total:0,active:0,snoozed:0,overdue:0}]));
    for(const {type,...numbers} of result.counts)counts[type]=numbers;
    const selected=Object.entries(counts).filter(([t])=>!type||type===t).map(([,v])=>v),total=selected.reduce((n,x)=>n+(flag==='1'?x.total:x.active),0),items=await Promise.all(result.items.map(x=>itemDto(x,user,policy,options.today)));
    return {items,counts,total,snoozed_count:selected.reduce((n,x)=>n+x.snoozed,0),scope,type,offset,limit,next_offset:offset+limit<total?offset+limit:null,generated_at:bj(options.at),groups:Object.entries(labels).map(([key,label])=>({key,label,items:items.filter(x=>x.group===key)}))};
  }
  if(path==='/api/todo/snooze'&&req.method==='POST'){
    const d=await readBody(req),key=string(d.item_key,'待办标识',500,1),version=string(d.version,'待办版本',100,1);
    // Resolve from the authorized live candidate set, never from caller-supplied IDs.
    const all={...options,scope:'all'},row=(await r.todoInbox(all,{include:true,key,limit:1})).items[0];
    if(!row)fail(404,'不存在','not_found');
    const dto=await itemDto(row,user,policy,options.today);if(dto.version!==version)fail(409,'待办已变化，请刷新后重试','version_conflict');
    const until=untilAt(d.until,options.at),business=dto.snooze_mode==='business_date';
    if(business&&!dto.primary_action.enabled)fail(404,'不存在','not_found');
    if(!business||until!==null){try{await r.todoSnooze(all,row,until,user,business);}catch(e){if(/expected=actual/.test(String(e)))fail(409,'待办已变化，请刷新后重试','version_conflict');throw e;}}
    const fresh=(await r.todoInbox({...all,at:now()},{include:true,key,limit:1})).items[0];return {ok:true,item:fresh?await itemDto(fresh,user,policy,options.today):null};
  }
  fail(404,'不存在','not_found');
}
