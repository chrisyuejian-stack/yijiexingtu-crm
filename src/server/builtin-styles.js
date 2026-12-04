// Tenant reads enhance only the bundled 1.0.0 packs. Saved revision manifests stay frozen.
const styles = {
  stp_folio: {name:'古典黑金',colors:['#2a2438','#fff8e7','#16151b','#c4a460','#c9c1ad'],cover:'folio',section:'numeral',block:'band',total:'outline',display:'noto-serif-sc'},
  stp_stage: {name:'舞台聚光',colors:['#4a245c','#fff7ea','#131526','#e9ab67','#bfc0d5'],cover:'stage',section:'plain',block:'band',total:'solid',display:'noto-sans-sc'},
  stp_journal: {name:'暖阳绘本',colors:['#8d5d47','#382c2a','#fff8ef','#caa565','#725d54'],cover:'journal',section:'numeral',block:'card',total:'outline',display:'noto-serif-sc'},
  stp_article: {name:'极简画廊',colors:['#3d4c60','#26282e','#ffffff','#a58f72','#626773'],cover:'folio',section:'plain',block:'card',total:'outline',display:'noto-sans-sc'},
  stp_growth_folio: {name:'成长画册',colors:['#705284','#332b45','#f7f2ff','#b297c2','#6c5e7c'],cover:'journal',section:'plain',block:'card',total:'solid',display:'noto-serif-sc'},
};
export function builtinStyle(row) {
  const preset=styles[row?.id];
  if(!preset || row.version!=='1.0.0')return row;
  const m=JSON.parse(row.manifest_json);
  // Published replacement versions (even with a reserved ID) keep their uploaded contents.
  if(m.id!==row.id)return row;
  const [primary,ink,paper,accent,muted]=preset.colors;
  m.name=preset.name;
  m.tokens={color:{primary,ink,paper,accent,muted,use_tenant_primary:false},font:{display:preset.display,body:'noto-sans-sc',latin:'cormorant-italic'}};
  m.components={...m.components,'plan.cover':preset.cover,'plan.section_header':preset.section,'plan.stage_block':preset.block,'plan.total_card':preset.total};
  if(row.id==='stp_growth_folio')m.components['report.header']='photo';
  if(!m.subjects.includes('*'))m.subjects=[...new Set([...m.subjects,'dance_interest','calligraphy_art','vocal_host'])];
  return {...row,name:preset.name,manifest_json:JSON.stringify(m)};
}
