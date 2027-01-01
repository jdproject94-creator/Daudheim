import test from 'node:test'
import assert from 'node:assert/strict'
import {equip,load,unload,stores,farmNext} from '../dist/provisions.js'
function crew(team=4){
 const L={at:0,squads:[],bases:{},prices:{},requests:{}}
 const members=Array.from({length:4},()=>({hp:137,mind:{health:137,bold:.45,fatigue:0}}))
 const s={id:9,team,ally:true,from:'hall',to:'camp-2',members,hp:548,farmRun:true}
 L.squads.push(s);equip(L,s)
 return {L,s}
}
test('agricultural freight debits ordinary stores, retains manifest in transit and delivers exactly once to Tor',()=>{
 let {L,s}=crew()
 const source=stores(L,'hall'),terminal=stores(L,'vesna')
 const [ration,water]=[source.ration,source.water]
 load(L,s)
 assert.deepEqual(s.farmCargo,['ration','water'])
 assert.equal(L.farmLoaded,7)
 assert.equal(s.cargo.ration,3);assert.equal(s.cargo.water,4)
 assert.equal(source.ration+s.cargo.ration,ration)
 assert.equal(source.water+s.cargo.water,water)
 assert.equal(farmNext(s),'vesna')
 unload(L,s)
 assert.equal(s.cargo.ration,3);assert.equal(s.cargo.water,4)
 assert.equal(L.farmDelivered,undefined)
 ;({L,s}=JSON.parse(JSON.stringify({L,s})))
 s.from='camp-2';s.to='vesna'
 const tor=stores(L,'vesna'),before=tor.ration+tor.water
 unload(L,s)
 assert.equal(L.farmDelivered,7)
 assert.equal(tor.ration+tor.water,before+7)
 assert.equal(s.farmCargo,undefined)
 unload(L,s)
 assert.equal(L.farmDelivered,7)
})
test('farm routing is an opt-in existing Trossmen role, not a faction-wide forced route',()=>{
 const {L,s}=crew()
 assert.equal(farmNext(s),'vesna')
 assert.equal(farmNext({...s,origin:'post-43'}),undefined)
 assert.equal(farmNext({...s,team:7}),undefined)
 assert.equal(farmNext({...s,farmRun:false}),undefined)
 assert.equal(L.squads.length,1)
})
test('an emptied reserved cargo slot is not reclassified with new freight at an intermediate stop',()=>{
 const {L,s}=crew()
 load(L,s)
 s.cargo.ration=0
 s.from='camp-2';s.to='vesna'
 stores(L,'vesna').ration=0
 L.requests.vesna={item:'ration',until:100}
 load(L,s)
 assert.equal(s.cargo.ration,0)
 unload(L,s)
 assert.equal(L.farmDelivered,4)
})
