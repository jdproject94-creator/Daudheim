import {hourSeconds} from "./world-clock.js"
import {campSites} from './camp-sites.js'
import {dist} from './sector.js'
import {profile} from './camp-profile.js'
import {friendly} from './allegiances.js'
import {rivals,factionName} from './field-command.js'
import {begin} from './field-detours.js'
import {guns} from './arsenal.js'
import {issueFor,roadIssue} from './field-issue.js'
import {stores} from './provisions.js'
import {incident,exposure,fieldSession} from './field-history.js'

export const stages=['Occupied','Established','Fortified','Operational']
export {roles,profile} from './camp-profile.js'
const free=(s,L)=>s.hp&&!s.homeward&&!s.holdup&&!s.brake&&!(s.escape>L.at)&&!s.wait&&!s.sortie&&!s.mimir&&s.heldBy==null&&s.members.length===2&&
 !s.order?.until&&s.order?.kind!=='recover'&&!(s.combat>L.at)&&s.members.every(q=>q.hp)&&!(s.retry>L.at)
export function dispatch(L,h,team,range=196,defend=false){
 const list=L.squads.filter(s=>s.team===team&&free(s,L)&&dist(s,h)<range&&dist(s,h)>14).sort((a,b)=>dist(a,h)-dist(b,h))
 for(const s of list){
  if(!begin(L,s,defend?'relief':'raid',{x:h.x,z:h.z+2.6},h.id,dist(s,h)+120))continue
  s.lastCamp=h.id;s.retry=L.at+490
  return s
 }
}
// One saved roll per player-assisted capture, only once a relief crew has
// physically reached the post. Other faction raids remain ordinary A-Life.
export function scheduleCounterattack(L,b,units,h){
 if(b.counterattack!=='pending'||!b.sent||!units.some(s=>s.hp&&s.team===b.owner&&
  s.origin===h.id&&s.sortie.kind==='occupy'&&dist(s,h)<=10))return
 L.seed=(Math.imul(1664525,L.seed??0)+1013904223)>>>0
 b.counterattack=L.seed<0x40000000?'scheduled':'none'
 if(b.counterattack==='scheduled'){
  b.response=L.at+20
  b.counterattackUntil=L.at+320
 }
}
function count(p,h,b,units){
 let men=0,ammo=0,fallen=0
 function tally(q,i,s){
  if(!q?.hp){fallen++;return}
  men++;ammo+=(q.loaded??guns[s?roadIssue(s,i):issueFor(i,b.owner)].cap)+(q.reserve||0)
 }
 if(!b.taken&&!b.withdraw)for(let i=0;i<h.count;i++){
  const q=p.factions?.states?.[h.id+'-'+i]
  if(!q)tally({hp:1},i)
  else if(!q.trip)tally(q,i)
 }
 for(const s of units)if(s.team===b.owner&&s.sortie.kind==='occupy'&&dist(s,h)<=10)
  for(const [i,q] of s.members.entries())tally(q,i,s)
 b.losses=(b.losses||0)+Math.max(0,fallen-(b.lastDead||0))
 b.lastDead=fallen
 b.men=men;b.ammo=ammo
}
export function report(p,h,b,units,local){
 const L=p.life,{role,locality,number}=profile(h)
 const d=b.taken?stores(L,h.id):null
 const incoming=units.filter(s=>s.hp&&['raid','relief','delivery'].includes(s.sortie.kind))
 const block=units.find(s=>s.hp&&s.sortie.block&&s.sortie.kind==='blockade'&&!s.sortie.path.length)
 const raid=incoming.find(s=>s.sortie.kind==='raid'&&rivals(s,{team:b.owner},L))
 const warning=!!raid||b.contested
 const inbound=incoming.map(s=>[s.sortie.kind,Math.round(dist(s,h)),s.team])
 b.report={at:L.at,role,number,locality,x:h.x,z:h.z,owner:b.owner,men:b.men,ammo:b.ammo,
  block:block&&[Math.round(block.x),Math.round(block.z)],stage:b.taken?b.stage||0:2,losses:b.losses||0,changes:b.changes||0,warning,inbound,
  supplies:d&&[d.ration,d.water,d.kit,d.ammo+d.rounds+d.m43],cut:b.cut>L.at,jam:b.jam>L.at,
  withdrawn:!!b.withdraw&&!b.taken,local,helped:b.helped||0}
}
export function watchCamps(p,asleep=false,force=false){
 const L=p.life
 if(!force&&L.watchAt>L.at)return
 const elapsed=Math.min(5,Math.max(0,L.at-(L.watched??L.at)))
 L.watched=L.at;L.watchAt=L.at+3
 const posts=new Map(),relays=[]
 L.roadFactor={};L.escorts=[]
 for(const s of L.squads){
  if(!s.sortie?.home)continue
  const id=s.sortie.home
  if(!posts.has(id))posts.set(id,[])
  posts.get(id).push(s)
 }
 for(const h of campSites){
  const b=L.bases[h.id],units=posts.get(h.id)||[],{role,hub}=profile(h)
  const local=!asleep&&!p.inMessel&&!p.opening&&p.hp>0&&dist(p,h)<42&&(dist(p,h)<=10||exposure(p,p,h))
  if(!b.taken&&!local&&!(b.cut>L.at)&&!(b.jam>L.at))continue
  count(p,h,b,units)
  if(!b.taken&&b.cut>L.at&&b.jam>L.at&&!b.withdraw){
   const close=!asleep&&!p.inMessel&&p.hp>0&&dist(p,h)<=34&&dist(p,h)>10
   b.blockade=close?Math.min(50,(b.blockade||0)+elapsed):0
   if(b.blockade>=45&&b.men>0&&b.men<=Math.floor(h.count/2)){
    b.withdraw=L.at;incident(p,'Post abandoned',h,profile(h).locality)
   }
  }
  const ally=friendly(b.owner)
  if(b.taken){
   const d=stores(L,h.id),fed=d.water>=1&&d.ration>=1
   const staffed=b.men&&!b.contested&&b.attacker==null&&fed
   b.work=Math.max(0,Math.min(180,(b.work||0)+elapsed*(staffed?1:-1.5)))
   b.stage=staffed?(b.work>=150&&b.men>=2&&d.kit&&b.ammo?3:b.work>=85&&b.men>=2?2:b.work>=25?1:0):0
   if(staffed){
    for(const s of units)if(s.hp&&s.sortie.shift)s.sortie.until=Math.max(s.sortie.until,L.at+1.5*hourSeconds)
    if(ally&&role===3&&b.stage)relays.push(h)
    if(ally&&role===1&&b.stage)L.escorts.push({x:h.x,z:h.z})
   }
   const price=ally?(staffed?-.035:.045):.055
   L.roadFactor[hub]=Math.max(.88,Math.min(1.16,(L.roadFactor[hub]||1)+price))
   scheduleCounterattack(L,b,units,h)
   if(b.response&&L.at>=b.response&&!b.contested&&!p.emission){
    const last={team:b.previous}
    if(rivals(last,{team:b.owner},L)&&!units.some(s=>s.hp&&s.sortie.kind==='raid')){
     const force=dispatch(L,h,last.team)
     if(force){
      units.push(force);b.response=0
      if(b.counterattack==='scheduled')b.counterattack='dispatched'
     }else{
      b.response=(b.counterattack==='scheduled'?L.at<b.counterattackUntil:L.at-b.changed<480)?L.at+(b.counterattack==='scheduled'?30:67):0
      if(!b.response&&b.counterattack==='scheduled')b.counterattack='unavailable'
     }
    }else{b.response=0;if(b.counterattack==='scheduled')b.counterattack='cancelled'}
   }
   if(ally&&!b.men&&b.sent&&L.at>b.changed+142&&!(b.relieved>L.at)&&!units.some(s=>s.hp&&s.sortie.kind==='relief')&&!p.emission){
    dispatch(L,h,b.owner,role===6?280:175,true);b.relieved=L.at+90
   }
  }
  if(local||ally&&b.men&&!(b.jam>L.at)){
   const prior=b.report?.owner===b.owner&&b.report?.changes===(b.changes||0)&&b.report.warning
   report(p,h,b,units,!!local)
   if(!prior&&ally&&b.report.warning&&!asleep&&!(b.warned>L.at)){
    const raid=b.report.inbound.find(row=>row[0]==='raid'&&rivals({team:row[2]},{team:b.owner},L))
    fieldSession(p)?.notify?.(h.name+' · '+(raid?(raid[2]===b.previous?'Counterattack reported: ':'Incoming attack: ')+factionName(raid[2])+' · '+raid[1]+' m':'Attack reported')+' · Radio')
    b.warned=L.at+90
   }
  }
  const job=L.brief
  if(job?.home===h.id){
   if(!ally||L.at>job.until||job.changes!==b.changes)delete L.brief
   else if(!job.done&&job.raid==null&&stores(L,h.id).ration>=2&&stores(L,h.id).water>=2)delete L.brief
   else if(job.raid!=null){
    const foe=L.squads[job.raid]
    if(local&&dist(p,h)<=16&&foe?.hp&&dist(foe,h)<32)job.present=true
    if(job.present&&foe&&!foe.hp&&foe.shift===job.shift)job.done=true
   }
  }
 }
 for(const relay of relays)for(const h of campSites){
  if(h===relay||dist(h,relay)>215)continue
  const b=L.bases[h.id],units=posts.get(h.id)||[]
  if(b.jam>L.at||b.report?.at===L.at)continue
  count(p,h,b,units);report(p,h,b,units,false)
 }
}
