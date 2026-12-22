import {useEffect,useRef,useState} from 'react';
import {BookOpen,Bookmark,Columns3,Search,UsersRound,X} from 'lucide-react';
import {loadData,clubLabel,family,minutes,defaultFilters,filterPlayers,compatible,num} from './data';
import type {Data,Dataset,Filters,Player} from './data';
import {DatasetSelect,Explorer,Profile,Comparison,Shortlist} from './views';
import type {Stage,ManualNote} from './views';
import {MetricDialog} from './components';
import type {Explain} from './components';
import {ResearchLab} from './ResearchLab';
import './fonts.css';
import './styles.css';
type Destination='explorer'|'comparison'|'shortlist'|'research';
const navs=[{id:'explorer',label:'Player Explorer',mobile:'Explorer',icon:UsersRound},{id:'comparison',label:'Player Comparison',mobile:'Compare',icon:Columns3},{id:'shortlist',label:'Shortlist & Review',mobile:'Shortlist',icon:Bookmark},{id:'research',label:'Research Lab',mobile:'Research',icon:BookOpen}] as const;
const initialFilters=():Record<Dataset,Filters>=>({sb:{...defaultFilters,family:'RB/LB',minMinutes:900},'2021':{...defaultFilters},'2022':{...defaultFilters}});
export function Workspace({data}:{data:Data}){
 const [view,setView]=useState<Destination>('explorer');const [dataset,setDataset]=useState<Dataset>('sb');const [filters,setFilters]=useState(initialFilters);const [pages,setPages]=useState<Record<Dataset,number>>({sb:1,'2021':1,'2022':1});const [profile,setProfile]=useState<Player|null>(null);const [selected,setSelected]=useState<string[]>([]);const [shortlisted,setShortlisted]=useState<Record<string,ManualNote>>({});const [notes,setNotes]=useState<Record<string,string>>({});const [briefTrack,setBriefTrack]=useState<Dataset>('sb');const [brief,setBrief]=useState<Filters>(defaultFilters);const [explain,setExplain]=useState<Explain|null>(null);const [notice,setNotice]=useState('');const [searchFocus,setSearchFocus]=useState(false);const searchRef=useRef<HTMLInputElement>(null);const scrollBeforeProfile=useRef(0);const restoreScroll=useRef(false);const profileTrigger=useRef<HTMLElement|null>(null);const fromSuggestion=useRef(false);const resultGroup=useRef<HTMLDivElement>(null);const previousExplainer=useRef<HTMLElement|null>(null);
 const byKey=new Map(data.players.map(p=>[p.key,p]));const chosen=selected.map(k=>byKey.get(k)).filter((p):p is Player=>!!p);const activeFilters=filters[dataset];const rows=filterPlayers(data.players,dataset,activeFilters);
 const suggestions=activeFilters.query.trim().length>=2?filterPlayers(data.players,dataset,{...defaultFilters,query:activeFilters.query}).slice(0,6):[];
 const navigate=(id:Destination)=>{setView(id);setProfile(null);setSearchFocus(false);setNotice('');window.scrollTo(0,0)};
 const showProfile=(p:Player)=>{profileTrigger.current=document.activeElement as HTMLElement;fromSuggestion.current=!!resultGroup.current?.contains(profileTrigger.current);scrollBeforeProfile.current=window.scrollY;setProfile(p);setSearchFocus(false);setNotice('');window.scrollTo(0,0)};
 const back=()=>{setProfile(null);restoreScroll.current=true;setNotice('')};
 useEffect(()=>{
  if(profile){document.querySelector<HTMLElement>('.profile h1')?.focus({preventScroll:true});return}
  if(!restoreScroll.current)return;
  window.scrollTo(0,scrollBeforeProfile.current);restoreScroll.current=false;
  const trigger=profileTrigger.current;
  if(trigger?.isConnected)trigger.focus({preventScroll:true});
  else if(fromSuggestion.current)searchRef.current?.focus({preventScroll:true});
 },[profile]);
 useEffect(()=>{const handle=(e:KeyboardEvent)=>{if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement)?.tagName)){e.preventDefault();searchRef.current?.focus()}};window.addEventListener('keydown',handle);return()=>window.removeEventListener('keydown',handle)},[]);
 function updateFilters(f:Filters){setFilters(old=>({...old,[dataset]:f}));setPages(old=>({...old,[dataset]:1}))}
 function switchDataset(d:Dataset){setDataset(d);setProfile(null);setView('explorer');setSearchFocus(false);setNotice('');window.scrollTo(0,0)}
 function handleSearch(q:string){if(view!=='explorer'||profile){setView('explorer');setProfile(null)}updateFilters({...activeFilters,query:q});setSearchFocus(true)}
 function toggleCompare(p:Player){if(selected.includes(p.key)){setSelected(old=>old.filter(k=>k!==p.key));setNotice('');return}if(selected.length>=4){setNotice('Comparison supports up to 4 players. Remove one before adding another.');return}if(chosen.some(q=>!compatible(p,q))){setNotice('Choose players from the same provider, observation period and compatible position family. Remove incompatible selections in Player Comparison.');return}setSelected(old=>[...old,p.key]);setNotice(`${p.name} added to comparison.`)}
 function removeShortlist(p:Player){setShortlisted(old=>{const next={...old};delete next[p.key];return next});setNotice(`${p.name} removed from shortlist.`)}
 function toggleShortlist(p:Player){if(shortlisted[p.key]){removeShortlist(p);return}setShortlisted(old=>({...old,[p.key]:{stage:'To Review',note:''}}));setNotice(`${p.name} added to shortlist.`)}
 function updateStage(p:Player,stage:Stage){setShortlisted(old=>({...old,[p.key]:{...old[p.key],stage,note:notes[p.key]||''}}));setNotice(`${p.name} moved to ${stage}.`)}
 function updateNote(p:Player,note:string){setNotes(old=>({...old,[p.key]:note}));if(shortlisted[p.key])setShortlisted(old=>({...old,[p.key]:{...old[p.key],note}}))}
 function openExplain(e:Explain){previousExplainer.current=document.activeElement as HTMLElement;setExplain(e)}
 function closeExplain(){setExplain(null);requestAnimationFrame(()=>previousExplainer.current?.focus())}
 const entry=explain?data.research.glossary.find(g=>g.id===explain.id&&g.provider===explain.provider):null;
 const actions={onProfile:showProfile,onCompare:toggleCompare,onShortlist:toggleShortlist,selected,shortlisted};
 const count=(id:Destination)=>id==='comparison'?selected.length:id==='shortlist'?Object.keys(shortlisted).length:0;
 return <><a className="skip-link" href="#main">Skip to content</a><header className="global-header"><button className="brand" aria-label="ContextScout Player Explorer" onClick={()=>navigate('explorer')}><img src="/blangkon-logo.png" alt="Blangkon Football"/><span>ContextScout <small>v3.0</small></span></button><nav className="desktop-nav" aria-label="Primary navigation">{navs.map(n=><button key={n.id} aria-current={view===n.id&&!profile?'page':undefined} className={view===n.id?'active':''} onClick={()=>navigate(n.id)}>{n.label}{count(n.id)>0&&<span className="nav-count"> ({count(n.id)})</span>}</button>)}</nav><div className="header-controls"><div className="search-wrap" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setSearchFocus(false)}}
   onKeyDown={e=>{if(e.key==='Escape'&&searchFocus){e.preventDefault();searchRef.current?.focus();setSearchFocus(false)}}}>
   <div className="search-box"><Search size={18} aria-hidden="true"/><input ref={searchRef} aria-label="Search players or clubs" value={activeFilters.query}
    placeholder="Search players or clubs" onChange={e=>handleSearch(e.target.value)} onFocus={()=>setSearchFocus(true)} onClick={()=>setSearchFocus(true)}
    onKeyDown={e=>{
     if(e.key==='Enter'){e.preventDefault();navigate('explorer')}
     if(e.key==='ArrowDown'&&searchFocus&&suggestions.length){e.preventDefault();resultGroup.current?.querySelector('button')?.focus()}
    }}/>
    {activeFilters.query&&<button className="icon" aria-label="Clear search" onClick={()=>{handleSearch('');searchRef.current?.focus()}}><X size={15}/></button>}
    <span className="shortcut" aria-hidden="true">/</span>
   </div>
   {searchFocus&&suggestions.length>0&&<div ref={resultGroup} className="suggestions" role="group" aria-label="Matching players">
    {suggestions.map(p=><button key={p.key} onClick={()=>showProfile(p)}><strong>{p.name}</strong><small>{clubLabel(p)}, {family(p)}, {num(minutes(p))} minutes</small></button>)}
    <button className="text-button" onClick={()=>{searchRef.current?.focus();navigate('explorer')}}>View all matches</button>
   </div>}
  </div><DatasetSelect value={dataset} onChange={switchDataset}/></div></header>
 <div className="historical-strip"><span>{dataset==='sb'?'StatsBomb Open Data':'Data Source: American Soccer Analysis (ASA)'}</span></div>
 <div className="notice" role="status" aria-live="polite">{notice&&<div>{notice}<button className="icon" aria-label="Dismiss message" onClick={()=>setNotice('')}><X size={17}/></button></div>}</div>
 {profile?<Profile player={profile} onBack={back} notes={notes[profile.key]||''} setNote={n=>updateNote(profile,n)} setStage={s=>updateStage(profile,s)} onExplain={openExplain} {...actions}/>:view==='explorer'?<Explorer dataset={dataset} filters={activeFilters} updateFilters={updateFilters} rows={rows} page={pages[dataset]} setPage={p=>{setPages(old=>({...old,[dataset]:p}));window.scrollTo(0,0)}} onExplain={openExplain} {...actions}/>:view==='comparison'?<Comparison players={chosen} onRemove={toggleCompare} onExplore={()=>navigate('explorer')} onProfile={showProfile} onExplain={openExplain}/>:view==='shortlist'?<Shortlist players={data.players} items={shortlisted} notes={notes} onStage={updateStage} onRemove={removeShortlist} onNote={updateNote} onProfile={showProfile} onCompare={toggleCompare} selected={selected} dataset={briefTrack} brief={brief} setBrief={setBrief} setDataset={d=>{setBriefTrack(d);setBrief(defaultFilters)}} onApply={()=>{setDataset(briefTrack);setFilters(old=>({...old,[briefTrack]:brief}));setPages(old=>({...old,[briefTrack]:1}));navigate('explorer')}}/>:<ResearchLab data={data} onExplain={openExplain}/>}
 <footer><span>Independent football recruitment research by Muhammad Rauf</span><span>Session-only workspace</span><div className="credits"><img src="/statsbomb-logo.png" alt="StatsBomb"/><span>StatsBomb Open Data</span><span>Data Source: American Soccer Analysis (ASA)</span></div></footer>
 <nav className="mobile-nav" aria-label="Mobile navigation">{navs.map(n=><button key={n.id} aria-current={view===n.id&&!profile?'page':undefined} className={view===n.id?'active':''} onClick={()=>navigate(n.id)}><n.icon size={20}/><span>{n.mobile}{count(n.id)>0?` (${count(n.id)})`:''}</span></button>)}</nav>
 {explain&&entry&&<MetricDialog entry={entry} detail={explain} close={closeExplain}/>}</>;
}
export function App(){const [data,setData]=useState<Data|null>(null);const [error,setError]=useState(false);const [attempt,setAttempt]=useState(0);useEffect(()=>{let active=true;setError(false);loadData().then(d=>{if(active)setData(d)}).catch(()=>{if(active)setError(true)});return()=>{active=false}},[attempt]);if(!data)return <main className="loading"><img src="/blangkon-logo.png" alt="Blangkon Football"/><h1>ContextScout</h1>{error?<><h2>Verified data unavailable</h2><p>The local dataset could not be verified. No player records can be displayed.</p><button className="primary" onClick={()=>setAttempt(a=>a+1)}>Retry verification</button></>:<p role="status">Verifying historical datasets…</p>}</main>;return <Workspace data={data}/>}

