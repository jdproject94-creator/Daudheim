import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../dist/lib/three.module.min.js'
import {patrolModel} from '../dist/patrol.js'
import {startLife,advanceLife,locate,routeInfo} from '../dist/roadlife.js'
import {rng} from '../dist/sector.js'
import {crewDesperation} from '../dist/npc-needs.js'
import {spoilFreight,stores,stolenCamp,depositSpoils,replaceLostFreight,dropFreight} from '../dist/provisions.js'

function world(t){
 t.mock.method(Math,'random',rng(104729))
 const p={x:0,z:0,elapsed:0,drops:[],factions:{v:1,states:{},raids:[]}}
 startLife(p)
 const L=p.life,s=L.squads.find(s=>s.team===7),q=L.squads.find(s=>s.team===4)
 s.pack.ration=s.pack.water=0;s.hungry=s.thirsty=true
 for(const m of s.members)Object.assign(m.mind.needs,{hunger:0,thirst:0,at:L.at})
 s.desperation=crewDesperation(s)
 q.cargo={ration:5,water:4,kit:1}
 return {p,L,s,q}
}
test('whole provision lots transfer once, both surviving people eat, and the freight crew pays the loss',t=>{
 const {L,s,q}=world(t),original=q.orum,personal={...q.pack}
 const result=spoilFreight(q,s.members[0],s,L.at,L)
 assert.deepEqual(result,['ration',5,[['water',4]]])
 assert.deepEqual(q.cargo,{ration:0,water:0,kit:1})
 assert.deepEqual(q.pack,personal)
 assert.deepEqual(q.missingPack,['tross-grain','tross-crate'])
 assert.equal(L.freightLost,9)
 assert.equal(L.freightLossOrum,5*22+4*15)
 assert.equal(q.orum,original-L.freightLossOrum)
 assert.equal(s.members[0].mind.needs.hunger,24)
 assert.equal(s.members[1].mind.needs.hunger,24)
 assert.equal(s.members[0].mind.needs.thirst,18)
 assert.equal(s.members[1].mind.needs.thirst,18)
 assert.equal(s.desperation,0)
 assert.deepEqual(s.stolenFreight.map(r=>[r.item,r.units]),[['ration',3],['water',2]])
 assert.notEqual(s.stolenFreight[0].carrier,s.stolenFreight[1].carrier)
 assert.equal(spoilFreight(q,s.members[0],s,L.at,L),null)
 const h=stolenCamp(L,s),stock=stores(L,h.id),before={ration:stock.ration,water:stock.water}
 assert.equal(depositSpoils(L,s),false)
 s.x=h.x;s.z=h.z
 assert.equal(depositSpoils(L,s),true)
 assert.deepEqual([stock.ration,stock.water],[before.ration+3,before.water+2])
 assert.equal(L.stolenDelivered,5);assert.equal(s.stolenFreight,undefined)
 assert.equal(depositSpoils(L,s),false)
})
test('reported loss survives save, physically returns on road and consumes only real replacement stock',t=>{
 let {p,L,s,q}=world(t)
 const id=q.id,from=q.from,to=q.to
 spoilFreight(q,s.members[0],s,L.at,L)
 const loss=q.orum
 p=JSON.parse(JSON.stringify(p));startLife(p);L=p.life;q=L.squads[id]
 assert.deepEqual(q.resupply.lots,{ration:5,water:4})
 q.wait=1;q.upkeep=L.at+100
 p.elapsed+=1;advanceLife(p,1,true)
 assert.deepEqual([q.from,q.to],[to,from])
 assert.equal(q.order.kind,'resupply')
 assert.equal(q.meters,0)
 const d=stores(L,from)
 d.water=0;d.ration=30
 assert.equal(replaceLostFreight(L,q),false)
 assert.equal(d.ration,30)
 d.water=30;q.cargo={}
 const before=[d.ration,d.water]
 q.wait=1;q.upkeep=L.at+100
 p.elapsed+=1;advanceLife(p,1,true)
 assert.equal(q.resupply,undefined)
 assert.deepEqual([q.from,q.to],[from,to])
 assert.equal(q.cargo.ration,5);assert.equal(q.cargo.water,4)
 assert.deepEqual([d.ration,d.water],[before[0]-5,before[1]-4])
 assert.equal(q.orum,loss)
 assert.equal(q.spoiled,undefined)
 assert.equal(L.freightReplaced,9)
 assert.equal(replaceLostFreight(L,q),false)
})
test('a stolen physical load follows its carrier through save and death without duplication',t=>{
 const {L,s,q}=world(t)
 spoilFreight(q,s.members[0],s,L.at,L)
 const r=s.stolenFreight[0],record=s.members[r.carrier]
 const saved=JSON.parse(JSON.stringify(s))
 dropFreight(saved,r.carrier)
 assert.equal(saved.stolenFreight.length,1)
 assert.deepEqual(saved.members[r.carrier].salvage[0].slice(0,2),[r.item,r.units])
 dropFreight(saved,r.carrier)
 assert.equal(saved.members[r.carrier].salvage.length,1)
 assert.equal(record.salvage,undefined)
})
const gait={phase:.5,hit:0,walk:0,stride:.78,duck:0,pitch:.13,ready:.8,recoil:0,poseNear:true,info:{name:'Liesel',gender:0},road:true}
test('surrender raises both wrists, hides only held weapon and restores grip; stolen packs swap between factions',t=>{
 const tross=patrolModel(4),wolf=patrolModel(7);t.after(()=>{tross.dispose();wolf.dispose()})
 const s={team:4,members:[{},{},{},{}],cargo:{ration:3,water:4},heldBy:28}
 tross.pose({...gait,s,index:2},.5)
 const root=tross.root,weapon=root.getObjectByName('weapon'),torso=root.getObjectByName('torso')
 root.updateMatrixWorld(true)
 for(const side of [-1,1]){
  const hand=weapon.getObjectByName('hand'+side),a=hand.userData.wrist
  const wrist=torso.worldToLocal(hand.localToWorld(new Vector3().fromArray(a)))
  assert.ok(wrist.y>.70,'both wrists raised: '+wrist.y)
  assert.ok(hand.visible)
 }
 assert.ok(weapon.children.every(c=>c.name==='hand1'||c.name==='hand-1'||!c.visible))
 assert.ok(root.getObjectByName('Grain sacks'))
 delete s.heldBy;s.missingPack=['tross-grain'];s.cargo.ration=0
 tross.pose({...gait,s,index:2},.6)
 // The recovery is eased, not a one-frame jump back to the receiver.
 assert.ok(weapon.children.every(c=>c.name==='hand1'||c.name==='hand-1'||!c.visible))
 for(const t of [.7,.8,.9,1,1.1])tross.pose({...gait,s,index:2},t)
 assert.ok(weapon.children.some(c=>c.isMesh&&c.visible)||weapon.getObjectByName('magazine').visible)
 assert.equal(root.getObjectByName('Grain sacks'),undefined)
 root.updateMatrixWorld(true)
 for(const side of [-1,1]){
  const hand=weapon.getObjectByName('hand'+side),fore=root.getObjectByName('fore'+side)
  const wrist=hand.localToWorld(new Vector3().fromArray(hand.userData.wrist))
  const cuff=fore.localToWorld(new Vector3(0,-.286,0))
  assert.ok(wrist.distanceTo(cuff)<.065,'return to actual cuff '+wrist.distanceTo(cuff))
 }
 const w={team:7,stolenFreight:[{item:'ration',units:3,carrier:1}]}
 wolf.pose({...gait,s:w,index:1},1.2)
 assert.ok(wolf.root.getObjectByName('Grain sacks'))
 assert.equal(wolf.root.userData.kit.k,7)
 delete w.stolenFreight
 wolf.pose({...gait,s:w,index:1},1.3)
 assert.equal(wolf.root.getObjectByName('Grain sacks'),undefined)
})
