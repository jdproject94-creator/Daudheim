import {rest,block,cuts,thrust,sample,guardOffset} from './sword-path.js'
import {contact} from './sword-timing.js'
import * as T from './lib/three.module.min.js'
import {equipmentHand} from './field-arms.js'
import {playerRig} from './player-rig.js'
import {seatWrist} from './sleeve-motion.js'
import {zweihander} from './zweihander.js'

const V=(...p)=>new T.Vector3(...p),rad=Math.PI/180
const {sin,cos,exp}=Math
const ease=(a,b,u)=>T.MathUtils.smoothstep(u,a,b)
const up=V(0,1,0)
// A hard stop recoils up the incoming arc, then rejoins the guard.
function swingTime(u,stop,hit){
 if(!stop||u<=hit)return u
 return hit-.036*ease(hit,hit+.087,u)
}
function grip(root,mats,side){
 const hand=new T.Group()
 hand.name=side===1?'Sword hand':'Pommel hand'
 root.add(hand)
 hand.userData.gripRadius=1.86
 hand.scale.set(side*.876,1,.884)
 equipmentHand(hand,mats,[
  [4.6,-6.13,5.71,2.68,2.5],[4.37,-5.31,4.995,3.18,2.8],
  [3.78,-3.45,3.46,3.78,2.76],[3.16,-1.54,1.99,4.08,2.04],
  [2.85,-.23,.37,4.29,1.69],[2.58,.01,-1.16,3.97,1.37]
 ],[0,1,0],digit=>{
  for(let i=0;i<4;i++){
   const y=3.15-i*2.11,z=i*.08
   digit([[2.93,y,.62],[2.52,y,-1.55+z],[1.10,y,-2.96+z],
    [-.83,y,-3.07+z],[-2.47,y-.13,-1.92+z],[-2.89,y-.29,-.12+z],[-2.59,y-.36,1.16+z]],1.11-i*.047)
  }
  digit.thumb([[.82,.04,3.63],[.03,1.69,3.28],
   [-1.43,2.87,2.82],[-2.46,3.58,1.73],[-2.94,4.01,.34],[-2.82,4.05,-.85],[-2.6,4.08,-1.61]],1.29,[1,0,0])
 },0)
 return hand
}
export function greatsword(unit,mats){
 const root=new T.Group(),blade=zweihander()
 root.name='Greatsword';unit.add(root);root.add(blade)
 const arms=playerRig(mats,root),right=grip(root,mats,1),left=grip(root,mats,-1)
 const wrist=V(4.37,-5.31,4.995),axis=V(),rotation=new T.Quaternion(),euler=new T.Euler(),a=[]
 const fore=V(),upper=V(),toward=V(),socket=V(),q=new T.Quaternion()
 const dorsal=V(),thumb=V(),neutral=V()
 function arm(limb,hand,side,i){
  limb.mount(root)
  const cuff=limb.cuff
  seatWrist(cuff,hand,wrist)
  // The diagonal grip puts the heel below the middle knuckle. Use
  // the metacarpal line as neutral, not the centre of the hilt.
  const d=a[i]*rad,f=a[i+1]*rad,roll=a[i+2]*rad,bend=a[i+3]*rad
  cuff.quaternion.copy(hand.quaternion)
  cuff.rotateY(side*18*rad)
  cuff.rotateX(49.83*rad)
  neutral.set(0,0,1).applyQuaternion(cuff.quaternion)
  thumb.set(0,1,0).applyQuaternion(cuff.quaternion)
  dorsal.set(side,0,0).applyQuaternion(cuff.quaternion)
  fore.copy(neutral).multiplyScalar(cos(d)*cos(f))
   .addScaledVector(dorsal,cos(d)*sin(f)).addScaledVector(thumb,sin(d))
  // The cuff turns with the radius. Rotate the elbow plane around
  // the forearm, keeping axial twist out of the wrist joint.
  q.setFromUnitVectors(neutral,fore)
  cuff.quaternion.premultiply(q)
  toward.copy(thumb).applyQuaternion(q).applyAxisAngle(fore,-side*roll)
  upper.copy(fore).multiplyScalar(cos(bend)).addScaledVector(toward,sin(bend))
  socket.copy(cuff.position).addScaledVector(fore,28.8).addScaledVector(upper,31.5)
  limb.solve.follow(socket)
  limb.bind(hand)
 }
 function pose({blade:b,guard=0,kickGuard=0,time=0,walk=0,stride=0,sprint=0,narrow=0,afloat=0,turnX=0,turnY=0}){
  const u=T.MathUtils.clamp(b?.phase||0,0,1),stop=b?.impact===1,hit=b?.hitPhase??contact
  const keys=b?.heavy?thrust:cuts[b?.cut||0],t=swingTime(u,stop,hit)
  const g=b?0:guard
  sample(g?block:keys,g||t,a)
  if(stop&&u>hit){
   // Withdraw directly after the check. Rewinding the full attack would
   // swing the blade back out behind the shoulder a second time.
   const reset=ease(hit+.07,1,u)
   for(let i=1;i<rest.length;i++)a[i]+=(rest[i]-a[i])*reset
  }
  const free=(1-ease(0,.2,u)+ease(.87,1,u))*(1-ease(0,1,g)),run=free*sprint
  const shock=b?.impact&&u>hit?sin((u-hit)*67)*exp(-22*(u-hit))*b.impact:0
  const recoil=g*sin((1-kickGuard)*Math.PI*1.45)*kickGuard**2
  const yaw=rad*(a[4]-narrow*free*11+13*run+recoil*7)
  const pitch=rad*(a[5]+free*(1.1*sin(time*1.62)-afloat*10)-run*17+shock*3-recoil*7)
  rotation.setFromEuler(euler.set(pitch-Math.PI/2,-yaw,0,'YXZ'))
  axis.copy(up).applyQuaternion(rotation)
  const front=right,back=left
  front.position.set(a[1]+free*(.82*walk*sin(stride)+turnX-3*narrow)+run*3-narrow*g*11,
   a[2]+free*(.32*sin(time*1.63)+walk*cos(2*stride)*.66+turnY-2*afloat)-run*2+g*.2*sin(time*2)-recoil*3,
   a[3]+free*(walk*sin(stride-.5)-.25*sin(time*1.37))+shock*2.7+recoil*9)
  blade.position.copy(front.position).addScaledVector(axis,guardOffset)
  // Both thumbs point toward the guard. Seat the lower wrist farther
  // left, toward the player, without rolling the cutting edge.
  blade.quaternion.copy(rotation);blade.rotateY((a[6]+20)*rad)
  front.quaternion.copy(blade.quaternion);front.rotateY(83*rad)
  back.position.copy(front.position).addScaledVector(axis,-21.5)
  back.quaternion.copy(blade.quaternion);back.rotateY(8*rad)
  arm(arms.left,back,-1,7);arm(arms.right,front,1,11)
 }
 return {root,blade,pose}
}
