// Shared directional shadow volume. The near geometry casts even when its
// visible representation crossfades to a distant card, or is off camera.
import * as T from './lib/three.module.min.js'
export const SUN_EXTENT=27.5,SUN_DISTANCE=60,SUN_NEAR=.25,SUN_FAR=120.25
const {abs,sqrt,max,hypot}=Math
const margin=5 // 2 m stream cache per axis, snapped texel and light rotation
export function sunCasterVolume(){
 const center=new T.Vector3(),key=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
 // Circumscribed light-space box plus the largest crown and cache margins.
 const reach=Math.ceil(hypot(SUN_EXTENT,SUN_EXTENT,SUN_FAR-SUN_DISTANCE)+24)
 function set(origin,direction){
  center.copy(origin);key.copy(direction).normalize()
  if(abs(key.y)>.9999)right.set(1,0,0)
  else right.set(key.z,0,-key.x).normalize()
  up.crossVectors(key,right).normalize()
 }
 function test(x,y,z,r,ry){
  const dx=x-center.x,dy=y-center.y,dz=z-center.z
  function overlap(axis,lo,hi){
   const projection=axis.x*dx+axis.y*dy+axis.z*dz
   const support=r*sqrt(max(0,1-axis.y*axis.y))+ry*abs(axis.y)+margin
   return projection+support>=lo&&projection-support<=hi
  }
  return overlap(right,-SUN_EXTENT,SUN_EXTENT)&&overlap(up,-SUN_EXTENT,SUN_EXTENT)&&
   overlap(key,SUN_DISTANCE-SUN_FAR,SUN_DISTANCE-SUN_NEAR)
 }
 return {set,reach,
  tree:(x,y,z,size)=>test(x,y+10.5*size,z,8.2*size+3.35,11.5*size),
  sphere:(x,y,z,r)=>test(x,y,z,r,r)}
}
