import {motion} from 'framer-motion'; import {Volume2} from 'lucide-react'; import {vehicles} from '../data/vehicles.js'
// Real horn recordings: drop licensed/original files in public/sounds/ named truck.mp3, bus.mp3, ev.mp3, suv.mp3, bike.mp3.
// If a file is missing, a synthesized horn plays instead.
function synth(v){try{const C=new (window.AudioContext||window.webkitAudioContext)(),t=C.currentTime,d=v.ms/1000
 const g=C.createGain(),lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=v.id==='truck'?1400:2600;g.connect(lp);lp.connect(C.destination)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+.04);g.gain.setValueAtTime(.22,t+d-.08);g.gain.linearRampToValueAtTime(0,t+d)
 v.hz.forEach(f=>['sawtooth','square'].forEach((ty,i)=>{const o=C.createOscillator(),og=C.createGain();og.gain.value=i?.35:1;o.type=ty;o.frequency.value=f;o.connect(og);og.connect(g);o.start(t);o.stop(t+d+.05)}))
 setTimeout(()=>C.close(),v.ms+300)}catch{}}
export function honk(v){const a=new Audio(`./sounds/${v.id}.mp3`);a.volume=.7;let done=false;const fb=()=>{if(!done){done=true;synth(v)}}
 a.addEventListener('error',fb);a.play().catch(fb)}
export default function Vehicles({vehicle,setVehicle}){const cur=vehicles.find(v=>v.id===vehicle)
return(<section id="vehicle" className="mx-auto max-w-5xl px-6 py-20"><h2 className="font-display text-3xl">Choose your ride</h2>
<p className="mt-2 max-w-lg text-cream/70">Picking a vehicle changes the horn. Your song keeps playing.</p>
<div role="radiogroup" aria-label="Vehicle" className="mt-8 flex flex-wrap gap-3">
{vehicles.map(v=><motion.button whileTap={{scale:.96}} key={v.id} role="radio" aria-checked={v.id===vehicle} onClick={()=>{setVehicle(v.id);honk(v)}}
className={`rounded-full border px-5 py-2.5 transition ${v.id===vehicle?'border-amber bg-amber text-night':'border-gold/40 hover:bg-gold/10'}`}>{v.label}</motion.button>)}</div>
<button onClick={()=>honk(cur)} className="mt-8 flex items-center gap-2 rounded-full bg-maroon px-6 py-3 transition hover:bg-maroon/80"><Volume2 size={18}/>Horn — {cur.label}</button></section>)}
