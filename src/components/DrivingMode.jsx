import {useEffect,useState,useRef} from 'react'; import {motion} from 'framer-motion'
import {Play,Pause,SkipForward,SkipBack,Volume2,VolumeX,X,Megaphone} from 'lucide-react'; import {vehicles} from '../data/vehicles.js'; import {honk} from './Vehicles.jsx'
export default function DrivingMode({p,vehicle,vol,setVol,muted,setMuted,onClose}){
 const [ok,setOk]=useState(false),[wake,setWake]=useState('off'),lock=useRef(null),playing=p.state==='playing'
 useEffect(()=>{const k=e=>e.key==='Escape'&&onClose();window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose])
 useEffect(()=>{if(!ok)return;let dead=false
  const get=async()=>{try{if(!('wakeLock' in navigator)){setWake('unsupported');return}const l=await navigator.wakeLock.request('screen');if(dead){l.release();return}lock.current=l;setWake('on')}catch{setWake('unsupported')}}
  get();const vis=()=>document.visibilityState==='visible'&&get();document.addEventListener('visibilitychange',vis)
  return()=>{dead=true;document.removeEventListener('visibilitychange',vis);lock.current?.release?.();lock.current=null}},[ok])
 const v=vehicles.find(x=>x.id===vehicle)||vehicles[1]
 const Big=({l,f,children,main})=><button aria-label={l} onClick={f} className={`flex items-center justify-center rounded-full transition active:scale-95 ${main?'h-24 w-24 bg-amber text-night sm:h-32 sm:w-32':'h-16 w-16 border sm:h-20 sm:w-20 border border-gold/50 hover:bg-cream/10'}`}>{children}</button>
 return(<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} role="dialog" aria-modal="true" aria-label="Driving Mode" className="keep-dark fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-night p-4 sm:p-6">
 <button onClick={onClose} className="flex w-fit items-center gap-2 self-end rounded-full border border-gold/50 px-5 py-3 text-lg"><X size={22}/>Exit</button>
 {!ok?<div className="m-auto max-w-md text-center"><h2 className="font-display text-3xl">Before you start</h2>
 <p className="mt-4 text-cream/80">Set up Driving Mode while parked, or let a passenger use it. Never browse, tap or type while the vehicle is moving. Driving Mode does not make using a screen while driving safe or legal.</p>
 <button onClick={()=>setOk(true)} className="mt-8 rounded-full bg-amber px-8 py-4 text-lg font-medium text-night">I understand</button></div>
 :<div className="m-auto flex w-full max-w-xl flex-col items-center gap-8 text-center">
 <div className="min-w-0 max-w-full"><p className="truncate font-display text-2xl md:text-4xl">{p.title||'Nothing playing'}</p><p className="mt-1 truncate text-cream/60">{p.author} {p.state==='buffering'&&'· loading'}</p></div>
 <div className="flex items-center gap-3 sm:gap-5"><Big l="Previous" f={p.prev}><SkipBack size={30}/></Big>
 <Big main l={playing?'Pause':'Play'} f={()=>playing?p.pause():p.play()}>{playing?<Pause size={52}/>:<Play size={52}/>}</Big><Big l="Next" f={p.next}><SkipForward size={30}/></Big></div>
 <div className="flex items-center gap-4"><button onClick={()=>honk(v)} className="flex h-16 items-center gap-2 rounded-full bg-maroon px-7 text-lg"><Megaphone size={22}/>Horn · {v.label}</button>
 <button aria-label={muted?'Unmute':'Mute'} onClick={()=>setMuted(!muted)} className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/50">{muted?<VolumeX/>:<Volume2/>}</button></div>
 <input aria-label="Volume" type="range" min="0" max="100" value={vol} onChange={e=>setVol(+e.target.value)} className="h-3 w-full accent-amber"/>
 <p className="text-xs text-cream/50">{wake==='on'?'Screen will stay awake.':wake==='unsupported'?'Keep-awake is not supported here; your screen may dim. Adjust your device sleep settings if needed.':''}</p></div>}
 </motion.div>)}
