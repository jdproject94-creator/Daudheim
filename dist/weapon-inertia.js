import {commit} from './sword-timing.js'
import {inertiaMode,inertiaPresets} from './inertia-presets.js'
import {Group,Vector3,Euler,Quaternion} from './lib/three.module.min.js'
import {aimWalk} from './aim-walk.js'
import {contacts} from './weapon-contacts.js'


const {min,max,exp,sin,cos,tanh,abs,PI}=Math
function smooth(x){
 x=min(1,max(0,x))
 return x*x*(3-2*x)
}
function sample(keys,t){
 if(t>=keys[keys.length-1][0])return 0
 let i=1
 while(keys[i][0]<t)i++
 const x=keys[i-1][0],a=keys[i-1][1],b=keys[i][1],k=(t-x)/(keys[i][0]-x)
 const u=(b-keys[max(0,i-2)][1])*.5,v=(keys[min(keys.length-1,i+1)][1]-a)*.5
 return a+(b-a)*k*k*(3-2*k)+k*(1-k)*(u*(1-k)-v*k)
}
class Spring{
 constructor(){this.reset()}
 reset(){this.x=this.v=this.fast=this.slow=0}
 follow(goal,h,hz,d=.81){
  const w=hz*2*PI
  this.v+=((goal-this.x)*w*w-2*d*w*this.v)*h
  this.x+=this.v*h
 }
 travel(target,h,mass){
  this.fast+=(target-this.fast)*(1-exp(-h/(.038*mass)))
  this.slow+=(target-this.slow)*(1-exp(-h/(.195*mass)))
  this.follow(this.fast-this.slow,h,3.45/mass)
 }
}

// Parent the complete viewmodel, including both arms. All internal IK, grip and
// sight calculations remain in their original centimetre coordinate system.
export function weaponInertia(root,cfg={}){
 let preset=inertiaPresets[inertiaMode(cfg.inertia)]
 const inverseAim=new Quaternion()
 const swing=new Quaternion(),partial=new Quaternion()
 const swingAngles=new Euler(0,0,0,'YXZ')
 let aimOffset
 const mount=new Group(),pivot=new Vector3(0,-.175,-.085)
 mount.name='Weapon inertia'
 root.parent.add(mount)
 mount.add(root)
 const fore=new Spring(),side=new Spring(),pan=new Spring(),nod=new Spring()
 const bank=new Spring(),pitch=new Spring()
 const shoulder=new Spring(),exchange=new Spring(),cant=new Spring()
 const lateral=new Spring()
 const sight={depth:0,roll:0}
 let actionGain=0,held=null,gait,stride,stance,walkFrame
 function clearAction(){
  shoulder.reset();exchange.reset();cant.reset()
  sight.depth=sight.roll=0
  held=null;actionGain=0
 }
 const pos=new Vector3(),angles=new Euler()
 // A repeat replaces the previous contact of its kind. This bounds the response
 // when the player rapidly taps aim, crouch or lean.
 const tracks=Object.values(contacts).map(keys=>({keys,time:Infinity,gain:0,sign:1}))
 let turn,up,forward,right,age,low,foot,duck,aim,lean,mass,free
 let headY,headZ,tilt,roll
 function reset(){
  clearAction();swing.identity()
  lateral.reset();walkFrame=gait=stride=stance=0
  fore.reset();side.reset();pan.reset();nod.reset();bank.reset();pitch.reset()
  for(const track of tracks)track.time=Infinity
  headY=headZ=tilt=roll=turn=up=forward=right=age=low=lean=0
  foot=free=mass=1
  duck=aim=false
  mount.position.set(0,0,0);mount.quaternion.identity()
 }
 function cue(keys,gain=1,sign=1){
  for(const track of tracks)if(track.keys===keys){
   track.time=0;track.gain=gain;track.sign=sign
   return
  }
 }
 function look(yaw,pitch,dt){
  turn=dt>0?tanh(.4*yaw/dt):0
  up=dt>0?tanh(.44*pitch/dt):0
 }
 function travel(yaw,dx,dz,distance,crouch,ads,resolvedLean,jump,landing,step,sprint){
  const norm=max(.000001,distance,Math.hypot(dx,dz)),s=sin(yaw),c=cos(yaw)
  forward=-(s*dx+c*dz)/norm
  right=(c*dx-s*dz)/norm
  if(jump)cue(contacts.jump)
  if(landing)cue(contacts.landing1,min(1.3,landing/.55))
  else if(step){
   cue(sprint?contacts.sprint:contacts.move,sprint?.84:.58,foot)
   foot=-foot
  }
  if(duck!==crouch){duck=crouch;cue(duck?contacts.crouch:contacts.stand)}
  if(aim!==ads){aim=ads;cue(contacts.zoom,aim?.47:.42,aim?1:-1)}
  const next=abs(resolvedLean)<.05?0:Math.sign(resolvedLean)
  if(next!==lean){cue(contacts.lean_right,next?.47:.36,next?-next:lean);lean=next}
 }
 function advance(dt,kg){
  preset=inertiaPresets[inertiaMode(cfg.inertia)]
  mass=preset.response*(.60+.40*Math.sqrt(kg/3.8))
  const n=max(1,Math.ceil(dt*120)),h=dt/n
  for(let i=0;i<n;i++){
   fore.travel(forward,h,mass);side.travel(right,h,mass)
   pan.follow(turn,h,2.65/mass,.78);nod.follow(up,h,3/mass)
   lateral.follow(right,h,2.7/mass,.95)
   bank.follow(-.016*right+.011*pan.x,h,2.2)
   pitch.follow(forward,h,2.4)
   age=forward>.2?age+h:0
   low+=(smooth((age-.6)/.95)-low)*(1-exp(-h/.48))
  }
  // Only the turn springs follow a live cut. Keep step, gait and
  // breathing out of the damage direction. No persistent aim offset.
  const gain=.48*preset.hands*mass
  swing.setFromEuler(swingAngles.set(-.046*nod.x*gain,-.071*pan.x*gain,.04*pan.x*gain))
  for(const track of tracks)track.time+=dt
 }
 function pose(p,cover,dt,knifeTail){
  aimOffset=cover?.free
  if(p.scene||p.fall||p.inMessel||p.opening||p.tool||p.consume||p.skin||!p.gun||p.afloat>=.5){
   reset();return 1
  }
  gait=p.gait||0;stride=p.stride||0;stance=p.stance||0
  // Advance only on resolved ground motion. Blend down in place on a stop.
  walkFrame=(walkFrame+30*dt*min(1,Math.hypot(forward,right))*(1-.25*stance))%28
  // Give priority to physical clearance and authored action contacts.
  const sword=p.blade?.sword
  if(cover.blocked||p.blade&&!sword||knifeTail)free=0
  else free+=(1-free)*(1-exp(-dt/.09))
  const room=1-smooth(max(cover.proximity||0,cover.lift/.12,abs(cover.side)/.22,(p.afloat||0)*2))
  actionGain=cover.blocked||p.blade||knifeTail?0:room*preset.hands*mass
  const phase=p.reload&&p.reloadTime?1-p.reload/p.reloadTime:0
  const working=p.reload?(p.reloadTime?smooth(phase/.1)*smooth((1-phase)/.15):1):0
  // Blend from carry to the cut during the gather. The thrust is
  // centred, so fade out turn lag as it branches away from the cuts.
  const carry=sword?1-smooth(p.blade.phase/commit)+smooth((p.blade.phase-.87)/.13):1
  const blend=carry*free*room*(1-working)*(1-smooth(((p.ads||0)-.02)/.9))*(1-smooth((p.bowDraw||0)*4))
  const lock=preset.camera*blend,body=preset.hands*blend*mass*(1+p.sprint*.37)
  let y=0,x=0,z=0
  for(const track of tracks){
   const {keys,time,gain,sign}=track
   if(time>=keys[0][keys[0].length-1][0])continue
   y+=sample(keys[0],time)*gain
   x+=sample(keys[1],time)*gain
   z+=sample(keys[2],time)*gain*sign
  }
  headY=(.67*y-.014*pitch.x)*lock
  headZ=-.023*pitch.x*lock
  tilt=-.57*x*lock
  roll=(z*.63+bank.x)*lock
  const push=fore.x,drag=side.x
  mount.rotation.set((-.063*push-.046*nod.x-.039*low+.96*x)*body,
   (-.071*pan.x+.056*drag)*body,(.082*pan.x+.085*drag-.021*push+.8*z)*body,'YXZ')
  mount.position.copy(pivot).applyQuaternion(mount.quaternion).negate().add(pivot)
  mount.position.x+=(-.033*drag+.014*pan.x+.006*p.lean)*body
  mount.position.y+=(-.010*push-.011*nod.x-.005*low-.34*y)*body
  mount.position.z+=(.043*push-.008*nod.x)*body
  if(sword){
   const thrust=p.blade.heavy?smooth((p.blade.phase-commit)/.13):0
   mount.quaternion.multiply(partial.identity().slerp(swing,(1-carry)*(1-thrust)))
  }
  return 1-.18*blend
 }
 // Read the authored magazine and receiver after IK. Apply the response to
 // their common parent, keeping both wrists and every contact frame intact.
 function handling(gun,dt,ads,phase,optic,time){
  const mag=gun.magazine
  if(!actionGain||!mag||(!phase&&(!ads||optic))){clearAction();return}
  if(held!==mag){
   sight.depth=sight.roll=0
   held=mag;exchange.reset();cant.reset();shoulder.reset()
  }
  const n=max(1,Math.ceil(dt*120)),h=dt/n
  if(phase){
   // Outgoing weight, insertion and the turn back to carry follow the
   // actual clip, including partial reloads and handling speed modifiers.
   // A hard clamp cut the reaction velocity twice per exchange as
   // the magazine crossed the old 18 cm threshold.
   const out=tanh(-mag.position.y/18)
   const tilt=tanh(-gun.receiver.rotation.z*2)
   for(let i=0;i<n;i++){
    exchange.follow(out,h,3.6/mass,.72)
    cant.follow(tilt,h,3/mass,.74)
   }
   const gain=actionGain*smooth(phase/.1)*smooth((1-phase)/.15)
   const pull=out-exchange.x,turn=tilt-cant.x
   // The moving shoulder continues to carry the receiver through the
   // exchange. Gate the lag, never the mesh or its contact timings.
   const sway=gait*sin(stride-.32*mass),step=gait*cos(2*stride-.42*mass)
   const drag=tanh(side.x),push=tanh(fore.x)
   mount.position.x+=gain*(.007*turn+.003*pull+.011*sway-.021*drag+.008*pan.x)
   mount.position.y+=gain*(.006*step-.009*push-.005*nod.x)
   mount.position.z+=gain*(.018*push+.004*step)
   mount.rotation.y+=gain*(.013*sway+.03*drag-.026*pan.x)
   mount.rotation.x+=gain*(.009*step-.025*push-.022*nod.x)
   mount.rotation.z+=gain*(.022*sway+.053*drag-.014*lateral.x+.03*pan.x)
   mount.position.y+=gain*(.006*pull-.004*exchange.x)
   mount.position.z+=gain*(.012*turn-.008*pull)
   mount.rotation.x+=gain*(.027*pull-.013*exchange.x)
   mount.rotation.z+=gain*(.048*turn+.018*pull)
   shoulder.reset();sight.depth=sight.roll=0
  }else{
   // Axial travel and roll follow the actual sight line during tracking.
   for(let i=0;i<n;i++)shoulder.follow(ads,h,3.85/mass,.69)
   const gain=actionGain*ads,lag=ads-shoulder.x
   mount.position.z+=gain*(.014*lag-.0006*fore.x)
   mount.rotation.z+=gain*(-.03*lag+.002*pan.x+.0015*side.x+.0008*sin(1.47*time))
   aimWalk(mount,sight,dt,walkFrame,gain*gait*(.7-.2*stance),gain*lateral.x)
   if(aimOffset&&(aimOffset.x||aimOffset.y)){
    const q=ads>.9999?gun.receiver.quaternion:aimOffset.rig
    mount.position.applyQuaternion(q)
    mount.quaternion.premultiply(q).multiply(inverseAim.copy(q).invert())
   }
   exchange.reset();cant.reset()
  }
 }
 function applyView(cam){
  pos.copy(cam.position);angles.copy(cam.rotation)
  cam.position.x+=sin(angles.y)*headZ
  cam.position.z+=cos(angles.y)*headZ
  cam.position.y+=headY
  cam.rotation.set(angles.x+tilt,angles.y,angles.z+roll,'YXZ')
  cam.updateMatrixWorld()
 }
 function restoreView(cam){
  cam.position.copy(pos);cam.rotation.copy(angles);cam.updateMatrixWorld()
 }
 reset()
 return {mount,swing,reset,look,travel,advance,pose,handling,applyView,restoreView}
}
