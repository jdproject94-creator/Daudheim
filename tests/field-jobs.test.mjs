import test from 'node:test'
import assert from 'node:assert/strict'
import {Worker} from '../tools/thread-adapter.mjs'
import {candidates,fieldJobs,solve,width} from '../dist/field-jobs.js'
import {startLife,advanceLife} from '../dist/roadlife.js'
import {campSites} from '../dist/camp-sites.js'
import {crossings} from '../dist/field-command.js'
import {collision} from '../dist/movement.js'
import {conditions} from '../dist/sector.js'

test('worker and synchronous worlds retain the same patrols, fights, supplies and faction history',async t=>{
 const p={elapsed:0,x:20,z:0,y:0,hp:100,drops:[],climate:conditions(0),known:new Set()}
 startLife(p)
 const other=structuredClone(p)
 let worker
 const jobs=fieldJobs(campSites,crossings,()=>worker=new Worker(new URL('../dist/field-jobs.js',import.meta.url)))
 worker.thread.ref()
 t.after(()=>worker.terminate())
 for(let i=0;i<1200;i++){
  if(i%24===0){
   const response=new Promise((resolve,reject)=>{worker.thread.once('message',resolve);worker.onerror=reject})
   jobs.plan(p.life)
   await response
   assert.ok(candidates(p.life))
  }
  for(const actor of [p,other]){
   actor.elapsed+=.1;advanceLife(actor,.1)
  }
 }
 assert.equal(jobs.stats.world,50)
 assert.deepEqual(p,other)
})
test('prediction hits and late gate changes preserve route choices',()=>{
 let packet,slide
 const w={postMessage(x){packet=solve(x)},terminate(){}}
 const jobs=fieldJobs([],[],()=>w)
 const wall={x:0,z:10,w:16,d:1,y:0,h:3}
 const live=collision([{...wall,bindSlide(fn){slide=fn}}],jobs),base=collision([wall])
 const source={x:1,z:17}
 for(let i=0;i<4;i++){
  const target={x:i*.5,z:5}
  assert.deepEqual(live.route(source,target),base.route(source,target))
  if(i===1)w.onmessage({data:packet})
 }
 assert.equal(jobs.stats.hits,1)
 slide(10,1)
 w.onmessage({data:packet})
 assert.equal(jobs.stats.paths,1)
 const grid={solid:new Uint8Array(width*width),version:3,changed:new Set()}
 jobs.predict(grid,12000)
 grid.version++
 w.onmessage({data:packet})
 assert.equal(grid.ahead,undefined)
})
test('teleports, count changes, sleep and unavailable workers do not apply stale answers',()=>{
 let result
 const worker={postMessage(job){result=solve(job)},terminate(){}}
 const jobs=fieldJobs([],[],()=>worker)
 assert.equal(fieldJobs([],[],()=>{throw Error('unsupported')}),undefined)
 const L={at:5,squads:[{x:0,z:0},{x:30,z:3}]}
 jobs.plan(L);worker.onmessage({data:result})
 L.squads[1].x=26
 assert.ok(candidates(L))
 L.squads[0].z=40
 assert.equal(candidates(L),undefined)
 L.squads[0].z=0;L.squads.pop()
 assert.equal(candidates(L),undefined)
 worker.onerror()
 assert.equal(jobs.stats.failed,true)
})
