import {useCallback,useEffect,useRef,useState} from 'react'
// One input object for keyboard, touch buttons AND phone tilt. Each source is tracked separately and merged,
// so releasing one never cancels the other and nothing can stay "stuck".
// input = {throttle,brake,slow,left,right, rev (reverse gear on/off), steer (-1..1 analog, from tilt)}
const KEYS={KeyW:'throttle',ArrowUp:'throttle',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyS:'slow',ArrowDown:'slow',Space:'brake',ShiftLeft:'boost',ShiftRight:'boost',KeyB:'boost'}
const blank=()=>({throttle:false,left:false,right:false,slow:false,brake:false,boost:false})
const typing=t=>!!t&&(t.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(t.tagName))
export default function useDriveInput(active=true){
 const input=useRef({...blank(),rev:false,steer:0}),kb=useRef(blank()),touch=useRef(blank()),binds=useRef({}),revRef=useRef(false),tilt=useRef(0),flipRef=useRef(1)
 const [rev,setRev]=useState(false),[mode,setModeState]=useState('buttons'),[tiltMsg,setTiltMsg]=useState(''),[flipped,setFlipped]=useState(false)
 const sync=useCallback(()=>{for(const k in kb.current)input.current[k]=kb.current[k]||touch.current[k];input.current.rev=revRef.current;input.current.steer=tilt.current},[])
 const toggleRev=useCallback(()=>{revRef.current=!revRef.current;setRev(revRef.current);sync()},[sync])
 useEffect(()=>{if(!active)return
  const clear=()=>{kb.current=blank();touch.current=blank();tilt.current=0;sync()}
  const down=e=>{if(typing(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='KeyR'){if(!e.repeat)toggleRev();return};const a=KEYS[e.code];if(!a)return;e.preventDefault();kb.current[a]=true;sync()}
  const up=e=>{const a=KEYS[e.code];if(!a)return;if(a==='brake')e.preventDefault();kb.current[a]=false;sync()}
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear)
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear()}},[active,sync,toggleRev])
 // Tilt steering: hold the phone like a steering wheel and turn it. Uses the direction of "up" inside the screen plane,
 // so it works in portrait and landscape without calibration.
 useEffect(()=>{if(!active||mode!=='tilt')return;let got=false
  const t=setTimeout(()=>{if(!got){setTiltMsg('No tilt sensor data. Using buttons.');setModeState('buttons')}},2500)
  const h=e=>{if(e.beta==null||e.gamma==null)return;got=true
   const b=e.beta*Math.PI/180,g=e.gamma*Math.PI/180,ux=-Math.cos(b)*Math.sin(g),uy=Math.sin(b),A=((((screen.orientation&&screen.orientation.angle)??window.orientation??0)%360)+360)%360
   let sx=ux,sy=uy;if(A===90){sx=-uy;sy=ux}else if(A===180){sx=-ux;sy=-uy}else if(A===270){sx=uy;sy=-ux}
   const deg=Math.atan2(-sx,sy)*180/Math.PI*flipRef.current,a=Math.abs(deg)
   tilt.current=a<5?0:Math.sign(deg)*Math.min(1,(a-5)/25);sync()}
  window.addEventListener('deviceorientation',h)
  return()=>{clearTimeout(t);window.removeEventListener('deviceorientation',h);tilt.current=0;sync()}},[active,mode,sync])
 const setMode=useCallback(async m=>{
  if(m!=='tilt'){setModeState('buttons');setTiltMsg('');tilt.current=0;sync();return}
  try{
   if(typeof DeviceOrientationEvent==='undefined'){setTiltMsg('Tilt steering is not supported on this device. Using buttons.');return}
   if(typeof DeviceOrientationEvent.requestPermission==='function'){const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted'){setTiltMsg('Tilt permission was not allowed. Using buttons.');return}}
   setTiltMsg('');setModeState('tilt')
  }catch{setTiltMsg('Could not start tilt steering. Using buttons.')}},[sync])
 const flipTilt=useCallback(()=>{flipRef.current*=-1;setFlipped(flipRef.current<0)},[])
 const bind=useCallback(name=>{if(!binds.current[name]){const rel=()=>{touch.current[name]=false;sync()}
  binds.current[name]={onPointerDown:e=>{e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}touch.current[name]=true;sync()},
   onPointerUp:rel,onPointerCancel:rel,onLostPointerCapture:rel,onContextMenu:e=>e.preventDefault()}}
  return binds.current[name]},[sync])
 return {input,bind,rev,toggleRev,mode,setMode,tiltMsg,flipped,flipTilt}}
