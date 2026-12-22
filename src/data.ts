import {MANIFEST_SHA256,FILES,verifyManifest,validateData,requireValid} from './integrity.mjs';
import {SPATIAL_ROOT,SPATIAL_FILE,SPATIAL_MANIFEST_SHA256,verifySpatialManifest,validateSpatial} from './spatial-integrity.mjs';
export type Family='RB/LB'|'CB'|'RWB/LWB';
export interface Zone {widthIndex:number;xIndex:number;passes:number;completionRate:number|null;jointProgressionRate:number|null;shareOfPasses:number}
export interface ContextSlice {label?:string;passes:number;observedRate:number|null;expectedContextOnly:number|null}
export interface ContextObservation {valPasses:number;valCompleted:number;observedRate:number;expectedContextOnly:number;expectedSimple:number;diffPp:number;byThird:ContextSlice[];underPressure:ContextSlice;isExploratoryFamily:boolean;preJanMinutes:number;preJanCohort:number|null}
export interface SBProfile {id:string;playerId:number;displayLabel:string;identitySource:string;teamId:number;teamLabel:string;teamIdentitySource:string;teamCount:number;league:string;roleFamily:Family;matches:number;minutes:number;trainMinutes:number;valMinutes:number;openPasses:number;completedPasses:number;completionRate:number|null;openPassesPer90:number|null;attemptedProgression:number;completedProgression:number;jointProgressionRate:number|null;completedProgressionsPer90:number|null;teamProgressionOnPitch:number|null;teamProgressionShare:number|null;definedShareMatches:number;undefinedShareMatches:number;underPressurePasses:number;underPressureCompletion:number|null;counterPasses:number;zoneWidthGrid:Zone[];m1Contextual:ContextObservation|null}
export interface Affiliation {teamId:number;teamLabel:string;roleMinutes:number;matchRoleRows:number}
export interface ASAStats {matches:number;minutes_played:number;shots:number;shots_on_target:number;goals:number;primary_assists:number;key_passes:number;attempted_passes:number;completed_passes:number;pass_completion_percentage:number|null}
export interface ASAClub extends ASAStats {team_id:string;team_name:string}
export interface ASAProfile extends ASAStats {player_id:string;player_name:string;season:2021|2022;goalkeeper_status:'goalkeeper'|'outfield';clubs:ASAClub[]}
export interface SignedPassGrid {
 profile_id:string; contributing_matches:number; first_contributing_date:string; last_contributing_date:string;
 open_passes:number; completed_passes:number; attempts:number[][]; completed:number[][];
}
export type Player={track:'sb';key:string;name:string;clubs:Affiliation[];record:SBProfile;spatial?:SignedPassGrid}|{track:'asa';key:string;name:string;clubs:ASAClub[];record:ASAProfile};
export type Dataset='sb'|'2021'|'2022';
export interface Glossary {id:string;label:string;provider:string;definition:string;denominator:string;units:string;season:string;observation_period:string;sample_size:string;interpretation:string;limitations:string}
export interface CalibrationBin {n:number;predicted:number;observed:number;lower:number;upper:number}
export interface Calibration {bins:CalibrationBin[];calibration_in_the_large_diff:number;calibration_slope:number;ece_10_bins:number;observed_mean:number;predicted_mean:number}
export interface Gate {verdict:string;exact_scope?:string;summary?:string;status_detail?:string;primary_900m_pooled?:Record<string,number|string|boolean>}
export interface Research {glossary:Glossary[];evidence:{v2:{calibration:{devValidation:Record<string,Calibration>};[key:string]:unknown};historical_gate_registry:{v1_0_gates:Record<string,Gate>;v2_0_gates:Record<string,Gate>};stage09cr2_gates:{capability_verdicts:Record<string,Gate>};stage09dr_closure:{verdict:string;eligible_models:number};statsbomb_development:{v3_viz_sb_coordinate_aggregation_spec:{aggregate_8x12_matrices_y_by_x:Record<string,number[][]>;verified_603_dev_fixture_totals:Record<string,number>}};[key:string]:unknown}}
export interface Data {players:Player[];research:Research}
async function sha(raw:ArrayBuffer){const hash=await crypto.subtle.digest('SHA-256',raw);return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')}
async function bytes(url:string){const response=await fetch(url,{cache:'no-store',credentials:'same-origin'});if(!response.ok)throw Error('Local verified data could not be loaded');return response.arrayBuffer()}
const parse=(raw:ArrayBuffer)=>JSON.parse(new TextDecoder().decode(raw));
export async function loadData():Promise<Data>{
 const root='/snapshots/v3/';const raw=await bytes(root+'manifest.json');requireValid(await sha(raw)===MANIFEST_SHA256,'manifest digest');const manifest=parse(raw);verifyManifest(manifest);
 const data=await Promise.all(Object.entries(FILES).map(async([kind,file])=>{const entry=manifest.snapshots[file],b=await bytes(root+file);requireValid(b.byteLength===entry.bytes&&await sha(b)===entry.sha256,`${file} digest or length`);return validateData(kind,parse(b),entry)}));
 const [sb,asa,research]=data;
 const spatialManifestBytes=await bytes(SPATIAL_ROOT+'manifest.json');
 requireValid(await sha(spatialManifestBytes)===SPATIAL_MANIFEST_SHA256,'spatial manifest hash');
 const spatialManifest=parse(spatialManifestBytes);
 verifySpatialManifest(spatialManifest,manifest.snapshots[FILES.sb].sha256);
 const gridBytes=await bytes(SPATIAL_ROOT+SPATIAL_FILE);
 requireValid(gridBytes.byteLength===spatialManifest.payload.bytes&&await sha(gridBytes)===spatialManifest.payload.sha256,
  'spatial payload digest or length');
 return assemble(sb,asa,research,validateSpatial(parse(gridBytes),spatialManifest,sb.profiles));
}
export function assemble(sb:{profiles:SBProfile[];historicalAffiliations:Record<string,Affiliation[]>},asa:{profiles:ASAProfile[]},research:Research,spatial:ReadonlyMap<string,SignedPassGrid>=new Map()):Data{
 // The frozen field is already in percentage points. Retain the immutable
 // source snapshot and correct only its displayed glossary explanation.
 const glossary=research.glossary.map(entry=>entry.provider==='StatsBomb'&&entry.id==='m1Contextual.diffPp'?{...entry,definition:'100 times the difference between observed and expected validation completion fractions.',units:'Percentage points, stored directly and displayed without further scaling.'}:entry);
 return {players:[...sb.profiles.map((record):Player=>({track:'sb',key:`sb:${record.id}`,name:record.displayLabel,record,clubs:sb.historicalAffiliations[record.id],spatial:spatial.get(record.id)})),...asa.profiles.map((record):Player=>({track:'asa',key:`asa:${record.season}:${record.player_id}`,name:record.player_name,record,clubs:record.clubs}))],research:{...research,glossary}};
}
export const datasetOf=(p:Player):Dataset=>p.track==='sb'?'sb':String(p.record.season) as Dataset;
export const providerOf=(p:Player)=>p.track==='sb'?'StatsBomb':'ASA';
export const labels:Record<Dataset,string>={sb:'StatsBomb 2015/16','2021':'ASA MLS 2021','2022':'ASA MLS 2022'};
export const periods:Record<Dataset,string>={sb:'August 2015 to February 2016','2021':'17 April to 7 November 2021','2022':'26 February to 9 October 2022'};
export const clubNames=(p:Player)=>p.track==='sb'?p.clubs.map(c=>c.teamLabel):p.clubs.map(c=>c.team_name);
export const clubLabel=(p:Player)=>clubNames(p).join(', ');
export const league=(p:Player)=>p.track==='sb'?p.record.league:'MLS';
export const family=(p:Player)=>p.track==='sb'?p.record.roleFamily:p.record.goalkeeper_status==='goalkeeper'?'Goalkeeper':'Outfield';
export const minutes=(p:Player)=>p.track==='sb'?p.record.minutes:p.record.minutes_played;
export const passes=(p:Player)=>p.track==='sb'?p.record.openPasses:p.record.attempted_passes;
export const completion=(p:Player)=>p.track==='sb'?(p.record.completionRate===null?null:100*p.record.completionRate):p.record.pass_completion_percentage;
export function compatible(a:Player,b:Player){return datasetOf(a)===datasetOf(b)&&(a.track==='asa'||b.track==='asa'||a.record.roleFamily===b.record.roleFamily)}
export const num=(n:number|null|undefined,d=0)=>n==null?'Not evaluated':n.toLocaleString('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d});
export const pct=(n:number|null|undefined)=>n==null?'Undefined':`${num(n,1)}%`;
export const pp=(n:number|null|undefined)=>n==null?'Not evaluated':`${n>0?'+':n<0?'−':''}${num(Math.abs(n),1)} pp`;
export const clean=(s:string)=>s.replace(/(?<=\d)[–—](?=\d)/g,' to ').replace(/\s+[–—·-]\s+/g,', ').replace(/[–—]/g,' to ');
export const normalize=(s:string)=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
export interface Filters {query:string;family:string;league:string;minMinutes:number;minPasses:number;sort:'name'|'minutes'|'passes'|'completion'|'progression'}
export const defaultFilters:Filters={query:'',family:'all',league:'all',minMinutes:0,minPasses:0,sort:'name'};
export function filterPlayers(players:Player[],dataset:Dataset,f:Filters){
 const query=normalize(f.query.trim());const result=players.filter(p=>datasetOf(p)===dataset&&(f.family==='all'||family(p)===f.family)&&(f.league==='all'||league(p)===f.league)&&minutes(p)>=f.minMinutes&&passes(p)>=f.minPasses&&normalize(`${p.name} ${clubLabel(p)}`).includes(query));
 const value=(p:Player)=>f.sort==='minutes'?minutes(p):f.sort==='passes'?passes(p):f.sort==='completion'?(completion(p)??-1):f.sort==='progression'?(p.track==='sb'?p.record.jointProgressionRate??-1:p.record.key_passes):0;
 return result.sort((a,b)=>(f.sort==='name'?0:value(b)-value(a))||a.name.localeCompare(b.name,'en',{numeric:true,sensitivity:'base'})||a.key.localeCompare(b.key));
}

