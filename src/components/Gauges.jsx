import {CONFIGS} from '../sim/vehicleConfigs.js'
const ang=f=>-120+240*Math.min(1,Math.max(0,f))
function Dial({label,value,max,step,every,unit,redFrom,accent,fmt=x=>x}){
 const n=Math.round(max/step),ticks=[...Array(n+1)].map((_,i)=>{const a=(-120+240*i/n-90)*Math.PI/180,major=i%every===0,r1=major?36:39,red=redFrom!=null&&i*step>=redFrom
  return <g key={i}><line x1={Math.cos(a)*r1} y1={Math.sin(a)*r1} x2={Math.cos(a)*43} y2={Math.sin(a)*43} stroke={red?'#ff5a3a':'#e8b86d'} strokeWidth={major?1.6:.8}/>{major&&<text x={Math.cos(a)*28} y={Math.sin(a)*28+2} textAnchor="middle" fontSize="6" fill="#fff3e0">{fmt(i*step)}</text>}</g>})
 return(<svg viewBox="-50 -50 100 100" className="h-[4.5rem] w-[4.5rem] sm:h-24 sm:w-24" role="img" aria-label={`${label} ${Math.round(value)} ${unit}`}>
  <circle r="48" fill="#0a0e1f" fillOpacity=".8" stroke="#e8b86d" strokeWidth="2"/>{ticks}
  <text y="20" textAnchor="middle" fontSize="6" fill="#e8b86d" letterSpacing="1">{label}</text><text y="29" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff3e0">{Math.round(value)} {unit}</text>
  <g className="needle" style={{transform:`rotate(${ang(value/max)}deg)`}}><path d="M-1.6 5 L0 -37 L1.6 5Z" fill={accent}/></g><circle r="3.2" fill="#e8b86d"/></svg>)}
// Vintage dashboard: two analog dials driven by the real vehicle state (speed, engine rpm) + indicators.
export default function Gauges({vehicle,kmh,rpm,boost,ready,lights,accent}){
 const C=CONFIGS[vehicle],smax=Math.ceil(C.vmax*1.3*3.6/20)*20,rmax=Math.ceil(C.engine.red/1000)
 return(<div className="pointer-events-none absolute bottom-[5.5rem] left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 sm:flex" aria-label="Dashboard">
  <div className="flex items-end gap-2"><Dial label="KM/H" value={kmh} max={smax} step={10} every={2} unit="" accent={accent} fmt={x=>x}/><Dial label={C.engine.type==='ev'?'POWER':'RPM x1000'} value={rpm/1000} max={rmax} step={1} every={C.engine.type==='ev'?2:1} unit="" redFrom={C.engine.type==='ev'?null:C.engine.up/1000} accent={accent}/></div>
  <p className="flex gap-3 rounded-full bg-night/80 px-3 py-1 text-[10px] uppercase tracking-widest text-cream/80"><span style={{color:'#8fd16a'}}>● Engine on</span><span style={{color:lights?'#ffb547':'#7a7466'}}>● Headlights</span><span style={{color:boost>0?accent:ready?'#8fd16a':'#7a7466'}}>● Boost</span></p></div>)}
