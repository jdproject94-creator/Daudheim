// node tests/life-compare.mjs /absolute/path/to/old/dist [worlds]
// Run reference and new solvers together, after each world has shaped terrain.
// Compare observable results outside the timed sections.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const root=pathToFileURL(resolve(process.argv[2])+'/')
const current=new URL('../dist/',import.meta.url)
assert.notEqual(root.href,current.href)
const load=async base=>{
 const api={}
 for(const name of ['roadlife','local-route','field-path','sector','individuals'])
  Object.assign(api,await import(new URL(name+'.js',base)))
 return api
}
const original=Math.random
Math.random=()=>.25
const old=await load(root),next=await load(current)
assert.ok((await import('../dist/life-native.js')).accelerated)
const worlds=Number(process.argv[3]||15)
assert.ok(Number.isInteger(worlds)&&worlds>0)
function clock(){
 if(!process.threadCpuUsage)return performance.now()
 const {user,system}=process.threadCpuUsage()
 return (user+system)/1000
}
console.log(process.threadCpuUsage?'Main thread CPU milliseconds':'Elapsed milliseconds')
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const rng=next.rng(40281)
const local=Array.from({length:240},(_,i)=>({
 x:rng()-.5,z:rng()-.5,dir:i%2?-1:1,gap:1+rng()*8,tx:4+rng()*9,tz:rng()*6-3,closed:i%6===0
}))
function steer(api){
 let trace=[]
 const route=api.localRoute((m,x,z)=>!(x>1&&x<2&&(m.closed||Math.abs(z-m.gap)>.7)))
 for(const data of local){
  const m={...data}
  for(let j=0;j<12;j++){
   route(m,m.tx-m.x,m.tz-m.z,j*.2)
   trace.push(m.stepX,m.stepZ,m.stepLeft)
   const step=Math.min(.61,m.stepLeft)
   m.x+=step*m.stepX;m.z+=step*m.stepZ
  }
 }
 return trace
}
const fields=Array.from({length:96},(_,i)=>{
 const x=rng()*2000-1000,z=rng()*2000-1000
 return i%3?[{x,z},{x:x+300*rng()-110,z:z+300*rng()-110},!!(i%2)]:
 [{x:-60-i,z:-45+rng()*80},{x:64+i,z:rng()*50},false]
})
const detours=api=>fields.map(row=>api.branch(...row))
function minds(api){
 const rng=api.rng(41764),values=[]
 for(let i=0;i<4096;i++){
  const record={},mind=api.person(record,i,100,183)
  const m={record,x:0,z:0,home:{x:0,z:0,angle:0},stuck:0,hp:5+95*rng(),guard:i%9===0}
  if(i%3===0)m.seat={x:2,z:3}
  if(i%4===0)api.shock(mind,80+rng()*20,i%8===0)
  if(i%5===0)api.observe(mind,{x:4,z:2},97)
  mind.fatigue=rng()
  for(const now of [100,121,141]){
   values.push(api.cautious(m,now),api.intention(m,now,()=>true))
  }
 }
 return values
}
assert.deepEqual(minds(next),minds(old))
console.log('Personal decisions matched for 4096 actors over three updates')
function simulate(api,seed){
 Math.random=api.rng(seed*104729)
 const p={x:0,z:0,elapsed:0,drops:[],factions:{v:1,states:{},raids:[]}}
 api.startLife(p)
 const trace=[]
 let ms=0,begin
 for(let i=1;i<=720;i++){
  if(i===359){p.life=JSON.parse(JSON.stringify(p.life));api.startLife(p)}
  p.elapsed+=4
  if(i%30===1)begin=clock()
  api.advanceLife(p,4,true)
  if(i%30===0){ms+=clock()-begin;trace.push(hash(p))}
 }
 return {payload:trace,ms}
}
function compare(name,run,count){
 const a=[],b=[]
 function time(api,list,i){
  const start=clock(),result=run(api,i)
  if(i>0)list.push(result.ms??(clock()-start))
  return result.payload??result
 }
 for(let i=0;i<=count;i++){
  const seed=i||1
  const x=i%2?time(old,a,i):time(next,b,i)
  const y=i%2?time(next,b,i):time(old,a,i)
  assert.deepEqual(x,y,name+' mismatch, sample '+seed)
 }
 function median(a){
  a.sort((x,y)=>x-y)
  return (a[(a.length-1)>>1]+a[a.length>>1])/2
 }
 console.log(name,{samples:a.length,before:median(a),after:median(b)})
}
compare('Local steering, 240 barriers',steer,15)
compare('Field routes, 96 pairs',detours,15)
compare('One day, simulation only, checked hourly',(api,i)=>simulate(api,i||1),worlds)
Math.random=original
