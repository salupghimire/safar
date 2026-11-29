import {useEffect,useState} from 'react'; import {Radio} from 'lucide-react'
export function LiveButton({song,state}){ // song = current title
 const [t,setT]=useState(()=>new Date());useEffect(()=>{const i=setInterval(()=>setT(new Date()),1000);return()=>clearInterval(i)},[])
const on=state==='playing'
return(<a href="#top" className="flex items-center gap-2 rounded-full border border-amber/60 bg-maroon/70 px-3 py-1.5 text-xs transition hover:bg-maroon" aria-label="Jump to the live player">
<span className={`h-2 w-2 rounded-full ${on?'bg-red-500 live-dot':'bg-cream/40'}`}/><Radio size={14}/>{on?'Live now':'Idle'}
<span className="hidden tabular-nums text-cream/70 sm:inline">{t.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span>
{on&&song&&<span className="hidden max-w-[10rem] truncate md:inline">{song}</span>}</a>)}
export function Navbar({lang,setLang,languages,onAdd,onDrive,children}){return(<header className="fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 bg-gradient-to-b from-night via-night/80 to-transparent px-4 py-3 sm:flex-nowrap sm:px-5 sm:py-4">
<a href="#top" className="font-display text-xl tracking-widest">SAFAR</a><nav aria-label="Main" className="hidden gap-6 text-sm md:flex">
{[['poetry','Poetry'],['vehicle','Vehicle'],['how','How to use']].map(([h,l])=><a key={h} href={`#${h}`} className="hover:text-amber">{l}</a>)}</nav>
<div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{children}<button onClick={onAdd} className="rounded-full border border-gold/40 px-3 py-1.5 text-sm hover:bg-gold/10"><span className="sm:hidden">+ Playlist</span><span className="hidden sm:inline">+ Add playlist</span></button><button onClick={onDrive} className="rounded-full border border-gold/40 px-3 py-1.5 text-sm hover:bg-gold/10"><span className="sm:hidden">Drive</span><span className="hidden sm:inline">Driving Mode</span></button><select aria-label="Language" value={lang} onChange={e=>setLang(e.target.value)} className="rounded-full border border-gold/40 bg-char px-3 py-1.5 text-sm">
{languages.map(l=><option key={l}>{l}</option>)}</select></div></header>)}
export function HowTo(){const s=[['Pick a language','Use the selector at the top. Poetry switches to that language in its own script.'],['Choose a vehicle','Tap a vehicle, then press Horn to hear its sound. Music is never interrupted.'],['Start the journey','Press Start the journey, choose your vehicle, and songs in your language play on shuffle.'],['Watch the live button','It glows red while music plays and shows the song name.'],['Driving Mode','Opens a calm full-screen view with big controls. Use it while parked or as a passenger.'],['Stay safe','Set everything up while parked. Never operate the site while driving.']]
return(<section id="how" className="mx-auto max-w-3xl px-6 py-20"><h2 className="font-display text-3xl">How to use SAFAR</h2>
<ol className="mt-8 space-y-5">{s.map(([a,b],i)=><li key={a}><p className="font-medium text-amber">{i+1}. {a}</p><p className="text-cream/70">{b}</p></li>)}</ol></section>)}
export function Footer(){return(<footer className="px-6 pb-40 pt-16 text-center text-sm text-cream/70">
<p>Designed &amp; Developed by <a className="text-amber underline" href="https://salupghimire.com.np" target="_blank" rel="noreferrer">Salup Ghimire</a></p>
<p className="mt-2">© {new Date().getFullYear()} SAFAR. Original design and code. Music plays through YouTube; videos belong to their owners.</p></footer>)}
