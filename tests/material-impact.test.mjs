import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../dist/lib/three.module.min.js'
import {ground,waterline} from '../dist/terrain.js'
import {collision} from '../dist/movement.js'
import {waterContact} from '../dist/field-contact.js'
import {strikeEffects,groundKind} from '../dist/strike.js'
import {strikeKinds,strikeMs} from '../dist/field-bank.js'
import {seepage,bloodStain} from '../dist/blood-stain.js'
import {impactPool} from '../dist/impact-pool.js'
import {magazine} from '../dist/ballistics.js'

test('a nearer rotated metal panel wins over timber without changing the sight or ground trace',()=>{
 const c=Math.SQRT1_2
 const walls=[{x:0,z:4,y:0,w:3,h:5,d:.25,impactKind:'wood'},
  {x:0,z:2,y:0,w:2.3,h:5,d:2.3,impactKind:'metal',oriented:{c,s:c,w:3,d:.2}}]
 const phys=collision(walls),contact={normal:new T.Vector3()}
 const ray=new T.Ray(new T.Vector3(0,ground(0,0)+1,0),new T.Vector3(0,0,1))
 const distance=phys.trace(ray,8,contact)
 assert.equal(distance,phys.trace(ray,8))
 assert.ok(Math.abs(distance-(2-.1/c))<1e-4)
 assert.equal(contact.kind,'metal')
 assert.ok(contact.normal.distanceTo(new T.Vector3(-c,0,-c))<1e-6)
 ray.direction.set(0,-1,0)
 assert.ok(Math.abs(phys.trace(ray,4,contact)-1)<.002)
 assert.equal(contact.kind,null)
})

test('protected chest stops give plate feedback, penetrating rounds give one body hit',()=>{
 const root=new T.Group(),head=new T.Group(),ray=new T.Ray(),point=new T.Vector3()
 root.position.z=-3;head.position.y=1.65;root.add(head)
 const target={x:0,z:-3,hp:100,active:true,human:true,elite:true,root,head}
 const cam=new T.PerspectiveCamera(),events=[]
 cam.position.set(0,1.1,0)
 const rounds=magazine({trace:(_,n)=>n},[target],ray,(p,r)=>ray.intersectSphere(new T.Sphere(p,r),point)?point.distanceTo(ray.origin):Infinity,
  (d,b,h,hit)=>events.push([b,hit.kind]),()=>{})
 for(const pen of [1,100]){
  rounds.fire({velocity:600,pen,drag:0,dmg:10},0,cam)
  rounds.update(.01)
 }
 assert.deepEqual(events,[[false,'plate'],[true,'flesh']])
})
test('a water entry splashes once, never when clipped by cover or again at the submerged bed',()=>{
 const calls=[],bursts=[],strikes=strikeEffects({}, {p:{}},{impact:(p,k)=>calls.push(k)},{burst:(p,d,k)=>bursts.push(k)})
 const water={uniforms:{uWaterLevel:{value:waterline}},ripple(){}}
 const contact=waterContact(water,[],strikes.splash)
 const x=506
 assert.ok(ground(x,0)<waterline-.2)
 const ray=new T.Ray(new T.Vector3(x,waterline+1,0),new T.Vector3(0,-1,0))
 contact.sweep(ray,.95)
 assert.equal(calls.length,0)
 contact.sweep(ray,2)
 strikes.surface(ray,waterline+1-ground(x,0),{})
 assert.deepEqual(calls,['water'])
 assert.deepEqual(bursts,['water'])
 assert.equal(groundKind({}, {},0,0),'gravel')
})
test('all recorded surfaces have three independent mono impacts with headroom and bounded debris',()=>{
 const file=readFileSync(new URL('../dist/field/strikes.wav',import.meta.url))
 assert.equal(file.readUInt32LE(24),48000)
 assert.equal(file.readUInt16LE(22),1)
 assert.equal(file.readUInt16LE(34),16)
 let offset=44
 const peaks=new Set()
 const scene=new T.Scene(),pool=impactPool(scene,()=>0)
 const dust=scene.getObjectByName('Impact dust')
 assert.ok(dust.instanceColor,'The startup shader needs instance colours before any shot')
 assert.equal(dust.count,0)
 const point=new T.Vector3(2,1,3),dir=new T.Vector3(0,-1,0)
 for(const kind of strikeKinds){
  const size=strikeMs[kind]*48
  const parts=[]
  for(let i=0;i<3;i++){
   const a=new Int16Array(file.buffer,file.byteOffset+offset,size)
   offset+=size*2
   const peak=a.reduce((max,v)=>Math.max(max,Math.abs(v)),0)
   assert.ok(peak>5000&&peak<31000)
   peaks.add(peak)
   assert.ok(a.subarray(0,4800).some(v=>Math.abs(v)>peak*.3),kind+' onset')
   assert.ok(!a[0]&&!a[size-1])
   for(const prev of parts)assert.notDeepEqual(a,prev)
   parts.push(a)
  }
  pool.burst(point,dir,kind);pool.advance(.016);pool.upload()
  const mesh=scene.children[0]
  assert.ok(mesh.visible&&mesh.count>0&&mesh.count<=54)
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  pool.advance(1);pool.upload()
  assert.equal(mesh.visible,false)
 }
 assert.equal(file.length,offset)
 assert.ok(peaks.size>=24,'preserve different strengths across takes')
})
test('seepage starts after ground contact, stays anchored across save restore and cannot appear underwater',()=>{
 const blood=bloodStain(),drop={x:-172,z:154,motion:{},bleed:null}
 blood.update(drop,20,1,false);assert.equal(blood.mesh.visible,false)
 drop.bleed=.6
 const ages=[.5,1.4,2,6,12,27,48,90]
 const values=ages.map(t=>seepage(t,drop.bleed))
 assert.equal(values[1],0)
 assert.ok(values[2]<.05&&values[3]<.35&&values[4]<.7&&values[5]>.8)
 assert.equal(values[6],1)
 assert.deepEqual(values,[...values].sort((a,b)=>a-b))
 blood.update(drop,3,1,false)
 const grid=blood.mesh.geometry.attributes.position.array.slice()
 blood.update(structuredClone(drop),48,1,false)
 assert.equal(blood.mesh.visible,true)
 assert.deepEqual(blood.mesh.geometry.attributes.position.array,grid)
 const x=506
 blood.update({x,z:0},40,1,false)
 assert.equal(blood.mesh.visible,false)
})
