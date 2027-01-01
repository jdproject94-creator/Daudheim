import {Vector3} from './lib/three.module.min.js'
import {stepSurface} from './step-surface.js'
import {ground,waterline} from './terrain.js'
import {frozenHost} from './biomes.js'

// Only resolve terrain on a terminal contact. Movement, aim and sight rays
// keep the number-only path. Never trace through a nearer body or wall.
export function groundKind(land,p,x,z){
 if(!p?.inMessel&&frozenHost(x,z))return 'ice'
 const surface=stepSurface(land,x,z,p?.climate,0,p?.inMessel)
 if(surface==='dirt'||surface==='grass')return 'earth'
 return surface
}
export function strikeEffects(land,runtime,sound,fragments){
 const at=new Vector3(),normal=new Vector3(),up=new Vector3(0,1,0)
 function emit(kind,dir,n,power,local=false){
  sound.impact?.(at,kind,power)
  if(!local)fragments.burst(at,dir,kind,false,n,power)
 }
 function surface(ray,length,hit,power=1,local=false){
  ray.at(length,at)
  const {direction:dir}=ray
  let kind=hit.kind
  if(!kind){
   const {x,z}=at
   // Entry already produced a splash. Do not fire a second dry hit on the bed.
   if(at.y<waterline-.004&&!runtime.p?.inMessel)return
   kind=groundKind(land,runtime.p,x,z)
   normal.set(ground(x-.12,z)-ground(x+.12,z),.24,ground(x,z-.12)-ground(x,z+.12)).normalize()
  }else normal.copy(hit.normal)
  if(!normal.lengthSq()||normal.dot(dir)>0)normal.copy(dir).negate()
  at.addScaledVector(normal,.015)
  emit(kind,dir,normal,power,local)
 }
 function splash(x,y,z,dir){
  at.set(x,y+.01,z)
  emit('water',dir,up,.84)
 }
 return {surface,splash}
}
