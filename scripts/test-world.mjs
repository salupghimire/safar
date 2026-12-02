// Builds the 3D world for every vehicle theme, drives a camera 4 km along the road and checks the ribbons stay continuous.
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createRoad} from '../src/sim/roadModel.js'
import {createWorld} from '../src/sim/world3d.js'
const road=createRoad(11)
for(const k of ['truck','bus','ev','suv','bike']){
 const w=createWorld({road,kind:k});const t0=Date.now()
 w.update(.016,new THREE.Vector3(0,3,0),220,0);
 // continuity: neighbouring chunk edge rows must be identical
 const cs=[...w.chunks.entries()].sort((a,b)=>a[0]-b[0]);let worst=0
 for(let i=0;i<cs.length-1;i++){const a=cs[i][1].rm.geometry.attributes.position,b=cs[i+1][1].rm.geometry.attributes.position,n=a.count;for(let j=0;j<2;j++){const pa=[a.getX(n-2+j),a.getY(n-2+j),a.getZ(n-2+j)],pb=[b.getX(j),b.getY(j),b.getZ(j)];worst=Math.max(worst,Math.hypot(pa[0]-pb[0],pa[1]-pb[1],pa[2]-pb[2]))}
  const ta=cs[i][1].tm.geometry.attributes.position,tb=cs[i+1][1].tm.geometry.attributes.position,TV=24,rows=7;for(let j=0;j<TV;j++){const ia=(rows-1)*TV+j;worst=Math.max(worst,Math.hypot(ta.getX(ia)-tb.getX(j),ta.getY(ia)-tb.getY(j),ta.getZ(ia)-tb.getZ(j)))}}
 // drive the camera along 4 km: chunks recycle, nothing becomes NaN
 let bad=0;for(let s=220;s<4300;s+=3){const p=road.surface(s,0);w.update(.016,new THREE.Vector3(p.x,p.y+3,p.z),s,s/20);if(s%300===220)w.spawn(s)}
 w.chunks.forEach(c=>{const p=c.rm.geometry.attributes.position.array;const q=c.tm.geometry.attributes.position.array;for(const v of p)if(!Number.isFinite(v))bad++;for(const v of q)if(!Number.isFinite(v))bad++})
 let tri=0,draw=0;w.scene.traverse(o=>{if(o.isMesh||o.isInstancedMesh||o.isPoints){draw++;const g=o.geometry;tri+=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}})
 assert.ok(worst<1e-6,k+' road/terrain chunks must join without gaps');assert.equal(bad,0,k+' no NaN vertices');assert.ok(w.chunks.size===30)
 console.log(k,'chunks',w.chunks.size,'edge gap',worst.toExponential(1),'NaN',bad,'draw objects',draw,'tris',tri|0,'traffic',w.traffic.length,'dhabas shown',w.dhabas.filter(d=>d.k>=0).length,'ms',Date.now()-t0)
 w.setConditions({tod:'day',weather:'fog'});w.setConditions({tod:'night',weather:'rain'});w.dispose()}

console.log('world checks passed')
