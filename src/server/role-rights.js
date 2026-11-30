import {can,defaults} from './permissions.js';
const CRUD=['read','create','update','delete'];
export const rightRows=[
 ['日常教务',[
  ['home','首页',['read']],['schedule','课表与排课',[...CRUD,'export']],['templates','固定排课',[...CRUD,'export']],['lessons','课程',[...CRUD,'export']],
  ['attendance','点名销课',[...CRUD,'export','submit','confirm','return']],['students','学员档案',[...CRUD,'export']],['followup','跟进任务',[...CRUD,'export']],['classes','班级',CRUD],['comments','课后点评',['read','create','update','correct']],
 ]],
 ['招生与成长',[
  ['leads','招生线索',CRUD],['promo','推广中心',['read','create','update']],['plans','课程方案',['read','write','share']],['content','招生内容',['read','write']],['school_db','院校库',['read']],['growth_reports','成长报告',['read','write','publish','unpublish']],
 ]],
 ['财务',[
  ['packages','课时包',[...CRUD,'approve','adjust','transfer','export']],['tuition','收款',[...CRUD,'approve','export']],['teacher_pay','课酬',[...CRUD,'approve','export']],['settlements','其他成本与月结',[...CRUD,'submit','approve','reject','unlock']],['reports','报表',['read']],
 ]],
 ['机构管理',[
  ['settings','基础设置',['read','write','propose']],['imports','数据导入',['read','create']],['exports','导出文件',['read','export']],['referrals','合作升学',['read','create','update']],['logs','操作记录',['read','read_finance']],
 ]],
];
export const rightRoles=[{key:'academic',label:'教务'},{key:'finance',label:'财务'},{key:'consultant',label:'顾问'}];
export function configurableRight(role,module,action){
 if(!['academic','finance'].includes(role))return false;
 if(!rightRows.some(([,rows])=>rows.some(([m,,a])=>m===module&&a.includes(action))))return false;
 if(['content','school_db','growth_reports'].includes(module))return false;
 if(module==='plans')return role==='finance'&&action==='read';
 if(module==='promo'&&role==='finance')return false;
 if(module==='settlements'&&['approve','reject','unlock'].includes(action))return false;
 if(module==='attendance'&&['submit','confirm','return'].includes(action))return false;
 if(module==='comments'&&['create','correct'].includes(action))return false;
 if(module==='settings'&&['write','propose'].includes(action))return false;
 return true;
}
export function rightsMatrix(policy,features={referrals:true}){
 const rows=rightRows.map(([group,items])=>[group,items.map(([module,label,actions])=>({module,label,actions:actions.map(action=>({action,cells:Object.fromEntries(rightRoles.map(({key:role})=>{
  const enabled=!!policy.modules[module]&&(module!=='referrals'||features.referrals);
  const allowed=enabled&&can({id:'matrix',roles:[role]},policy,module,action);
  return [role,{allowed,configurable:enabled&&configurableRight(role,module,action),reason:!enabled?'模块未开放，系统固定':'系统固定，不能在矩阵调整；点名确认/退回及更正随点名修改权限'}];
 }))}))}))]);
 return {roles:rightRoles,defaults,rows};
}
