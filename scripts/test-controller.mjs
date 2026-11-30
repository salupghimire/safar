// Verifies the shared movement model (cruise, accelerate, brake, steer, conflicts) for all five vehicles.
import assert from 'node:assert/strict'
import {createState,stepVehicle,PROFILES,KMH,EDGE} from '../src/game/vehicleControl.js'
const dt=1/60,run=(st,inp,n)=>{for(let i=0;i<n;i++)stepVehicle(st,inp,dt);return st}
const ids=Object.keys(PROFILES);assert.equal(ids.length,5)
assert.equal(new Set(ids.map(i=>PROFILES[i].cruise)).size,5,'cruise speeds differ');assert.equal(new Set(ids.map(i=>PROFILES[i].max)).size,5,'max speeds differ')
for(const id of ids){const P=PROFILES[id],k=1/KMH,c=P.cruise*k,m=P.max*k,eps=1e-9;let st=createState(id)
 assert.ok(Math.abs(st.speed-c)<eps,id+' starts at cruise')
 run(st,{},600);assert.ok(Math.abs(st.speed-c)<1e-9,id+' holds cruise with no input')
 run(st,{throttle:true},180);assert.ok(st.speed>c&&st.speed<=m+eps,id+' accelerates within max')
 let last=st.speed,maxStep=0
 for(let i=0;i<4000&&Math.abs(st.speed-c)>1e-7;i++){stepVehicle(st,{},dt);assert.ok(st.speed<=last+eps,id+' returns monotonically');assert.ok(st.speed>=c-eps,id+' never undershoots cruise');maxStep=Math.max(maxStep,last-st.speed);last=st.speed}
 assert.ok(Math.abs(st.speed-c)<1e-6,id+' restores cruise after releasing W');assert.ok(maxStep<=P.coast*k*dt+eps,id+' no speed jump on release')
 const before=st.speed;run(st,{brake:true,throttle:true},60);assert.ok(st.speed<before&&st.braking,id+' brake overrides throttle and lights brake')
 last=st.speed;run(st,{brake:true},120);assert.ok(st.speed<last)
 last=st.speed;for(let i=0;i<4000&&Math.abs(st.speed-c)>1e-7;i++){stepVehicle(st,{},dt);assert.ok(st.speed>=last-eps,id+' recovers monotonically');assert.ok(st.speed<=c+eps,id+' no overshoot after brake');last=st.speed}
 assert.ok(Math.abs(st.speed-c)<1e-6&&!st.braking,id+' restores cruise after releasing brake')
 run(st,{throttle:true,slow:true},120);assert.ok(Math.abs(st.speed-c)<1e-6,id+' W+S cancel')
 run(st,{slow:true},600);assert.ok(st.speed<c&&st.speed>=P.crawl*k-eps,id+' S slows to crawl floor');run(st,{},900)
 st=createState(id);run(st,{right:true},60);assert.ok(st.steer>0.3&&st.x>0,id+' steers right');run(st,{},120);assert.ok(Math.abs(st.steer)<1e-6,id+' steering returns to neutral');const xs=st.x;run(st,{},60);assert.equal(st.x,xs)
 run(st,{left:true,right:true},120);assert.ok(Math.abs(st.steer)<1e-6,id+' A+D cancel')
 st=createState(id);run(st,{right:true},60*30);assert.ok(st.x<=EDGE+eps,id+' stays in road bounds');run(st,{left:true},60*30);assert.ok(st.x>=-EDGE-eps)
 st=createState(id);run(st,{brake:true},60*20);assert.equal(st.speed,0);const x0=st.x;run(st,{brake:true,right:true},60);assert.equal(st.x,x0,id+' cannot drift sideways while stopped')
 for(const v of [st.speed,st.x,st.roll,st.pitch,st.wheelRot,st.wheelAngle])assert.ok(Number.isFinite(v),id+' finite state')
 console.log('ok',id)}
console.log('all movement checks passed')
