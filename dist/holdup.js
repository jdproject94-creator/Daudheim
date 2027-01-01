import {traveller} from './roadblock.js'
import {outlaws} from './allegiances.js'
import {reportRobbery} from './bounties.js'
import {opposition} from './convoy-risk.js'
import {branch} from './field-path.js'
import {dry,spoilFreight} from './provisions.js'
import {releaseRange} from './ranging.js'
import {dist,safe} from './sector.js'

const compass=['N','NE','E','SE','S','SW','W','NW']
function notice(L,q,text){
 L.holdupNews={x:q.x,z:q.z,until:L.at+6,text:q.unit+'  /  '+text}
}
export function holdupNotice(p,onResult){
 const L=p.life
 if(!L||p.inMessel)return null
 if(L.holdups?.length)for(const id of L.holdups){
  const q=L.squads[id],s=L.squads[q?.heldBy]
  if(!s?.holdup||dist(p,q)>=85)continue
  const bearing=Math.round(Math.atan2(q.x-p.x,p.z-q.z)*4/Math.PI)
  return s.unit+' is holding up '+q.unit+'  /  '+Math.round(dist(p,q))+' m '+compass[(bearing+8)%8]
 }
 const msg=L.holdupNews
 if(!msg||msg.until<=L.at||dist(p,msg)>=85)return null
 // The tablet reads the recent result. In play, hand the one-off message
 // to the timed log so it never replaces a live bearing or cuts off mid-fade.
 if(!onResult)return msg.text
 onResult(msg)
 return null
}
// Both live sighting and distant combat use this decision. A valuable load
// may attract an attack, but only a real interception can force surrender.
export function challenge(L,s,q,locate){
 const d=s.sortie,walking=!!d?.block&&traveller(q)
 if(s.ambush!==q.id||d?.kind!=='intercept'||!outlaws.includes(s.team)||s.holdup||
    !walking&&(q.team!==4||q.origin!=null||q.members?.length!==4||q.spoiled)||q.heldBy!=null||
    s.combat>L.at||s.red>L.at||q.combat>L.at||q.escape>L.at||q.wait||q.order?.until||
    (walking?!(q.pack?.kit||q.pack?.water||q.pack?.ration):!q.cargo||!Object.values(q.cargo).some(n=>n>0))||safe(q.x,q.z)||dist(s,q)>40)return false
 const i=s.members.findIndex(m=>m.hp&&!dry(m)&&!(m.salvage?.length>=8))
 const j=q.members.findIndex((m,k)=>(walking||k>=2)&&m.hp)
 if(i<0||j<0)return false
 const {fighters,available,escort}=opposition(L,s,q)
 // Two prepared rifles have the initiative over loaded carriers. A bolder
 // escort or a nearby relief patrol will stand and fight more often.
 const nerve=q.members.find(m=>m.hp&&!dry(m))?.mind?.bold??.5
 if(fighters<.68||available*1.35<escort*(.92+.16*nerve))return false
 const lead=(s.x-q.x)*Math.sin(q.angle)+(s.z-q.z)*Math.cos(q.angle)
 if(lead< -4&&available<escort){
  q.escape=L.at+12;q.brake=0;d.until=L.at
  notice(L,q,'Escaping an ambush')
  return true
 }
 const point=locate(q,j),path=branch(s,point,false)
 if(!path||safe(point.x,point.z))return false
 // Leave room for the carrier. The second outlaw already walks 2.1 m
 // behind the lead waypoint, including when the point man has fallen.
 const from=path.at(-2)||s,end=path.at(-1),gap=dist(from,end)
 if(i===0&&gap>1.35){
  end.x+=(from.x-end.x)*1.35/gap
  end.z+=(from.z-end.z)*1.35/gap
 }
 // Stay on the existing sortie, retaining the trace used for the walk back.
 const until=L.at+36
 d.trace.push({x:s.x,z:s.z})
 d.path=path;d.until=d.next=until
 s.brake=0
 s.holdup={walking,target:q.id,i,j,robber:s.members[i].mind.key,carrier:q.members[j].mind.key,
  started:L.at,until}
 L.holdups??=[]
 L.holdups.push(q.id)
 q.heldBy=s.id
 return true
}
function release(L,s,q,robbed){
 const i=L.holdups?.indexOf(s.holdup.target)
 if(i>=0)L.holdups.splice(i,1)
 if(q?.heldBy===s.id){
  delete q.heldBy
  q.escape=L.at+(s.holdup.walking&&robbed?180:12)
  notice(L,q,robbed?(s.holdup.walking?'Supplies taken by ':'Freight stolen by ')+s.unit:'Hold-up broken off')
 }
 if(s.sortie?.kind==='intercept')s.sortie.until=L.at
 delete s.holdup
}
// Live handovers need the actual two actors, close and unobstructed. Only
// outside streaming range can the roster positions stand in for their feet.
export function advanceHoldup(p,s,asleep,urgent,locate,handover){
 const L=p.life,h=s.holdup,q=L.squads[h.target]
 const a=s.members[h.i],b=q?.members[h.j]
 if(!a?.hp||!b?.hp||a.mind?.key!==h.robber||b.mind?.key!==h.carrier||
    q.heldBy!==s.id||s.ambush!==q.id||s.sortie?.kind!=='intercept'||urgent||
    L.at>=h.until||s.combat>L.at||q.combat>L.at||s.red>L.at||dry(a)||(h.walking?!traveller(q):q.spoiled)||
    safe(q.x,q.z)||dist(s,q)>46)return release(L,s,q,false)
 let point
 if(!asleep&&(dist(p,s)<releaseRange||dist(p,q)<releaseRange)){
  point=handover?.(p,s,h.i,q,h.j)
 }else{
  const pos=locate(s,h.i)
  if(dist(pos,locate(q,h.j))<2.2)point=pos
 }
 if(!point){delete h.close;return}
 h.close??=L.at
 if(L.at-h.started<9||L.at-h.close<3)return
 let share
 if(h.walking){
  const item=['kit','ration','water'].find(k=>q.pack?.[k]>=1)
  if(item&&!(a.salvage?.length>=8)){
   q.pack[item]--
   ;(a.salvage??=[]).push([item,1,null,{spoils:true,convoy:q.unit}])
   share=[item,1]
  }
 }else share=spoilFreight(q,a,s,L.at,L)
 if(share)reportRobbery(p,s,h.i,q,h.j,point,L.at,share)
 release(L,s,q,!!share)
}
