export const MANIFEST_SHA256='bfc238552e280854a7c6c6a9d1dda443ad414c69f2e77ab71472ee2fe86810c4';
export const FILES={sb:'statsbomb_2015_16.json',asa:'asa_mls_2021_2022.json',research:'evidence_and_glossary.json'};
export const SCHEMAS={sb:'3.0.0-statsbomb-historical',asa:'3.0.0-asa-observed',research:'3.0.0-portfolio-evidence'};
export function requireValid(condition,message){if(!condition)throw Error(`Invalid verified snapshot: ${message}`)}
export function sameKeys(obj, keys, label){requireValid(obj && typeof obj==='object' && !Array.isArray(obj) && Object.keys(obj).sort().join('|')===Array.from(keys).sort().join('|'),label)}
export function verifyManifest(m){requireValid(m.schema_version==='3.0.0-portfolio-manifest'&&m.spatial_status==='SEPARATE_VERIFIED_SNAPSHOT','manifest schema');sameKeys(m.snapshots,Object.values(FILES),'snapshot allowlist'); for(const [key,file] of Object.entries(FILES)){const r=m.snapshots[file];requireValid(r.schema===SCHEMAS[key]&&Number.isInteger(r.bytes)&&/^[a-f0-9]{64}$/.test(r.sha256),'manifest entry')}requireValid(m.fonts.files.length===6&&m.fonts.required_weights.join(',')==='400,500,600','font inventory');}
const whole=(v)=>Number.isInteger(v)&&v>=0;
const nonNegative=(v)=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const frac=(v)=>v===null||(Number.isFinite(v)&&v>=0&&v<=1);
export function validateData(kind,x,entry){
  const fields=entry.authorized_fields;
  requireValid((x.schema_version??x.schemaVersion)===entry.schema,'schema');sameKeys(x,fields.top_level,'top-level keys');
  if(kind==='sb'){
    requireValid(x.profiles.length===965&&x.dataSource.devFixturesTotal===603,'StatsBomb coverage');const ids=new Set(),counts={};
    sameKeys(x.historicalAffiliations,x.profiles.map(p=>p.id),'affiliations keys');
    for(const p of x.profiles){sameKeys(p,fields.profiles,'StatsBomb profile fields');requireValid(!ids.has(p.id)&&['RB/LB','CB','RWB/LWB'].includes(p.roleFamily),'StatsBomb identity');ids.add(p.id);counts[p.roleFamily]=(counts[p.roleFamily]??0)+1;
      requireValid(whole(p.openPasses)&&whole(p.completedPasses)&&p.completedPasses<=p.openPasses&&nonNegative(p.minutes)&&frac(p.completionRate)&&p.m2PlayerRank===null,'StatsBomb count bounds');
      requireValid(p.zoneWidthGrid.length===9&&p.zoneWidthGrid.reduce((a,z)=>a+z.passes,0)===p.openPasses,'unsigned grid conservation');const cells=new Set();for(const z of p.zoneWidthGrid){sameKeys(z,fields['profiles[].zoneWidthGrid'],'zone fields');requireValid(whole(z.passes)&&[0,1,2].includes(z.widthIndex)&&[0,1,2].includes(z.xIndex)&&frac(z.shareOfPasses)&&frac(z.completionRate)&&frac(z.jointProgressionRate),'grid cell');cells.add(`${z.widthIndex}:${z.xIndex}`)}requireValid(cells.size===9,'unique grid cells');
      requireValid(p.roleFamily!=='RWB/LWB'||p.m1Contextual===null,'context family');if(p.m1Contextual){sameKeys(p.m1Contextual,['byThird','caveat','claimCategory','diffPp','expectedContextOnly','expectedSimple','isExploratoryFamily','modelClaimCategory','observedRate','preJanCohort','preJanMinutes','underPressure','valCompleted','valPasses','window'],'context fields');requireValid(p.m1Contextual.valPasses>0&&frac(p.m1Contextual.expectedContextOnly)&&frac(p.m1Contextual.observedRate)&&Math.abs(p.m1Contextual.diffPp-100*(p.m1Contextual.observedRate-p.m1Contextual.expectedContextOnly))<1e-10,'context values and percentage-point units');for(const r of p.m1Contextual.byThird)sameKeys(r,['label','passes','observedRate','expectedContextOnly'],'context thirds');sameKeys(p.m1Contextual.underPressure,['passes','observedRate','expectedContextOnly'],'pressure context')}
      requireValid(x.historicalAffiliations[p.id].length===p.teamCount,'historical clubs');for(const club of x.historicalAffiliations[p.id])sameKeys(club,fields['historicalAffiliations.*'],'affiliation fields');
    } requireValid(counts['RB/LB']===418&&counts.CB===367&&counts['RWB/LWB']===180,'position family counts');
  }else if(kind==='asa'){
    requireValid(x.stage==='Regular Season'&&x.profiles.length===1497,'ASA coverage'); const ids=new Set(),counts={};
    for(const p of x.profiles){sameKeys(p,fields.profiles,'ASA profile fields');requireValid([2021,2022].includes(p.season)&&!['2lqR7aKLQr','zeQZXXm15K'].includes(p.player_id)&&['goalkeeper','outfield'].includes(p.goalkeeper_status),'ASA boundary or identity');const id=`${p.season}:${p.player_id}`;requireValid(!ids.has(id),'duplicate season profile');ids.add(id);counts[p.season]=(counts[p.season]??0)+1;
      const clubIds=new Set();for(const club of p.clubs){sameKeys(club,fields['profiles[].clubs'],'ASA club fields');clubIds.add(club.team_id)}requireValid(clubIds.size===p.clubs.length,'duplicate clubs');for(const r of [p,...p.clubs]){requireValid(whole(r.attempted_passes)&&whole(r.completed_passes)&&r.completed_passes<=r.attempted_passes&&nonNegative(r.minutes_played),'ASA count bounds');requireValid(r.pass_completion_percentage===(r.attempted_passes?100*r.completed_passes/r.attempted_passes:null),'ASA percentage denominator')}
      for(const field of ['attempted_passes','completed_passes','goals','key_passes','primary_assists','shots','shots_on_target','matches','minutes_played'])requireValid(Math.abs(p[field]-p.clubs.reduce((s,c)=>s+c[field],0))<1e-5,'ASA club conservation');
    }requireValid(counts[2021]===729&&counts[2022]===768,'ASA season counts');
  } else {
    sameKeys(x.evidence,fields.evidence,'evidence fields');requireValid(x.glossary.length===73,'glossary count');for(const g of x.glossary){sameKeys(g,fields.glossary,'glossary fields');requireValid(Object.values(g).every(v=>typeof v==='string'&&v.trim()),'glossary content')}
    requireValid(x.evidence.stage09dr_closure.eligible_models===0&&x.evidence.stage09dr_closure.verdict==='WITHHELD / NO-GO','closure gate');
    const spec=x.evidence.statsbomb_development.v3_viz_sb_coordinate_aggregation_spec; for(const key of ['completed_progressive_passes','open_play_passes','on_ball_touches']){const rows=spec.aggregate_8x12_matrices_y_by_x[key];requireValid(rows.length===8&&rows.every(r=>r.length===12&&r.every(whole))&&rows.flat().reduce((s,n)=>s+n,0)===spec.verified_603_dev_fixture_totals[`${key}_binned`],'aggregate matrix')}
  }
  return x;
}

