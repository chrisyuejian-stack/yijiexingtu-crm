// Tenant reads enhance only the bundled 1.0.0 packs. Saved revision manifests stay frozen.
const styles = {
  stp_folio: {name:'古典黑金',colors:['#1E1B26','#211E29','#FCFBF7','#B88D3E','#6B6475'],cover:'folio',section:'numeral',block:'band',total:'solid',display:'noto-serif-sc'},
  stp_stage: {name:'舞台聚光',colors:['#3B1F54','#231B30','#FAF8FD','#D48436','#695E7A'],cover:'stage',section:'numeral',block:'card',total:'solid',display:'noto-sans-sc'},
  stp_journal: {name:'暖阳绘本',colors:['#9A4326','#2E231E','#FFFDF9','#C97E34','#746158'],cover:'journal',section:'numeral',block:'card',total:'outline',display:'noto-serif-sc'},
  stp_article: {name:'极简画廊',colors:['#1F3A52','#1C242B','#FFFFFF','#3B76A8','#5E6B78'],cover:'folio',section:'plain',block:'card',total:'outline',display:'noto-sans-sc'},
  stp_growth_folio: {name:'成长画册',colors:['#5B3E7A','#261E35','#FCFAFF','#9F73C8','#685C78'],cover:'journal',section:'plain',block:'card',total:'solid',display:'noto-serif-sc'},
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
