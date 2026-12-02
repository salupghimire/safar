// Headless run of the full 3D driving engine with a fake renderer: physics -> world -> wheels/camera/cabin consistency.
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createDriveEngine} from '../src/sim/driveEngine.js'
import {CONFIGS} from '../src/sim/vehicleConfigs.js'
const fake={renders:0,render(){this.renders++},setRenderTarget(){},domElement:{height:700},toneMappingExposure:1}
globalThis.navigator??={}
let seed=12345;Math.random=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646} // deterministic traffic for repeatable tests
const run=(e,sec,inp,cb)=>{for(let i=0;i<sec*60;i++){e.state.last??=0;e.frame(e.state.t*1000+16.667+ (e._t||0));if(cb)cb(i)}}
let rows=[]
for(const k of Object.keys(CONFIGS)){
 const input={current:{}};const e=createDriveEngine({renderer:fake,kind:k,input,quality:1,view:'chase'});e.resize(1280,720)
 let now=0;const step=()=>{now+=16.667;e.frame(now)}
 let maxGap=0,maxOff=0,minClear=1e9,bad=0
 for(let i=0;i<60*70;i++){step()
  if(i%7===0){const C=CONFIGS[k],v=e.v;for(const w of e.ext.wheels){const g=e.road.ground(w.pivot.position.x,w.pivot.position.z,v.s,0).y;maxGap=Math.max(maxGap,Math.abs(w.pivot.position.y-w.r-g))}
   maxOff=Math.max(maxOff,Math.abs(v.lat));const cp=e.camChase.position,gy=e.road.ground(cp.x,cp.z,v.s).y;minClear=Math.min(minClear,cp.y-gy)
   for(const q of [v.x,v.z,v.yw,e.camChase.position.x,e.camChase.position.y])if(!Number.isFinite(q))bad++}
  if(i===60*20)e.setView('cabin');if(i===60*40)e.setView('chase')}
 const h=e.hud();assert.equal(bad,0,k+' NaN');assert.ok(maxGap<1e-6,k+' wheels float/clip '+maxGap);assert.ok(minClear>1.3,k+' camera under ground');assert.ok(e.v.s>220+700,k+' travelled')
 assert.ok(fake.renders>0)
 rows.push([k,'dist m',(e.v.s-220)|0,'max |lat| m',maxOff.toFixed(2),'wheel gap',maxGap.toExponential(0),'min cam clearance',minClear.toFixed(1),'hits',h.hits,'traffic now',e.world.traffic.length,'kmh',h.kmh]);e.dispose()}
rows.forEach(r=>console.log(r.join(' ')))
// view switching keeps the physics state (position, speed) untouched
{const input={current:{}},e=createDriveEngine({renderer:fake,kind:'suv',input,view:'chase'});let n=0;for(let i=0;i<120;i++)e.frame((n+=16.667));const before=[e.v.x,e.v.z,e.v.vx,e.v.psi];e.setView('cabin');const ax=e.v.x;e.state.acc=0;const after=[e.v.x,e.v.z,e.v.vx,e.v.psi];assert.deepEqual(before,after,'switching camera must not touch physics');e.frame(n+=16.667);assert.ok(Math.abs(e.v.x-ax)<2,'continues from same place');
 // mirrors are rendered in cabin view
 const r0=fake.renders;for(let i=0;i<12;i++)e.frame(n+=16.667);assert.ok(fake.renders-r0>12,'mirror passes rendered');
 // FP camera sits at the cabin eye point, in the vehicle's own coordinate system
 const eyeW=e.camFP.getWorldPosition(new THREE.Vector3());assert.ok(Math.hypot(eyeW.x-e.v.x,eyeW.z-e.v.z)<1.5,'eye inside the vehicle');e.dispose()}
// input moves the same physics through the engine: brake lights + deceleration
{const input={current:{}},e=createDriveEngine({renderer:fake,kind:'ev',input});let n=0;for(let i=0;i<180;i++)e.frame(n+=16.667);const v0=e.v.vx;input.current={brake:true};for(let i=0;i<120;i++)e.frame(n+=16.667);assert.ok(e.v.vx<v0-5,'braking slows the vehicle');assert.ok(e.ext.M.tail.emissiveIntensity>3,'brake lights lit');e.dispose()}
console.log('engine checks passed')
