import {useEffect,useRef,useState} from 'react'

let apiPromise

const loadApi=()=>apiPromise||(apiPromise=new Promise(resolve=>{
 if(window.YT?.Player)return resolve(window.YT)
 const s=document.createElement('script')
 s.src='https://www.youtube.com/iframe_api'
 document.head.appendChild(s)
 window.onYouTubeIframeAPIReady=()=>resolve(window.YT)
}))

const ERR={
 2:'Invalid playlist or video.',
 5:'Player error.',
 100:'A video was removed or is private. Skipping.',
 101:'A video blocks embedding. Skipping.',
 150:'A video blocks embedding. Skipping.',
 153:'YouTube could not verify the player connection.'
}

const STATES={[-1]:'idle',0:'ended',1:'playing',2:'paused',3:'buffering',5:'idle'}

export default function useYouTubePlayer(containerId){
 const p=useRef(null)
 const yt=useRef(null)
 const parent=useRef(null)
 const gen=useRef(0)
 const needShuffle=useRef(false)

 const [st,setSt]=useState({
  ready:false,state:'idle',time:0,dur:0,
  error:null,title:'',author:''
 })

 // Builds a brand-new YouTube player. Every language switch uses this, so
 // no old playlist, shuffle order or loop state can leak into the new language.
 const build=listId=>{
  const YT=yt.current
  if(!YT||!parent.current)return false

  const myGen=++gen.current
  const old=p.current
  p.current=null
  try{old?.destroy?.()}catch(err){}

  const host=document.createElement('div')
  host.id=`${containerId}-${myGen}`
  parent.current.appendChild(host)

  needShuffle.current=!!listId

  const vars={playsinline:1,rel:0,controls:1}
  if(listId){
   vars.listType='playlist'
   vars.list=listId
   vars.autoplay=1
  }

  if(listId){
   setSt(s=>({...s,ready:false,state:'buffering',error:null,title:'',author:'',time:0,dur:0}))
  }

  p.current=new YT.Player(host.id,{
   width:'100%',
   height:'100%',
   playerVars:vars,
   events:{
    onReady:()=>{
     if(gen.current===myGen)setSt(s=>({...s,ready:true}))
    },

    onStateChange:e=>{
     if(gen.current!==myGen)return
     const x=p.current

     if(e.data===1&&needShuffle.current){
      try{
       const list=x?.getPlaylist?.()||[]
       if(list.length){
        needShuffle.current=false
        x.setLoop(true)
        if(list.length>1){
         x.setShuffle(true)
         x.playVideoAt(Math.floor(Math.random()*list.length))
        }
       }
      }catch(err){
       console.warn('SAFAR shuffle error:',err)
      }
     }

     const d=x?.getVideoData?.()||{}

     setSt(s=>({
      ...s,
      state:STATES[e.data]||s.state,
      error:null,
      title:d.title||s.title,
      author:d.author||s.author
     }))
    },

    onError:e=>{
     if(gen.current!==myGen)return
     needShuffle.current=false

     setSt(s=>({
      ...s,
      state:'error',
      error:ERR[e.data]||`Playback error (${e.data}).`
     }))

     if([100,101,150].includes(e.data)){
      setTimeout(()=>{if(gen.current===myGen)p.current?.nextVideo?.()},1200)
     }
    }
   }
  })

  return true
 }

 useEffect(()=>{
  let timer
  let dead=false

  loadApi().then(YT=>{
   if(dead)return
   yt.current=YT
   parent.current=document.getElementById(containerId)?.parentNode||null

   // empty player first, so the API is ready; playlists are loaded by start()
   build('')

   timer=setInterval(()=>{
    const x=p.current
    if(x?.getCurrentTime){
     setSt(s=>({
      ...s,
      time:x.getCurrentTime(),
      dur:x.getDuration()||0
     }))
    }
   },500)
  })

  return()=>{
   dead=true
   gen.current++
   clearInterval(timer)
   try{p.current?.destroy?.()}catch(err){}
   p.current=null
  }
 },[containerId])

 return {
  ...st,

  start:id=>{
   if(!id)return false
   try{
    return build(id)
   }catch(err){
    needShuffle.current=false
    console.error('SAFAR playlist loading error:',err)
    return false
   }
  },

  play:()=>p.current?.playVideo?.(),
  pause:()=>p.current?.pauseVideo?.(),
  next:()=>p.current?.nextVideo?.(),
  prev:()=>p.current?.previousVideo?.(),
  seek:s=>p.current?.seekTo?.(s,true),
  volume:v=>p.current?.setVolume?.(v),
  mute:m=>m?p.current?.mute?.():p.current?.unMute?.()
 }
}
