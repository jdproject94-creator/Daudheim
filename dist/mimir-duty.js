// Expeditions are ordinary road crews with a fixed home and an off-road
// assignment. Only the assignment and metres travelled belong in the save.
import {dist,hourSeconds,daySeconds} from './sector.js'
import {arriveTired,rested} from './individuals.js'
import {unload} from './provisions.js'
import {cartridge,cartridgeRow,mimirLabs,validStudy} from './survey-cartridge.js'
import {readingSeconds as reading,rescueSeconds} from './mimir-work.js'
import {stations,surveys} from './mimir-routes.js'
const {min,max,atan2,PI}=Math
const surveySpeed=1.25,searchSpeed=1.65
export function dutySpeed(s){
 const d=s.mimir
 if(d.phase!=='outbound'&&d.phase!=='return')return 0
 return d.kind==='search'&&!d.escorting?searchSpeed:surveySpeed
}
const routes=new Map()
for(const targets of Object.values(surveys))for(const target of targets){
 const points=[],{line}=target
 let length=0
 for(let i=0;i<line.length;i+=2){
  const q={x:line[i],z:line[i+1]}
  if(i)length+=dist(q,points.at(-1))
  points.push({...q,at:length})
 }
 routes.set(target.site,{...target,length,points})
}

export function stationLabs(L,init){
 for(const [i,origin] of mimirLabs.entries()){
  const name=['Station','Polar','Thermal'][i]
  let pair
  for(const kind of ['survey','search']){
   let s=L.squads.find(o=>o.origin===origin&&o.mimir?.kind===kind)
   if(!s){
    const search=kind==='search'
    s={id:L.squads.length,origin,unit:name+(search?' Search':' Survey'),team:search?3:5,ally:true,
     wait:0,shift:0,red:0,brake:0,met:false,mimir:{kind,phase:'rest',serial:0,ready:L.at+18+30*i}}
    init(s)
    L.squads.push(s)
   }
   if(s.hp)s.order??={kind,from:origin,to:origin}
   if(pair){pair.mimir.partner=s.id;s.mimir.partner=pair.id}
   pair=s
  }
 }
}

// The rear guard follows the researchers. Reverse the file in place on the
// way home, so nobody has to walk through the group at a narrow approach.
function spacing(s,i){
 return 1.85*(i===0?0:i===1?s.members.length-1:i-1)
}
export function dutyPosition(s,i,out){
 const d=s.mimir,search=d.kind==='search'
 if(d.phase==='rest'){
  const [x,z]=stations[s.origin][i+(search?4:0)]
  out.x=x;out.z=z;out.angle=i*PI/2
  return out
 }
 const {x,z,points}=routes.get(d.site)
 const at=max(0,d.at-spacing(s,i))
 let j=1
 while(j<points.length-1&&at>points[j].at)j++
 const a=points[j-1],b=points[j],t=(at-a.at)/(b.at-a.at)
 out.x=a.x+(b.x-a.x)*t;out.z=a.z+(b.z-a.z)*t
 out.angle=atan2(b.x-a.x,b.z-a.z)+(d.phase==='return'?PI:0)
 if(d.phase==='study'){
  if(i>=2)out.angle=atan2(x-out.x,z-out.z)
  else if(i===1)out.angle+=PI
 }
 return out
}

// Lab archives retain the most recent receipt for each site, never an
// additional lootable copy. A field receipt stays physically on the detail.
export function deliverStudy(p,data,party=null){
 if(!validStudy(data))return false
 if(party){
  const d=party.mimir
  if(!party.hp||d?.kind!=='search'||d.phase==='rest')return false
  const cargo=d.cargo??=[]
  if(cargo.some(q=>q.id===data.id))return false
  cargo.push(data)
 }else{
  const L=p.life,archive=L.studies??={}
  archive[data.site]={...data,received:L.at}
 }
 return true
}

export function dutyDeath(L,s,i){
 const d=s.mimir,q=s.members[i]
 d.replace=L.at+daySeconds
 if(d.phase==='rest')return
 // One instrument per survey. A dead researcher leaves only the readings
 // already committed to it. The next scientist cannot recreate that item.
 if(i>=2&&d.recording){
  q.salvage??=[]
  q.salvage.push(cartridgeRow(d.recording))
  delete d.recording
  d.lost=true
 }
 if(!s.hp&&d.cargo?.length){
  q.salvage??=[]
  q.salvage.push(...d.cargo.splice(0).map(cartridgeRow))
 }
}
export function refitDue(L,s){
 const d=s.mimir
 if(!(d.replace<=L.at)||s.combat>L.at)return false
 if(d.phase==='rest')return true
 if(s.hp)return false
 // A missing crew's case remains open through its search. Replacements
 // are new people at the lab, never a revival at the point of death.
 if(d.kind==='search')return true
 const other=L.squads[d.partner]
 return d.searched&&(!other.hp||other.mimir.phase==='rest')||L.at>d.due+daySeconds
}
function depart(L,s,route,id){
 const d=s.mimir
 Object.assign(d,{id,site:route.site,label:route.label,phase:'outbound',at:0,progress:0,steps:0,travelled:0,
  lost:false,searched:false,escorting:false})
 d.due=L.at+2*route.length/surveySpeed+3*reading+hourSeconds

}
function home(p,s){
 const L=p.life,d=s.mimir
 if(d.recording){deliverStudy(p,d.recording);delete d.recording}
 for(const data of d.cargo?.splice(0)||[])deliverStudy(p,data)
 arriveTired(s,d.travelled)
 unload(L,s)
 d.phase='rest';d.home=L.at
 d.ready=L.at+(d.kind==='search'?1:2)*hourSeconds
}
function launch(p,s,other,report){
 const L=p.life,d=s.mimir,trip=other.mimir
 if(L.at<d.ready||s.members.some(q=>!q.hp))return
 if(d.kind==='survey'){
  const choices=surveys[s.origin],route=routes.get(choices[d.serial%choices.length].site)
  depart(L,s,route,s.origin+'-'+(++d.serial))
 }else{
  if(trip.phase==='rest'||trip.searched||L.at<trip.due)return
  trip.searched=true
  depart(L,s,routes.get(trip.site),trip.id)
  d.unit=other.unit
  report(L,s,other.unit+' is overdue. Checking the route to '+trip.label+'.',s.origin,true)
 }
}
function recover(p,s){
 const d=s.mimir
 for(const body of p.drops||[]){
  if(!body.human||body.until<=p.life.at||dist(body,s)>9)continue
  const i=body.list.findIndex(([key,,,meta])=>key===cartridge&&meta?.study?.id===d.id)
  if(i>=0&&deliverStudy(p,body.list[i][3].study,s)){
   body.list.splice(i,1)
   return
  }
 }
}
export function awaitingRescue(s,at){
 const d=s.mimir
 return d?.phase==='stranded'&&at<rescueDeadline(d)
}
function rescueDeadline(d){
 return d.due+routes.get(d.site).length/searchSpeed+2*hourSeconds
}
function surveyStep(L,s,other,dt,route){
 const d=s.mimir,r=other.mimir
 if(d.phase==='rescue'){
  if(other.hp&&r.phase==='rescue'&&r.id===d.id)return
  d.phase='return'
 }
 if(!d.escorting&&!s.members[0].hp&&!s.members[1].hp){
  // Wait for a physical rendezvous. Try to get home independently
  // if even the relief detail fails to make contact.
  if(L.at<rescueDeadline(d)){d.phase='stranded';return}
  d.phase='return'
 }
 if(d.lost||!s.members[2].hp&&!s.members[3]?.hp)d.phase='return'
 if(d.phase==='study'){
  d.progress=min(3*reading,d.progress+dt)
  const steps=Math.floor(d.progress/reading)
  if(steps>d.steps){
   d.steps=steps
   d.recording={id:d.id,site:d.site,label:d.label,lab:s.origin,steps}
  }
  if(steps===3)d.phase='return'
 }else if(d.phase==='outbound'){
  d.at=min(route.length,d.at+dt*surveySpeed)
  if(d.at===route.length)d.phase='study'
 }
}
function searchStep(p,s,other,dt,route){
 const L=p.life,d=s.mimir,trip=other.mimir
 recover(p,s)
 const missing=trip.id===d.id&&trip.phase!=='rest'
 if(!missing){d.phase='return';return}
 if(d.phase==='rescue'){
  if(!other.hp){d.phase='outbound';return}
  if(other.combat>L.at||other.brake>0)return
  d.progress=min(rescueSeconds,d.progress+dt)
  if(d.progress>=rescueSeconds){
   d.escorting=trip.escorting=true
   d.phase=trip.phase='return'
  }
 }else if(d.phase==='outbound'){
  if(other.hp){
   // Approach the last surviving member along the line. Clamp even the
   // four-second sleep step so the searchers cannot walk past them.
   let rear=0
   for(let i=1;i<other.members.length;i++)if(other.members[i].hp)rear=max(rear,spacing(other,i))
   const meet=min(route.length,max(0,trip.at-rear-1.5+(s.members[0].hp?0:spacing(s,1))))
   if(d.at<meet){d.at=min(meet,d.at+dt*searchSpeed);return}
   if(other.combat>L.at||dist(s,other)>10)return
   d.phase=trip.phase='rescue'
   d.progress=trip.progress=0
  }else if(d.at>=route.length)d.phase='return'
  else d.at=min(route.length,d.at+dt*searchSpeed)
 }
}
export function advanceDuty(p,s,dt,urgent,report){
 const L=p.life,d=s.mimir,other=L.squads[d.partner],trip=other.mimir
 s.brake=max(0,s.brake-dt)
 if(s.brake||s.combat>L.at)return
 if(d.phase==='rest'){
  if(!s.hungry&&!s.thirsty)rested(s,dt)
  if(!urgent)launch(p,s,other,report)
 }else{
  const route=routes.get(d.site),search=d.kind==='search'
  const before=d.at
  if(urgent&&!search&&['study','outbound'].includes(d.phase))d.phase='return'
  if(search)searchStep(p,s,other,dt,route)
  else surveyStep(L,s,other,dt,route)
  if(d.phase==='return'){
   const escort=d.escorting&&other.hp&&trip.id===d.id&&trip.phase==='return'
   const speed=dutySpeed(s)
   // Wait for the slower party, with the search detail in front.
   const limit=escort?trip.at-(search?10:-5):0
   d.at=max(0,min(d.at,max(limit,d.at-speed*dt)))
  }
  d.travelled+=Math.abs(d.at-before)
  if(d.phase==='return'&&!d.at)home(p,s)
 }
 dutyPosition(s,0,s)
}
