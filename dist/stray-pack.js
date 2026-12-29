import {safe,LIMIT} from './sector.js'
import {water} from './terrain.js'
import {clamp,dist} from './movement.js'
const {min,max,abs,cos,sin,atan2,hypot}=Math
export const runSpeed=5.9
const bearing=(m,p)=>atan2(m.z-p.z,m.x-p.x)
const wrap=a=>atan2(sin(a),cos(a))

// Only react to a chase that has already started. Idle dogs do not sense
// a hidden player through a wall. A nearby packmate can hear the call.
export function coordinate(dogs,p,dt){
 const sheltered=safe(p.x,p.z)
 for(const m of dogs){
  m.packGoal=null
  if(!m.active||m.hp<=0||sheltered||dist(m,p)>31){
   m.pack=null
   if(sheltered&&m.active&&!m.incursion&&!m.retaliate){m.chase=false;m.attack=0}
  }
 }
 if(sheltered)return
 for(const first of dogs){
  if(!first.active||first.retaliate||!first.chase||first.hp<=0||dist(first,p)>31)continue
  const slots=first.den.slots
  if(slots.find(q=>q.m?.active&&q.m.chase&&q.m.hp>0&&dist(q.m,p)<=31)?.m!==first)continue
  const members=[]
  for(const {m} of slots){
   if(!m?.active||m.retaliate||m.hp<=0||m.type!=='dog')continue
   const d=dist(m,p)
   if(!m.chase&&dist(m,first)<15&&d<24)m.chase=true
   if(m.chase&&d<=31)members.push(m)
  }
  if(members.length<2){first.pack=null;continue}
  let pack=first.pack
  // Keep the original bearing when the player turns. Reassign roles
  // only when someone drops out or a new cohort joins the chase.
  if(!pack||members.length!==pack.size||members.some(m=>m.pack!==pack)){
   const lead=members.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b)
   const axis=bearing(lead,p)
   pack={axis,size:members.length}
   const wings=members.filter(m=>m!==lead).sort((a,b)=>wrap(bearing(a,p)-axis)-wrap(bearing(b,p)-axis))
   lead.pack=pack;lead.side=0
   for(const [i,m] of wings.entries()){
    m.pack=pack;m.side=wings.length===1?(wrap(bearing(m,p)-axis)>=0?1:-1):(i?1:-1)
    m.commit=false;m.sweep=0;m.blockTime=0
   }
  }
  for(const m of members){
   if(!m.side||m.attack)continue
   const d=dist(m,p),a=bearing(m,p)
   if(d>7){m.sweep=0;m.commit=false;m.blockTime=0}
   if(m.commit)continue
   if(d<6)m.sweep+=dt
   const offset=m.side*(pack.size===2?2.56:2.08)
   const remain=wrap(pack.axis+offset-a)
   // Once in position, close. If the player corners a dog or outruns
   // the formation, it can break off its flank and take the direct route.
   if(d<1.71||abs(remain)<.2||m.sweep>2.14||m.blockTime>.39){m.commit=true;continue}
   const arc=clamp(remain,-1.04,1.04)
   const radius=clamp(2.82+.22*(d-4),2.56,4.35)
   const q=m.arcPoint??={x:0,z:0}
   const target=a+arc
   q.x=p.x+radius*cos(target);q.z=p.z+radius*sin(target)
   m.packGoal=q
  }
 }
}

// Test only the next short arc, at paw height as well as above it.
// Never rebuild the shared pathfinding flood for a separate waypoint.
export function chasePoint(m,p,dt,phys){
 const q=m.packGoal
 if(!q)return phys.route(m,p)
 const dx=q.x-m.x,dz=q.z-m.z,d=hypot(dx,dz)||1
 for(const deviation of [0,-.36*m.side,.47*m.side]){
  const turn=atan2(dz,dx)+deviation
  const X=cos(turn),Z=sin(turn),length=min(1.61,d)
  let clear=true
  for(let j=1;j<=6;j++){
   const x=m.x+X*length*j/6,z=m.z+Z*length*j/6
   if(abs(x)>=LIMIT||abs(z)>=LIMIT||safe(x,z)||phys.blocked(x,z,.288)||water(x,z)>.76){clear=false;break}
  }
  if(!clear)continue
  m.blockTime=0
  if(!deviation)return q
  const alt=m.alternate??={x:0,z:0}
  alt.x=m.x+X*length;alt.z=m.z+Z*length
  return alt
 }
 m.blockTime+=dt
 return phys.route(m,p)
}
