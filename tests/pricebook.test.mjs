import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,stats,use,items,prices,tiers,inventory,equipmentBid} from '../dist/gear.js'
import {guns} from '../dist/arsenal.js'
import {fittings,mount} from '../dist/rig.js'
import {assignKit} from '../dist/lineage.js'
import {places,conditions} from '../dist/sector.js'
import {byId,initRun,owns,quote,trade,stock,receive,repairBill,scrapYield} from '../dist/orders.js'
import {market} from '../dist/exchange.js'
import {tradeSection} from '../dist/pack-actions.js'
import {tapes} from '../dist/field-tapes.js'

const tor=byId('vesna'),mimir=byId('spire')
function customer(start=0){
 const p=fresh()
 initRun(p)
 assignKit(p,{start})
 stats(p)
 return Object.assign(p,{x:tor.x,z:tor.z,credits:900,ledger:[],elapsed:0,climate:conditions(0)})
}

test('initial pay buys food, ammunition and first aid, but no immediate upgrades',()=>{
 const p=customer()
 assert.equal(quote(p,tor,'val').cost,3950)
 assert.equal(quote(p,tor,'stk47').cost,3650)
 assert.ok(Object.values(guns).every(g=>g.price>=2000))
 assert.ok(Object.keys(tiers).every(id=>prices[id]>=1000))
 assert.ok(Object.keys(fittings).every(id=>prices[id]>1500))
 for(const a of places){
  for(const tab of ['guns','fittings','armor','supply']){
   const available=stock(p,a,tab)
   assert.ok(available.length)
   for(const id of available){
    if(owns(p,id)||tab==='supply'&&id!=='detector')continue
    const {cost}=quote(p,a,id)
    assert.ok(cost>p.credits,id+' at '+a.name+' costs '+cost)
   }
  }
 }
 assert.equal(trade(p,tor,'val','guns'),undefined)
 p.water=1 // One drink short of a full canteen.
 for(const id of ['water','ration','kit','m43'])assert.ok(trade(p,tor,id,'supply'))
 assert.equal(p.credits,900-24-35-87-80)
 assert.equal(p.m43,120)
 assert.equal(p.warsaw,0)
 assert.match(market(p,tor,'guns',{}),/3,950/)
})

test('none of the three starting outfits can be liquidated to buy the first upgrade gun',()=>{
 for(const start of [0,1,2]){
  const p=customer(start)
  for(const id of p.bag.slice())assert.ok(trade(p,tor,id,'sell'))
  assert.ok(p.credits<Math.min(...Object.keys(fittings).map(k=>prices[k])))
  for(const id of Object.values(p.gear))if(id)assert.ok(use(p,id))
  for(const id of p.bag.slice())assert.ok(trade(p,tor,id,'sell'))
  for(const id of stock(p,tor,'sell'))while(p[id]>0)assert.ok(trade(p,tor,id,'sell'))
  assert.ok(p.credits<quote(p,tor,'val').cost)
 }
})

test('supply deliveries, camp assortment, equipment tiers and faction discounts stay distinct',()=>{
 const p=customer(),camp=places.find(a=>a.kind==='camp')
 p.life={prices:{vesna:{rate:.9,until:10}}}
 assert.equal(quote(p,tor,'ammo').cost,72)
 assert.equal(quote(p,tor,'val').cost,3950)
 p.elapsed=10
 assert.equal(quote(p,tor,'ammo').cost,80)
 assert.equal(quote(p,mimir,'detector').cost,Math.round(2550*.85))
 assert.equal(quote(p,tor,'detector').cost,2550)
 assert.ok(stock(p,camp,'fittings').includes('arc1'))
 assert.ok(!stock(p,camp,'fittings').includes('K8'))
 assert.ok(stock(p,tor,'fittings').includes('K8'))
 assert.match(inventory(p,p.gear.val,true),/piece g2 chosen/)
 assert.match(inventory(p,'pm',true),/piece g1 chosen/)
 assert.equal(scrapYield('hood'),2)
 assert.equal(scrapYield('eclipse'),6)
 p.condition.vest=40
 assert.ok(repairBill(p,{id:'depot-repair'},'vest')<repairBill(p,tor,'vest'))
})

test('maximum discounts cannot produce a profit on guns, included ammo, clothing or attachments',()=>{
 const p=customer()
 p.skills.barter=20
 p.reputation.Merc=100
 p.life={prices:{vesna:{rate:.9,until:10}}}
 for(const id of [...Object.keys(guns),...Object.keys(tiers),...Object.keys(fittings),'knife']){
  const gun=guns[id]
  const resale=quote(p,tor,id,true).cost
  const ammo=gun?gun.cap*prices[gun.ammo]:0
  const purchase=quote(p,tor,id).cost
  assert.ok(resale>0&&resale+ammo<purchase,id)
 }
 p.credits=10000
 assert.ok(trade(p,tor,'val','guns'))
 assert.equal(p.credits,10000-2844)
 assert.ok(trade(p,tor,'arc1','fittings'))
 assert.ok(mount(p,'val','arc1'))
 const bid=equipmentBid(p,'val')
 assert.match(inventory(p,'val',true),new RegExp('Resale '+bid))
 const before=p.credits
 assert.ok(trade(p,tor,'val','sell'))
 assert.equal(p.credits,before+bid)
 assert.equal(p.arc1,1)
 assert.equal(p.ammo,20)
 assert.equal(trade(p,tor,'val','sell'),undefined)
 assert.ok(trade(p,tor,'arc1','sell'))
 assert.ok(p.credits<10000)
})

test('serialized copies and recovered tape values survive the same trade rules',()=>{
 const p=customer()
 receive(p,'stk47',1,{mounts:{},loaded:4})
 const copy=p.bag.at(-1)
 assert.match(copy,/^stk47~/)
 assert.equal(quote(p,tor,copy,true).cost,quote(p,tor,'stk47',true).cost)
 const t=tapes[0]
 receive(p,t.id)
 assert.equal(prices[t.id],t.price)
 assert.match(items[t.id][0],/Damaged tape/)
 assert.ok(!stock(p,tor,'sell').includes(t.id))
 assert.equal(trade(p,tor,t.id,'sell'),undefined)
 assert.equal(p[t.id],1)
})

test('trade keeps merchant stock left and the protected player pack right, including direct Sell entry',()=>{
 const p=customer()
 p.ration=3
 p.side={part:'ration',qty:3,name:'Delivery'}
 for(const tab of ['supply','sell']){
  const html=market(p,tor,tab,{})
  const [left,right]=html.split('data-counter="sell"')
  assert.match(left,/data-counter="supply".*data-trade="ration"/)
  assert.match(right,/data-held="ration" disabled/)
  assert.doesNotMatch(right,/data-trade="ration"/)
 }
 assert.equal(trade(p,tor,'ration','sell'),undefined)
 assert.equal(p.ration,3)
 assert.doesNotMatch(market(p,tor,'mods',{}),/data-counter=/)
})

test('clicks and context actions follow the counter even when the entry tab was Sell',()=>{
 const tile=counter=>({closest:selector=>selector==='[data-counter]'?{dataset:{counter}}:null})
 assert.equal(tradeSection(tile('supply'),'sell'),'supply')
 assert.equal(tradeSection(tile('sell'),'guns'),'sell')
})
