import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './support.mjs';
import {setup,request,mutate,pack,lesson,status,details,accountToken} from './fixtures-credit.mjs';
import {teacherToken} from './fixtures-mobile.mjs';
import {readWorkbook,workbook} from '../src/server/xlsx.js';
const ok=(r,code=200)=>{assert.equal(r.status,code,r.text);assert.ok(r.queries<=40,r.queries);return r.body;};
const path='c3/report/earned?month=2026-11';
async function school(t,fn){
 t.mock.timers.enable({apis:['Date'],now:new Date('2026-11-15T12:00:00+08:00')});
 const f=await fixture();try{await fn({...await setup(f,2),f});}finally{f.restore();}
}
async function sample(s){
 const priced=ok(await mutate(s,'credits/packages',{student_id:s.students[0],course_type_id:s.type,units_total:5,unit_price:0.01})).id;
 const unpriced=ok(await mutate(s,'credits/packages',{student_id:s.students[1],course_type_id:s.type,units_total:5})).id;
 const a=await lesson(s,'2026-11-10T09:00',[s.students[0]]);ok(await status(s,a,'completed'));
 const b=await lesson(s,'2026-11-11T09:00',[s.students[0]]);ok(await status(s,b,'completed'));ok(await mutate(s,'credits/lessons/'+b+'/undo',{lesson_version:(await details(s,b)).version}));
 const c=await lesson(s,'2026-11-12T09:00',[s.students[1]]);ok(await status(s,c,'completed'));
 const overall=await s.create('students',{name:'整体收费学员',billing_mode:'overall'}),d=await lesson(s,'2026-11-13T09:00',[overall]);ok(await status(s,d,'completed'));
 ok(await mutate(s,'credits/payments',{student_id:s.students[0],paid_at:'2026-11-14',kind:'other_income',other_category:'教材费',amount:0.03,other_note:'=HYPERLINK("https://example.invalid")'}));
 return {priced,unpriced,a,b,c,d};
}
const cents=n=>Math.round(n*100);
const snapshot=s=>['tenant_data_versions','package_transactions','credit_income_entries','student_payment_resolutions','audit_log'].map(table=>s.f.db.raw.prepare('SELECT * FROM '+table+' WHERE tenant_id=? ORDER BY rowid').all(s.t.id));
test('#92 四类明细与逐维度金额按分对齐，接口和read-batch不写业务数据',t=>school(t,async s=>{
 await sample(s);const before=snapshot(s),r=ok(await request(s,path));
 assert.equal(r.month,'2026-11');assert.equal(r.cutoff,'2026-11-15');assert.equal(r.locked,false);assert.equal(r.earned_amount,0.04);assert.equal(r.unpriced_units,2);
 assert.deepEqual(r.summary,{lesson_amount:0.02,other_income_amount:0.03,reversal_amount:-0.01,lesson_count:2,other_count:1,reversal_count:1,unpriced_count:2});
 assert.equal(r.items.length,6);assert.equal(r.items.reduce((n,x)=>n+cents(x.amount),0),cents(r.earned_amount));
 assert.equal(r.items.reduce((n,x)=>n+x.unpriced_units,0),2);
 for(const k of ['courses','students','teachers'])assert.equal(r.dimensions[k].reduce((n,x)=>n+cents(x.earned_amount),0),4);
 assert.deepEqual(r.items.map(x=>x.date+'|'+x.id),r.items.map(x=>x.date+'|'+x.id).sort().reverse());
 assert.equal(r.items.find(x=>x.source==='overall').can_fix_price,false);assert.equal(r.items.find(x=>x.source==='unpriced').can_fix_price,true);
 for(const x of r.items)for(const key of ['id','date','category','source','source_label','student_id','student_name','course_type_id','course_name','teacher_id','teacher_name','lesson_id','start_at','package_id','package_name','units','unit_price','unpriced_units','amount','can_fix_price','note'])assert.ok(Object.hasOwn(x,key),key);
 const batch=ok(await request(s,'read-batch','POST',{paths:[path]}));assert.equal(batch.results[0].status,200);assert.deepEqual(batch.results[0].body,r);
 assert.deepEqual(snapshot(s),before);
 assert.equal(ok(await request(s,'c3/report?month=2026-11')).earned_amount,r.earned_amount);
}));
test('#92 reports.read权限、未登录、月份校验及多租户隔离',t=>school(t,async s=>{
 await sample(s);
 for(const role of ['academic','finance']){const u=await accountToken(s,[role]);assert.equal(ok(await request(s,path,'GET',undefined,u.token)).earned_amount,0.04);}
 const teacher=await teacherToken(s),student=await accountToken(s,['student'],s.students[0]),consultant=await accountToken(s,['consultant']);
 for(const u of [teacher,student,consultant]){
  ok(await request(s,path,'GET',undefined,u.token),403);
  const batch=ok(await request(s,'read-batch','POST',{paths:[path]},u.token));assert.equal(batch.results[0].status,403);
 }
 ok(await request(s,path,'GET',undefined,''),401);ok(await request(s,'c3/report/earned?month=bad'),400);
 const other={...await setup(s.f,1,'foreign92'),f:s.f};await pack(other);const l=await lesson(other);ok(await status(other,l,'completed'));
 const a=ok(await request(s,path)),b=ok(await request(other,path));assert.equal(a.earned_amount,0.04);assert.equal(b.earned_amount,100);
 assert.ok(!JSON.stringify(a).includes(other.students[0]));assert.ok(!JSON.stringify(b).includes(s.students[0]));
}));
test('#92 cutoff不读未来入账，历史月月末、未来月及补价按真实入账日',t=>school(t,async s=>{
 const {unpriced}=await sample(s);
 ok(await mutate(s,'credits/payments',{student_id:s.students[0],paid_at:'2026-11-20',kind:'other_income',other_category:'其他',amount:7}));
 assert.equal(ok(await request(s,path)).earned_amount,0.04);
 const old=ok(await request(s,'c3/report/earned?month=2026-10'));assert.equal(old.cutoff,'2026-10-31');assert.deepEqual(old.items,[]);
 const future=ok(await request(s,'c3/report/earned?month=2026-12'));assert.equal(future.month,'2026-12');assert.equal(future.cutoff,'2026-11-15');assert.deepEqual(future.items,[]);
 ok(await mutate(s,'credits/packages/'+unpriced,{version:1,unit_price:0.01},'PATCH'));
 const r=ok(await request(s,path));assert.equal(r.earned_amount,0.05);assert.equal(r.unpriced_units,1);assert.equal(r.items.find(x=>x.source==='price_completion').amount,0.01);
}));
test('#92 锁月顶部保留快照，底层明细仍可核对；0018前快照保持null',t=>school(t,async s=>{
 const {b}=await sample(s);ok(await status(s,b,'cancelled'));
 ok(await mutate(s,'finance/settlements/submit',{month:'2026-11',version:0}));ok(await mutate(s,'finance/settlements/approve',{month:'2026-11',version:1}));
 const summary=JSON.parse(s.f.db.raw.prepare('SELECT summary FROM settlements WHERE tenant_id=?').get(s.t.id).summary);
 summary.earned_amount=123;summary.unpriced_units=9;
 s.f.db.raw.prepare('UPDATE settlements SET summary=? WHERE tenant_id=?').run(JSON.stringify(summary),s.t.id);
 const r=ok(await request(s,path));assert.equal(r.locked,true);assert.equal(r.earned_amount,1.23);assert.equal(r.unpriced_units,9);assert.equal(r.items.reduce((n,x)=>n+cents(x.amount),0),4);
 delete summary.earned_amount;delete summary.unpriced_units;
 s.f.db.raw.prepare('UPDATE settlements SET summary=? WHERE tenant_id=?').run(JSON.stringify(summary),s.t.id);
 const old=ok(await request(s,path));assert.equal(old.earned_amount,null);assert.equal(old.unpriced_units,null);assert.equal(old.summary.lesson_amount,0.02);assert.equal(old.items.length,6);
}));
function unzip(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),out={};let p=0;const dec=new TextDecoder();
 while(v.getUint32(p,true)===0x04034b50){const len=v.getUint32(p+18,true),n=v.getUint16(p+26,true),extra=v.getUint16(p+28,true),start=p+30+n+extra;out[dec.decode(bytes.slice(p+30,p+30+n))]=dec.decode(bytes.slice(start,start+len));p=start+len;}return out;
}
async function excel(s,scope='occurred'){
 const r=await s.f.request('https://school.test/'+s.t.slug+'/api/export?kind=report&month=2026-11&scope='+scope,{headers:{Cookie:'channel_session='+s.token}});assert.equal(r.status,200);return new Uint8Array(await r.arrayBuffer());
}
test('#92 双工作表保留原表，补维度收入；金额数字格式与公式注入安全，导入仍拒绝多表',t=>school(t,async s=>{
 await sample(s);const bytes=await excel(s),files=unzip(bytes);
 assert.match(files['xl/workbook.xml'],/name="教务数据" sheetId="1"/);assert.match(files['xl/workbook.xml'],/name="确认收入明细" sheetId="2"/);
 assert.match(files['xl/_rels/workbook.xml.rels'],/Target="worksheets\/sheet2.xml"/);assert.match(files['[Content_Types].xml'],/PartName="\/xl\/worksheets\/sheet2.xml"/);
 const one=files['xl/worksheets/sheet1.xml'],two=files['xl/worksheets/sheet2.xml'];assert.match(one,/维度/);assert.match(one,/确认收入（元）/);assert.match(two,/s="1"><v>0\.03<\/v>/);assert.match(two,/s="1"><v>-0\.01<\/v>/);
 assert.match(two,/HYPERLINK/);assert.ok(!/<f(?:\s|>)/.test(one+two));assert.match(two,/t="inlineStr"/);
 const r=ok(await request(s,path));assert.equal((two.match(/<row /g)||[]).length,r.items.length+1);
 await assert.rejects(readWorkbook(bytes),/只保留一个/);
 assert.equal((unzip(await excel(s,'all'))['xl/workbook.xml'].match(/<sheet /g)||[]).length,1);
 assert.deepEqual(await readWorkbook(workbook([['原单表'],['=1+1']])) ,[{index:2,values:{'原单表':'=1+1'}}]);
}));
