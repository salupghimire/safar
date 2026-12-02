import {useEffect,useState} from 'react'; import {motion} from 'framer-motion'; import {X,Trash2,Plus} from 'lucide-react'
import {parsePlaylist} from '../data/sources.js'
export default function Playlists({lang,list,pick,onPick,onAdd,onRemove,onClose}){const [err,setErr]=useState('')
 useEffect(()=>{const k=e=>e.key==='Escape'&&onClose();window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[onClose])
 return(<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} role="dialog" aria-modal="true" aria-label="Add playlist" className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-night/95 p-4 sm:items-center sm:p-6">
 <button aria-label="Close" onClick={onClose} className="absolute right-5 top-5 rounded-full p-2 hover:bg-cream/10"><X/></button>
 <div className="w-full max-w-lg"><h2 className="font-display text-3xl">{lang} playlists</h2>
 <p className="mt-2 text-sm text-cream/70">Paste a public YouTube playlist link of old {lang} songs (aim for 20+). SAFAR shuffles them. Language is the one selected at the top.</p>
 <form className="mt-5 flex gap-2" onSubmit={e=>{e.preventDefault();const f=e.target,v=parsePlaylist(f.u.value);if(!v){setErr('That is not a YouTube playlist link (it needs list=...).');return}setErr('');onAdd(v,f.n.value.trim());f.reset()}}>
 <input name="n" aria-label="Playlist name (optional)" placeholder="Name (optional)" maxLength={30} className="w-32 rounded-lg border border-gold/40 bg-char px-3 py-3"/>
 <input name="u" aria-label="YouTube playlist link" placeholder="https://www.youtube.com/playlist?list=..." className="min-w-0 flex-1 rounded-lg border border-gold/40 bg-char px-4 py-3"/>
 <button className="flex items-center gap-1 rounded-full bg-amber px-5 font-medium text-night"><Plus size={16}/>Add</button></form>
 {err&&<p role="alert" className="mt-2 text-sm text-amber">{err}</p>}
 <fieldset className="mt-6"><legend className="text-sm text-cream/70">Which one should play? (used when "My playlists" is chosen)</legend>
 <ul className="mt-2 space-y-2">{list.length>1&&<li className="rounded-lg bg-char px-4 py-2 text-sm"><label className="flex cursor-pointer items-center gap-3"><input type="radio" name="pl" checked={pick==='all'} onChange={()=>onPick('all')} className="accent-amber"/>All my playlists (shuffle)</label></li>}
 {list.map((x,i)=><li key={x.id} className="flex items-center justify-between gap-3 rounded-lg bg-char px-4 py-2 text-sm"><label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3"><input type="radio" name="pl" checked={pick===x.id||(list.length===1)} onChange={()=>onPick(x.id)} className="accent-amber"/><span className="truncate">{x.name||`Playlist ${i+1}`} <span className="text-cream/40">· {x.id.slice(0,10)}…</span></span></label>
 <button aria-label={`Remove ${x.name||x.id}`} onClick={()=>onRemove(x.id)} className="p-1 hover:text-amber"><Trash2 size={16}/></button></li>)}
 {!list.length&&<li className="text-sm text-cream/50">No playlists yet.</li>}</ul></fieldset></div></motion.div>)}
