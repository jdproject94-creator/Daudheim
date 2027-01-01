// Missing reports refer to actual saved crew identities and last recorded
// routes. A notice never reveals current coordinates or a hidden death.
import {hourSeconds} from './world-clock.js'
import {places,dist,publicFaction} from './sector.js'
import {banners} from './allegiances.js'
import {finances} from './orders.js'
import {reservedCount} from './salvage-types.js'
import {begin} from './field-detours.js'
import {fieldHealth} from './tor-return.js'

export const ALIVE_PAY=280,DEAD_PAY=100,KIT_ALLOWANCE=87
const active=c=>c&&!c.result
const desk={3:'Field operations desk',4:'Longhouse Logistics',5:'Mimir Institute',6:'Daudfolk supply desk'}
const placesById=new Map(places.map(p=>[p.id,p.name]))
export const routeName=id=>placesById.get(id)||'the next post'
export const missingCases=p=>p.life?.missingPeople||[]
const owner=(L,c)=>L.squads?.[c.squad]?.members?.find(q=>q.mind?.key===c.key)
const injured=q=>q?.hp>0&&q.hp<q.mind.health*.8
const personCase=(p,q)=>missingCases(p).find(c=>c.key===q?.mind?.key)
const pending=c=>c?.aid&&['requested','en route'].includes(c.aid.state)
export const currentMissing=p=>missingCases(p).filter(c=>active(c)&&c.noticeAt<=p.life.at)
export const closedMissing=p=>missingCases(p).filter(c=>c.result).slice(0,12)
function close(L,c,result){
 if(!active(c))return false
 c.result=result;c.closedAt=L.at
 return true
}
function prune(L){
 const rows=L.missingPeople??=[]
 const open=rows.filter(c=>active(c)||pending(c))
 const closed=rows.filter(c=>c.result&&!pending(c)).sort((a,b)=>b.closedAt-a.closedAt).slice(0,12)
 L.missingPeople=[...open,...closed]
}
export function registerMissing(L,s,q,reason,playerCaused=false){
 if(!s?.ally||!desk[s.team]||!q?.mind||q.crossedAt!=null)return
 const existing=L.missingPeople?.find(c=>c.key===q.mind.key)
 if(playerCaused){
  if(existing&&active(existing))close(L,existing,'invalid')
  q.mind.missingClosed=true
  return
 }
 if(existing){if(!q.hp)existing.deadAt=L.at;return existing}
 if(q.mind.missingClosed||L.missingNext>L.at)return
 const rows=L.missingPeople??=[]
 if(rows.filter(c=>active(c)||pending(c)).length>=4)return
 // Do not let early casualties occupy every search slot for days.
 if(reason!=='delay'&&rows.filter(c=>active(c)&&c.reason!=='delay').length>=2)return
 const c={id:'missing-'+q.mind.key,key:q.mind.key,name:q.name,unit:s.unit,team:s.team,squad:s.id,
  from:s.from,to:s.to,at:L.at,noticeAt:L.at+45,until:L.at+12*hourSeconds,
  requester:desk[s.team],faction:publicFaction(banners[s.team])}
 // reason is deliberately not in the public notice. It is actual simulation evidence.
 c.reason=reason
 rows.unshift(c);q.mind.missingClosed=true;L.missingNext=L.at+hourSeconds/2
 return c
}
export function missingInjury(L,s,q,points,playerCaused=false){
 if(!(points>0)||!q?.mind)return
 if(playerCaused){if(q.hp<q.mind.health*.8||L.missingPeople?.some(c=>active(c)&&c.key===q.mind.key))registerMissing(L,s,q,'injury',true);return}
 if(q.hp===0||q.hp<q.mind.health*.45)registerMissing(L,s,q,q.hp?'injury':'lost')
}
export function missingReturned(L,s){
 for(const c of L.missingPeople||[]){
  if(c.squad!==s.id||!(active(c)||pending(c)))continue
  const q=owner(L,c)
  if(q?.hp>0&&q.crossedAt==null){
   if(active(c))close(L,c,'returned')
   if(pending(c))c.aid.state='returned'
  }
 }
}
// Attach this only to the original actor's actual body. No substitute body,
// loot item duplication or omniscient identity confirmation.
export function missingBodyDeadline(L,q){return L.missingPeople?.find(c=>active(c)&&q?.mind?.key===c.key)?.until||0}
export function bindMissingBody(p,body,q){
 const c=personCase(p,q)
 if(!body?.human||!c||!active(c)||q.hp!==0)return
 body.muninnData={id:c.id,key:c.key,name:c.name,faction:c.faction,unit:c.unit,at:p.life.at}
 body.until=Math.max(body.until,c.until)
}
function pay(p,c,result,amount,allowance=0){
 if(!active(c)||!Number.isFinite(p.credits)||!Array.isArray(p.ledger)||!p.climate)return false
 close(p.life,c,result);c.paid=amount+allowance
 finances(p,'Missing person · '+c.name,amount)
 if(allowance)finances(p,'Trauma kit allowance · '+c.name,allowance)
 return true
}
export function recoverMuninn(p,body){
 const data=body?.muninnData
 const c=data&&missingCases(p).find(c=>c.id===data.id&&c.key===data.key)
 if(!active(c)||!p.drops?.includes(body)||body.until<=p.elapsed||dist(p,body)>4.5||!body.human||body.dataRecovered)return false
 if(!pay(p,c,'deceased',DEAD_PAY))return false
 c.evidence={...data};body.dataRecovered=true
 return true
}
function exactContact(p,contact){
 const m=contact?.actor,q=m?.record,s=m?.s
 if(!m?.active||!m.road||m.guard||m.arrival||!m.ally||!q?.hp||!s?.members?.includes(q)||q.crossedAt!=null||
  !Number.isFinite(m.x+m.z)||dist(p,m)>3.5||p.inMessel||p.hp<=0||s.combat>p.elapsed)return null
 const c=personCase(p,q)
 return c&&c.squad===s.id?{c,q,s,m}:null
}
export function missingContact(p,contact){
 const hit=exactContact(p,contact)
 if(!hit||!active(hit.c))return null
 return {...hit,injured:injured(hit.q),canTreat:(p.kit||0)-reservedCount(p,'kit')>0}
}
function heal(q,s,m){
 q.hp=q.mind.health;s.hp=fieldHealth(s)
 if(m&&m.record===q)m.hp=q.hp
}
export function contactMissing(p,contact,action='locate'){
 const hit=missingContact(p,contact)
 if(!hit)return null
 const {c,q,s,m,canTreat}=hit
 if(!hit.injured){
  if(!pay(p,c,'alive',ALIVE_PAY))return null
  return {line:s.mimir?.phase==='stranded'?'I’m waiting for a way back. Tell Mimir I’m alive.':s.wait?'I’m resting here. Send word.':s.resupply?'We ran short. I can still travel.':'Still alive. Let the desk know.',paid:c.paid}
 }
 if(action==='locate')return {line:'I’m hurt. Got a trauma kit?',choice:true}
 if(action==='treat'){
  if(!canTreat||!pay(p,c,'treated',ALIVE_PAY,KIT_ALLOWANCE))return null
  p.kit--;heal(q,s,m)
  return {line:'That’ll do. I can move again.',paid:c.paid}
 }
 if(action==='report'){
  if(!pay(p,c,'located-injured',Math.round(ALIVE_PAY*.8)))return null
  c.aid={state:'requested',x:m.x,z:m.z,at:p.life.at,until:p.life.at+2*hourSeconds}
  dispatchMissingAid(p.life,c,q,s)
  return {line:c.aid.state==='en route'?'They’re sending someone. I’ll wait here.':'They have my position. They’ll arrange help.',paid:c.paid}
 }
 return null
}
function dispatchMissingAid(L,c,q,s){
 const a=c.aid
 if(!a||a.state!=='requested'||!q?.hp)return
 const responders=L.squads.filter(r=>r!==s&&r.ally&&r.hp&&!r.mimir&&!r.sortie&&!r.wait&&!r.brake&&!r.homeward&&!r.order?.until&&!r.holdup&&r.heldBy==null&&!(r.combat>L.at)&&r.pack?.kit>0&&dist(r,a)<360&&r.members.every(m=>m.hp>0))
  .sort((x,y)=>Number(y.team===s.team)-Number(x.team===s.team)||dist(x,a)-dist(y,a))
 for(const r of responders){
  if(!begin(L,r,'missing-relief',a,null,Math.max(90,dist(r,a)*2.5+60)))continue
  r.sortie.missing=c.id;a.state='en route';a.responder=r.id;a.unit=r.unit;return
 }
}
export function tickMissing(L,routeLength){
 if(L.missingScanAt>L.at)return
 L.missingScanAt=L.at+15
 for(const c of L.missingPeople||[]){
  const s=L.squads[c.squad],q=owner(L,c)
  if(active(c)&&L.at>=c.until)close(L,c,'unresolved')
  if(q?.hp>0&&s?.mimir?.phase==='rest'&&(active(c)||pending(c))){if(active(c))close(L,c,'returned');if(pending(c))c.aid.state='returned'}
  if(!pending(c))continue
  const a=c.aid
  if(!q?.hp||q.crossedAt!=null){a.state='lost';continue}
  if(!injured(q)){a.state='returned';continue}
  if(L.at>=a.until){a.state='unresolved';continue}
  // No rescue teleport. A wounded crew waits only while not in danger.
  if(!(s.combat>L.at)&&dist(s,a)<12)s.brake=Math.max(s.brake||0,16)
  if(a.state==='requested'){dispatchMissingAid(L,c,q,s);continue}
  const r=L.squads[a.responder]
  if(!r?.hp||r.sortie?.missing!==c.id){a.state='requested';continue}
  if(r.sortie.arrived){
   if(dist(r,s)<12&&r.pack?.kit>0){
    r.pack.kit--;heal(q,s);a.state='arrived'
   }else a.state='requested'
   r.sortie={kind:'return',path:r.sortie.trace.slice().reverse(),back:r.sortie.back}
  }
 }
 // Prolonged, genuinely disrupted travel can yield a living missing person.
 // Ordinary rest, transit, or a healthy patrol is not a case.
 for(const s of L.squads){
  if(!s.ally||!s.hp||!desk[s.team])continue
  let overdue=false
  if(routeLength&&!s.mimir&&!s.wait&&Number.isFinite(s.meters)){
   const key=s.from+'/'+s.to
   if(s.missingJourney?.key!==key){
    const remaining=Math.max(0,routeLength(s)-s.meters)
    // A conservative dispatch ETA allows for normal weather, night pace and
    // rest. Only a materially overdue journey is eligible, not an ordinary walk.
    s.missingJourney={key,due:L.at+remaining/1.46*1.7+hourSeconds*.5}
   }
   overdue=L.at>s.missingJourney.due&&!s.order?.until
  }else if(s.wait||s.mimir)delete s.missingJourney
  const stalled=!!(s.resupply||s.replacementFreight||s.heldBy!=null||s.mimir?.phase==='stranded')
  if(!stalled&&!overdue){delete s.missingDelay;continue}
  if(!s.missingDelay||typeof s.missingDelay!=='object'||dist(s,s.missingDelay)>40)s.missingDelay={at:L.at,x:s.x,z:s.z}
  if(!overdue&&L.at-s.missingDelay.at<hourSeconds/2)continue
  const q=s.members.find(q=>q.hp&&q.crossedAt==null&&!q.mind?.missingClosed)
  if(q)registerMissing(L,s,q,'delay')
 }
 prune(L)
}

// Conversation text is bound to the exact actor, never the reused visual slot.
export function missingGreeting(p,c){
 const m=c?.actor?.record||c?.actor?.s?.members?.[c.actor.index]
 const line=p.missingDialogue
 return line&&m?.mind?.key===line.key&&p.elapsed-line.at<90?line.line:null
}
export function beginMissingConversation(p,contact){
 delete p.missingDialogue
 const hit=missingContact(p,contact)
 if(!hit)return
 const result=contactMissing(p,contact,hit.injured&&!hit.canTreat?'report':'locate')
 if(result)p.missingDialogue={key:hit.q.mind.key,at:p.elapsed,line:result.line}
 return result
}
export function chooseMissingAid(p,contact,id,choice){
 const hit=missingContact(p,contact)
 if(!hit||hit.c.id!==id)return
 const result=contactMissing(p,contact,choice)
 if(result)p.missingDialogue={key:hit.q.mind.key,at:p.elapsed,line:result.line}
 return result
}
