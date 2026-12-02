import {useEffect,useMemo} from 'react'; import {motion} from 'framer-motion'; import {X} from 'lucide-react'; import {MISSIONS,load} from '../game/progress.js'
export default function Score({onClose}){
 const prog=useMemo(()=>load(),[])
 useEffect(()=>{const k=e=>e.key==='Escape'&&onClose();window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose])
 return(<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} role="dialog" aria-modal="true" aria-label="Journey score" className="fixed inset-0 z-[60] flex overflow-y-auto bg-night/95 p-4 sm:p-6">
  <button aria-label="Close" onClick={onClose} className="fixed right-4 top-4 z-10 rounded-full bg-night/70 p-2 hover:bg-cream/10"><X/></button>
  <div className="m-auto w-full max-w-3xl py-10"><p className="text-xs uppercase tracking-[.3em] text-gold">Guest passport</p><h2 className="font-display text-3xl text-cream sm:text-4xl md:text-5xl">Journey score</h2>
  <div className="mt-5 rounded-2xl border border-gold/30 bg-char p-4 sm:p-5"><p className="font-display text-5xl text-amber">{prog.score}</p><p className="text-sm text-cream/70">{prog.km.toFixed(1)} km driven · {prog.homes} trips home · {prog.boosts} boosts · {prog.passengers||0} passengers. Saved on this device only.</p>
  <ul className="mt-4 grid gap-2 sm:grid-cols-2">{MISSIONS.map(m=>{const d=prog.done.includes(m.id);return <li key={m.id} className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${d?'border-amber text-cream':'border-gold/20 text-cream/50'}`}><span aria-hidden="true">{d?'🏅':'○'}</span><span><span className="block text-sm">{m.title}</span><span className="text-xs text-gold">{d?m.badge:'Locked'}</span></span></li>})}</ul></div>
  <button onClick={onClose} className="mt-6 rounded-full bg-amber px-6 py-2.5 text-sm font-semibold text-night">Done</button></div></motion.div>)}
