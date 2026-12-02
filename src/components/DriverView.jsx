import {lazy,Suspense,useEffect,useRef,useState} from 'react'; import {AnimatePresence,motion} from 'framer-motion'
import {X,Play,Pause,SkipForward,Megaphone,Zap,Eye,ChevronLeft,ChevronRight,ChevronUp,Square,ChevronDown,CloudRain,CloudFog,Sun,Moon,Sunset,Cloud,Gamepad2,Smartphone,ArrowLeftRight} from 'lucide-react'
import {vehicles} from '../data/vehicles.js'; import {honk} from './Vehicles.jsx'; import useDriveInput from '../game/useDriveInput.js'; import Boarding from './Boarding.jsx'
import {DEFAULT_TOD,DEFAULT_WEATHER} from '../sim/themes.js'
const Drive3D=lazy(()=>import('./Drive3D.jsx'))
const webglOK=()=>{try{const c=document.createElement('canvas');return !!((window.WebGL2RenderingContext&&c.getContext('webgl2'))||c.getContext('webgl'))}catch{return false}}
const Key=({k,children})=><span className="flex items-center gap-1.5"><kbd className="rounded border border-gold/50 bg-night/80 px-1.5 py-0.5 text-[11px] font-medium">{k}</kbd>{children}</span>
const TOD=['night','dusk','day'],WX=['clear','rain','fog']
export default function DriverView({p,vehicle,onClose}){
 const [use3D,setUse3D]=useState(()=>webglOK()),[view,setView]=useState('chase'),[tod,setTod]=useState(DEFAULT_TOD[vehicle]||'night'),[wx,setWx]=useState(DEFAULT_WEATHER[vehicle]||'clear')
 const [boarding,setBoarding]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches),done=useRef(()=>setBoarding(false))
 const tr=useRef(''),wheel=useRef(null),{input,bind,rev,toggleRev,mode,setMode,tiltMsg,flipped,flipTilt}=useDriveInput(true),v=vehicles.find(x=>x.id===vehicle)||vehicles[1],playing=p.state==='playing'
 tr.current=p.title
 useEffect(()=>{const k=e=>{if(e.key==='Escape')onClose();if(e.code==='KeyC'&&!e.repeat)setView(x=>x==='chase'?'cabin':'chase')};window.addEventListener('keydown',k);const o=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{window.removeEventListener('keydown',k);document.body.style.overflow=o}},[onClose])
 useEffect(()=>{if(mode!=='tilt')return;const i=setInterval(()=>{if(wheel.current)wheel.current.style.transform=`rotate(${(input.current.steer||0)*80}deg)`},60);return()=>clearInterval(i)},[mode,input])
 const pad='flex select-none touch-none items-center justify-center rounded-full border border-gold/50 bg-night/55 text-cream active:bg-amber active:text-night'
 const chip='flex items-center gap-2 rounded-full bg-night/70 px-3 py-2 text-sm hover:bg-maroon',tab='flex h-10 w-10 items-center justify-center rounded-full'
 const bottom='bottom-[max(1rem,env(safe-area-inset-bottom))]'
 const TIcon={night:Moon,dusk:Sunset,day:Sun}[tod],WIcon={clear:Cloud,rain:CloudRain,fog:CloudFog}[wx]
 const cycle=(arr,cur,set)=>set(arr[(arr.indexOf(cur)+1)%arr.length])
 return(<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} role="dialog" aria-modal="true" aria-label={`Driver seat, ${v.label}`} className="fixed inset-x-0 top-0 z-[55] overflow-hidden bg-night" style={{height:'100dvh',touchAction:'none',overscrollBehavior:'none'}}>
 {use3D?<Suspense fallback={<p className="absolute inset-0 grid place-items-center text-sm text-cream/70">Loading the road…</p>}>
  <Drive3D vehicle={vehicle} view={view} input={input} titleRef={tr} tod={tod} weather={wx} onFail={()=>setUse3D(false)}/></Suspense>
  :<div className="absolute inset-0 grid place-items-center p-6 text-center"><div><p className="font-display text-2xl">3D driving needs WebGL</p><p className="mx-auto mt-2 max-w-sm text-sm text-cream/70">This browser or device could not start the 3D scene. Try the latest Chrome or Safari and make sure hardware acceleration is on.</p><button onClick={onClose} className="mt-6 rounded-full bg-amber px-6 py-3 font-medium text-night">Back to SAFAR</button></div></div>}
 <AnimatePresence>{boarding&&use3D&&<Boarding key="board" vehicle={vehicle} onDone={done.current}/>}</AnimatePresence>
 <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2 pt-[max(.5rem,env(safe-area-inset-top))] sm:p-4"><p className="min-w-0 flex-1 truncate rounded-full bg-night/70 px-3 py-2 text-xs sm:px-4 sm:text-sm">{v.label} · {p.title||'Loading…'}</p>
  <div className="flex shrink-0 gap-1.5 sm:gap-2">
   <button onClick={()=>setView(x=>x==='chase'?'cabin':'chase')} aria-label={view==='chase'?'Switch to cabin camera':'Switch to chase camera'} className={chip}><Eye size={16}/><span className="hidden sm:inline">{view==='chase'?'Cabin':'Chase'} (C)</span></button>
   {use3D&&<><button onClick={()=>cycle(WX,wx,setWx)} aria-label={`Weather: ${wx}. Change weather`} className={chip}><WIcon size={16}/><span className="hidden md:inline capitalize">{wx}</span></button>
   <button onClick={()=>cycle(TOD,tod,setTod)} aria-label={`Time of day: ${tod}. Change time of day`} className={chip}><TIcon size={16}/><span className="hidden md:inline capitalize">{tod}</span></button></>}
   <button onClick={onClose} aria-label="Back to SAFAR" className={chip}><X size={16}/><span className="hidden sm:inline">Back</span></button></div></div>
 <div className="absolute right-2 top-[3.6rem] flex gap-2 pt-[env(safe-area-inset-top)] sm:right-4 sm:top-[4.4rem]"><button aria-label={playing?'Pause':'Play'} onClick={()=>playing?p.pause():p.play()} className="flex h-10 w-10 items-center justify-center rounded-full bg-amber text-night sm:h-11 sm:w-11">{playing?<Pause size={18}/>:<Play size={18}/>}</button>
  <button aria-label="Next song" onClick={p.next} className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/60 bg-night/60 sm:h-11 sm:w-11"><SkipForward size={18}/></button></div>
 <button aria-label="Horn" onClick={()=>honk(v)} className="absolute right-2 top-[52%] flex h-12 w-12 select-none items-center justify-center rounded-full bg-maroon text-cream sm:right-4 sm:h-14 sm:w-14"><Megaphone size={22}/></button>
 <button {...bind('boost')} aria-label="Boost (ready every minute)" className={`${pad} absolute left-2 top-[52%] h-12 w-12 border-amber/70 sm:left-4 sm:h-14 sm:w-14`}><Zap size={22}/></button>
 <div className="kb-guide absolute inset-x-0 bottom-4 justify-center"><div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 rounded-full bg-night/70 px-5 py-2 text-xs text-cream/80"><Key k="W">Accelerate</Key><Key k="A / D">Steer</Key><Key k="S">Slow</Key><Key k="R">Reverse {rev?'(ON)':''}</Key><Key k="Space">Brake</Key><Key k="Shift / B">Boost</Key><Key k="C">Camera</Key></div></div>
 {tiltMsg&&<p role="status" className="absolute inset-x-4 bottom-28 mx-auto w-fit max-w-xs rounded-full bg-night/85 px-4 py-2 text-center text-xs text-amber">{tiltMsg}</p>}
 {mode==='tilt'?<div className={`touch-ctl absolute ${bottom} left-3 items-center gap-2 sm:left-5`}><div className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/50 bg-night/55"><svg ref={wheel} viewBox="-12 -12 24 24" className="h-12 w-12" aria-hidden="true"><circle r="9" fill="none" stroke="#e8b86d" strokeWidth="2"/><path d="M-9 0H9M0 0V9" stroke="#e8b86d" strokeWidth="2"/><circle r="2" fill="#e8b86d"/><rect x="-1" y="-10.5" width="2" height="3.5" fill="#ffb547"/></svg></div>
  <button onClick={flipTilt} aria-pressed={flipped} aria-label="Flip tilt direction" className={`${pad} h-10 w-10`}><ArrowLeftRight size={16}/></button></div>
 :<div className={`touch-ctl absolute ${bottom} left-3 items-end gap-2 sm:left-5 sm:gap-3`}>
  <button {...bind('left')} aria-label="Steer left (hold)" className={`${pad} h-16 w-16 sm:h-[72px] sm:w-[72px]`}><ChevronLeft size={32}/></button>
  <button {...bind('right')} aria-label="Steer right (hold)" className={`${pad} h-16 w-16 sm:h-[72px] sm:w-[72px]`}><ChevronRight size={32}/></button></div>}
 <div className={`touch-ctl absolute ${bottom} left-1/2 -translate-x-1/2 gap-1 rounded-full bg-night/70 p-1`} role="group" aria-label="Steering mode">
  <button onClick={()=>setMode('buttons')} aria-pressed={mode==='buttons'} aria-label="Steer with buttons" className={`${tab} ${mode==='buttons'?'bg-amber text-night':''}`}><Gamepad2 size={18}/></button>
  <button onClick={()=>setMode('tilt')} aria-pressed={mode==='tilt'} aria-label="Steer by tilting the phone" className={`${tab} ${mode==='tilt'?'bg-amber text-night':''}`}><Smartphone size={18}/></button></div>
 <div className={`touch-ctl absolute ${bottom} right-3 items-end gap-2 sm:right-5 sm:gap-3`}>
  <div className="flex flex-col items-center gap-2"><button {...bind('slow')} aria-label="Slow down (hold)" className={`${pad} h-11 w-11`}><ChevronDown size={20}/></button>
   <button onClick={toggleRev} aria-pressed={rev} aria-label={rev?'Reverse gear on. Tap to switch off':'Reverse gear off. Tap to switch on'} className={`${pad} h-11 w-11 text-base font-bold ${rev?'!bg-amber !text-night':''}`}>R</button>
   <button {...bind('brake')} aria-label="Brake (hold)" className={`${pad} h-14 w-14 border-red-400/60`}><Square size={20} fill="currentColor"/></button></div>
  <button {...bind('throttle')} aria-label={rev?'Reverse (hold)':'Accelerate (hold)'} className={`${pad} h-[84px] w-[84px] border-amber/70 sm:h-[92px] sm:w-[92px]`}>{rev?<ChevronDown size={40}/>:<ChevronUp size={40}/>}</button></div></motion.div>)}
