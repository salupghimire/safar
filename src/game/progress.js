// Journey progress (guest mode): everything is stored on this device in localStorage.
const KEY='safar.progress'
export const MISSIONS=[
 {id:'km3',title:'Drive 3 km',badge:'Road Starter',ok:s=>s.km>=3},
 {id:'home',title:'Reach home',badge:'Home Again',ok:s=>s.homes>=1},
 {id:'smooth',title:'Drive 2 km without a bump',badge:'Smooth Driver',ok:s=>s.best>=2},
 {id:'boost',title:'Use the booster',badge:'Booster',ok:s=>s.boosts>=1},
 {id:'pax1',title:'Pick up your first passenger',badge:'First Fare',ok:s=>s.passengers>=1},
 {id:'pax5',title:'Pick up 5 passengers',badge:'Trusted Driver',ok:s=>s.passengers>=5},
]
export const DASH={amber:'#ffb547',ice:'#6fd3ff',green:'#8fd16a',rose:'#ff7a8a'}
const blank=()=>({km:0,run:0,best:0,homes:0,boosts:0,passengers:0,done:[],score:0})
export const load=()=>{try{return {...blank(),...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return blank()}}
export const save=p=>{try{localStorage.setItem(KEY,JSON.stringify(p))}catch{}}
export const loadGarage=()=>{try{return {paint:{},dash:'amber',...JSON.parse(localStorage.getItem('safar.garage')||'{}')}}catch{return {paint:{},dash:'amber'}}}
export const scoreOf=p=>Math.round(p.km*100+p.homes*500+p.boosts*50+(p.passengers||0)*200+p.done.length*250)
// Feed one HUD sample (every 250 ms). Returns the missions completed by this sample. Cheap: a few additions.
export function track(p,prev,h){
 const fresh=[]
 if(prev){
  const d=prev.left-h.left
  if(d>0&&d<0.5){p.km+=d;p.run+=d;p.best=Math.max(p.best,p.run)}
  else if(h.left-prev.left>3){p.homes++;p.run=0} // arrived, then the journey restarted
  if(h.hits>prev.hits)p.run=0                      // a bump ends the smooth run
  if(h.boost>0&&!(prev.boost>0))p.boosts++
  const np=(h.pickups|0)-(prev.pickups|0);if(np>0)p.passengers=(p.passengers||0)+np
 }
 for(const m of MISSIONS)if(!p.done.includes(m.id)&&m.ok(p)){p.done.push(m.id);fresh.push(m)}
 p.score=scoreOf(p);return fresh}
