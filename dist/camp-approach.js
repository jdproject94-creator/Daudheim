import {water} from './terrain.js'
import {LIMIT,dist,safe} from './sector.js'
import {fieldSession,exposure} from './field-history.js'

// Both members must be out of frame or screened, including the trailing file.
// Select a dry corridor into the open end of the fire circle. Never fall
// back to spawning in view when a valley leaves just one viable entrance.
export function approach(p,h,ally,sleeping=false,seed=0){
 const phys=fieldSession(p)?.phys,target={x:h.x,z:h.z+2.6}
 const watch=!sleeping&&!p.inMessel&&p.hp>0
 const yaw=p.yaw||0
 function clear(x,z){
  return Math.max(Math.abs(x),Math.abs(z))<LIMIT-1&&water(x,z)<=.36&&(ally||!safe(x,z))&&!phys?.blocked?.(x,z,.34)
 }
 function hidden(q){
  const r=dist(q,p)
  if(!watch||r>150)return true
  if(r<18)return false
  return ((p.x-q.x)*Math.sin(yaw)+(p.z-q.z)*Math.cos(yaw))<.12*r||!exposure(p,p,q)
 }
 for(let i=0;i<128;i++){
  const a=((seed+i)*2.399963),u=Math.sin(a),v=Math.cos(a),r=25+(i*7+seed)%12
  const at=t=>({x:target.x+t*u,z:target.z+t*v})
  const q=at(r),rear=at(r+2.1)
  if(!clear(q.x,q.z)||!clear(rear.x,rear.z)||!hidden(q)||!hidden(rear))continue
  let ok=true
  for(let t=r+2;t>0;t-=.25){
   if(!clear(target.x+t*u,target.z+t*v)){ok=false;break}
  }
  if(ok)return {...q,angle:Math.atan2(-u,-v),target}
 }
}
