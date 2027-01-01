import {personalNote} from './personal-history.js'
import {dist,publicFaction} from './sector.js'
import {outlaws,banners,callsign,postLifetime} from './allegiances.js'
import {campSites,campsById} from './camp-sites.js'
import {branch} from './field-path.js'
import {begin} from './field-detours.js'
import {fieldSession,incident,exposure} from './field-history.js'
import {rivals,casualty} from './field-command.js'
import {releaseRange} from './ranging.js'
import {dry} from './provisions.js'
import {issueFor,roadIssue,spendRounds,recoverRifle} from './field-issue.js'
import {addRemains,emptyPack} from './scavenging.js'

export function fallenPost(p,h,i,q,source,team){
 const {at}=p.life,rifle=issueFor(i,h.team),name=callsign(h,i)
 q.hp=0;q.until=at+postLifetime(h.team)
 casualty(p.life,h.team,team)
 const event=incident(p,'Killed',q,name,q,source)
 if(!p.drops||at+235<=p.elapsed)return
 const list=[]
 recoverRifle(list,rifle,q,8);emptyPack(q,list)
 addRemains(p,{incident:event,x:q.x,z:q.z,facing:q.facing,name,team:h.team,rifle,list,human:true,personalNote:personalNote(q),type:h.type,born:at,until:at+235})
}
function recruit(p,air){
 const L=p.life,choices=[]
 let count=L.runners?.filter(r=>p.factions.states[r.id]?.trip?.air===air.id).length||0
 for(const s of L.squads){
  if(s.sortie?.air===air.id){count++;continue}
  if(!outlaws.includes(s.team)||!s.hp||s.sortie||s.wait||s.combat>L.at||s.holdup||s.order?.until||s.escape>L.at||s.members.some(q=>q.cargo))continue
  const d=dist(s,air)
  if(d<205)choices.push({s,d})
 }
 if(count>=3)return
 for(const h of campSites){
  if(L.bases[h.id]?.withdraw||L.bases[h.id]?.taken||L.bases[h.id]?.contested||dist(h,air)>205)continue
  const seats=[]
  for(let i=0;i<h.count;i++){
   const id=h.id+'-'+i,q=p.factions.states[id]
   if(q?.hp)seats.push({h,i,id,q,d:dist(q,air)})
  }
  if(seats.length<2||seats.some(a=>a.q.trip))continue
  const candidate=seats.find(a=>a.d<205&&!a.q.cargo&&!(a.q.track>L.at)&&!dry(a.q))
  if(candidate)choices.push(candidate)
 }
 // Plan at most one approach per survey. A crew can hear the aircraft
 // nearby, but needs a clear view of the flare from farther away.
 for(const a of choices.sort((a,b)=>a.d-b.d)){
  if(a.d>138&&!exposure(p,a.s||a.q,air))continue
  if(air.unreachable?.includes(a.h?.id??a.s.id))continue
  if(a.d>2.2*(air.until-L.at-10))continue
  if(a.s){
   if(!begin(L,a.s,'mule',air,null,air.until-L.at)){(air.unreachable??=[]).push(a.s.id);return}
   a.s.sortie.air=air.id
  }else{
   const path=branch(a.q,air,false)
   if(!path){(air.unreachable??=[]).push(a.h.id);return}
   const {h,i,id,q}=a
   q.trip={air:air.id,path,trace:[{x:q.x,z:q.z}]}
   L.runners??=[]
   L.runners.push({id,home:h.id,i})
  }
  return
 }
}
function walk(q,trip,live,dt){
 const point=trip.path[0]
 if(!point)return
 const d=dist(q,point)
 if(d<.86){
  if(trip.path.length>1)trip.trace.push(point)
  if(trip.returning||trip.path.length>1)trip.path.shift()
 }else if(!live){
  const f=Math.min(1,dt*2.36/d)
  q.facing=Math.atan2(point.x-q.x,point.z-q.z)
  q.x+=(point.x-q.x)*f;q.z+=(point.z-q.z)*f
 }
}
function clash(p,units,injure){
 const L=p.life
 for(const a of units){
  if(!a.q.hp||a.live||a.q.nextBurst>L.at||dry(a.q))continue
  const b=units.find(b=>b.q.hp&&!b.live&&(a.h||b.h)&&rivals(a,b,L)&&dist(a.pos,b.pos)<27&&exposure(p,a.pos,b.pos))
  if(!b)continue
  a.busy=b.busy=true
  a.q.nextBurst=L.at+4
  spendRounds(a.q,a.h?issueFor(a.i,a.team):roadIssue(a.s,a.i),2)
  L.seed=(Math.imul(1664525,L.seed)+1013904223)>>>0
  const roll=L.seed/4294967296
  if(roll>.74*exposure(p,a.pos,b.pos))continue
  const damage=35+roll*32
  if(b.h){
   b.q.hp-=damage
   if(b.q.hp<=0)fallenPost(p,b.h,b.i,b.q,a.q,a.team)
  }else injure(p,b.s,b.i,damage,a.team,a.q)
 }
}
export function advanceMule(p,dt,asleep,locate,injure){
 const L=p.life,state=p.cacheState,air=state?.air
 if(!air&&!L.runners?.length&&!L.mule)return
 const valid=air&&!air.claimedBy&&air.until>L.at&&state.ledger?.[air.id]?.list?.length!==0
 const world=fieldSession(p)
 if(valid&&!(air.survey>L.at)){
  air.survey=L.at+3
  air.sortie??=L.at
  L.mule=air.id
  recruit(p,air)
 }
 const units=[]
 for(let j=(L.runners?.length||0)-1;j>=0;j--){
  const {id,home,i}=L.runners[j],h=campsById.get(home),q=p.factions.states[id],trip=q?.trip
  if(!q?.hp||!trip||!h){if(q)delete q.trip;L.runners.splice(j,1);continue}
  if(!trip.returning&&(!valid||trip.air!==air.id)){
   trip.returning=true;trip.path=trip.trace.reverse();trip.trace=[]
  }
  const live=!asleep&&world?.guards.find(m=>m.active&&m.data===q)
  if(!(q.nextBurst>L.at))walk(q,trip,live,dt)
  if(!trip.path.length){delete q.trip;L.runners.splice(j,1);continue}
  if(!trip.returning)units.push({q,i,h,id,team:h.team,pos:live||q,live})
 }
 if(!valid&&!L.mule)return
 for(const s of L.squads){
  const duty=s.sortie?.kind==='mule'
  if(duty&&(!valid||s.sortie.air!==air.id)){s.sortie.until=L.at;continue}
  if(!valid||!s.hp||Math.abs(s.x-air.x)>39||dist(s,air)>39)continue
  for(let i=0;i<s.members.length;i++){
   const q=s.members[i]
   if(!q.hp)continue
   const live=!asleep&&world?.road.find(m=>m.active&&m.record===q)
   units.push({s,i,q,id:'road/'+q.mind.key,team:s.team,pos:live||locate(s,i),live,duty})
  }
 }
 if(!valid){delete L.mule;return}
 if((asleep||dist(p,air)>releaseRange+27)&&!(air.volley>L.at)){
  air.volley=L.at+1
  clash(p,units,injure)
 }
 if(L.at-air.sortie<16)return
 const looter=units.find(a=>(a.h||a.duty)&&a.q.hp&&!a.busy&&!(a.q.nextBurst>L.at)&&!(a.s?.combat>L.at)&&
  !a.live?.target&&!a.live?.hit&&!a.live?.battle?.plan&&dist(a.pos,air)<3.5)
 const blocks=m=>m.active&&m.hp&&m.team!==looter.team&&dist(m,air)<13
 if(!looter||!asleep&&(dist(p,air)<8||world?.guards.some(blocks)||world?.road.some(blocks))||
    units.some(a=>a.q.hp&&a.team!==looter.team&&dist(a.pos,air)<13)){
  air.hold=0;delete air.contender;return
 }
 if(air.contender!==looter.id){
  air.hold=0;air.contender=looter.id
  if(!asleep&&dist(p,air)<75&&!(air.warned>L.at)){
   world?.notify?.(publicFaction(banners[looter.team])+'  /  Taking the Mule Drop')
   air.warned=L.at+20
  }
 }
 air.hold+=dt
 if(air.hold<10)return
 const cargo=state.ledger?.[air.id]?.list??air.manifest
 if(!cargo?.length)return
 air.claimedBy=banners[looter.team];air.carrierId=looter.id
 looter.q.cargo=cargo
 state.ledger[air.id]={list:[],at:L.at}
 delete air.manifest
 incident(p,'Mule Drop taken',air,air.claimedBy,looter.q)
}
