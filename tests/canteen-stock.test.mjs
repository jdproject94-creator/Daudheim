import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,stats,use,inventory,canteenLevel,refillCanteen} from '../dist/gear.js'
import {slotsFor,cycleSlot,drawSlot,assignSlot} from '../dist/hotbar.js'
import {optionsFor} from '../dist/pack-actions.js'
import {byId,initRun,stock,quote,trade,receive} from '../dist/orders.js'
import {stores} from '../dist/provisions.js'
import {market} from '../dist/exchange.js'
import {contents,transfer} from '../dist/locker.js'
import {bindDrops,discard,stashUnits,recover} from '../dist/drop.js'
import {snapshot,restore} from '../dist/vault.js'
import {conditions,places} from '../dist/sector.js'

const counter=byId('vesna')
function player(){
 const p=fresh()
 initRun(p);stats(p)
 const {x,z}=counter.vendor||counter
 return Object.assign(p,{x,z,credits:900,elapsed:0,climate:conditions(0),ledger:[],seen:new Set(),known:new Set()})
}

test('An empty canteen still occupies its inventory cell and can be drawn or rebound',()=>{
 const p=player()
 p.thirst=0
 assert.equal(p.water,2)
 assert.equal(slotsFor(p)[5],'water')
 inventory(p,'water',true)
 const cell=p.positions.water
 assert.ok(use(p,'water')&&use(p,'water'))
 assert.equal(p.thirst,96)
 assert.ok(!use(p,'water'))
 const html=inventory(p,'water',true)
 assert.equal(p.positions.water,cell)
 assert.match(html,/Field canteen · 0\/2/)
 assert.match(html,/data-use="water" disabled>Empty/)
 assert.ok(assignSlot(p,0,'water'))
 p.tool=p.hotbar[9]
 assert.equal(cycleSlot(p,1),0)
 assert.ok(drawSlot(p,0,{tool:id=>{p.tool=id}}))
 assert.equal(p.tool,'water')
})

test('A vendor charges one local quote per drink and never charges a full canteen',()=>{
 const p=player()
 p.water=0
 p.life={at:0,prices:{}}
 const shop=stores(p.life,counter.id)
 shop.water=2
 assert.match(market(p,counter,'supply',{}),/Canteen refill/)
 for(const n of [1,2]){
  const before=p.credits,q=quote(p,counter,'water')
  assert.equal(q.amount,1)
  assert.ok(trade(p,counter,'water','supply'))
  assert.equal(p.credits,before-q.cost)
  assert.equal(shop.water,2-n)
  assert.equal(p.water,n)
 }
 shop.water=1
 const paid=p.credits
 assert.match(market(p,counter,'supply',{}),/data-trade="water" disabled.*?<em>Full<\/em>/)
 assert.ok(!trade(p,counter,'water','supply'))
 assert.equal(shop.water,1)
 assert.equal(p.credits,paid)
 p.water=0;shop.water=0
 assert.ok(!trade(p,counter,'water','supply'))
 assert.equal(p.credits,paid)
})

test('A free refill cannot be sold, moved into storage or stashed for a second fill',()=>{
 const p=player()
 p.water=0
 assert.equal(refillCanteen(p),2)
 assert.ok(!stock(p,counter,'sell').includes('water'))
 assert.deepEqual(quote(p,counter,'water',true),{amount:0,cost:0})
 assert.ok(!trade(p,counter,'water','sell'))
 assert.ok(!contents(p).some(row=>row.id==='water'))
 assert.doesNotMatch(inventory(p,'water',true),/data-stash="water"/)
 assert.ok(optionsFor(p,'water',true).every(a=>!a.params.discard&&!a.params.stash))
 bindDrops(p,()=>assert.fail('water reached stash placement'))
 assert.ok(!discard(p,'water',true)&&!stashUnits(p,'water',1))
 assert.equal(refillCanteen(p),0)
 assert.equal(p.water,2)
})

test('Saves retain empty and overfull counts, including recovered and previously stored water',()=>{
 const land={features:places,ruins:[],dens:[],indoors:()=>null}
 let p=player()
 p.water=0
 p.locker.push({id:'water',n:3})
 function reload(){
  const saved=structuredClone(snapshot(p,land,0))
  p=player()
  restore(p,saved,land,0,()=>{})
 }
 reload()
 assert.equal(p.water,0)
 assert.equal(refillCanteen(p,1),1)
 assert.equal(refillCanteen(p),1)
 assert.equal(transfer(p,'case',0,true).n,3)
 recover(p,['water',1])
 assert.equal(receive(p,'water'),'Filtered water')
 reload()
 assert.equal(p.water,7)
 assert.equal(canteenLevel(p),'2/2 +5')
 assert.equal(refillCanteen(p),0)
 assert.ok(!trade(p,counter,'water','supply'))
 p.thirst=1
 assert.ok(use(p,'water'))
 assert.equal(p.water,6)
 assert.equal(canteenLevel(p),'2/2 +4')
})
