import test from 'node:test'
import assert from 'node:assert/strict'
import {equip,stores,upkeep,unload,issueWolfSupplies} from '../dist/provisions.js'
import {person} from '../dist/individuals.js'
import {campSites} from '../dist/camp-sites.js'
import {hourSeconds} from '../dist/world-clock.js'
import {crewDesperation,npcNeedsBalance} from '../dist/npc-needs.js'

const home=campSites.find(q=>q.team===7)
const h=hourSeconds
function world(){
 return {at:0,squads:[],bases:{[home.id]:{owner:7,taken:false}},prices:{},requests:{}}
}
function replacement(L,shift){
 const members=Array.from({length:2},(_,i)=>{
  const q={hp:100};person(q,shift+'/'+i,100,17);return q
 })
 // Dispatch provisioned at the home camp, then on the road.
 const s={id:28,shift,team:7,ally:false,origin:home.id,x:home.x+80,z:home.z,
  from:'claw',to:'mark',members,hp:200}
 equip(L,s)
 L.squads=[s]
 return s
}
test('replacement Wulfshead squads debit one durable original camp reserve; reload does not restore lost provisions',()=>{
 const L=world(),a=replacement(L,0),d=stores(L,home.id)
 assert.deepEqual([a.pack.ration,a.pack.water],[4,6])
 assert.deepEqual([d.ration,d.water],[4,6])
 const b=replacement(L,1)
 assert.deepEqual([b.pack.ration,b.pack.water],[4,6])
 assert.deepEqual([d.ration,d.water],[0,0])
 const saved=JSON.parse(JSON.stringify(L))
 const c=replacement(saved,2)
 assert.deepEqual([c.pack.ration,c.pack.water],[0,0])
 assert.equal(c.desperation,0,'fresh depletion is not immediate physiological desperation')
 const before={...c.pack}
 equip(saved,c)
 assert.deepEqual(c.pack,before)
 assert.deepEqual([stores(saved,home.id).ration,stores(saved,home.id).water],[0,0])
})

test('prolonged camp supply cutoff survives replacement and causes real desperation; local collection only resumes when open',()=>{
 const L=world()
 replacement(L,0);replacement(L,1)
 const d=stores(L,home.id)
 L.bases[home.id].cut=48*h
 L.at=20*h
 const c=replacement(L,2)
 assert.deepEqual([d.ration,d.water],[0,0])
 assert.deepEqual([c.pack.ration,c.pack.water],[0,0])
 assert.ok(L.stores[home.id].shortage.water>=18)
 assert.ok(c.members.every(q=>q.mind.needs.thirst<npcNeedsBalance.critical))
 assert.ok(c.desperation>0)
 const saved=JSON.parse(JSON.stringify(L))
 equip(saved,saved.squads[0])
 assert.equal(saved.squads[0].desperation,c.desperation)
 L.bases[home.id].cut=0
 L.at+=6*h
 const reopened=stores(L,home.id)
 assert.ok(reopened.ration>0&&reopened.water>0)
 c.x=home.x;c.z=home.z
 upkeep(L,c)
 assert.ok(c.pack.water>0||!c.thirsty)
 assert.equal(crewDesperation(c),c.desperation)
})

test('outlaw road stops cannot mint meals and water; cutoff preserves existing stock, capture prevents issue',()=>{
 const L=world(),s=replacement(L,0)
 const d=stores(L,home.id)
 s.pack.ration=s.pack.water=0
 const old={ration:d.ration,water:d.water}
 unload(L,s)
 assert.equal(s.pack.ration,0);assert.equal(s.pack.water,0)
 assert.deepEqual({ration:d.ration,water:d.water},old)
 L.bases[home.id].cut=h
 issueWolfSupplies(L,s,{ration:2,water:2})
 assert.equal(s.pack.ration,2);assert.equal(s.pack.water,2)
 assert.equal(d.ration,old.ration-2);assert.equal(d.water,old.water-2)
 L.bases[home.id].cut=0;L.bases[home.id].owner=3
 issueWolfSupplies(L,s,{ration:2,water:2})
 assert.equal(s.pack.ration,2);assert.equal(s.pack.water,2)
})

test('newly captured camp does not mint a founding reserve',()=>{
 const captured=campSites.find(q=>q.team!==7),L=world()
 L.bases[home.id].owner=3
 L.bases[captured.id]={owner:7,taken:true}
 const s=replacement(L,0)
 assert.equal(s.supplyHome,captured.id)
 assert.deepEqual([s.pack.ration,s.pack.water],[0,0])
 assert.deepEqual([stores(L,captured.id).ration,stores(L,captured.id).water],[0,0])
})
