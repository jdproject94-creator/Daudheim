// node tools/combat-bench.mjs [dist] [seed] [combat|tor] [comparison-dist]
// Headless main-thread benchmark. Keep all world updates and poses. Replace
// GL submission, DOM and output sound. Use isolated random numbers for Three
// resource UUIDs so pooling cannot change the sequence of AI decisions.
import {Worker} from './thread-adapter.mjs'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const dir=pathToFileURL(resolve(process.argv[2]||'dist')+'/').href
const compare=process.argv[5]?pathToFileURL(resolve(process.argv[5])+'/').href:null
if(compare)assert.notEqual(dir,compare)
const noop=()=>{}
const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
 createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:36})
},{get:(o,k)=>o[k]??noop})
const canvas=()=>({width:640,height:360,style:{},getContext:()=>ctx,classList:{toggle:noop},
 addEventListener:noop,removeEventListener:noop,toDataURL:()=>''})
let seed,actors
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
Object.assign(globalThis,{Worker,window:globalThis,innerWidth:1920,innerHeight:1080,devicePixelRatio:1,
 addEventListener:noop,document:{createElement:canvas,createElementNS:canvas,addEventListener:noop},
 Path2D:class{},fetch:async url=>new Response(readFileSync(url)),requestAnimationFrame:cb=>setImmediate(cb),
 location:{search:''},captureRoster:targets=>{actors=targets},
 rendererMock:{getRenderTarget:noop,setRenderTarget:noop,clear:noop,render:noop,getContext:()=>({getExtension:noop}),shadowMap:{},setSize:noop,getDrawingBufferSize:v=>v.set(640,360)},
 printMock:{prepare:noop,resize:noop,draw(s,c,h){s.updateMatrixWorld();c.updateMatrixWorld();h?.updateMatrixWorld()}}
})
// Only replace renderer setup and GPU preloading in the test process.
// Avoid adding benchmark branches to either build's runtime.
registerHooks({load(url,context,next){
 const result=next(url,context)
 if(url.endsWith('/lib/three.core.min.js'))result.source=result.source.toString().replaceAll('Math.random()','visualRandom()')
 if(url!==dir+'game.js'&&url!==compare+'game.js')return result
 result.source=result.source.toString()
  .replace(/new T.WebGLRenderer\(.*\)/,'globalThis.rendererMock')
  .replace('fieldLight(renderer,cfg,soft)','globalThis.printMock')
  .replace('const assets=assetStage(renderer,soft?48:144,print.prepareMaterial)','const assets={collect:noopBench,run:noopBench}')
  .replace('const jobs=fieldJobs(campSites,crossings)','const jobs=globalThis.workerBench=fieldJobs(campSites,crossings)')
  .replace('ui.benchmark?.attach(scene,canvas)','globalThis.captureRoster(targets);globalThis.battle={hostiles,world,damage,phys,land,life,scene};ui.benchmark?.attach(scene,canvas)')
 assert.ok(result.source.includes('captureRoster(targets)')&&result.source.includes('collect:noopBench'))
 return result
}})
let visual=173
globalThis.visualRandom=()=>((visual=Math.imul(visual,1664525)+1013904223>>>0)/4294967296)
globalThis.noopBench=noop
globalThis.shots=0
async function load(dir){
 seed=Number(process.argv[3]||3412)
 const {createGame}=await import(dir+'game.js'),{fresh}=await import(dir+'gear.js')
 await (await import(dir+'forge-rig.js')).prepareArmory()
 const sound=new Proxy({},{get:(_,k)=>k==="cue"?(n)=>{if(n==="pm"||n==="mg50")globalThis.shots++}:noop})
 const cfg={lighting:'compat',water:'depth',sense:42,fov:70,lines:432,softWobble:true,coldPrint:false,exposure:100}
 const game=await createGame(canvas(),cfg,sound,{draw:noop,checkpoint:noop,notify:noop,award:noop,handoff:noop,onLoot:noop},noop)
 const p=fresh()
 await game.reset(p,true)
 const input={heavy:false,aim:false,fire:false,tap:false,jump:false,forward:0,right:0,crouch:false,run:false,lean:0,highReady:false}
 return {p,actors,seed,game,input,step(yaw){p.yaw=yaw;game.update(1/60,input)}}
}

const walk=process.argv[4]==='tor'
const length=walk?1080:540
const cpu=()=>process.threadCpuUsage()
const diff=c=>{const t=process.threadCpuUsage(c);return (t.user+t.system)/1000}

async function prepare(dir){
 visual=173
 globalThis.shots=0
 const t0=performance.now()
 const {p,step,input}=await load(dir)
 const roster=actors,jobs=workerBench
 const {hostiles,phys,damage,world,land,scene,life}=battle
 const loaded=Math.round(performance.now()-t0)
 let marks={}
 function instrument(obj,key,label){
  const original=obj[key]
  obj[key]=function(...args){
   const t=performance.now()
   try{return original.apply(this,args)}finally{marks[label]=(marks[label]||0)+performance.now()-t}
  }
 }
 for(const [obj,key,label] of [[phys,'route','path'],[world,'display','remains'],[hostiles,'update','hostiles'],
  [scene,'updateMatrixWorld','matrices'],[life,'update','life'],[land,'update','terrain']])instrument(obj,key,label)
 Object.assign(p,{x:65,z:0,y:0,vy:0,yaw:Math.PI/2,pitch:.03})
 // Lock only the forecast clock. The player, AI and day clock keep ticking.
 const front={storm:1300,clear:500}[process.env.COMBAT_WEATHER]
 if(front)p.study={from:front,to:front,start:p.elapsed}
 for(let i=0;i<120;i++)step(p.yaw)
 const route=[]
 if(walk){
  Object.assign(p,{x:0,z:43,yaw:0,pitch:0,opening:false})
  input.forward=1
 }
 const start=[]
 for(let x=77;x<90&&start.length<12;x+=2)for(let z=-4;z<=4&&start.length<12;z+=2)
  if(!phys.blocked(x,z,.55))start.push({x,z,facing:-Math.PI/2})
 assert.equal(start.length,12)
 const frames=[],waves=[],events=[],samples=[]
 let fired=0
 const raid=team=>{
  const t=performance.now()
  hostiles.assault(p,start.slice(team===2?0:6,team===2?6:12),{x:45,z:0},team,p.elapsed+130)
  waves.push(performance.now()-t)
 }
 let rng=seed,visualSeed=visual,cues=0
 function frame(i){
  seed=rng;visual=visualSeed;globalThis.shots=cues
  marks={}
  const mag=p.mag[p.gear[p.gun]],before=p.drops.length
  p.hp=100
  if(trace)heapBefore=process.memoryUsage().heapUsed
  const t=performance.now(),stamp=cpu()
  if(!i)traceAt=t
  if(!walk){
   if(i===0)raid(2)
   if(i===90)raid(1)
   // Force damage through the game's ordinary hit and death handlers.
   if(i>=165&&i<285&&i%20===5){
    const m=hostiles.list.find(m=>m.active&&m.hp>0&&m.home.gate)
    if(m)damage(m,500,'Kill')
   }
   input.tap=i%10===0
  }
  step(p.yaw)
  frames.push({i,ms:performance.now()-t,cpu:diff(stamp),...marks})
  if(trace)Object.assign(frames[i],{at:t,heapDelta:process.memoryUsage().heapUsed-heapBefore})
  if(mag>p.mag[p.gear[p.gun]])fired++
  if(before!==p.drops.length)events.push(i)
  if(walk&&(i%60===0||i===length-1))route.push([p.x,p.z])
  if(i%30===0||i===length-1)samples.push([i,roster.filter(m=>m.active).map(m=>[m.type,m.hp,m.x,m.z,m.facing]),p.elapsed,p.drops.map(d=>[d.name,d.x,d.z])])
  rng=seed;visualSeed=visual;cues=globalThis.shots
 }
 function report(){
  const round=v=>Math.round(v*100)/100
  function stats(key){
   const a=frames.map(f=>f[key]||0).sort((a,b)=>a-b)
   const at=f=>round(a[Math.ceil(a.length*f)-1])
   return {mean:round(a.reduce((x,y)=>x+y,0)/a.length),median:at(.5),p95:at(.95),p99:at(.99),max:at(1)}
  }
  const worst=frames.slice().sort((a,b)=>b.ms-a.ms).slice(0,8).map(f=>Object.fromEntries(Object.entries(f).map(([k,v])=>[k,round(v)])))
  return {route,loaded,weather:p.climate.weather,worker:jobs?.stats,poses:p.drops.map(d=>d.pose),shots:cues,fired,events,waves:waves.map(round),over16:frames.filter(f=>f.ms>1000/60).length,stats:Object.fromEntries(['ms','cpu','hostiles','path','remains','life','terrain','matrices'].map(k=>[k,stats(k)])),worst,samples}

 }
 return {frame,report,frames}
}

const games=[await prepare(dir)]
if(compare)games.push(await prepare(compare))
// Node measures actual collections. Browser heap deltas are only a hint.
const trace=process.env.COMBAT_TRACE
if(compare&&(trace||process.env.COMBAT_CPU_PROFILE))throw Error('Profile one build at a time')
let observer,heapBefore,traceAt
const collections=[]
if(trace){
 const {PerformanceObserver}=await import('node:perf_hooks')
 observer=new PerformanceObserver(list=>{
  for(const e of list.getEntries())collections.push({at:e.startTime,ms:e.duration,kind:e.detail.kind})
 })
 observer.observe({entryTypes:['gc']})
}
let profiler
if(process.env.COMBAT_CPU_PROFILE){
 const {Session}=await import('node:inspector/promises')
 profiler=new Session()
 profiler.connect()
 await profiler.post('Profiler.enable')
 await profiler.post('Profiler.setSamplingInterval',{interval:400})
 await profiler.post('Profiler.start')
}

// Alternate the leading build every 10 frames. Both receive identical input
// and retain separate gameplay and cosmetic random streams.
for(let start=0;start<length;start+=10){
 const order=start%20?games.slice().reverse():games
 for(const game of order)for(let i=start;i<start+10;i++){
  await new Promise(resolve=>setImmediate(resolve))
  game.frame(i)
 }
}
if(profiler){
 const {profile}=await profiler.post('Profiler.stop')
 profiler.disconnect()
 const {writeFileSync}=await import('node:fs')
 writeFileSync(process.env.COMBAT_CPU_PROFILE,JSON.stringify(profile))
}
if(trace){
 const end=performance.now()
 await new Promise(r=>setImmediate(r))
 await new Promise(r=>setImmediate(r))
 observer.disconnect()
 const {writeFileSync}=await import('node:fs')
 writeFileSync(trace,JSON.stringify({frames:games[0].frames,collections:collections.filter(c=>c.at>=traceAt&&c.at<end)}))
}

const results=games.map(g=>g.report())
if(compare){
 for(const key of ['route','weather','poses','shots','fired','events','samples'])
  assert.deepEqual(results[1][key],results[0][key],key+' diverged')
}
console.log(JSON.stringify(compare?results:results[0]))
