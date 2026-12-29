import test from 'node:test'
import assert from 'node:assert/strict'
import {playMetrics} from '../dist/play-metrics.js'

test('frame metrics capture actual presentation gaps without counting menu or hidden time',()=>{
 const m=playMetrics()
 for(const t of [10,26,42,142,402])m.frame(t,true)
 m.frame(450,false)
 m.frame(12562,true);m.frame(12582,true)
 const r=m.report()
 assert.deepEqual(r.framesMs,{count:5,mean:82.4,max:260,p50:20,p95:260,p99:260})
 assert.equal(r.over50,2)
 assert.equal(r.over100,1)
 assert.equal(r.droppedMs,160)
 assert.deepEqual(r.stalls,[{at:402,ms:260}])
})
test('deployment and crossing durations are independent of frame pacing and retain failure status',()=>{
 let time=100
 const m=playMetrics(()=>time)
 m.start('Cold deployment')
 time=8100;m.finish()
 m.start('To Messel')
 time=8300;m.finish(false)
 m.finish()
 time=8500;m.record('play → gear',8450)
 assert.deepEqual(m.report().events,[
  {name:'Cold deployment',at:100,ms:8000,ok:true},
  {name:'To Messel',at:8100,ms:200,ok:false},
  {name:'play → gear',at:8450,ms:50,ok:true}])
})
test('all-pass render counters restore the incoming Three/F3 reset policy',()=>{
 let now=0
 const m=playMetrics(()=>now)
 for(const autoReset of [false,true]){
  const info={autoReset,render:{},programs:[{}],memory:{textures:9,geometries:4},
   reset(){this.render.calls=0;this.render.triangles=0}}
  m.begin(info)
  assert.equal(info.autoReset,false)
  for(let i=0;i<4;i++){info.render.calls++;info.render.triangles+=2}
  now+=30
  m.end(info)
  assert.equal(info.autoReset,autoReset)
  assert.deepEqual(m.report().graphics,{calls:4,triangles:8,geometries:4,textures:9,programs:1})
 }
 assert.equal(m.report().updateMs.p95,30)
})
test('bounded buffers retain recent events and session totals',()=>{
 const m=playMetrics()
 for(let i=0;i<3000;i++){
  m.frame(i*150,true);m.task(i*150,140)
 }
 const r=m.report()
 assert.equal(r.framesMs.count,2999)
 assert.equal(r.longTasks.length,80)
 assert.equal(r.stalls.length,80)
 assert.equal(r.over100,2999)
 assert.equal(r.framesMs.p95,150)
})
