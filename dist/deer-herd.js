import {redDeer} from './red-deer.js'
import {grazeAt,walkLength,runLength,walkSteps,runSteps} from './deer-motion.js'
import {LIMIT,dist,rng,safe,verge,ease} from './sector.js'
import {districtAt} from './biomes.js'
import {ground,water,meadow} from './terrain.js'
import {clamp} from './movement.js'
const {sin,cos,atan2,min,max,abs,hypot,floor,PI}=Math
const offsets=[0,.45,-.45,.93,-.93,1.42,-1.42,2,-2,2.65,-2.65,PI]
const clear=(x,z)=>abs(x)<LIMIT-2&&abs(z)<LIMIT-2&&!safe(x,z)&&water(x,z)<.08
function habitat(x,z){
 const region=districtAt(x,z)
 return region==='mid'||region==='w'
}
export const deerMeadow={x:-73,z:90}

// The ordinary stag is prey. Keep it out of the combat director's
// monster registry and use an independent, stable set of save keys.
export function deerSites(land,phys){
 // Replay the original draw order before filtering. Retired homes used
 // to consume a facing roll and affect spacing, so skipping them earlier
 // would move unrelated stags and lose their saved wounds and timers.
 const random=rng(217806),legacy=[]
 function plant(sites,x,z){
  if(!clear(x,z)||verge(x,z)<7||phys.blocked(x,z,1.1))return
  if(land.ruins?.some(r=>hypot(r.x-x,r.z-z)<22)||land.fields?.some(f=>hypot(f.x-x,f.z-z)<(f.reach||12)+12))return
  if(sites.some(q=>abs(q.x-x)<123&&hypot(q.x-x,q.z-z)<123))return
  sites.push({x,z,id:'deer:'+x+':'+z,facing:random()*2*PI})
 }
 plant(legacy,deerMeadow.x,deerMeadow.z)
 for(let i=0;i<2500&&legacy.length<178;i++){
  const x=floor((2*random()-1)*(LIMIT-48)),z=floor((2*random()-1)*(LIMIT-48))
  if(meadow(x,z)>54||random()<.19)plant(legacy,x,z)
 }
 const homes=[]
 for(const site of legacy){
  const {x,z}=site,key=districtAt(x,z)
  if(key==='w'||key==='mid'&&!homes.some(q=>hypot(q.x-x,q.z-z)<165))homes.push(site)
 }
 // Add dry western grazing grounds without displacing a surviving home.
 const target=homes.length+14
 for(let i=0;i<2400&&homes.length<target;i++){
  const x=-floor(random()*(LIMIT-48)),z=floor((2*random()-1)*(LIMIT-48))
  if(districtAt(x,z)==='w'&&meadow(x,z)>54)plant(homes,x,z)
 }
 return homes
}

export function deerHerd(scene,land,phys,sound,sites=deerSites(land,phys)){
 const list=[]
 let next=0
 for(let i=0;i<6;i++){
  const model=redDeer(),shadow=land.shadow(0,0,.89,1.66)
  model.root.visible=shadow.visible=false
  scene.add(model.root)
  list.push({...model,shadow,type:'deer',name:'Red deer',wild:true,passive:true,active:false,
   human:false,chase:false,hp:0,maxHP:72,radius:.33,height:1.59,xp:10,serial:0,
   footGround:ground,footStairs:land.footStairs})
 }
 function release(m){
  sound.stopDeer?.(m)
  m.active=m.root.visible=m.shadow.visible=false;m.state=null
 }
 function save(m,p){
  const q=m.state
  q.x=m.x;q.z=m.z;q.hp=m.hp;q.facing=m.facing;q.shot=m.shot;q.last=p.elapsed
  q.alarm=m.alarm
 }
 function show(m,t){
  m.base=ground(m.x,m.z)
  m.root.position.set(m.x,m.base,m.z);m.root.rotation.y=m.facing
  m.shadow.position.set(m.x,m.base+.018,m.z)
  m.shadow.rotation.z=m.facing
  m.pose(m,t)
 }
 function action(m,kind){
  m.mode=kind;m.age=0
  m.duration=kind==='graze'?5.4+m.roll()*6:kind==='idle'?2.1+m.roll()*4.3:2.2+m.roll()*4
  if(kind==='walk'){
   m.heading=dist(m,m.home)>23?atan2(m.home.x-m.x,m.home.z-m.z):m.facing+(m.roll()-.5)*2.5
  }
 }
 function scan(p){
  next=p.elapsed+.48
  for(const m of list)if(m.active&&dist(m,p)>146)release(m)
  for(const home of sites){
   const id=home.id
   let q=p.wildlife[id]
   if(q?.hp<=0){
    if(q.until>p.elapsed||dist(p,home)<45)continue
    q=null
   }
   if(q&&!list.some(m=>m.active&&m.id===id)&&p.elapsed-q.last>560&&dist(q,p)>145&&dist(home,p)>45)q=null
   if(abs((q||home).x-p.x)>111||dist(q||home,p)>111||list.some(m=>m.active&&m.id===id))continue
   const m=list.find(m=>!m.active)
   if(!m)return
   const first=home.x===deerMeadow.x&&home.z===deerMeadow.z
   if(!q)q=p.wildlife[id]={x:home.x,z:home.z,hp:m.maxHP,facing:first?1.32:home.facing,last:p.elapsed}
   const roll=rng((home.x*41641+home.z*9389)^floor(p.elapsed))
   Object.assign(m,{home,id,state:q,active:true,serial:m.serial+1,x:q.x,z:q.z,hp:q.hp,
    facing:q.facing,heading:q.facing,roll,seed:roll()*14,shot:!!q.shot,cleanKill:false,impact:null,
    walk:0,run:0,stride:0,speed:0,hit:0,alarm:q.alarm||0,call:0,graze:0,stuck:0,
    probe:0,steer:q.facing,voice:p.elapsed+18+roll()*48,chew:0,distance:dist(q,p)})
   action(m,first||roll()<.52?'graze':'idle')
   m.age=m.duration*(first?.11:roll()*.48)
   m.root.visible=m.shadow.visible=true
   show(m,p.elapsed)
  }
 }
 function reset(p){
  p.wildlife??={}
  for(const m of list)release(m)
  scan(p)
 }
 function flee(m,p){
  if(m.alarm<=p.elapsed){
   m.probe=0;m.call=0;m.voice=p.elapsed+28+m.roll()*48
   sound.deer?.('alarm',m)
   action(m,'idle')
  }
  m.alarm=p.elapsed+4.3
 }
 function alert(p,range){
  for(const m of list)if(m.active&&dist(m,p)<range)flee(m,p)
 }
 function strike(m,points,p){
  m.hp=max(0,m.hp-points)
  if(m.hp>0)flee(m,p)
  else{
   m.state.until=p.elapsed+980
   sound.stopDeer?.(m)
   // Play from the impact point even after the live rig returns to its pool.
   sound.deer?.('breath',{x:m.x,y:m.base+.52,z:m.z},1.45)
  }
  save(m,p)
  if(m.hp<=0)release(m)
 }
 // Probe ahead before turning, including both shoulders at a tree line.
 // Actual movement still goes through the shared crowd and wall solver.
 function choose(m,heading,fast,returning){
  const sign=m.seed>7?1:-1
  for(const a of offsets){
   const yaw=heading+a*sign,x=sin(yaw),z=cos(yaw)
   let ok=true
   for(let i=1;i<=(fast?5:2);i++){
    const u=m.x+x*i*.81,v=m.z+z*i*.81
    if((!fast&&!returning&&!habitat(u,v))||!clear(u,v)||phys.blocked(u,v,.52)||abs(ground(u,v)-m.base)>i*.39){ok=false;break}
   }
   if(ok)return yaw
  }
  return m.facing+sign*1.83
 }
 function advance(m,p,dt,t){
  const d=m.distance=dist(m,p),now=p.elapsed
  if(d<(p.sprint>.4?21:p.stance>.5||p.crouch?6.5:12.5)||m.hit){flee(m,p);m.hit=0}
  const fast=m.alarm>now
  m.age+=dt
  // Borders guide browsing, never a sprint. A displaced animal walks
  // back under normal collision and steering, including after a reload.
  const returning=!fast&&!habitat(m.x,m.z)
  if(returning){
   if(m.mode!=='walk')action(m,'walk')
   m.heading=atan2(m.home.x-m.x,m.home.z-m.z)
  }else if(!fast&&m.age>=m.duration){
   action(m,m.mode==='graze'?'idle':m.mode==='walk'?'graze':m.roll()<.68?'walk':'graze')
  }
  if(!fast&&m.mode==='idle'&&now>=m.voice&&d<81){
   m.call=.001;m.voice=now+76+m.roll()*96;m.duration=m.age+3.6
   sound.deer?.('call',m)
  }
  if(m.call>0){m.call+=dt/3.28;if(m.call>=1)m.call=0}
  const feeding=!fast&&m.mode==='graze'
  const g=feeding?grazeAt(m.age/m.duration):0
  m.graze+=clamp(g-m.graze,-dt*3.3,dt*2.2)
  if(feeding&&g>.91&&now>=m.chew){
   sound.deer?.('bite',m)
   m.chew=now+1.24+.42*m.roll()
  }
  if(feeding&&g>.38&&g<.91&&m.age<.3*m.duration&&m.chew<now-.3){
   sound.deer?.('breath',m);m.chew=now+.69
  }
  const moving=fast||m.mode==='walk'
  let target=0
  if(moving){
   const away=atan2(m.x-p.x,m.z-p.z)
   if(now>=m.probe){
    m.probe=now+(fast?.12:.34)
    m.steer=choose(m,fast?away+.24*sin(t*1.51+m.seed):m.heading,fast,returning)
   }
   const error=atan2(sin(m.steer-m.facing),cos(m.steer-m.facing))
   const turn=(fast?6.25:1.47)*dt
   m.facing+=clamp(error,-turn,turn)
   target=(fast?8.4:.91)*max(0,cos(error))*(1-m.graze)
   if(fast)target*=.23+.77*ease(0,1.16,m.alarm-now)
  }
  m.speed+=clamp(target-m.speed,-dt*9,dt*15)
  const x=m.x,z=m.z
  if(m.speed>.001){
   phys.crowd?.ensure(m)
   phys.move(m,sin(m.facing)*m.speed*dt,cos(m.facing)*m.speed*dt,.268,0,m.height)
  }
  const moved=hypot(m.x-x,m.z-z)
  m.stuck=target>.5&&moved<.12*dt?m.stuck+dt:0
  if(m.stuck>.24){m.steer=m.facing+1.84;m.probe=now+.48;m.stuck=0}
  const speed=moved/max(.001,dt),prev=m.stride
  m.walk=ease(.02,.84,speed)
  m.run=ease(1.08,5.4,speed)
  m.stride+=moved/(walkLength+(runLength-walkLength)*m.run)
  if(d<26&&moved>0){
   for(const contact of m.run>.5?runSteps:walkSteps){
    if(floor(prev-contact)<floor(m.stride-contact))sound.deer?.('step',m,.54+.46*m.run)
   }
  }
  show(m,t)
  save(m,p)
 }
 function update(p,dt,t){
  if(p.elapsed>=next||p.elapsed<next-1)scan(p)
  for(const m of list)if(m.active)advance(m,p,dt,t)
 }
 return {list,reset,update,alert,strike}
}
