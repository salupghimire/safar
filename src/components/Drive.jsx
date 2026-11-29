import {useEffect,useRef,useState} from 'react'; import {ChevronLeft,ChevronRight} from 'lucide-react'
const LN=[-.62,0,.62], SC={truck:1.15,bus:1.2,car:.85,jeep:.95,bike:.55}
const TH={
 truck:{sky:['#05070f','#1a1210','#7a3216'],road:['#2a2622','#171310'],edge:'#f2a33a',mount:['#1c1411','#120d0a'],ground:'#0d0a08',dhaba:1},
 bus:{sky:['#060b1a','#0c1530','#6a2a1c'],road:['#2a2c34','#15171d'],edge:'#c9a45c',mount:['#0f1a36','#0a1226'],ground:'#080b12',dhaba:1},
 ev:{sky:['#03050d','#0a0e2a','#14456f'],road:['#1c2233','#0a0e18'],edge:'#22d3ee',mount:['#0a1a35','#071225'],ground:'#05080f',city:1},
 suv:{sky:['#0a0f1e','#1b2a44','#a05a32'],road:['#2b2d33','#14161b'],edge:'#f6ecd8',mount:['#2a3852','#1a2438'],ground:'#0a0e14',rain:1,snow:1},
 bike:{sky:['#1a1030','#6a2d52','#f0953c'],road:['#2c2630','#18131c'],edge:'#ffd27a',mount:['#3a1e3a','#241329'],ground:'#120a16',sun:1}}
const PAL=[['#a8452f','#6a2a1c'],['#2f6b8a','#1d4258'],['#c9a45c','#8a6a2a'],['#3b7a4a','#234a2c'],['#6b4a8a','#3d2a52']]
const PP={truck:['#8a4326','#4a2112'],bus:['#7a2a1d','#4a150e'],ev:['#e7e1d2','#a9a392'],suv:['#4a5a3a','#2a3422'],bike:['#c98a2e','#8a5a18']}
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect?c.roundRect(x,y,Math.max(0,w),Math.max(0,h),Math.max(0,r)):c.rect(x,y,w,h)}
const glow=(c,x,y,r,col,a=1)=>{if(r<1.5)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()}
const lin=(c,y0,y1,a,b)=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function rear(c,k,x,y,s,o){
 c.save();c.translate(x,y);if(o.lean)c.rotate(o.lean)
 const hi=s>70,br=o.brake?1:0
 const tail=(tx,ty,tw,th)=>{c.fillStyle=br?'#ff4a3a':'#c01818';rr(c,tx,ty,tw,th,th*.3);c.fill();glow(c,tx+tw/2,ty+th/2,s*(br?.4:.22),'rgba(255,50,40,1)',br?.9:.55)}
 const tyre=(tx,ty,tw,th)=>{c.fillStyle='#050507';rr(c,tx,ty,tw,th,tw*.3);c.fill()}
 const body=(bx,by,bw,bh,r)=>{c.fillStyle=lin(c,by,by+bh,o.col,o.col2);rr(c,bx,by,bw,bh,r);c.fill();c.fillStyle='rgba(255,255,255,.14)';c.fillRect(bx+r*.5,by+bh*.02,bw-r,Math.max(1,bh*.04))}
 const plate=(px,py,pw)=>{c.fillStyle='#ece3cb';rr(c,px,py,pw,pw*.3,pw*.05);c.fill();if(hi){c.fillStyle='#222';c.font=`${pw*.2}px "Noto Sans Devanagari",sans-serif`;c.textAlign='center';c.fillText('बा १ ख ६७६७',px+pw/2,py+pw*.22)}}
 c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.ellipse(0,0,s*.56,s*.05,0,0,7);c.fill()
 if(k==='truck'){
  tyre(-s*.47,-s*.22,s*.16,s*.22);tyre(s*.31,-s*.22,s*.16,s*.22);body(-s*.5,-s,s,s*.8,s*.02)
  c.strokeStyle='rgba(0,0,0,.28)';c.lineWidth=Math.max(1,s*.006);for(let i=1;i<10;i++){c.beginPath();c.moveTo(-s*.5+i*s*.1,-s*.97);c.lineTo(-s*.5+i*s*.1,-s*.23);c.stroke()}
  c.fillStyle='#17171c';c.fillRect(-s*.5,-s*.24,s,s*.06);tail(-s*.49,-s*.5,s*.08,s*.13);tail(s*.41,-s*.5,s*.08,s*.13)
  if(hi){c.fillStyle='#ffd24a';c.font=`bold ${s*.065}px Inter,sans-serif`;c.textAlign='center';c.fillText('HORN OK PLEASE',0,-s*.68);c.strokeStyle='#ffd24a';c.lineWidth=s*.012;c.strokeRect(-s*.36,-s*.76,s*.72,s*.11)}
  plate(-s*.13,-s*.4,s*.26)
 }else if(k==='bus'){
  tyre(-s*.44,-s*.22,s*.15,s*.22);tyre(s*.29,-s*.22,s*.15,s*.22);body(-s*.5,-s*1.06,s,s*.86,s*.04)
  c.fillStyle='#f6ecd8';c.fillRect(-s*.5,-s*.5,s,s*.08)
  c.fillStyle=lin(c,-s*.95,-s*.62,'#1a2440','#0a1020');rr(c,-s*.42,-s*.96,s*.84,s*.34,s*.03);c.fill()
  c.fillStyle='rgba(255,255,255,.1)';c.beginPath();c.moveTo(-s*.3,-s*.96);c.lineTo(-s*.1,-s*.96);c.lineTo(-s*.25,-s*.62);c.lineTo(-s*.42,-s*.62);c.fill()
  c.fillStyle='#f2a33a';rr(c,-s*.2,-s*1.04,s*.4,s*.06,s*.01);c.fill()
  if(hi){c.fillStyle='#2a1008';c.font=`bold ${s*.045}px Inter,sans-serif`;c.textAlign='center';c.fillText('SAFAR',0,-s*.995)}
  c.fillStyle='#17171c';c.fillRect(-s*.5,-s*.24,s,s*.06);tail(-s*.49,-s*.4,s*.07,s*.12);tail(s*.42,-s*.4,s*.07,s*.12);plate(-s*.13,-s*.38,s*.26)
 }else if(k==='ev'||k==='car'){
  tyre(-s*.45,-s*.16,s*.13,s*.16);tyre(s*.32,-s*.16,s*.13,s*.16);body(-s*.48,-s*.52,s*.96,s*.34,s*.08)
  c.fillStyle=lin(c,-s*.8,-s*.5,'#0d1424','#18233a');c.beginPath();c.moveTo(-s*.38,-s*.5);c.lineTo(-s*.28,-s*.8);c.lineTo(s*.28,-s*.8);c.lineTo(s*.38,-s*.5);c.fill()
  c.fillStyle=o.col;c.fillRect(-s*.3,-s*.83,s*.6,s*.03)
  c.fillStyle=br?'#ff4a3a':'#ff3a3a';rr(c,-s*.44,-s*.47,s*.88,s*.045,s*.02);c.fill();glow(c,0,-s*.445,s*(br?.55:.4),'rgba(255,50,50,1)',br?.8:.5);plate(-s*.12,-s*.38,s*.24)
 }else if(k==='suv'||k==='jeep'){
  tyre(-s*.45,-s*.2,s*.14,s*.2);tyre(s*.31,-s*.2,s*.14,s*.2);body(-s*.48,-s*.9,s*.96,s*.7,s*.05)
  c.fillStyle=lin(c,-s*.84,-s*.6,'#101828','#0a0f1a');rr(c,-s*.38,-s*.84,s*.76,s*.24,s*.03);c.fill()
  c.fillStyle='#0a0a0d';c.beginPath();c.arc(0,-s*.43,s*.17,0,7);c.fill();c.strokeStyle='#2a2a31';c.lineWidth=s*.02;c.stroke();c.fillStyle='#3a3a44';c.beginPath();c.arc(0,-s*.43,s*.07,0,7);c.fill()
  c.strokeStyle='#111';c.lineWidth=Math.max(1,s*.012);c.beginPath();c.moveTo(-s*.4,-s*.93);c.lineTo(s*.4,-s*.93);c.stroke()
  tail(-s*.47,-s*.7,s*.06,s*.2);tail(s*.41,-s*.7,s*.06,s*.2);c.fillStyle='#17171c';c.fillRect(-s*.48,-s*.24,s*.96,s*.05);plate(-s*.11,-s*.2,s*.22)
 }else if(k==='bike'){
  tyre(-s*.07,-s*.42,s*.14,s*.42);c.fillStyle='#16161a';rr(c,-s*.2,-s*.62,s*.4,s*.22,s*.06);c.fill()
  c.fillStyle=o.col2;rr(c,-s*.38,-s*1.1,s*.2,s*.42,s*.08);c.fill();rr(c,s*.18,-s*1.1,s*.2,s*.42,s*.08);c.fill()
  c.fillStyle=lin(c,-s*1.15,-s*.57,o.col,o.col2);rr(c,-s*.22,-s*1.15,s*.44,s*.58,s*.12);c.fill();c.fillStyle='rgba(255,255,255,.16)';c.fillRect(-s*.2,-s*.95,s*.4,Math.max(1,s*.03))
  c.fillStyle='#2b3a52';rr(c,-s*.16,-s*1.05,s*.32,s*.3,s*.05);c.fill()
  c.fillStyle='#f6ecd8';c.beginPath();c.arc(0,-s*1.3,s*.15,0,7);c.fill();c.fillStyle='rgba(0,0,0,.18)';c.fillRect(-s*.15,-s*1.26,s*.3,s*.05)
  c.fillStyle='#b8bcc6';rr(c,s*.12,-s*.4,s*.06,s*.36,s*.02);c.fill();tail(-s*.07,-s*.5,s*.14,s*.06)
 }
 c.restore()}
const dial=(c,x,y,r,v,label)=>{c.save();c.translate(x,y);const g=c.createRadialGradient(0,0,r*.1,0,0,r);g.addColorStop(0,'#10151f');g.addColorStop(1,'#05070b');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.strokeStyle='#c9a45c';c.lineWidth=r*.05;c.stroke()
 for(let i=0;i<=10;i++){const a=Math.PI*.75+i/10*Math.PI*1.5;c.strokeStyle=i>8?'#ff5a3a':'#f6ecd8';c.lineWidth=r*.03;c.beginPath();c.moveTo(Math.cos(a)*r*.78,Math.sin(a)*r*.78);c.lineTo(Math.cos(a)*r*.92,Math.sin(a)*r*.92);c.stroke()}
 const a=Math.PI*.75+Math.min(1,v)*Math.PI*1.5;c.strokeStyle='#ff9a3a';c.lineWidth=r*.05;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r*.8,Math.sin(a)*r*.8);c.stroke()
 c.fillStyle='#f6ecd8';c.beginPath();c.arc(0,0,r*.08,0,7);c.fill();c.fillStyle='rgba(246,236,216,.7)';c.font=`${r*.22}px Inter,sans-serif`;c.textAlign='center';c.fillText(label,0,r*.58);c.restore()}
const steerWheel=(c,x,y,r,ry,ang,col)=>{c.save();c.translate(x,y);c.rotate(ang);c.scale(1,ry/r);const g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#2e2e36');g.addColorStop(.5,'#0b0b0f');g.addColorStop(1,'#2a2a30')
 c.strokeStyle=g;c.lineWidth=r*.16;c.beginPath();c.arc(0,0,r,0,7);c.stroke();c.strokeStyle='#14141a';c.lineWidth=r*.12;[[-1,0],[1,0],[0,1]].forEach(([a,b])=>{c.beginPath();c.moveTo(0,0);c.lineTo(a*r*.9,b*r*.9);c.stroke()})
 c.fillStyle='#1a1a20';c.beginPath();c.arc(0,0,r*.22,0,7);c.fill();c.strokeStyle=col;c.lineWidth=r*.03;c.stroke();c.fillStyle=col;c.fillRect(-r*.02,-r*.98,r*.04,r*.1);c.restore()}
export default function Drive({vehicle,view,titleRef,api}){
 const ref=useRef(null),vw=useRef(view),S=useRef(null),[hud,setHud]=useState({km:0,left:6,hits:0,note:''})
 vw.current=view
 if(!S.current)S.current={lane:1,x:0,tx:0,ang:0,obs:[],side:[],dist:0,base:0,speed:.5,spawn:8,sideT:0,grace:0,easy:0,flash:0,shake:0,hits:0,head:0,curve:0,t:0,arrive:0}
 useEffect(()=>{
  const cv=ref.current,c=cv.getContext('2d'),T=TH[vehicle]||TH.bus,s=S.current,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  let W=2,H=2,hz=1,raf,dead=false,last=performance.now()
  const stars=[...Array(80)].map(()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.4+.4,ph:Math.random()*6}))
  const drops=[...Array(T.rain?60:0)].map(()=>({x:Math.random(),y:Math.random()}))
  const wd=[...Array(T.rain?34:0)].map(()=>({x:Math.random(),y:.06+Math.random()*.55,r:Math.random()*3+1}))
  const rs=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=cv.width=Math.max(2,Math.round(r.width*d));H=cv.height=Math.max(2,Math.round(r.height*d))};rs()
  const rh=p=>W*(.03+.44*p),cvx=p=>s.curve*(1-p)*(1-p)*W*.32,X=(u,p)=>W/2+(u-s.x*.85)*rh(p)+cvx(p),Y=p=>hz+(H-hz)*p
  const steer=d=>{s.lane=Math.max(0,Math.min(2,s.lane+d));s.tx=LN[s.lane]};api.current.steer=steer
  const key=e=>{if(e.key==='ArrowLeft'||e.key==='a')steer(-1);if(e.key==='ArrowRight'||e.key==='d')steer(1)}
  window.addEventListener('keydown',key);window.addEventListener('resize',rs)
  const upd=dt=>{s.t+=dt;const tgt=(.5+Math.min(s.dist/8000,.25))*(s.easy>0?.7:1)*(s.grace>1?.55:1);s.speed+=(tgt-s.speed)*Math.min(1,dt*1.6)
   s.x+=(s.tx-s.x)*Math.min(1,dt*7);s.ang+=((s.tx-s.x)*1.6-s.ang)*Math.min(1,dt*8)
   s.dist+=s.speed*dt*40;s.grace=Math.max(0,s.grace-dt);s.easy=Math.max(0,s.easy-dt);s.flash=Math.max(0,s.flash-dt*2);s.shake=Math.max(0,s.shake-dt*2.5)
   s.curve=Math.sin(s.dist/520)*.8+Math.sin(s.dist/210)*.25;s.head+=s.curve*dt*s.speed*.05
   if((s.dist-s.base)/1000>=6&&!s.arrive)s.arrive=4;if(s.arrive>0){s.arrive-=dt;if(s.arrive<=0)s.base=s.dist}
   const v=s.speed*dt*.38;s.spawn-=dt
   if(s.spawn<=0){s.spawn=20+Math.random()*10;
    const n=1;[0,1,2].sort(()=>Math.random()-.5).slice(0,n).forEach(l=>{const k=['truck','bus','car','jeep','bike','rock','cone'][Math.floor(Math.random()*7)],veh=!['rock','cone'].includes(k)
     s.obs.push({d:veh?.18:.03,u:LN[l],k,hit:false,rate:veh?.55:1,pal:PAL[Math.floor(Math.random()*PAL.length)]})})}
   s.sideT-=dt;if(s.sideT<=0){s.sideT=.28;const sd=Math.random()<.5?-1:1,r=Math.random();let k,u
    if(r<.3){k='post';u=sd*1.1}else if(r<.45){k='lamp';u=sd*1.32}else if(r<.52){k=T.dhaba?'dhaba':T.city?'tower':'house';u=sd*(1.9+Math.random()*.6)}else if(r<.55){k='sign';u=sd*1.4}else{k=T.snow?'pine':'tree';u=sd*(1.5+Math.random()*1.8)}
    s.side.push({d:.02,u,k,v:Math.random()})}
   s.obs.forEach(o=>{o.d+=v*o.rate;if(!o.hit&&s.grace<=0&&o.d>.86&&o.d<.97&&Math.abs(o.u-s.x)<.4){o.hit=true;s.hits++;s.grace=1.8;s.easy=5;s.flash=1;s.shake=.6;navigator.vibrate?.(60)}})
   s.side.forEach(o=>o.d+=v);s.obs=s.obs.filter(o=>o.d<1.1);s.side=s.side.filter(o=>o.d<1.2)
   drops.forEach(r=>{r.y+=dt*1.4;if(r.y>1){r.y=0;r.x=Math.random()}})}
  const side=o=>{const p=o.d*o.d,x=X(o.u,p),y=Y(p),q=H*.5*(.02+.75*p),sg=o.u<0?1:-1;c.save();c.globalAlpha=Math.min(1,p*6+.2)
   if(o.k==='tree'||o.k==='pine'){c.fillStyle='#1a120c';c.fillRect(x-q*.06,y-q*.4,q*.12,q*.4);const col=o.k==='pine'?'#10281c':'#0e2418';for(let i=0;i<3;i++){c.fillStyle=col;c.beginPath();c.moveTo(x,y-q*(1.1+i*.0)-i*q*.5+q*.5);c.lineTo(x-q*(.55-i*.12),y-q*(.35+i*.45));c.lineTo(x+q*(.55-i*.12),y-q*(.35+i*.45));c.fill()}
    if(o.k==='pine'){c.fillStyle='rgba(230,238,250,.55)';c.beginPath();c.moveTo(x,y-q*1.6);c.lineTo(x-q*.14,y-q*1.25);c.lineTo(x+q*.14,y-q*1.25);c.fill()}}
   else if(o.k==='lamp'){c.strokeStyle='#2b2f3a';c.lineWidth=Math.max(1,q*.05);c.beginPath();c.moveTo(x,y);c.lineTo(x,y-q*2.1);c.lineTo(x+sg*q*.5,y-q*2.2);c.stroke();glow(c,x+sg*q*.5,y-q*2.15,q*1.6,'rgba(255,190,90,1)',.9);glow(c,x+sg*q*.5,y-q*2.15,q*.35,'rgba(255,245,210,1)',1)}
   else if(o.k==='post'){c.fillStyle='#d9d4c6';c.fillRect(x-q*.03,y-q*.3,q*.06,q*.3);glow(c,x,y-q*.25,q*.3,o.v<.5?'rgba(255,230,170,1)':'rgba(255,70,50,1)',.8)}
   else if(o.k==='dhaba'||o.k==='house'){const bw=q*2.4;c.fillStyle='#2a1c17';c.fillRect(x-bw/2,y-q*1.1,bw,q*1.1);c.fillStyle='#5f2118';c.beginPath();c.moveTo(x-bw*.6,y-q*1.1);c.lineTo(x,y-q*1.7);c.lineTo(x+bw*.6,y-q*1.1);c.fill()
    for(let i=0;i<3;i++){c.fillStyle=`rgba(242,163,58,${.8+.2*Math.sin(s.t*3+i+o.v*9)})`;c.fillRect(x-bw*.4+i*bw*.28,y-q*.85,bw*.2,q*.45)}glow(c,x,y-q*.6,q*3.2,'rgba(242,163,58,1)',.7)
    if(o.k==='dhaba'){c.fillStyle='#14100e';c.fillRect(x+sg*bw*.9-q*.5,y-q*.7,q,q*.7);c.fillStyle='#d03030';c.fillRect(x+sg*bw*.9-q*.45,y-q*.2,q*.15,q*.1);if(q>14){c.fillStyle='#f6ecd8';c.font=`${q*.28}px Inter,sans-serif`;c.textAlign='center';c.fillText('DHABA',x,y-q*1.15)}}}
   else if(o.k==='tower'){c.fillStyle='#0a1830';c.fillRect(x-q*.18,y-q*2.6,q*.36,q*2.6);c.fillStyle='#22d3ee';c.fillRect(x-q*.03,y-q*2.6,q*.06,q*2.6);glow(c,x,y-q*1.8,q*1.6,'rgba(34,211,238,1)',.7);glow(c,x,y-q*2.4,q*1,'rgba(255,80,200,1)',.5)}
   else if(o.k==='sign'){const km=Math.max(1,Math.ceil(6-(s.dist-s.base)/1000-.2));c.fillStyle='#2b2f3a';c.fillRect(x-q*.5,y-q*.9,q*.06,q*.9);c.fillRect(x+q*.44,y-q*.9,q*.06,q*.9);c.fillStyle='#0f5a3a';rr(c,x-q*.62,y-q*1.5,q*1.24,q*.66,q*.05);c.fill();glow(c,x,y-q*1.2,q*1.2,'rgba(255,255,255,1)',.12)
    if(q>10){c.fillStyle='#fff';c.font=`bold ${q*.26}px Inter,sans-serif`;c.textAlign='center';c.fillText('HOME',x,y-q*1.25);c.fillText(km+' km',x,y-q*.95)}}
   c.restore()}
  const obs=o=>{const p=o.d*o.d,sh=o.hit?(o.u>s.x?1:-1)*(o.d-.9)*W*.6:0,x=X(o.u,p)+sh,y=Y(p),w=W*(.02+.22*p);c.save();if(o.hit)c.globalAlpha=.4
   if(o.k==='rock'){const g=c.createRadialGradient(x-w*.1,y-w*.3,w*.05,x,y-w*.2,w*.5);g.addColorStop(0,'#6a6e78');g.addColorStop(1,'#2a2d34');c.fillStyle=g;c.beginPath();c.ellipse(x,y-w*.2,w*.45,w*.3,0,0,7);c.fill()}
   else if(o.k==='cone'){c.fillStyle='#ff7a1a';c.beginPath();c.moveTo(x,y-w*.8);c.lineTo(x-w*.3,y);c.lineTo(x+w*.3,y);c.fill();c.fillStyle='#f6ecd8';c.fillRect(x-w*.15,y-w*.42,w*.3,w*.1);glow(c,x,y-w*.8,w*.3,'rgba(255,140,40,1)',.6)}
   else rear(c,o.k,x,y,w*SC[o.k],{col:o.pal[0],col2:o.pal[1],brake:false});c.restore()}
  const player=()=>{const k=vehicle,sz={truck:.27,bus:.28,ev:.22,suv:.24,bike:.2}[k]*W,pal=PP[k];rear(c,k,W/2,Y(.82)+Math.sin(s.t*22)*sz*.004*s.speed,sz,{col:pal[0],col2:pal[1],brake:s.grace>0,lean:k==='bike'?s.ang*.4:s.ang*.05})}
  const cabin=()=>{const k=vehicle,big=k==='truck'||k==='bus',ang=s.ang*1.4+s.curve*.25,spd=Math.min(1,s.speed/.8),kmh=Math.round(s.speed*140),title=titleRef.current||'SAFAR'
   c.save();c.translate(0,Math.sin(s.t*38)*spd*1.2)
   if(k==='bike'){const bar=sx=>{c.save();c.translate(W/2,H*.95);c.scale(sx,1);const g=c.createLinearGradient(0,-H*.1,0,0);g.addColorStop(0,'#e8ecf2');g.addColorStop(1,'#4a4f5a')
     c.strokeStyle=g;c.lineWidth=H*.026;c.lineCap='round';c.beginPath();c.moveTo(W*.05,0);c.quadraticCurveTo(W*.3,-H*.02,W*.38,-H*.11);c.stroke();c.strokeStyle='#08080a';c.lineWidth=H*.055;c.beginPath();c.moveTo(W*.33,-H*.07);c.lineTo(W*.41,-H*.12);c.stroke()
     c.fillStyle='#1a1a20';c.beginPath();c.ellipse(W*.35,-H*.08,W*.055,H*.05,-.5,0,7);c.fill();c.strokeStyle='#9a9fa8';c.lineWidth=H*.012;c.beginPath();c.moveTo(W*.18,-H*.015);c.lineTo(W*.23,-H*.3);c.stroke()
     c.fillStyle='#0b1220';c.strokeStyle='#9a9fa8';c.lineWidth=H*.01;c.beginPath();c.ellipse(W*.23,-H*.33,W*.05,H*.04,.2,0,7);c.fill();c.stroke();c.fillStyle='rgba(255,255,255,.12)';c.beginPath();c.ellipse(W*.22,-H*.34,W*.03,H*.015,.2,0,7);c.fill();c.restore()}
    c.fillStyle=lin(c,H*.92,H,'#101014','#040405');c.beginPath();c.ellipse(W/2,H*1.04,W*.32,H*.14,0,0,7);c.fill();bar(1);bar(-1)
    c.fillStyle='#0a0a0e';c.fillRect(W/2-W*.012,H*.8,W*.024,H*.2);dial(c,W/2,H*.88,H*.085,spd,kmh+'');glow(c,W/2,H*.88,H*.18,'rgba(255,160,60,1)',.18)
   }else{
    const pil=()=>{const g=c.createLinearGradient(0,0,W*.1,0);g.addColorStop(0,'#050507');g.addColorStop(1,'#17171d');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(W*(big?.1:.07),0);c.lineTo(W*(big?.04:.02),H*.72);c.lineTo(0,H*.76);c.fill()}
    pil();c.save();c.translate(W,0);c.scale(-1,1);pil();c.restore()
    c.fillStyle=lin(c,0,H*.09,'#030304','rgba(3,3,4,0)');c.fillRect(0,0,W,H*.09);c.fillStyle='#050507';c.fillRect(0,0,W,H*(big?.04:.025))
    if(big){const n=Math.max(12,Math.round(W/40));for(let i=0;i<n;i++){c.fillStyle=['#d9302a','#f2a33a','#2a6bd9','#2fa84a'][i%4];const x=(i+.5)*W/n;c.beginPath();c.moveTo(x-W/n*.35,H*.04);c.lineTo(x+W/n*.35,H*.04);c.lineTo(x+Math.sin(s.t*3+i)*3,H*.04+H*(.035+.02*((i*5)%3)/2));c.fill()}}
    const dg=c.createLinearGradient(0,H*.62,0,H);dg.addColorStop(0,big?'#33241b':k==='ev'?'#e2ddcf':'#2a2d34');dg.addColorStop(.14,big?'#1a110d':k==='ev'?'#bdb8aa':'#14161b');dg.addColorStop(1,'#050506')
    const dc=big?.64:.62;c.fillStyle=dg;c.beginPath();c.moveTo(0,H*.74);c.quadraticCurveTo(W*.5,H*dc,W,H*.74);c.lineTo(W,H);c.lineTo(0,H);c.fill()
    c.strokeStyle='rgba(255,220,160,.4)';c.lineWidth=2;c.beginPath();c.moveTo(0,H*.74);c.quadraticCurveTo(W*.5,H*dc,W,H*.74);c.stroke()
    if(big){for(let i=0;i<=28;i++){const t=i/28,y=(1-t)*(1-t)*.74+2*(1-t)*t*dc+t*t*.74;c.fillStyle=i%2?'#f2a33a':'#ff7a1a';c.beginPath();c.arc(W*t,H*y-H*.004,H*.011,0,7);c.fill()}}
    if(k==='ev'){rr(c,W*.31,H*.69,W*.38,H*.15,H*.01);c.fillStyle='#05080f';c.fill();c.strokeStyle='#22d3ee';c.lineWidth=2;c.stroke();c.fillStyle='#fff';c.textAlign='center';c.font=`bold ${H*.075}px Inter,sans-serif`;c.fillText(kmh,W*.45,H*.785);c.font=`${H*.022}px Inter,sans-serif`;c.fillStyle='#22d3ee';c.fillText('km/h',W*.45,H*.815);c.fillStyle='#f6ecd8';c.font=`${H*.026}px Inter,sans-serif`;c.textAlign='left';c.fillText(title,W*.54,H*.77,W*.14);glow(c,W/2,H*.68,W*.5,'rgba(34,211,238,1)',.22)}
    else{const dy=big?.775:.77,dr=H*(big?.08:.085);dial(c,W*.4,H*dy,dr,spd,kmh+'');dial(c,W*.6,H*dy,dr,.35+spd*.2,big?'fuel':'rpm');rr(c,W*.43,H*.655,W*.14,H*.04,H*.008);c.fillStyle='#050505';c.fill();c.fillStyle='#f2a33a';c.font=`${H*.022}px Inter,sans-serif`;c.textAlign='center';c.fillText(title,W/2,H*.683,W*.13);glow(c,W/2,H*.76,W*.3,'rgba(255,160,60,1)',.14)}
    big?steerWheel(c,W/2,H*1.2,H*.46,H*.3,ang,'#c9a45c'):steerWheel(c,W/2,H*1.22,H*.36,H*.36,ang,k==='ev'?'#22d3ee':'#c9a45c')
    if(big){[1,-1].forEach(sx=>{c.save();c.translate(sx>0?0:W,0);c.scale(sx,1);c.fillStyle=lin(c,H*.28,H*.5,'#0b1220','#1a2236');rr(c,W*.012,H*.28,W*.06,H*.22,W*.01);c.fill();c.strokeStyle='#08080a';c.lineWidth=3;c.stroke();c.fillStyle='rgba(255,255,255,.07)';c.fillRect(W*.02,H*.3,W*.012,H*.18);c.restore()})}
    else{rr(c,W*.44,H*.06,W*.12,H*.05,H*.01);c.fillStyle=lin(c,H*.06,H*.11,'#1a2236','#0a0e18');c.fill();c.strokeStyle='#050507';c.lineWidth=3;c.stroke()}
    if(T.rain){c.save();wd.forEach(d=>{c.fillStyle='rgba(200,220,255,.18)';c.beginPath();c.arc(d.x*W,d.y*H,d.r*(H/700),0,7);c.fill()});const wa=Math.sin(s.t*2.6)*.9,px=W*.5,py=H*.74;c.translate(px,py);c.rotate(-1.57+wa);c.strokeStyle='#050507';c.lineWidth=H*.012;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(0,-W*.34);c.stroke();c.restore()}
   }
   c.restore()}
  const draw=()=>{const cab=vw.current==='cabin';hz=H*(cab?.44:.40);c.save();if(s.shake>0&&!reduce)c.translate((Math.random()-.5)*s.shake*22,(Math.random()-.5)*s.shake*22)
   const sg=c.createLinearGradient(0,0,0,hz);sg.addColorStop(0,T.sky[0]);sg.addColorStop(.6,T.sky[1]);sg.addColorStop(1,T.sky[2]);c.fillStyle=sg;c.fillRect(-40,-40,W+80,hz+40)
   stars.forEach(a=>{c.globalAlpha=(.35+.35*Math.sin(s.t*2+a.ph))*(T.sun?.25:1);c.fillStyle='#fff';c.fillRect(a.x*W,a.y*hz*.8,a.r,a.r)});c.globalAlpha=1
   let mx=(W*.7-s.head*W*6)%(W*1.3);if(mx<-W*.15)mx+=W*1.3
   if(T.sun){const g=c.createRadialGradient(mx,hz-H*.07,0,mx,hz-H*.07,H*.09);g.addColorStop(0,'#fff0b8');g.addColorStop(1,'#ffb050');c.fillStyle=g;c.beginPath();c.arc(mx,hz-H*.07,H*.09,0,7);c.fill();glow(c,mx,hz-H*.07,H*.5,'rgba(255,160,70,1)',.55)}
   else{c.fillStyle='#f6ecd8';c.beginPath();c.arc(mx,H*.12,H*.035,0,7);c.fill();glow(c,mx,H*.12,H*.2,'rgba(220,230,255,1)',.35)}
   const mt=(col,amp,fq,o2,base,snow)=>{if(snow){const g=c.createLinearGradient(0,hz-base-amp,0,hz);g.addColorStop(0,'#e6edf8');g.addColorStop(.3,col);g.addColorStop(1,col);c.fillStyle=g}else c.fillStyle=col
    c.beginPath();c.moveTo(-10,hz);for(let i=0;i<=48;i++){const u=i/48;c.lineTo(W*u,hz-base-amp*(Math.sin(u*fq+o2)*.5+.5)*(Math.sin(u*fq*2.3+o2*1.7)*.35+.65))}c.lineTo(W+10,hz);c.fill()}
   mt(T.mount[0],H*.16,7,s.head*14,H*.02,T.snow);mt(T.mount[1],H*.09,11,s.head*26+2,0)
   if(T.city){for(let i=0;i<26;i++){let bx=(i/26*W*1.6-s.head*W*9)%(W*1.6);if(bx<0)bx+=W*1.6;bx-=W*.3;const bh=H*(.05+((i*7)%5)*.03);c.fillStyle='#081326';c.fillRect(bx,hz-bh,W*.04,bh);c.fillStyle=`rgba(34,211,238,${.5+.4*Math.sin(s.t*2+i)})`;c.fillRect(bx+W*.008,hz-bh+H*.01,W*.006,W*.006);c.fillRect(bx+W*.024,hz-bh*.6,W*.006,W*.006)}}
   c.fillStyle=lin(c,hz,H,'#04060b',T.ground);c.fillRect(-40,hz,W+80,H-hz+40)
   const N=26,L=[],R=[];for(let i=0;i<=N;i++){const p=i/N;L.push([X(-1,p),Y(p)]);R.push([X(1,p),Y(p)])}
   c.fillStyle=lin(c,hz,H,T.road[1],T.road[0]);c.beginPath();L.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));[...R].reverse().forEach(([x,y])=>c.lineTo(x,y));c.fill()
   const line=(u,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(let i=0;i<=N;i++){const p=i/N;i?c.lineTo(X(u,p),Y(p)):c.moveTo(X(u,p),Y(p))}c.stroke()}
   line(-1.0,T.edge,W*.004);line(1.0,T.edge,W*.004);line(-.95,'rgba(246,236,216,.7)',W*.003);line(.95,'rgba(246,236,216,.7)',W*.003)
   c.fillStyle='#f6ecd8';for(let k=0;k<12;k++){const z0=(k/12+s.dist/90)%1,a=z0*z0,b=Math.min(1,z0+.04)**2;[-.31,.31].forEach(u=>{const wa=rh(a)*.012,wb=rh(b)*.012;c.beginPath();c.moveTo(X(u,a)-wa,Y(a));c.lineTo(X(u,a)+wa,Y(a));c.lineTo(X(u,b)+wb,Y(b));c.lineTo(X(u,b)-wb,Y(b));c.fill()})}
   c.save();c.translate(W/2,Y(.86));c.scale(1,.32);glow(c,0,0,W*.62,'rgba(255,236,190,1)',.55);c.restore();c.save();c.translate(W/2,Y(.55));c.scale(1,.3);glow(c,0,0,W*.35,'rgba(255,240,210,1)',.3);c.restore()
   const all=[...s.side.map(o=>[o,0]),...s.obs.map(o=>[o,1])].sort((a,b)=>a[0].d-b[0].d),pz=.906
   all.forEach(([o,t])=>{if(o.d<pz)t?obs(o):side(o)});if(!cab)player();all.forEach(([o,t])=>{if(o.d>=pz)t?obs(o):side(o)})
   const hg=c.createLinearGradient(0,hz-H*.05,0,hz+H*.14);hg.addColorStop(0,'rgba(0,0,0,0)');hg.addColorStop(.4,T.sky[2]);hg.addColorStop(1,'rgba(0,0,0,0)');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.25;c.fillStyle=hg;c.fillRect(0,hz-H*.05,W,H*.19);c.restore()
   if(T.rain){c.strokeStyle='rgba(200,215,255,.3)';c.lineWidth=1;drops.forEach(r=>{c.beginPath();c.moveTo(r.x*W,r.y*H);c.lineTo(r.x*W-6,r.y*H+16);c.stroke()})}
   const vg=c.createRadialGradient(W/2,H*.55,H*.35,W/2,H*.55,H*.95);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=vg;c.fillRect(-40,-40,W+80,H+80)
   if(cab)cabin()
   if(s.flash>0){c.fillStyle=`rgba(255,40,40,${s.flash*(reduce?.15:.35)})`;c.fillRect(-40,-40,W+80,H+80)}c.restore()}
  const loop=t=>{if(dead)return;const dt=Math.min(.05,(t-last)/1000);last=t;upd(dt);draw();raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop)
  const iv=setInterval(()=>setHud({km:(s.dist-s.base)/1000,left:Math.max(0,6-(s.dist-s.base)/1000),hits:s.hits,note:s.arrive>0?'घर पुग्यो — Welcome home ❤':s.grace>0?'Bump! Easing off, recovering…':''}),250)
  return()=>{dead=true;cancelAnimationFrame(raf);clearInterval(iv);window.removeEventListener('keydown',key);window.removeEventListener('resize',rs)}},[vehicle])
 const dir=d=>api.current.steer?.(d)
 return(<div className="absolute inset-0"><canvas ref={ref} role="img" aria-label="Animated night road. Steer with left and right arrows, the buttons, or by tapping the left or right side, to avoid vehicles and obstacles." className="h-full w-full touch-none"
 onPointerDown={e=>{const r=e.currentTarget.getBoundingClientRect();dir(e.clientX-r.left<r.width/2?-1:1)}}/>
 <div className="pointer-events-none absolute left-4 top-16 rounded-lg bg-night/70 px-3 py-2 text-xs"><p>Home in {hud.left.toFixed(1)} km · bumps {hud.hits}</p>{hud.note&&<p className="text-amber" role="status">{hud.note}</p>}</div>
 <button aria-label="Steer left" onClick={()=>dir(-1)} className="absolute left-3 top-[48%] flex h-14 w-14 items-center justify-center rounded-full bg-night/50 ring-1 ring-gold/50"><ChevronLeft/></button>
 <button aria-label="Steer right" onClick={()=>dir(1)} className="absolute right-3 top-[48%] flex h-14 w-14 items-center justify-center rounded-full bg-night/50 ring-1 ring-gold/50"><ChevronRight/></button></div>)}
