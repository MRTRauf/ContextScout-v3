import {useRef, useState} from 'react';
import {ArrowRight} from 'lucide-react';
import type {KeyboardEvent} from 'react';
import type {SignedPassGrid} from './data';
import {num, pct} from './data';
import {pitchColors, PitchMarkings} from './components';

export type MapMode = 'attempts' | 'distribution' | 'completion';
export const mapLabels:Record<MapMode,string> = {
 attempts:'Pass origins', distribution:'Pass distribution', completion:'Pass completion'
};
const dateFormat = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const fmtDate = (date:string) => dateFormat.format(new Date(date));
const mapValue = (mode:MapMode, attempts:number, completed:number, total:number) =>
 mode==='attempts' ? attempts : mode==='distribution' ? total ? 100*attempts/total : null : attempts ? 100*completed/attempts : null;

function readout(grid:SignedPassGrid,index:number) {
 const x=index%12,y=Math.floor(index/12);
 const attempts=grid.attempts[y][x],completed=grid.completed[y][x];
 return {
  label:`${y<4?'Left':'Right'} flank, x ${x*10} to ${(x+1)*10}, y ${y*10} to ${(y+1)*10}`,
  attempts, completed, share:pct(mapValue('distribution',attempts,completed,grid.open_passes)),
  rate:attempts?pct(100*completed/attempts):'Undefined'
 };
}

export function spatialScale(mode:MapMode,grids:SignedPassGrid[]) {
 if(mode==='completion') return 100;
 return Math.max(0,...grids.flatMap(grid=>grid.attempts.flat().map(n=>mapValue(mode,n,0,grid.open_passes)??0)));
}

export function MapModes({value,onChange,label='Pitch metric'}:{value:MapMode;onChange:(m:MapMode)=>void;label?:string}) {
 return <fieldset className="map-modes">
  <legend className="sr-only">{label}</legend>
  {(Object.keys(mapLabels) as MapMode[]).map(mode=><button type="button" key={mode}
    aria-pressed={mode===value} onClick={()=>onChange(mode)}>{mapLabels[mode]}</button>)}
 </fieldset>;
}

function exactTable(grid:SignedPassGrid,player:string){
 return <details className="pitch-table">
  <summary>Exact values for all 96 cells</summary>
  <table>
   <caption>{player}. Origins in native pitch units. Share uses all {num(grid.open_passes)} passes.</caption>
   <thead><tr><th scope="col">Origin</th><th scope="col">Attempts</th><th scope="col">Share</th><th scope="col">Completed</th></tr></thead>
   <tbody>{grid.attempts.flat().map((_,index)=>{
    const cell=readout(grid,index);
    return <tr key={index}><th scope="row">{cell.label}</th><td>{num(cell.attempts)}</td><td>{cell.share}</td>
     <td>{num(cell.completed)}<small>{cell.rate}</small></td></tr>;
   })}</tbody>
  </table>
 </details>;
}

export function SignedPitch({grid,player,mode,max=spatialScale(mode,[grid]),comparison=false}:{
 grid:SignedPassGrid;player:string;mode:MapMode;max?:number;comparison?:boolean;
}){
 const [inspect,setInspect]=useState(false);
 const origins=grid.attempts.flat();
 const [selected,setSelected]=useState(()=>origins.indexOf(Math.max(...origins)));
 const buttons=useRef<Array<HTMLButtonElement|null>>([]);
 const active=readout(grid,selected);
 function move(event:KeyboardEvent<HTMLButtonElement>,index:number){
  const next=event.key==='ArrowLeft'?Math.max(index-index%12,index-1):
   event.key==='ArrowRight'?Math.min(index+11-index%12,index+1):
   event.key==='ArrowUp'?Math.max(index%12,index-12):
   event.key==='ArrowDown'?Math.min(84+index%12,index+12):
   event.key==='Home'?index-index%12:event.key==='End'?index+11-index%12:null;
  if(next===null) return;
  event.preventDefault();
  setSelected(next);
  buttons.current[next]?.focus();
 }
 const legendLabel=mode==='attempts'?'Attempts':mode==='distribution'?'Share of all passes':'Completed per attempt';
 const legendEnd=mode==='attempts'?num(max):pct(max);
 return <figure className={`signed-pitch${comparison?' compare-map':''}${inspect?' is-inspecting':''}`} data-mode={mode} data-scale-max={max} aria-label={`${player} signed ${mapLabels[mode].toLowerCase()} map`}>
  <figcaption className="signed-caption">
   <div><strong>{num(grid.open_passes)} passes</strong><span>{num(grid.contributing_matches)} contributing matches</span>
   {!comparison&&<span>{pct(100*grid.completed_passes/grid.open_passes)} completed</span>}</div>
   <span>{fmtDate(grid.first_contributing_date)} to {fmtDate(grid.last_contributing_date)}</span>
  </figcaption>
  {comparison&&<button type="button" className="secondary inspect-map" aria-expanded={inspect}
   aria-label={`${inspect?'Close cell detail for':'Inspect cells for'} ${player}`} onClick={()=>setInspect(!inspect)}>
   {inspect?'Close cell detail':'Inspect cells'}
  </button>}
  <div className="pitch-orientation"><span>Left flank at top</span><span>Attacking direction <ArrowRight size={17} aria-hidden="true"/></span></div>
  <div className="native-pitch">
   <svg viewBox="0 0 120 80" aria-hidden="true">
    {origins.map((attempts,index)=>{
     const x=index%12,y=Math.floor(index/12);
     const value=mapValue(mode,attempts,grid.completed[y][x],grid.open_passes);
     return <rect key={index} data-undefined={value===null||undefined} x={x*10} y={y*10} width="10" height="10"
      fill={value===null?'#DCE1E6':pitchColors(value,max).fill}/>;
    })}
    <PitchMarkings/>
   </svg>
   <div className="pitch-cells" role="group" aria-label="Pitch cells. Use arrow keys to move around the pitch.">
    {origins.map((_,index)=>{
     const info=readout(grid,index);
     return <button type="button" key={index} ref={element=>{buttons.current[index]=element}} tabIndex={index===selected?0:-1}
      aria-pressed={index===selected} aria-label={`${info.label}, ${info.attempts} attempts, ${info.completed} completed, ${info.share} of passes, completion ${info.rate}`}
      onKeyDown={e=>move(e,index)} onClick={()=>setSelected(index)}/>;
    })}
   </div>
  </div>
  <div className="signed-legend">
   <span>{legendLabel}</span><div className="legend-ramp" aria-hidden="true">
    {[0,1,2,3,4,5].map(i=><i key={i} style={{background:pitchColors(i,5).fill}}/>)}
   </div><span>{mode==='attempts'?'0':'0%'} to {legendEnd}</span>
   {mode==='completion'&&<span className="empty-swatch"><i aria-hidden="true"/>No attempts</span>}
  </div>
  <div className="cell-readout" aria-live="polite">
   <strong>{active.label}</strong>
   <span>{num(active.attempts)} attempts</span><span>{active.share} of all passes</span>
   <span>{num(active.completed)} completed</span><span>Completion {active.rate==='Undefined'?'undefined':active.rate}</span>
  </div>
  {exactTable(grid,player)}
 </figure>;
}
