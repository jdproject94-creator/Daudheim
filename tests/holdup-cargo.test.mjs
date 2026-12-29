import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from '../dist/lib/three.module.min.js'
import {field} from '../dist/field.js'
import {fresh,stats} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {conditions} from '../dist/sector.js'
import {injury,startLife} from '../dist/roadlife.js'
import {equip,load,spoilFreight,stores,unload} from '../dist/provisions.js'
import {snapshot,restore} from '../dist/vault.js'

test('failed handovers leave both inventories and the shipment untouched',()=>{
 const convoy={team:4,hp:80,cargo:{water:4}},robber={hp:60}
 for(const [s,q] of [
  [{...convoy,team:3},robber],[{...convoy,origin:'camp-1'},robber],
  [{...convoy,hp:0},robber],[{...convoy,wait:5},robber],
  [{...convoy,cargo:{kit:0,water:-1,coffee:.5,eye:1}},robber],
  [convoy,{hp:0}],[convoy,{hp:60,salvage:Array.from({length:8},()=>['watch',1])}]
 ]){
  const before=structuredClone([s,q])
  assert.equal(spoilFreight(s,q),null)
  assert.deepEqual([s,q],before)
 }
 const lastSlot={hp:60,salvage:Array.from({length:7},()=>['watch',1])}
 assert.deepEqual(spoilFreight(convoy,lastSlot),['water',1])
 assert.equal(lastSlot.salvage.length,8)
 assert.equal(convoy.cargo.water,3)
 assert.equal(spoilFreight(convoy,robber),null)
 assert.deepEqual(robber,{hp:60})
})

test('only fresh loading reopens a shipment and ammunition never exceeds available stock',()=>{
 const L={at:0,prices:{}},q={hp:80}
 const s={team:4,ally:true,hp:400,id:1,from:'depot',to:'train',
  members:Array.from({length:4},()=>({hp:100,mind:{health:100}}))}
 equip(L,s)
 const depot=stores(L,s.from),dest=stores(L,s.to)
 for(const k in depot)depot[k]=0
 depot.m43=80
 dest.m43=199
 load(L,s)
 assert.equal(depot.m43,60)
 assert.deepEqual(spoilFreight(s,q),['m43',5])
 assert.equal(unload(L,s),1)
 assert.equal(dest.m43,200)
 assert.equal(s.cargo.m43,14)
 load(L,s)
 assert.equal(spoilFreight(s,q),null)
 assert.equal(depot.m43+dest.m43+s.cargo.m43+q.salvage[0][1],279)
 dest.m43=0
 assert.equal(unload(L,s),14)
 depot.m43=0
 load(L,s)
 assert.ok(s.spoiled)
 depot.rounds=80
 load(L,s)
 assert.ok(!s.spoiled)
 dest.rounds=147
 assert.equal(unload(L,s),13)
 assert.deepEqual(spoilFreight(s,q),['rounds',3])
 assert.equal(s.cargo.rounds,0)
})

test('one stolen provision survives reload and a depot stop, then reaches the player through the body once',()=>{
 const land={features:[],dens:[],ruins:[],indoors:()=>null}
 const p=fresh()
 initRun(p);stats(p)
 Object.assign(p,{elapsed:0,x:0,z:0,known:new Set(),seen:new Set(),ledger:[],climate:conditions(0)})
 startLife(p)
 const convoy=p.life.squads.find(s=>s.team===4&&!s.origin),raiders=p.life.squads.find(s=>s.team===0)
 convoy.cargo={coffee:2,water:3}
 const pack={...convoy.pack}
 const robber=raiders.members[1]
 robber.salvage=[['coffee',1]]
 assert.deepEqual(spoilFreight(convoy,robber),['coffee',1])
 assert.deepEqual(convoy.pack,pack)
 const next=fresh()
 restore(next,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 startLife(next)
 const L=next.life,merchant=L.squads[convoy.id],s=L.squads[raiders.id],record=s.members[1]
 assert.deepEqual(merchant.cargo,{coffee:1,water:3})
 assert.equal(spoilFreight(merchant,s.members[0]),null)
 const buyer=stores(L,s.to),before=buyer.coffee
 unload(L,s)
 assert.equal(buyer.coffee,before+1)
 assert.equal(record.salvage.length,1)
 const world=field(new Scene(),land,{clear:()=>true},{pickup(){}},{},{},null,{focus:()=>null})
 assert.ok(injury(next,s,1,record.hp))
 const obj=world.drop(next,{s,record,team:s.team,road:true,human:true,type:'outlaw',x:next.x,z:next.z})
 assert.deepEqual(record.salvage,[])
 const view={what:'drop',obj,list:obj.list}
 const i=obj.list.findIndex(([k])=>k==='coffee'),prior=next.coffee||0
 assert.deepEqual(obj.list[i][3],{spoils:true,convoy:merchant.unit})
 assert.ok(i>=0&&world.take(next,view,i))
 assert.equal(next.coffee,prior+1)
 assert.equal(world.take(next,view,i),false)
 assert.ok(!obj.list.some(([k])=>k==='coffee'))
})
