import {approach} from './camp-approach.js'
import {person} from './individuals.js'
import {hideouts} from './camp-sites.js'
import {dist} from './sector.js'
export function postRecord(p,h,i,spot,now){
 const ledger=p.factions.states,id=h.id+'-'+i
 let q=ledger[id]
 const hp=h.team===2?175:(h.team===7?87:96)+7*i
 if(!q?.hp){
  const pt=spot(h,i)
  if(!pt)return
  q=ledger[id]={x:pt.x,z:pt.z,hp,last:now,track:0,suspect:0,tx:h.x,tz:h.z,
   facing:Math.atan2(h.x-pt.x,h.z-pt.z)+(h.seats?0:Math.PI)}
 }
 q.born??=q.last??now
 person(q,id+'/'+q.born,hp,p.life?.camSeed)
 return q
}
export function staffPosts(p,spot,sleeping=false){
 const t=p.life.at
 for(const h of hideouts){
  const b=p.life.bases?.[h.id]
  if(b?.taken||b?.withdraw)continue
  for(let i=0;i<h.count;i++){
   const q=p.factions.states[h.id+'-'+i]
   if(q&&!q.hp&&(t<q.until||!sleeping&&dist(p,h)<27))continue
   if(q&&!q.hp&&b){
    if(b.cut>t||b.jam>t||b.nextGuard>t)continue
    const pt=approach(p,h,false,sleeping,i+Math.floor(t/6))
    b.nextGuard=t+6
    if(pt)postRecord(p,h,i,()=>pt,t)
   }else if(q?.born==null||!q.hp)postRecord(p,h,i,spot,t)
  }
 }
}
