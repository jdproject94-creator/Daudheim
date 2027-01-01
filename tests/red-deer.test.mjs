import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Scene,Group,Vector3,Sphere,Ray,PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {deerHerd,deerSites,deerMeadow} from '../dist/deer-herd.js'
import {grazeAt,walkSteps,runSteps} from '../dist/deer-motion.js'
import {loadDeer} from '../dist/deer-audio.js'
import {redDeer} from '../dist/red-deer.js'
import {ground,water} from '../dist/terrain.js'
import {safe,broker,regions} from '../dist/sector.js'
import {districtAt,districts,localityAt} from '../dist/biomes.js'
import {snapshot,restore} from '../dist/vault.js'
import {fauna} from '../dist/inspect-fauna.js'
import {collision} from '../dist/movement.js'
import {magazine} from '../dist/ballistics.js'
import {recordWound} from '../dist/predation.js'
import {guns} from '../dist/arsenal.js'
import {field} from '../dist/field.js'
import {stock,initRun,quote} from '../dist/orders.js'
import {itemIcon,fresh} from '../dist/gear.js'

function meadow(){
 const scene=new Scene(),phys=collision([]),cues=[]
 const land={features:[],ruins:[],shadow:()=>new Group(),indoors:()=>false}
 const sounds={deer:id=>cues.push(id),pickup(){}}
 const p=fresh()
 initRun(p)
 Object.assign(p,{x:-73,z:105,elapsed:708})
 const sites=deerSites(land,phys),herd=deerHerd(scene,land,phys,sounds,sites.slice(0,1))
 herd.reset(p)
 const step=(frames=1)=>{
  for(let i=0;i<frames;i++){p.elapsed+=1/60;herd.update(p,1/60,p.elapsed)}
 }
 const world=field(scene,land,phys,sounds,{},{},{},{focus:()=>null})
 return {scene,land,phys,p,herd,sites,step,m:herd.list[0],cues,world}
}

test('deer occupy stable dry ranges, share one draw per stag and use no monster slots',()=>{
 const {land,phys,sites,herd,m}=meadow()
 // This open collision fixture had 25 central and 40 western homes in v230.
 const central=sites.filter(q=>localityAt(q.x,q.z)==='Dornwald')
 const west=sites.filter(q=>districts.w.includes(localityAt(q.x,q.z)))
 assert.equal(central.length+west.length,sites.length)
 assert.equal(central.length,19)
 assert.equal(west.length,54)
 for(const a of sites)for(const b of sites)if(a!==b)
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=(central.includes(a)&&central.includes(b)?165:123))
 assert.deepEqual(sites,deerSites(land,phys))
 assert.equal(new Set(sites.map(q=>q.id)).size,sites.length)
 for(const q of sites)assert.ok(!safe(q.x,q.z)&&water(q.x,q.z)<.08)
 assert.ok(m.active&&m.passive&&!m.chase)
 assert.equal(m.x,deerMeadow.x)
 for(const q of herd.list){
  assert.equal(q.mesh.geometry,m.mesh.geometry)
  assert.equal(q.mesh.material,m.mesh.material)
  assert.equal(q.mesh.skeleton.bones.length,19)
 }
})
test('an alarm carries a stag across the western boundary and it walks back after a reload',()=>{
 const {scene,land,phys,sites}=meadow()
 const home=sites.find(o=>o.id==='deer:-542:-546')
 assert.equal(districtAt(home.x,home.z),'w')
 const herd=deerHerd(scene,land,phys,{},[home]),m=herd.list[0]
 const p={x:home.x-24,z:home.z,elapsed:0}
 herd.reset(p)
 m.facing=Math.PI/2
 herd.alert(p,50)
 function tick(){
  const {x,z}=m
  p.elapsed+=1/30;herd.update(p,1/30,p.elapsed)
  assert.ok(m.active&&Math.hypot(m.x-x,m.z-z)<.29)
 }
 for(let i=0;i<120;i++)tick()
 assert.equal(districtAt(m.x,m.z),'n')
 assert.ok(m.alarm>p.elapsed)
 const {x,z}=m
 p.wildlife=structuredClone(p.wildlife)
 herd.reset(p)
 assert.deepEqual([m.x,m.z],[x,z])
 for(let i=0;i<1500;i++){
  tick()
  if(m.alarm<=p.elapsed&&districtAt(m.x,m.z)==='n')assert.equal(m.mode,'walk')
 }
 assert.equal(districtAt(m.x,m.z),'w')
})

test('coordinate saves retain western wounds and respawn timers while retired ranges stay empty',()=>{
 const {scene,land,phys,sites}=meadow()
 const world={...land,ruins:regions().ruins,dens:[],walls:[]}
 const p=fresh()
 initRun(p)
 const west='deer:-1154:-321',east='deer:894:-243'
 const state=(x,z)=>({x,z,last:50,hp:35,shot:true,facing:1,alarm:0})
 Object.assign(p,{x:-1154,z:-303,elapsed:50,known:new Set(),seen:new Set(),wildlife:{
  [west]:state(-1154,-321),[east]:state(894,-243),
  'deer:-73:90':{...state(-73,90),hp:0,until:600}
 }})
 const saved=JSON.parse(JSON.stringify(snapshot(p,world,0)))
 const q=fresh()
 initRun(q)
 restore(q,saved,world,0,()=>{})
 const herd=deerHerd(scene,land,phys,{},sites)
 herd.reset(q)
 assert.equal(herd.list.find(m=>m.active&&m.id===west).hp,35)
 Object.assign(q,{x:894,z:-243})
 herd.reset(q)
 assert.ok(!herd.list.some(m=>m.active))
 Object.assign(q,{x:-73,z:105})
 herd.reset(q)
 assert.ok(!herd.list.some(m=>m.active&&m.id==='deer:-73:90'))
 assert.equal(q.wildlife['deer:-73:90'].until,600)
})

test('bites follow the ground, walk and gallop have distinct beats and the feet stay above turf',()=>{
 const d=redDeer(),tip=new Vector3(),v=new Vector3(),mesh=d.mesh
 const hooves=mesh.skeleton.bones.filter(b=>b.name.startsWith('hoof'))
 const attrs=mesh.geometry.attributes
 for(const run of [0,1]){
  const events=[],last=new Set()
  let flight=false
  for(let i=-1;i<200;i++){
   d.pose({walk:1,run,stride:i/200},i/200)
   d.root.updateMatrixWorld(true);mesh.skeleton.update()
   let count=0
   for(const h of hooves){
    if(h.position.y<14/229+.00001){
     if(i>=0&&!last.has(h))events.push(i/200)
     last.add(h);count++
    }else last.delete(h)
   }
   if(!count)flight=true
   for(let k=0;k<attrs.position.count;k++)assert.ok(mesh.getVertexPosition(k,v).y>-.001)
  }
  assert.equal(flight,!!run)
  assert.equal(events.length,4)
  const strikes=run?runSteps:walkSteps
  events.forEach((s,i)=>assert.ok(Math.abs(s-strikes[i])<.008))
 }
 const bites=[]
 for(let i=0;i<80;i++){
  d.pose({graze:grazeAt(i/100)},.074*i)
  d.head.localToWorld(tip.set(0,-.143,.302))
  if(i===0)assert.ok(tip.y>1.2)
  if(i>=31&&i<=77)bites.push(tip.y)
 }
 assert.ok(Math.min(...bites)<.018&&Math.min(...bites)>0&&Math.max(...bites)>.055)
})
test('a close approach interrupts grazing, triggers one alarm and leaves the player unharmed',()=>{
 const {m,p,step,cues}=meadow()
 step(200)
 assert.ok(m.graze>.94&&cues.includes('bite'))
 p.z=99.5;p.crouch=true
 step(45);assert.equal(m.alarm,0)
 p.crouch=false
 step(115)
 assert.ok(!m.graze&&m.run>.93&&m.distance>17)
 assert.ok(!m.chase&&m.passive)
 assert.equal(cues.filter(x=>x==='alarm').length,1)
 assert.ok(cues.includes('step'))
 step(270)
 assert.ok(m.distance>30&&m.speed<1.2)
 assert.equal(p.hp,100)
})
test('bow release does not spook a distant stag, a gunshot does, and a wound survives pooling',()=>{
 const {herd,m,p}=meadow()
 herd.alert(p,guns.bow.range)
 assert.equal(m.alarm,0)
 herd.alert(p,guns.stk47.range)
 assert.ok(m.alarm>p.elapsed)
 recordWound(m,false,guns.stk47.ammo);herd.strike(m,17,p)
 herd.reset(p)
 assert.ok(m.shot&&m.hp===55)
 recordWound(m,false,'arrows');assert.ok(!m.cleanKill)
})
for(const gun of ['bow','stk47'])test(gun+' from projectile through physical remains, harvest, inventory and trade',()=>{
 const {m,herd,p,step,phys,world}=meadow()
 step(185)
 const cam=new PerspectiveCamera(),shot=new Ray(),sphere=new Sphere(),hit=new Vector3()
 cam.position.set(p.x,ground(p.x,p.z)+1.67,p.z)
 cam.lookAt(m.x,m.base+1.087,m.z)
 const rounds=magazine(phys,herd.list,shot,(point,radius)=>{
  sphere.center.copy(point);sphere.radius=radius
  return shot.intersectSphere(sphere,hit)?shot.origin.distanceTo(hit):Infinity
 },()=>{},(actor,damage,title,melee,blocked,ammo)=>{
  assert.equal(actor,m);recordWound(m,melee,ammo);herd.strike(m,damage,p)
  if(!m.hp)world.drop(p,m)
 })
 for(let n=0;n<5&&m.hp>0;n++){
  rounds.fire(guns[gun],0,cam)
  for(let i=0;i<45;i++)rounds.update(1/120)
 }
 assert.equal(m.hp,0)
 const [drop]=p.drops
 assert.ok(drop.pose.length>0)
 herd.reset(p)
 assert.ok(!herd.list.some(q=>q.active))
 p.x=drop.x;p.z=drop.z+1.4;p.pitch=-.77;p.elapsed+=4
 world.display(p,p.elapsed,herd.list)
 assert.equal(world.focus(p)?.what,'drop')
 const view=world.open(p)
 assert.ok(drop.skinned)
 assert.ok(world.take(p,view,-1))
 assert.ok(!world.take(p,view,-1))
 assert.equal(p.deerHide,1);assert.equal(p.deerAntlers,1);assert.equal(p.antler,0)
 const cut=gun==='bow'?'gameMeat':'damagedMeat'
 assert.equal(p[cut],2)
 assert.ok(stock(p,broker,'sell').includes(cut))
 assert.equal(quote(p,broker,cut,true).cost,gun==='bow'?55:20)
 for(const id of ['deerHide','deerAntlers']){
  assert.ok(stock(p,{faction:'Remnant'},'sell').includes(id))
  assert.ok(quote(p,{faction:'Remnant'},id,true).cost>0)
  assert.match(itemIcon(id),/<svg/)
 }
})
test('48 kHz deer sound strip covers all cues and audition contacts match both gaits',async()=>{
 const raw=await readFile(new URL('../dist/deer.wav',import.meta.url))
 assert.equal(raw.readUInt32LE(24),48000)
 assert.equal(raw.readUInt16LE(22),1)
 const original=globalThis.fetch
 try{
  globalThis.fetch=async()=>new Response(raw)
  const calls=[]
  const bank=await loadDeer({decodeAudioData:()=>({})},new Map(),(...args)=>{calls.push(args.at(-1));return ()=>{}})
  for(const id of ['call','breath','step','alarm','bite'])for(let i=0;i<4;i++)bank.cue(id)
  assert.equal(new Set(calls.map(v=>v.at)).size,13)
  for(const v of calls)assert.ok(v.at>=0&&v.duration>0&&v.at+v.duration<(raw.length-44)/96000)
 }finally{globalThis.fetch=original}
 const d=await fauna.find(f=>f.id==='red-deer').create()
 for(const clip of ['Walk','Run']){
  const steps=[],duration=d.clips[clip]
  for(let i=0;i<60;i++)d.audition({deer:k=>steps.push(k)},clip,duration,duration*i/60,duration*((i+1)%60)/60)
  assert.deepEqual(steps,['step','step','step','step'])
 }
})
