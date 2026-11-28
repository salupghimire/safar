import {useEffect} from 'react'; import {motion} from 'framer-motion'; import {X,Play,Pause,SkipForward,Megaphone} from 'lucide-react'
import {vehicles} from '../data/vehicles.js'; import {honk} from './Vehicles.jsx'
const Cabin=({id})=>{const dash={truck:'#1d1f27',bus:'#241a17',ev:'#e7e1d2',suv:'#252a22'}[id]
 if(id==='bike')return(<g><circle cx="400" cy="400" r="46" fill="#14161c" stroke="#c9a45c" strokeWidth="5"/><circle cx="400" cy="400" r="28" fill="#fff6cf" opacity=".9"/>
  <path d="M60 470 Q200 380 330 410 M740 470 Q600 380 470 410" stroke="#0a0a0f" strokeWidth="16" fill="none" strokeLinecap="round"/><circle cx="90" cy="450" r="26" fill="#0a0a0f"/><circle cx="710" cy="450" r="26" fill="#0a0a0f"/>
  <rect x="150" y="360" width="60" height="32" rx="8" fill="#14161c" stroke="#c9a45c"/><rect x="590" y="360" width="60" height="32" rx="8" fill="#14161c" stroke="#c9a45c"/></g>)
 const big=id==='bus'||id==='truck'
 return(<g><path d={big?'M0 500 V400 Q400 350 800 400 V500Z':'M0 500 V420 Q400 380 800 420 V500Z'} fill={dash}/>
 <path d="M0 160 H40 L90 40 H0Z M800 160 H760 L710 40 H800Z" fill="#050810" opacity=".9"/>
 {id==='ev'&&<rect x="300" y="390" width="200" height="60" rx="8" fill="#0a1124" stroke="#c9a45c"/>}
 {id==='truck'&&<><rect x="90" y="330" width="90" height="50" rx="6" fill="#0a0a0f" stroke="#c9a45c"/><rect x="620" y="330" width="90" height="50" rx="6" fill="#0a0a0f" stroke="#c9a45c"/></>}
 <g transform={`translate(${id==='ev'?400:250} ${big?470:490})`}><ellipse rx={big?140:100} ry={big?58:46} fill="none" stroke="#0a0a0f" strokeWidth={big?18:14}/><circle r="16" fill="#14161c" stroke="#c9a45c" strokeWidth="3"/>
 <line x1={big?-140:-100} x2={big?140:100} stroke="#0a0a0f" strokeWidth="10"/></g></g>)}
export default function DriverView({p,vehicle,onClose}){const v=vehicles.find(x=>x.id===vehicle)||vehicles[1],playing=p.state==='playing'
 useEffect(()=>{const k=e=>e.key==='Escape'&&onClose();window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose])
 const run={animationPlayState:playing?'running':'paused'}
 return(<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} role="dialog" aria-modal="true" aria-label={`Driver seat view, ${v.label}`} className="fixed inset-0 z-[55] bg-night">
 <style>{`@keyframes dash{to{stroke-dashoffset:-120}}.rd{stroke-dasharray:30 30;animation:dash .8s linear infinite}`}</style>
 <svg className="h-full w-full" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#050a18"/><stop offset="1" stopColor="#1b2545"/></linearGradient><radialGradient id="hl"><stop offset="0" stopColor="#fff2b8" stopOpacity=".5"/><stop offset="1" stopColor="#fff2b8" stopOpacity="0"/></radialGradient></defs>
 <rect width="800" height="240" fill="url(#sk)"/>{[...Array(30)].map((_,i)=><circle key={i} cx={(i*83)%800} cy={(i*37)%170} r="1.2" fill="#f6ecd8" opacity=".6"/>)}
 <path d="M0 240 L120 170 L250 230 L420 150 L600 235 L720 180 L800 230 V250 H0Z" fill="#0d1730"/>
 <rect y="240" width="800" height="260" fill="#14161c"/><path d="M360 240 H440 L800 500 H0Z" fill="#1c1f27"/>
 <ellipse cx="400" cy="320" rx="260" ry="90" fill="url(#hl)"/><g style={run}>
 <line className="rd" x1="400" y1="240" x2="400" y2="500" stroke="#c9a45c" strokeWidth="5" style={run}/>
 <line className="rd" x1="372" y1="240" x2="40" y2="500" stroke="#f6ecd8" strokeWidth="3" opacity=".6" style={run}/><line className="rd" x1="428" y1="240" x2="760" y2="500" stroke="#f6ecd8" strokeWidth="3" opacity=".6" style={run}/></g>
 <g fill="#f2a33a" opacity=".85"><rect x="560" y="226" width="26" height="14"/><rect x="590" y="226" width="12" height="14" fill="#f6ecd8"/></g>
 <Cabin id={vehicle}/></svg>
 <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4"><p className="rounded-full bg-night/70 px-4 py-2 text-sm">{v.label} · driver seat</p>
 <button onClick={onClose} className="flex items-center gap-2 rounded-full bg-night/70 px-4 py-2 text-sm hover:bg-maroon"><X size={16}/>Back to SAFAR</button></div>
 <div className="absolute inset-x-0 bottom-24 flex flex-col items-center gap-3 px-4 text-center">
 <p className="max-w-md truncate font-display text-lg md:text-2xl">{p.title||'Loading…'}</p>
 <div className="flex items-center gap-3"><button aria-label={playing?'Pause':'Play'} onClick={()=>playing?p.pause():p.play()} className="rounded-full bg-amber p-4 text-night">{playing?<Pause/>:<Play/>}</button>
 <button aria-label="Next song" onClick={p.next} className="rounded-full border border-gold/60 bg-night/60 p-4"><SkipForward/></button>
 <button onClick={()=>honk(v)} className="flex items-center gap-2 rounded-full bg-maroon px-5 py-4"><Megaphone size={18}/>Horn</button></div>
 <p className="text-xs text-cream/50">For passengers and parked use. Do not operate while driving.</p></div></motion.div>)}
