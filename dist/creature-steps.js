// Supply the same foot targets to two joint layouts without rebinding a
// skin or changing ragdoll joint indices. Preserve the creature's upper
// body, stagger and combat animations. Only replace leg motion on treads.
import * as T from './lib/three.module.min.js'
import {patrolSteps} from './patrol-steps.js'

function bind(parts,skin){
 const hips=new T.Group(),thigh=skin?.49:.437,shin=skin?.47:.389
 const limbs=parts.map(l=>{
  const hip=new T.Group(),knee=new T.Group(),ankle=new T.Group()
  hip.position.set(l.s*(skin?.0914:.091),skin?-.024:0,0)
  knee.position.y=-thigh;ankle.position.y=-shin
  hips.add(hip);hip.add(knee);knee.add(ankle)
  const tread=[]
  const {position:p,skinIndex}=skin?skin.geometry.attributes:l.foot.children.find(o=>o.isMesh).geometry.attributes
  const bone=skin?.skeleton.bones.indexOf(l.foot),unit=skin?.01:1
  for(let i=0;i<p.count;i++)if(!skin||skinIndex.getX(i)===bone)tread.push(p.getY(i)*unit,p.getZ(i)*unit)
  return {s:l.s,hip,knee,ankle,tread,l}
 })
 const steps=patrolSteps(hips,limbs,.138,{thigh,shin,height:skin?.993:.885,minTrack:.103})
 const state={duck:0,seek:true}
 return (m,body,weight)=>{
  state.x=m.x;state.z=m.z;state.facing=m.facing;state.root=m.root
  state.footGround=m.footGround;state.footStairs=m.footStairs
  state.walk=m.walk??0;state.stride=m.stride??0
  state.travelX=Math.sin(m.facing);state.travelZ=Math.cos(m.facing)
  hips.position.x=0;steps.update(state)
  hips.updateMatrixWorld(true)
  if(skin){
   body.position.lerp(hips.position.multiplyScalar(100),weight)
   body.quaternion.slerp(hips.quaternion,weight)
   for(const {l,hip,knee,ankle} of limbs){
    localBone(l.thigh,hip,weight);localBone(l.shin,knee,weight);localBone(l.foot,ankle,weight)
   }
  }else{
   body.position.y+=(hips.position.y-body.position.y)*weight
   body.position.x+=(hips.position.x-body.position.x)*weight
   for(const {l,hip,knee,ankle} of limbs){
    l.thigh.position.lerp(pos.setFromMatrixPosition(hip.matrixWorld),weight)
    l.thigh.quaternion.slerp(rot.setFromRotationMatrix(hip.matrixWorld),weight)
    l.knee.quaternion.slerp(knee.quaternion,weight)
    l.foot.quaternion.slerp(ankle.quaternion,weight)
   }
  }
 }
}
const pos=new T.Vector3(),rot=new T.Quaternion()
function localBone(bone,joint,weight){
 bone.position.lerp(pos.setFromMatrixPosition(joint.matrixWorld).multiplyScalar(100),weight)
 bone.quaternion.slerp(rot.setFromRotationMatrix(joint.matrixWorld),weight)
}
export function creatureSteps(parts,skin){
 let drive
 return (m,body)=>{
  if(m.death||!m.footStairs)return 0
  const flight=m.footStairs(m.x,m.z,m.root?.position.y)
  if(!flight)return 0
  const w=1-T.MathUtils.smoothstep(flight.distance,.47,1.2)
  if(w>0)(drive??=bind(parts,skin))(m,body,w)
  const f=flight.flight
  return w*Math.max(0,Math.cos(m.facing-f.yaw)*f.dir)
 }
}
