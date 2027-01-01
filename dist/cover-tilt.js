import {swordKg} from './sword-timing.js'
// The clearance probe is built from the *unraised* fitted bore. Probing the
// animated muzzle would make the gun clear the wall and drop every other tick.
import {Ray,Vector3,Euler} from './lib/three.module.min.js'
import {converge,hipZero,carryFor,viewFov,ironDepth} from './viewmodel.js'
import {worldSocket} from './weapon-hud.js'
import {base} from './rig.js'
import {guns} from './arsenal.js'

const {min,max,exp,acos}=Math
function smooth(x){
 x=min(1,max(0,x))
 return x*x*(3-2*x)
}
export function coverTilt(cam,eye,weapon,phys,sound,free){
 const ray=new Ray(),heel=new Vector3(),tip=new Vector3(),right=new Vector3()
 const targetPoint=new Vector3(0,0,-hipZero),rotation=new Euler(0,0,0,'YXZ')
 let active,velocity=0,release=0,latched=false,quiet=0
 const state={free,kg:1.6,proximity:0,lift:0,side:0,sideGoal:0,blocked:false,manual:false,reset,update,ready}
 function reset(){
  state.kg=1.6;state.proximity=0
  active=null;velocity=release=quiet=state.side=state.lift=0
  state.blocked=state.manual=latched=false
 }
 function ready(notify){
  if(state.blocked||state.manual||state.lift>.12){
   if(quiet<=0&&state.blocked){quiet=.8;notify?.('Muzzle blocked')}
   return false
  }
  return true
 }
 // The camera has already incorporated the current crouch, pitch and lean.
 // Sweep to the receiver first, so a thin wall inside it cannot be skipped.
 function probe(id,profile,ads){
  // A new rifle may be probed while the outgoing knife is still visible.
  // Project for the incoming item without changing the displayed item's lens.
  const fov=viewFov(id)
  const focal=eye.fov===fov?eye.projectionMatrix.elements[5]:eye.zoom/Math.tan(fov*Math.PI/360)
  const {position:P,rotation:R}=carryFor(id),hip=1-ads
  const z=profile.lens&&profile.relief!=null?-profile.relief:ironDepth(id)
  heel.set(P.x*hip,P.y+(-profile.H-P.y)*ads**3,P.z*hip+z*ads)
  rotation.set(R.x*hip,R.y*hip,R.z*hip)
  converge(rotation,heel,targetPoint,ads)
  tip.set(0,profile.bore||0,profile.tip).applyEuler(rotation).add(heel)
  if(free&&(free.x||free.y)){heel.applyQuaternion(free.rig);tip.applyQuaternion(free.rig)}
  worldSocket(cam,eye,heel,focal).multiplyScalar(.01).applyQuaternion(cam.quaternion)
  worldSocket(cam,eye,tip,focal).multiplyScalar(.01).applyQuaternion(cam.quaternion)
  ray.origin.copy(cam.position)
  ray.direction.copy(heel).normalize()
  const stock=heel.length()
  const rearHit=phys.trace(ray,stock)
  state.sideGoal=0
  if(rearHit<stock-.001){state.blocked=true;return 1}
  ray.origin.add(heel)
  tip.sub(heel)
  const length=tip.length(),margin=.065
  ray.direction.copy(tip).normalize()
  const hit=phys.trace(ray,length+margin)
  const gap=hit-length
  state.blocked=gap<0
  // Side grazes move the barrel away from a jamb. Centre contact always
  // takes priority. No lateral probe may veto a clear shot down the bore.
  let pressure=0
  if(gap<margin-.0001){
   const angle=acos(max(0,min(1,(hit-.035)/length)))
   pressure=gap>=0?.06*smooth((margin-gap)/margin):.06+(angle/1.48-.06)*smooth(-gap/.043)
  }
  if(!state.blocked){
   right.set(1,0,0).applyQuaternion(cam.quaternion)
   const reach=length+margin
   ray.direction.copy(tip).addScaledVector(right,.052).normalize()
   const r=phys.trace(ray,reach)
   ray.direction.copy(tip).addScaledVector(right,-.052).normalize()
   const l=phys.trace(ray,reach)
   state.sideGoal=smooth((reach-l)/.06)-smooth((reach-r)/.06)
  }
  return min(1,pressure)
 }
 function update(dt,p,input){
  const held=p.gear[p.gun],id=base(held),g=guns[id]
  if(!g||g.ammo==='arrows'||p.blade||p.consume||p.skin||p.tool||p.opening||p.scene||p.inMessel||p.fall){
   reset()
   if(held==='zweihander')state.kg=swordKg
   return
  }
  if(active!==held){reset();active=held}
  quiet=max(0,quiet-dt)
  const profile=weapon.profile(id,p.mounts?.[held])
  const ads=p.ads||0
  const pressure=probe(id,profile,ads)
  // Yield visual inertia inside the 65 mm margin, even before the lift
  // spring has caught up or when aiming suppresses the lift itself.
  state.proximity=max(pressure/.06,Math.abs(state.sideGoal))
  const aiming=input.aim||ads>.02
  state.manual=!!(input.highReady&&!input.aim&&!p.reload)
  const target=aiming||p.reload?0:state.manual?1:pressure
  // Brief release hysteresis bridges seams between adjacent wall pieces.
  if(target>=state.lift&&target>.12)release=.046
  else release=max(0,release-dt)
  const goal=release&&target<state.lift&&!aiming&&!p.reload&&!input.fire&&!input.tap?state.lift:target
  const mass=g.weightKg??(g.slot==='pm'?.92:1.95-.026*profile.tip)
  state.kg=mass
  const speed=(goal>state.lift?47:37)/Math.sqrt(.65+.29*mass)
  // Analytic critically damped spring. The same elapsed time produces
  // the same response at high refresh and on a subdivided slow frame.
  const decay=exp(-speed*dt),error=state.lift-goal,k=velocity+speed*error
  state.lift=min(1,max(0,goal+(error+k*dt)*decay))
  velocity=(velocity-speed*k*dt)*decay
  state.side+=((aiming||p.reload?0:state.sideGoal)-state.side)*(1-exp(-27*dt))
  if(ads>=.62||p.reload&&p.reloadTime-p.reload>.1)state.lift=state.side=velocity=0
  if(!goal&&state.lift<.0002)state.lift=velocity=0
  if(Math.abs(state.side)<.0002)state.side=0
  if(!latched&&state.lift>.24){latched=true;sound?.cue?.('coverShift',.04,g.slot==='pm'?1.17:.96)}
  if(latched&&state.lift<.06){
   latched=false
   if(!p.reload&&!aiming)sound?.cue?.('coverShift',.025,.83)
  }
 }
 return state
}

// Transform the receiver before the grip and shoulder solvers. Preserve
// optic alignment, the original magazine path and all camera transforms.
export function applyCover(base,c,pm,ads,reload,lower,swim,narrow=0){
 if(!c||!(c.lift||c.side))return
 const blend=(1-smooth(ads/.62))*(1-smooth(reload/.04))*(1-lower)*(1-swim)
 if(!blend)return
 const lift=c.lift*blend,side=c.side*blend
 base.position.z+=lift*(pm?14.5:10)
 base.position.y-=lift*(pm?3.8:4.5)
 base.position.x+=lift*(pm?2.6:5.2-10*narrow)+side*2.7
 base.rotation.x+=lift*(pm?1.26:1.46)
 base.rotation.y-=lift*(pm?.15:.22)+side*(pm?.12:.056)
 base.rotation.z-=lift*(pm?.19:.32)+side*.08
}
