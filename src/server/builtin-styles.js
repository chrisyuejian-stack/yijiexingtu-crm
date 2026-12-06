// Tenant reads enhance only the bundled 1.0.0 packs. Saved revision manifests stay frozen.
const styles = {
  stp_folio: {name:'古典黑金',colors:['#1E1B26','#211E29','#FCFBF7','#B88D3E','#6B6475'],cover:'folio',section:'numeral',block:'band',total:'solid',display:'noto-serif-sc'},
  stp_stage: {name:'舞台聚光',colors:['#3B1F54','#231B30','#FAF8FD','#D48436','#695E7A'],cover:'stage',section:'numeral',block:'card',total:'solid',display:'noto-sans-sc'},
  stp_journal: {name:'暖阳绘本',colors:['#9A4326','#2E231E','#FFFDF9','#C97E34','#746158'],cover:'journal',section:'numeral',block:'card',total:'outline',display:'noto-serif-sc'},
  stp_article: {name:'极简画廊',colors:['#23425E','#1E242B','#FAF8F5','#B8956A','#68707A'],cover:'folio',section:'plain',block:'card',total:'outline',display:'noto-serif-sc'},
  stp_content_salon: {name:'黑金音乐厅',colors:['#1C1926','#1D1B22','#FCFBF8','#C9A55C','#6E6878'],cover:'folio',section:'plain',block:'card',total:'outline',display:'noto-serif-sc'},
  stp_content_coral: {name:'元气珊瑚集',colors:['#C84B61','#2B1E22','#FFF9F7','#F08A5D','#7A636A'],cover:'journal',section:'plain',block:'card',total:'outline',display:'noto-sans-sc'},
  stp_content_sage: {name:'森系美育志',colors:['#235E4E','#1D2A24','#F7FAF8','#2F7A62','#5F736B'],cover:'journal',section:'plain',block:'card',total:'outline',display:'noto-serif-sc'},
  stp_growth_folio: {name:'成长画册',colors:['#5B3E7A','#261E35','#FCFAFF','#9F73C8','#685C78'],cover:'journal',section:'plain',block:'card',total:'solid',display:'noto-serif-sc'},
};
function enhanceStyle(row) {
  const preset=Object.hasOwn(styles,row?.id)?styles[row.id]:null;
  if(!preset || row.version!=='1.0.0')return row;
  const m=JSON.parse(row.manifest_json);
  // Published replacement versions (even with a reserved ID) keep their uploaded contents.
  if(m.id!==row.id)return row;
  const [primary,ink,paper,accent,muted]=preset.colors;
  m.name=preset.name;
  m.tokens={color:{primary,ink,paper,accent,muted,use_tenant_primary:false},font:{display:preset.display,body:'noto-sans-sc',latin:'cormorant-italic'}};
  m.components={...m.components,'plan.cover':preset.cover,'plan.section_header':preset.section,'plan.stage_block':preset.block,'plan.total_card':preset.total};
  if(row.id==='stp_growth_folio')m.components['report.header']='photo';
  if(row.id==='stp_article'||row.id.startsWith('stp_content_')){m.doc_types=['article'];m.subjects=['*'];}
  if(!m.subjects.includes('*'))m.subjects=[...new Set([...m.subjects,'dance_interest','calligraphy_art','vocal_host'])];
  return {...row,name:preset.name,manifest_json:JSON.stringify(m)};
}

export function builtinStyle(row) {
  // These IDs have no migration seed: an existing database row is an uploaded pack.
  return row?.id?.startsWith('stp_content_') ? row : enhanceStyle(row);
}

// Virtual packs require no migration. Repository reads use them only when no database pack exists.
export function builtinContentStyles() {
  return ['stp_article','stp_content_salon','stp_content_coral','stp_content_sage'].map(id=>enhanceStyle({
    id,name:styles[id].name,active:1,current_version:'1.0.0',version:'1.0.0',
    manifest_json:JSON.stringify({id,name:styles[id].name,version:'1.0.0',doc_types:['article'],subjects:['*'],
      components:{'report.header':'band','feedback_card.header':'plain'},decor:{cover_frame:'none'},
      cover_text_modes:['auto','light','panel'],thumbnail:null})
  }));
}
