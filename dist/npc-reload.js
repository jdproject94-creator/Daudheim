// Sample the torso, gaze and elbow intent on the same clock as the
// magazine and action. No spring history to discard on a seek or LOD swap.
import {guns,stkTactical} from './arsenal.js'
import {kbpTactical,windowAt} from './kbp-cycle.js'
import {talonTime} from './talon-cycle.js'

export function reloadMotion(out,m,id,u){
 if(!(u>0&&u<1)||m.playerBody||m.mounted||m.tapeHand||m.transit||m.death)return null
 const partial=m.partialReload,pistol=id==='pm',talon=id==='val'
 if(!pistol&&!talon&&id!=='stk47')return null
 const t=talon?talonTime(u,!partial):u*(partial?(pistol?kbpTactical:stkTactical):guns[id].reload)
 const work=windowAt(u,0,.14,.84,1)
 const reach=pistol?windowAt(t,.36,.76,.82,1.21):
  talon?windowAt(t,.86,1.22,1.34,1.73):windowAt(t,.51,.94,1.11,1.54)
 const charge=partial?0:pistol?windowAt(t,1.51,1.8,1.98,2.21):
  talon?windowAt(t,1.79,2.08,2.24,2.59):windowAt(t,1.72,2,2.24,2.53)
 // Look at the well just before insertion, then reacquire the target
 // while the support hand finishes. Avoid staring at the belt.
 const check=pistol?windowAt(t,.67,.96,1.14,1.42):
  talon?windowAt(t,1.17,1.45,1.65,1.94):windowAt(t,.94,1.21,1.46,1.78)
 out.check=check;out.charge=charge;out.work=work;out.reach=reach
 out.duck=m.duck||0
 out.turn=(pistol?.074:.127)*work-.063*reach-.032*charge
 out.dip=(.039*work+.068*reach+.018*check)*(1-.48*out.duck)
 out.bank=-.04*work-.036*reach+.023*charge
 out.look=.063*work+.174*check+.037*reach
 return out
}

// Stock position is in torso space. The existing mechanism samples drive
// seating and release, so changing reload duration also retimes the body.
export function workSpace(gun,height,motion,id,p,rotation,angles,at){
 const {reach,charge,check,duck}=motion
 let x,y,z,pitch,yaw,roll
 if(id==='pm'){
  // Keep the slide near eye level and present the open grip to the hand.
  x=-.081+.028*check-.023*charge
  y=.094-.036*reach+.014*p.tap-.056*charge
  z=.156+.025*reach+.067*charge-.013*p.back
  pitch=-.405+.155*reach+.24*charge-.024*p.tap
  yaw=.192+.127*check-.152*charge
  roll=-.31-.19*check+.235*charge
 }else if(id==='val'){
  // Bring the short fore-end within reach for the lock. Let the muzzle
  // follow the heel of the hand on the release and settle afterwards.
  x=-.172+.025*reach-.014*p.hook
  y=.029-.057*reach+.012*p.tap-.023*p.shock
  z=.08+.041*reach-.025*p.hook-.012*p.rack
  pitch=-.173+.231*reach+.116*p.shock+.068*p.hook
  yaw=.38+.115*reach-.12*charge-.055*p.hook
  roll=-.23-.147*reach+.14*p.hook+.156*charge+.075*p.lock
 }else{
  // Keep the butt in close. Follow the front lip through the rock-in,
  // then roll the left handle out to the glove on an empty exchange.
  x=-.174+.034*reach-.02*charge
  y=.002-.044*reach+.014*p.tap-.014*p.rack-.019*charge
  z=.072+.063*reach-.022*p.rack+.036*charge
  pitch=-.17+.215*reach+.36*p.pitch-.034*p.tap-.042*p.rack
  yaw=.318+.216*reach+.045*check-.121*charge
  roll=-.306-.153*check+.191*charge+.04*p.paddle
 }
 const brace=id==='pm'?p.lift:p.brace
 gun.quaternion.slerp(rotation.setFromEuler(angles.set(pitch,yaw,roll,'YXZ')),brace)
 gun.position.lerp(at.set(x,height+y+.035*duck,z),brace)
}
