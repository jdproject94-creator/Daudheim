import {clamp} from './movement.js'
import {safe} from './sector.js'
import {water} from './terrain.js'
const {sin,cos,hypot,min,max}=Math

// The roll belongs to this particular run and den, not to a frame or a
// streaming cell. A reload cannot add new enemies or erase an old wound.
export function populatePacks(p,dens,data,r=Math.random){
 const sizes=p.hollowPacks={...data?.hollowPacks}
 const existing=new Map()
 for(const [key,index] of data?.animals||[])existing.set(key,max(existing.get(key)||0,index+1))
 for(const den of dens){
  if(den.type!=='hollow'||!den.slots.length)continue
  const roll=Number.isInteger(sizes[den.index])?sizes[den.index]:1+Math.floor(3*r())
  const count=clamp(max(roll,existing.get(den.index)||0),1,den.slots.length)
  sizes[den.index]=count;den.slots.length=count
  const sign=den.index%2?1:-1
  den.slots.forEach((slot,j)=>{
   // Pairs split. In a trio one commits while the other two circle.
   slot.wing=count===3&&j===2?0:(j===0?sign:-sign)
   slot.rank=j
  })
 }
}
export function resetHunt(m){
 Object.assign(m,{cloak:0,veilTime:0,veilDelay:0,flankTime:0,hunting:false,angle:0,spin:0,reveal:0})
}
// Return a point on a moving arc. The circle is always centred on the
// player, but once the target bearing is chosen it cannot spin with a flick.
export function hunt(m,p,d,dt,phys){
 if(!m.chase||m.hp<=0){
  m.hunting=false;m.cloak=max(0,m.cloak-dt*5.6);m.flankTime=m.veilTime=0
  return null
 }
 const slot=m.slot
 if(!m.hunting){
  m.hunting=true
  m.veilDelay=.24+slot.rank*.31
  // Packmates can hear an alarm even if one is around a corner.
  for(const a of m.den.slots)if(a.m?.hp>0&&hypot(a.m.x-m.x,a.m.z-m.z)<16)a.m.chase=true
 }
 m.veilDelay=max(0,m.veilDelay-dt)
 m.reveal=max(0,m.reveal-dt)
 if(m.hit>.5)m.reveal=.63
 if(!m.veilDelay&&d>4.25&&d<28&&!m.attack&&!m.reveal){
  const wing=slot.wing
  m.veilTime=wing?3.42:1.48
  m.veilDelay=m.veilTime+4.6+slot.rank*.9
  m.flankTime=wing?min(4.5,1.45+.21*d):0
  m.spin=wing
  m.angle=Math.atan2(m.z-p.z,m.x-p.x)
 }
 m.veilTime=max(0,m.veilTime-dt)
 m.flankTime=max(0,m.flankTime-dt)
 if(d<3.45||m.attack){m.veilTime=m.flankTime=0}
 // Keep luminous eyes and a wavering edge. Hits disrupt the field and
 // striking range forces a full reveal, even against a sprinting player.
 const desired=m.veilTime&&!m.reveal?.978:0
 m.cloak+=clamp(desired-m.cloak,-dt*6.7,dt*3.6)
 if(!m.flankTime)return null
 const a=Math.atan2(m.z-p.z,m.x-p.x),swept=Math.abs(Math.atan2(sin(a-m.angle),cos(a-m.angle)))
 if(swept>1.78){m.flankTime=0;return null}
 const radius=max(4.45,d*.83),q=m.flankGoal??={x:0,z:0}
 for(const side of [1,.53,-.7]){
  const theta=a+m.spin*side*min(.67,5.3/d)
  q.x=p.x+radius*cos(theta);q.z=p.z+radius*sin(theta)
  if(safe(q.x,q.z)||phys.blocked(q.x,q.z,.32)||water(q.x,q.z)>.82||!phys.clear(m,q))continue
  if(side<0)m.spin*=-1
  return q
 }
 // In passages too narrow to pass, follow the normal route to contact.
 m.flankTime=0
 return null
}
