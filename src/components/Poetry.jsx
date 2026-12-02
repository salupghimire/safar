import {useState} from 'react'; import {AnimatePresence,motion} from 'framer-motion'; import {Copy,Share2,RefreshCw} from 'lucide-react'
import {poetry} from '../data/poetry.js'
export default function Poetry({lang}){const [i,setI]=useState(0);const [msg,setMsg]=useState('');const list=poetry[lang];const q=list[i%list.length]
const note=m=>{setMsg(m);setTimeout(()=>setMsg(''),1800)}
const text=`${q.t}\n${q.en}\n— SAFAR`
const copy=async()=>{try{await navigator.clipboard.writeText(text);note('Copied')}catch{note('Copy not available')}}
const share=async()=>{if(navigator.share){try{await navigator.share({text})}catch{}}else copy()}
return(<section id="poetry" className="mx-auto max-w-4xl px-6 py-28">
<AnimatePresence mode="wait"><motion.blockquote key={lang+i} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:.6}}>
<p lang={{Nepali:'ne',Hindi:'hi',Punjabi:'pa',Bhojpuri:'bho',English:'en'}[lang]} className={`${q.f} text-3xl leading-snug md:text-5xl`}>{q.t}</p>
<footer className="mt-5 font-display text-lg italic text-cream/70">{q.en}</footer></motion.blockquote></AnimatePresence>
<div className="mt-10 flex flex-wrap items-center gap-3 text-sm">
{[[RefreshCw,'Another quote',()=>setI(i+1)],[Copy,'Copy',copy],[Share2,'Share',share]].map(([I,l,f])=>
<button key={l} onClick={f} className="flex items-center gap-2 rounded-full border border-gold/40 px-4 py-2 transition hover:bg-gold/10"><I size={16}/>{l}</button>)}
<span role="status" className="text-amber">{msg}</span></div></section>)}
