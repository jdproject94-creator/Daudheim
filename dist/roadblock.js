import {roadblocks} from './blockade-routes.js'
import {dist,safe} from './sector.js'
import {dry} from './provisions.js'
import {outlaws} from './allegiances.js'
import {chooseAmbush,opposition} from './convoy-risk.js'
import {supplyInterest} from './npc-needs.js'

// Score the pre-cleared approaches against real legs. The rationed
// patrol can still stake out a quiet junction if no load is due soon.
export function blockade(L,s,h){
 const d=s.sortie
 if(!outlaws.includes(s.team)||!d?.shift||d.depart>L.at||s.combat>L.at||s.brake>0||s.members.every(q=>!q.hp||dry(q)))return false
 d.depart=L.at+48
 const traffic=L.squads.filter(q=>q.hp&&q.ally&&!q.mimir&&!q.origin&&!q.sortie)
 if(!traffic.length)return false
 let choice,best=-Infinity
 for(const edge of roadblocks[h.id]){
  const q=edge.path.at(-1)
  if(L.squads.some(o=>o.hp&&o.sortie?.block&&dist(o.sortie.block,q)<52))continue
  const r=edge.walk
  let score=0
  for(const a of traffic){
   const forward=a.from===edge.from&&a.to===edge.to
   if(!forward&&!(a.from===edge.to&&a.to===edge.from))continue
   const remaining=(forward?edge.at:edge.length-edge.at)-a.meters
   if(remaining<r*.83||remaining>r+310)continue
   const cargo=a.team===4&&Object.values(a.cargo||{}).some(n=>n>0)
   score=Math.max(score,(cargo?260:145)-.37*Math.abs(remaining-r-30)+(cargo?70*supplyInterest(s,a.cargo):0))
  }
  score-=r+(L.escorts?.some(o=>dist(o,q)<105)?110:0)
  if(score>best){choice=edge;best=score}
 }
 if(choice){
  const path=choice.path.slice(),q=path.at(-1)
  const back={x:s.x,z:s.z}
  const exit=d.returnPath||d.trace?.slice().reverse()||[d.back]
  s.sortie={kind:'blockade',home:h.id,block:{x:q.x,z:q.z},trace:[back],path,exit,back:d.back,until:L.at+choice.walk+230}
  return true
 }
 return false
}
export function traveller(q){
 return (q.team===3||q.team===5||q.team===6)&&q.members?.length===2&&!q.origin&&!q.mimir&&!q.sortie&&!q.wait&&!q.order?.until
}
export function watchRoad(L,s,d){
 if(d.path.length||s.combat>L.at||d.next>L.at)return
 d.next=L.at+2
 const cargo=chooseAmbush(L,s)
 let target=cargo&&dist(cargo,s)<39?cargo:null
 if(!target)for(const q of L.squads){
  if(!q.hp||!traveller(q)||dist(s,q)>34||q.escape>L.at||q.heldBy!=null||q.combat>L.at||safe(q.x,q.z)||!q.pack||!(q.pack.kit||q.pack.ration||q.pack.water))continue
  const {fighters,available,escort}=opposition(L,s,q)
  if(fighters>=.68&&available*1.35>=escort){target=q;break}
 }
 if(!target)return
 s.ambush=target.id;d.kind='intercept';d.next=L.at+16
 d.until=Math.min(d.until,L.at+22)
}
