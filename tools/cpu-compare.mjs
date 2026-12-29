// node tools/cpu-compare.mjs /absolute/path/to/previous/dist [current/dist]
// Node 24. Compare the main thread's simulation, scene preparation, equipment,
// animation, and world matrix updates. No GL driver, browser UI, audio output,
// loading times, or presentation. Keep the two dist trees in separate paths.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

if(!process.argv[2])throw Error('Pass the previous dist directory')
const paths=[process.argv[2],process.argv[3]||'dist'].map(p=>pathToFileURL(resolve(p)+'/').href)
assert.notEqual(...paths)
const noop=()=>{}
const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
 createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:36})
},{get:(o,k)=>o[k]??noop})
const canvas=()=>({width:640,height:360,style:{},getContext:()=>ctx,classList:{toggle:noop},
 addEventListener:noop,removeEventListener:noop,toDataURL:()=>''})
let seed,actors
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
Object.assign(globalThis,{window:globalThis,innerWidth:1920,innerHeight:1080,devicePixelRatio:1,
 addEventListener:noop,document:{createElement:canvas,createElementNS:canvas,addEventListener:noop},
 Path2D:class{},fetch:async url=>new Response(readFileSync(url)),requestAnimationFrame:cb=>setImmediate(cb),
 location:{search:''},captureRoster:targets=>{actors=targets},
 rendererMock:{getContext:()=>({getExtension:noop}),shadowMap:{},setSize:noop,getDrawingBufferSize:v=>v.set(640,360)},
 printMock:{prepare:noop,resize:noop,draw(s,c,h){s.updateMatrixWorld();c.updateMatrixWorld();h?.updateMatrixWorld()}}
})
// Only replace renderer setup and GPU preloading in the test process.
// Avoid adding benchmark branches to either build's runtime.
registerHooks({load(url,context,next){
 const result=next(url,context)
 if(!paths.some(dir=>url===dir+'game.js'))return result
 result.source=result.source.toString()
  .replace(/new T.WebGLRenderer\(.*\)/,'globalThis.rendererMock')
  .replace('fieldLight(renderer,cfg,soft)','globalThis.printMock')
  .replace(/ const assets=assetStage[\s\S]*? let resizeTimer/,' globalThis.captureRoster(targets);let resizeTimer')
 assert.ok(result.source.includes('captureRoster(targets)'),'Update the harness for the new loading sequence')
 return result
}})
async function load(dir){
 seed=3412
 const {createGame}=await import(dir+'game.js'),{fresh}=await import(dir+'gear.js')
 await (await import(dir+'forge-rig.js')).prepareArmory()
 const sound=new Proxy({},{get:()=>noop})
 const cfg={lighting:'compat',water:'depth',sense:42,fov:70,lines:432,softWobble:true,coldPrint:false,exposure:100}
 const game=await createGame(canvas(),cfg,sound,{draw:noop,checkpoint:noop,notify:noop,award:noop,handoff:noop,onLoot:noop},noop)
 const p=fresh()
 await game.reset(p,true)
 const input={heavy:false,aim:false,fire:false,tap:false,jump:false,forward:0,right:0,crouch:false,run:false,lean:0,highReady:false}
 return {p,actors,seed,step(yaw){p.yaw=yaw;game.update(1/60,input)}}
}
function snapshot({p,actors,seed}){
 const active=actors.filter(a=>a.active)
 let pose=0
 for(const a of active)if(a.human){
  a.root.updateWorldMatrix(true,true)
  a.root.traverseVisible(o=>{
   const m=o.matrixWorld.elements
   pose+=m[0]+m[12]*.61+m[14]*.91
  })
 }
 return {seed,pose,player:[p.hp,p.x,p.z,p.elapsed],roster:active.map(a=>[a.hp,a.x,a.z,a.facing])}
}
const games=[await load(paths[0]),await load(paths[1])]
const block=12,warm=25,blocks=60
function report(ms){
 ms.sort((a,b)=>a-b)
 return {mean:ms.reduce((sum,x)=>sum+x,0)/ms.length,median:ms[ms.length/2],p95:ms[Math.ceil(.95*ms.length)-1]}
}
for(const [place,x,z,yaw] of [['Eighth Horn',12,21,3.14],['The Tor',.42,8,-2.97],['Dornwald',106.4,1.8,-.88]]){
 const samples=[[],[]]
 for(const {p} of games)Object.assign(p,{x,z,y:0,vy:0,yaw,pitch:.08})
 for(let k=-warm;k<blocks;k++){
  for(const j of k%2?[1,0]:[0,1]){
   const game=games[j]
   seed=game.seed
   const start=process.threadCpuUsage()
   for(let i=0;i<block;i++)game.step(yaw+.7*Math.sin((k*block+i)*.016))
   const cpu=process.threadCpuUsage(start)
   if(k>=0)samples[j].push((cpu.user+cpu.system)/1000/block)
   game.seed=seed
  }
  assert.deepEqual(snapshot(games[0]),snapshot(games[1]),place+' diverged at block '+k)
 }
 console.log(JSON.stringify({place,updates:blocks*block,block,before:report(samples[0]),after:report(samples[1])}))
}
