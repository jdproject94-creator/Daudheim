import {calendarAt,hourSeconds,routineScale} from './world-clock.js'
// Counts are individual items and cartridges, including on partial reloads.
// Field stores are separate from player lockers, jobs, guards and traders' gear.
import {mimirLabs} from './survey-cartridge.js'
import {guns} from './arsenal.js'
import {roadIssue} from './field-issue.js'
import {prices} from './gear.js'
import {friendly} from './allegiances.js'
import {initNeeds,advanceCrewNeeds,feedCrew,crewDesperation,npcNeedsBalance,desiredProvision} from './npc-needs.js'
import {campSites,campsById} from './camp-sites.js'
const {min,max,floor,round}=Math
const base={water:18,ration:14,kit:7,ammo:100,rounds:80,m43:100,coffee:8,stew:9}
const batch={water:4,ration:3,kit:1,ammo:20,rounds:16,m43:20,coffee:2,stew:2}
const goods=Object.keys(base)
// One existing Trossmen convoy carries periodic agricultural freight from
// Skadi's Mill to Tor Supply. No extra NPC or free stock is introduced.
const farmLoop={hall:'camp-2','camp-2':'vesna',vesna:'camp-1','camp-1':'haven',haven:'hall'}
export const farmNext=s=>s.farmRun&&s.team===4&&s.origin==null?farmLoop[s.to]:undefined
const patrol={water:6,ration:4,kit:2,ammo:20,rounds:16,m43:20}
const ammunition=['ammo','rounds','m43']
// Field kitchens consume imported stock. They are not self-producing
// road hubs and do not get a free counter inventory on a change of hands.
const burn={water:1,ration:1,kit:.25,ammo:3,rounds:2,m43:3,coffee:.5,stew:.5}
const wolfTeam=7,wolfGoods=['ration','water']
const wolfReserve={water:12,ration:8},wolfCap={water:24,ration:16}
const localYield={water:3,ration:2}
function wolfOwned(L,id){return L.bases?.[id]?.owner===wolfTeam&&!L.bases[id].withdraw}
function wolfOpen(L,id,at=L.at){return wolfOwned(L,id)&&!(L.bases[id].cut>at)}
// Bind a rotating road crew to a durable home camp. Never reseed a stock
// cache on death, save restore, or a mere change of roster.
function wolfHome(L,s){
 if(s.team!==wolfTeam)return null
 if(wolfOwned(L,s.supplyHome))return s.supplyHome
 if(wolfOwned(L,s.origin))return s.supplyHome=s.origin
 let best=null,near=Infinity
 for(const h of campSites)if(wolfOwned(L,h.id)){
  const d=(h.x-s.x)**2+(h.z-s.z)**2
  if(d<near){best=h.id;near=d}
 }
 if(best)s.supplyHome=best
 return best
}
function wolfCamp(L,id){
 if(!wolfOwned(L,id))return null
 const hour=floor(calendarAt(L,L.at)/hourSeconds)
 L.stores??={}
 // An original camp receives one starting reserve only on adoption of
 // this system. An already recorded stock (including zero) is preserved.
 const existing=L.stores[id]
 const initial=campsById.get(id)?.team===wolfTeam&&!L.bases[id].taken?wolfReserve:{}
 const d=existing??(L.stores[id]={items:{...Object.fromEntries(goods.map(k=>[k,0])),...initial},dayHour:hour})
 if(!d.wolfReserve){d.wolfReserve=true;d.shortage={ration:0,water:0}}
 campStores(L,id,hour)
 return d
}
// Issues are debit transactions from actual camp stock, not free spawn
// inventory. Extra relief loads use the same ledger.
export function issueWolfSupplies(L,s,limits){
 if(s.team!==wolfTeam)return
 const id=s.supplyHome??wolfHome(L,s)
 const d=id&&wolfCamp(L,id)
 if(!d||!wolfOwned(L,id))return
 // A supply cutoff prevents renewal, not access to food already at home.
 for(const k of wolfGoods)move(d.items,s.pack,k,limits[k]||0)
}
function setWolfStartingNeeds(L,s,fresh){
 const id=wolfHome(L,s),d=id&&wolfCamp(L,id)
 if(fresh){
  s.pack.ration=0;s.pack.water=0
  issueWolfSupplies(L,s,{ration:target(s,'ration'),water:target(s,'water')})
 }
 for(const q of s.members)if(q.hp&&q.mind&&!q.mind.needs){
  const n=initNeeds(q.mind,L.at)
  // New recruits come from this camp; their initial nutrition reflects
  // its sustained shortage, not the exact state of a fallen individual.
  if(d){
   n.hunger=max(0,n.hunger-(d.shortage.ration||0)*npcNeedsBalance.hungerPerHour)
   n.thirst=max(0,n.thirst-(d.shortage.water||0)*npcNeedsBalance.thirstPerHour)
  }
 }
}
function nearbyWolfResupply(L,s){
 const id=s.supplyHome,h=campsById.get(id)
 if(!h||!wolfOwned(L,id)||Math.hypot(s.x-h.x,s.z-h.z)>18)return
 const limits={}
 for(const k of wolfGoods)limits[k]=max(0,target(s,k)-(s.pack[k]||0))
 issueWolfSupplies(L,s,limits)
}
function campStores(L,id,hour){
 const d=L.stores[id]??={items:Object.fromEntries(goods.map(k=>[k,0])),dayHour:hour}
 if(hour>d.dayHour){
  for(const k of goods){
   const used=floor(hour*burn[k])-floor(d.dayHour*burn[k])
   // Meals already eaten by the watch count toward kitchen consumption.
   const credit=min(used,d.served?.[k]||0)
   if(credit)d.served[k]-=credit
   const net=used-credit
   if(d.wolfReserve&&wolfGoods.includes(k)){
    let left=net
    // Local food gathering and water collection are a bounded abstract
    // source, independent from replacement crews. A cut suspends them.
    // Update once per elapsed game hour so prolonged empty stores are
    // preserved even if there is no living crew to query the cache.
    const elapsed=min(192,hour-d.dayHour)
    left=min(left,elapsed)
    d.items[k]??=0
    for(let i=0;i<elapsed;i++){
     const consume=left>0?1:0;left-=consume
     const short=d.items[k]<consume
     d.items[k]=max(0,d.items[k]-consume)
     d.shortage[k]=short?min(48,(d.shortage[k]||0)+1):max(0,(d.shortage[k]||0)-1)
     if(wolfOpen(L,id,L.at-(elapsed-1-i)*hourSeconds))d.items[k]=max(d.items[k],min(wolfCap[k],d.items[k]+localYield[k]))
    }
   }else d.items[k]=max(0,d.items[k]-net)
  }
  d.dayHour=hour
 }
 return d.items
}
export function stores(L,id){
 L.stores??={}
 if(L.bases?.[id])return campStores(L,id,floor(calendarAt(L,L.at)/hourSeconds))
 L.storesCount??=0
 const d=L.stores[id]??={items:{...base},dayHour:floor(calendarAt(L,L.at)/hourSeconds),specialty:L.storesCount++}
 // Only integrate elapsed hours when a stop is used. Local demand, basic
 // production and scheduled imports are independent of passing squads.
 const hour=floor(calendarAt(L,L.at)/hourSeconds)
 if(hour>d.dayHour){
  for(let h=max(d.dayHour+1,hour-192);h<=hour;h++){
   // Two stationed parties share one kitchen. Their three-hour
   // replenishment includes eight drinks and five meals for the watch.
   const lab=mimirLabs.includes(id)
   for(let i=0;i<goods.length;i++){
    const k=goods[i],b=batch[k],phase=h+d.specialty+i
    const demand=k==='water'||k==='ration'?1:phase%3===0?Math.ceil(b/3):0
    // Suspend routine imports above par. Otherwise every store fills to
    // twice its local need by day two and no one can take trade goods.
    const local=d.specialty%goods.length===i
    const order=d.items[k]<=base[k]+(local?batch[k]:0)
    const made=order&&phase%3===0?(k==='ration'?(lab?11:6):k==='water'?(lab?15:7):b):0
    d.items[k]=min(base[k]*2,max(0,d.items[k]-demand)+made+(local&&order?1:0))
   }
  }
  d.dayHour=hour
 }
 return d.items
}
// Carry drinking water and meals per pair. The ammunition reserve belongs
// to each individual, while spare loose cartridges are shared by the party.
function target(s,k){
 return k==='water'||k==='ration'||k==='kit'?Math.ceil(patrol[k]*s.members.length/2):patrol[k]
}
export function equip(L,s){
 const fresh=!s.pack
 if(fresh){
  s.pack={...patrol}
  for(const k of ['water','ration','kit'])s.pack[k]=target(s,k)
  s.orum=540
  s.cargo={}
  s.meal=L.at+(240+s.id%7*10)*routineScale;s.drink=L.at+(145+s.id%5*12)*routineScale
  s.hungry=s.thirsty=false
 }
 if(s.team===wolfTeam)setWolfStartingNeeds(L,s,fresh)
 for(const [i,q] of s.members.entries()){
  const g=guns[roadIssue(s,i)]
  q.reserve??=g.cap
  q.wear??=100
  if(q.hp&&q.mind)initNeeds(q.mind,L.at)
 }
 s.desperation=crewDesperation(s)
}
function move(src,dst,k,amount){
 const n=min(src[k]||0,max(0,amount))
 if(n){src[k]-=n;dst[k]=(dst[k]||0)+n}
 return n
}
function buy(s,d,k,n){
 const cost=max(1,round(prices[k]*.64))
 const got=move(d,s.pack,k,min(n,floor(s.orum/cost)))
 s.orum-=cost*got
}
export function dry(q){
 return q.reserve===0&&q.loaded===0
}
export function readiness(s){
 if(!s.pack)return 1
 const needed=s.hungry||s.thirsty||s.members.some(q=>q.hp&&(dry(q)||q.wear<36||q.hp<q.mind.health*.55&&!s.pack.kit))
 return needed?.54:1
}
function treat(s,q){
 if(q.hp>0&&q.hp<q.mind.health-29&&s.pack.kit){
  s.pack.kit--;q.hp=min(q.mind.health,q.hp+40)
 }
}
export function upkeep(L,s){
 if(s.team===wolfTeam){
  // Keep the home ledger current even on long patrols. A crew may draw
  // from it only when actually at the camp.
  if(s.supplyHome)wolfCamp(L,s.supplyHome)
  nearbyWolfResupply(L,s)
 }
 advanceCrewNeeds(s,L.at)
 const count=s.members.reduce((n,q)=>n+(q.hp>0&&q.crossedAt==null),0)
 // The post can replace spent magazines but only out of delivered rounds.
 if(s.sortie?.kind==='occupy'&&L.bases?.[s.sortie.home]?.owner===s.team){
  const d=stores(L,s.sortie.home)
  for(const [i,q] of s.members.entries())if(q.hp&&q.reserve===0){
   const g=guns[roadIssue(s,i)]
   if(!s.pack[g.ammo])move(d,s.pack,g.ammo,g.cap)
  }
 }
 const lab=s.mimir?.phase==='rest'
 const post=s.sortie?.kind==='occupy'&&L.bases?.[s.sortie.home]?.owner===s.team
 if(lab||post){
  const id=lab?s.origin:s.sortie.home,d=stores(L,id)
  for(const [k,due,flag] of [['water','drink','thirsty'],['ration','meal','hungry']]){
   // Refill the field flask before departure when the lab has stock.
   if(lab&&d[k]>count)move(d,s.pack,k,min(d[k]-count,target(s,k)-s.pack[k]))
   const now=s[due]<=L.at
   if(!now&&!s[flag])continue
   // Draw on the kitchen first during occupation, before it is spent
   // on hourly upkeep. Keep personal pack supplies for the return.
   const n=post&&now&&d[k]>=count?count:max(0,count-s.pack[k])
   if(d[k]<n)continue
   d[k]-=n;s.pack[k]+=n
   if(post){
    const served=L.stores[id].served??={}
    served[k]=(served[k]||0)+n
   }
   if(!now){s[flag]=feedCrew(s,k,count,L.at)<count}
  }
 }
 if(s.drink<=L.at){
  provisionFromSpoils(s,'water',count)
  s.thirsty=feedCrew(s,'water',count,L.at)<count
  s.drink+=1.5*hourSeconds
 }
 if(s.meal<=L.at){
  provisionFromSpoils(s,'ration',count)
  s.hungry=feedCrew(s,'ration',count,L.at)<count
  s.meal+=2.5*hourSeconds
 }
 for(let i=0;i<s.members.length;i++){
  const q=s.members[i]
  if(!q.hp)continue
  if(s.hungry||s.thirsty)q.mind.fatigue=min(1,q.mind.fatigue+.012)
  if(!(s.combat>L.at)&&L.at-(q.mind.hurt??-Infinity)>12)treat(s,q)
  if(q.reserve===0){
   const g=guns[roadIssue(s,i)],n=min(g.cap,s.pack[g.ammo])
   s.pack[g.ammo]-=n;q.reserve=n
  }
 }
 s.desperation=crewDesperation(s)
 s.hp=s.members.reduce((n,q)=>n+q.hp,0)
}
export function unload(L,s){
 advanceCrewNeeds(s,L.at)
 const d=stores(L,s.to)
 let delivered=0
 const carrying=s.farmRun&&s.farmCargo?.length&&s.farmUntil>L.at
 const replacement=s.replacementFreight
 for(const k in s.cargo){
  if(carrying&&s.to!=='vesna'&&s.farmCargo.includes(k))continue
  if(replacement&&s.to!==replacement.to&&replacement.lots[k])continue
  const arrived=move(s.cargo,d,k,base[k]*2-d[k])
  delivered+=arrived
  if(carrying&&s.to==='vesna'&&s.farmCargo.includes(k))L.farmDelivered=(L.farmDelivered||0)+arrived
 }
 if(s.farmCargo&&(!carrying||s.to==='vesna'||!s.hp)){
  delete s.farmCargo;delete s.farmUntil
 }
 if(replacement&&s.to===replacement.to)delete s.replacementFreight
 // Contract pay plus a premium for usable cargo. The faction advances
 // basic expenses at its own stops so a failed trip needn't strand a crew.
 const mouths=s.members.filter(q=>q.hp&&q.crossedAt==null).length
 s.orum+=min(max(0,3500-s.orum),(s.resupply||s.replacementFreight?0:130+max(0,mouths-2)*45)+min(90,delivered*3))
 for(const q of s.members)if(q.hp){
  if(q.salvage)for(let i=q.salvage.length-1;i>=0;i--){
   const [k,n,,meta]=q.salvage[i]
   if(meta?.spoils||!base[k]||d[k]+n>base[k]*2)continue
   d[k]+=n;s.orum+=max(1,round(prices[k]*n*.32));q.salvage.splice(i,1)
  }
  if(q.wear<80&&s.orum>=36){s.orum-=36;q.wear=min(100,q.wear+45)}
 }
 for(const k of ['water','ration','kit']){
  // Do not purchase free food from the synthetic outlaw road nodes.
  // A Wulfshead crew's physical stock must come from its own cache or
  // future explicit trade/loot transfers. Existing kit purchases stay.
  if(s.team!==wolfTeam||k==='kit')buy(s,d,k,target(s,k)-s.pack[k])
 }
 if(s.team===wolfTeam)nearbyWolfResupply(L,s)
 for(const [i,q] of s.members.entries())if(q.hp){
  const g=guns[roadIssue(s,i)],k=g.ammo
  buy(s,d,k,g.cap-q.reserve-s.pack[k])
  const n=min(g.cap-q.reserve,s.pack[k])
  q.reserve+=n;s.pack[k]-=n
  treat(s,q)
 }
 for(const k of ammunition)buy(s,d,k,target(s,k)-s.pack[k])
 if(s.thirsty&&s.pack.water>=mouths){s.thirsty=feedCrew(s,'water',mouths,L.at)<mouths}
 if(s.hungry&&s.pack.ration>=mouths){s.hungry=feedCrew(s,'ration',mouths,L.at)<mouths}
 s.desperation=crewDesperation(s)
 if(s.ally)shortages(L,s.to,d)
 s.hp=s.members.reduce((n,q)=>n+q.hp,0)
 return delivered
}
export function request(L,id){
 return L.requests?.[id]?.until>L.at?L.requests[id].item:null
}
function shortages(L,id,d){
 L.requests??={}
 let item,low=.35
 for(const k of goods)if(d[k]/base[k]<low){item=k;low=d[k]/base[k]}
 if(item)L.requests[id]={item,until:L.at+4*hourSeconds}
 else delete L.requests[id]
}
// Dispatch one real lot per commodity. The dispatch board and the porters
// use the same priorities, so a shortage cannot attract an empty wagon.
function consignments(L,s,from,to){
 const depot=stores(L,from),dest=stores(L,to),wanted=request(L,to)
 const start=(s.id+floor(calendarAt(L,L.at)/hourSeconds))%goods.length
 const offers=[]
 for(let i=0;i<goods.length;i++){
  const k=goods[(start+i)%goods.length]
  if(!s.cargo[k]&&depot[k]<base[k]*.45+batch[k])continue
  const need=1-dest[k]/base[k]
  if(dest[k]>=2*base[k])continue
  const priority=(k===wanted?2:0)+need+.18*(depot[k]/base[k]-1)
  offers.push({k,priority})
 }
 return offers.sort((a,b)=>b.priority-a.priority)
}
export function tradeDemand(L,s,edge){
 const offers=consignments(L,s,edge.from,edge.to)
 if(!offers.length)return 0
 // Give an explicit requisition priority. Do not drown out a credible
 // ambush report or attract multiple convoys to a single depleted store.
 const incoming=L.squads.some(q=>q!==s&&q.hp&&q.team===4&&q.origin==null&&!q.wait&&q.to===edge.to)
 return min(1.8,.25+max(0,offers[0].priority)*1.3)*(incoming?.38:1)
}
export function load(L,s){
 if(!s.ally)return
 const depot=stores(L,s.from)
 const convoy=s.team===4&&s.origin==null
 // Ordinary patrols carry their own pack and a single relief lot only.
 // Retain the Tor counter's outbound manifest at the start of the shift.
 const opening=s.from==='vesna'&&s.prev==null&&!s.shift
 const relief=request(L,s.to)||L.prices[s.to]?.rate>1&&L.prices[s.to].until>L.at
 if(!convoy&&!opening&&!relief)return
 let room=(convoy?2*s.members.slice(2).filter(q=>q.hp).length:1)-goods.filter(k=>s.cargo[k]>0).length
 if(convoy&&s.farmRun&&s.from==='hall'&&s.to==='camp-2'&&!s.farmCargo?.length){
  const terminal=stores(L,'vesna')
  for(const k of ['ration','water']){
   if(room<=0)break
   if(s.cargo[k]>0||depot[k]<base[k]*.45+batch[k]||terminal[k]>base[k]*1.25)continue
   if(move(depot,s.cargo,k,batch[k])){
    (s.farmCargo??=[]).push(k);s.farmUntil=L.at+6*hourSeconds
    L.farmLoaded=(L.farmLoaded||0)+s.cargo[k]
    room--;delete s.spoiled
   }
  }
 }
 for(const {k} of consignments(L,s,s.from,s.to)){
  if(room<=0)break
  if(s.farmCargo?.includes(k)&&s.farmUntil>L.at)continue
  if(!s.cargo[k]&&move(depot,s.cargo,k,batch[k])){
   room--
   if(k==='ration'||k==='water'){
    s.missingPack=s.missingPack?.filter(pack=>pack!==(k==='ration'?'tross-grain':'tross-crate'))
    if(!s.missingPack?.length)delete s.missingPack
   }
   // Passing through a stop with the old cargo isn't a new shipment.
   if(convoy&&s.spoiled)delete s.spoiled
  }
 }
 shortages(L,s.from,depot)
}
export function requestGoods(ration,water){
 return [ration<2?'ration':'',water<2?'water':''].filter(Boolean)
}
export function supplyNeed(L,home,s){
 const f=L.bases?.[home.id]
 if(!f?.taken||!friendly(f.owner)||s&&(s.team!==4||s.origin!=null||!s.hp))return 0
 if(L.stores?.[home.id]?.nextRun>L.at)return 0
 const d=stores(L,home.id)
 let need=0
 for(const k of goods)if(!s||s.cargo?.[k]>0)need+=max(0,1-d[k]/batch[k])
 return need
}
export function supplyCamp(L,s,home){
 if(!supplyNeed(L,home,s))return 0
 const depot=L.stores[home.id]
 let delivered=0
 for(const k of goods)delivered+=move(s.cargo,depot.items,k,batch[k]-depot.items[k])
 if(delivered)depot.nextRun=L.at+3*hourSeconds
 return delivered
}
export function merchant(p,a){
 return a?.kind==='patrol'?p.life?.squads?.[a.squad]:null
}
export function inventory(p,a,id){
 if(!p.life?.stores||!Object.hasOwn(base,id))return
 if(a.kind==='patrol')return merchant(p,a)?.pack
 const key=a.id==='depot-ammo'?'depot':a.id
 if(Object.hasOwn(p.life.stores,key))return stores(p.life,key)
}
export function markup(p,a,id){
 const stock=inventory(p,a,id)
 if(!stock)return 1
 const ratio=stock[id]/(a.kind==='patrol'?target(merchant(p,a),id):base[id])
 return (p.life.roadFactor?.[a.id]||1)*(ratio<.25?1.25:ratio<.5?1.1:ratio>1.65?.95:1)
}
export function settle(p,a,id,sell,n,cost){
 const stock=inventory(p,a,id),s=merchant(p,a)
 if(s)s.orum+=sell?-cost:cost
 if(!stock||stock[id]==null)return
 stock[id]+=sell?n:-n
 if(!s)shortages(p.life,a.id==='depot-ammo'?'depot':a.id,stock)
}
// A stolen provision lot stays a distinct physical consignment until
// consumed in the field or delivered to an owned camp.
export function stolenCamp(L,s){
 const r=s.stolenFreight
 if(!r)return null
 const home=wolfHome(L,s)
 return home&&campsById.get(home)||null
}
function provisionFromSpoils(s,k,n){
 const r=s.stolenFreight?.find(q=>q.item===k)
 if(r){
  const take=min(r.units,max(0,n-(s.pack[k]||0)))
  r.units-=take;s.pack[k]=(s.pack[k]||0)+take
 }
}
export function depositSpoils(L,s){
 const lots=s.stolenFreight,home=stolenCamp(L,s)
 if(!lots?.length||!home||Math.hypot(s.x-home.x,s.z-home.z)>12)return false
 const depot=wolfCamp(L,home.id)
 if(!depot)return false
 for(const r of lots){
  depot.items[r.item]=(depot.items[r.item]||0)+r.units
  L.stolenDelivered=(L.stolenDelivered||0)+r.units
 }
 delete s.stolenFreight
 return true
}
function chargeFreightLoss(L,convoy,lots,now){
 let count=0,value=0
 for(const [kind,n] of Object.entries(lots)){count+=n;value+=n*max(1,round(prices[kind]*.64))}
 const cost=min(convoy.orum||0,value)
 convoy.orum=(convoy.orum||0)-cost
 convoy.resupply={lots,from:convoy.from,to:convoy.to,at:now,cost}
 convoy.missingPack=Object.keys(lots).map(kind=>kind==='ration'?'tross-grain':'tross-crate')
 delete convoy.replacementFreight
 if(convoy.farmCargo?.some(k=>lots[k])){
  convoy.farmCargo=convoy.farmCargo.filter(k=>!lots[k])
  if(!convoy.farmCargo.length){delete convoy.farmCargo;delete convoy.farmUntil}
 }
 L.freightLost=(L.freightLost||0)+count
 L.freightLossOrum=(L.freightLossOrum||0)+cost
}
export function canReplaceFreight(L,s,id){
 const r=s.resupply
 if(!r)return false
 const depot=stores(L,id),lots=Object.entries(r.lots)
 const room=2*s.members.slice(2).filter(q=>q.hp).length-goods.filter(k=>s.cargo[k]>0).length
 return room>=lots.filter(([k])=>!s.cargo[k]).length&&lots.every(([k,n])=>depot[k]>=base[k]*.45+n)
}
export function replaceLostFreight(L,s){
 const r=s.resupply
 if(!r||s.to!==r.from||!canReplaceFreight(L,s,r.from))return false
 const depot=stores(L,r.from)
 // The lost lot was already charged at handover. The replacement debits
 // the physical supplier ledger exactly once; no free cash or stock.
 for(const [k,n] of Object.entries(r.lots)){move(depot,s.cargo,k,n);L.freightReplaced=(L.freightReplaced||0)+n}
 delete s.spoiled;delete s.missingPack;delete s.resupply
 return true
}
// Commit only at handover. Ordinary robberies retain the existing
// small salvage share. A desperate crew seizes the entire needed lot.
export function spoilFreight(convoy,robberRecord,crew,now,L){
 if(convoy?.team!==4||convoy.origin!=null||!(convoy.hp>0)||convoy.wait||convoy.spoiled||
    !convoy.cargo||!(robberRecord?.hp>0)||robberRecord.salvage?.length>=8)return null
 // Only an actual completed handover can transfer a needed lot.
 const vital=crew?.members?.includes(robberRecord)&&!crew.stolenFreight&&Number.isFinite(now)?desiredProvision(crew,convoy.cargo):null
 if(vital){
  const living=crew.members.filter(q=>q.hp>0&&q.crossedAt==null)
  const kinds=[vital]
  const other=vital==='ration'?'water':'ration'
  // A second living carrier can take the other needed supply pack.
  if(living.length>1&&desiredProvision(crew,{[other]:convoy.cargo[other]})===other)kinds.push(other)
  const lots=Object.fromEntries(kinds.map(k=>[k,convoy.cargo[k]]))
  const carriers=[...living.filter(q=>q!==robberRecord),robberRecord]
  for(const k of kinds)convoy.cargo[k]=0
  convoy.spoiled=true
  if(L){
   chargeFreightLoss(L,convoy,lots,now)
   crew.stolenFreight=kinds.map((k,i)=>({item:k,units:lots[k],carrier:crew.members.indexOf(carriers[i])}))
  }
  for(const k of kinds){
   if(L)provisionFromSpoils(crew,k,living.length)
   else crew.pack[k]=(crew.pack[k]||0)+lots[k]
   const served=feedCrew(crew,k,living.length,now)
   crew[k==='ration'?'hungry':'thirsty']=served<living.length
  }
  crew.desperation=crewDesperation(crew)
  return kinds.length===1?[vital,lots[vital]]:[vital,lots[vital],kinds.slice(1).map(k=>[k,lots[k]])]
 }
 let id,count,value=0
 for(const k of goods){
  const stock=convoy.cargo[k]
  if(!Number.isSafeInteger(stock)||stock<=0)continue
  const n=min(stock,ammunition.includes(k)?5:1)
  if(n*prices[k]>value){id=k;count=n;value=n*prices[k]}
 }
 if(!id)return null
 const pack=robberRecord.salvage??=[]
 pack.push([id,count,null,{spoils:true,convoy:convoy.unit}])
 convoy.cargo[id]-=count
 convoy.spoiled=true
 return [id,count]
}
// Each surviving porter carries up to two lots. Move the fallen porter's
// share into their own pack so both live and distant remains use it once.
export function dropFreight(s,index){
 if(s.stolenFreight){
  for(const r of s.stolenFreight.filter(q=>q.carrier===index)){
   if(r.units>0)(s.members[index].salvage??=[]).push([r.item,r.units,null,{spoils:true}])
  }
  s.stolenFreight=s.stolenFreight.filter(q=>q.carrier!==index)
  if(!s.stolenFreight.length)delete s.stolenFreight
 }
 if(s.team!==4||s.origin||index<2||s.members.length!==4)return
 const count=1+s.members.slice(2).filter(q=>q.hp).length
 const keys=goods.filter(k=>s.cargo?.[k]>0)
 const pack=s.members[index].salvage??=[]
 for(const k of keys.slice(0,Math.ceil(keys.length/count))){
  pack.push([k,s.cargo[k]]);s.cargo[k]=0
 }
}
export function salvageSupplies(s,list){
 if(!s?.pack||s.hp>0)return
 for(const src of [s.pack,s.cargo])for(const k in src)if(src[k]>0){
  list.push([k,src[k]]);src[k]=0
 }
}
