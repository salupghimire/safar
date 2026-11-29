import {useState,useEffect} from 'react'; import {AnimatePresence} from 'framer-motion'
import useLocalStorage from './hooks/useLocalStorage.js'; import useYouTubePlayer from './hooks/useYouTubePlayer.js'
import {languages} from './data/poetry.js'; import {defaultPlaylists,emptyLists} from './data/sources.js'
import Hero from './components/Hero.jsx'; import Poetry from './components/Poetry.jsx'; import Vehicles from './components/Vehicles.jsx'
import DrivingMode from './components/DrivingMode.jsx'; import DriverView from './components/DriverView.jsx'; import Install from './components/Install.jsx'; import Journey from './components/Journey.jsx'; import Playlists from './components/Playlists.jsx'; import {PlayerBar} from './components/Music.jsx'; import {LiveButton,Navbar,HowTo,Footer} from './components/Extras.jsx'
export default function App(){
 const [lang,setLang]=useLocalStorage('safar.lang','Hindi'),[vehicle,setVehicle]=useLocalStorage('safar.vehicle','bus')
 const [vol,setVol]=useLocalStorage('safar.vol',80),[muted,setMuted]=useLocalStorage('safar.muted',false)
 const [lists,setLists]=useLocalStorage('safar.playlists.v2',emptyLists),[source,setSource]=useLocalStorage('safar.source','default')
 const [journey,setJourney]=useState(false),[manage,setManage]=useState(false),[drive,setDrive]=useState(false),[cabin,setCabin]=useState(false),[msg,setMsg]=useState('')
 const p=useYouTubePlayer('yt-player')
 const [musicStarted,setMusicStarted]=useState(false)
 useEffect(()=>{p.volume(vol)},[vol,p.ready]);useEffect(()=>{p.mute(muted)},[muted,p.ready])
 useEffect(()=>{if(!msg)return;const t=setTimeout(()=>setMsg(''),3000);return()=>clearTimeout(t)},[msg])
 const startPlaylistForLanguage = targetLang => {
  const pool = source === 'default'
   ? [defaultPlaylists[targetLang]]
   : (lists[targetLang] || [])

  const id = pool[Math.floor(Math.random() * pool.length)]

  if (!id) {
   setMsg('No ' + targetLang + ' playlist selected. Add a playlist first.')
   return false
  }

  if (!p.ready) {
   setMsg(p.error || 'YouTube player is still loading. Try again shortly.')
   return false
  }

  if (!p.start(id, targetLang)) {
   setMsg('Could not start the ' + targetLang + ' playlist. Please try again.')
   return false
  }

  return true
 }

 const changeLanguage = nextLang => {
  setLang(nextLang)

  if (musicStarted) {
   startPlaylistForLanguage(nextLang)
  }
 }
 const mine=lists[lang]||[]
 const go=v=>{
  setVehicle(v)

  if (startPlaylistForLanguage(lang)) {
   setMusicStarted(true)
   setJourney(false)
   setCabin(true)
  }
 }
 const add=id=>setLists({...lists,[lang]:[...new Set([...mine,id])]})
 const remove=id=>setLists({...lists,[lang]:mine.filter(x=>x!==id)})
 return(<>
 <Navbar lang={lang} setLang={changeLanguage} languages={languages} onAdd={()=>setManage(true)} onDrive={()=>setDrive(true)}><LiveButton song={p.title} state={p.state}/></Navbar>
 <main><Hero onStart={()=>setJourney(true)} vehicle={vehicle} riding={p.state==='playing'}/><Poetry lang={lang}/><Vehicles vehicle={vehicle} setVehicle={setVehicle}/>
 <div id="player" aria-hidden="true" style={{position:'fixed',left:'-9999px',top:0,width:200,height:200,overflow:'hidden'}}><div id="yt-player"/></div>
 <HowTo/><Install/></main><Footer/>
 <AnimatePresence>{journey&&<Journey lang={lang} source={source} setSource={setSource} mineCount={mine.length} onPick={go} onManage={()=>{setJourney(false);setManage(true)}} onClose={()=>setJourney(false)}/>}
 {cabin&&<DriverView p={p} vehicle={vehicle} onClose={()=>setCabin(false)}/>}
 {drive&&<DrivingMode p={p} vehicle={vehicle} vol={vol} setVol={setVol} muted={muted} setMuted={setMuted} onClose={()=>setDrive(false)}/>}
 {manage&&<Playlists lang={lang} list={mine} onAdd={add} onRemove={remove} onClose={()=>setManage(false)}/>}</AnimatePresence>
 {msg&&<p role="status" className="fixed bottom-28 left-1/2 z-50 -translate-x-1/2 rounded-full bg-maroon px-4 py-2 text-sm">{msg}</p>}
 <PlayerBar p={p} lang={lang} muted={muted} setMuted={setMuted} vol={vol} setVol={setVol}/></>)}
