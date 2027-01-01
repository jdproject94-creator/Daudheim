import {intercept} from './sword-guard.js'
import {safe} from './sector.js'
import {clamp,dist,meleeHeight} from './movement.js'

const {PI,abs,atan2,cos,exp,floor,hypot,max,min,round,sin}=Math,tau=2*PI
// Stride is in radians. Each length is the ground distance per complete cycle.
export const boarGait={walk:1.25,run:2.7,pace:1.05,chase:3.62}
export const boarGore={duration:1.07,contact:.43,land:.78}
export const boarRam={duration:2,launch:.31,impact:.79,speed:7.8}

// One sound for each walking foot. At speed the hind and fore pairs
// arrive very close together, so play just the leading hoof of each.
const steps=[0,.25,.5,.75],bounds=[0,.43]
export function boarSteps(sound,m,from,to,run){
 for(const f of run?bounds:steps){
  if(floor(from-f)<floor(to-f))sound.boar('step',m,run===2?1:run?.8:.5)
 }
}

// Distances from the body toward the contacting hoof pair. An attack
// phase can skip directly to impact if the charge meets an obstacle.
export function hoofStrike(m,before){
 if(m.boarAttack==='ram'){
  if(before<boarRam.impact&&m.attack>=boarRam.impact)return .4
  if(before<boarRam.launch&&m.attack>=boarRam.launch)return -.49
 }
 if(m.boarAttack==='gore'&&before<boarGore.land&&m.attack>=boarGore.land)return .57
 return 0
}

export function resetBoar(m){
 m.boarAttack=null
 m.boarTarget=null
 m.run=0
 m.alerted=false
 m.snuffle=1+m.phase*.63
}

export function boarPresence(sound,m,listener,dt){
 if(m.hp<=0){
  if(!m.death)sound.boar('death',m)
  return
 }
 // Several animals can hear the same shot. Stagger the warning and
 // subsequent brace without changing the timing of an attack in flight.
 if(!m.chase)m.alerted=false
 else if(!m.alerted){
  m.alerted=true
  if(m.cry<=0){
   m.cry=m.phase*.147%.77
   m.cool=max(m.cool,m.cry+.65)
  }
 }
 m.cry-=dt
 m.snuffle-=dt
 if(m.hit===1)sound.boar('hurt',m)
 if(m.attack||m.hit||listener>22)return
 if(m.chase&&m.cry<=0){
  sound.boar('warn',m)
  m.cry=8+Math.random()*6
  m.cool=max(m.cool,.65)
 }else if(!m.chase&&listener<13&&m.snuffle<=0){
  sound.boar('grunt',m)
  m.snuffle=7+Math.random()*6
 }
}

function turn(m,dx,dz,dt){
 const diff=atan2(dx,dz)-m.facing,angle=atan2(sin(diff),cos(diff))
 m.facing+=clamp(angle,-dt*6,dt*6)
 return angle
}

// The common visibility ray passes above low barricades. Check the line
// at the boar's shoulder too, both before committing and on contact.
function open(m,target,d,phys){
 if(!d||!phys.clear(m,target))return false
 const u=(target.x-m.x)/d,v=(target.z-m.z)/d
 for(let t=.26;t<d;t+=.26){
  const x=m.x+t*u,z=m.z+t*v
  if(phys.blocked(x,z,.26,0,1.13)||!m.incursion&&safe(x,z))return false
 }
 return true
}

function contact(m,target,phys){
 const d=dist(m,target)
 if(d>(m.boarAttack==='gore'?1.59:1.43)||!meleeHeight(m,target))return false
 const dx=target.x-m.x,dz=target.z-m.z,s=sin(m.facing),c=cos(m.facing)
 return dx*s+dz*c>.26&&abs(dx*c-dz*s)<.72&&open(m,target,d,phys)
}

function strike(m,p,sound){
 const gore=m.boarAttack==='gore'
 if(m.boarTarget!==p){
  m.retaliate.hurt(gore?26:32)
 }else if(p.hurt<.34&&!intercept(p,m,sound)){
  const before=p.hp
  p.hp=max(0,p.hp-round((gore?25:32)*(1-p.armor/100)))
  p.hurt=.7
  p.shake=max(p.shake,gore?.031:.047)
  if(gore)p.vy=max(p.vy,3.1)
  sound.hurt(p,before-p.hp)
 }
}

// Lock the bearing at the bellow. Lateral movement really evades the
// tusks. Stop on obstructed travel rather than sliding along a wall.
// Only the running segment stretches to accommodate the committed range.
function ram(m,p,dt,phys,sound){
 const {launch,impact,duration,speed}=boarRam
 if(m.attack>=impact){m.attack+=dt/duration;return}
 if(m.attack<launch){
  dt-=(launch-m.attack)*duration
  m.attack=launch
  if(dt<=0){m.attack+=dt/duration;return}
 }
 const dx=sin(m.facing),dz=cos(m.facing),x=m.x,z=m.z
 const step=min(dt*speed,m.ramLength*(impact-m.attack)/(impact-launch))
 const target=m.boarTarget
 let hit=contact(m,target,phys)
 const blocked=phys.blocked(x+dx*(step+.86),z+dz*(step+.86),.31,0,1.06)
 if(!hit&&!blocked){
  // The crowd solver stops a rush at the first body.
  m.rush=1
  phys.move(m,dx*step,dz*step,.28,0,1.13)
  m.rush=0
  hit=contact(m,target,phys)
 }
 const traveled=(m.x-x)*dx+(m.z-z)*dz
 m.attack+=(impact-launch)*traveled/m.ramLength
 if(hit||blocked||traveled<step*.96||m.attack>=impact-1e-6){
  m.attack=impact
  if(hit)strike(m,p,sound)
  sound.boar('impact',m)
 }
}

function attack(m,p,dt,phys,sound){
 if(m.boarAttack==='ram')ram(m,p,dt,phys,sound)
 else{
  const before=m.attack
  m.attack+=dt/boarGore.duration
  if(before<boarGore.contact&&m.attack>=boarGore.contact&&contact(m,m.boarTarget,phys))strike(m,p,sound)
  if(before<boarGore.land&&m.attack>=boarGore.land)sound.boar('step',m,1)
 }
 if(m.attack>=1){
  m.cool=m.boarAttack==='ram'?1.26:.83
  m.attack=0
  m.boarAttack=m.boarTarget=null
 }
}

function pursue(m,target,dt,phys,sound){
 const d=dist(m,target),q=phys.route(m,target)
 const dx=q.x-m.x,dz=q.z-m.z,len=hypot(dx,dz)
 const angle=turn(m,dx,dz,dt)
 // Raid waypoints are plain coordinates and can never be attacked.
 if(target.hp>0&&abs(angle)<.11&&m.cool<=0&&q===target&&
    (d<=1.48||d>=3.6&&d<11.8)&&(target.y||0)<1.25&&open(m,target,d,phys)){
  m.facing=atan2(dx,dz)
  m.boarTarget=target
  m.boarAttack=d<=1.48?'gore':'ram'
  m.attack=.001
  if(m.boarAttack==='ram')m.ramLength=d+1.4
  sound.boar(m.boarAttack==='ram'?'charge':'gore',m)
  return
 }
 if(len>.01&&(q!==target||d>1.16)){
  const step=min(len,dt*m.speed*(1-.32*m.hit)*max(0,cos(angle)))
  phys.move(m,dx*step/len,dz*step/len,.28,0,1.13)
 }
}

function forage(m,dt,t,phys){
 const angle=t*.27+m.phase,dx=m.sx+cos(angle)*2.8-m.x,dz=m.sz+sin(angle)*3.3-m.z
 const d=hypot(dx,dz)
 if(d<.32||sin(2*angle)>.86)return
 const yaw=turn(m,dx,dz,dt)
 const step=dt*boarGait.pace*max(0,cos(yaw))/d
 phys.move(m,dx*step,dz*step,.28,0,1.13)
}

export function updateBoar(m,p,dt,t,phys,sound){
 const x=m.x,z=m.z,target=m.retaliate?.attacker||p
 m.cool-=dt
 // A knife interrupt, retreat to safety or a target swap cancels the
 // old strike. Never redirect a half-finished toss at the new target.
 if(m.boarAttack&&(!m.attack||!m.chase||target!==m.boarTarget)){
  m.boarAttack=m.boarTarget=null
  m.attack=0
  m.cool=max(m.cool,.48)
 }
 if(m.attack)attack(m,p,dt,phys,sound)
 else if(m.chase)pursue(m,target,dt,phys,sound)
 else forage(m,dt,t,phys)
 const travel=hypot(m.x-x,m.z-z),moving=travel>.00001
 // Pose the gallop at the beginning of its blend out of the brace.
 const rush=m.boarAttack==='ram'&&m.attack>=boarRam.launch-.04&&m.attack<boarRam.impact
 const blend=rush?1:1-exp(-dt*18)
 m.walk+=((moving||rush?1:0)-m.walk)*blend
 m.run+=((moving&&m.chase||rush?1:0)-m.run)*blend
 if(moving){
  const from=m.stride/tau,to=from+travel/(m.chase?boarGait.run:boarGait.walk)
  boarSteps(sound,m,from,to,m.boarAttack==='ram'?2:m.chase?1:0)
  m.stride=to%1*tau
 }
}
