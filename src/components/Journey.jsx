import {useState} from 'react'; import {motion} from 'framer-motion'; import {X,ArrowLeft} from 'lucide-react'; import {vehicles} from '../data/vehicles.js'; import {honk} from './Vehicles.jsx'; import {ROUTES} from '../data/routes.js'
// Start the journey: step 1 = choose the route, step 2 = choose the vehicle and the playlist.
export default function Journey({lang,source,setSource,mine,pick,setPick,onPick,onManage,onClose}){
 const [route,setRoute]=useState(null)
 const mineCount=mine.length,ready=source==='default'||mineCount>0
 const T=({id,label})=><button role="radio" aria-checked={source===id} onClick={()=>setSource(id)} className={`rounded-full border px-5 py-2 text-sm transition ${source===id?'border-amber bg-amber text-night':'border-gold/40 hover:bg-gold/10'}`}>{label}</button>
 return(<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} role="dialog" aria-modal="true" aria-label={route?'Choose your vehicle':'Choose your route'} className="fixed inset-0 z-50 flex overflow-y-auto bg-night/95 p-4 sm:p-6">
 <button aria-label="Close" onClick={onClose} className="fixed right-4 top-4 z-10 rounded-full bg-night/70 p-2 hover:bg-cream/10"><X/></button>
 {!route?<div className="m-auto w-full max-w-3xl py-10 text-center">
  <p className="text-xs uppercase tracking-[.3em] text-gold">Step 1 of 2</p><h2 className="mt-1 font-display text-3xl md:text-4xl">Choose your route</h2><p className="mt-2 text-cream/70">Where to tonight?</p>
  <div className="mt-6 grid gap-3 text-left sm:gap-4 md:grid-cols-2">{ROUTES.map(r=><article key={r.id} className="flex flex-col rounded-2xl border border-gold/30 bg-char p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><h3 className="font-display text-xl text-cream sm:text-2xl">{r.name}</h3><span className={`shrink-0 rounded-full px-3 py-1 text-xs ${r.play?'bg-amber text-night':'border border-gold/40 text-cream/70'}`}>{r.play?'Playable':'Not simulated yet'}</span></div>
   <p className="mt-2 text-sm text-cream/75">{r.desc}</p><dl className="mt-3 grid grid-cols-3 gap-2 text-xs text-cream/70"><div><dt className="text-gold">Distance</dt><dd>{r.km}</dd></div><div><dt className="text-gold">Duration</dt><dd>{r.time}</dd></div><div><dt className="text-gold">Destination</dt><dd>{r.dest}</dd></div></dl>
   {r.play&&<button onClick={()=>setRoute(r)} className="mt-4 w-full rounded-full bg-amber px-5 py-2.5 text-sm font-semibold text-night sm:w-fit">Choose this route</button>}</article>)}</div>
  <p className="mt-3 text-xs text-cream/50">Real-world distances are approximate. Only the SAFAR Highway is simulated in the driving scene.</p></div>
 :<div className="m-auto w-full max-w-xl py-10 text-center">
  <button onClick={()=>setRoute(null)} className="mx-auto mb-3 flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-1.5 text-sm hover:bg-gold/10"><ArrowLeft size={14}/>Change route</button>
  <p className="text-xs uppercase tracking-[.3em] text-gold">Step 2 of 2</p><h2 className="mt-1 font-display text-3xl md:text-4xl">Choose your vehicle</h2>
  <p className="mt-2 text-cream/70">{route.name} · {lang} songs play on shuffle.</p>
  <div role="radiogroup" aria-label="Playlist source" className="mt-5 flex flex-wrap justify-center gap-2"><T id="default" label="Default playlist"/><T id="mine" label={`My playlists (${mineCount})`}/>
  <button onClick={onManage} className="rounded-full border border-gold/40 px-5 py-2 text-sm hover:bg-gold/10">+ Add playlist</button></div>
  {source==='mine'&&mineCount>0&&<label className="mt-4 flex items-center justify-center gap-2 text-sm text-cream/80">Play from<select value={pick} onChange={e=>setPick(e.target.value)} className="max-w-[14rem] rounded-full border border-gold/40 bg-char px-3 py-2"><option value="all">All my playlists (shuffle)</option>{mine.map((x,i)=><option key={x.id} value={x.id}>{x.name||`Playlist ${i+1}`}</option>)}</select></label>}
  {ready?<div className="mt-8 flex flex-wrap justify-center gap-3">{vehicles.map(v=>
  <motion.button whileTap={{scale:.95}} key={v.id} onClick={()=>{honk(v);onPick(v.id)}} className="rounded-full border border-gold/50 px-6 py-3 transition hover:bg-amber hover:text-night">{v.label}</motion.button>)}</div>
  :<p className="mt-8 text-sm text-amber">You have no {lang} playlists yet. Add one, or switch to the default playlist.</p>}</div>}
 </motion.div>)}
