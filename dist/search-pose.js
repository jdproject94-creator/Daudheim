import {poseGlove} from './gloves.js'
import {orientCuff} from './carry.js'
// Additive pass after patrolModel.pose. No reparenting or per-frame scene queries.
import * as T from './lib/three.module.min.js'
import {solveArm} from './limb-ik.js'
const rigs=new WeakMap()
const V=()=>new T.Vector3()
const axis=V(),pole=V(),v=V()
const torsoInv=new T.Quaternion(),gunInv=new T.Quaternion(),q=new T.Quaternion()
const e=new T.Euler(),zero=new T.Quaternion()
const {sin,cos,acos,min,max}=Math
function ease(a,b,t){
 const x=min(1,max(0,(t-a)/(b-a)))
 return x*x*(3-2*x)
}
function bind(root){
 const get=name=>root.getObjectByName(name)
 const limbs=[-1,1].map(s=>({
  s,arm:get('arm'+s),fore:get('fore'+s),thigh:get('thigh'+s),shin:get('knee'+s),
  hand:get('hand'+s),contact:V().fromArray(get('hand'+s).userData.wrist),target:V()
 }))
 const rig={limbs,hips:get('hips'),torso:get('torso'),gun:get('weapon')}
 rigs.set(root,rig)
 return rig
}
function reach({arm,fore,s,target},blend){
 pole.set(s*.531,-1,-.176).lerp(v.set(s*.95,-.95,s>0?-.78:-.19).applyQuaternion(torsoInv),blend)
 return solveArm(arm,fore,target,pole)
}

export function searchHeight(p){
 return p>0?.62*ease(.045,.265,p)*(1-ease(.76,.97,p)):0
}
export function searchPose(m,p){
 const {root,head,flash}=m.model
 let rig=rigs.get(root)
 if(!(p>0&&p<1)||m.death||m.hp<=0){
  // The carrier has already seated the support hand for this weapon.
  // Resetting it to identity detaches the Talon grip and the pistol brace.
  return
 }
 rig??=bind(root)
 const {limbs,hips,torso,gun}=rig,[trigger,support]=limbs
 const crouch=ease(.045,.265,p)*(1-ease(.76,.97,p))
 const lean=ease(.065,.32,p)*(1-ease(.70,.92,p))
 const look=ease(0,.19,p)*(1-ease(.83,.995,p))
 const sling=ease(.03,.26,p)*(1-ease(.77,.985,p))
 const free=ease(.01,.23,p)*(1-ease(.79,.96,p))
 const probe=ease(.21,.33,p)*(1-ease(.67,.77,p))
 const sweep=ease(.32,.46,p)-ease(.51,.64,p)
 const lift=ease(.415,.49,p)-ease(.49,.56,p)
 const rock=sin(28*p+m.phase)
 flash.visible=false
 hips.position.lerp(v.set(.024,.433+.006*rock,0),crouch)
 hips.position.z=-.107*crouch
 hips.quaternion.slerp(zero,crouch)
 // One knee drops to the soil. The other stays up, with the boot planted.
 for(const {s,thigh,shin} of limbs){
  const tilt=thigh.rotation.x+shin.rotation.x
  const ankle=tilt+((s>0?1.39:.30)-tilt)*crouch
  const sole=.476*cos(ankle)+.19*sin(ankle)
  const bend=-acos(min(1,max(-1,(hips.position.y+thigh.position.y-sole)/.42)))
  q.setFromEuler(e.set(bend,s*.54*crouch,0,'YXZ'))
  const blend=ease(0,.13,crouch)
  thigh.quaternion.slerp(q,blend)
  shin.rotation.x+=(ankle-bend-shin.rotation.x)*blend
 }
 torso.quaternion.slerp(q.setFromEuler(e.set(1.01+.027*rock-.068*lift,.07-.14*sweep,-.07+.105*sweep,'XYZ')),lean)
 head.quaternion.slerp(q.setFromEuler(e.set(.35+.05*rock,.15-.34*sweep,.05*rock)),look)
 torsoInv.copy(torso.quaternion).invert()

 // Keep the firing hand on the grip. Release the other glove before moving
 // the rifle aside so its fingers never follow the swinging barrel.
 for(const {target,contact,hand} of limbs)target.copy(contact).applyQuaternion(hand.quaternion).add(hand.position).applyQuaternion(gun.quaternion).add(gun.position)
 q.setFromEuler(e.set(.68,-.51,-.15,'YXZ')).premultiply(torsoInv)
 gun.quaternion.slerp(q,sling)
 gunInv.copy(gun.quaternion).invert()
 trigger.target.lerp(v.set(-.483,.32,.28).applyQuaternion(torsoInv),sling)
 trigger.target.y+=.43*sling*(1-sling)
 trigger.target.x-=.37*sling*(1-sling)
 orientCuff(reach(trigger,sling),gun,trigger.hand,trigger.arm,trigger.fore,-1)
 gun.position.copy(trigger.target).sub(v.copy(trigger.contact).applyQuaternion(gun.quaternion))

 // Sweep the near pocket, lift, dip again, then draw the hand to the belt.
 const {target,contact,hand}=support
 v.set(.32,.105,.417)
 axis.set(.224-.187*sweep+.028*rock,-.206+.106*lift+.018*rock,.65+.055*sweep+.023*cos(28*p+m.phase))
 v.lerp(axis,probe).applyQuaternion(torsoInv)
 target.lerp(v,free)
 const solved=reach(support,free)
 q.setFromEuler(e.set(.66+.56*probe+.15*rock,-.25-.42*sweep,.38,'YXZ')).premultiply(torsoInv).premultiply(gunInv)
 hand.quaternion.slerp(q,free)
 hand.position.copy(target).sub(gun.position).applyQuaternion(gunInv).sub(v.copy(contact).applyQuaternion(hand.quaternion))
 orientCuff(solved,gun,hand,support.arm,support.fore,1)
 poseGlove(hand,m.poseNear?free:0)
 m.model.refit?.(m.poseNear)
}
