import {outlaws,friendly} from './allegiances.js'
import {prices} from './gear.js'
import {dry} from './provisions.js'
import {supplyInterest} from './npc-needs.js'
import {dist,safe} from './sector.js'
import {ground,underCanopy,water} from './terrain.js'
const {min,max,abs,sin,cos}=Math

// Patrol actors point at the same saved squad that fights outside live range.
// A detachment from a captured post is not a trade convoy.
const squad=a=>a.s??a
const merchant=q=>q.team===4&&q.origin==null&&q.members?.length===4
function strength(q){
 if(!q.hp||dry(q))return 0
 const a=q.mind
 return min(1,q.hp/(a?.health||100))*(.92+.2*(a?.bold??.5)-.24*(a?.fatigue||0))*
  (q.wear<36?.74:1)
}
function firepower(s){
 if(!s.members)return strength(s.record??s)
 let total=0
 for(let i=0;i<s.members.length;i++){
  // Pack carriers don't count as two extra full-strength escorts.
  total+=strength(s.members[i])*(i>=2&&merchant(s)?.36:1)
 }
 return total*(s.hungry||s.thirsty?.82:1)
}

// Keep predictions short. The point is recomputed on course changes and
// handed back to the existing route solver, never used for teleportation.
export function interceptPoint(s,target){
 const q=squad(target)
 if(!Number.isFinite(q.angle)||q.wait||q.brake>0||q.order?.until)return {x:q.x,z:q.z}
 const vx=sin(q.angle),vz=cos(q.angle)
 let lead=min(32,dist(s,q)*.65)
 while(lead>1){
  const x=q.x+vx*lead,z=q.z+vz*lead
  if(!safe(x,z)&&water(x,z)<.15)return {x,z}
  lead*=.5
 }
 return {x:q.x,z:q.z}
}

export function opposition(L,s,q){
 const fighters=firepower(s)
 let help=0,escort=firepower(q)
 for(const r of L.squads){
  if(!r.hp||r===s||r===q||r.wait)continue
  // Only groups within supporting distance. A truce is not an alliance.
  const allied=r.team===s.team,centre=allied?s:q
  if(!allied&&!friendly(r.team)||abs(r.x-centre.x)>36||abs(r.z-centre.z)>36)continue
  const weight=min(.7,(36-dist(centre,r))/24)
  if(weight<=0)continue
  if(allied)help+=weight*firepower(r)
  else escort+=weight*firepower(r)
 }
 return {fighters,available:fighters+help,escort}
}
function margin(L,s,q,d){
 if(!q.hp||q.wait||q.spoiled||q.heldBy!=null||!q.cargo||safe(q.x,q.z))return -Infinity
 let haul=0
 for(const k in q.cargo)haul+=(prices[k]||0)*max(0,q.cargo[k])
 if(!haul)return -Infinity
 const {fighters,available,escort}=opposition(L,s,q)
 if(fighters<.68)return -Infinity
 if(available<.51*escort)return -Infinity
 const cover=.38*(underCanopy(s.x,s.z)-underCanopy(q.x,q.z))
 const grade=max(-.17,min(.17,(ground(s.x,s.z)-ground(q.x,q.z))*.05))
 const committed=s.ambush!=null&&s.ambush===q.id
 // Roughly three full crates pay for one extra guard's worth of risk.
 // Bound that premium so a rich load never overrides impossible odds.
 const guard=L.escorts?.some(h=>dist(h,q)<105)?1.65:0
 return available-escort-guard+min(1.35,haul/280)+cover+grade-max(0,d-24)*.005+(committed?.24:0)+supplyInterest(s,q.cargo)
}

export function chooseAmbush(L,s){
 if(!s.hp||!outlaws.includes(s.team)||s.wait||s.combat>L.at||s.order?.kind==='recover')return null
 let best=0,target=null
 for(const q of L.squads){
  if(!merchant(q)||abs(s.x-q.x)>110||abs(s.z-q.z)>110)continue
  const d=dist(s,q)
  if(d>110)continue
  const score=margin(L,s,q,d)
  if(score<=best)continue
  // A loaded column already pulling away is a chase, not an interception.
  if(d>32&&dist(s,interceptPoint(s,q))>d+8)continue
  target=q;best=score
 }
 return target
}

export function avoidConvoy(L,actor,target){
 const first=squad(actor),second=squad(target)
 if(first.holdup&&first.holdup.target===second.id||second.holdup&&second.holdup.target===first.id)return true
 const ambusher=first.sortie?.block?first:second.sortie?.block?second:null
 if(ambusher){
  const passer=ambusher===first?second:first
  if(passer.ally&&(safe(passer.x,passer.z)||passer.escape>L.at))return true
 }
 const reverse=actor.team===4
 const raider=reverse?target:actor,merchantActor=reverse?actor:target
 if(!outlaws.includes(raider.team))return false
 const s=squad(raider),q=squad(merchantActor)
 if(!merchant(q))return false
 if(safe(merchantActor.x,merchantActor.z))return true
 if(q.heldBy===s.id&&s.holdup)return true
 // Either side may respond to a direct threat. Camp guards also defend
 // the inner perimeter regardless of the value of a passing load.
 if(s.combat>L.at||raider.home&&dist(raider.home,merchantActor)<10||
    merchantActor.target===raider||merchantActor.battle?.q===raider||
    raider.target===merchantActor||raider.battle?.q===merchantActor)return false
 return q.escape>L.at||margin(L,s,q,dist(s,q))<=0
}
