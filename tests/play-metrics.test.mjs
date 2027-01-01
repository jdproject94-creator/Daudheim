import test from 'node:test'
import assert from 'node:assert/strict'
import {playMetrics,paceWindow} from '../dist/play-metrics.js'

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

test('a minute of game time uses nearest rank, keeps slow frames and ages them out',()=>{
 const window=paceWindow()
 for(let i=1;i<=3600;i++)window.add(i,1000/60,4)
 for(let i=3601;i<=3636;i++)window.add(i,30,8)
 const r=window.read()
 assert.ok(r.complete)
 assert.equal(r.overBudget,36)
 assert.equal(r.over25,36)
 assert.equal(r.pass,false) // 36 of ~3572 is more than one percent
 assert.equal(r.p99,30)
 for(let i=0;i<3601;i++)window.add(3637+i,16.67,6)
 assert.equal(window.read().pass,true)
 assert.equal(window.read().overBudget,0)
 assert.equal(window.read().max,16.67)
 assert.equal(window.read().samples,undefined)
})

test('minute excludes pauses, links preceding work, and restarts without a synthetic interval',()=>{
 let t=0
 const m=playMetrics(()=>t)
 m.frame(0,true)
 m.begin();t+=7;m.end()
 m.frame(19,true);m.frame(24,false)
 m.frame(70000,true)
 m.begin();t+=3;m.end()
 m.frame(70016,true)
 const r=m.report(true).pace
 assert.equal(r.durationMs,35)
 assert.equal(r.pass,null)
 assert.equal(r.gpuP99,null)
 assert.deepEqual(r.samples,[[1,19,7,NaN],[2,16,3,NaN]])
 m.resetMinute()
 m.frame(999999,true)
 assert.equal(m.report().pace.count,0)
 assert.equal(m.report().slowFrames.length,0)
 assert.equal(m.report().framesMs.count,2)
})

test('delayed GPU queries stay on their original frame across skips and resets',()=>{
 const w=paceWindow()
 w.add(1,18,4);w.reset();w.add(4,17,3)
 w.resolve(1,17);w.resolve(4,9)
 w.add(5,20,5)
 const r=JSON.parse(JSON.stringify(w.read(true)))
 assert.deepEqual(r.samples,[[4,17,3,9],[5,20,5,null]])
 assert.equal(r.gpuSamples,1)
 assert.equal(r.gpuP99,9)
})

test('exactly one percent over budget passes, a single additional miss fails',()=>{
 const measure=late=>{
  const w=paceWindow()
  // Exactly 4000 intervals spanning one minute. The 30 ms spikes replace
  // an equal amount of time in the faster frames at the end.
  for(let i=0;i<4000;i++)w.add(i+1,i<late?30:i>=4000-3*late?10:15,5)
  return w.read()
 }
 const atLimit=measure(40)
 assert.equal(atLimit.count,4000)
 assert.equal(atLimit.durationMs,60000)
 assert.equal(atLimit.pass,true)
 assert.equal(atLimit.p99,15)
 assert.equal(measure(41).pass,false)
})

test('timer backlog can skip queries for more than eight intervals',()=>{
 const w=paceWindow()
 for(let i=1;i<=20;i++)w.add(i,17,2)
 w.resolve(2,11)
 const r=w.read(true)
 assert.equal(r.samples[1][3],11)
 assert.equal(r.gpuSamples,1)
})
