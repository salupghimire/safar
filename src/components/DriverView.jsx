import {useEffect,useRef,useState} from 'react'; import {motion} from 'framer-motion'; import {X,Play,Pause,SkipForward,Megaphone,Eye} from 'lucide-react'
import {vehicles} from '../data/vehicles.js'; import {honk} from './Vehicles.jsx'; import Drive from './Drive.jsx'
export default function DriverView({p,vehicle,onClose}){
 const [view,setView]=useState('cabin'),api=useRef({}),tr=useRef(''),v=vehicles.find(x=>x.id===vehicle)||vehicles[1],playing=p.state==='playing'
 tr.current=p.title
 useEffect(()=>{const k=e=>e.key==='Escape'&&onClose();window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose])
 return(<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} role="dialog" aria-modal="true" aria-label={`Driver seat, ${v.label}`} className="fixed inset-0 z-[55] bg-night">
 <Drive vehicle={vehicle} view={view} titleRef={tr} api={api}/>
 <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 sm:p-4"><p className="rounded-full bg-night/70 px-4 py-2 text-sm">{v.label} · {view==='cabin'?'driver seat':'road view'}</p>
 <div className="flex gap-2"><button onClick={()=>setView(x=>x==='cabin'?'chase':'cabin')} className="flex items-center gap-2 rounded-full bg-night/70 px-4 py-2 text-sm hover:bg-maroon"><Eye size={16}/>{view==='cabin'?'Road view':'Cabin view'}</button>
 <button onClick={onClose} className="flex items-center gap-2 rounded-full bg-night/70 px-4 py-2 text-sm hover:bg-maroon"><X size={16}/>Back</button></div></div>
 <div className="absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 px-4 text-center">
 <p className="max-w-md truncate rounded-full bg-night/60 px-4 py-1 font-display text-base md:text-xl">{p.title||'Loading…'}</p>
 <div className="flex items-center gap-3"><button aria-label={playing?'Pause':'Play'} onClick={()=>playing?p.pause():p.play()} className="rounded-full bg-amber p-3.5 text-night">{playing?<Pause/>:<Play/>}</button>
 <button aria-label="Next song" onClick={p.next} className="rounded-full border border-gold/60 bg-night/60 p-3.5"><SkipForward/></button>
 <button onClick={()=>honk(v)} className="flex items-center gap-2 rounded-full bg-maroon px-5 py-3.5"><Megaphone size={18}/>Horn</button></div>
 <p className="text-[11px] text-cream/60">Simulated ride for fun. Use while parked or as a passenger — not driving guidance.</p></div></motion.div>)}
