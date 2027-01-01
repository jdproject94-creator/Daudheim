import {dist,safe,LIMIT,inTor,READY} from './sector.js'
import {water,ground} from './terrain.js'
import {incident,exposure,fieldSession} from './field-history.js'
import {roadIssue,spendRounds} from './field-issue.js'
import {dry} from './provisions.js'
import {addRemains} from './scavenging.js'
import {releaseRange} from './ranging.js'

// Only terrestrial hunters migrate. A den's original coordinates determine
// membership and appearance for its whole life, even after a long journey.
function random(r){
 r.seed=(Math.imul(1664525,r.seed)+1013904223)>>>0
 return r.seed/4294967296
}
function clear(p,phys,a,x,z){
 if(Math.max(Math.abs(x),Math.abs(z))>LIMIT-5||safe(x,z)||water(x,z)>.16||
    p.life.at<p.torClearUntil&&inTor(x,z,50))return false
 return Math.abs(ground(x,z)-ground(a.x,a.z))<.62&&!phys.blocked(x,z,.44)
}
function travel(p,phys,r,origin,step){
 if(!r.goal){
  const heading=dist(origin,r)>139?Math.atan2(origin.x-r.x,origin.z-r.z)+random(r)-.5:random(r)*6.283
  const leg=31+random(r)*66
  r.goal={x:r.x+Math.sin(heading)*leg,z:r.z+Math.cos(heading)*leg}
 }
 for(let left=step;left>0;left-=1){
  const d=dist(r.goal,r)
  if(d<.5){delete r.goal;r.rest=p.life.at+12+random(r)*26;return}
  const f=Math.min(1,left,d)/d,x=r.x+(r.goal.x-r.x)*f,z=r.z+(r.goal.z-r.z)*f
  if(!clear(p,phys,r,x,z)){delete r.goal;return}
  r.x=x;r.z=z
 }
}
const trophies={
 brute:[['antler',1],['damagedMeat',3]],shambler:[['scrap',2]],boar:[['tusk',1],['damagedMeat',2]],
 dog:[['dogHide',1],['damagedMeat',1]],hollow:[['gland',1]],static:[['coil',1]]
}
function encounter(p,r,pack,spec,injure){
 const L=p.life,world=fieldSession(p)
 for(const s of L.squads){
  if(!s.hp||Math.abs(s.x-r.x)>24||dist(s,r)>24||!world.sleeping&&dist(p,s)<releaseRange)continue
  const i=s.members.findIndex(q=>q.hp&&q.crossedAt==null&&!dry(q)),j=i<0?s.members.findIndex(q=>q.hp&&q.crossedAt==null):i
  const pt=world.locate(s,j),animal=pack.find(a=>a.hp)
  if(!animal||dist(pt,animal)>32)continue
  const view=exposure(p,pt,animal)
  if(!view)continue
  s.combat=L.at+5;s.brake=3
  if(i>=0&&!(s.rearm>L.at)){
   s.rearm=L.at+4
   spendRounds(s.members[i],roadIssue(s,i),2)
   if(random(r)<.73*view)animal.hp=Math.max(0,animal.hp-39-Math.floor(32*random(r)))
   if(!animal.hp){
    animal.until=L.at+(spec.den?270:980)
    if(spec.den)animal.shot=true
    const event=incident(p,'Killed',animal,spec.name,animal,s.members[i])
    if(p.drops&&L.at+210>p.elapsed)addRemains(p,{incident:event,type:r.type,x:animal.x,z:animal.z,facing:animal.facing,
     human:false,name:spec.name,born:L.at,until:L.at+210,list:trophies[r.type].map(row=>row.slice())})
   }
  }
  if(!animal.hp)return true
  if(dist(pt,animal)<2.6){
   injure(p,s,j,spec.damage,undefined)
  }else{
   r.goal={x:pt.x,z:pt.z,pursuit:true}
   travel(p,world.phys,r,r,Math.min(dist(pt,r)-1,spec.speed*3))
  }
  return true
 }
 return false
}
export function migration(p,sites,list,phys,species,count){
 const L=p.life,roam=L.roaming??={},records=p.wildlife,groups=[]
 // Spread one full four-second pass across 120 slices. Sleep drains the
 // entire roster in order, with elapsed time taken from each saved group.
 const wheel=Array.from({length:120},()=>[])
 for(const [index,site] of sites.entries()){
  if(!['shambler','brute','static'].includes(site.type)&&!site.slots)continue
  const id=site.slots?'den/'+site.index:site.id,origin=site.origin??={x:site.x,z:site.z}
  const r=roam[id]??={...origin,type:site.type,at:L.at,rest:L.at+12+index%53,seed:records.packSeed^Math.imul(index+1,2654435761)}
  if(site.slots)site.patrol=r
  else{site.x=r.x;site.z=r.z}
  const size=site.slots?.length??(r.type==='shambler'?count(origin,records.packSeed):1)
  site.size=size
  if(records[id]){records[id+'/0']??=records[id];delete records[id]}
  const ids=Array.from({length:size},(_,i)=>id+'/'+i)
  if(site.slots)for(const [i,slot] of site.slots.entries()){
   const id=ids[i]
   const q=slot.record=records[id]??={x:slot.x,z:slot.z,hp:species[r.type].hp,facing:0,id}
   if(slot.until>READY+L.at){q.hp=0;q.until=slot.until-READY}
   if(slot.m?.hp>0)rememberAnimal(slot.m,p)
  }
  const group={site,r,origin,ids,spec:species[r.type],pack:[]}
  wheel[groups.length%wheel.length].push(group)
  groups.push(group)
 }
 let cursor=Math.floor(L.at*30)
 return (p,asleep,injure)=>{
  const end=Math.floor(L.at*30)
  if(asleep||end-cursor>=wheel.length){
   simulate(groups,asleep,injure)
   cursor=end
  }else while(cursor<end)simulate(wheel[cursor++%wheel.length],false,injure)
 }
 function simulate(batch,asleep,injure){
  for(const {site,r,origin,ids,spec,pack} of batch){
   const dt=L.at-r.at
   if(dt<=0)continue
   r.at=L.at
   const live=!asleep&&(site.slots?site.slots.some(slot=>slot.m?.active):list.some(m=>m.active&&m.home===site))
   if(live&&(site.slots?site.slots.some(({m})=>m?.chase||m?.retaliate):list.some(m=>m.home===site&&(m.chase||m.retaliate))))continue
   if(L.at<p.torClearUntil&&inTor(origin.x,origin.z,50))continue
   pack.length=0
   for(const id of ids)if(records[id])pack.push(records[id])
   const remote=asleep||!live&&dist(p,r)>releaseRange
   if(remote)for(const [i,id] of ids.entries()){
    let q=records[id]
    if(q?.hp||q?.until>L.at)continue
    const x=r.x+1.65*Math.sin(i*2.4)*(i?1:0),z=r.z+1.65*Math.cos(i*2.4)*(i?1:0)
    if(!clear(p,phys,r,x,z))continue
    const fresh={id,x,z,hp:spec.hp,last:L.at,track:0,shot:false,facing:origin.x*.554}
    if(q)Object.assign(q,fresh)
    else{q=records[id]=fresh;pack.push(q)}
   }
   if(!live&&pack.length&&!pack.some(q=>q.hp))continue
   if(remote&&pack.length&&encounter(p,r,pack,spec,injure))r.rest=L.at+4
   else if(!(r.rest>L.at))travel(p,phys,r,origin,.47*dt)
   if(!site.slots){site.x=r.x;site.z=r.z}
   else for(const [i,slot] of site.slots.entries()){
    const q=records[ids[i]]
    if(!q.hp&&q.until)slot.until=READY+q.until
    if(slot.m){slot.m.sx=r.x+slot.x-origin.x;slot.m.sz=r.z+slot.z-origin.z}
   }
   if(live)continue
   for(const q of pack){
    if(!q.hp)continue
    const slot=site.slots?.[ids.indexOf(q.id)]
    const target=slot&&!r.goal?.pursuit?{x:r.x+slot.x-origin.x,z:r.z+slot.z-origin.z}:r
    for(let left=dt*.97;left>0;left--){
     const d=dist(q,target)
     if(d<1.21)break
     const f=Math.min(1-1.2/d,left/d,1/d),x=q.x+(target.x-q.x)*f,z=q.z+(target.z-q.z)*f
     if(!clear(p,phys,q,x,z))break
     q.facing=Math.atan2(x-q.x,z-q.z);q.x=x;q.z=z;q.last=L.at
    }
   }
  }
 }
}
export function rememberAnimal(m,p){
 const q=m.slot?.record
 if(!q)return
 q.x=m.x;q.z=m.z;q.facing=m.facing;q.shot=m.shot;q.last=p.elapsed
 if(m.hp<=0&&q.hp>0)q.until=p.elapsed+270
 q.hp=Math.max(0,m.hp)
}
