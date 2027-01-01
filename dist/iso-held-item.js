// Cosmetic equipment for the overhead operative. The original authored
// meshes and action clock are reused without touching inventory or outcomes.
// Keep the full-body patrol gait, and fit the shared mitts as one last pose.
import * as T from './lib/three.module.min.js'
import {compoundBow} from './bow-model.js'
import {zweihander} from './zweihander.js'
import {rest,block,cuts,thrust,sample} from './sword-path.js'
import {contact} from './sword-timing.js'
import {fitGripPair,solveArm} from './limb-ik.js'
import {orientCuff} from './carry.js'
import {poseGlove} from './gloves.js'

const V=(...a)=>new T.Vector3(...a)
const Q=()=>new T.Quaternion()
const {clamp,smoothstep}=T.MathUtils
const axis=V(0,1,0),flip=Q().setFromAxisAngle(axis,Math.PI)
const rad=Math.PI/180

// Only a dedicated overhead body uses these attachments. The normal field
// issue receiver and first-person pose are never edited.
export function isoHeldItem(body,kind){
 const torso=body.root.getObjectByName('torso')
 const carrier=torso.getObjectByName('weapon')
 const prop=new T.Group()
 prop.name=kind==='bow'?'Overhead • Compound Bow':'Overhead • Zweihänder'
 torso.add(prop)
 prop.scale.setScalar(.01)
 const bow=kind==='bow'?compoundBow(prop):null
 if(!bow)prop.add(zweihander())
 const mats=new Map()
 // World-view shader hooks should not change the first-person materials.
 prop.traverse(o=>{
  if(!o.isMesh)return
  const source=o.material
  if(!mats.has(source))mats.set(source,source.clone())
  o.material=mats.get(source);o.userData.playerReadability=true
  o.castShadow=true;o.receiveShadow=true
 })
 const arms=[-1,1].map(side=>{
  const hand=carrier.getObjectByName('hand'+side)
  return {side,hand,arm:torso.getObjectByName('arm'+side),fore:torso.getObjectByName('fore'+side),
   wrist:V(...hand.userData.wrist),palm:side<0?V(-.100,-.104,.273):V(-.077,-.036,.535),
   at:V(),target:V(),turn:Q(),pole:V(side*.66,-1,.14)}
 })
 const correction=V(),point=V(),order=new T.Euler(),roll=Q(),keys=[],palm=V(),rear=V()
 const resting=Q().setFromEuler(new T.Euler(.12,Math.PI,-.48,'YXZ'))
 const raised=Q().setFromEuler(new T.Euler(-.08,Math.PI,.06,'YXZ'))
 function propPoint(out,x,y,z){
  return out.set(x,y,z).multiplyScalar(.01).applyQuaternion(prop.quaternion).add(prop.position)
 }
 function wristTargets(){
  for(const a of arms){
   a.target.copy(a.wrist).sub(a.palm).applyQuaternion(a.turn).add(a.at)
  }
 }
 function poseHands(){
  wristTargets()
  fitGripPair(arms[0].arm.position,arms[0].target,arms[1].arm.position,arms[1].target,correction)
  prop.position.add(correction)
  for(const a of arms){
   a.target.add(correction)
   const solution=solveArm(a.arm,a.fore,a.target,a.pole)
   a.hand.quaternion.copy(a.turn)
   a.hand.position.copy(a.target).sub(point.copy(a.wrist).applyQuaternion(a.turn))
   orientCuff(solution,carrier,a.hand,a.arm,a.fore,a.side)
   poseGlove(a.hand)
  }
 }
 function poseBow(p,m,t,id){
  const draw=clamp(p.bowDraw||0,0,1)
  const active=clamp(Math.max(p.ads||0,draw*1.7),0,1)
  const sway=Math.sin(m.stride)*m.walk*(1-active)
  prop.position.set(.15+.02*sway,.205+.14*active,.30+.22*active)
  prop.quaternion.copy(resting).slerp(raised,active)
  prop.quaternion.multiply(roll.setFromEuler(order.set(.055*sway+.008*Math.sin(t*2),0,-.045*sway)))
  bow.tension(draw);bow.shaft.visible=!!p.mag?.[id]&&!p.reload
  // Visual sockets stay on the already-authored asset; the nock is only used
  // for the shared draw animation. At rest the opposite glove rides nearby.
  propPoint(arms[1].at,0,0,0)
  propPoint(arms[0].at,bow.nock.x,bow.nock.y,bow.nock.z)
  arms[0].at.lerp(rear.set(-.12,.16+.025*sway,.23),1-active)
  arms[1].turn.copy(roll.setFromEuler(order.set(.03,0,-1.37,'YXZ')))
  arms[0].turn.copy(roll.setFromEuler(order.set(-.1,.24,.16,'YXZ')))
 }
 function poseSword(p,m,t){
  const b=p.blade,phase=clamp(b?.phase||0,0,1),guard=b?0:clamp(p.swordGuard||0,0,1)
  const strike=b?.heavy?thrust:cuts[b?.cut||0]||cuts[0]
  const stopped=b?.impact===1,hit=b?.hitPhase??contact
  // The approved clip drives the cosmetic silhouette in both views; use
  // the existing normalized action progress even on an interrupted clip.
  const u=stopped&&phase>hit?hit-.036*smoothstep(phase,hit,hit+.087):phase
  sample(guard?block:strike,guard||u,keys)
  if(stopped&&phase>hit){
   const blend=smoothstep(phase,hit+.07,1)
   for(let i=1;i<rest.length;i++)keys[i]+=(rest[i]-keys[i])*blend
  }
  const gait=(b||guard)?0:m.walk
  const rock=Math.sin(m.stride)*gait
  const yaw=keys[4]*rad,pitch=keys[5]*rad
  prop.quaternion.setFromEuler(order.set(pitch-Math.PI/2,-yaw,0,'YXZ')).premultiply(flip)
  prop.rotateY((keys[6]+20)*rad)
  // Convert the first-person visual clip to the shared M01 torso space.
  // Compress its translations to avoid reaching outside the full-body rig.
  palm.set(-keys[1]*.008-.012*rock,.63+keys[2]*.008+.015*rock,-keys[3]*.008)
  prop.position.copy(palm).add(point.set(0,.087,0).applyQuaternion(prop.quaternion))
  propPoint(arms[0].at,0,-8.7,0)
  propPoint(arms[1].at,0,-30.2,0)
  arms[0].turn.copy(prop.quaternion).multiply(roll.setFromEuler(order.set(-.15,0,-1.4,'YXZ')))
  arms[1].turn.copy(prop.quaternion).multiply(roll.setFromEuler(order.set(.15,0,-1.37,'YXZ')))
 }
 return function pose(p,m,t,id){
  // The receiver's group is reused solely as a stable parent for the two
  // gloves. No firearm geometry or flash remains in this dedicated body.
  carrier.position.set(0,0,0);carrier.quaternion.identity();carrier.visible=true
  for(const child of carrier.children)child.visible=arms.some(a=>a.hand===child)
  if(bow)poseBow(p,m,t,id)
  else poseSword(p,m,t)
  poseHands()
 }
}
