import {Play,Pause,SkipBack,SkipForward,Volume2,VolumeX} from 'lucide-react'
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`
export function PlayerBar({p,lang,muted,setMuted,vol,setVol}){const playing=p.state==='playing'
const B=({l,f,children})=><button aria-label={l} onClick={f} className="rounded-full p-2.5 transition hover:bg-cream/10">{children}</button>
return(<div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/20 bg-char/95 px-3 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:px-4">
<div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1">
<div className="min-w-0 flex-1 basis-40"><p className="truncate text-sm font-medium">{p.title||'Press Start the journey'}</p>
<p className="truncate text-xs text-cream/60">{p.author?`${p.author} · `:''}{lang} · shuffle · {p.state}</p></div>
<div className="flex items-center"><B l="Previous" f={p.prev}><SkipBack size={18}/></B>
<button aria-label={playing?'Pause':'Play'} onClick={()=>playing?p.pause():p.play()} className="mx-1 rounded-full bg-amber p-3 text-night">{playing?<Pause size={20}/>:<Play size={20}/>}</button>
<B l="Next" f={p.next}><SkipForward size={18}/></B></div>
<div className="flex basis-full items-center gap-2 text-xs"><span>{fmt(p.time)}</span>
<input aria-label="Seek" type="range" min="0" max={p.dur||1} value={p.time} onChange={e=>p.seek(+e.target.value)} className="flex-1 accent-amber"/><span>{fmt(p.dur)}</span>
<B l={muted?'Unmute':'Mute'} f={()=>setMuted(!muted)}>{muted?<VolumeX size={16}/>:<Volume2 size={16}/>}</B>
<input aria-label="Volume" type="range" min="0" max="100" value={vol} onChange={e=>setVol(+e.target.value)} className="w-20 accent-amber"/></div></div>
{p.error&&<p role="alert" className="mx-auto mt-1 max-w-5xl text-xs text-amber">{p.error}</p>}</div>)}
