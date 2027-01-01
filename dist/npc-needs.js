import {hourSeconds} from './world-clock.js'

// Provisioned human NPCs use their durable mind, not their streamed actor.
// All rates are in game hours: no frame-rate or camera-distance dependency.
export const npcNeedsBalance=Object.freeze({
 hungerPerHour:4,thirstPerHour:6.5,sleepPerHour:3,
 mealGain:24,drinkGain:18,restGainPerHour:11,critical:30
})
const {min,max}=Math
const meter=v=>min(100,max(0,v))
export function initNeeds(mind,now){
 if(mind.needs)return mind.needs
 // Stagger starting values without consuming the world simulation RNG.
 const k=mind.key??0
 return mind.needs={hunger:86+(k&7),thirst:86+((k>>>3)&7),sleep:84+((k>>>6)&15),at:now}
}
export function advanceNeeds(mind,now){
 const n=initNeeds(mind,now)
 if(!(now>n.at))return n
 const hours=(now-n.at)/hourSeconds,b=npcNeedsBalance
 n.at=now
 n.hunger=meter(n.hunger-hours*b.hungerPerHour)
 n.thirst=meter(n.thirst-hours*b.thirstPerHour)
 n.sleep=meter(n.sleep-hours*b.sleepPerHour)
 return n
}
export function advanceCrewNeeds(s,now){
 for(const q of s.members)if(q.hp>0&&q.crossedAt==null&&q.mind)advanceNeeds(q.mind,now)
}
export function creditSleep(mind,seconds){
 // Existing rest-time accounting owns the duration; never infer sleep from
 // a stationary mesh or a paused frame.
 const n=mind.needs
 if(n&&seconds>0)n.sleep=meter(n.sleep+seconds/hourSeconds*npcNeedsBalance.restGainPerHour)
}
// Consume one real item per person. A short ration distributes existing
// provisions to the neediest survivors; dead people never consume stock.
export function feedCrew(s,kind,amount,now){
 const key=kind==='ration'?'hunger':'thirst',gain=kind==='ration'?npcNeedsBalance.mealGain:npcNeedsBalance.drinkGain
 let available=min(max(0,Math.floor(amount)),s.pack[kind]||0)
 if(!available)return 0
 const eligible=s.members.filter(q=>q.hp>0&&q.crossedAt==null&&q.mind)
 for(const q of eligible)advanceNeeds(q.mind,now)
 if(available<eligible.length)eligible.sort((a,b)=>a.mind.needs[key]-b.mind.needs[key])
 const used=min(available,eligible.length)
 for(let i=0;i<used;i++){
  const n=eligible[i].mind.needs
  n[key]=meter(n[key]+gain)
 }
 s.pack[kind]-=used
 return used
}
// Continuous shortage pressure is zero while supplies are available or
// needs are not severe. This is a future decision input, not an attack order.
export function crewDesperation(s){
 if(!s.pack)return 0
 const low=npcNeedsBalance.critical
 let pressure=0
 const carried=k=>s.stolenFreight?.find(q=>q.item===k)?.units||0
 const foodCut=s.hungry||s.pack.ration+carried('ration')<=0,waterCut=s.thirsty||s.pack.water+carried('water')<=0
 if(!foodCut&&!waterCut)return 0
 for(const q of s.members)if(q.hp>0&&q.crossedAt==null&&q.mind?.needs){
  const n=q.mind.needs
  if(foodCut)pressure=max(pressure,(low-n.hunger)/low)
  if(waterCut)pressure=max(pressure,(low-n.thirst)/low)
 }
 return min(1,pressure)
}

// A game-economy preference, separate from the existing encounter rules.
// Only actual cargo that answers a present shortage gets a premium.
export function desiredProvision(s,cargo){
 if(s.team!==7||!(s.desperation>0)||!s.pack||!cargo)return null
 let preferred=null,best=0
 for(const [kind,field,flag] of [['ration','hunger','hungry'],['water','thirst','thirsty']]){
  if(!Number.isSafeInteger(cargo[kind])||cargo[kind]<=0||(!s[flag]&&s.pack[kind]>0))continue
  let need=0
  for(const q of s.members)if(q.hp>0&&q.crossedAt==null&&q.mind?.needs)
   need=max(need,(60-q.mind.needs[field])/60)
  if(need>best){best=need;preferred=kind}
 }
 return preferred
}
export function supplyInterest(s,cargo){
 const kind=desiredProvision(s,cargo)
 return kind?min(1,s.desperation)*min(1,cargo[kind]/2)*1.1:0
}
