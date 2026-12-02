import {useEffect,useState} from 'react'; import {motion,AnimatePresence} from 'framer-motion'; import {X,ExternalLink} from 'lucide-react'
const KEY='safar.devpopup',URL='https://salupghimire.com.np'
export default function DevPopup(){const [open,setOpen]=useState(false)
 useEffect(()=>{let seen=false;try{seen=localStorage.getItem(KEY)==='1'}catch(e){}if(seen)return;const t=setTimeout(()=>setOpen(true),9000);return()=>clearTimeout(t)},[])
 const close=()=>{setOpen(false);try{localStorage.setItem(KEY,'1')}catch(e){}}
 return(<AnimatePresence>{open&&<motion.aside role="complementary" aria-label="Developer" initial={{opacity:0,y:24,scale:.96}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:24}} transition={{duration:.5}} className="glass fixed bottom-28 left-4 z-[45] w-[min(20rem,calc(100vw-2rem))] rounded-2xl p-4 pr-10 text-cream">
 <button onClick={close} aria-label="Close" className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full hover:bg-cream/15"><X size={16}/></button>
 <p className="text-xs uppercase tracking-[.25em] text-gold">Made with ♥</p>
 <p className="mt-1 font-display text-lg">Designed &amp; developed by Salup Ghimire</p>
 <a href={URL} target="_blank" rel="noopener noreferrer" onClick={close} className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber px-4 py-2 text-sm font-semibold text-night transition hover:scale-105">Visit developer site <ExternalLink size={14}/></a>
 </motion.aside>}</AnimatePresence>)}
