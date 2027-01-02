import {swimDrift} from './river-current.js'
import {water} from './terrain.js'
import {stepSurface} from './step-surface.js'
import {entersStone} from './crossing.js'
import {dist,travelStep} from './movement.js'
import {ease,LIMIT,broker,survey} from './sector.js'
import {xp} from './orders.js'
const {sin,cos,min,max,hypot,abs,PI}=Math

export function fieldWalk(relative,forward,right,slow=false){
 const lateral=abs(forward*sin(relative)+right*cos(relative))
 return (slow?1.32:3.68*.71)/(1+.45*lateral)
}

// Input remains camera-relative, but the overhead actor eases momentum
// before resolving each ordinary collision step. Integrating the velocity
// over the timestep keeps starts, corners and releases consistent with
// simulation subdivisions. A release brakes hard: no prolonged skid.
export function overheadTravel(state,forward,right,pace,dt){
 const f=forward*pace,r=right*pace
 const requested=hypot(f,r),old=hypot(state.forward,state.right)
 const reversing=old>0&&requested>0&&(f*state.forward+r*state.right)<-.05*old*requested
 const rate=requested<.001?48:reversing?32:20
 const h=max(0,dt)*rate,remain=Math.exp(-h),mean=h>1e-6?-Math.expm1(-h)/h:1
 const x=r+(state.right-r)*mean,z=f+(state.forward-f)*mean
 state.right=r+(state.right-r)*remain
 state.forward=f+(state.forward-f)*remain
 if(!requested&&hypot(state.right,state.forward)<.015)state.right=state.forward=0
 const speed=max(.000001,pace,hypot(x,z))
 return {forward:z/speed,right:x/speed,pace:speed}
}

export function createMovement({
  runtime,sound,ui,lab,inertia,land,stands,phys,world,populate
}){
 const current={x:0,z:0}
 const strideStep={x:0,z:0,speed:0}
 const isoMotion={forward:0,right:0}
 let isoPlayer,isoVersion,isoX=0,isoZ=0,lastPlayer,lastOverhead=false,bridging=false
 function move(dt,input){
  const p=runtime.p
  let {forward,right,aim,crouch,run,fire:attack}=input
  const motion=p.inMessel?(p.rim?runtime.pit.rim:runtime.pitPhys):phys.player,depth=p.inMessel?0:water(p.x,p.z),swimming=depth>1.28
  const duck=!!(crouch||p.crouch)
  const dip=duck&&swimming?.72*ease(1.28,1.65,depth):0
  p.dip=p.inMessel?0:(p.dip||0)+(dip-(p.dip||0))*(1-Math.exp(-dt*8))
  crouch=duck&&depth<.78
  let mag=hypot(forward,right)
  if(mag>1){forward/=mag;right/=mag;mag=1}
  if(p.st>23)p.drained=false
  const ads=!!(aim&&!p.tool&&!p.consume&&p.gun&&p.gun!=='knife'&&!p.blade&&!p.reload)
  const sprint=mag>.1&&!crouch&&!swimming&&run&&!p.consume&&!p.opticZoom&&!ads&&!p.blade&&!(aim&&p.gun==='knife'&&p.gear.knife==='zweihander')&&!attack&&!p.drained&&!p.reload
  p.stance+=(Number(crouch)-p.stance)*min(1,dt*12)
  p.walk+=(mag-p.walk)*min(1,dt*10)
  // Preserve the original 60 Hz aim response across subdivisions.
  p.sprint+=(Number(sprint)-p.sprint)*(1-Math.pow(.85,60*dt))
  p.ads+=(Number(ads)-p.ads)*(1-Math.pow(.7,60*dt))
  p.rest-=dt
  if(sprint){p.st=max(0,p.st-(17+(p.thirst<20?8:0)+(p.sleep<20?9:0))*dt);p.rest=1.2;if(!p.st)p.drained=true}
  else if(p.rest<=0)p.st=min(p.maxSt,p.st+(p.sleep<20?10:21)*(p.hunger<20?.6:1)*dt*(p.inMessel?1:1+p.climate.effects.regen*.01))
  let platform=p.inMessel?(p.rim?runtime.pit.depth:0):stands.floor(p)
  const takeoff=input.jump&&p.y===platform&&p.st>12&&!crouch&&!swimming
  if(takeoff){p.vy=4.55;p.st-=12;p.rest=.81}
  input.jump=false
  p.vy-=13*dt
  // Capture one airborne impact before the vertical solver zeroes velocity.
  // Following the stair support each frame must not generate landings.
  const landing=p.y>platform&&p.y+dt*p.vy<=platform&&p.vy< -1.5?min(1,-p.vy/8):0
  p.y=max(platform,p.y+dt*p.vy)
  if(p.y===platform)p.vy=0
  // Preserve the shared sprint and NPC foot locks. Shorter lateral steps
  // need a lower speed to keep the same cadence on a full strafe.
  const overhead=runtime.iso?.active
  const walking=overhead&&!swimming&&!sprint&&!ads&&!crouch
  const slow=!!(input.slow??runtime.iso?.slow)
  const pace=walking?fieldWalk(p.yaw-runtime.iso.bearing,forward,right,slow):slow&&!swimming?1.32:3.68
  const targetPace=crouch?1.94:ads?(slow?1.32:2.28):sprint?6.24*p.speed:pace
  // Ordinarily first person remains immediate and overhead eases each
  // step. A deliberate view exchange carries the outgoing velocity into
  // the destination and settles pace without a stationary frame.
  const sameActor=lastPlayer===p&&!p.skin&&hypot(p.x-isoX,p.z-isoZ)<=2
  const handoff=!!input.viewTransition&&sameActor&&lastOverhead!==!!overhead
  if(handoff)bridging=true
  else if(!sameActor||(!input.viewTransition&&!overhead)){
   bridging=false;isoMotion.forward=isoMotion.right=0
  }else if(overhead&&!bridging&&(isoPlayer!==p||isoVersion!==runtime.iso?.motionVersion)){
   isoMotion.forward=isoMotion.right=0
  }
  isoPlayer=overhead?p:null
  isoVersion=runtime.iso?.motionVersion
  lastPlayer=p;lastOverhead=!!overhead
  let movePace=targetPace
  if(overhead||bridging){
   const eased=overheadTravel(isoMotion,forward,right,targetPace,dt)
   forward=eased.forward;right=eased.right;movePace=eased.pace
  }else{
   isoMotion.forward=forward*targetPace;isoMotion.right=right*targetPace
  }
  if(!input.viewTransition)bridging=false
  const distance=lab.state.pace*movePace*dt
  const {x:dx,z:dz,speed}=travelStep(p,land,forward,right,distance,sprint,strideStep,runtime.iso?.active?runtime.iso.bearing:p.yaw)
  const beforeX=p.x,beforeZ=p.z
  if((!p.inMessel||!p.rim)&&entersStone(p,dx,dz)){runtime.steppedIn=true;return}
  const drift=swimming&&!platform&&p.y===0?swimDrift(p,depth,dt,current):null
  motion.move(p,dx,dz,.315,p.y,1.77-.56*p.stance,drift,!!overhead&&!p.inMessel&&!platform&&p.y===0&&!swimming)
  isoX=p.x;isoZ=p.z
  // Follow the supporting surface on descent, preserving jumps and ledge falls.
  if(!p.inMessel&&p.y===platform&&p.vy===0){
   const next=stands.floor(p)
   if(abs(next-platform)<=.221)p.y=platform=next
  }
  // Use resolved travel for camera, hands and footsteps. Leave p.walk
  // available to the existing effort, accuracy and interaction checks.
  const travel=p.y!==platform?0:drift
   ?min(mag*speed,hypot(p.x-beforeX-drift.x,p.z-beforeZ-drift.z))
   :hypot(p.x-beforeX,p.z-beforeZ)
  p.gait+=(min(1,travel/max(.000001,speed))-p.gait)*(1-Math.pow(5/6,dt*60))
  if(!p.inMessel&&!platform&&p.y===0&&depth<.016&&travel>0)
   land.footfall(p,runtime.t,travel,sprint,crouch)
  const interval=swimming?7.9:crouch?2.4:PI
  p.stride+=travel*(sprint?1.74:2.16)
  const contact=landing||travel>0&&p.stride>=runtime.lastStep+interval
  if(contact){
   // The impact replaces a coincident step. Resolve at the final contact,
   // including the first dry step out of water and quiet crouched movement.
   runtime.lastStep=landing?p.stride:p.stride-((p.stride-runtime.lastStep)%interval)
   const wet=p.inMessel||platform?0:water(p.x,p.z)
   const surface=stepSurface(land,p.x,p.z,p.climate,platform,p.inMessel,wet,true)
   sound.step(sprint,wet,crouch,wet>1.28,surface,landing)
  }
  // Sweep a small head volume out to either shoulder. Recheck after each
  // movement step so turning or strafing into a wall can't carry the eye through.
  const requested=sprint||swimming||p.y>0||overhead&&(p.consume||p.skin)?0:(input.lean||0)
  let lean=p.lean+(requested-p.lean)*(1-Math.exp(-dt*15))
  if(abs(lean)<.002)lean=0
  for(let i=1;i<=10&&lean;i++){
   const h=lean*i*.047
   if(motion.blocked(p.x+cos(p.yaw)*h,p.z-sin(p.yaw)*h,.14,p.y+1.45-.59*p.stance,.35)){
    lean*=.1*(i-1);break
   }
  }
  p.lean=lean
  // Both views share the same resolved, collision-limited character lean.
  // Overhead presentation can follow it without moving the planted feet.
  if(overhead)p.isoLean=lean
  if(p.inMessel)return
  inertia.travel(p.yaw,travel?p.x-beforeX:0,travel?p.z-beforeZ:0,speed,crouch,ads,lean,takeoff,landing,contact,sprint)
  const room=land.indoors(p.x,p.z)
  p.near=dist(p,broker)<3.34&&phys.clear(p,broker)
  const known=p.known.size
  survey(p,land)
  if(p.known.size>known){
   const n=p.known.size-known
   xp(p,n*9,ui,sound);ui.notify('Map updated   /   +'+(n*9)+' XP')
  }
  if(runtime.t>=runtime.refresh){runtime.refresh=runtime.t+.42;world.events(p);populate()}
  runtime.indoor=room
  if(abs(p.x)>LIMIT-3||abs(p.z)>LIMIT-3){if(!p.edge)ui.notify('You’ve reached the edge of the surveyed area.');p.edge=true}else p.edge=false
 }
 return {move}
}
