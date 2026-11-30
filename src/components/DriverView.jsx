import {Component,Suspense,lazy,useEffect,useRef,useState} from 'react'; import {motion} from 'framer-motion'
import {X,Play,Pause,SkipForward,Megaphone,Eye,ChevronLeft,ChevronRight,ChevronUp,Square,ChevronDown} from 'lucide-react'
import {vehicles} from '../data/vehicles.js'; import {honk} from './Vehicles.jsx'; import Drive from './Drive.jsx'; import useDriveInput from '../game/useDriveInput.js'
const Drive3D=lazy(()=>import('./Drive3D.jsx')) // three.js loads only when the driver view opens
class Boundary extends Component{state={bad:false};static getDerivedStateFromError(){return{bad:true}};componentDidCatch(e){console.error('SAFAR: 3D view failed to load, using the 2D view.',e);this.props.onFail&&this.props.onFail()};render(){return this.state.bad?null:this.props.children}}
const VIEWS=['3d','cabin','chase'],NAMES={'3d':'3D view',cabin:'Cabin view',chase:'Road view'}
const Key=({k,children})=><span className="flex items-center gap-1.5"><kbd className="rounded border border-gold/50 bg-night/80 px-1.5 py-0.5 text-[11px] font-medium">{k}</kbd>{children}</span>
export default function DriverView({p,vehicle,onClose}){
 const [view,setView]=useState('3d'),tr=useRef(''),{input,bind}=useDriveInput(true),v=vehicles.find(x=>x.id===vehicle)||vehicles[1],playing=p.state==='playing'
 tr.current=p.title
 useEffect(()=>{const k=e=>e.key==='Escape'&&onClose();window.addEventListener('keydown',k);const o=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{window.removeEventListener('keydown',k);document.body.style.overflow=o}},[onClose])
 const pad='flex select-none touch-none items-center justify-center rounded-full border border-gold/50 bg-night/55 text-cream active:bg-amber active:text-night'
 return(<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} role="dialog" aria-modal="true" aria-label={`Driver seat, ${v.label}`} className="fixed inset-0 z-[55] bg-night" style={{touchAction:'none',overscrollBehavior:'none'}}>
 {view==='3d'?<Boundary onFail={()=>setView('cabin')}><Suspense fallback={<div className="absolute inset-0 grid place-items-center text-sm text-cream/70">Loading 3D scene…</div>}><Drive3D vehicle={vehicle} input={input} onFail={()=>setView('cabin')}/></Suspense></Boundary>:<Drive vehicle={vehicle} view={view} titleRef={tr} input={input}/>}
 <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 sm:p-4"><p className="min-w-0 flex-1 truncate rounded-full bg-night/70 px-4 py-2 text-sm">{v.label} · {p.title||'Loading…'}</p>
 <div className="flex shrink-0 gap-2"><button onClick={()=>setView(x=>VIEWS[(VIEWS.indexOf(x)+1)%VIEWS.length])} aria-label={'Switch to '+NAMES[VIEWS[(VIEWS.indexOf(view)+1)%VIEWS.length]].toLowerCase()} className="flex items-center gap-2 rounded-full bg-night/70 px-3 py-2 text-sm hover:bg-maroon"><Eye size={16}/><span className="hidden sm:inline">{NAMES[VIEWS[(VIEWS.indexOf(view)+1)%VIEWS.length]]}</span></button>
 <button onClick={onClose} aria-label="Back to SAFAR" className="flex items-center gap-2 rounded-full bg-night/70 px-3 py-2 text-sm hover:bg-maroon"><X size={16}/><span className="hidden sm:inline">Back</span></button></div></div>
 <div className="absolute right-3 top-16 flex gap-2 sm:right-4"><button aria-label={playing?'Pause':'Play'} onClick={()=>playing?p.pause():p.play()} className="flex h-11 w-11 items-center justify-center rounded-full bg-amber text-night">{playing?<Pause size={18}/>:<Play size={18}/>}</button>
 <button aria-label="Next song" onClick={p.next} className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/60 bg-night/60"><SkipForward size={18}/></button>
 <button aria-label="Horn" onClick={()=>honk(v)} className="flex h-11 w-11 items-center justify-center rounded-full bg-maroon"><Megaphone size={18}/></button></div>
 <div className="kb-guide absolute inset-x-0 bottom-4 justify-center"><div className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-full bg-night/70 px-5 py-2 text-xs text-cream/80"><Key k="W">Accelerate</Key><Key k="A / D">Steer</Key><Key k="S">Slow</Key><Key k="Space">Brake</Key></div></div>
 <div className="touch-ctl absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 items-end gap-3 sm:left-5">
 <button {...bind('left')} aria-label="Steer left (hold)" className={`${pad} h-[72px] w-[72px]`}><ChevronLeft size={34}/></button>
 <button {...bind('right')} aria-label="Steer right (hold)" className={`${pad} h-[72px] w-[72px]`}><ChevronRight size={34}/></button></div>
 <div className="touch-ctl absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 items-end gap-3 sm:right-5">
 <div className="flex flex-col items-center gap-3"><button {...bind('slow')} aria-label="Slow down (hold)" className={`${pad} h-12 w-12`}><ChevronDown size={22}/></button>
 <button {...bind('brake')} aria-label="Brake (hold)" className={`${pad} h-[68px] w-[68px] border-red-400/60`}><Square size={22} fill="currentColor"/></button></div>
 <button {...bind('throttle')} aria-label="Accelerate (hold)" className={`${pad} h-[92px] w-[92px] border-amber/70`}><ChevronUp size={44}/></button></div></motion.div>)}
