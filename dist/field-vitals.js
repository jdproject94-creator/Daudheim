// One field display for all loadouts. Only the pose index, never the player's
// loadout, selects a frame of the pre-rendered two-colour stencil.
import {plateInfo} from './stance-plate.js'
import {exposureLimit} from './thermal.js'

const {tops,feet,columns,w,h}=plateInfo
const bound=(x,cap=1)=>Math.min(cap,Math.max(0,x||0))
const last=tops.length-1
export const stanceFrame=p=>p.afloat>.55?0:Math.round(last*bound(p.stance))
export const fillLine=(i,hp,cap)=>tops[i]+(feet[i]-tops[i])*bound(hp/Math.max(1,cap))
// Critical damping follows the actual stance through interrupted toggles. The
// exact time solution gives the same settling time at 30 and 144 Hz.
export function followStance(state,p,now,reduced=false){
 const target=p.afloat>.55?0:bound(p.stance),dt=(now-state.time)*.001
 state.time=now
 if(reduced||!Number.isFinite(dt)||dt>.25||dt<0){
  state.value=target;state.rate=0
 }else{
  const err=state.value-target,u=state.rate+24*err,k=Math.exp(-24*dt)
  state.value=target+(err+dt*u)*k
  state.rate=(state.rate-24*dt*u)*k
 }
 return Math.round(last*bound(state.value))
}
const ink='#0c100f',ivory='#f5ecd4',sand='#c6a770',alarm='#ff805d',sage='#c0d69b',ice='#98daf5',ember='#ff9459'
const tau=2*Math.PI
const icons={
 // Bold shapes first. Small cut-outs keep the silhouettes legible over terrain.
 fork:'M2 0L5 1V9H8V0L11 1V9H13V1L16 0V9H19V1L22 0V10L14 15V18L15.5 21 12 24 8.5 21 10 18V15L2 10Z',
 water:'M12 0C10 5 3 11 3 15A9 9 0 0 0 21 15C21 11 14 5 12 0Z M7 13Q6 20 13 20L10 17Z',
 rest:'M14 1C7 0 1 5 1 12A11 11 0 0 0 22 16Q16 19 11 13Q7 8 14 1Z M18 0L19.5 5 24 7 19.5 8.5 18 14 16 8.5 12 7 16 5Z',
 frost:'M12 0V24M2 6L22 18M2 18L22 6M7 3L12 7 17 3M7 21L12 17 17 21M3 11L7 9 6 5M18 19L17 15 21 13M3 13L7 15 6 19M18 5L17 9 21 11',
 fire:'M5 20L3 14 6 8 8 11 13 1 17 10 19 7 22 15 18 21 14 22 16 17 12 12 9 17 11 22Z',
 wet:'M5 1L1 8 5 11 9 8Z M18 2L13 10 18 13 23 10Z M11 12L7 19 11 23 15 19Z',
 shade:'M0 13L12 3 24 13M6 12V21H18V12M5 20L14 11M12 21L18 15',
 wind:'M1 5H12L15 2 12 0M1 11H20L23 8 20 5M6 17H16L19 20 16 23',
 knot:'M1 12L12 4 23 12 12 20Z M12 0L17 12 12 24 7 12Z'
}
export function thermalTitle(t){
 if(t?.frostbite)return 'FROSTBITE'
 if(t?.exhausted)return 'HEAT EXHAUSTION'
 const v=t?.value||0,a=Math.abs(v)
 if(a>=1)return v<0?'FROSTBITE RISK':'EXHAUSTION RISK'
 if(a>=.75)return v<0?'FREEZING':'OVERHEATING'
 if(a>=.25)return v<0?'COLD':'HOT'
 if(a>=.03)return v<0?'COOL':'WARM'
 return 'TEMPERATE'
}
export function paintVitals(c,plate,layer,Path,emblem){
 const shapes=Object.fromEntries(Object.entries(icons).map(([k,v])=>[k,new Path(v)]))
 const man=layer.getContext('2d')
 const box=(x,y,W,H,color)=>{c.fillStyle=color;c.fillRect(x,y,W,H)}
 function line(x,y,X,Y,color,thick=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=thick;c.stroke()
 }
 function arc(a,b,r,color,thick){
  c.beginPath();c.arc(82,90,r,a,b);c.strokeStyle=color;c.lineWidth=thick;c.stroke()
 }
 function label(text,x,y,size,color=ivory,align='left',font='IM',weight=500,limit=120){
  c.font=weight+' '+size+'px '+font+', sans-serif';c.textAlign=align
  c.fillStyle='#060807dc';c.fillText(text,x+1,y+1.5,limit)
  c.fillStyle=color;c.fillText(text,x,y,limit)
 }
 function icon(id,x,y,size,color,solid=false){
  c.save();c.translate(x,y);c.scale(size/24,size/24)
  if(solid){c.fillStyle=color;c.fill(shapes[id],'evenodd')}
  else{c.lineWidth=id==='knot'?1.8:2.45;c.strokeStyle=color;c.stroke(shapes[id])}
  c.restore()
 }
 function diamond(x,y,r,color){
  c.beginPath();c.moveTo(x-r,y);c.lineTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.closePath();c.fillStyle=color;c.fill()
 }
 function provision(id,value,y,tone,drain){
  const amount=bound(Math.ceil(value),100),low=amount<=20
  const color=low?alarm:tone
  icon(id,164,y-13.5,27,color,true)
  box(198,y-5,93,10,'#060807')
  box(199,y-4,91,8,'#a5a68740')
  box(199,y-4,91*amount/100,8,color)
  for(let i=1;i<10;i++)line(199+9.1*i-1,y+4,199+9.1*i+1,y-4,ink,1.45)
  if(low)label('!',295,y+6,18,color,'left','BC',800)
  else if(drain){
   line(294,y-2,298,y+3,alarm,2);line(298,y+3,302,y-2,alarm,2)
  }
  label(amount,334,y+6,17,low?alarm:ivory,'right','IM',500,31)
 }
 function thermal(t){
  const v=t?.value||0,dir=v<0?ice:ember,m=252+54*v
  const wet=t?.wet>.03,wind=t?.against>.025,shade=!!t?.shaded
  let end=334
  for(const [active,id,tone] of [[wind,'wind',ivory],[wet,'wet',ice],[shade,'shade',sage]]){
   if(active){end-=22;icon(id,end,8,18,tone)}
  }
  label(thermalTitle(t),166,25,21,Math.abs(v)<.03?ivory:dir,'left','BC',800,end-169)
  icon('frost',166,35,23,ice);icon('fire',314,34,23,ember)
  line(192,46,312,46,'#050b0d',12)
  line(196,46,252,46,'#355668',7);line(252,46,308,46,'#71402d',7)
  line(252,46,m,46,dir,7)
  for(let j=-4;j<=4;j++)box(251.4+13.5*j,40,1.2,12,j?'#111612aa':sand)
  diamond(m,46,9,ink);diamond(m,46,7.2,ivory);diamond(m,46,3,Math.abs(v)<.03?ink:dir)
  if(Math.abs(v)>=1&&!t.frostbite&&!t.exhausted){
   line(194,58,310,58,'#716a5b',2)
   line(194,58,194+116*bound(t.seconds/exposureLimit),58,ivory,3)
  }
 }
 function figure(frame,p){
  const base=p.baseHP||p.maxHP
  const split=Math.floor(fillLine(frame,p.hp,base))
  const held=Math.floor(fillLine(frame,p.hp+(p.thermal?.locked||0),base))
  const u=frame%columns*w,v=Math.floor(frame/columns)*h
  man.clearRect(0,0,w,h)
  man.drawImage(plate,u,v,w,h,0,0,w,h)
  man.globalCompositeOperation='multiply'
  man.fillStyle=ivory;man.fillRect(0,0,w,h)
  if(held<feet[frame]){
   man.fillStyle='#ff4437';man.fillRect(0,held,w,h-held)
   if(held>tops[frame]){man.fillStyle='#ff9667';man.fillRect(0,held,w,2)}
  }
  if(held>split){
   man.fillStyle=ice;man.fillRect(0,split,w,held-split)
   man.save();man.beginPath();man.rect(0,split,w,held-split);man.clip()
   man.strokeStyle='#507a8c';man.lineWidth=3
   man.beginPath()
   for(let x=-h;x<w;x+=9){man.moveTo(x,held);man.lineTo(x+held-split,split)}
   man.stroke();man.restore()
  }
  man.globalCompositeOperation='destination-in'
  man.drawImage(plate,u,v,w,h,0,0,w,h)
  man.globalCompositeOperation='source-over'
  c.save();c.shadowColor='#000e';c.shadowBlur=3;c.shadowOffsetY=1
  c.drawImage(layer,31,19,121,123.42);c.restore()
 }
 c.setTransform(c.canvas.width/350,0,0,c.canvas.height/196,0,0)
 const shadow=c.createRadialGradient(90,92,22,90,92,105)
 shadow.addColorStop(0,'#070c0bf2');shadow.addColorStop(.7,'#070c0bcf');shadow.addColorStop(1,'#070c0b00')
 const screen=c.createLinearGradient(113,0,350,0)
 screen.addColorStop(0,'#0a0e0c00');screen.addColorStop(.21,'#0e1311e6');screen.addColorStop(.92,'#101512db');screen.addColorStop(1,'#10120f00')
 return function paint(p,name,xpCap,ready=true,frame=stanceFrame(p)){
  c.clearRect(0,0,350,196)
  const st=bound(Math.ceil(p.st),p.maxSt),energy=bound(st/p.maxSt),tint=p.drained||energy<.15?alarm:sage
  const t=p.thermal
  box(0,0,200,196,shadow);box(113,2,237,189,screen)
  for(let y=5;y<190;y+=3)box(163,y,173,1,'#b3c1a408')
  // Open ring with a braided pin at each end of the stamina track.
  const start=.36*tau,end=.837*tau,pitch=(end-start)/32
  arc(start-.01,end+.01,72,'#060909',13)
  arc(start-.01,end+.01,79,'#d7b77dcc',1.4)
  arc(start,end,65,'#d3c2939c',1.2)
  for(let i=0;i<32;i++){
   const from=start+pitch*i,to=from+pitch*.78
   arc(from,to,72,'#aca8884a',9)
   const fraction=bound(32*energy-i)
   if(fraction)arc(from,from+(to-from)*fraction,72,tint,9)
   if(i%4===0)line(82+62*Math.cos(from),90+62*Math.sin(from),82+58*Math.cos(from),90+58*Math.sin(from),sand,1.5)
  }
  arc(end+.18,tau+.88,73,'#080c0ba8',5)
  arc(end+.18,tau+.88,73,'#d5bb89c7',1.8)
  arc(end+.38,tau+.65,77,'#c7ab7977',1)
  icon('knot',117,24,18,sand);icon('knot',31,142,17,sand)
  line(49,143,115,143,'#d0c29d78')
  if(ready)figure(frame,p)
  thermal(t)
  provision('fork',p.hunger,77,'#e7c083',t?.value<-.03)
  provision('water',p.thirst,106,'#9ac7db',t?.value>.03)
  provision('rest',p.sleep,135,'#c0bddd',t?.exhausted)
  box(167,153,166,2,'#958a6866')
  box(167,153,166*bound(p.xp/xpCap),2,sand)
  diamond(167+166*bound(p.xp/xpCap),154,3.2,sand)
  c.save();c.translate(166,162);c.scale(.21,.21);c.fillStyle=sand
  if(p.identity?.faction==='Draugr'){
   line(50,4,50,96,sand,9);line(14,24,86,96,sand,9);line(86,24,14,96,sand,9)
  }else for(const points of emblem){
   c.beginPath();for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);c.closePath();c.fill()
  }
  c.restore()
  label(name.toUpperCase(),192,179,18,'#e4d9be','left','BC',600,88)
  label('LV '+p.level,334,178,15,sand,'right','IM',500,48)
 }
}

// Invalidate at the pixel/label resolution of the dial. No extra animation loop.
export function fieldVitals(canvas,emblem,portraitName,xpNext,invalidate=()=>{}){
 const ctx=canvas.getContext('2d'),plate=new Image(),layer=document.createElement('canvas')
 layer.width=w;layer.height=h
 const paint=paintVitals(ctx,plate,layer,Path2D,emblem)
 const stance={},reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)')
 let ready=false,dirty=true,owner,name,team,lastFrame,hp,limit,base,st,total,food,drink,sleep,level,xp,tired,swimming,temperature,marks,locked,progress
 const refresh=()=>{dirty=true;invalidate()}
 plate.onload=()=>{ready=true;refresh()}
 plate.src=new URL('operative-stance.png',import.meta.url).href
 Promise.all([document.fonts.load('800 21px BC'),document.fonts.load('600 18px BC'),document.fonts.load('500 17px IM')]).then(refresh,refresh)
 return function update(p){
  const t=p.thermal,s=Math.ceil(p.st),f=Math.ceil(p.hunger),d=Math.ceil(p.thirst),r=Math.ceil(p.sleep)
  if(owner!==p.identity)stance.time=undefined
  const frame=followStance(stance,p,performance.now(),reduce?.matches)
  const v=t?.value||0,temp=Math.trunc(100*v),risk=Math.floor(t?.seconds||0)
  const bits=(t?.wet>.03?1:0)|(t?.shaded?2:0)|(t?.against>.025?4:0)|(t?.frostbite?8:0)|(t?.exhausted?16:0)
  if(!dirty&&swimming===(p.afloat>.55)&&frame===lastFrame&&hp===p.hp&&limit===p.maxHP&&base===p.baseHP&&
     st===s&&total===p.maxSt&&food===f&&drink===d&&sleep===r&&level===p.level&&xp===p.xp&&tired===p.drained&&
     owner===p.identity&&team===p.identity?.faction&&temperature===temp&&bits===marks&&progress===risk&&locked===t?.locked)return false
  if(owner!==p.identity||!name){owner=p.identity;name=portraitName(owner)}
  swimming=p.afloat>.55;lastFrame=frame;hp=p.hp;limit=p.maxHP;base=p.baseHP;st=s;total=p.maxSt;food=f;drink=d;sleep=r
  temperature=temp;progress=risk;marks=bits;locked=t?.locked
  level=p.level;xp=p.xp;tired=p.drained;team=p.identity?.faction
  dirty=false
  const cap=xpNext(p)
  canvas.setAttribute('aria-label',name+', '+(team==='Draugr'?'Draugr':'Field Operative')+', level '+level+
   ', '+xp+' of '+cap+' XP, '+(swimming?'swimming':frame>=last/2?'crouching':'standing')+
   ', health '+Math.ceil(hp)+' of '+limit+', stamina '+s+' of '+total+', food '+f+'%, water '+d+'%, rest '+r+'%, '+
   thermalTitle(t).toLowerCase()+(bits&1?', wet clothing':'')+(bits&2?', shaded':'')+(bits&4?', headwind':''))
  paint(p,name,cap,ready,frame)
  return true
 }
}
