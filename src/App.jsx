import {lazy,Suspense,useState,useEffect,useRef} from 'react'; import {AnimatePresence} from 'framer-motion'
import useLocalStorage from './hooks/useLocalStorage.js'; import useYouTubePlayer from './hooks/useYouTubePlayer.js'
import {languages} from './data/poetry.js'; import {defaultPlaylists,emptyLists} from './data/sources.js'
import Hero from './components/Hero.jsx'; import Welcome from './components/Welcome.jsx'; import DevPopup from './components/DevPopup.jsx'; import {vehicles} from './data/vehicles.js'; import Poetry from './components/Poetry.jsx'; import Vehicles from './components/Vehicles.jsx'
import DrivingMode from './components/DrivingMode.jsx'; import Install from './components/Install.jsx'; import Journey from './components/Journey.jsx'; import Playlists from './components/Playlists.jsx'; import Garage from './components/Garage.jsx'; import Score from './components/Score.jsx'; import {PlayerBar} from './components/Music.jsx'; import {LiveButton,Navbar,HowTo,Footer} from './components/Extras.jsx'
const DriverView=lazy(()=>import('./components/DriverView.jsx'))
const norm=a=>(a||[]).map(x=>typeof x==='string'?{id:x,name:''}:x)
export default function App(){
 const [lang,setLang]=useLocalStorage('safar.lang','Hindi'),[vehicle,setVehicle]=useLocalStorage('safar.vehicle','bus')
 const [theme,setTheme]=useLocalStorage('safar.theme','dark'),[vol,setVol]=useLocalStorage('safar.vol',80),[muted,setMuted]=useLocalStorage('safar.muted',false)
 const [lists,setLists]=useLocalStorage('safar.playlists.v2',emptyLists),[source,setSource]=useLocalStorage('safar.source','default')
 const [splash,setSplash]=useState(true),[journey,setJourney]=useState(false),[manage,setManage]=useState(false),[drive,setDrive]=useState(false),[cabin,setCabin]=useState(false),[garageOpen,setGarageOpen]=useState(false),[scoreOpen,setScoreOpen]=useState(false),[msg,setMsg]=useState('')
 const p=useYouTubePlayer('yt-player')
 useEffect(()=>{p.volume(vol)},[vol,p.ready]);useEffect(()=>{p.mute(muted)},[muted,p.ready])
 useEffect(()=>{document.documentElement.classList.toggle('light',theme==='light')},[theme])
 useEffect(()=>{const t=setTimeout(()=>setSplash(false),2400);return()=>clearTimeout(t)},[])
 useEffect(()=>{if(!msg)return;const t=setTimeout(()=>setMsg(''),3000);return()=>clearTimeout(t)},[msg])
 const [pick,setPick]=useLocalStorage('safar.pick',{}),started=useRef(false)
 const mine=norm(lists[lang]),sel=pick[lang]&&mine.some(x=>x.id===pick[lang])?pick[lang]:'all'
 // what to play for a language: default playlist, or your own (all of them, or just the one you picked)
 const poolFor=l=>{const m=norm(lists[l]),sl=pick[l]&&m.some(x=>x.id===pick[l])?pick[l]:'all';return source==='default'||!m.length?[defaultPlaylists[l]]:sl==='all'?m.map(x=>x.id):[sl]}
 const startFor=l=>{const pool=poolFor(l),id=pool[Math.floor(Math.random()*pool.length)];if(!id)return false;if(source==='mine'&&!norm(lists[l]).length)setMsg(`No ${l} playlists of yours yet - playing the default`);return p.start(id)}
 const changeLanguage=nextLang=>{
  if(nextLang===lang)return
  setLang(nextLang)

  if(started.current){
   const pool=poolFor(nextLang)
   const id=pool[Math.floor(Math.random()*pool.length)]

   if(id&&p.start(id)){
    setMsg(`Now playing: ${nextLang}`)
   }else{
    setMsg('Player is not ready. Try again.')
   }
  }
 }
 const go=v=>{setVehicle(v);if(startFor(lang)){started.current=true;setJourney(false);setCabin(true)}else setMsg('Player is still loading. Try again in a moment.')}
 const add=(id,name='')=>setLists({...lists,[lang]:[...mine.filter(x=>x.id!==id),{id,name}]})
 const remove=id=>{setLists({...lists,[lang]:mine.filter(x=>x.id!==id)});if(pick[lang]===id)setPick({...pick,[lang]:'all'})}
 return(<>
 <AnimatePresence>{splash&&<Welcome key="welcome"/>}</AnimatePresence>
 <Navbar theme={theme} toggleTheme={()=>setTheme(theme==='light'?'dark':'light')} lang={lang} setLang={changeLanguage} languages={languages} onAdd={()=>setManage(true)} onDrive={()=>setDrive(true)}><LiveButton song={p.title} state={p.state}/></Navbar>
 <main><Hero onStart={()=>setJourney(true)} onGarage={()=>setGarageOpen(true)} onScore={()=>setScoreOpen(true)} vehicle={vehicle} setVehicle={setVehicle} vehicles={vehicles} riding={p.state==='playing'} lang={lang} setLang={changeLanguage} languages={languages}/><Poetry lang={lang}/><Vehicles vehicle={vehicle} setVehicle={setVehicle}/>
 <div id="player" aria-hidden="true" style={{position:'fixed',left:'-9999px',top:0,width:200,height:200,overflow:'hidden'}}><div id="yt-player"/></div>
 <HowTo/><Install/></main><Footer/>
 <AnimatePresence>{journey&&<Journey lang={lang} source={source} setSource={setSource} mine={mine} pick={sel} setPick={x=>setPick({...pick,[lang]:x})} onPick={go} onManage={()=>{setJourney(false);setManage(true)}} onClose={()=>setJourney(false)}/>}
 {cabin&&<Suspense fallback={null}><DriverView p={p} vehicle={vehicle} onClose={()=>setCabin(false)}/></Suspense>}
 {drive&&<DrivingMode p={p} vehicle={vehicle} vol={vol} setVol={setVol} muted={muted} setMuted={setMuted} lang={lang} setLang={changeLanguage} languages={languages} onClose={()=>setDrive(false)}/>}
 {manage&&<Playlists lang={lang} list={mine} pick={sel} onPick={x=>setPick({...pick,[lang]:x})} onAdd={add} onRemove={remove} onClose={()=>setManage(false)}/>}
 {garageOpen&&<Garage key="garage" vehicle={vehicle} setVehicle={setVehicle} onClose={()=>setGarageOpen(false)}/>}{scoreOpen&&<Score key="score" onClose={()=>setScoreOpen(false)}/>}</AnimatePresence>
 {msg&&<p role="status" className="fixed bottom-28 left-1/2 z-50 -translate-x-1/2 rounded-full bg-maroon px-4 py-2 text-sm">{msg}</p>}
 <DevPopup/><PlayerBar p={p} lang={lang} muted={muted} setMuted={setMuted} vol={vol} setVol={setVol}/></>)}
