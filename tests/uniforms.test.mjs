import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,items,inventory,use,itemIcon} from '../dist/gear.js'
import {labels,retireSaves,snapshot,listSaves,writeSave} from '../dist/vault.js'
import {patrolModel} from '../dist/patrol.js'
import {bindPlayerLook,visualPack} from '../dist/field-look.js'
import {dyes,identity} from '../dist/lineage.js'
import {plateIds} from '../dist/icons.js'
import {sentry} from '../dist/vesna-crew.js'
import {fabric} from '../dist/uniforms.js'
import {operativeFabric} from '../dist/operative-textile.js'
import {clothFor} from '../dist/wardrobe.js'
import {guest} from '../dist/raben-guests.js'
import {NearestFilter} from '../dist/lib/three.module.min.js'

test('A new patrol outfit cannot recolor later coats or an earlier texture',async()=>{
 const blank=()=>operativeFabric(()=>{}).map.image.data
 const first=blank(),original=first.slice()
 operativeFabric(({data})=>data.fill(0))
 assert.deepEqual(first,original)
 assert.deepEqual(blank(),original)
 // New module instances start with empty panel and material caches.
 const a=await import('../dist/uniforms.js?ion-first')
 const b=await import('../dist/uniforms.js?scout-first')
 const coat=(source,key)=>source.fabric(key).map.image.data
 const ion=coat(a,'ion'),scout=coat(a,'scout')
 assert.notEqual(ion.buffer,scout.buffer)
 assert.deepEqual(coat(b,'scout'),scout)
 assert.deepEqual(coat(b,'ion'),ion)
})

test('launch removes only old Daudheim slots, including recovery copies, even after a stale tab writes',async t=>{
 const store=new Map([['rogueSettings','untouched'],['other-game','untouched']])
 const local={removeItem:k=>store.delete(k),getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
 globalThis.localStorage=local
 t.after(()=>delete globalThis.localStorage)
 for(const slot of ['auto','bed','manual'])for(const suffix of ['','.previous'])store.set('vesna.rogue.1.'+slot+suffix,'old')
 await import('../dist/vault.js?launch')
 assert.deepEqual([...store.keys()],['rogueSettings','other-game'])
 const player={...fresh(),x:1,z:2,elapsed:0,known:new Set(),seen:new Set()}
 const save=snapshot(player,{dens:[],indoors:()=>null},0)
 for(const slot in labels){
  assert.ok(writeSave(slot,save));assert.ok(writeSave(slot,save))
 }
 store.set('vesna.rogue.1.auto','old')
 retireSaves(local)
 const slots=Object.keys(labels).length
 assert.equal(store.size,2+slots*2)
 assert.equal(listSaves().length,slots)
 store.set('vesna.rogue.2.auto','{')
 assert.equal(listSaves().length,slots)
 assert.equal(writeSave('auto',{...save,data:{...save.data,equipmentRevision:1}}),false)
})
test('every wearable has a pixel print and fits exactly one of three equipment slots',()=>{
 const p=fresh()
 const slots=['hood','vest','pack']
 const wear=Object.keys(items).filter(k=>slots.includes(items[k][1]))
 assert.deepEqual(wear.sort(),plateIds.filter(id=>!!items[id]).sort())
 const menu=inventory(p,'vest',true)
 for(const key of ['gloves','mask','boots']){
  assert.equal(items[key],undefined)
  assert.ok(!menu.includes('data-slot="'+key+'"'))
  assert.equal(use(p,key),false)
 }
 for(const id of wear){
  const slot=items[id][1]
  assert.ok(menu.includes('data-slot="'+slot+'"'))
  assert.match(itemIcon(id),/quartermaster69.webp/)
  const actor=fresh()
  if(actor.gear[slot]!==id)actor.bag.push(id)
  assert.equal(use(actor,id,slot==='pack'?'vest':'pack'),false)
  use(actor,id)
  assert.equal(actor.gear[slot],id===slot?null:id)
 }
})
test('all player coats and packs can be changed while the IK and cloth are live',t=>{
 const b=patrolModel(3),p=fresh(),look=bindPlayerLook(b)
 t.after(b.dispose)
 const m={phase:0,hit:0,walk:1,duck:0,pitch:0,ready:0,recoil:0,death:0,stride:0,poseNear:true}
 for(const id of plateIds.filter(id=>!!items[id])){
  const slot=items[id][1]
  p.gear[slot]=id
  look(p)
  b.pose(m,1)
  const pack=visualPack(p.gear)
  assert.ok(b.root.getObjectByName(pack==='research'?'Backpack':'Backpack / '+pack))
  assert.equal(b.root.getObjectsByProperty('name','Backpack').length,1)
  b.root.traverseVisible(o=>{
   if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),id)
  })
 }
 p.gear.pack=null;p.gear.hood='hood';p.gear.vest='vest'
 for(const [coat] of dyes.entries()){
  p.identity=identity({coat})
  look(p)
  assert.equal(b.head.children[0].material,fabric(coat))
  assert.equal(b.root.getObjectByName('arm1').children.find(o=>o.isMesh).material,fabric(coat))
  assert.ok(b.root.getObjectByName('Backpack / pack'))
  p.identity=identity({coat,helmet:1});look(p)
  assert.equal(b.head.children[0].material,fabric(0))
 }
 p.gear.hood='cap';look(p)
 assert.ok(b.head.getObjectByName('Visage'))
 assert.ok(!b.head.children.some(o=>o.userData.nvg))
})
test('Moth wears the issued optical helmet and indoor crews keep their assigned cuts',t=>{
 const moth=sentry(3)
 t.after(moth.dispose)
 moth.animate(1,1)
 const head=moth.root.getObjectByName('mask')
 assert.equal(head.userData.appearance.hat,'optic')
 assert.ok(head.children.some(o=>o.userData.nvg))
 for(const i of [2,4,6,9,12,13,14]){
  const {root}=guest(i,0,i===2?.814:.495,0,0)
  const coat=root.getObjectByName('Jacket').children.find(o=>o.isMesh&&!o.name)
  const kit=root.userData.kit
  assert.equal(kit.k,i<12?10:3)
  assert.equal(kit.body,i===6?'winter':i>=12?'vest':'shirt')
  assert.ok(coat.material===clothFor(kit))
  assert.equal(coat.material.map.magFilter,NearestFilter)
  assert.equal(coat.material.map.generateMipmaps,false)
 }
})
