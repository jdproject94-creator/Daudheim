import {emissionIn,warningDuration,damageWindow,LIMIT,places,rover,safe,dist} from './sector.js'
import {nearFire} from './records.js'
import {water} from './terrain.js'

export const pulseInterval=3.9
export function warningLeft(elapsed){
 const left=emissionIn(elapsed)
 return left>0&&left<=warningDuration?left:0
}
export const sheltered=(point,land)=>!!land.indoors(point.x,point.z)||safe(point.x,point.z)||nearFire(point)

// Only the next pulse survives a checkpoint. Recompute protection and the
// navigation target after the new world's collision and camp data are ready.
export function restoredPulse(data){
 const left=warningLeft(data.elapsed)
 if(!left||left>damageWindow||data.inMessel)return 0
 const next=data.nextPulse
 if(Number.isFinite(next)&&next>=data.elapsed&&next<=data.elapsed+pulseInterval)return next
 // Pre-fix saves have no pulse timestamp. Give one interval to react,
 // without rolling the deadline forward on subsequent saves of this run.
 return data.elapsed+pulseInterval
}

export function updateEmission(p,land){
 const left=warningLeft(p.elapsed)
 if(!left||p.inMessel){p.emission=null;return false}
 const e=p.emission??={next:0}
 e.left=left
 e.sheltered=sheltered(p,land)
 if(left>damageWindow||p.elapsed<e.next)return false
 e.next=p.elapsed+pulseInterval
 return true
}

// The old ruin coordinates now mostly mark outdoor field cases. Register
// entrances from collision rooms, including tents, and clear approaches to
// protected camp perimeters. Don't send a player into a hostile encampment.
export function shelterGuide(land,phys){
 const points=[]
 // A safe perimeter can extend into a reservoir. Direct players to dry footing.
 function clear(x,z){return !water(x,z)&&!phys.blocked(x,z,.34,0,1.77)}
 function approach(x,z,u,v){
  for(let i=0;i<=9;i++)if(!clear(x+i*.2*u,z+i*.2*v))return false
  return true
 }
 for(const r of land.rooms){
  if(r.survey?.kind==='hideout'||!Number.isFinite(r.doorX)||!Number.isFinite(r.doorZ))continue
  const alongX=Math.abs(r.doorX-r.x)/r.w>Math.abs(r.doorZ-r.z)/r.d
  const u=alongX?Math.sign(r.doorX-r.x):0,v=alongX?0:Math.sign(r.doorZ-r.z)
  const x=r.doorX-u*.7,z=r.doorZ-v*.7
  if(!land.indoors(x,z)||!approach(x,z,u,v))continue
  points.push({x,z,name:r.name})
 }
 function perimeter(a,candidates){
  for(let i=0;i<12;i++){
   const u=Math.cos(i*Math.PI/6),v=Math.sin(i*Math.PI/6)
   const x=a.x+(a.radius-2)*u,z=a.z+(a.radius-2)*v
   if(safe(x,z)&&approach(x,z,u,v))candidates.push({x,z,name:a.name})
  }
 }
 for(const a of places)perimeter(a,points)
 // Tor walls and guard posts may block a radial approach. Use the actual
 // gate lanes and the protected north road instead of the village centre.
 for(const [x,z] of [[0,50],[40,0],[-40,0],[0,-96]]){
  if(safe(x,z)&&clear(x,z))points.push({x,z,name:'The Tor'})
 }
 const mobile=[]
 let rx,rz
 return p=>{
  if(rx!==rover.x||rz!==rover.z){
   rx=rover.x;rz=rover.z;mobile.length=0
   if(Math.max(Math.abs(rx),Math.abs(rz))<LIMIT)perimeter(rover,mobile)
  }
  let best=null,d=Infinity
  for(const list of [points,mobile])for(const q of list){
   const gap=dist(q,p)
   if(gap<d){d=gap;best=q}
  }
  return best
 }
}

// Use the same validated approaches as the HUD. Pick once per warning and
// actor lifetime, outside the movement loop. Recheck cover at each decision.
export function shelterOrders(land,guide){
 const orders=new WeakMap()
 return (m,p)=>{
  if(!p.emission||m.target||m.battle?.plan||m.chase)return null
  if(sheltered(m,land))return m
  let order=orders.get(m)
  if(order?.alarm!==p.emission||order.serial!==m.serial||order.record!==m.record){
   const goal=guide(m)
   order={alarm:p.emission,serial:m.serial,record:m.record,
    goal:goal&&dist(m,goal)<=Math.min(115,3.2*p.emission.left)?goal:null}
   orders.set(m,order)
  }
  return order.goal
 }
}
