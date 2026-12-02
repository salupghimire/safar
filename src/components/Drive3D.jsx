import {useEffect,useRef,useState} from 'react'
import * as THREE from 'three'
import {createDriveEngine} from '../sim/driveEngine.js'
// Thin React wrapper: owns the WebGL renderer + canvas, runs the loop, mirrors engine state into the HUD.
export default function Drive3D({vehicle,view,input,titleRef,tod,weather,onFail}){
 const host=useRef(null),eng=useRef(null),flash=useRef(null),viewRef=useRef(view),[hud,setHud]=useState({kmh:0,gear:'-',left:6,hits:0,note:''})
 viewRef.current=view
 useEffect(()=>{
  const el=host.current;let renderer,raf,iv,dead=false,ro
  try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch(e){onFail&&onFail();return}
  const low=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<700,fail=()=>{if(!dead){dead=true;onFail&&onFail()}}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1.5:2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap
  const cv=renderer.domElement;Object.assign(cv.style,{width:'100%',height:'100%',display:'block',touchAction:'none'});el.appendChild(cv)
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()})
  const makeEnv=(world)=>{const pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene(),c=(h,m)=>new THREE.Color(h).multiplyScalar(m)
   const mat=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{top:{value:c(world.N.sky[0],2)},mid:{value:c(world.N.sky[1],2)},hor:{value:c(world.N.sky[2],2.5)}},vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 top;uniform vec3 mid;uniform vec3 hor;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(hor,mid,smoothstep(0.,.35,h));c=mix(c,top,smoothstep(.3,1.,h));gl_FragColor=vec4(c,1.);}'})
   es.add(new THREE.Mesh(new THREE.SphereGeometry(50,16,8),mat))
   ;[['#ffe0a0',[30,12,-20]],['#9fc4ff',[-30,18,10]],['#ff5a3a',[0,8,40]],['#ffffff',[0,45,0]]].forEach(([col,p])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(14,3,3),new THREE.MeshBasicMaterial({color:c(col,5)}));b.position.set(...p);b.lookAt(0,0,0);es.add(b)})
   const rt=pm.fromScene(es,.04);pm.dispose();return rt.texture}
  let engine
  try{engine=createDriveEngine({renderer,kind:vehicle,input,getTitle:()=>(titleRef&&titleRef.current)||'',quality:low?0.5:1,view:viewRef.current,reduceMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,makeEnv});eng.current=engine;engine.setConditions({tod,weather})}
  catch(e){console.error('SAFAR 3D failed, using 2D view',e);renderer.dispose();cv.remove();fail();return}
  ro=new ResizeObserver(()=>{const r=el.getBoundingClientRect();if(r.width&&r.height){renderer.setSize(r.width,r.height,false);engine.resize(r.width,r.height)}});ro.observe(el)
  const loop=(t)=>{if(dead)return;try{engine.frame(t)}catch(e){console.error(e);fail();return}if(flash.current)flash.current.style.opacity=String(engine.state.flash*.5);raf=requestAnimationFrame(loop)}
  raf=requestAnimationFrame(loop);iv=setInterval(()=>setHud(engine.hud()),250)
  return()=>{dead=true;cancelAnimationFrame(raf);clearInterval(iv);ro&&ro.disconnect();eng.current=null;try{engine.dispose()}catch{}renderer.dispose();renderer.forceContextLoss&&renderer.forceContextLoss();cv.remove()}},[vehicle])
 useEffect(()=>{eng.current&&eng.current.setView(view)},[view])
 useEffect(()=>{eng.current&&eng.current.setConditions({tod,weather})},[tod,weather])
 return(<div className="absolute inset-0"><div ref={host} className="absolute inset-0" role="img" aria-label="3D night highway. Drive with W, A, S, D and Space, or the on-screen controls."/>
 <div ref={flash} className="pointer-events-none absolute inset-0 bg-red-600 opacity-0"/>
 <div className="pointer-events-none absolute left-3 top-16 rounded-lg bg-night/70 px-3 py-2 text-xs sm:left-4"><p>{hud.kmh} km/h · gear {hud.gear} · Home in {hud.left.toFixed(1)} km · bumps {hud.hits}</p>{hud.note&&<p className="text-amber" role="status">{hud.note}</p>}<p className="text-[10px] text-cream/50">Simulated ride · not driving guidance</p></div></div>)}
