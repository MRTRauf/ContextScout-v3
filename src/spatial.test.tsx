import {readFileSync} from 'node:fs';
import {cleanup, fireEvent, render, screen, within} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {Workspace} from './App';
import {assemble} from './data';
import type {Player, SignedPassGrid} from './data';
import {FILES} from './integrity.mjs';
import {SPATIAL_FILE, verifySpatialManifest, validateSpatial} from './spatial-integrity.mjs';
import {SignedPitch, spatialScale} from './SignedPitch';
import {Comparison} from './views';

const read=(directory:string,file:string)=>JSON.parse(readFileSync(`public/snapshots/${directory}/${file}`,'utf8'));
const frozen=read('v3',FILES.sb), manifest=read('v3','manifest.json');
const spatial=read('v3-spatial',SPATIAL_FILE), spatialManifest=read('v3-spatial','manifest.json');
const signed:Map<string,SignedPassGrid>=validateSpatial(spatial,spatialManifest,frozen.profiles);
const data=assemble(frozen,read('v3',FILES.asa),read('v3',FILES.research),signed);
const statsbomb=data.players.filter((p):p is Extract<Player,{track:'sb'}>=>p.track==='sb');
const cresswell=statsbomb.find(p=>p.name==='Aaron Cresswell'&&p.spatial)!;
const peers=statsbomb.filter(p=>p.record.roleFamily===cresswell.record.roleFamily);
const eligible=peers.find(p=>p.spatial&&p!==cresswell)!;
const low=peers.find(p=>p.record.openPasses>0&&!p.spatial)!;
const zero=peers.find(p=>p.record.openPasses===0)!;
const compare=(players:Player[])=>render(<Comparison players={players} onProfile={vi.fn()} onRemove={vi.fn()} onExplore={vi.fn()} onExplain={vi.fn()}/>);

beforeEach(()=>vi.stubGlobal('scrollTo',vi.fn()));
afterEach(()=>{cleanup();vi.unstubAllGlobals()});

describe('Signed pass origins',()=>{
 it('verifies exactly the complete approved StatsBomb population with attempts and completions conserved',()=>{
  verifySpatialManifest(spatialManifest,manifest.snapshots[FILES.sb].sha256);
  expect([...signed.keys()].sort()).toEqual(statsbomb.filter(p=>p.record.openPasses>=100).map(p=>p.record.id).sort());
  expect(signed.size).toBe(338);
  expect([...signed.values()].reduce((sum,p)=>sum+p.open_passes,0)).toBe(81188);
  expect([...signed.values()].reduce((sum,p)=>sum+p.completed_passes,0)).toBe(66971);
  expect(data.players.filter(p=>p.track==='asa')).toHaveLength(1497);
 });
 it('rejects unknown fields, ineligible identities and impossible cell counts independently of the payload digest',()=>{
  const mutated=(update:(row:SignedPassGrid)=>void)=>{const copy=structuredClone(spatial);update(copy.profiles[0]);return copy};
  expect(()=>validateSpatial(mutated(row=>Object.assign(row,{event_locations:[]})),spatialManifest,frozen.profiles)).toThrow(/fields/);
  expect(()=>validateSpatial(mutated(row=>{row.profile_id=low.record.id}),spatialManifest,frozen.profiles)).toThrow(/eligible/);
  expect(()=>validateSpatial(mutated(row=>{row.completed[0][0]=row.attempts[0][0]+1}),spatialManifest,frozen.profiles)).toThrow(/cell attempts/);
  expect(()=>validateSpatial(mutated(row=>{row.attempts[0][0]+=1}),spatialManifest,frozen.profiles)).toThrow(/conservation/);
 });
 it('shows native cells individually with an exact table and undefined empty cell completion',()=>{
  const grid=cresswell.spatial!;
  render(<SignedPitch grid={grid} player={cresswell.name} mode="completion"/>);
  const buttons=screen.getAllByRole('button');
  expect(buttons).toHaveLength(96);
  expect(buttons.filter(b=>b.tabIndex===0)).toHaveLength(1);
  const emptyIndex=grid.attempts.flat().indexOf(0);
  expect(emptyIndex).toBeGreaterThanOrEqual(0);
  fireEvent.click(buttons[emptyIndex]);
  expect(screen.getByText('Completion undefined')).toBeTruthy();
  expect(buttons[emptyIndex].getAttribute('aria-pressed')).toBe('true');
  fireEvent.keyDown(buttons[emptyIndex],{key:'ArrowRight'});
  expect(document.activeElement).toBe(buttons[Math.min(emptyIndex+1,emptyIndex+11-emptyIndex%12)]);
  fireEvent.click(screen.getByText('Exact values for all 96 cells'));
  expect(screen.getByRole('table').querySelectorAll('tbody tr')).toHaveLength(96);
 });
 it('shares all-selection scales across signed modes and offers a second comparison pair',()=>{
  const third=peers.find(p=>p.spatial&&p!==cresswell&&p!==eligible)!;
  compare([cresswell,eligible,third]);
  const grids=[cresswell.spatial!,eligible.spatial!,third.spatial!];
  for(const [label,mode] of [['Pass origins','attempts'],['Pass distribution','distribution'],['Pass completion','completion']] as const){
   fireEvent.click(screen.getByRole('button',{name:label}));
   const figures=screen.getAllByRole('figure');
   expect(figures).toHaveLength(2);
   expect(figures.every(e=>Number(e.getAttribute('data-scale-max'))===spatialScale(mode,grids))).toBe(true);
  }
  fireEvent.change(screen.getByRole('combobox',{name:'Second pitch'}),{target:{value:third.key}});
  expect(screen.getByRole('figure',{name:new RegExp(third.name)})).toBeTruthy();
 });
 it('uses common folded zones for an eligible and low-sample pair, with a meaningful zero-pass state',()=>{
  const {rerender}=compare([cresswell,low]);
  expect(screen.queryAllByRole('figure')).toHaveLength(0);
  expect(screen.getAllByRole('group',{name:/Folded pitch/})).toHaveLength(2);
  rerender(<Comparison players={[cresswell,zero]} onProfile={vi.fn()} onRemove={vi.fn()} onExplore={vi.fn()} onExplain={vi.fn()}/>);
  expect(screen.getAllByRole('group',{name:/Folded pitch/})).toHaveLength(1);
  expect(screen.getByText('No open-play passes in this position family.')).toBeTruthy();
 });
});

describe('Keyboard search focus',()=>{
 it('keeps focus within the search interaction, opens a suggestion and dismisses to the input',()=>{
  render(<Workspace data={data}/>);
  const input=screen.getByRole('textbox',{name:'Search players or clubs'});
  input.focus();
  fireEvent.change(input,{target:{value:'Cresswell'}});
  const group=screen.getByRole('group',{name:'Matching players'});
  const row=within(group).getByRole('button',{name:/Aaron Cresswell.*RB\/LB/});
  fireEvent.keyDown(input,{key:'ArrowDown'});
  expect(document.activeElement).toBe(row);
  fireEvent.keyDown(row,{key:'Escape'});
  expect(document.activeElement).toBe(input);
  expect(screen.queryByRole('group',{name:'Matching players'})).toBeNull();
  fireEvent.click(input);
  fireEvent.click(within(screen.getByRole('group',{name:'Matching players'})).getByRole('button',{name:/Aaron Cresswell.*RB\/LB/}));
  const heading=screen.getByRole('heading',{name:'Aaron Cresswell'});
  expect(document.activeElement).toBe(heading);
  expect(screen.getByRole('figure',{name:/Aaron Cresswell signed/})).toBeTruthy();
 });
});
