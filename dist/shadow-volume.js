// Shared directional shadow volume. The near geometry casts even when its
// visible representation crossfades to a distant card, or is off camera.
import * as T from './lib/three.module.min.js'
export const SUN_EXTENT=27.5,SUN_DISTANCE=60,SUN_NEAR=.25,SUN_FAR=120.25
export const ISO_SUN_EXTENT=36,CANOPY_SHADE_SPAN=96
export const ISO_SHADE_SPAN=CANOPY_SHADE_SPAN
// Stable isometric budget. The real eye and intentional bounded ground pan
// determine the light volume, never the elevated optical boom or orbit yaw.
export function sunCoverage(origin,view){
 const overhead=!!(view?.isOrthographicCamera&&view.userData?.fieldOverhead)
 const center=origin.clone()
 if(overhead){
  const pan=view.userData.panOffset
  if(pan){const k=Math.min(1,8/Math.max(8,Math.hypot(pan.x,pan.y)));center.x+=k*pan.x;center.z+=k*pan.y}
 }
 return {center,overhead,extent:overhead?ISO_SUN_EXTENT:SUN_EXTENT,shadeSpan:CANOPY_SHADE_SPAN}
}
export const sunCasterReach=extent=>Math.ceil(Math.hypot(extent,extent,SUN_FAR-SUN_DISTANCE)+24)
const {abs,sqrt,max,hypot}=Math
const margin=5 // 2 m stream cache per axis, snapped texel and light rotation
export function sunCasterVolume(){
 const center=new T.Vector3(),key=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
 // Circumscribed light-space box plus the largest crown and cache margins.
 let extent=SUN_EXTENT
 function set(origin,direction,halfExtent=SUN_EXTENT){
  extent=halfExtent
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
  return overlap(right,-extent,extent)&&overlap(up,-extent,extent)&&
   overlap(key,SUN_DISTANCE-SUN_FAR,SUN_DISTANCE-SUN_NEAR)
 }
 return {set,get reach(){return sunCasterReach(extent)},
  tree:(x,y,z,size)=>test(x,y+10.5*size,z,8.2*size+3.35,11.5*size),
  sphere:(x,y,z,r)=>test(x,y,z,r,r)}
}
