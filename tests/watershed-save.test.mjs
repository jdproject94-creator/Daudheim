import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../dist/gear.js'
import {regions,places} from '../dist/sector.js'
import {survey} from '../dist/anomaly-fields.js'
import {initRun,byId} from '../dist/orders.js'
import {snapshot,restore} from '../dist/vault.js'
import {startLife,advanceLife,migrateRoads,locate} from '../dist/roadlife.js'
import {paths} from '../dist/routes.js'
import {previousLength} from '../dist/watershed-miles.js'
import {campSites,hideouts} from '../dist/camp-sites.js'
import {exits} from '../dist/camp-routes.js'
import {buildLandmarks} from '../dist/landmarks.js'
import {myths} from '../dist/myths.js'
import {water,seams} from '../dist/terrain.js'
import {relocate,recoverBanks} from '../dist/crossing.js'
import {bridges,ring} from '../dist/hydrology.js'

const land={...regions(),walls:[],indoors:()=>null}
survey(land)
for(const d of land.dens)d.slots=[]
land.features=[...places,...hideouts,...land.ruins,...land.fields]
buildLandmarks(land)
const pos=({x,z})=>({x,z})
function play(){
 const p=fresh()
 initRun(p)
 Object.assign(p,{x:0,z:6,elapsed:0,known:new Set(),seen:new Set(),ledger:[]})
 return p
}
function oldSave(){
 const p=play()
 startLife(p)
 const s=JSON.parse(JSON.stringify(snapshot(p,land,0)))
 delete s.data.watershed
 return s
}
function load(s){
 const p=play()
 restore(p,s,land,0,()=>{})
 startLife(p)
 return p
}
test('both directions of every historical link preserve fractional progress and terminal waits',()=>{
 let count=0
 for(const [a,b,line] of paths){
  const old=previousLength(a,b)
  if(!old)continue
  count++
  let length=0
  for(let i=2;i<line.length;i+=2)length+=Math.hypot(line[i]-line[i-2],line[i+1]-line[i-1])
  for(const [from,to] of [[a,b],[b,a]]){
   const s={from,to,meters:.23*old,breakAt:.78*old,members:[]}
   const resting={...s,wait:36}
   migrateRoads({v:2,squads:[s,resting]})
   assert.ok(Math.abs(s.meters-length*.23)<1e-6)
   assert.ok(Math.abs(s.breakAt-length*.78)<1e-6)
   assert.ok(Math.abs(resting.meters-length)<1e-6)
   assert.deepEqual(pos(s),pos(locate(s)))
   assert.equal(resting.wait,36)
  }
 }
 assert.equal(count,61)
})
test('migration is repeatable from the original save, runs once per lineage and preserves cargo and casualties',()=>{
 const save=oldSave(),L=save.data.life
 const trader=L.squads.find(s=>s.team===4)
 Object.assign(trader,{from:'pump',to:'depot',cargo:{ration:9,kit:4},meters:304.98255137699766*.5,
  order:{kind:'contest',site:999,until:12},sortie:{kind:'return',path:[{x:1,z:1}]},ambush:9})
 trader.hp-=trader.members[2].hp
 trader.members[2].hp=0
 const fallen=L.squads[0]
 for(const q of fallen.members)q.hp=0
 Object.assign(fallen,{hp:0,due:3600})
 const raw=structuredClone(save)
 const p=load(save),s=p.life.squads[trader.id]
 assert.deepEqual(save,raw)
 assert.equal(s.meters,load(save).life.squads[s.id].meters)
 assert.ok(s.meters>400)
 assert.equal(s.sortie,undefined)
 assert.equal(s.ambush,undefined)
 assert.notEqual(s.order?.site,999)
 assert.deepEqual(s.cargo,trader.cargo)
 assert.equal(s.members[2].hp,0)
 assert.equal(p.life.squads[0].due,3600)
 assert.equal(p.life.squads[0].hp,0)
 assert.equal(p.life.seed,L.seed)
 const updated=JSON.parse(JSON.stringify(snapshot(p,land,0)))
 assert.equal(updated.data.watershed,1)
 const q=load(updated)
 assert.equal(q.life.squads[s.id].meters,s.meters)
 advanceLife(q,4,true)
 assert.equal(q.life.squads[0].hp,0)
 assert.ok(q.life.squads.every(s=>Number.isFinite(s.x)&&Number.isFinite(s.z)))
})
test('camp defenders use the new departure without losing control, time held or dead guards',()=>{
 const save=oldSave(),L=save.data.life,h=campSites.find(o=>o.previous)
 const guard=h.id+'-0',s=L.squads[0],road=exits[h.id][Number(s.ally)]
 s.sortie={home:h.id,kind:'occupy',rest:true,until:72,trace:[{x:0,z:0}]}
 L.bases[h.id]={owner:s.team,taken:true,hold:43}
 save.data.factions.states[guard]={hp:0,until:750}
 const p=load(save),unit=p.life.squads[s.id]
 assert.deepEqual(p.life.bases[h.id],L.bases[h.id])
 assert.deepEqual(p.factions.states[guard],{hp:0,until:750})
 assert.deepEqual(unit.sortie.returnPath,road.path)
 assert.equal(unit.sortie.until,72)
 assert.equal(unit.meters,road.meters)
 assert.equal(unit.x,h.x)
})
test('coordinates follow discoveries, trader counters, contracts and the recording case ledger',()=>{
 const save=oldSave(),d=save.data
 const moved=land.ruins.find(o=>o.previous),signal=land.landmarks[7]
 const h=byId('pump'),origin=byId('hall')
 d.known=['pump@3750,680','signal7@-2010,-5250',moved.name+'@'+Math.round(moved.previous.x*10)+','+Math.round(moved.previous.z*10)]
 d.pin={x:371,z:64,name:h.name}
 d.event={id:'aid',place:'pump',x:375,z:68}
 d.side={id:'mail',goal:'pump',issuer:'hall',metres:10,pay:91}
 d.cacheState={parcel:{goal:'pump',x:371,z:64,pay:94},trails:{tape1:{x:-201,z:-522}},ledger:{'archive@-20100,-52200':{list:[['tape',1]]}}}
 const p=load(save)
 assert.ok([h,moved,signal].every(o=>p.known.has(o)))
 assert.deepEqual(pos(p.pin),pos(h.vendor))
 assert.deepEqual(pos(p.event),pos(h))
 assert.deepEqual(pos(p.cacheState.parcel),pos(h.vendor))
 assert.equal(p.side.pay,91)
 assert.equal(p.side.metres,Math.round(Math.hypot(h.vendor.x-origin.vendor.x,h.vendor.z-origin.vendor.z)))
 assert.deepEqual(pos(p.cacheState.trails.tape1),{x:signal.openX,z:signal.openZ})
 assert.deepEqual(p.cacheState.ledger['archive@'+signal.openX*100+','+signal.openZ*100].list,[['tape',1]])
 d.pin={name:'Fáfnir’s Spine',x:-452,z:221}
 assert.deepEqual(pos(load(save).pin),pos(myths.find(o=>o.id==='myth-bones')))
 d.pin={name:'Muspelheim',x:786,z:-801}
 assert.deepEqual(pos(load(save).pin),pos(seams.find(o=>o.name===d.pin.name)))
 d.pin={name:'Waypoint',x:45,z:173}
 assert.deepEqual(load(save).pin,d.pin)
})
test('only unsafe legacy positions move to dry, unblocked ground, preserving the separate Messel floor and stashes',()=>{
 const [x,z]=ring.find(([x,z])=>water(x,z)>1)
 const phys={blocked:(u,v)=>Math.hypot(u-x,v-z)<21}
 const p={x,z,y:2,vy:3}
 relocate(p,{blocked:()=>false},false)
 assert.deepEqual(p,{x,z,y:2,vy:3})
 relocate(p,phys,true,land.fields)
 assert.equal(water(p.x,p.z),0)
 assert.equal(phys.blocked(p.x,p.z),false)
 assert.ok(Math.hypot(p.x-x,p.z-z)<100)
 assert.equal(p.y,0)
 assert.equal(p.vy,0)
 const bridge=pos(bridges[0])
 relocate(bridge,{blocked:()=>false},true)
 assert.deepEqual(bridge,pos(bridges[0]))
 const q={inMessel:true,x:3,z:8,pin:{x,z},cacheState:{stashes:[{x,z,id:'stash-3'}],ledger:{'stash-3':{list:[['kit',2]]}}}}
 recoverBanks(q,phys,land.fields)
 assert.deepEqual(pos(q),{x:3,z:8})
 const stash=q.cacheState.stashes[0]
 assert.deepEqual(pos(q.pin),pos(stash))
 assert.equal(water(stash.x,stash.z),0)
 assert.deepEqual(q.cacheState.ledger[stash.id].list,[['kit',2]])
})
test('a displaced field and den keep harvest, wound and respawn ledgers',()=>{
 const d=oldSave(),p=play()
 const i=land.fields.findIndex(f=>f.previous&&Math.hypot(f.x-f.previous.x,f.z-f.previous.z)>30)
 const f=land.fields[i],den=land.dens.find(o=>o.previous&&Math.hypot(o.x-o.previous.x,o.z-o.previous.z)>30)
 const local={...land,dens:land.dens.slice()}
 local.dens[den.index]={...den,slots:[{x:den.x+3,z:den.z},{x:den.x-3,z:den.z}]}
 d.data.animals=[[den.index,0,0,{...den.previous,chase:true,hp:11}],[den.index,1,81,null]]
 d.data.harvest[i]=58
 d.data.boltFinds[i]={key:i,id:'spark',x:f.previous.x+4,z:f.previous.z}
 d.data.event={id:'bloom',...f.previous}
 d.data.known=['wunder@'+Math.round(f.previous.x*10)+','+Math.round(f.previous.z*10)]
 const actors=[]
 restore(p,d,local,27,(_,slot,state)=>actors.push(state))
 assert.equal(actors.length,1)
 assert.deepEqual(actors[0],{x:den.x+3,z:den.z,hp:11,chase:false})
 assert.equal(local.dens[den.index].slots[1].until,108)
 assert.equal(p.harvest[i],58)
 assert.deepEqual(pos(p.event),pos(f))
 assert.ok(p.known.has(f))
 assert.ok(Math.abs(p.boltFinds[i].x-f.x-4)<1e-6)
})

test('a Messel save restores a moving cage and later the observation deck',async()=>{
 const {board,ride,restoreLift,rimPhysics}=await import('../dist/messel-route.js')
 const p=play(),runtime={p,pitClock:4,pit:{rim:rimPhysics([])},pitPhys:{blocked:()=>true}}
 Object.assign(p,{inMessel:true,rim:false,x:9.74,z:-14.3,y:0})
 board(runtime)
 ride(p,p.pitTime=28)
 function resume(){
  const saved=JSON.parse(JSON.stringify(snapshot(p,land,0)))
  const restored={...runtime,p:load(saved),pitClock:0}
  restoreLift(restored)
  assert.equal(restored.pitClock,p.pitTime)
  for(const key of ['rim','x','y','z','hoist'])assert.deepEqual(restored.p[key],p[key])
 }
 resume()
 ride(p,p.pitTime=51)
 Object.assign(p,{x:4,z:-128})
 resume()
})

test('saved Wolfshead display labels migrate to Wulfshead without changing crew or bounty identity',()=>{
 const p=play();startLife(p)
 const save=JSON.parse(JSON.stringify(snapshot(p,land,0)))
 save.data.life.news=[{faction:'Wolfshead',desc:'Pale Hounds reported',unit:'Wolfshead crew'}]
 save.data.life.bounties=[{id:'bounty987',team:7,faction:'Wolfshead',unit:'Wolfshead crew',incidents:[]}]
 save.data.life.closedBounties=[{id:'bounty986',team:7,faction:'Pale Hounds',unit:'Wolfshead crew',incidents:[]}]
 const q=play();restore(q,save,land,0,()=>{})
 assert.equal(q.life.news[0].faction,'Wulfshead')
 assert.equal(q.life.news[0].desc,'Wulfshead reported')
 assert.equal(q.life.bounties[0].faction,'Wulfshead')
 assert.equal(q.life.bounties[0].id,'bounty987')
 assert.equal(q.life.bounties[0].team,7)
 assert.equal(q.life.closedBounties[0].faction,'Wulfshead')
 assert.equal(q.life.closedBounties[0].id,'bounty986')
})

test('Retired Ward pins and plate entries are cleared without losing unrelated records',()=>{
 for(const [x,z] of [[-12,32],[-5,38]]){
  const s=oldSave()
  s.data.pin={name:'The Ward',x,z}
  s.data.lore=[{id:'ward',title:'The Ward'},{id:'route',title:'South road'}]
  const p=load(s)
  assert.equal(p.pin,null)
  assert.deepEqual(p.lore.map(e=>e.id),['route'])
  assert.equal(s.data.lore.length,2)
 }
})
