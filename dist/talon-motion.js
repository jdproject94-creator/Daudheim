import {presentRifle,braceRifle} from './rifle-posture.js'
import {Vector3,Quaternion,MathUtils} from './lib/three.module.min.js'
import {pullRifle,boltShut} from './rifle-clock.js'
import {palmAxis,palmRoll} from './field-arms.js'
import {talonTime,talonTravel,talonStroke,talonLever} from './talon-cycle.js'

const s=MathUtils.smoothstep
const windowAt=(t,a,b,c,d)=>s(t,a,b)*(1-s(t,c,d))
const contact=new Vector3(),up=new Vector3(1,0,0)
const roll=new Quaternion()
const bell=u=>4*u*(1-u)

// Receiver-local contact targets. Sample absolute time so interrupting,
// speeding up or scrubbing a reload cannot leave an open bolt or loose hand.
export function sampleTalon(base,model,phase,check,time,kick,age,grip,empty=true){
 const {bolt,action,mag,left,trigger}=model,hand=left.hand
 const pose=model.reloadPose,t=talonTime(phase,empty)
 const {magOut,away,grasp,palm,strike,tap,shock}=pose
 let {rack,lock,hook,brace}=pose
 if(check){
  // The opening's bolt check uses the left handle and its own clock.
  brace=presentRifle(base,time)
  hook=windowAt(time,16.79,17.25,17.72,18.26)
  rack=windowAt(time,pullRifle,17.535,17.745,boltShut)
 }
 const settle=windowAt(t,2.30,2.41,2.47,2.65)
 const sway=windowAt(t,.62,1.11,1.44,1.78)
 // Keep the lever, slap and magazine in the lower part of the frame.
 const palmDown=empty?windowAt(t,1.79,2.08,2.22,2.54):0
 braceRifle(base,brace,rack,sway,magOut,tap,shock,settle,palmDown)
 // Cocking lever stays forward on firing. Only the internal carrier cycles.
 const lever=talonLever(pose,lock)
 bolt.rotation.z=lever.angle
 bolt.position.set(lever.dx,lever.dy,talonStroke*rack)
 action.position.z=talonStroke*Math.max(rack,check?0:talonTravel(age))
 trigger.userData.press(kick)
 // The lower arc takes the spent magazine below the edge of the frame.
 // Approach from further left on insertion, then square up before seating.
 const returnArc=s(t,1.18,1.38)*bell(magOut)
 mag.rotation.set(-.094*magOut,.105*away,.039*magOut-.122*away)
 mag.position.set(-1.94*magOut-4.2*away-1.08*returnArc,-16.35*magOut-24*away,
   -.7*magOut+17*away-1.06*returnArc)
 const rest=Math.max(0,1-grasp-hook-palm),post=grip?rest:0
 hand.userData.grasp(grasp,hook,palm,post)
 hand.position.set(0,post*(grip==='rake'?-6.34:-8.6),-26.3*rest)
 hand.quaternion.setFromAxisAngle(up,grip==='rake'?-.8*post:0)
 if(grasp){
  contact.set(0,-11.62,-13.84).applyQuaternion(mag.quaternion).add(mag.position)
  hand.position.addScaledVector(contact,grasp)
  hand.quaternion.slerp(mag.quaternion,grasp)
 }
 if(hook){
  // Stay on the locked handle while the carrier runs home on inspection.
  const follow=check?windowAt(time,pullRifle,17.535,17.94,18.26):rack
  contact.set(-4,3.2,-29.7+talonStroke*follow).applyQuaternion(bolt.quaternion)
  contact.x+=lever.dx;contact.y+=lever.dy
  hand.position.addScaledVector(contact,hook)
  hand.quaternion.premultiply(roll.identity().slerp(bolt.quaternion,hook))
 }
 if(palm){
  // The padded palm meets the lever halfway through the downswing. Bias
  // the follow-through outward so the fingers clear the returning handle.
  const peel=s(strike,.50,1)
  hand.position.addScaledVector(contact.set(-5.99-5.98*peel-7.33*(1-s(strike,0,.53)),
   10.71-1.55*(1-s(strike,0,.48))-10.98*strike-6.45*peel,-25.19-.58*strike+2.1*peel),palm)
  hand.rotation.set((.78-.33*strike)*palm-(grip==='rake'?.8*post:0),-.52*palm,(1.42-.19*strike-.29*peel)*palm,'YXZ')
  hand.quaternion.multiply(roll.setFromAxisAngle(palmAxis,(1.24-.48*strike-.24*peel)*palm))
  // Blend the pose in its unrolled frame and turn the wrist as one rigid
  // joint. Interpolating opposing cross-sections would flatten the palm.
  contact.copy(left.socket).applyQuaternion(hand.quaternion)
  hand.quaternion.multiply(roll.setFromAxisAngle(palmAxis,palmRoll*palm))
  // Show the open hand before the downswing. Roll about the wrist, then
  // recover the original pad contact by the time the palm reaches the lever.
  hand.quaternion.premultiply(roll.setFromAxisAngle(up,.73*palm*(1-s(strike,0,.53))))
  hand.position.add(contact)
  hand.position.sub(contact.copy(left.socket).applyQuaternion(hand.quaternion))
 }
 const clear=bell(grasp)+bell(rest)
 hand.position.x-=clear*4.15-5.6*bell(rest)*rest*strike
 // Withdraw below the well before opening the palm for the slap.
 hand.position.y-=3.65*s(palm,0,.14)*(1-s(palm,.14,.43))
 // Uncurl below the ribs. Full poses stay on their keyed sockets.
 const peel=s(rest,.43,.78)*(1-s(rest,.84,1))
 if(!grip)hand.position.y-=5.2*peel
 hand.position.y-=bell(rest)*(1.43+4.4*strike+7.45*strike*rest*rest)+bell(grasp)*1.6
}
