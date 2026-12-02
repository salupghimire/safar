import {useEffect,useState} from 'react'; import {motion} from 'framer-motion'
// Short intro when the journey starts: the driver walks up, opens the door (or climbs on the bike), gets in, engine starts.
const SKIN='#e3a77a',SHIRT='#fff3e0',PANT='#2b3a63'
const car={x0:30,xs:212,xm:214,ym:-6,sm:.95,xe:216,ye:-12,se:.85,ghost:0}
const CFG={ev:{...car,c:['#e7e1d2','#a9a392']},suv:{...car,c:['#6a7d52','#2a3422']},
 bus:{c:['#9a3424','#4a150e'],x0:30,xs:338,xm:344,ym:-12,sm:1,xe:350,ye:-22,se:1,ghost:0},
 truck:{c:['#a85530','#4a2112'],x0:30,xs:314,xm:316,ym:-14,sm:1,xe:318,ye:-28,se:1,ghost:0},
 bike:{c:['#e0a040','#8a5a18'],x0:30,xs:128,xm:168,ym:-18,sm:.95,xe:192,ye:-4,se:.8,ghost:1}}
const Wheel=({x,y,r})=><g><circle cx={x} cy={y} r={r} fill="#0b0b0d"/><circle cx={x} cy={y} r={r*.55} fill="#b7bcc6"/><circle cx={x} cy={y} r={r*.2} fill="#15161a"/></g>
const Man=()=><g><rect className="bd-leg" x="-7" y="-30" width="6" height="30" rx="3" fill={PANT}/><rect className="bd-leg b" x="1" y="-30" width="6" height="30" rx="3" fill={PANT}/>
 <rect x="-8" y="-58" width="16" height="32" rx="7" fill={SHIRT}/><circle cx="0" cy="-65" r="7.5" fill={SKIN}/><path d="M-7.5 -66 Q0 -76 7.5 -66 Z" fill="#1a1410"/></g>
const Car=({c})=><g><Wheel x={152} y={156} r={14}/><Wheel x={270} y={156} r={14}/>
 <path d="M118 158 V140 Q118 134 126 132 L160 128 L180 112 H252 L278 130 L298 134 Q306 137 306 146 V158 Z" fill={c[0]}/>
 <path d="M186 117 H248 L266 130 H176 Z" fill="#0d1424"/><rect x="192" y="131" width="40" height="27" fill="#0a0c12"/>
 <g className="bd-head"><circle cx="212" cy="123" r="5.5" fill={SKIN}/><rect x="206" y="128" width="12" height="4" fill={SHIRT}/></g>
 <g className="bd-door"><rect x="192" y="131" width="40" height="27" rx="3" fill={c[0]} stroke="rgba(0,0,0,.35)"/><rect x="196" y="134" width="14" height="3" fill={c[1]}/></g>
 <circle className="bd-glow" cx="304" cy="142" r="22" fill="url(#hl)"/></g>
const Bus=({c})=><g><rect x="40" y="38" width="332" height="110" rx="10" fill={c[0]}/><rect x="40" y="116" width="332" height="8" fill="#fff3e0"/>
 {[0,1,2,3,4,5].map(i=><rect key={i} x={58+i*46} y="56" width="34" height="34" rx="3" fill="#fff3e0" opacity=".85"/>)}
 <Wheel x={296} y={148} r={22}/><Wheel x={96} y={148} r={22}/><rect x="326" y="66" width="42" height="82" fill="#0a0c12"/><rect x="322" y="158" width="30" height="4" fill="#2b2f3a"/>
 <g className="bd-head"><circle cx="346" cy="92" r="6" fill={SKIN}/><rect x="340" y="98" width="12" height="8" fill={SHIRT}/></g>
 <g className="bd-door"><rect x="326" y="66" width="42" height="82" rx="3" fill={c[1]}/><rect x="330" y="72" width="34" height="34" rx="2" fill="#0d1424" opacity=".55"/></g>
 <circle className="bd-glow" cx="372" cy="136" r="26" fill="url(#hl)"/></g>
const Truck=({c})=><g><rect x="40" y="52" width="216" height="90" rx="3" fill={c[1]}/><rect x="40" y="96" width="216" height="8" fill="#fff3e0" opacity=".8"/><rect x="40" y="140" width="332" height="10" fill="#17171c"/>
 <path d="M262 148 V62 Q262 54 270 54 H334 L358 90 H372 V148 Z" fill={c[0]}/><Wheel x={346} y={149} r={21}/><Wheel x={120} y={149} r={21}/><Wheel x={162} y={149} r={21}/>
 <rect x="292" y="88" width="40" height="58" fill="#0a0c12"/><rect x="298" y="156" width="34" height="4" fill="#2b2f3a"/>
 <g className="bd-head"><circle cx="314" cy="104" r="6" fill={SKIN}/><rect x="308" y="110" width="12" height="8" fill={SHIRT}/></g>
 <g className="bd-door"><rect x="292" y="88" width="40" height="58" rx="3" fill={c[0]} stroke="rgba(0,0,0,.35)"/><rect x="297" y="93" width="30" height="24" rx="2" fill="#0d1424" opacity=".6"/></g>
 <circle className="bd-glow" cx="372" cy="130" r="26" fill="url(#hl)"/></g>
const Bike=({c})=><g><Wheel x={170} y={157} r={13}/><Wheel x={228} y={157} r={13}/>
 <path d="M170 157 L186 140 L214 136 L228 157" fill="none" stroke={c[1]} strokeWidth="4" strokeLinecap="round"/><path d="M228 157 L219 126 M213 124 L225 121" fill="none" stroke="#b7bcc6" strokeWidth="3" strokeLinecap="round"/>
 <ellipse cx="204" cy="133" rx="13" ry="6" fill={c[0]}/><rect x="174" y="134" width="26" height="5" rx="2" fill="#15161a"/><rect x="190" y="141" width="18" height="14" rx="3" fill="#2a2d34"/>
 <circle cx="231" cy="126" r="4" fill="#fff6cf"/><circle className="bd-glow" cx="233" cy="126" r="24" fill="url(#hl)"/></g>
const SHAPE={ev:Car,suv:Car,bus:Bus,truck:Truck,bike:Bike}
export default function Boarding({vehicle,onDone}){
 const k=CFG[vehicle]||CFG.bus,V=SHAPE[vehicle]||Bus,[label,setLabel]=useState(vehicle==='bike'?'Hopping on…':'Getting in…')
 useEffect(()=>{const a=setTimeout(()=>setLabel('Starting the engine…'),2400),b=setTimeout(onDone,3600);return()=>{clearTimeout(a);clearTimeout(b)}},[onDone])
 const vars={'--x0':`${k.x0}px`,'--xs':`${k.xs}px`,'--xm':`${k.xm}px`,'--ym':`${k.ym}px`,'--sm':k.sm,'--xe':`${k.xe}px`,'--ye':`${k.ye}px`,'--se':k.se,'--ghost':k.ghost}
 return(<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:.35}} onClick={onDone} role="status" aria-label="Getting into the vehicle" className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-night via-[#1b1233] to-[#4a1a33] p-4">
  <button onClick={onDone} className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] rounded-full border border-gold/40 bg-night/60 px-4 py-2 text-sm">Skip</button>
  <svg viewBox="0 0 420 220" className="w-full max-w-lg" aria-hidden="true">
   <defs><radialGradient id="hl"><stop offset="0" stopColor="#fff2c0" stopOpacity=".95"/><stop offset="1" stopColor="#ffb547" stopOpacity="0"/></radialGradient></defs>
   {[...Array(26)].map((_,i)=><circle key={i} cx={(i*53)%420} cy={(i*29)%110} r={i%4?.7:1.3} fill="#fff3e0" opacity=".55"/>)}
   <circle cx="350" cy="40" r="16" fill="#ffe7b0" opacity=".9"/>
   <rect y="170" width="420" height="50" fill="#14161f"/><line x1="0" x2="420" y1="196" y2="196" stroke="#e8b86d" strokeDasharray="22 16" opacity=".5"/>
   <V c={k.c}/>
   <g transform="translate(0 170)"><g className="bd-fig" style={vars}><Man/></g></g>
  </svg>
  <p className="mt-6 font-display text-xl text-gold">{label}</p></motion.div>)}
