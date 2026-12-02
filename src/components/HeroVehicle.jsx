import {useEffect,useRef} from 'react'
import * as THREE from 'three'
import {buildExterior} from '../sim/vehicles3d.js'

const groundTex=()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(0,0,0,.8)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))

// A real-time 3D model of the selected vehicle. It drives in, its wheels spin,
// and the whole vehicle turns to face the mouse (or finger).
export default function HeroVehicle({kind}){
 const ref=useRef(null)
 useEffect(()=>{
  const el=ref.current;if(!el)return
  let renderer
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){return}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2))
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2
  renderer.domElement.style.cssText='width:100%;height:100%;display:block'
  el.appendChild(renderer.domElement)

  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,0.1,300)
  scene.add(new THREE.HemisphereLight(0xbcd0ff,0x2a1a10,1.1))
  const key=new THREE.DirectionalLight(0xffc27a,3.4);key.position.set(6,8,8);scene.add(key)
  const rim=new THREE.DirectionalLight(0x6fa8ff,2.4);rim.position.set(-8,4,-6);scene.add(rim)

  const ext=buildExterior(kind),g=ext.group
  ext.wheels.forEach(w=>w.pivot.position.set(w.x,w.r,w.z))
  const box=new THREE.Box3().setFromObject(g),size=box.getSize(new THREE.Vector3()),ctr=box.getCenter(new THREE.Vector3())
  g.position.set(-ctr.x,0,-ctr.z)
  const R=Math.max(size.x,size.y,size.z),turn=new THREE.Group();turn.add(g)
  const slide=new THREE.Group();slide.add(turn);scene.add(slide)
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(R*1.7,R*1.7),new THREE.MeshBasicMaterial({map:groundTex(),transparent:true,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2;shadow.position.y=0.01;scene.add(shadow)
  const camY=size.y*0.85+R*0.2;cam.position.set(0,camY,R*2.4)

  const resize=()=>{const w=el.clientWidth||1,h=el.clientHeight||1;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
  resize();const ro=new ResizeObserver(resize);ro.observe(el)

  let moved=false,dx=0,dy=0
  const onMove=e=>{const r=el.getBoundingClientRect();moved=true
   dx=clamp((e.clientX-(r.left+r.width/2))/(window.innerWidth/2),-1,1);dy=clamp((e.clientY-(r.top+r.height/2))/(window.innerHeight/2),-1,1)}
  window.addEventListener('pointermove',onMove,{passive:true})

  let raf,cx=0,cy=0;const t0=performance.now()
  const tick=now=>{
   const t=(now-t0)/1000,intro=Math.min(1,t/1.4),e=1-(1-intro)**3
   const tx=moved?dx:Math.sin(t*0.5)*0.55,ty=moved?dy:0
   cx+=(tx-cx)*0.07;cy+=(ty-cy)*0.07
   turn.rotation.y=Math.PI+0.45+cx*1.1          // front turns toward the cursor
   slide.position.x=(1-e)*R*1.6                  // drives in from the right
   shadow.position.x=slide.position.x
   cam.position.y=camY-cy*R*0.3;cam.lookAt(0,size.y*0.45,0)
   const sp=4+(1-e)*18;ext.wheels.forEach(w=>{if(w.spin)w.spin.rotation.x=-t*sp})
   ext.root.position.y=Math.sin(t*2.4)*0.012     // engine idle bob
   renderer.render(scene,cam);raf=requestAnimationFrame(tick)}
  raf=requestAnimationFrame(tick)
  requestAnimationFrame(()=>{el.style.opacity=1})

  return()=>{
   cancelAnimationFrame(raf);window.removeEventListener('pointermove',onMove);ro.disconnect()
   scene.traverse(o=>{o.geometry?.dispose?.();const m=o.material;(Array.isArray(m)?m:m?[m]:[]).forEach(x=>{x.map?.dispose?.();x.dispose?.()})})
   renderer.dispose();renderer.domElement.remove()
  }
 },[kind])
 return <div ref={ref} aria-hidden="true" className="h-full w-full transition-opacity duration-700" style={{opacity:0}}/>
}
