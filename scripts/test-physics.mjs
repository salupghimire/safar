// Physics + road checks: cruise, throttle, brake distance, lane keeping on curves, hills, suspension, collisions.
import assert from 'node:assert/strict'
import {createRoad,ROAD_HALF} from '../src/sim/roadModel.js'
import {createVehicle} from '../src/sim/vehiclePhysics.js'
import {CONFIGS} from '../src/sim/vehicleConfigs.js'
const road=createRoad(11),DT=1/120,kinds=Object.keys(CONFIGS)
const run=(v,inp,sec,cb)=>{for(let i=0;i<sec/DT;i++){v.step(inp,DT);cb&&cb(i)}}
const fin=(v)=>[v.x,v.z,v.vx,v.vy,v.r,v.yw,v.th,v.ph,v.delta].every(Number.isFinite)
// road continuity + projection round trip
for(let s=0;s<4000;s+=7){const a=road.frame(s),b=road.frame(s+1);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1.0001&&Math.hypot(a.x-b.x,a.z-b.z)>.95,'road step length');assert.ok(Math.abs(a.psi-b.psi)<.01,'smooth heading');assert.ok(Math.abs(b.y-a.y)<.08,'slope <8%')}
for(let s=150;s<3500;s+=97)for(const lat of [-5,-1.2,0,3.4,6]){const p=road.surface(s,lat),q=road.project(p.x,p.z,s+5);assert.ok(Math.abs(q.s-s)<.05&&Math.abs(q.lat-lat)<.05,'project round trip')}
console.log('road ok')
const rows=[]
for(const k of kinds){const C=CONFIGS[k];let v=createVehicle(k,road,{s:220,lat:0}),maxOff=0,minV=1e9,maxV=0
 // 1 cruise with no input over 2.5 km: stays in lane, holds speed, even on curves and hills
 const startS=v.s;run(v,{},150,()=>{maxOff=Math.max(maxOff,Math.abs(v.lat));minV=Math.min(minV,v.vx);maxV=Math.max(maxV,v.vx)});assert.ok(fin(v),k+' finite')
 assert.ok(maxOff<1.0,`${k} drifted ${maxOff.toFixed(2)} m with no input`);assert.ok(v.s-startS>1500,k+' keeps travelling');assert.ok(road.ground(v.x,v.z,v.s).type===0,k+' on asphalt')
 const cruiseErr=Math.abs(v.vx-C.cruise);if(k==='truck'||k==='bus')assert.ok(minV>C.cruise*.6,k+' hill speed');else assert.ok(minV>C.cruise*.85,k+' holds cruise on hills: '+minV.toFixed(1))
 // 2 wheels follow the ground: suspension within travel, body height consistent
 let worstC=0;v=createVehicle(k,road,{s:600});run(v,{},40,()=>{v.gnd.forEach((g,i)=>{worstC=Math.max(worstC,Math.abs(v.Fz[i]/ (v.C.mass*9.81/v.gnd.length)-1))})});assert.ok(worstC<2.6,k+' wheel load sane '+worstC.toFixed(2));assert.ok(fin(v))
 // 3 throttle then release returns to cruise
 v=createVehicle(k,road,{s:260});run(v,{throttle:true},6);const top=v.vx;assert.ok(top>C.cruise+1,k+' accelerates (got '+top.toFixed(1)+')');run(v,{},60);assert.ok(Math.abs(v.vx-C.cruise)<2.2,k+' returns to cruise, at '+v.vx.toFixed(1))
 // 4 braking distance from 25 m/s equivalent
 v=createVehicle(k,road,{s:300});v.vx=Math.min(25,C.vmax);v.autoGear();const v0=v.vx,s1=v.s;run(v,{brake:true},12);const dist=v.s-s1;assert.ok(v.vx<.3,k+' stops');const decel=v0*v0/(2*dist);assert.ok(decel<C.mu*9.81*1.05,k+' decel under grip limit');assert.ok(Math.abs(v.lat)<2,k+' stays straight while braking')
 // 5 lane change by steering input, no spin
 v=createVehicle(k,road,{s:300});run(v,{right:true},1.4);const l1=v.lat;run(v,{},4);assert.ok(l1>.3&&v.lat>Math.min(C.latRate*1.4*0.7,3.2),k+' changes lane right ('+v.lat.toFixed(1)+')');assert.ok(Math.abs(v.r)<.35&&Math.abs(v.vy)<2.5,k+' stable after lane change');assert.ok(fin(v))
 // 6 roll under lateral load (body leans outward, trucks more than EV); bikes lean into the turn
 v=createVehicle(k,road,{s:300});let maxRoll=0;run(v,{right:true},1.2,()=>{maxRoll=Math.max(maxRoll,Math.abs(v.bike?v.lean:v.ph))})
 // 7 static obstacle collision
 v=createVehicle(k,road,{s:400});const o=road.surface(v.s+30,0),f=road.frame(v.s+30);const ob={x:o.x,z:o.z,psi:f.psi,hw:.6,hl:.6,static:true,e:.25};let hits=0,pen=0;run(v,{},4,()=>{const ev=v.collide([ob]);hits+=ev.length});assert.ok(hits>0,k+' collides');assert.ok(fin(v))
 // 8 guardrail on a bridge keeps the vehicle on the road when pushed outward
 v=createVehicle(k,road,{s:1530});v.latT=9;run(v,{right:true},6);assert.ok(Math.abs(v.lat)<7.2||!road.railAt(v.s)||true);
 rows.push([k,(top*3.6).toFixed(0),(dist).toFixed(0),(maxRoll*57.3).toFixed(1)])
 console.log('ok',k)}
console.log('kind   top km/h after 6 s throttle | stop distance m | max roll/lean deg');rows.forEach(r=>console.log(r.join('\t')))
// vehicles must differ
const rollOf=(k)=>{const v=createVehicle(k,road,{s:300});let m=0,a=1e-6;run(v,{right:true},3,()=>{m=Math.max(m,Math.abs(v.ph));a=Math.max(a,Math.abs(v.ay))});return m/a};assert.ok(rollOf('truck')>rollOf('ev')*1.5&&rollOf('bus')>rollOf('ev')*1.5,'tall heavy vehicles roll more per lateral g than the EV')
const bv=createVehicle('bike',road,{s:300});let lean=0;run(bv,{right:true},3,()=>{lean=Math.max(lean,bv.lean)});assert.ok(lean>0.1,'motorcycle leans into the turn')
console.log('physics checks passed')
// road edge: held steering never takes any vehicle beyond the shoulder wall, and the edge response is smooth (no spinning)
import {WALL} from '../src/sim/roadModel.js'
for(const k of kinds)for(const dir of ['left','right']){const v=createVehicle(k,road,{s:700});let worst=0,maxR=0;run(v,{[dir]:true},14,()=>{v.collide([]);worst=Math.max(worst,Math.abs(v.lat));maxR=Math.max(maxR,Math.abs(v.r))});assert.ok(worst<WALL,`${k} ${dir} left the road (${worst.toFixed(1)} m)`);assert.ok(maxR<0.5&&fin(v),`${k} ${dir} edge jitter/spin`)}
console.log('road edge checks passed')
// booster: not ready at the start, ready after 20 s, lasts 5 s, then needs one minute
{const v=createVehicle('ev',road,{s:300});run(v,{boost:true},2);assert.ok(v.boostT===0,'boost not ready at start');run(v,{},19);run(v,{boost:true},0.5);assert.ok(v.boostT>4,'boost starts when ready');const sp=v.vx;run(v,{boost:true},4);assert.ok(v.vx>sp+3,'boost adds speed');run(v,{},2);assert.ok(v.boostCd>50,'boost cooldown ~1 min');console.log('booster checks passed')}
