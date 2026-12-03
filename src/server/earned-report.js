import {now} from './core.js';
export function reportCutoff(month,day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date(now()))){
 const end=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).toISOString().slice(0,10);
 return end<day?end:day;
}
export function occurredScope(ctx,policies,cutoff,at){
  const time = Math.min(at, Date.parse(cutoff + "T23:59:59.999+08:00")),
    participants = new Map();
  for (const p of ctx.participants) {
    if (!participants.has(p.lesson_id)) participants.set(p.lesson_id, []);
    participants.get(p.lesson_id).push(p);
  }
  const countedPart = (p) =>
    p.attendance === "attended" ||
    p.deducted > 0 ||
    !!policies[
      {
        no_show: "student_no_show",
        student_leave: "student_leave",
        teacher_leave: "teacher_leave",
        cancelled: "cancelled",
      }[p.attendance]
    ]?.teacherPaid;
  const occurred = ctx.lessons.filter(
      (l) =>
        Date.parse(l.start_at) <= time &&
        !["planned", "cancelled"].includes(l.status) &&
        ((participants.get(l.id) || []).some(countedPart) ||
          !!policies[l.status]?.deduct ||
          !!policies[l.status]?.teacherPaid),
    );
  return {time,participants,countedPart,occurred};
}
const labels={checkout:'课程消课',debt_repayment:'补扣欠课时',price_completion:'补录单价',reversal:'冲红撤回',unpriced:'待补单价',legacy_estimate:'历史估算',legacy_no_price:'历史待补单价',legacy_overall:'历史整体收费',other_income:'其他收入',overall:'整体收费未计价'};
export function earnedDetails(month,ctx,entries,policies,report,at=now()){
 const {cutoff}=report;
 const items=entries.map(row=>{
  const {transaction_type,reversed_by,package_deleted,...item}=row;
  const category=transaction_type==='reversal'||item.source==='reversal'?'reversal':item.source==='other_income'?'other':item.unpriced_units!==0?'unpriced':'lesson';
  return {...item,category,source_label:labels[item.source]||'课程收入',can_fix_price:category==='unpriced'&&!!item.package_id&&item.unit_price===null&&!reversed_by&&!package_deleted};
 });
 const {occurred,participants}=occurredScope(ctx,policies,cutoff,at);
 for(const lesson of occurred)for(const p of participants.get(lesson.id)||[]){
  if(p.billing_mode!=='overall'||!(p.attendance==='attended'||p.attendance==='no_show'&&policies.student_no_show?.deduct))continue;
  items.push({id:'overall_'+p.id,date:lesson.start_at.slice(0,10),category:'unpriced',source:'overall',source_label:labels.overall,student_id:p.student_id,student_name:p.student_name,course_type_id:lesson.course_type_id,course_name:lesson.course_name,teacher_id:lesson.teacher_id,teacher_name:lesson.teacher_name,lesson_id:lesson.id,start_at:lesson.start_at,package_id:null,package_name:null,units:lesson.units,unit_price:null,unpriced_units:lesson.units,amount:0,can_fix_price:false,note:'整体收费未按课时计价'});
 }
 items.sort((a,b)=>a.date===b.date?(a.id===b.id?0:a.id>b.id?-1:1):a.date>b.date?-1:1);
 const summary={lesson_amount:0,other_income_amount:0,reversal_amount:0,lesson_count:0,other_count:0,reversal_count:0,unpriced_count:0};
 const dimensions=Object.fromEntries(['courses','students','teachers'].map(k=>[k,new Map(report[k].map(r=>[r.id,{id:r.id,name:r.name,lesson_count:r.lesson_count,units:r.units,earned_amount:0,unpriced_units:0}]))]));
 for(const item of items){
  summary[item.category+'_count']++;
  if(item.category!=='unpriced')summary[item.category==='other'?'other_income_amount':item.category+'_amount']+=item.amount;
  for(const [kind,id,name] of [['courses',item.course_type_id,item.course_name],['students',item.student_id,item.student_name],['teachers',item.teacher_id,item.teacher_name]]){
   const map=dimensions[kind],row=map.get(id)||{id,name:name||'未关联'+({courses:'课程',students:'学员',teachers:'教师'}[kind]),lesson_count:0,units:0,earned_amount:0,unpriced_units:0};
   row.earned_amount+=item.amount;row.unpriced_units=Math.round((row.unpriced_units+item.unpriced_units)*100)/100;map.set(id,row);
  }
 }
 return {month,cutoff,locked:report.locked,earned_amount:report.earned_amount,unpriced_units:report.unpriced_units,summary,dimensions:Object.fromEntries(Object.entries(dimensions).map(([k,v])=>[k,[...v.values()]])),items};
}
