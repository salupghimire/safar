import {useEffect,useRef,useState} from 'react'
let apiPromise
const loadApi=()=>apiPromise||(apiPromise=new Promise(r=>{if(window.YT?.Player)return r(window.YT)
 const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s);window.onYouTubeIframeAPIReady=()=>r(window.YT)}))
const ERR={2:'Invalid playlist or video.',5:'Player error.',100:'A video was removed or private. Skipping.',101:'A video blocks embedding. Skipping.',150:'A video blocks embedding. Skipping.'}
export default function useYouTubePlayer(containerId){
 const p=useRef(null)
 const [st,setSt]=useState({ready:false,state:'idle',time:0,dur:0,error:null,title:'',author:''})
 useEffect(()=>{let t,dead;loadApi().then(YT=>{if(dead)return
  p.current=new YT.Player(containerId,{width:'100%',height:'100%',playerVars:{playsinline:1,rel:0,controls:0,disablekb:1},events:{
  onReady:()=>setSt(s=>({...s,ready:true})),
  onStateChange:e=>{const n={[-1]:'idle',0:'ended',1:'playing',2:'paused',3:'buffering',5:'idle'}[e.data];const d=p.current.getVideoData?.()||{}
   setSt(s=>({...s,state:n,error:null,title:d.title||s.title,author:d.author||s.author}))},
  onError:e=>{setSt(s=>({...s,state:'error',error:ERR[e.data]||'Playback error.'}));if([100,101,150].includes(e.data))setTimeout(()=>p.current?.nextVideo?.(),1200)}}})
  t=setInterval(()=>{const x=p.current;if(x?.getCurrentTime)setSt(s=>({...s,time:x.getCurrentTime(),dur:x.getDuration()||0}))},500)})
  return()=>{dead=true;clearInterval(t);p.current?.destroy?.()}},[containerId])
 return {...st,
  start:id=>{const x=p.current;if(!x?.loadPlaylist)return false;x.setShuffle(true);x.loadPlaylist({listType:'playlist',list:id,index:0});setTimeout(()=>{x.setShuffle(true);x.setLoop(true)},800);return true},
  play:()=>p.current?.playVideo(),pause:()=>p.current?.pauseVideo(),next:()=>p.current?.nextVideo(),prev:()=>p.current?.previousVideo(),
  seek:s=>p.current?.seekTo(s,true),volume:v=>p.current?.setVolume(v),mute:m=>m?p.current?.mute():p.current?.unMute()}}
