import {motion} from 'framer-motion'
export default function Welcome(){return(
<motion.div role="status" aria-label="Welcome to SAFAR" initial={{opacity:1}} exit={{opacity:0,scale:1.04}} transition={{duration:.8}} className="fixed inset-0 z-[100] grid place-items-center bg-night">
<div className="absolute inset-0" style={{background:'radial-gradient(60% 50% at 50% 55%,rgba(255,181,71,.22),transparent 70%),radial-gradient(50% 40% at 20% 20%,rgba(123,30,58,.35),transparent 70%)'}}/>
<div className="relative px-6 text-center">
<motion.p initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:.2,duration:.7}} className="text-sm uppercase tracking-[.4em] text-gold">Welcome to</motion.p>
<motion.h1 initial={{opacity:0,y:20,letterSpacing:'.4em'}} animate={{opacity:1,y:0,letterSpacing:'.12em'}} transition={{delay:.4,duration:1.1}} className="mt-3 font-display text-7xl text-cream md:text-9xl">SAFAR</motion.h1>
<motion.p initial={{opacity:0}} animate={{opacity:1}} transition={{delay:1,duration:.8}} className="mt-4 font-display text-lg text-cream/70">Some roads lead us back home.</motion.p>
<div className="mx-auto mt-8 h-[3px] w-40 overflow-hidden rounded-full bg-cream/15"><motion.div initial={{width:0}} animate={{width:'100%'}} transition={{duration:2.2,ease:'easeInOut'}} className="h-full bg-amber"/></div>
</div></motion.div>)}
