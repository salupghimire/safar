import {useEffect,useState} from 'react'; import {motion} from 'framer-motion'; import {Car,Trophy} from 'lucide-react'
const W=(x)=><g key={x}><circle cx={x} cy="94" r="14" fill="#0a0a0f"/><circle cx={x} cy="94" r="5" fill="#c9a45c"/></g>
const L=(x,y)=><circle cx={x} cy={y} r="6" fill="#fff6cf"/>
const RIDES={
bus:<><rect x="10" y="20" width="320" height="70" rx="14" fill="#7a2a1d"/>{[0,1,2,3,4,5].map(i=><rect key={i} x={28+i*46} y="30" width="34" height="24" rx="3" fill="#f6ecd8" opacity=".85"/>)}<rect x="10" y="62" width="320" height="6" fill="#c9a45c"/>{W(70)}{W(260)}{L(326,70)}</>,
truck:<><rect x="10" y="22" width="220" height="68" rx="4" fill="#3a3f4b"/><rect x="236" y="38" width="90" height="52" rx="8" fill="#a8452f"/><rect x="284" y="46" width="34" height="22" rx="3" fill="#f6ecd8" opacity=".85"/>{W(60)}{W(110)}{W(270)}{L(326,76)}</>,
ev:<><path d="M30 80 L70 44 H220 L290 66 V90 H30Z" fill="#e7e1d2"/><path d="M84 50 H212 L262 66 H84Z" fill="#14161c" opacity=".7"/>{W(88)}{W(240)}{L(288,74)}</>,
suv:<><path d="M20 90 V50 H60 L90 28 H240 L270 52 H316 V90Z" fill="#4a5a3a"/><path d="M96 34 H236 L258 52 H96Z" fill="#f6ecd8" opacity=".75"/>{W(80)}{W(250)}{L(314,70)}</>,
bike:<><circle cx="90" cy="86" r="22" fill="none" stroke="#0a0a0f" strokeWidth="7"/><circle cx="250" cy="86" r="22" fill="none" stroke="#0a0a0f" strokeWidth="7"/><path d="M90 86 L140 50 H200 L250 86 M140 50 L120 36 H100" stroke="#a8452f" strokeWidth="9" fill="none" strokeLinecap="round"/><rect x="150" y="38" width="46" height="14" rx="6" fill="#14161c"/>{L(262,56)}</>}
const SK=(n,e)=>`linear-gradient(${n},${e})`
const THEMES={
 truck:{sky:'linear-gradient(#070b16,#14100f 55%,#4a2112)',h1:'#1a1410',h2:'#120d0a',dhaba:1,trucks:1,back:null,extra:<><ellipse cx="900" cy="530" rx="460" ry="70" fill="#f2a33a" opacity=".14"/><g fill="#1b1d25" transform="translate(560 506)"><rect width="100" height="46" rx="4"/><rect x="-30" y="12" width="30" height="34" rx="4"/><circle cx="14" cy="50" r="9"/><circle cx="84" cy="50" r="9"/></g></>},
 bus:{sky:'linear-gradient(#070d1d,#0a1124 55%,rgba(95,33,24,.6))',h1:'#0d1730',h2:'#0a1226',dhaba:1,trucks:1,back:null,extra:null},
 ev:{sky:'linear-gradient(#04060f,#0b1030 55%,#102a44)',h1:'#0b1a33',h2:'#071225',dhaba:0,trucks:0,
  back:<g fill="#0a1830">{[...Array(14)].map((_,i)=><rect key={i} x={i*90+10} y={330-((i*53)%7)*22} width="60" height="260"/>)}{[...Array(14)].map((_,i)=><rect key={'w'+i} x={i*90+24} y={350-((i*53)%7)*22} width="6" height="6" fill="#22d3ee" opacity=".8"/>)}</g>,
  extra:<g stroke="#22d3ee" fill="none" opacity=".75"><path d="M0 538 H1200" strokeWidth="2"/><path d="M600 540 L0 700 M600 540 L1200 700 M600 540 L300 700 M600 540 L900 700" strokeWidth="1"/></g>},
 suv:{sky:'linear-gradient(#0b1020,#1b2a44 55%,#8a4a2a)',h1:'#1f2b40',h2:'#141c2c',dhaba:0,trucks:0,
  back:<g><path d="M120 470 L360 170 L600 470Z" fill="#27344d"/><path d="M300 240 L360 170 L420 240 L385 228 L360 255 L335 228Z" fill="#e8eef7" opacity=".85"/><path d="M560 470 L820 220 L1080 470Z" fill="#202c44"/><path d="M770 270 L820 220 L870 270 L840 258 L820 280 L800 258Z" fill="#e8eef7" opacity=".7"/></g>,
  extra:<g fill="#0b1c14">{[40,130,1090,1150,980].map((x,i)=><path key={i} d={`M${x} 540 L${x+30} 450 L${x+60} 540Z`}/>)}</g>},
 bike:{sky:'linear-gradient(#1a1030,#5a2a4a 45%,#e08a3c 85%)',h1:'#2a1630',h2:'#1b0f22',dhaba:0,trucks:0,
  back:<circle cx="300" cy="400" r="76" fill="#ffd27a" opacity=".9"/>,
  extra:<g fill="#120a1a"><path d="M0 540 Q300 505 600 540 T1200 530 V545 H0Z"/></g>}}
const POS={ev:'48% 62%',truck:'62% 60%',bike:'40% 60%',bus:'42% 60%',suv:'58% 60%'},ALT={ev:'A vintage green luxury saloon driving along a curving country road at sunset',truck:'A black long-nose truck with chrome stacks in front of a snow-capped mountain at dusk',bike:'An adventure motorcycle parked on a Himalayan mountain road at sunset',bus:'A streamlined vintage silver and blue bus on a road at dusk',suv:'A black Jeep Wrangler driving on a mountain highway in autumn'}
export default function Hero({onStart,onGarage,onScore,vehicle,setVehicle,vehicles,riding,lang,setLang,languages}){
const T=THEMES[vehicle]||THEMES.bus,[chosen,setChosen]=useState(false),[bad,setBad]=useState({}),shown=chosen?vehicle:'ev',photoOk=!bad[shown]
useEffect(()=>{if(riding)setChosen(true)},[riding])
const pick=id=>{setChosen(true);setVehicle&&setVehicle(id)},label=(vehicles||[]).find(v=>v.id===vehicle)?.label
return(
<section id="top" className="relative min-h-[100svh] overflow-hidden bg-night">
<div key={"sky"+vehicle} className="scene-in absolute inset-0" style={{background:T.sky}} aria-hidden="true"/>
{photoOk?<img key={shown} src={`./images/hero-${shown}.jpg`} alt={ALT[shown]} onError={()=>setBad(b=>({...b,[shown]:true}))} fetchPriority="high" decoding="async" className="scene-in photo-zoom absolute inset-0 h-full w-full object-cover" style={{objectPosition:POS[shown]}}/>:
<svg key={vehicle} className={`scene-in absolute inset-0 h-full w-full`} viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><radialGradient id="glow"><stop offset="0" stopColor="#f2a33a" stopOpacity=".75"/><stop offset="1" stopColor="#f2a33a" stopOpacity="0"/></radialGradient></defs>
{[...Array(40)].map((_,i)=><circle key={i} cx={(i*97)%1200} cy={(i*53)%260} r={i%5?0.8:1.4} fill="#f6ecd8" opacity=".6"/>)}
{T.back}<path d="M0 470 L160 340 L300 440 L480 300 L660 450 L840 330 L1020 440 L1200 360 V700 H0Z" fill={T.h1}/>
<path d="M0 520 L220 430 L420 500 L640 410 L900 510 L1200 440 V700 H0Z" fill={T.h2}/>
<rect y="540" width="1200" height="160" fill="#14161c"/>{T.extra}<rect y="536" width="1200" height="6" fill="#1e222c"/>
<g stroke="#c9a45c" strokeWidth="3" strokeDasharray="36 28" opacity=".7"><line className="road-run" x1="0" y1="620" x2="1200" y2="620"/></g>
<g transform="translate(820 430)" opacity={T.dhaba}><circle cx="90" cy="60" r="150" fill="url(#glow)"/>
<rect width="180" height="100" y="10" fill="#2a1c17"/><path d="M-10 10 L90 -45 L190 10Z" fill="#5f2118"/>
<rect x="18" y="38" width="38" height="34" fill="#f2a33a"/><rect x="72" y="38" width="38" height="34" fill="#f2a33a"/><rect x="126" y="38" width="38" height="34" fill="#f6ecd8"/>
<text x="38" y="-8" fontSize="18" fill="#f6ecd8" fontFamily="Fraunces,serif">DHABA</text></g>
<g fill="#1b1d25" transform="translate(1010 480)" opacity={T.trucks}><rect width="110" height="52" rx="4"/><rect x="-34" y="14" width="34" height="38" rx="4"/><circle cx="14" cy="56" r="10"/><circle cx="90" cy="56" r="10"/></g>
<g fill="#1b1d25" transform="translate(700 500)" opacity={T.trucks}><rect width="90" height="42" rx="4"/><rect x="-28" y="12" width="28" height="30" rx="4"/><circle cx="12" cy="46" r="9"/><circle cx="72" cy="46" r="9"/></g><g style={{animation:'driveSvg 28s linear infinite',animationPlayState:riding?'running':'paused'}} opacity={chosen?0:1}><g key={vehicle} transform="translate(0 592) scale(.95)"><path d="M330 60 L520 20 V100 L330 90Z" fill="#f2a33a" opacity=".18"/>{RIDES[vehicle]||RIDES.bus}</g></g>
</svg>}
<div className="embers" aria-hidden="true">{[...Array(16)].map((_,i)=><span key={i} style={{left:`${(i*37)%100}%`,animationDelay:`${(i*0.7)%9}s`,animationDuration:`${7+(i%5)*2}s`}}/>)}</div>
<div className="hero-glow" aria-hidden="true"/>
<div className="absolute inset-0 bg-night/35 md:bg-transparent" aria-hidden="true"/><div className="absolute inset-0 bg-gradient-to-r from-night/90 via-night/35 to-transparent md:from-night/85 md:via-night/20" aria-hidden="true"/>
<div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-night to-transparent" aria-hidden="true"/>

<div className="relative z-10 mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-6 pb-20 pt-32">
<motion.p initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{duration:.8}} className="glass w-fit rounded-full px-4 py-1.5 text-xs uppercase tracking-[.3em] text-gold">Old songs · Poetry · The road home</motion.p>
<motion.h1 initial={{opacity:0,y:24}} animate={{opacity:1,y:0}} transition={{duration:1,delay:.1}} className="safar-title mt-5 font-display text-8xl leading-none tracking-wide md:text-[11rem]">SAFAR</motion.h1>
<motion.p initial={{opacity:0}} animate={{opacity:1}} transition={{duration:1,delay:.4}} className="mt-4 max-w-md font-display text-xl text-gold md:text-3xl">Some roads lead us back home.</motion.p>
<div role="group" aria-label="Choose your vehicle" className="glass mt-9 flex w-fit max-w-full flex-wrap items-center gap-1 rounded-full p-1.5"><span className="px-3 text-xs uppercase tracking-widest text-cream/60">{chosen?'Riding':'Choose your ride'}</span>{(vehicles||[]).map(v=><button key={v.id} onClick={()=>pick(v.id)} aria-pressed={chosen&&vehicle===v.id} className={`rounded-full px-4 py-1.5 text-sm transition ${chosen&&vehicle===v.id?'bg-cream text-night':'text-cream/80 hover:bg-cream/15'}`}>{v.label}</button>)}</div>
{!chosen&&<p className="live-dot mt-3 text-sm text-cream/60">Pick a vehicle to see it on the road ↑</p>}
<div className="mt-6 flex flex-wrap items-center gap-4"><button onClick={onStart} className="w-fit rounded-full bg-amber px-8 py-3.5 text-lg font-semibold text-night shadow-lg shadow-amber/30 transition hover:scale-105 hover:bg-cream">Start the journey</button><button onClick={onGarage} className="glass flex items-center gap-2 rounded-full px-5 py-3 text-base font-medium text-cream transition hover:bg-cream/15 sm:px-6 sm:py-3.5 sm:text-lg"><Car size={18}/>Garage</button><button onClick={onScore} className="glass flex items-center gap-2 rounded-full px-5 py-3 text-base font-medium text-cream transition hover:bg-cream/15 sm:px-6 sm:py-3.5 sm:text-lg"><Trophy size={18}/>Score</button>{chosen&&label&&<span className="text-sm text-cream/60">{label}</span>}</div>
<div role="group" aria-label="Song language" className="mt-5 flex flex-wrap gap-2">{(languages||[]).map(l=><button key={l} onClick={()=>setLang&&setLang(l)} aria-pressed={lang===l} className={`rounded-full border px-4 py-1.5 text-sm transition ${lang===l?'border-amber bg-amber text-night':'border-cream/25 bg-night/40 backdrop-blur-md hover:bg-cream/15'}`}>{l}</button>)}</div></div>
<a href="#poetry" aria-label="Scroll down" className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 text-cream/50 md:block"><span className="scroll-cue block h-9 w-5 rounded-full border border-cream/40"/></a>
</section>)}
