// Sleep listens to the same finite spans as live boots. Missing stretches
// in the water, the corners and the ends of a wire are real gaps.
import {friendly} from './allegiances.js'
import {rivals} from './field-command.js'
import {begin} from './field-detours.js'
import {dist} from './sector.js'
import {fieldSession} from './field-history.js'
import {advanceLife,fieldPoint,sortieSpeed} from './roadlife.js'
import {sweepWire} from './wire-contact.js'
const {abs,min,max,hypot}=Math
const operative={team:3}

export function unsafeRest(p,site){
 if(p.alert>0||p.hurt>0||p.emission||p.reload||p.fall||p.hp<=0)return 'Wait for the all clear'
 const L=p.life,b=L?.bases?.[site?.id]
 if(!L)return 'Wait for the all clear'
 if(b&&!friendly(b.owner))return 'Hostile camp'
 if(b&&(b.contested||b.attacker!=null))return 'Camp under attack'
 const centre=b?site:p,world=fieldSession(p)
 for(const list of [world?.road,world?.guards])if(list?.some(m=>m.active&&m.hp>0&&rivals(m,operative,L)&&dist(m,centre)<(b?24:15)))return 'Hostiles nearby'
 if(L?.squads?.some(s=>s.hp&&rivals(s,operative,L)&&dist(s,centre)<(b?24:15)))return 'Hostiles nearby'
}

// A free patrol can exploit an exposed approach. Leave committed raids,
// withdrawals, escorts, robberies, engagements and retreat orders alone.
export function challengeCamp(L,s,h){
 const b=L?.bases?.[h.id]
 if(!b||!friendly(b.owner)||!s?.hp||!s.members||!rivals(s,{team:b.owner},L)||s.sortie||s.mimir||s.wait||s.holdup||
    s.heldBy!=null||s.ambush!=null||s.combat>L.at||s.escape>L.at||s.order?.until||s.order?.kind==='recover'||
    s.members.length!==2||!s.members.every(q=>q.hp)||s.lastCamp===h.id&&s.retry>L.at)return
 if(begin(L,s,'raid',{x:h.x,z:h.z+2.6},h.id,142)){
  s.lastCamp=h.id;s.retry=L.at+480;L.watchAt=L.at
 }
}

// Travel advances in the ordinary four-second batches away from the
// perimeter. Only the few metres around a real wire need a finer clock.
// No encounter roll, roster edits or synthetic attackers.
export function sleepWatch(p,h,until){
 const L=p.life,world=fieldSession(p),posts=h.lines||[]
 const probes=[],owner={team:L.bases[h.id].owner}
 try{
  while(until-L.at>1e-7){
   let dt=min(4,until-L.at)
   probes.length=0
   for(const s of L.squads){
    if(!s.hp||!rivals(s,owner,L)||abs(s.x-h.x)>45||abs(s.z-h.z)>45)continue
    for(const [i,q] of s.members.entries()){
     if(!q.hp)continue
     const a=fieldPoint(s,i)
     probes.push({s,i,q,a})
     for(const l of posts){
      const gap=abs((l.axial?a.x:a.z)-l.fixed),end=abs((l.axial?a.z:a.x)-l.centre)-l.half
      if(end>14||gap>14||s.wait||s.sortie?.rest)continue
      // Land on the actual contact time on a straight raid leg.
      const goal=s.sortie?.path?.[0],leg=goal&&dist(s,goal)
      const marching=leg>0&&!s.brake&&!(s.combat>L.at)&&!(s.bank>0)&&s.heldBy==null
      const v=marching?sortieSpeed(s,L.at)*(l.axial?goal.x-s.x:goal.z-s.z)/leg:0
      const hit=v?(l.fixed-(l.axial?a.x:a.z))/v:0
      if(hit>1e-6&&hit<=dt&&end<5)dt=hit
      else if(gap<1&&end<1)dt=min(dt,.125)
      else dt=min(dt,max(.25,max(end,gap)/3))
     }
    }
   }
   advanceLife(p,dt,true)
   let first
   for(const {s,i,q,a} of probes){
    if(!s.hp||!q.hp||s.members[i]!==q||!rivals(s,owner,L))continue
    const b=fieldPoint(s,i)
    // A replacement, changed formation or transfer is not a footstep.
    const length=hypot(b.x-a.x,b.z-a.z)
    if(length<1e-7||length>dt*3+.15)continue
    for(const line of posts){
     const hit=sweepWire(line,a,b)
     if(hit&&(!first||hit.t<first.t))first={...hit,line,s,i}
    }
   }
   if(first){
    const {s}=first
    challengeCamp(L,s,h)
    // A short nap can end inside the live pose cache window. Resume the
    // same squad at the wire, never at its pre-sleep coordinates.
    for(const [i,q] of s.members.entries())if(q.hp){
     const pos=fieldPoint(s,i)
     Object.assign(q,{x:pos.x,z:pos.z,facing:pos.angle,at:L.at})
    }
    return {...first,site:h,at:L.at}
   }
   const b=L.bases[h.id]
   if(b.contested||b.attacker!=null||b.owner!==owner.team)return {site:h,at:L.at}
  }
 }finally{
  if(world)world.sleeping=false
 }
}
