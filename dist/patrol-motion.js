import {guns} from './arsenal.js'
import {torStairs} from './stair-profile.js'
import {fingerRadius} from './finger-pose.js'
// Feed the shared patrol rig resolved world-space movement, including wall
// slides. Steering still owns m.stepX/Z and is free to choose another path.
const {hypot,min,max}=Math
const cycle=2*Math.PI,stride=cycle/1.3
function ramp(t){
 t=max(0,min(1,t))
 return t*t*(3-2*t)
}
// Resolve gait from ground travel. The 2.28 m/s aimed walk keeps double
// support. Normal 3.68 m/s travel reaches a jog with a short flight, then
// sprint lengthens the stride and adds the last of the forward drive.
export function playerTravel(m,x,z,dt,sprint=0){
 const prev=m.stride
 const speed=patrolTravel(m,x,z,dt)
 if(!m.footGround){
  m.stride=prev;m.run=0;m.walk=0
  return
 }
 const jog=ramp((speed-2.5)/1.1),drive=sprint*ramp((speed-3.68)/1.9)
 const target=jog*(.8+.2*drive),weight=m.run||0
 m.run=weight+max(-dt*8,min(dt*7,target-weight))
 if(m.run){
  const stairs=m.footStairs?.(m.x,m.z,m.root.position.y)
  if(stairs)m.run=min(m.run,ramp((stairs.distance-.52)/.68))
  m.run=min(m.run,1-ramp(m.duck/.55))
 }
 // Ease reach independently, but use the same length for the planted
 // foot trajectory and the phase clock, including through a wall slide.
 m.walkLength=1.3+.26*ramp((speed-2)/1.68)*(1-m.duck)
 const reach=1.8+.48*ramp((speed-2.7)/2.6)
 m.runLength=weight?m.runLength+(reach-m.runLength)*min(1,dt*12):reach
 const length=m.walkLength+(m.runLength-m.walkLength)*m.run*m.walk
 m.stride=prev+(m.stride-prev)*(1.3/length)
}
// NPCs switch gait from resolved distance and pursuit direction.
export function npcTravel(m,x,z,dt){
 const prev=m.stride
 const speed=patrolTravel(m,x,z,dt)
 const along=m.travelX*Math.sin(m.facing)+m.travelZ*Math.cos(m.facing)
 const target=ramp((speed-1.92)/.62)*ramp((along-.38)/.5)
 const weight=m.run||0
 // Keep the pursuit carry cosmetic. A live target, a pistol or a
 // reload always has authority over the weapon sockets.
 const carry=weight?m.runCarry||0:0
 const lower=!m.target&&m.rifle!=='pm'&&!m.reloadWindow
 m.runCarry=lower?min(1,carry+dt*7):max(0,carry-dt*12)
 if(m.target&&!m.holdFire&&m.cool<=0)m.runCarry=0
 m.run=weight+max(-dt*6,min(dt*5,target-weight))
 if(m.run<1e-5||m.searchProgress||m.rest)m.run=0
 if(m.run){
  const stairs=m.footStairs?.(m.x,m.z,m.root?.position.y)
  if(stairs)m.run=min(m.run,ramp((stairs.distance-.52)/.68))
  m.run=min(m.run,1-ramp((m.duck||0)/.55))
 }
 if(m.run){
  // About three contacts per second in the 2.6–3.5 m/s pursuit band.
  const reach=max(1.78,min(2.28,.54+speed*.474))
  // Stride length eases separately so a sudden stop cannot yank a boot.
  m.runLength=weight?m.runLength+(reach-m.runLength)*min(1,dt*12):reach
  const length=1.3+(m.runLength-1.3)*m.run
  m.stride=prev+(m.stride-prev)*(1.3/length)
 }
 return speed
}
export function patrolTravel(m,x,z,dt){
 const dx=m.x-x,dz=m.z-z,d=hypot(dx,dz),speed=d/max(dt,.00001)
 m.travelX=d?dx/d:0;m.travelZ=d?dz/d:0
 m.walk+=(min(1,speed*.64)-m.walk)*min(1,dt*9)
 m.stride+=d*stride
 return speed
}

// Repeated hits keep the reaction pose, but cannot perpetually restart
// the first flinch delay. A magazine change still takes its full time.
export function flinch(m,now,pause){
 if(m.staggerSerial!==m.serial||!(m.staggerUntil>now)){
  m.cool=max(m.cool,pause)
  m.staggerUntil=now+.85;m.staggerSerial=m.serial
 }
 m.hit=1
}
// Commit to a short string at the first shot. Range changes mid-burst
// and taking a hit should not change the number already committed.
export function volley(m,d,delay,random){
 if(m.burst===1){
  const automatic=m.rifle==='stk47'||m.rifle==='val'
  m.burstLimit=automatic&&d<18?(m.elite?4:3):m.elite&&automatic?3:2
 }
 if(m.burst<m.burstLimit&&(!m.rifle||m.record.loaded)){
  m.cool=delay
  return
 }
 m.cool=(m.elite?.83:1.04)+random()*.45+min(.32,d*.009)
 m.burst=0;endVolley(m)
 m.cover=m.cool*.53
 m.dir=-m.dir;m.think=0
}
export function endVolley(m){
 if(m.rifle){
  if(m.record.loaded===0){m.reloadProgress=0;m.reloadWindow=m.cool=guns[m.rifle].reload}
  return
 }
 m.volleys++
 if(m.volleys>=(m.elite?3:5)){
  m.volleys=0
  m.reloadWindow=m.cool
 }
}
export function poseState(m,p,ground,footStairs=torStairs){
 m.footStairs=footStairs
 m.footGround=ground
 m.poseNear=(m.x-p.x)**2+(m.z-p.z)**2<fingerRadius*fingerRadius
 // A flinch can lengthen the firing cooldown. Keep the existing empty
 // magazine exchange visible, and never rewind the hand to an earlier cue.
 const empty=m.rifle&&m.record?.loaded===0
 if(m.hp<=0||(!empty&&m.hit>0)||m.rest>0||m.cool<=0||m.searchProgress>0)m.reloadWindow=0
 m.reloadProgress=m.reloadWindow?max(empty?m.reloadProgress||0:0,1-m.cool/m.reloadWindow):0
}
