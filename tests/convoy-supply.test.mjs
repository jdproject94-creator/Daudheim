import test from 'node:test'
import assert from 'node:assert/strict'
import {stores,equip,load,unload,supplyCamp,supplyNeed,upkeep} from '../dist/provisions.js'
import {plan} from '../dist/field-command.js'

function expedition(team=4){
 const L={at:0,squads:[],bases:{},prices:{},requests:{}}
 const members=Array.from({length:team===4?4:2},()=>({hp:137,mind:{health:137,bold:.45,fatigue:0}}))
 const s={id:1,team,ally:true,from:'depot',to:'train',members,hp:137*members.length}
 L.squads.push(s)
 equip(L,s)
 return {L,s}
}
const link=to=>({from:'depot',to,posts:[],length:300})
test('only Trossmen run regular freight and shortages direct the load and destination',()=>{
 const {L,s}=expedition()
 const origin=stores(L,s.from),dest=stores(L,s.to)
 dest.water=0
 const dry=plan(L,s,link(s.to)),full=plan(L,s,link('hall'))
 assert.equal(dry.kind,'deliver')
 assert.ok(dry.bias<full.bias)
 L.squads.push({...s,id:2})
 assert.ok(plan(L,s,link(s.to)).bias>dry.bias)
 const n=origin.water
 load(L,s)
 assert.equal(Object.keys(s.cargo).length,4)
 assert.equal(origin.water+s.cargo.water,n)
 unload(L,s)
 assert.equal(origin.water+dest.water,n)
 assert.equal(s.cargo.water,0)
 const patrol=expedition(3)
 load(patrol.L,patrol.s)
 assert.deepEqual(patrol.s.cargo,{})
 patrol.L.requests.train={item:'kit',until:150}
 stores(patrol.L,'train').kit=0
 load(patrol.L,patrol.s)
 assert.deepEqual(patrol.s.cargo,{kit:1})
})
test('a captured camp receives only physical, useful freight, consumes it and stops importing on loss',()=>{
 const {L,s}=expedition()
 const home={id:'post-1'},b=L.bases[home.id]={owner:3,taken:true}
 assert.equal(supplyNeed(L,home,s),0)
 s.cargo={water:4,ration:3,kit:1}
 const before={...s.pack}
 assert.ok(supplyNeed(L,home,s)>0)
 assert.equal(supplyCamp(L,s,home),8)
 assert.deepEqual(s.pack,before)
 assert.equal(stores(L,home.id).water,4)
 assert.equal(stores(L,home.id).m43,0)
 s.cargo.water=4
 assert.equal(supplyCamp(L,s,home),0)
 L.at=900
 assert.ok(supplyNeed(L,home,s)>0)
 assert.equal(stores(L,home.id).water,1)
 b.owner=1
 assert.equal(supplyCamp(L,s,home),0)
 b.owner=6
 assert.equal(supplyCamp(L,s,home),3)
 assert.equal(s.cargo.water,1)
 assert.equal(stores(L,home.id).water,4)
 L.at=2300
 b.taken=false
 assert.equal(supplyNeed(L,home,s),0)
})
test('the whole escort eats, drinks and receives treatment without spending cargo',()=>{
 const {L,s}=expedition()
 s.cargo={kit:1}
 s.members[3].hp=79
 L.at=900
 upkeep(L,s)
 assert.equal(s.hp,3*137+119)
 assert.deepEqual([s.pack.water,s.pack.ration,s.pack.kit],[8,4,3])
 assert.equal(s.cargo.kit,1)
 unload(L,s)
 assert.equal(s.hp,3*137+119)
 assert.deepEqual([s.pack.water,s.pack.ration,s.pack.kit],[12,8,4])
})
test('regular imports leave room for deliveries and convoys respect local reserves',()=>{
 const {L,s}=expedition()
 const d=stores(L,s.from)
 stores(L,s.to)
 L.at+=10*24*300
 stores(L,s.from)
 assert.ok(d.m43<200&&d.ammo<200&&d.coffee<16&&d.stew<18)
 d.water=10
 stores(L,s.to).water=0
 L.requests[s.to]={item:'water',until:L.at+120}
 load(L,s)
 assert.equal(d.water,10)
 assert.equal(s.cargo.water,undefined)
})
