// Counts are individual items and cartridges, including on partial reloads.
// Field stores are separate from player lockers, jobs, guards and traders' gear.
import {guns} from './arsenal.js'
import {roadIssue} from './field-issue.js'
import {prices} from './gear.js'
import {friendly} from './allegiances.js'
const {min,max,floor,round}=Math
const base={water:18,ration:14,kit:7,ammo:100,rounds:80,m43:100,coffee:8,stew:9}
const batch={water:4,ration:3,kit:1,ammo:20,rounds:16,m43:20,coffee:2,stew:2}
const goods=Object.keys(base)
const patrol={water:6,ration:4,kit:2,ammo:20,rounds:16,m43:20}
const ammunition=['ammo','rounds','m43']
// Field kitchens consume imported stock. They are not self-producing
// road hubs and do not get a free counter inventory on a change of hands.
const burn={water:1,ration:1,kit:.25,ammo:3,rounds:2,m43:3,coffee:.5,stew:.5}
function campStores(L,id,hour){
 const d=L.stores[id]??={items:Object.fromEntries(goods.map(k=>[k,0])),dayHour:hour}
 if(hour>d.dayHour){
  for(const k of goods){
   const used=floor(hour*burn[k])-floor(d.dayHour*burn[k])
   d.items[k]=max(0,d.items[k]-used)
  }
  d.dayHour=hour
 }
 return d.items
}
export function stores(L,id){
 L.stores??={}
 if(L.bases?.[id])return campStores(L,id,floor(L.at/120))
 L.storesCount??=0
 const d=L.stores[id]??={items:{...base},dayHour:floor(L.at/120),specialty:L.storesCount++}
 // Only integrate elapsed hours when a stop is used. Local demand, basic
 // production and scheduled imports are independent of passing squads.
 const hour=floor(L.at/120)
 if(hour>d.dayHour){
  for(let h=max(d.dayHour+1,hour-192);h<=hour;h++){
   for(let i=0;i<goods.length;i++){
    const k=goods[i],b=batch[k],phase=h+d.specialty+i
    const demand=k==='water'||k==='ration'?1:phase%3===0?Math.ceil(b/3):0
    // Suspend routine imports above par. Otherwise every store fills to
    // twice its local need by day two and no one can take trade goods.
    const local=d.specialty%goods.length===i
    const order=d.items[k]<=base[k]+(local?batch[k]:0)
    const made=order&&phase%3===0?(k==='ration'?6:k==='water'?7:b):0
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
 if(!s.pack){
  s.pack={...patrol}
  for(const k of ['water','ration','kit'])s.pack[k]=target(s,k)
  s.orum=540
  s.cargo={}
  s.meal=L.at+240+s.id%7*10;s.drink=L.at+145+s.id%5*12
  s.hungry=s.thirsty=false
 }
 for(const [i,q] of s.members.entries()){
  const g=guns[roadIssue(s,i)]
  q.reserve??=g.cap
  q.wear??=100
 }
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
 const count=s.members.reduce((n,q)=>n+(q.hp>0),0)
 if(s.drink<=L.at){
  s.thirsty=s.pack.water<count
  s.pack.water=max(0,s.pack.water-count);s.drink+=180
 }
 if(s.meal<=L.at){
  s.hungry=s.pack.ration<count
  s.pack.ration=max(0,s.pack.ration-count);s.meal+=300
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
 s.hp=s.members.reduce((n,q)=>n+q.hp,0)
}
export function unload(L,s){
 const d=stores(L,s.to)
 let delivered=0
 for(const k in s.cargo)delivered+=move(s.cargo,d,k,base[k]*2-d[k])
 // Contract pay plus a premium for usable cargo. The faction advances
 // basic expenses at its own stops so a failed trip needn't strand a crew.
 const mouths=s.members.filter(q=>q.hp).length
 s.orum+=min(max(0,3500-s.orum),130+max(0,mouths-2)*45+min(90,delivered*3))
 for(const q of s.members)if(q.hp){
  if(q.salvage)for(let i=q.salvage.length-1;i>=0;i--){
   const [k,n,,meta]=q.salvage[i]
   if(meta?.spoils||!base[k]||d[k]+n>base[k]*2)continue
   d[k]+=n;s.orum+=max(1,round(prices[k]*n*.32));q.salvage.splice(i,1)
  }
  if(q.wear<80&&s.orum>=36){s.orum-=36;q.wear=min(100,q.wear+45)}
 }
 for(const k of ['water','ration','kit'])buy(s,d,k,target(s,k)-s.pack[k])
 for(const [i,q] of s.members.entries())if(q.hp){
  const g=guns[roadIssue(s,i)],k=g.ammo
  buy(s,d,k,g.cap-q.reserve-s.pack[k])
  const n=min(g.cap-q.reserve,s.pack[k])
  q.reserve+=n;s.pack[k]-=n
  treat(s,q)
 }
 for(const k of ammunition)buy(s,d,k,target(s,k)-s.pack[k])
 if(s.thirsty&&s.pack.water>=mouths){s.pack.water-=mouths;s.thirsty=false}
 if(s.hungry&&s.pack.ration>=mouths){s.pack.ration-=mouths;s.hungry=false}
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
 if(item)L.requests[id]={item,until:L.at+480}
 else delete L.requests[id]
}
// Dispatch one real lot per commodity. The dispatch board and the porters
// use the same priorities, so a shortage cannot attract an empty wagon.
function consignments(L,s,from,to){
 const depot=stores(L,from),dest=stores(L,to),wanted=request(L,to)
 const start=(s.id+floor(L.at/120))%goods.length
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
 for(const {k} of consignments(L,s,s.from,s.to)){
  if(room<=0)break
  if(!s.cargo[k]&&move(depot,s.cargo,k,batch[k])){
   room--
   // Passing through a stop with the old cargo isn't a new shipment.
   if(convoy&&s.spoiled)delete s.spoiled
  }
 }
 shortages(L,s.from,depot)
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
 if(delivered)depot.nextRun=L.at+360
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
 return ratio<.25?1.25:ratio<.5?1.1:ratio>1.65?.95:1
}
export function settle(p,a,id,sell,n,cost){
 const stock=inventory(p,a,id),s=merchant(p,a)
 if(s)s.orum+=sell?-cost:cost
 if(!stock||stock[id]==null)return
 stock[id]+=sell?n:-n
 if(!s)shortages(p.life,a.id==='depot-ammo'?'depot':a.id,stock)
}
// Commit only at handover. The outlaw keeps the most valuable small
// share in a personal salvage slot, out of the squad's automatic sales.
export function spoilFreight(convoy,robberRecord){
 if(convoy?.team!==4||convoy.origin!=null||!(convoy.hp>0)||convoy.wait||convoy.spoiled||
    !convoy.cargo||!(robberRecord?.hp>0)||robberRecord.salvage?.length>=8)return null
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
