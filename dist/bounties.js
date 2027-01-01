import {incident as logEvent} from './field-history.js'
import {banners,callsign,outlaws,postLifetime} from './allegiances.js'
import {roadTeam} from './field-issue.js'
import {items} from './gear.js'

// A case belongs to one saved person. A replacement with the same name,
// squad and seat has no matching serial. Never save a pooled actor or mesh.
const protectedTeam=team=>team===3||team===4||team===5
function owner(p,b){
 return b.post?p.factions?.states?.[b.post+'-'+b.index]:p.life.squads[b.squad]?.members[b.index]
}
function status(p,b,t){
 const q=owner(p,b)
 if(q?.bounty!==b.id)return 'expired'
 if(b.post&&(b.until!=null?b.until<=t||!p.factions.raids.some(h=>h.id===b.post):
    p.life.bases?.[b.post]?.taken||q.born==null&&t-q.last>postLifetime(b.team)))return 'expired'
 if(q.hp<=0)return 'dead'
}
function incident(b,crime,at,{x,z},victim,victimTeam,cargo){
 const entry={crime,at,x,z,victim,victimTeam}
 if(cargo)entry.cargo=cargo
 b.incidents.unshift(entry)
 if(b.incidents.length>3)b.incidents.pop()
 if(crime==='kill')b.kills++
 else if(crime==='robbery')b.robberies++
 else b.loots++
 b.pay=100+150*b.kills+75*(b.robberies+b.loots)
}
function report(p,shooter,crime,at,victim,victimTeam,cargo){
 if(!protectedTeam(victimTeam)||!outlaws.includes(shooter.team))return
 const {record,team,s,home,index}=shooter,L=p.life
 const name=s?record?.name:home&&callsign(home,index)
 if(!L||!name||!victim||!(record?.hp>0))return
 const seat=s?{squad:s.id,index}:{post:home.id,index}
 if(home?.raid)seat.until=home.end
 if(owner(p,seat)!==record)return
 const open=L.bounties??=[]
 let b=open.find(o=>o.id===record.bounty)
 if(!b){
  L.bountySeq=(L.bountySeq||0)+1
  const id=record.bounty='bounty'+L.bountySeq
  const unit=s?s.unit:home.raid?'Raiding party':home.name
  b={...seat,id,name,team,faction:banners[team],unit,kills:0,robberies:0,loots:0,incidents:[]}
  open.push(b)
 }
 incident(b,crime,at,shooter,victim,victimTeam,cargo)
}
export function reportKill(p,shooter,victim,at=p.elapsed){
 if(victim.human&&victim.hp===0)report(p,shooter,'kill',at,victim.info?.name||victim.name,victim.team)
}
export function reportRoadKill(p,shooter,s,index){
 const victim=s.members[index]
 if(victim.hp===0)report(p,shooter,'kill',p.life.at,victim.name,roadTeam(s,index))
}
// A completed handover between living crews. Inventory settlement owns the
// transfer and its cooldown. The record below only records what happened.
export function reportRobbery(p,s,i,o,j,point,at,share){
 const record=s.members[i],victim=o.members[j]
 if(!share||!(victim?.hp>0)||p.life.squads[o.id]!==o)return
 const [id,count,additional=[]]=share
 if(!Number.isSafeInteger(count)||count<=0||!items[id])return
 logEvent(p,'Robbery',point,victim.name,victim,record)
 report(p,{s,index:i,team:roadTeam(s,i),record,x:point.x,z:point.z},
  'robbery',at,victim.name,roadTeam(o,j),[[id,count],...additional].filter(([k,n])=>items[k]&&Number.isSafeInteger(n)&&n>0).map(([k,n])=>n+' × '+items[k][0]).join(', '))
}
// Called only at the inventory transfer frame of a successful search.
// Several items taken from one person count once, even if interrupted.
export function reportLoot(p,shooter,body){
 if(!body.human||!protectedTeam(body.team)||body.looted)return
 const b=p.life?.bounties?.find(o=>o.id===shooter.record?.bounty)
 if(!b||owner(p,b)!==shooter.record||status(p,b,p.elapsed))return
 body.looted=true
 incident(b,'loot',p.elapsed,shooter,body.name,body.team)
}
const summary=b=>({...b,...b.incidents[0]})
export function bounties(p){
 return (p.life?.bounties||[]).filter(b=>!status(p,b,p.elapsed)).map(summary)
  .sort((a,b)=>b.pay-a.pay||b.at-a.at)
}
export function closedBounties(p){return (p.life?.closedBounties||[]).map(summary)}
export function bountyRole(role,record){
 return record?.bounty?role+' · #'+record.bounty.slice(6):role
}
function close(p,b,reason,at){
 const L=p.life,record=owner(p,b)
 if(record?.bounty===b.id)delete record.bounty
 L.bounties.splice(L.bounties.indexOf(b),1)
 const history=L.closedBounties??=[]
 history.unshift({...b,reason,closedAt:at,paid:reason==='paid'})
 if(history.length>5)history.pop()
 if(p.chosen===b.id)p.chosen=''
}
// The same clock runs during sleep. Archive real casualties, expired raids,
// replaced records and lost posts without paying the player for them.
export function reconcileBounties(p){
 const L=p.life
 if(!L.bounties?.length)return
 for(let i=L.bounties.length-1;i>=0;i--){
  const b=L.bounties[i],reason=status(p,b,L.at)
  if(reason)close(p,b,reason,L.at)
 }
}
// Only called by a lethal player hit. Close before invoking the wallet's
// award callback so a save at the time of payment cannot redeem it twice.
export function claimBounty(p,actor,finances){
 const b=p.life?.bounties?.find(o=>o.id===actor.record?.bounty)
 if(!b||actor.hp>0||owner(p,b)!==actor.record||status(p,b,p.elapsed)!=='dead')return
 close(p,b,'paid',p.elapsed)
 finances(p,'Bounty · '+b.name+' #'+b.id.slice(6),b.pay)
 return b
}
