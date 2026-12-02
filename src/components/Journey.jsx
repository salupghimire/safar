import {motion} from 'framer-motion'; import {X} from 'lucide-react'; import {vehicles} from '../data/vehicles.js'; import {honk} from './Vehicles.jsx'
export default function Journey({lang,source,setSource,mine,pick,setPick,onPick,onManage,onClose}){
 const mineCount=mine.length,ready=source==='default'||mineCount>0
 const T=({id,label})=><button role="radio" aria-checked={source===id} onClick={()=>setSource(id)} className={`rounded-full border px-5 py-2 text-sm transition ${source===id?'border-amber bg-amber text-night':'border-gold/40 hover:bg-gold/10'}`}>{label}</button>
 return(<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} role="dialog" aria-modal="true" aria-label="Choose your vehicle" className="fixed inset-0 z-50 flex overflow-y-auto bg-night/95 p-4 sm:p-6">
 <button aria-label="Close" onClick={onClose} className="fixed right-4 top-4 z-10 rounded-full bg-night/70 p-2 hover:bg-cream/10"><X/></button>
 <div className="m-auto w-full max-w-xl py-10 text-center"><h2 className="font-display text-3xl md:text-4xl">Choose your vehicle</h2>
 <p className="mt-2 text-cream/70">{lang} songs play on shuffle.</p>
 <div role="radiogroup" aria-label="Playlist source" className="mt-5 flex flex-wrap justify-center gap-2"><T id="default" label="Default playlist"/><T id="mine" label={`My playlists (${mineCount})`}/>
 <button onClick={onManage} className="rounded-full border border-gold/40 px-5 py-2 text-sm hover:bg-gold/10">+ Add playlist</button></div>
 {source==='mine'&&mineCount>0&&<label className="mt-4 flex items-center justify-center gap-2 text-sm text-cream/80">Play from<select value={pick} onChange={e=>setPick(e.target.value)} className="max-w-[14rem] rounded-full border border-gold/40 bg-char px-3 py-2"><option value="all">All my playlists (shuffle)</option>{mine.map((x,i)=><option key={x.id} value={x.id}>{x.name||`Playlist ${i+1}`}</option>)}</select></label>}
 {ready?<div className="mt-8 flex flex-wrap justify-center gap-3">{vehicles.map(v=>
 <motion.button whileTap={{scale:.95}} key={v.id} onClick={()=>{honk(v);onPick(v.id)}} className="rounded-full border border-gold/50 px-6 py-3 transition hover:bg-amber hover:text-night">{v.label}</motion.button>)}</div>
 :<p className="mt-8 text-sm text-amber">You have no {lang} playlists yet. Add one, or switch to the default playlist.</p>}</div></motion.div>)}
