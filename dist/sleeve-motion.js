import {Bone,Group,Quaternion,Vector3} from './lib/three.module.min.js'
import {upperSleeve} from './field-arms.js'
import {hinge} from './limb-ik.js'

// The prop owns the fingers and wrist. Resolve all nested local transforms
// in centimetres, stopping at the sleeve's parent before the camera scale.
export function seatWrist(cuff,hand,socket=hand.wrist){
 const point=cuff.position.copy(socket)
 for(let p=hand;p!==cuff.parent;p=p.parent)
  point.multiply(p.scale).applyQuaternion(p.quaternion).add(p.position)
}

const V=()=>new Vector3(),Z=new Vector3(0,0,1)
const forearm=28.8,upper=31.5
// Firearms and equipment share the same two link lengths.
// The grip author supplies an elbow guide. Keep deviation from that axis
// within the wrist's working cone, letting the shoulder follow extreme poses.
export function sleeveMotion(cuff,side,cloth){
 const elbow=new Bone(),bend=new Group(),shoulder=new Bone()
 elbow.name='Sleeve elbow';shoulder.name='Sleeve shoulder'
 elbow.position.z=forearm;shoulder.position.z=upper
 cuff.add(elbow);elbow.add(bend);bend.add(shoulder)
 upperSleeve(bend,{material:cloth},'Upper jacket sleeve')
 const axis=V(),back=V(),pole=V(),target=V(),joint=V(),line=V()
 const inverse=new Quaternion(),arc=new Quaternion(),turn=new Quaternion()
 function limit(direction,reference,angle){
  const theta=direction.angleTo(reference)
  if(theta>angle){
   arc.setFromUnitVectors(reference,direction)
   turn.identity().slerp(arc,angle/theta)
   direction.copy(reference).applyQuaternion(turn)
  }
 }
 // Guide and optional shoulder socket are supplied in the cuff parent's
 // frame. Use the camera anchor for props held directly in view space.
 function solve(guide,socket,twist=0,wristAxis){
  const wrist=cuff.position
  back.subVectors(guide,wrist)
  if(back.lengthSq()<1e-8)back.set(.31*side,-.6,1)
  back.normalize()
  if(socket)target.copy(socket)
  else target.set(19*side,-18,6)
  line.subVectors(target,wrist)
  const span=Math.max(21,Math.min(59,line.length()))
  if(line.lengthSq()<1e-8)line.copy(back)
  target.copy(wrist).addScaledVector(line.normalize(),span)
  pole.copy(back)
  pole.x+=.115*side;pole.y-=.32
  hinge(wrist,target,pole,forearm,upper,joint)
  axis.subVectors(joint,wrist).normalize()
  limit(axis,back,.36)
  // Bias the elbow toward the palm axis. Preserve some wrist articulation
  // on steep reaches, with a soft limit instead of a snapping correction.
  if(wristAxis){
   const angle=axis.angleTo(wristAxis)
   // Allow the off hand to flex as it releases the rifle.
   const flex=cuff.userData.braced ? .095 + .225*(cuff.userData.release || 0) : .32
   limit(axis,wristAxis,flex*Math.tanh(angle*1.28))
  }
  cuff.quaternion.setFromUnitVectors(Z,axis)
  if(twist)cuff.rotateZ(twist)
  connect()
 }
 function connect(){
  const units=cuff.userData.units??1
  cuff.scale.z=units
  joint.copy(cuff.position).addScaledVector(axis,forearm*units)
  // Cancel any local sleeve scaling at the hinge so
  // the shoulder always retains its authored reach.
  elbow.scale.set(units/cuff.scale.x,units/cuff.scale.y,1)
  line.subVectors(target,joint).normalize()
  limit(line,axis,2.41)
  line.applyQuaternion(inverse.copy(cuff.quaternion).invert())
  bend.quaternion.setFromUnitVectors(Z,line)
 }
 // The seated hold and keyed knife pose already supply the forearm axis.
 solve.follow=socket=>{
  axis.copy(Z).applyQuaternion(cuff.quaternion)
  if(socket)target.copy(socket)
  else target.set(19*side,-18,6)
  connect()
 }
 return solve
}
