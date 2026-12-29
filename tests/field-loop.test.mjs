import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldLoop} from '../dist/field-loop.js'

function setup(soft=true){
 const canvas=new EventTarget(),viewport=new EventTarget(),screen=new EventTarget()
 const pending=[],calls=[],gates=[]
 let lost=false
 screen.requestAnimationFrame=f=>pending.push(f)
 const loop=fieldLoop({canvas,viewport,screen,soft,gl:{isContextLost:()=>lost},
  draw:dt=>calls.push(['draw',dt]),size:()=>calls.push('size'),restore:()=>calls.push('restore'),
  notice:s=>calls.push(s),fail:e=>calls.push(['fail',e]),
  presented:(gl,limit,alive)=>new Promise(done=>gates.push({done,alive}))})
 function loss(){
  lost=true
  const event=new Event('webglcontextlost',{cancelable:true})
  canvas.dispatchEvent(event)
  assert.ok(event.defaultPrevented)
 }
 function restore(){
  lost=false;canvas.dispatchEvent(new Event('webglcontextrestored'))
 }
 function visible(show){
  viewport.hidden=!show;viewport.dispatchEvent(new Event('visibilitychange'))
 }
 function tick(t=10){
  assert.equal(pending.length,1)
  return pending.shift()(t)
 }
 return {loop,pending,calls,gates,loss,restore,visible,tick,resize:()=>screen.dispatchEvent(new Event('resize'))}
}
test('loss during loading waits for a restored and presented view, without a second loop',async()=>{
 const {loop,pending,calls,gates,loss,restore,tick}=setup()
 loss();loop.start();assert.equal(pending.length,0)
 restore();loop.start()
 const frame=tick()
 assert.deepEqual(calls.slice(-3),['restore','size',['draw',0]])
 assert.equal(pending.length,0)
 gates.shift().done(true);await frame
 assert.equal(calls.at(-1),null)
 assert.equal(pending.length,1)
})
test('a lost first frame and repeated losses cannot dismiss the loader with a stale fence',async()=>{
 const {loop,pending,calls,gates,loss,restore,tick,resize}=setup()
 loop.start()
 for(let i=0;i<3;i++){
  const frame=tick(i*75)
  const gate=gates.shift()
  assert.ok(gate.alive())
  loss();restore();resize()
  assert.ok(!gate.alive())
  gate.done(false);await frame
  assert.equal(pending.length,1)
  assert.ok(!calls.includes(null))
 }
 const frame=tick(402)
 gates.shift().done(true);await frame
 assert.equal(calls.at(-1),null)
 assert.equal(calls.filter(x=>x==='restore').length,3)
})
test('hidden tabs stop scheduling and resume once at zero delta, including after a resize',async()=>{
 const {loop,visible,resize,pending,calls,tick,gates}=setup(false)
 loop.start()
 const frame=tick()
 visible(false);gates.shift().done(true);await frame
 assert.equal(pending.length,0)
 visible(true);resize();resize();visible(true)
 const next=tick(8000)
 assert.deepEqual(calls.at(-1),['draw',0])
 gates.shift().done(true);await next
 await tick(8020);assert.deepEqual(calls.at(-1),['draw',.02])
 visible(false);await tick(8030)
 assert.equal(pending.length,0)
})
test('an unsuccessful first fence leaves a recovery action instead of an empty canvas',async()=>{
 const {loop,calls,tick,pending,gates}=setup()
 loop.start()
 const frame=tick()
 gates.shift().done(false);await frame
 assert.equal(calls.at(-1)[0],'fail');assert.ok(!calls.includes(null))
 assert.equal(pending.length,0)
})
