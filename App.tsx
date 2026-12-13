import { useEffect, useMemo, useState } from 'react';
import { Activity as ActivityIcon, CalendarDays, Check, ChevronRight, Clock3, Footprints, History, House, Plus, Settings, Utensils, Users, X } from 'lucide-react';
import { supabase, type Activity, type Profile } from './lib';

const avatars = ['🐕','🐈','🐸','🐼','🦁','🦄','🦊','🐧','🐨','🐻'];
const slots = { meal: ['Breakfast','Dinner'], walk: ['Morning walk','Afternoon walk','Evening walk'] } as const;
const today = () => new Date().toLocaleDateString('en-CA');
const timeNow = () => new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});

export default function App() {
  const [profiles,setProfiles] = useState<Profile[]>([]);
  const [activities,setActivities] = useState<Activity[]>([]);
  const [active,setActive] = useState<Profile|null>(null);
  const [tab,setTab] = useState<'home'|'history'|'family'>('home');
  const [modal,setModal] = useState<'profile'|'activity'|null>(null);
  const [kind,setKind] = useState<'meal'|'walk'>('walk');
  const [slot,setSlot] = useState('Morning walk');
  const [note,setNote] = useState('');
  const [name,setName] = useState('');
  const [avatar,setAvatar] = useState(avatars[0]);
  const [busy,setBusy] = useState(false);
  const [setupMissing,setSetupMissing] = useState(!supabase);
  const [notice,setNotice] = useState('');

  useEffect(() => {
    if (!supabase) return;
    const start = async () => {
      await supabase!.auth.signInAnonymously();
      await refresh();
      const saved = localStorage.getItem('goodboy-profile');
      if (saved) setActive(profiles.find(p=>p.id===saved) ?? null);
    };
    start();
    const channel = supabase!.channel('goodboy-live').on('postgres_changes',{event:'*',schema:'public',table:'activities'},()=>refresh()).on('postgres_changes',{event:'*',schema:'public',table:'profiles'},()=>refresh()).subscribe();
    return ()=>{ supabase!.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  useEffect(()=>{ const saved=localStorage.getItem('goodboy-profile'); if(saved && profiles.length) setActive(profiles.find(p=>p.id===saved)??null); },[profiles]);

  async function refresh(){
    if(!supabase) return;
    const [p,a]=await Promise.all([supabase.from('profiles').select('*').order('created_at'),supabase.from('activities').select('*').order('done_at')]);
    if(!p.error) setProfiles(p.data as Profile[]);
    if(!a.error) setActivities(a.data as Activity[]);
  }
  const todays = useMemo(()=>activities.filter(a=>a.activity_date===today()),[activities]);
  const getActivity=(k:'meal'|'walk',s:string)=>todays.find(a=>a.kind===k && a.slot===s);
  const profileFor=(id:string)=>profiles.find(p=>p.id===id);
  const completedMeals=slots.meal.filter(s=>getActivity('meal',s)).length;
  const completedWalks=slots.walk.filter(s=>getActivity('walk',s)).length;

  function openActivity(k:'meal'|'walk',s:string){setKind(k);setSlot(s);setNote('');setModal('activity');}
  async function saveProfile(){
    if(!name.trim()) return;
    if(!supabase){setNotice('Connect Supabase to save shared family profiles.');return;}
    setBusy(true);
    const {data,error}=await supabase.from('profiles').insert({name:name.trim(),avatar}).select().single();
    setBusy(false);
    if(error){setNotice(error.message);return;}
    const p=data as Profile; setProfiles(old=>[...old,p]); setActive(p); localStorage.setItem('goodboy-profile',p.id); setName(''); setModal(null);
  }
  async function saveActivity(){
    if(!active || !supabase) {setNotice('Choose a profile and connect Supabase first.');return;}
    setBusy(true);
    const {error}=await supabase.from('activities').insert({activity_date:today(),kind,slot,done_at:new Date().toISOString(),profile_id:active.id,note:note.trim()||null});
    setBusy(false);
    if(error){setNotice(error.message);return;}
    await refresh();setModal(null);setNotice('Activity saved. Good boy!');
  }
  function chooseProfile(p:Profile){setActive(p);localStorage.setItem('goodboy-profile',p.id);setModal(null);}

  return <div className="app-shell">
    <header className="topbar"><div><div className="eyebrow">FAMILY CARE</div><h1>Good Boy<span className="paw"> ·</span></h1></div><button className="icon-btn" aria-label="Settings" onClick={()=>setModal('profile')}><Settings size={19}/></button></header>
    {tab==='home' && <main>
      <section className="hero"><div className="hero-copy"><span className="eyebrow light">{new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</span><h2>A good day<br/>starts here.</h2><p>Little things, lovingly taken care of.</p></div><div className="hero-dog" aria-hidden="true">🐕</div></section>
      <div className="profile-line"><span>{active ? <><span className="avatar-mini">{active.avatar}</span> Recording as <b>{active.name}</b></> : 'Choose who is using the app'}</span><button className="text-btn" onClick={()=>setModal('profile')}>{active?'Change':'Choose profile'}</button></div>
      <section className="summary-grid"><div className="summary-card"><Utensils size={17}/><strong>{completedMeals}/2</strong><span>Meals</span></div><div className="summary-card"><Footprints size={18}/><strong>{completedWalks}/3</strong><span>Walks</span></div></section>
      <section className="section"><div className="section-heading"><h3>Meals</h3><span>{completedMeals} of 2</span></div>{slots.meal.map((s,i)=>{const a=getActivity('meal',s);const p=a&&profileFor(a.profile_id);return <button className={`activity-row ${a?'is-done':''}`} key={s} onClick={()=>!a&&openActivity('meal',s)}><span className="status">{a?<Check size={16}/>:<span/>}</span><span className="row-main"><b>{s}</b><small>{a?`${new Date(a.done_at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})} · by ${p?.name??'Family member'}`:'Not recorded yet'}</small></span>{a?<span className="row-avatar">{p?.avatar??'🐾'}</span>:<span className="pending">Pending</span>}<ChevronRight size={17}/></button>})}</section>
      <section className="section"><div className="section-heading"><h3>Walks</h3><span>{completedWalks} of 3</span></div>{slots.walk.map(s=>{const a=getActivity('walk',s);const p=a&&profileFor(a.profile_id);return <button className={`activity-row ${a?'is-done':''}`} key={s} onClick={()=>!a&&openActivity('walk',s)}><span className="status">{a?<Check size={16}/>:<span/>}</span><span className="row-main"><b>{s}</b><small>{a?`${new Date(a.done_at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})} · walked by ${p?.name??'Family member'}`:'Not recorded yet'}</small></span>{a?<span className="row-avatar">{p?.avatar??'🐾'}</span>:<span className="pending">Pending</span>}<ChevronRight size={17}/></button>})}</section>
      <button className="primary wide" onClick={()=>openActivity('walk',slots.walk.find(s=>!getActivity('walk',s))??'Morning walk')}><Plus size={18}/> Add activity</button>
    </main>}
    {tab==='history' && <main><div className="page-title"><span className="eyebrow">THE ROUTINE</span><h2>History</h2><p>Every little thing, all in one place.</p></div>{[...new Set(activities.map(a=>a.activity_date))].sort((a,b)=>b.localeCompare(a)).map(day=><section className="history-day" key={day}><h3>{new Date(day+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</h3>{activities.filter(a=>a.activity_date===day).map(a=>{const p=profileFor(a.profile_id);return <div className="history-item" key={a.id}><span>{a.kind==='meal'?'🍽️':'🚶'}</span><div><b>{a.slot}</b><small>{new Date(a.done_at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})} · {p?.name??'Family member'}{a.note?` · “${a.note}”`:''}</small></div></div>})}</section>)}{activities.length===0&&<div className="empty">Your family's activity history will appear here.</div>}</main>}
    {tab==='family' && <main><div className="page-title"><span className="eyebrow">YOUR LITTLE TEAM</span><h2>Our family</h2><p>Everyone who helps take care of the good boy.</p></div><button className="add-member" onClick={()=>setModal('profile')}><span className="add-icon"><Plus/></span><span><b>Add a family member</b><small>Choose a name and a fun avatar</small></span><ChevronRight/></button>{profiles.map(p=><button className={`member-row ${active?.id===p.id?'selected':''}`} key={p.id} onClick={()=>chooseProfile(p)}><span className="member-avatar">{p.avatar}</span><span><b>{p.name}</b><small>{active?.id===p.id?'Currently selected':'Family member'}</small></span>{active?.id===p.id&&<Check size={18}/>}</button>)}</main>}
    <nav className="bottom-nav"><button className={tab==='home'?'active':''} onClick={()=>setTab('home')}><House/><span>Home</span></button><button className={tab==='history'?'active':''} onClick={()=>setTab('history')}><History/><span>History</span></button><button className={tab==='family'?'active':''} onClick={()=>setTab('family')}><Users/><span>Family</span></button></nav>
    {notice&&<div className="toast" onClick={()=>setNotice('')}>{notice}<X size={15}/></div>}
    {modal&&<div className="scrim" onClick={()=>setModal(null)}><div className="sheet" onClick={e=>e.stopPropagation()}><div className="sheet-head"><h2>{modal==='profile'?'Who’s taking care today?':`Add ${kind==='meal'?'a meal':'a walk'}`}</h2><button className="icon-btn" onClick={()=>setModal(null)}><X/></button></div>
      {modal==='profile'?<><p className="muted">Choose your avatar and enter your name. No password or email needed.</p><div className="avatar-grid">{avatars.map(a=><button className={avatar===a?'chosen':''} key={a} onClick={()=>setAvatar(a)}>{a}</button>)}</div><label>Your name<input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Matteo" maxLength={24}/></label><button className="primary wide" disabled={!name.trim()||busy||setupMissing} onClick={saveProfile}>{busy?'Saving…':'Create profile'}</button>{profiles.length>0&&<div className="existing"><span className="eyebrow">OR SELECT A PROFILE</span>{profiles.map(p=><button key={p.id} onClick={()=>chooseProfile(p)}>{p.avatar} {p.name}</button>)}</div>}</>:<><div className="segmented">{(['meal','walk'] as const).map(k=><button className={kind===k?'selected':''} key={k} onClick={()=>{setKind(k);setSlot(slots[k][0]);}}>{k==='meal'?'Meal':'Walk'}</button>)}</div><label>{kind==='meal'?'Meal':'Walk'} type<select value={slot} onChange={e=>setSlot(e.target.value)}>{slots[kind].map(s=><option key={s}>{s}</option>)}</select></label><div className="time-field"><Clock3/><span>Time</span><b>{timeNow()}</b><small>Recorded automatically</small></div><label>Note (optional)<textarea value={note} onChange={e=>setNote(e.target.value)} placeholder={kind==='meal'?'e.g. ate everything!':'e.g. lovely walk in the park'} rows={3}/></label><div className="who-field"><span>Recorded by</span><b>{active?`${active.avatar} ${active.name}`:'Choose a family profile first'}</b><button className="text-btn" onClick={()=>setModal('profile')}>Change</button></div><button className="primary wide" disabled={!active||busy||setupMissing} onClick={saveActivity}>{busy?'Saving…':'Confirm activity'}</button></>}
    </div></div>}
    {setupMissing&&<div className="setup-note"><b>One setup step left</b><span>Connect the shared database to enable family profiles and live syncing. See SETUP.md in the project.</span></div>}
  </div>;
}
