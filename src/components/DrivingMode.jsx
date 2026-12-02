import {useEffect,useState,useRef} from 'react'; import {motion} from 'framer-motion'
import {Play,Pause,SkipForward,SkipBack,Volume2,VolumeX,X,Megaphone} from 'lucide-react'; import {vehicles} from '../data/vehicles.js'; import {honk} from './Vehicles.jsx'
const FM=n=>90+n*5.3
// Driving Mode: the vintage radio (stations = song languages) with big, easy controls.
export default function DrivingMode({p,vehicle,vol,setVol,muted,setMuted,lang,setLang,languages=[],onClose}){
 const [ok,setOk]=useState(false),[wake,setWake]=useState('off'),[tune,setTune]=useState(false),lock=useRef(null),playing=p.state==='playing'
 useEffect(()=>{const k=e=>e.key==='Escape'&&onClose();window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose])
 useEffect(()=>{if(!ok)return;setTune(true);const t=setTimeout(()=>setTune(false),900);return()=>clearTimeout(t)},[lang,ok])
 useEffect(()=>{if(!ok)return;let dead=false
  const get=async()=>{try{if(!('wakeLock' in navigator)){setWake('unsupported');return}const l=await navigator.wakeLock.request('screen');if(dead){l.release();return}lock.current=l;setWake('on')}catch{setWake('unsupported')}}
  get();const vis=()=>document.visibilityState==='visible'&&get();document.addEventListener('visibilitychange',vis)
  return()=>{dead=true;document.removeEventListener('visibilitychange',vis);lock.current?.release?.();lock.current=null}},[ok])
 const v=vehicles.find(x=>x.id===vehicle)||vehicles[1],idx=Math.max(0,languages.indexOf(lang))
 const Big=({l,f,children,main})=><button aria-label={l} onClick={f} className={`flex items-center justify-center rounded-full transition active:scale-95 ${main?'h-24 w-24 bg-amber text-night sm:h-32 sm:w-32':'h-16 w-16 border sm:h-20 sm:w-20 border border-gold/50 hover:bg-cream/10'}`}>{children}</button>
 return(<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} role="dialog" aria-modal="true" aria-label="Driving Mode" className="keep-dark fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-night p-4 sm:p-6">
 <button onClick={onClose} className="flex w-fit items-center gap-2 self-end rounded-full border border-gold/50 px-5 py-3 text-lg"><X size={22}/>Exit</button>
 {!ok?<div className="m-auto max-w-md text-center"><h2 className="font-display text-3xl">Before you start</h2>
 <p className="mt-4 text-cream/80">Set up Driving Mode while parked, or let a passenger use it. Never browse, tap or type while the vehicle is moving. Driving Mode does not make using a screen while driving safe or legal.</p>
 <button onClick={()=>setOk(true)} className="mt-8 rounded-full bg-amber px-8 py-4 text-lg font-medium text-night">I understand</button></div>
 :<div className="m-auto flex w-full max-w-2xl flex-col items-center gap-6 py-4 text-center sm:gap-8">
 <div className="w-full rounded-3xl border-2 border-gold/50 p-4 text-left shadow-xl sm:p-5" style={{background:'linear-gradient(#4a2e1a,#2f1c10)'}}><div className="grid gap-4 md:grid-cols-[1fr_auto]">
  <div className="min-w-0"><p className="text-xs uppercase tracking-[.3em] text-gold">Vintage radio</p>
   <div className="relative mt-2 h-14 rounded-lg bg-[#e9d9b0] px-3 pt-2 text-[#3a2416] sm:h-16" aria-hidden="true"><div className="flex justify-between text-[10px] font-semibold">{languages.map((l,i)=><span key={l}>{FM(i).toFixed(1)}</span>)}</div><div className="absolute bottom-2 left-3 right-3 h-px bg-[#3a2416]/50"/><div className="absolute bottom-1 h-9 w-0.5 bg-red-700 transition-[left] duration-700 ease-out sm:h-10" style={{left:`calc(${(languages.length>1?idx/(languages.length-1):0)*100}% * .94 + 3%)`}}/></div>
   <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Stations">{languages.map(l=><button key={l} onClick={()=>setLang&&setLang(l)} aria-pressed={lang===l} className={`rounded-full border px-4 py-1.5 text-sm ${lang===l?'border-amber bg-amber text-night':'border-gold/50 text-cream/90 hover:bg-cream/10'}`}>{l}</button>)}</div>
   <p className="mt-4 min-h-[3rem] break-words font-display text-lg text-cream sm:text-xl" role="status">{tune?<span className="tuning">Tuning…</span>:p.title||'Nothing playing'}</p>
   <p className="truncate text-xs text-cream/60">{p.author}{p.state==='buffering'&&' · loading'}</p>
   <p className="text-xs uppercase tracking-widest text-gold">{lang} · FM {FM(idx).toFixed(1)} · {playing?'on air':'standby'}</p></div>
  <div className="hidden flex-col items-center gap-3 md:flex" aria-hidden="true"><div className="h-20 w-40 rounded-xl" style={{background:'repeating-linear-gradient(90deg,#1e120a 0 3px,#3a2416 3px 7px)',border:'2px solid #c9a24a'}}/>
   <div className="flex gap-4">{[0,1].map(i=><div key={i} className="grid h-10 w-10 place-items-center rounded-full border-2 border-[#c9a24a] bg-[#1e120a] transition-transform duration-700" style={{transform:`rotate(${(i?vol*2.4:idx*55)-60}deg)`}}><span className="h-3.5 w-0.5 -translate-y-1.5 bg-[#ffb547]"/></div>)}</div></div></div></div>
 <div className="flex items-center gap-3 sm:gap-5"><Big l="Previous" f={p.prev}><SkipBack size={30}/></Big>
 <Big main l={playing?'Pause':'Play'} f={()=>playing?p.pause():p.play()}>{playing?<Pause size={52}/>:<Play size={52}/>}</Big><Big l="Next" f={p.next}><SkipForward size={30}/></Big></div>
 <div className="flex items-center gap-4"><button onClick={()=>honk(v)} className="flex h-16 items-center gap-2 rounded-full bg-maroon px-7 text-lg"><Megaphone size={22}/>Horn · {v.label}</button>
 <button aria-label={muted?'Unmute':'Mute'} onClick={()=>setMuted(!muted)} className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/50">{muted?<VolumeX/>:<Volume2/>}</button></div>
 <input aria-label="Volume" type="range" min="0" max="100" value={vol} onChange={e=>setVol(+e.target.value)} className="h-3 w-full accent-amber"/>
 <p className="text-xs text-cream/50">{wake==='on'?'Screen will stay awake.':wake==='unsupported'?'Keep-awake is not supported here; your screen may dim. Adjust your device sleep settings if needed.':''}</p></div>}
 </motion.div>)}
