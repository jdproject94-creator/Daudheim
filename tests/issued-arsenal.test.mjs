import test from 'node:test'
import assert from 'node:assert/strict'
import {guns} from '../dist/arsenal.js'
import {base} from '../dist/rig.js'
import {issueFor} from '../dist/field-issue.js'
import {patrolModel} from '../dist/patrol.js'
import {fresh,items,register,use,stats} from '../dist/gear.js'
import {initRun,stock,trade,receive} from '../dist/orders.js'
import {trails} from '../dist/recordings.js'
import {broker,places,conditions} from '../dist/sector.js'
import {arms} from '../dist/inspect-arms.js'
import {listSaves,restore,snapshot,writeSave} from '../dist/vault.js'
import {recover} from '../dist/drop.js'

const land={features:[],ruins:[],dens:[],indoors:()=>null}
const issued=['pm','stk47','val']
const saleArms=[...issued,'wardbore']
const retired='falcon kestrel vektor grom berkut jackal wraith volk lynx ulf norn brine lance rook eiger'.split(' ')
function player(){
 const p=fresh()
 initRun(p);stats(p)
 return Object.assign(p,{elapsed:0,x:broker.x,z:broker.z,credits:5000,climate:conditions(0),known:new Set(),seen:new Set(),ledger:[]})
}
test('All weapon offers, inspection models and archive rewards use the issued arsenal',()=>{
 const p=player()
 assert.deepEqual(Object.keys(guns).sort(),['bow',...saleArms])
 assert.deepEqual(arms.filter(a=>a.id.startsWith('gun-')).map(a=>a.id.slice(4)).sort(),['bow','knife',...saleArms,'zweihander'])
 for(const vendor of places){
  const offer=stock(p,vendor,'guns')
  assert.ok(offer.some(id=>issued.includes(id)))
  for(const id of offer)assert.ok(issued.includes(id)||id==='wardbore'&&vendor.id==='vesna'||id==='knife'||id==='zweihander')
 }
 for(const [,prize] of trails)assert.ok(issued.includes(prize)||prize==='arc1')
 for(const id of retired){
  assert.equal(items[id],undefined)
  assert.equal(register(id+'~8'),false)
  assert.equal(receive(p,id),'')
 }
})
test('All nine teams shoulder a native issue mesh, with matching feed and flash joints',()=>{
 const choices=new Set()
 for(let team=0;team<9;team++){
  const actor=patrolModel(team)
  try{
   const gun=actor.root.getObjectByName('weapon')
   assert.equal(gun.userData.rifle,issueFor(0,team))
   for(const serial of [0,2,3]){
    const rifle=issueFor(serial,team)
    choices.add(rifle)
    actor.pose({rifle,phase:.1,walk:.7,duck:.3,ready:.9,pitch:0,hit:0,death:0,recoil:0,stride:1,poseNear:true},0)
    assert.equal(gun.userData.rifle,rifle)
    const surfaces=gun.children.filter(o=>o.isMesh&&!o.name)
    assert.equal(surfaces.length,1)
    assert.ok(surfaces[0].geometry.userData.ranges.length)
    assert.equal(gun.getObjectByName('flash').position.z,gun.userData.muzzle)
    assert.equal(gun.getObjectByName('magazine').userData.mount.length,3)
   }
  }finally{actor.dispose()}
 }
 assert.deepEqual([...choices].sort(),issued)
})
test('The player can buy the bow and arrows from Metzger and keep them equipped through a save',()=>{
 const p=player()
 assert.deepEqual(stock(p,broker,'guns'),['bow','arrows'])
 assert.ok(trade(p,broker,'bow','guns'))
 assert.ok(trade(p,broker,'arrows','guns'))
 assert.ok(use(p,'bow','second'))
 const next=player()
 restore(next,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 assert.deepEqual([next.gear[next.gun],next.mag.bow,next.arrows],['bow',1,8])
})
test('Legacy saves retain separate physical guns, spares, mounted parts and stored loot across two loads',t=>{
 const db=new Map(),key='vesna.rogue.2.manual',original=globalThis.localStorage
 globalThis.localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
 t.after(()=>{if(original)globalThis.localStorage=original;else delete globalThis.localStorage})
 const save=snapshot(player(),land,0),d=save.data
 delete d.armsRevision
 Object.assign(d.gear,{val:'berkut',second:'rook~12',pm:'falcon'})
 d.bag=['stk47','pm','val','grom','bow']
 d.serial=12
 Object.assign(d.mag,{berkut:59,'rook~12':21,falcon:17,grom:5,bow:1})
 d.condition.berkut=61
 d.mounts={berkut:{optic:'K8',mag:'longmag'},falcon:{optic:'arc1'},'rook~12':{mag:'longmag'}}
 d.locker=[{id:'wraith',n:1,loaded:32,mounts:{rail:'rail'}}]
 d.drops=[{rifle:'volk',list:[['brine',1,{mounts:{muzzle:'brake'},loaded:7},{id:'brine~10',condition:24}]]}]
 d.cacheState.ledger={one:{list:[['norn',1]]}}
 d.life={squads:[{members:[{salvage:[['kestrel',1]]}]}]}
 db.set(key,JSON.stringify(save))
 const [found]=listSaves()
 assert.ok(found)
 const p=player()
 restore(p,found,land,0,()=>{})
 assert.deepEqual([p.gear.val,p.gear.second,p.gear.pm],['stk47~13','val~12','pm~14'])
 assert.deepEqual(p.bag,['stk47','pm','val','stk47~15','bow'])
 assert.deepEqual([p.mag[p.gear.val],p.mag[p.gear.second],p.mag[p.gear.pm],p.m43,p.rounds],[30,21,13,129,36])
 assert.equal(p.condition[p.gear.val],61)
 assert.equal(p.mounts[p.gear.pm].optic,'arc1')
 assert.equal(p.mounts[p.gear.second].mag,'longmag')
 assert.deepEqual([p.K8,p.longmag],[1,1])
 assert.equal(p.locker[0].loaded,30)
 assert.equal(base(p.locker[0].id),'stk47')
 assert.deepEqual(p.locker.slice(1),[{id:'rail',n:1},{id:'m43',n:2}])
 assert.equal(p.drops[0].rifle,'val')
 assert.deepEqual(p.drops[0].list[1],['brake',1])
 recover(p,p.drops[0].list[0])
 assert.equal(p.condition['stk47~10'],24)
 assert.equal(p.mag['stk47~10'],7)
 assert.equal(p.life.squads[0].members[0].salvage[0][0],'pm')
 assert.equal(p.cacheState.ledger.one.list[0][0],'stk47')
 assert.ok(writeSave('manual',save))
 assert.equal(save.data.gear.val,'berkut')
 assert.ok(writeSave('manual',snapshot(p,land,0)))
 const [again]=listSaves()
 assert.deepEqual(again.data.mag,p.mag)
 assert.deepEqual(again.data.bag,p.bag)
 assert.equal(again.data.K8,1)
 assert.equal(again.data.m43,129)
})
