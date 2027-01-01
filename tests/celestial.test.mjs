import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {daylight} from '../dist/daylight.js'
import {rupture,solarRadius} from '../dist/eclipse.js'
import {conditions,emissionAt,frontPeriod} from '../dist/sector.js'
import {warningLeft,updateEmission,shelterOrders} from '../dist/emission.js'
import {gjallarhorn} from '../dist/gjallarhorn.js'

test('sixty seconds of warning, independent of weather, then five pulses',()=>{
 const v=new T.Vector4()
 for(let cycle=0;cycle<4;cycle++){
  const end=emissionAt+frontPeriod*cycle
  assert.equal(warningLeft(end-76.01),0)
  assert.equal(warningLeft(end-76),76)
  let prev=0
  for(let step=0;step<=600;step++){
   const left=76-step/10
   rupture(conditions(end-left,42).hornLeft,v)
   assert.ok(v.x>=prev)
   assert.equal(v.z,0)
   prev=v.x
  }
  assert.equal(v.x,1)
  const p={elapsed:end-76,x:0,z:0},land={indoors:()=>true}
  let hits=0
  for(let frame=0;p.elapsed<end;frame++){
   if(updateEmission(p,land)){
    assert.ok(p.elapsed>=end-16)
    hits++
   }
   p.elapsed+=frame%2?.026:.017
  }
  assert.equal(hits,5)
 }
})
test('the rupture opens continuously, survives the last hit and cools to ash',()=>{
 const a=new T.Vector4(),b=new T.Vector4()
 rupture(76,a)
 for(let i=1;i<=150*60;i++){
  rupture(76-i/60,b)
  for(let j=0;j<4;j++)assert.ok(Math.abs(a.getComponent(j)-b.getComponent(j))<.01)
  a.copy(b)
 }
 assert.deepEqual(a.toArray(),[0,1,0,0])
 rupture(0,a)
 assert.ok(a.z>.9&&a.w===1)
 rupture(-21,a)
 assert.ok(a.z===0&&a.w>.2)
})
test('the original eclipse stays centred on the fault, with a night sky fallback',()=>{
 assert.equal(solarRadius,.043)
 const u={solar:{value:new T.Vector3()},pearl:{value:new T.Vector3()},haze:{value:new T.Color()}}
 const update=daylight(u,new T.DirectionalLight(),new T.HemisphereLight())
 for(const [cycle,axis] of [[1,'solar'],[2,'pearl']]){
  const t=emissionAt+cycle*frontPeriod-12
  update(t,0,conditions(t))
  assert.ok(u.riftAxis.value.dot(u[axis].value)>.999)
  assert.equal(u.rupture.value.z,1)
 }
})
test('the horn seeks after load, stops on pause and never restarts on a pulse',async t=>{
 const starts=[],stops=[],volumes=[]
 t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)}))
 const ctx={currentTime:1,decodeAudioData:async()=>({duration:84}),
  createGain:()=>({gain:{setTargetAtTime(v){volumes.push(v)}}}),
  createBufferSource:()=>({connect:()=>({connect(){}}),start:(...args)=>starts.push(args),stop:()=>stops.push(1)})}
 const horn=gjallarhorn(ctx,{},()=>assert.fail('fallback'))
 const at=left=>horn.update({elapsed:emissionAt-left,emission:{sheltered:left<40}})
 at(89)
 await new Promise(resolve=>setImmediate(resolve))
 at(76);ctx.currentTime+=1;at(75)
 horn.stop()
 ctx.currentTime+=20;at(75)
 ctx.currentTime+=2;at(23)
 ctx.currentTime+=7;at(16)
 ctx.currentTime+=6;at(10)
 ctx.currentTime+=10;at(0)
 assert.equal(stops.length,2)
 ctx.currentTime+=8;at(-8)
 assert.deepEqual(starts,[[1,0,84],[22,1,83],[24,53,31]])
 assert.equal(stops.length,3)
 assert.ok(volumes.includes(.31))
})
test('a warning interrupts idle travel and reuses a destination until sheltered',()=>{
 const p={emission:{left:54}},m={x:500,z:500,serial:5},goal={x:512,z:501}
 let calls=0
 const cover=shelterOrders({indoors:x=>x>510},()=>{calls++;return goal})
 assert.equal(cover(m,p),goal)
 assert.equal(cover(m,p),goal)
 assert.equal(calls,1)
 m.target={}
 assert.equal(cover(m,p),null)
 m.target=null;m.x=512
 assert.equal(cover(m,p),m)
 p.emission=null
 assert.equal(cover(m,p),null)
})

test('retinal ringing uses one voice across glances and stops with the horn',async t=>{
 const starts=[],stops=[],volumes=[]
 t.mock.method(globalThis,'fetch',async url=>({ok:true,arrayBuffer:async()=>url.pathname}))
 const ctx={currentTime:1,decodeAudioData:async name=>name,
  createGain:()=>({gain:{setTargetAtTime(v){volumes.push(v)}}}),
  createBufferSource:()=>({connect:()=>({connect(){}}),start(){starts.push(this.buffer)},stop(){stops.push(this.buffer)}})}
 const horn=gjallarhorn(ctx,{},()=>assert.fail('fallback'))
 const p={elapsed:emissionAt-80,emission:{sheltered:true}}
 horn.update(p)
 await new Promise(resolve=>setImmediate(resolve))
 p.elapsed=emissionAt-12
 for(const burn of [0,.5,1,0,1,0])horn.update({...p,skyBurn:burn})
 assert.equal(starts.length,2)
 assert.match(starts[1],/sky-ring\.wav$/)
 assert.equal(volumes.at(-2),0)
 horn.stop()
 assert.deepEqual(stops.sort(),starts.sort())
})
