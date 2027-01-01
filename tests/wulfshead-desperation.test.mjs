import test from 'node:test'
import assert from 'node:assert/strict'
import {chooseAmbush} from '../dist/convoy-risk.js'
import {desiredProvision,supplyInterest,crewDesperation} from '../dist/npc-needs.js'
import {spoilFreight} from '../dist/provisions.js'
function unit(id,team,x,count=2){
 return {x,z:200,id,team,hp:100*count,members:Array.from({length:count},(_,i)=>({hp:100,loaded:15,reserve:20,mind:{health:100,bold:.5,fatigue:0,key:i,needs:{hunger:90,thirst:90,sleep:90,at:7}}}))}
}
function setup(){
 const a=unit(1,7,240),b=unit(2,4,260,4)
 b.cargo={ration:3};b.angle=-Math.PI/2
 a.pack={ration:0,water:3};a.hungry=true
 for(const q of a.members)q.mind.needs.hunger=3
 a.desperation=crewDesperation(a)
 return {a,b,L:{at:7,squads:[a,b]}}
}
test('only desperate Wulfshead assigns an extra game-economy preference to needed real cargo',()=>{
 const {a,b,L}=setup()
 assert.ok(a.desperation>.8)
 assert.equal(desiredProvision(a,b.cargo),'ration')
 assert.ok(supplyInterest(a,b.cargo)>0)
 a.desperation=0
 assert.equal(chooseAmbush(L,a),null,'same ordinary convoy choice')
 a.desperation=crewDesperation(a)
 assert.equal(chooseAmbush(L,a),b,'desperation changes a marginal existing encounter decision')
 assert.equal(supplyInterest(a,{water:3}),0,'water is already available')
 a.team=0
 assert.equal(supplyInterest(a,b.cargo),0)
 assert.equal(chooseAmbush(L,a),null,'other faction does not inherit Wulfshead bonus')
})

test('desperation does not override no-cargo, failed encounter or existing protected location rules',()=>{
 const {a,b,L}=setup()
 b.cargo={}
 assert.equal(chooseAmbush(L,a),null)
 b.cargo={ration:3}
 b.spoiled=true
 assert.equal(chooseAmbush(L,a),null)
 b.spoiled=false
 b.x=a.x=b.z=a.z=0
 assert.equal(chooseAmbush(L,a),null)
})

test('successful urgent supply handover takes the entire lot, feeds the crew and never duplicates salvage',()=>{
 const {a,b}=setup(),q=a.members[0]
 b.cargo={ration:3,kit:2}
 const before=a.members.reduce((sum,q)=>sum+q.mind.needs.hunger,0)
 assert.deepEqual(spoilFreight(b,q,a,7),['ration',3])
 assert.equal(b.cargo.ration,0);assert.equal(b.cargo.kit,2)
 assert.equal(a.pack.ration,1)
 assert.equal(a.members.reduce((sum,q)=>sum+q.mind.needs.hunger,0),before+48)
 assert.equal(q.salvage,undefined)
 assert.equal(spoilFreight(b,q,a,7),null)
})

test('a desperate squad prefers existing trade approaches but respects recovery decisions',async()=>{
 const {plan}=await import('../dist/field-command.js')
 const {a,L}=setup();L.fronts={};L.prices={};a.reports={}
 const crossing={from:'claw',to:'mark',length:240,posts:[{site:0,meters:120}]}
 const ordinary={...crossing,posts:[]}
 const pressure=a.desperation
 a.desperation=0
 const ordinaryCrossing=plan(L,a,crossing).bias,ordinaryRoad=plan(L,a,ordinary).bias
 a.desperation=pressure
 assert.ok(plan(L,a,crossing).bias<ordinaryCrossing)
 assert.equal(plan(L,a,ordinary).bias,ordinaryRoad)
 a.members[0].hp=0
 const recovery=plan(L,a,crossing)
 assert.equal(recovery.kind,'recover')
 a.desperation=0
 assert.equal(plan(L,a,crossing).bias,recovery.bias)
})
