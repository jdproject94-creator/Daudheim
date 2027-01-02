import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,items,inventory,prices,tiers,stats,use} from '../dist/gear.js'
import {stock,receive,byId,recipes,initRun} from '../dist/orders.js'
import {currentPacks,retiredPack} from '../dist/pack-retirement.js'
import {assignKit} from '../dist/lineage.js'
import {visualPack} from '../dist/field-look.js'
import {snapshot,listSaves,writeSave,labels} from '../dist/vault.js'
const old=['pack','cache','sling','reliquary','saga']
test('starter kit and shop never issue a standalone backpack; the authored body pack is decorative',()=>{
 for(const start of [0,1,2]){
  const p=fresh();initRun(p);assignKit(p,{start});stats(p)
  assert.equal(p.gear.pack,null);assert.equal(p.maxSt,115)
  assert.equal(p.credits,0);assert.equal(visualPack(p.gear),'pack')
  assert.match(inventory(p,'vest',true),/Field inventory/)
  assert.match(inventory(p,'vest',true),/Mantle/)
  for(const id of old){
   assert.equal(items[id],undefined);assert.equal(tiers[id],undefined);assert.equal(prices[id],undefined)
   assert.equal(receive(p,id),'');assert.equal(use(p,id),false)
  }
  for(const faction of ['Merc','Seeker','Scientist','Remnant'])
   for(const kind of ['camp','vendor'])
    for(const tab of ['armor','supply','sell'])assert.ok(!stock(p,{kind,faction,id:'test'},tab).some(retiredPack))
  assert.ok(recipes.filter(row=>row[0]==='pack').every(row=>row[3]==='Reinforced lining'))
  p.bag.push('loden');assert.equal(use(p,'loden'),true);assert.equal(visualPack(p.gear),'loden')
  assert.equal(use(p,'loden'),true);assert.equal(visualPack(p.gear),'pack')
  const st=p.st;assert.ok(st>0)
 }
})
test('old backpacks refund acquired value and keep genuine cloak, other data, quests and source immutable',()=>{
 const d={...fresh(),gear:{...fresh().gear,pack:'cache'},bag:['pack','sling','bracken','watch'],locker:[{id:'reliquary',n:1,mod:{k:'st',rank:5}},{id:'saga',n:1},{id:'loden',n:1},{id:'ration',n:4}],
  mods:{cache:{k:'st',rank:5},sling:{k:'noise',rank:2},bracken:{k:'st',rank:3}},condition:{cache:75,bracken:83},positions:{pack:1,sling:8,bracken:12},credits:15,elapsed:30,ledger:[],
  drops:[{list:[['saga',1],['tape',1]]}],cacheState:{ledger:{stash:{list:[['cache',2],['sample',1]]}}},fieldCases:{3:{list:[['pack',1],['ration',2]]}},side:{id:'case',goal:'cache'}}
 const before=structuredClone(d)
 const out=currentPacks(d)
 assert.deepEqual(d,before)
 assert.equal(out.gear.pack,null)
 assert.deepEqual(out.bag,['bracken','watch'])
 assert.deepEqual(out.locker,[{id:'loden',n:1},{id:'ration',n:4}])
 assert.equal(out.credits,15+2600+3400+5300+2900+2*377)
 assert.equal(out.ledger[0].amount,out.credits-15)
 assert.equal(out.mods.bracken.rank,3);assert.equal(out.condition.bracken,83);assert.equal(out.positions.bracken,12)
 assert.ok(!Object.keys(out.mods).some(retiredPack));assert.ok(!Object.keys(out.positions).some(retiredPack))
 assert.deepEqual(out.drops[0].list,[['scrap',2],['tape',1]])
 assert.deepEqual(out.cacheState.ledger.stash.list,[['scrap',4],['sample',1]])
 assert.deepEqual(out.fieldCases[3].list,[['scrap',2],['ration',2]])
 assert.deepEqual(out.side,d.side);assert.equal(currentPacks(out),out)
 const starter=currentPacks({...fresh(),gear:{...fresh().gear,pack:'pack'},ledger:[]})
 assert.equal(starter.credits,0);assert.equal(starter.gear.pack,null)
})
test('valid save import upgrades the retired gear once, remains selectable, and preserves locker transfer',()=>{
 const mem=new Map(),prior=globalThis.localStorage
 globalThis.localStorage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)}
 try{
  const p=fresh();initRun(p);Object.assign(p,{x:0,z:0,y:0,elapsed:0,known:new Set(),seen:new Set(),ledger:[]})
  const land={dens:[],indoors:()=>null}
  const save=snapshot(p,land,0)
  delete save.data.packRevision
  save.data.gear.pack='sling';save.data.bag=['loden'];save.data.locker=[{id:'cache',n:1},{id:'water',n:2}]
  assert.ok(writeSave('auto',save))
  const d=listSaves().find(row=>row.slot==='auto').data
  assert.equal(d.packRevision,1);assert.equal(d.gear.pack,null)
  assert.equal(d.credits,6000)
  assert.deepEqual(d.locker,[{id:'water',n:2}])
  assert.ok(writeSave('auto',{...save,data:d}))
  assert.equal(listSaves().find(row=>row.slot==='auto').data.credits,6000)
 }finally{globalThis.localStorage=prior}
})
