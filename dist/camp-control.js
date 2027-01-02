import {watchCamps} from './camp-watch.js'
import {banners} from './allegiances.js'
import {fieldSession,exposure,incident} from './field-history.js'
import {fallenPost} from './mule-trail.js'
import {candidates} from './field-jobs.js'
import {reportRoadKill} from './bounties.js'
import {neighbors} from './life-native.js'
import {campRadius,campSites,campsById,reliefSeconds} from './camp-sites.js'
import {rivals} from './field-command.js'
import {releaseRange} from './ranging.js'
import {dist} from './sector.js'
import {dry} from './provisions.js'
import {issueFor,roadIssue,spendRounds} from './field-issue.js'
const {min,max,abs}=Math
const inside=(q,h)=>abs(q.x-h.x)<=campRadius&&abs(q.z-h.z)<=campRadius&&dist(q,h)<=campRadius
const teams=Array.from({length:8},(_,team)=>({team}))
export function prepareCamps(L){
 L.bases??={}
 for(const h of campSites)L.bases[h.id]??={owner:h.team,attacker:null,contested:false,progress:0,
  player:false,waiting:0,hold:0,taken:false,sent:true}
}
export function campSeat(s,i){
 const d=s.sortie
 if(!d?.rest||i>=2)return
 return campsById.get(d.home)?.seats?.[i]
}
// An abstract fight only runs beyond streaming range. Both sides spend
// ammunition and damage the same records used to materialize them later.
function exchange(p,h,b,s,guards,injure,roll){
 const L=p.life
 if(L.at<(b.volley||0)||!guards.length)return
 b.volley=L.at+4.5
 const i=s.members.findIndex(m=>m.hp&&!dry(m))
 const guard=guards[0].record
 const aim=fieldSession(p)?.locate
 const first=s.members.findIndex(m=>m.hp)
 const view=exposure(p,aim?.(s,i>=0?i:first)||s,guard)
 if(!view)return
 s.combat=L.at+5
 if(i>=0){
  spendRounds(s.members[i],roadIssue(s,i),3)
  const hit=roll(L)<.79*view?45+roll(L)*42:0
  guard.hp=max(0,guard.hp-hit);guard.last=L.at
  if(!guard.hp){
   fallenPost(p,h,guards[0].index,guard,s.members[i],s.team)
  }
 }
 const n=s.members.findIndex(m=>m.hp)
 const shooter=guards.find(({record})=>record.hp&&!dry(record))
 if(shooter&&n>=0){
  const {record,index}=shooter
  const sight=exposure(p,record,aim?.(s,n)||s)
  if(!sight)return
  spendRounds(record,issueFor(index,h.team),2)
  if(roll(L)<.59*sight&&injure(p,s,n,19+roll(L)*26,h.team,record)){
   reportRoadKill(p,{home:h,index,team:h.team,record,x:record.x,z:record.z},s,n)
  }
 }
}
function defenders(p,h,remote){
 const ledger=p.factions?.states
 const guards=[]
 for(let i=0;i<h.count;i++){
  const key=h.id+'-'+i
  let q=ledger?.[key]
  if(q&&!q.hp&&(q.until>p.life.at||!remote||fieldSession(p)||p.life.bases[h.id].cut>p.life.at||p.life.bases[h.id].jam>p.life.at))continue
  if(q?.hp&&q.trip)continue
  if(!q?.hp){
   const pt=h.seats?.[i]||h
   q={x:pt.x,z:pt.z,hp:(h.team===7?87:96)+7*i,last:p.life.at,facing:Math.atan2(h.x-pt.x,h.z-pt.z),
    suspect:0,track:0,tx:h.x,tz:h.z}
   if(ledger&&remote)ledger[key]=q
  }
  // The assigned sentries pursue up to 43 m, then return to the same fire.
  // Do not hand their seats to a second faction while they are still alive.
  guards.push({record:q,index:i})
 }
 return guards
}
function assign(s,h,L,rest,forSeconds){
 const d=s.sortie
 if(d&&d.home!==h.id||s.wait)return
 s.sortie={home:h.id,kind:'occupy',trace:d?.trace,returnPath:d?.returnPath,back:d?.back||{x:s.x,z:s.z},rest,until:L.at+forSeconds}
}
export function advanceCamps(p,dt,asleep,spawn,injure,roll){
 const L=p.life
 // No world or player references in the save. Occupancy is rebuilt from
 // survivors, using actual feet instead of the leader waypoint near camera.
 watchCamps(p,asleep)
 let groups
 const near=(!asleep&&candidates(L)?.camps)||neighbors(L.squads,campSites,56,asleep?campRadius:-1)
 for(let i=0;i<L.squads.length;i++){
  const s=L.squads[i]
  if(!s.hp)continue
  const live=!asleep&&dist(s,p)<releaseRange
  const end=near?near.start[i+1]:campSites.length
  for(let j=near?near.start[i]:0;j<end;j++){
   const h=campSites[near?near.index[j]:j]
   if(abs(s.x-h.x)>56||abs(s.z-h.z)>56)continue
   if(!s.members.some(q=>q.hp&&inside(live&&L.at-q.at<.6?q:s,h)))continue
   groups??=new Map()
   if(!groups.has(h))groups.set(h,[])
   groups.get(h).push(s)
  }
 }
 for(const h of campSites){
  const b=L.bases[h.id],here=!asleep&&!p.concealed&&p.hp>0&&!p.inMessel&&!p.opening&&inside(p,h)
  const units=groups?.get(h)
  if(!here&&!units&&!b.progress&&b.sent&&!b.contested)continue
  const remote=asleep||dist(p,h)>releaseRange
  const participants=units?.slice()||[]
  if(here)participants.unshift(teams[3])
  const foe=a=>rivals(a,teams[b.owner],L)
  const lead=participants.find(foe)
  if(lead&&!b.taken&&!b.withdraw){
   const guards=defenders(p,h,remote)
   if(guards.length){
    if(remote&&lead.members)exchange(p,h,b,lead,guards,injure,roll)
    participants.push(teams[b.owner])
   }
  }
  if(b.attacker!=null&&!foe(teams[b.attacker])){b.attacker=null;b.progress=0}
  b.contested=!!lead&&participants.some(a=>rivals(a,lead,L))
  if(!here)b.waiting=0
  if(b.contested)continue
  if(lead){
   if(b.attacker!==lead.team){b.attacker=lead.team;b.progress=0}
   // A passing column cannot repeatedly flip a recently fought-over
   // post. A deliberate raid or the player can still claim it normally.
   const passing=!here&&b.taken&&L.at-b.changed<360&&
    !participants.some(s=>s.team===lead.team&&s.sortie?.kind==='raid'&&s.sortie.home===h.id)
   b.progress=min(1,b.progress+dt/(passing?48:12))
   if(b.progress<1-1e-8)continue
   Object.assign(b,{previous:b.owner,changes:(b.changes||0)+1,stage:0,work:0,response:L.at+145+Math.min(260,(b.changes||0)*85),cut:0,jam:0,owner:lead.team,player:here&&lead.team===3,taken:true,sent:false,
    hold:0,waiting:0,attacker:null,progress:0,changed:L.at,
    counterattack:here&&lead.team===3?'pending':null,counterattackUntil:0,warned:0})
   if(b.counterattack==='pending')b.response=0
   L.watchAt=L.at
   incident(p,'Camp taken',h,banners[lead.team])
   const garrison=units?.find(s=>!s.homeward&&!s.mimir&&s.team===lead.team&&s.members.length===2&&s.ambush==null)
   if(garrison)assign(garrison,h,L,true,136)
   continue
  }
  if(b.progress){
   b.progress=max(0,b.progress-dt/8)
   if(!b.progress)b.attacker=null
  }
  if(b.sent)continue
  b.hold+=dt
  if(here&&b.player)b.waiting+=dt
  if(!(b.jam>L.at)&&!p.emission&&(b.hold>=reliefSeconds.ordinary-1e-8||b.waiting>=reliefSeconds.onsite-1e-8)){
   if(!(b.retry>L.at)){
    b.sent=spawn(L,h,b,units,p,asleep)!==false
    b.retry=L.at+6
   }
  }
 }
}
