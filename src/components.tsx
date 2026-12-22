import {Fragment,useEffect,useRef} from 'react';
import type {ReactNode} from 'react';
import {Info,X} from 'lucide-react';
import {clean,num,pct,pp} from './data';
import type {Glossary,Player,Zone,Calibration} from './data';
export interface Explain {provider:string;id:string;sample?:string}
export type ExplainFn=(info:Explain)=>void;
const metricLabels:Record<string,string>={minutes:'minutes played',minutes_played:'minutes played',matches:'matches played',openPasses:'open-play passes',attempted_passes:'attempted passes',completedPasses:'completed passes',completed_passes:'completed passes',completionRate:'pass completion',pass_completion_percentage:'pass completion',completedProgression:'completed progressive passes',attemptedProgression:'attempted progressive passes',jointProgressionRate:'completed progressive percentage',teamProgressionShare:'team progression share',teamProgressionOnPitch:'team progressions on pitch',underPressureCompletion:'completion under pressure',underPressurePasses:'passes under pressure',openPassesPer90:'open-play passes per 90',completedProgressionsPer90:'completed progressive passes per 90',counterPasses:'counterattack passes',roleFamily:'position family',goalkeeper_status:'player group',key_passes:'key passes',shots:'shots',shots_on_target:'shots on target',goals:'goals',primary_assists:'primary assists',zoneWidthGrid:'combined flank pass origin zones','zoneWidthGrid.shareOfPasses':'zone pass share','zoneWidthGrid.completionRate':'zone pass completion','m1Contextual.diffPp':'completion vs expected','m1Contextual.observedRate':'validation observed completion','m1Contextual.expectedContextOnly':'context-expected completion','m1Contextual.byThird':'completion by pitch third','m1Contextual.underPressure':'validation completion under pressure',gateStatus:'scientific gate status',aggregateSpatial:'aggregate spatial counts',calibration:'calibration',citl:'calibration in the large',calibrationSlope:'calibration slope',ece:'expected calibration error',confidenceInterval:'confidence interval',rankInterval:'rank uncertainty interval',nbDeviance:'negative binomial deviance',logLoss:'log loss'};
export function MetricInfo({provider,id,sample,onExplain}:{provider:string;id:string;sample?:string;onExplain:ExplainFn}){return <button className="info-button" type="button" aria-label={`Explain ${metricLabels[id]||id}`} onClick={()=>onExplain({provider,id,sample})}><Info size={15}/></button>}
export function MetricDialog({entry,detail,close}:{entry:Glossary;detail:Explain;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);useEffect(()=>{const dialog=ref.current;if(dialog&&!dialog.open)dialog.showModal();return()=>dialog?.close()},[]);
 const rows=[['Definition',entry.definition],['Denominator',entry.denominator],['Units',entry.units],['Season',entry.season],['Observation period',entry.observation_period],['Sample size',detail.sample||entry.sample_size],['Interpretation',entry.interpretation],['Limitations',entry.limitations]];
 return <dialog ref={ref} aria-labelledby="metric-title" onCancel={e=>{e.preventDefault();close()}}><div className="dialog-title"><h2 id="metric-title">{clean(entry.label)}</h2><button className="icon" aria-label="Close metric explanation" onClick={close}><X size={20}/></button></div><dl className="explanation">{rows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{clean(v)}</dd></div>)}</dl><button className="secondary" onClick={close}>Close</button></dialog>
}
const ramp=['#F4F6F8','#DCF0E8','#B2E2D0','#7ACBB0','#157A5E','#006B50'];
export function pitchColors(n:number,max:number){const idx=max===0?0:Math.min(5,Math.floor(n/max*5+.4));return {fill:ramp[idx],ink:idx>=4?'#FFFFFF':'#18212B'}}
const widthNames=['Wide','Half space','Central'];const thirdNames=['Defensive','Middle','Attacking'];
export function PitchMarkings() {
 return <g fill="none" stroke="#fff" strokeWidth=".52" aria-hidden="true">
  <rect x=".4" y=".4" width="119.2" height="79.2"/>
  <path d="M60 .4v79.2M.4 18h18v44H.4m119.2 0h-18V18h18M.4 30h6v20H.4m119.2 0h-6V30h6"/>
  <circle cx="60" cy="40" r="10"/>
  <path d="M18.4 34.1a10 10 0 0 1 0 11.8M101.6 34.1a10 10 0 0 0 0 11.8M.4 2.4a2 2 0 0 0 2-2m115.2 0a2 2 0 0 0 2 2m0 75.2a2 2 0 0 0-2 2m-115.2 0a2 2 0 0 0-2-2"/>
  {[12,60,108].map(x=><circle key={x} cx={x} cy="40" r=".7" fill="#fff" stroke="none"/>)}
 </g>;
}

export function CombinedPitch({zones,total,compact=false,scale,mode='attempts'}:{
 zones:Zone[];total:number;compact?:boolean;scale?:number;mode?:'attempts'|'distribution'|'completion';
}){
 const value=(z:Zone)=>mode==='attempts'?z.passes:mode==='distribution'?(total?z.shareOfPasses*100:null):
  z.completionRate===null?null:z.completionRate*100;
 const max=scale??(mode==='completion'?100:Math.max(0,...zones.map(z=>value(z)??0)));
 const showValue=(n:number|null)=>mode==='attempts'?num(n):pct(n);
 return <div className="pitch-figure">
  <div className="pitch-caption"><span>Both flanks combined</span><span>Attacking direction →</span></div>
  <div className="combined-pitch folded-pitch" role="group" aria-label={`Folded pitch schematic, 3 thirds by 3 combined width zones, ${total} open-play passes`}>
   <span/>{thirdNames.map(label=><strong key={label}>{label}</strong>)}
   {widthNames.map((label,wi)=><Fragment key={label}><strong>{label}</strong>{thirdNames.map((third,xi)=>{
    const z=zones.find(zone=>zone.widthIndex===wi&&zone.xIndex===xi)!;
    const n=value(z),color=n===null?{fill:'#DCE1E6',ink:'#18212B'}:pitchColors(n,max);
    return <div key={third} className="folded-cell" aria-label={`${label}, ${third}: ${z.passes} attempts`} style={{background:color.fill,color:color.ink}}>
     <b>{showValue(n)}</b><small>{mode==='attempts'?`${pct(z.completionRate===null?null:z.completionRate*100)} completion`:`${num(z.passes)} passes`}</small>
    </div>;
   })}</Fragment>)}
  </div>
  <div className="pitch-legend"><span>{mode==='attempts'?'Attempts':mode==='distribution'?'Share of passes':'Completion'}</span>
   <div className="legend-ramp" aria-hidden="true">{ramp.map(c=><i style={{background:c}} key={c}/>)}</div>
   <span>0 to {showValue(max)}</span>{mode==='completion'&&<span>No attempts: grey</span>}
  </div>
  {!compact&&<p className="muted small">Width bands combine both sides by distance from the centreline. Each pass is counted once.</p>}
 </div>;
}
export function ZoneStats({zones,total,onExplain}:{zones:Zone[];total:number;onExplain:ExplainFn}){return <table className="zone-stats"><thead><tr><th>Origin zone</th><th>Passes</th><th>Share <MetricInfo provider="StatsBomb" id="zoneWidthGrid.shareOfPasses" sample={`${num(total)} total passes`} onExplain={onExplain}/></th><th>Completion <MetricInfo provider="StatsBomb" id="zoneWidthGrid.completionRate" sample="The observed count in each zone is shown in this table." onExplain={onExplain}/></th></tr></thead><tbody>{zones.slice().sort((a,b)=>a.widthIndex-b.widthIndex||a.xIndex-b.xIndex).map(z=><tr key={`${z.widthIndex}:${z.xIndex}`}><th scope="row">{widthNames[z.widthIndex]}, {thirdNames[z.xIndex]}</th><td>{num(z.passes)}</td><td>{total>0?pct(z.shareOfPasses*100):'Undefined'}</td><td>{pct(z.completionRate===null?null:z.completionRate*100)}{z.completionRate!==null&&<small>{num(Math.round(z.passes*z.completionRate))} completed</small>}</td></tr>)}</tbody></table>}
export function ProfileZones({player,onExplain}:{player:Extract<Player,{track:'sb'}>;onExplain:ExplainFn}){
 const p=player.record;
 return <section className="section spatial-section">
  <div className="section-heading"><h2>Pass origin zones</h2><MetricInfo provider="StatsBomb" id="zoneWidthGrid" sample={`${num(p.openPasses)} eligible open-play passes`} onExplain={onExplain}/></div>
  {p.openPasses===0?<p className="muted">No open-play passes were recorded for this position family.</p>:
   <><p className="muted">{num(p.openPasses)} open-play passes. The full pitch requires at least 100.</p>
    <div className="spatial-layout"><CombinedPitch zones={p.zoneWidthGrid} total={p.openPasses}/>
     <ZoneStats zones={p.zoneWidthGrid} total={p.openPasses} onExplain={onExplain}/>
    </div></>}
 </section>;
}
export function AggregatePitch({matrix,label,total}:{matrix:number[][];label:string;total:number}){
 const max=Math.max(...matrix.flat());
 return <div className="aggregate">
  <div className="pitch-caption"><span>All positions, 603 accepted matches</span><span>Attacking direction →</span></div>
  <svg viewBox="0 0 120 80" role="img" aria-label={`${label}, ${num(total)} aggregate events on 12 by 8 pitch`}>
   <title>{label}</title>{matrix.flatMap((row,y)=>row.map((n,x)=><rect key={`${x}:${y}`} x={10*x} y={10*y}
     width="10" height="10" fill={pitchColors(n,max).fill} stroke="#fff" strokeWidth=".15"/>))}<PitchMarkings/>
  </svg>
  <p className="muted">{num(total)} events. Left flank at top. Darker cells have more events.</p>
  <details className="pitch-table"><summary>Exact aggregate cell counts</summary>
   <table><caption>{label}, native origin cells</caption><thead><tr><th scope="col">X units</th><th scope="col">Y units</th><th scope="col">Events</th></tr></thead>
    <tbody>{matrix.flatMap((row,y)=>row.map((n,x)=><tr key={`${x}:${y}`}>
     <th scope="row">{10*x} to {10*(x+1)}</th><td>{10*y} to {10*(y+1)}</td><td>{num(n)}</td>
    </tr>))}</tbody></table>
  </details>
 </div>;
}
export function CalibrationChart({cal,label}:{cal:Calibration;label:string}){
 const x=(v:number)=>6+v*88,y=(v:number)=>64-v*60;
 return <div className="chart">
  <p className="chart-axis-label">Observed outcome probability</p>
  <div className="calibration-figure"><div className="calibration-y" aria-hidden="true"><span>100%</span><span>50%</span><span>0%</span></div>
   <svg viewBox="0 0 100 68" role="img" aria-label={`Calibration, ${label}`}>
    <title>{label}</title>{[0,.25,.5,.75,1].map(t=><path key={t} d={`M${x(t)} 4v60 M6 ${y(t)}h88`} stroke="#DCE1E6" strokeWidth=".3"/>)}
    <path d={`M${x(0)} ${y(0)}L${x(1)} ${y(1)}`} stroke="#52606D" strokeDasharray="1.4 1.1" strokeWidth=".4" fill="none"/>
    <polyline points={cal.bins.map(b=>`${x(b.predicted)},${y(b.observed)}`).join(' ')} stroke="#006B50" fill="none" strokeWidth=".55"/>
    {cal.bins.map((b,i)=><circle key={i} cx={x(b.predicted)} cy={y(b.observed)} r={b.n<10?'.75':'1.2'} fill="#006B50"/>)}
   </svg>
  </div>
  <div className="calibration-x" aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>
  <p className="chart-axis-label chart-axis-x">Expected outcome probability</p>
  <div className="chart-legend">Solid: observed bins <span>Dashed: equal observed and expected</span></div>
 </div>;
}
export function MetricLine({label,children,explain}:{label:string;children:ReactNode;explain?:ReactNode}){return <div className="metric-line"><div>{label} {explain}</div><div className="metric-value">{children}</div></div>}
export function ValueBar({value,max,display,signed=false}:{value:number|null;max:number;display:string;signed?:boolean}){const width=value==null?0:Math.min(100,Math.abs(value)/(max||1)*100);return <div className={`value-bar ${signed?'signed':''}`}><span>{display}</span><div className="bar-track" aria-hidden="true">{signed?<i className={value!==null&&value<0?'negative':''} style={{width:`${width/2}%`,left:value!==null&&value<0?`${50-width/2}%`:'50%'}}/>:<i style={{width:`${width}%`}}/>}</div></div>}
export function ContextDifference({value}:{value:number|null|undefined}){return <span className={value==null?'muted':value<0?'negative':'positive'}>{value==null?pp(value):<>{pp(value).slice(0,-3)} <abbr title="percentage points">pp</abbr></>}</span>}
