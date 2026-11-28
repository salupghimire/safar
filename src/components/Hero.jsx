import {motion} from 'framer-motion'
const W=(x)=><g key={x}><circle cx={x} cy="94" r="14" fill="#0a0a0f"/><circle cx={x} cy="94" r="5" fill="#c9a45c"/></g>
const L=(x,y)=><circle cx={x} cy={y} r="6" fill="#fff6cf"/>
const RIDES={
bus:<><rect x="10" y="20" width="320" height="70" rx="14" fill="#7a2a1d"/>{[0,1,2,3,4,5].map(i=><rect key={i} x={28+i*46} y="30" width="34" height="24" rx="3" fill="#f6ecd8" opacity=".85"/>)}<rect x="10" y="62" width="320" height="6" fill="#c9a45c"/>{W(70)}{W(260)}{L(326,70)}</>,
truck:<><rect x="10" y="22" width="220" height="68" rx="4" fill="#3a3f4b"/><rect x="236" y="38" width="90" height="52" rx="8" fill="#a8452f"/><rect x="284" y="46" width="34" height="22" rx="3" fill="#f6ecd8" opacity=".85"/>{W(60)}{W(110)}{W(270)}{L(326,76)}</>,
ev:<><path d="M30 80 L70 44 H220 L290 66 V90 H30Z" fill="#e7e1d2"/><path d="M84 50 H212 L262 66 H84Z" fill="#14161c" opacity=".7"/>{W(88)}{W(240)}{L(288,74)}</>,
suv:<><path d="M20 90 V50 H60 L90 28 H240 L270 52 H316 V90Z" fill="#4a5a3a"/><path d="M96 34 H236 L258 52 H96Z" fill="#f6ecd8" opacity=".75"/>{W(80)}{W(250)}{L(314,70)}</>,
bike:<><circle cx="90" cy="86" r="22" fill="none" stroke="#0a0a0f" strokeWidth="7"/><circle cx="250" cy="86" r="22" fill="none" stroke="#0a0a0f" strokeWidth="7"/><path d="M90 86 L140 50 H200 L250 86 M140 50 L120 36 H100" stroke="#a8452f" strokeWidth="9" fill="none" strokeLinecap="round"/><rect x="150" y="38" width="46" height="14" rx="6" fill="#14161c"/>{L(262,56)}</>}
export default function Hero({onStart,vehicle,riding}){return(
<section id="top" className="relative min-h-[92vh] overflow-hidden bg-gradient-to-b from-[#070d1d] via-night to-maroon/60">
<svg className="absolute inset-0 h-full w-full" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><radialGradient id="glow"><stop offset="0" stopColor="#f2a33a" stopOpacity=".75"/><stop offset="1" stopColor="#f2a33a" stopOpacity="0"/></radialGradient></defs>
{[...Array(40)].map((_,i)=><circle key={i} cx={(i*97)%1200} cy={(i*53)%260} r={i%5?0.8:1.4} fill="#f6ecd8" opacity=".6"/>)}
<path d="M0 470 L160 340 L300 440 L480 300 L660 450 L840 330 L1020 440 L1200 360 V700 H0Z" fill="#0d1730"/>
<path d="M0 520 L220 430 L420 500 L640 410 L900 510 L1200 440 V700 H0Z" fill="#0a1226"/>
<rect y="540" width="1200" height="160" fill="#14161c"/><rect y="536" width="1200" height="6" fill="#1e222c"/>
<g stroke="#c9a45c" strokeWidth="3" strokeDasharray="36 28" opacity=".7"><line x1="0" y1="620" x2="1200" y2="620"/></g>
<g transform="translate(820 430)"><circle cx="90" cy="60" r="150" fill="url(#glow)"/>
<rect width="180" height="100" y="10" fill="#2a1c17"/><path d="M-10 10 L90 -45 L190 10Z" fill="#5f2118"/>
<rect x="18" y="38" width="38" height="34" fill="#f2a33a"/><rect x="72" y="38" width="38" height="34" fill="#f2a33a"/><rect x="126" y="38" width="38" height="34" fill="#f6ecd8"/>
<text x="38" y="-8" fontSize="18" fill="#f6ecd8" fontFamily="Fraunces,serif">DHABA</text></g>
<g fill="#1b1d25" transform="translate(1010 480)"><rect width="110" height="52" rx="4"/><rect x="-34" y="14" width="34" height="38" rx="4"/><circle cx="14" cy="56" r="10"/><circle cx="90" cy="56" r="10"/></g>
<g fill="#1b1d25" transform="translate(700 500)"><rect width="90" height="42" rx="4"/><rect x="-28" y="12" width="28" height="30" rx="4"/><circle cx="12" cy="46" r="9"/><circle cx="72" cy="46" r="9"/></g></svg>
<div className="bus absolute bottom-[19%] left-0 w-[260px] md:w-[340px]" style={{animationPlayState:riding?'running':'paused'}} aria-hidden="true">
<svg viewBox="0 0 340 120" key={vehicle}><path d="M330 60 L520 20 V100 L330 90Z" fill="#f2a33a" opacity=".18"/>{RIDES[vehicle]||RIDES.bus}</svg></div>
<div className="relative z-10 mx-auto flex min-h-[92vh] max-w-5xl flex-col justify-end px-6 pb-24 pt-32">
<motion.h1 initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{duration:1}} className="font-display text-7xl tracking-wide md:text-9xl">SAFAR</motion.h1>
<p className="mt-3 max-w-md font-display text-xl text-gold md:text-2xl">Some roads lead us back home.</p>
<button onClick={onStart} className="mt-8 w-fit rounded-full bg-amber px-7 py-3 font-medium text-night transition hover:bg-cream">Start the journey</button></div></section>)}
