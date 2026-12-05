import {subjectPacks} from './subject-packs.js';
import {blankV2} from './plan-v2-convert.js';
import {prepareV2} from './plan-v2-document.js';
import {now} from './core.js';

export const builtinPlanStyle = subject => ({music_interest:'stp_folio',music_exam:'stp_stage',art_interest:'stp_journal',art_exam:'stp_stage',dance_interest:'stp_stage',calligraphy_art:'stp_folio',vocal_host:'stp_stage'}[subject] || 'stp_folio');

// Tenant-independent reference examples. Saving creates ordinary frozen plan revisions.
export function builtinPlanSamples(at=now()) {
  const current=new Date(at+8*3600000).toISOString().slice(0,7),year=Number(current.slice(0,4)),month=Number(current.slice(5,7))-1;
  const monthAt=offset=>new Date(Date.UTC(year,month+offset,1)).toISOString().slice(0,7);
  return Object.entries(subjectPacks).map(([subject,pack]) => {
    const input=blankV2({subject,title:pack.name+'阶段学习方案',date:current+'-01'});
    input.modules.basic.plan_date=null;
    input.modules.assessment.text='以下测评为参考示例，请结合实际课堂表现调整。';
    input.modules.assessment.scores=['学习基础','练习习惯','课堂参与','表达自信'].map((label,i)=>({id:'tmp_builtin_score_'+i,label,value:[60,65,70,65][i],max:100}));
    input.modules.strategy.text='先巩固基础，再提升专项能力，最后通过作品或交流展示阶段成果。';
    input.modules.path.stages=['兴趣与基础','能力进阶','成果展示'].map((name,i)=>({key:'tmp_builtin_stage_'+i,name,stage_type_id:null,start_month:monthAt(i*3),end_month:monthAt(i*3+2),goals:[...(pack.stages[i]?.goals||pack.stages[0].goals)],nodes:[]}));
    const pool=pack.courses.filter(c=>c.form!=='camp'&&c.form!=='package'),groups=[...new Map(pool.map(c=>[c.group,c])).values()];
    const courses=groups.length>=3?groups:pool;
    input.modules.courses.lines=input.modules.path.stages.map((stage,i)=>{
      const course=courses[i%courses.length];
      return {line_id:'tmp_builtin_line_'+i,stage_key:stage.key,group_id:null,pricing_source:'manual',course_id:null,name:course.name,billing_mode:'per_unit',manual_unit_price:course.pricing.amount_cents/100,qty:{units:[12,18,24][i]},note:'参考配置，请按实际测评调整课程、课时与费用'};
    });
    input.modules.timeline.items=input.modules.path.stages.map((stage,i)=>({id:'tmp_builtin_node_'+i,date:monthAt(i*3+2)+'-20',name:['基础回顾','阶段能力检视','学习成果交流'][i],type:'other',note:'结合实际学习情况回顾与调整',source_key:null}));
    const style={pack_id:builtinPlanStyle(subject),pack_version:'1.0.0',cover_image_id:null,text_mode:'auto',text_mode_resolved:null,focal_point:{x:.5,y:.5},show_unit_price:false,show_latin_eyebrow:false,show_consultant:true};
    const {doc}=prepareV2(input,null,{courses:[],stages:[],teachers:[]},[],[],style,true);
    delete doc.student_id;delete doc.source_lead_id;delete doc.computed;delete doc.applied_suggestion_ids;
    for(const line of doc.modules.courses.lines)delete line.snapshot;
    return {id:'builtin:'+subject,origin:'platform',name:pack.name+'递进学习样例',description:'三阶段参考方案，含课程、测评与学习节点，可按实际情况修改。',applicability_json:JSON.stringify({subject,directions:[],grades:[],budget:{min:null,max:null,period:'unspecified'},target_types:[]}),doc_json:JSON.stringify(doc),version:1,pack_key:subject,pack_version:'builtin.1',sample_key:'intro',created_at:0,updated_at:0};
  });
}
