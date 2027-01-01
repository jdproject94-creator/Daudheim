import {europeanHare} from './european-hare.js'
import {ground,water,meadow} from './terrain.js'
import {LIMIT,dist,rng,safe,verge,ease} from './sector.js'
import {campSites} from './camp-sites.js'
import {districtAt,localityAt,districts} from './biomes.js'
import {clamp} from './movement.js'
const {abs,sin,cos,atan2,PI}=Math
const angles=[0,.42,-.42,.88,-.88,1.4,-1.4,2,-2,2.6,-2.6,PI]
const dry=(x,z)=>abs(x)<LIMIT-3&&abs(z)<LIMIT-3&&!safe(x,z)&&water(x,z)<.025
// The first eastern belt is Birch Rise. Check the live trunk grid, not
// just a biome tint. Bare snags do not count as a woodland edge.
function wooded(trees,x,z){
 const i=Math.floor(x/32),j=Math.floor(z/32)
 let count=0
 for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
  const data=trees?.get(u+v*2048)
  if(!data)continue
  for(let k=0;k<data.length;k+=6){
   if(data[k+5]===5)continue
   const d=(data[k]-x)**2+(data[k+1]-z)**2
   if(d<=18**2&&++count===3)return true
  }
 }
 return false
}
function habitat(x,z,region=districtAt(x,z)){
 return region==='mid'||region==='w'||region==='e'&&localityAt(x,z)===districts.e[1]
}
export function hareSites(land,phys){
 const sites=[],roll=rng(784107)
 function place(x,z,east=false){
  const region=districtAt(x,z)
  if((east?region!=='e':region!=='mid'&&region!=='w')||meadow(x,z)<65||!dry(x,z)||verge(x,z)<4)return
  if(east&&(!habitat(x,z)||!wooded(land.walls?.trees,x,z)))return
  const a={x,z}
  if(sites.some(b=>dist(a,b)<86)||campSites.some(b=>dist(a,b)<20)||
   land.fields?.some(b=>dist(a,b)<(b.reach||12)+9)||land.ruins?.some(b=>dist(a,b)<16)||
   land.indoors?.(x,z)||phys.blocked(x,z,.75))return
  sites.push({x,z,id:'hare:'+x+':'+z,facing:roll()*PI*2})
 }
 place(82,81)
 for(let i=0;i<4400&&sites.length<155;i++)place(Math.round((roll()*2-1)*(LIMIT-40)),Math.round((roll()*2-1)*(LIMIT-40)))
 // Separate stream preserves the other districts' home keys and facings.
 const eastern=rng(581157),limit=sites.length+12
 for(let i=0;i<1800&&sites.length<limit;i++){
  const yaw=(eastern()-.5)*PI*.5,r=640+eastern()*125
  place(Math.round(cos(yaw)*r),Math.round(sin(yaw)*r),true)
 }
 return sites
}

export function hares(scene,land,phys,sound,sites=hareSites(land,phys)){
 let next=0
 const list=Array.from({length:5},()=>{
  const model=europeanHare(),shadow=land.shadow(0,0,.38,.74)
  scene.add(model.root)
  model.root.visible=shadow.visible=false
  return {...model,shadow,type:'hare',name:'European hare',wild:true,passive:true,active:false,
   human:false,chase:false,hp:0,maxHP:16,radius:.13,height:.38,xp:4,serial:0}
 })
 function release(m){
  m.active=m.root.visible=m.shadow.visible=false
  m.state=null
 }
 function save(m,p){
  const q=m.state
  q.x=m.x;q.z=m.z;q.hp=m.hp;q.last=p.elapsed;q.facing=m.facing;q.alarm=m.alarm;q.shot=m.shot
 }
 function show(m,t){
  const x=sin(m.facing)*.17,z=cos(m.facing)*.17
  const front=ground(m.x+x,m.z+z),back=ground(m.x-x,m.z-z)
  m.base=(front+back)*.5
  m.root.position.set(m.x,m.base,m.z)
  m.root.rotation.set(atan2(back-front,.34),m.facing,0,'YXZ')
  m.shadow.position.set(m.x,m.base+.012,m.z);m.shadow.rotation.z=m.facing
  m.pose(m,t)
 }
 function scan(p){
  next=p.elapsed+.45
  for(const m of list)if(m.active&&dist(m,p)>110)release(m)
  for(const home of sites){
   const id=home.id
   let q=p.wildlife[id]
   if(q?.hp<=0){
    if(q.until>p.elapsed||dist(p,home)<42||dist(p,q)<42)continue
    q=null
   }
   if(q&&p.elapsed-q.last>480&&dist(q,p)>110&&dist(home,p)>42)q=null
   if(abs((q||home).x-p.x)>86||dist(q||home,p)>86||list.some(m=>m.active&&m.id===id))continue
   const m=list.find(m=>!m.active)
   if(!m)return
   if(!q)q=p.wildlife[id]={x:home.x,z:home.z,hp:m.maxHP,facing:home.facing,last:p.elapsed}
   const roll=rng((home.x*56137+home.z*7723)^Math.floor(p.elapsed))
   Object.assign(m,{home,id,state:q,active:true,serial:m.serial+1,x:q.x,z:q.z,hp:q.hp,
    facing:q.facing,roll,seed:roll()*31,shot:!!q.shot,cleanKill:false,impact:null,hit:0,cool:0,
    phase:null,feed:0,walk:0,alarm:q.alarm||0,wait:2+4*roll(),target:null})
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
  if(m.alarm<=p.elapsed&&m.phase==null){m.target=null;m.wait=0}
  m.alarm=p.elapsed+3.1
 }
 function alert(p,range){
  for(const m of list)if(m.active&&dist(m,p)<range)flee(m,p)
 }
 function strike(m,points,p){
  m.hp=Math.max(0,m.hp-points)
  if(m.hp)flee(m,p)
  else m.state.until=p.elapsed+720
  save(m,p)
  if(!m.hp)release(m)
 }
 // Choose a clear landing and inspect the space between it and the hare.
 // Once airborne keep the heading until contact, even under gunfire.
 function choose(m,p,fast){
  const length=fast?2.2+m.roll()*.67:.55+m.roll()*.47
  const yaw=fast?atan2(m.x-p.x,m.z-p.z)+.56*sin(m.seed+p.elapsed*3):
   dist(m,m.home)>12?atan2(m.home.x-m.x,m.home.z-m.z):m.facing+1.8*(m.roll()-.5)
  outer:for(const a of angles){
   const angle=yaw+a,x=sin(angle),z=cos(angle)
   for(let d=.18;d<=length+.36;d+=.18){
    const u=m.x+d*x,v=m.z+d*z
    const region=districtAt(u,v)
    if(!dry(u,v)||!habitat(u,v,region)||region==='e'&&Math.hypot(u-m.home.x,v-m.home.z)>18||abs(ground(u,v)-m.base)>.31*d+.035||phys.blocked(u,v,.19,0,.44))continue outer
   }
   return {angle,length,fast}
  }
  return null
 }
 function advance(m,p,dt,t){
  const distance=m.distance=dist(m,p)
  if(distance<(p.sprint>.4?17:p.stance>.5||p.crouch?4:9))flee(m,p)
  const fast=m.alarm>p.elapsed
  if(m.phase==null){
   m.wait-=dt
   const graze=m.wait>.45&&distance>13?.5-.5*cos(t*2.7+m.seed):0
   m.feed+=clamp(graze-m.feed,-dt*7,dt*3)
   if(m.wait<=0&&m.feed<.01){
    m.target??=choose(m,p,fast)
    if(m.target){
     const diff=m.target.angle-m.facing,turn=atan2(sin(diff),cos(diff))
     m.facing+=clamp(turn,-dt*12,dt*12)
     if(abs(turn)<.14){m.facing=m.target.angle;m.phase=0;m.walk=1;m.startX=m.x;m.startZ=m.z}
    }else m.wait=.25
   }
  }
  if(m.phase!=null){
   const {length,fast:run}=m.target
   const prev=m.phase
   m.phase=Math.min(1,prev+dt/(run?.36:.61))
   const move=length*(ease(.12,.94,m.phase)-ease(.12,.94,prev))
   if(move>0){
    phys.crowd?.ensure(m)
    phys.move(m,sin(m.facing)*move,cos(m.facing)*move,m.radius,0,m.height)
   }
   if(prev<.81&&m.phase>=.81&&distance<8&&Math.hypot(m.x-m.startX,m.z-m.startZ)>.15)
    sound?.hareStep?.(m,run)
   if(m.phase===1){
    m.phase=m.target=null;m.walk=0
    m.wait=fast?0:m.roll()<.42?.06:2+m.roll()*6
   }
  }
  show(m,t);save(m,p)
 }
 function update(p,dt,t){
  if(p.elapsed>=next||p.elapsed<next-1)scan(p)
  for(const m of list)if(m.active)advance(m,p,dt,t)
 }
 return {list,reset,update,alert,strike}
}
