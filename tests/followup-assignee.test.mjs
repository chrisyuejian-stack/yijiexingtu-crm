import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './support.mjs';
import {setup,request} from './fixtures-credit.mjs';

test('#55 跟进负责人缺失、空或非字符串返回400，不写入任务',async()=>{
 const f=await fixture();try{
  const s={...(await setup(f,1)),f};
  for(const assignee_id of [undefined,'','   ',null,0,1,true,[],{},['user']]){
   const r=await request(s,'tools/followup_tasks','POST',{title:'待跟进',due_date:'2026-11-30',assignee_id});
   assert.equal(r.status,400,r.text);assert.equal(r.body.error,'请选择负责人');
  }
  assert.equal(f.db.raw.prepare('SELECT COUNT(*) n FROM followup_tasks').get().n,0);
 }finally{f.restore();}
});
test('#55 不存在的负责人404；合法创建和PATCH验证均保留',async()=>{
 const f=await fixture();try{
  const s={...(await setup(f,1)),f},data={title:'待跟进',due_date:'2026-11-30'};
  const missing=await request(s,'tools/followup_tasks','POST',{...data,assignee_id:'usr_missing'});assert.equal(missing.status,404,missing.text);
  const created=await request(s,'tools/followup_tasks','POST',{...data,assignee_id:s.user.id});assert.equal(created.status,200,created.text);
  const path='tools/followup_tasks/'+created.body.id;
  for(const assignee_id of ['',null,{},false]){const r=await request(s,path,'PATCH',{version:1,assignee_id});assert.equal(r.status,400,r.text);}
  const completed=await request(s,path,'PATCH',{version:1,done:true});assert.equal(completed.status,200,completed.text);
 }finally{f.restore();}
});
