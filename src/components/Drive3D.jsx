import {useEffect,useRef} from 'react'
import {createDriveScene} from '../game/scene3d.js'
// Thin React wrapper around the three.js scene. All movement comes from the shared model in game/vehicleControl.js
// (the same input object the 2D views use), so keyboard and touch behave identically here.
export default function Drive3D({vehicle,input,onFail}){
 const cv=useRef(null),speed=useRef(null),vig=useRef(null),fail=useRef(onFail)
 fail.current=onFail
 useEffect(()=>{
  const reduce=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  let scene=null
  try{
   scene=createDriveScene({canvas:cv.current,vehicle,input,reduceMotion:reduce,onFrame:f=>{
    if(f.lost){fail.current&&fail.current();return}
    if(speed.current)speed.current.textContent=f.kmh+' km/h'
    if(vig.current&&!reduce)vig.current.style.opacity=String(f.blur)
   }})
  }catch(err){console.error('SAFAR: 3D view unavailable, using the 2D view.',err);fail.current&&fail.current();return}
  return()=>scene&&scene.dispose()
 },[vehicle,input])
 return(<div className="absolute inset-0">
  <canvas key={vehicle} ref={cv} role="img" aria-label="3D night road. Drive with W, A, S, D and Space, or the on-screen controls." className="h-full w-full touch-none"/>
  <div ref={vig} aria-hidden="true" className="pointer-events-none absolute inset-0" style={{opacity:0,background:'radial-gradient(ellipse at 50% 58%, rgba(0,0,0,0) 42%, rgba(0,0,0,.6) 100%)'}}/>
  <div className="pointer-events-none absolute left-3 top-16 rounded-lg bg-night/70 px-3 py-2 text-xs sm:left-4"><p ref={speed}>0 km/h</p><p className="text-[10px] text-cream/50">Simulated ride · not driving guidance</p></div>
 </div>)}
