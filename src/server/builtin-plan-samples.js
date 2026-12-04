import {subjectPacks} from './subject-packs.js';
import {blankV2} from './plan-v2-convert.js';
import {prepareV2} from './plan-v2-document.js';

// Portable, tenant-independent examples. No student, staff, asset or catalog IDs.
export function builtinPlanSamples() {
  return Object.entries(subjectPacks).map(([subject,pack]) => {
    const input=blankV2({subject,title:pack.name+'阶段学习方案',date:'2027-01-01'});
    input.modules.basic.plan_date=null;
    input.modules.assessment.text='先完成入门体验，再结合课堂反馈制定阶段目标。';
    input.modules.strategy.text='循序渐进学习，每阶段留出练习与成果展示时间。';
    input.modules.path.stages=[{key:'tmp_builtin_stage',name:'基础与提升',stage_type_id:null,start_month:'2027-01',end_month:'2027-03',goals:[...pack.stages[0].goals],nodes:[]}];
    const course=pack.courses.find(c=>c.form!=='camp'&&c.form!=='package');
    input.modules.courses.lines=[{line_id:'tmp_builtin_line',stage_key:'tmp_builtin_stage',group_id:null,pricing_source:'manual',course_id:null,name:course.name,billing_mode:'per_unit',manual_unit_price:course.pricing.amount_cents/100,qty:{units:12},note:'参考方案，可按本单实际情况修改课程、单价和课时'}];
    const style={pack_id:'stp_folio',pack_version:'1.0.0',cover_image_id:null,text_mode:'auto',text_mode_resolved:null,focal_point:{x:.5,y:.5},show_unit_price:false,show_latin_eyebrow:false,show_consultant:true};
    const {doc}=prepareV2(input,null,{courses:[],stages:[],teachers:[]},[],[],style,true);
    delete doc.student_id;delete doc.source_lead_id;delete doc.computed;delete doc.applied_suggestion_ids;
    for(const line of doc.modules.courses.lines)delete line.snapshot;
    return {id:'builtin:'+subject,origin:'platform',name:pack.name+'入门样例',description:'内置参考结构，费用可按本单修改，不关联任何机构数据。',applicability_json:JSON.stringify({subject,directions:[],grades:[],budget:{min:null,max:null,period:'unspecified'},target_types:[]}),doc_json:JSON.stringify(doc),version:1,pack_key:subject,pack_version:'builtin.1',sample_key:'intro',created_at:0,updated_at:0};
  });
}
