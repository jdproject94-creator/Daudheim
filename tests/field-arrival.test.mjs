import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Vector3} from '../dist/lib/three.module.min.js'
import {transit,arrivalDelay} from '../dist/transit.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {safe} from '../dist/sector.js'
import {pitActors} from '../dist/pit-actors.js'

test('field timers are 20% longer than the previous ranges',()=>{
 for(const x of [0,.5,1]){
  assert.equal(arrivalDelay(true,x),1.2*(58+x*72))
  assert.equal(arrivalDelay(false,x),1.2*(145+x*129))
 }
})

test('only a valid field site can admit a traveller, and the cloud stays as they walk away',()=>{
 const scene=new Scene(),phys=collision([]),events=[],actors=[]
 const life={list:actors,receive(m){
  assert.equal(m,actors[0])
  assert.equal(m.body.visible,true)
  assert.equal(m.root.getObjectByName('Charcoal haze').visible,false)
  m.active=true
  events.push('handoff')
 }}
 const tick=transit(scene,phys,{cue(name,level,rate,pan,source){events.push({name,source})}},{notify(){}},life)
 const p={hp:100,elapsed:0,x:0,z:0,pitch:0,yaw:0}
 const [o]=actors
 assert.equal(o.root.getObjectByName('Charcoal haze').visible,false)
 function advance(n){
  for(let frame=0;frame<n;frame++)tick(p,p.elapsed+=.05)
 }
 advance(3400)
 assert.equal(o.alive,false)
 p.x=350;p.z=310
 assert.ok(!safe(p.x,p.z))
 const blocked=phys.blocked
 phys.blocked=()=>true
 advance(3400)
 assert.equal(o.alive,false)
 phys.blocked=blocked
 for(let i=0;i<800&&!o.alive;i++)advance(1)
 assert.ok(o.alive)
 const cloud=o.root.getObjectByName('Charcoal haze')
 assert.equal(o.body.visible,false)
 assert.equal(o.shadow.visible,false)
 assert.ok(cloud.visible)
 const site=new Vector3(o.x,ground(o.x,o.z),o.z)
 advance(22)
 assert.equal(o.body.visible,false)
 assert.equal(events[0].name,'hazeField')
 assert.equal(events[0].source.x,site.x)
 assert.equal(events[0].source.z,site.z)
 advance(34)
 assert.ok(o.body.visible&&cloud.visible)
 assert.ok(o.travel>.55)
 assert.ok(cloud.getWorldPosition(new Vector3()).distanceTo(site)<.001)
 advance(22)
 assert.ok(o.active&&!o.alive)
 assert.equal(events[1],'handoff')
 advance(6900)
 assert.equal(events.length,2)
 assert.equal(actors.length,1)
})

test('the Messel queue sounds once on each side, never on seek or at the lift rim',()=>{
 const crew=pitActors(new Scene(),[]),cam={position:new Vector3(0,1.7,5)},events=[]
 const sound={cue:(kind,gain,rate,pan,point)=>events.push([kind,point.z])}
 for(const time of [19,19.6,19.75,19.75,19.86,64.98,65.11,65.14,83,85,105,108]){
  crew.update(time,cam,null,sound)
 }
 assert.deepEqual(events,[['hazeIn',-2.3],['hazeOut',2.3]])
 cam.position.y=280
 for(const time of [19.6,19.76,65,65.13])crew.update(time,cam,null,sound)
 assert.equal(events.length,2)
})

test('the three crossing samples have headroom and silent edges',()=>{
 for(const id of ['In','Out','Field']){
  const wav=readFileSync(new URL('../dist/tor-haze'+id+'.wav',import.meta.url))
  assert.equal(wav.readUInt16LE(22),1)
  const rate=wav.readUInt32LE(24)
  assert.equal(rate,32000)
  const data=new Int16Array(wav.buffer,wav.byteOffset+44,(wav.length-44)/2)
  let peak=0,crest=0
  for(let i=0;i<data.length;i++)if(Math.abs(data[i])>peak){peak=Math.abs(data[i]);crest=i/rate}
  assert.ok(peak>21000&&peak<28500)
  assert.ok(Math.abs(data[0])+Math.abs(data.at(-1))<3)
  assert.ok(id==='Field'?crest>1&&crest<1.5:crest>.7&&crest<.95)
 }
})
