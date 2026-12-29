import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {accelerated,chooseIntent,resolveScore,planNearby,neighbors} from '../dist/life-native.js'

test('WASM activation, resolve decay and strict intention ties',()=>{
 assert.equal(accelerated,true)
 assert.equal(resolveScore(.5,1.2,.4,-Infinity,-Infinity,10),.5*.59+.67-.4*.21)
 assert.equal(resolveScore(.5,.8,.4,5,10,10),.5*.59+.8*.67-.4*.21-.34*(1-5/25)-.32)
 const top=.26+.4*1+.45
 assert.equal(chooseIntent(0,top,1,1,0,0,0,0,0),0)
 assert.equal(chooseIntent(0,top+1e-12,1,1,0,0,0,0,0),2)
})
test('spatial scans preserve roster order, exact radius, full capacity and overflow fallback',()=>{
 const units=[{x:0,z:0},{x:27,z:0},{x:25,z:25},{x:-27,z:0}]
 const near=neighbors(units,null,27,27)
 assert.deepEqual(Array.from(near.index.subarray(0,near.start[1])),[1,3])
 const all=Array(256).fill(units[0])
 const full=neighbors(all,all,56,10)
 assert.equal(full.start[256],65536)
 assert.equal(full.index[65535],255)
 assert.equal(neighbors([...all,units[0]],null,27,27),undefined)
})
test('navigation clears transient actor and callback bindings even after a failed probe',()=>{
 const m={x:0,z:0,dir:1}
 assert.throws(()=>planNearby(m,1,0,()=>{throw Error('probe')}),/probe/)
 assert.deepEqual(planNearby(m,1,0,()=>true),[{x:1,z:0}])
 assert.deepEqual(planNearby(m,1,0,()=>false),[])
})
test('JS fallback and WebAssembly agree on blocked routes, decisions, a reload and world state',()=>{
 // Fresh module graphs: disabling WASM after evaluation would leave it active.
 const exercise=async enabled=>{
  if(!enabled)globalThis.WebAssembly=undefined
  const {accelerated}=await import('./dist/life-native.js')
  if(accelerated!==enabled)throw Error('unexpected backend')
  const {localRoute}=await import('./dist/local-route.js')
  const {branch}=await import('./dist/field-path.js')
  const {intention,person}=await import('./dist/individuals.js')
  const {startLife,advanceLife}=await import('./dist/roadlife.js')
  const {rng}=await import('./dist/sector.js')
  Math.random=rng(647)
  const trace=[]
  const route=localRoute((m,x,z)=>x<1||x>1.6||Math.abs(z)>2)
  for(const dir of [-1,1]){
   const m={x:0,z:0,dir,record:{},home:{x:0,z:0},hp:81}
   person(m.record,dir,100)
   for(let i=0;i<28;i++){
    route(m,5-m.x,-m.z,.1*i)
    const step=Math.min(.24,m.stepLeft)
    m.x+=m.stepX*step;m.z+=m.stepZ*step
    trace.push(m.x,m.z,intention(m,i,()=>true))
   }
  }
  for(const ally of [false,true])trace.push(branch({x:-70,z:0},{x:70,z:0},ally))
  const p={x:0,z:0,drops:[],elapsed:0}
  startLife(p)
  for(let i=0;i<180;i++){
   p.elapsed+=4
   advanceLife(p,4,true)
   if(i===90){p.life=JSON.parse(JSON.stringify(p.life));startLife(p)}
  }
  const {createHash}=await import('node:crypto')
  console.log(createHash('sha256').update(JSON.stringify([trace,p])).digest('hex'))
 }
 const digest=enabled=>execFileSync(process.execPath,['--input-type=module','-e',
  'await ('+exercise.toString()+')('+enabled+')'],{cwd:new URL('../',import.meta.url),encoding:'utf8'})
 assert.equal(digest(false),digest(true))
})
