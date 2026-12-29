import {Quaternion,Vector3} from './lib/three.module.min.js'

// Lowest point of a rigid boot or paw above the rig origin. Project its
// tread onto local up, so heel and toe rolls both count. Cache the low
// vertices once, with no world transforms or allocations in animation.
const up=new Vector3(),inverse=new Quaternion()
export function footing(shins){
 const feet=shins.map(shin=>{
  const p=shin.children.find(o=>o.isMesh).geometry.attributes.position
  let sole=Infinity
  const tread=[]
  for(let i=0;i<p.count;i++)sole=Math.min(sole,p.getY(i))
  for(let i=0;i<p.count;i++)if(p.getY(i)<sole+.13)tread.push(p.getX(i),p.getY(i),p.getZ(i))
  return {shin,thigh:shin.parent,tread}
 })
 const parent=feet[0].thigh.parent
 const articulated=parent.parent!=null
 return function clearance(){
  let low=Infinity
  for(const {shin,thigh,tread} of feet){
   up.set(0,1,0)
   let y=0
   if(articulated){
    y=parent.position.y
    up.applyQuaternion(inverse.copy(parent.quaternion).invert())
   }
   y+=up.dot(thigh.position)
   up.applyQuaternion(inverse.copy(thigh.quaternion).invert())
   y+=up.dot(shin.position)
   up.applyQuaternion(inverse.copy(shin.quaternion).invert())
   for(let i=0;i<tread.length;i+=3){
    const h=y+up.x*tread[i]+up.y*tread[i+1]+up.z*tread[i+2]
    if(h<low)low=h
   }
  }
  return low
 }
}
