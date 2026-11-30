import test from 'node:test';
import assert from 'node:assert/strict';
import {can,defaults,modules} from '../src/server/permissions.js';
import {rightsMatrix} from '../src/server/role-rights.js';
import {school,call,ok,accountToken} from './fixtures-plans.mjs';
import {createV2} from './fixtures-v2.mjs';
import {sha} from '../src/server/core.js';
const policy=()=>({modules:Object.fromEntries(modules.map(x=>[x,true])),settings:{},rights:[]});
test('#52 矩阵默认值同源；每个可勾选格子开启/关闭均由服务器执行',()=>{
 const p=policy(),matrix=rightsMatrix(p);assert.deepEqual(matrix.defaults,defaults);
 let cells=0;
 for(const [,rows] of matrix.rows)for(const row of rows)for(const entry of row.actions)for(const [role,cell] of Object.entries(entry.cells)){
  const user={id:role,roles:[role]};assert.equal(cell.allowed,can(user,p,row.module,entry.action),role+'/'+row.module+'/'+entry.action);
  if(!cell.configurable)continue;
  cells++;assert.equal(cell.allowed,!!defaults[role]?.[row.module]?.includes(entry.action));
  for(const allowed of [true,false])assert.equal(can(user,{...p,rights:[{role,module:row.module,action:entry.action,allowed}]},row.module,entry.action),allowed,role+'/'+row.module+'/'+entry.action);
 }
 assert.ok(cells>0);
 // These legacy names have no API guard; showing them as toggles would promise ineffective revocation.
 const actionsFor=m=>matrix.rows.flatMap(([,rows])=>rows).find(r=>r.module===m).actions.map(x=>x.action);
 assert.deepEqual(actionsFor('schedule'),['read']);assert.deepEqual(actionsFor('exports'),['export']);
 for(const m of ['templates','lessons','students','followup','packages','tuition','teacher_pay'])assert.equal(actionsFor(m).includes('export'),false);
 for(const m of ['packages','tuition','teacher_pay'])assert.equal(actionsFor(m).includes('approve'),false);
 for(const module of ['settings'])assert.equal(defaults.finance[module].includes('rates_update'),false);
 const locked=rightsMatrix(p,{referrals:false}).rows.flatMap(([,r])=>r).find(r=>r.module==='referrals');
 assert.ok(locked.actions.every(x=>Object.values(x.cells).every(c=>!c.configurable&&!c.allowed)));
});
test('#52 财务方案查看默认允许；主管取消后me能力为false且方案接口403',()=>school(async s=>{
 const plan=await createV2(s),finance=await accountToken(s,['finance']);
 const me=ok(await call(s,'me'));assert.deepEqual(me.rights_matrix.defaults,defaults);
 assert.equal(ok(await call(s,'me','GET',undefined,finance.token)).capabilities.plans.read,true);
 ok(await call(s,'plans/'+plan.id,'GET',undefined,finance.token));
 for(const allowed of [false,true]){
  ok(await call(s,'rights','PUT',{role:'finance',module:'plans',action:'read',allowed}));
  for(const u of [{id:s.user.id,token:s.token},finance])await s.r.createSession(await sha(u.token),await s.r.user(u.id),{ip:'test',ua:'rights'});
  const current=ok(await call(s,'me','GET',undefined,finance.token));assert.equal(current.capabilities.plans.read,allowed);assert.equal(current.rights_matrix,undefined);
  ok(await call(s,'plans/'+plan.id,'GET',undefined,finance.token),allowed?200:403);
 }
 for(const allowed of [false,true]){
  ok(await call(s,'rights','PUT',{role:'finance',module:'exports',action:'export',allowed}));
  for(const u of [{id:s.user.id,token:s.token},finance])await s.r.createSession(await sha(u.token),await s.r.user(u.id),{ip:'test',ua:'rights'});
  ok(await call(s,'export?kind=lessons&month=2026-11','GET',undefined,finance.token),allowed?200:403);
 }
 ok(await call(s,'rights','PUT',{role:'finance',module:'settings',action:'rates_update',allowed:true}),400);
}));
test('#52 月结提交可配置；批准退回解锁仍是主管固定权限',()=>{
 const p=policy(),roles=['academic','finance','consultant'];
 for(const role of roles)for(const action of ['approve','reject','unlock']){
  const custom={...p,rights:[{role,module:'settlements',action,allowed:true}]};assert.equal(can({id:role,roles:[role]},custom,'settlements',action),false);
 }
 for(const [role,allowed] of [['finance',false],['academic',true]])assert.equal(can({roles:[role]},{...p,rights:[{role,module:'settlements',action:'submit',allowed}]},'settlements','submit'),allowed);
});
