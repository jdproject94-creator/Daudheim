import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {conditions,frontPeriod,regions,verge} from '../dist/sector.js'
import {ground} from '../dist/terrain.js'
import {habitat} from '../dist/habitat.js'
import {daylight} from '../dist/daylight.js'
import {localWeather,regionalAir} from '../dist/regional-air.js'
import {ventsAt} from '../dist/fumaroles.js'

const noon=Object.freeze(conditions(760,300))
const point=(x,z,y=1.6)=>({x,y,z})
const n=point(0,-1350),s=point(0,1310),w=point(-1180,0),e=point(1300,0)
test('the old sky survives at the Tor, at the stairs and at all four banks',()=>{
 for(const p of [point(0,0),point(1,-131),point(-500,0),point(500,0),point(0,-550),point(0,513)]){
  assert.equal(localWeather(5,p,noon),noon)
 }
})
test('front modifiers, rain and eruption timing stay authoritative through all four regions',()=>{
 for(let t=0;t<4*frontPeriod;t+=9.3){
  const c=Object.freeze(conditions(t))
  for(const p of [n,s,w,e]){
   const q=localWeather(t,p,c)
   for(const k of ['wind','pale','ash','damp','cloud','cinder','pollen','ashDrift','fog']){
    assert.ok(q[k]>=0&&q[k]<=1,k+' '+q[k])
   }
   for(const k of ['effects','weather','storm','puddles','rain','sprinkle','blod','ventFlash','ventAge','eruption','ashfall']){
    assert.equal(q[k],c[k])
   }
   if(c.rain===1||c.pale===1)assert.equal(q.ashDrift+q.pollen+q.cinder,0)
  }
 }
 assert.ok(localWeather(25,s,conditions(45)).ashDrift>.25)
 assert.ok(localWeather(25,n,noon).pale>.25)
 assert.ok(localWeather(25,s,noon).cinder>0)
 assert.ok(localWeather(25,e,noon).wind>noon.wind)
 assert.ok(localWeather(25,w,noon).pollen>0)
 assert.ok(localWeather(25,w,noon).fog>localWeather(25,{...w,y:18},noon).fog)
})
test('sub-metre traversal across the woodland margin and diagonal divides does not switch palettes',()=>{
 for(const test of [x=>point(x,0),x=>point(0,x),x=>point(x,915),x=>point(x,-965)]){
  let prev
  for(let x=-1500;x<1500;x+=.5){
   const q=localWeather(2,test(x),noon)
   if(prev)for(const k of ['fog','wind','pale','ash','cloud','cinder','damp','pollen','ashDrift']){
    assert.ok(Math.abs((q[k]||0)-(prev[k]||0))<(k==='fog'?.0001:.012),k+' at '+x)
   }
   prev=q
  }
 }
})
test('returning to the Tor resets every source colour and intensity without residual grading',()=>{
 const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight()
 const U={haze:{value:new T.Color()},solar:{value:new T.Vector3()},pearl:{value:new T.Vector3()}}
 const sky=daylight(U,sun,hemi)
 function sample(p){
  sky(16,0,localWeather(16,p,noon))
  return [U.haze.value,sun.color,hemi.color,hemi.groundColor].flatMap(a=>a.toArray()).concat([sun.intensity,hemi.intensity])
 }
 const origin=sample(point(0,0))
 for(const p of [n,e,s,w]){
  assert.notDeepEqual(sample(p),origin)
  assert.deepEqual(sample(point(0,0)),origin)
 }
})
test('vent steam follows surveyed ground, avoids roads, Wunders and rooms and clears on travel',()=>{
 const {fields}=regions()
 const vents=ventsAt(()=>false,fields),mains=vents.filter(v=>v.main)
 assert.ok(mains.length>=7)
 assert.ok(ventsAt(()=>true,fields).length===0)
 const boulder={...mains[0],w:3,d:4}
 assert.ok(!ventsAt(null,fields,[boulder]).some(o=>o.x===boulder.x&&o.z===boulder.z))
 for(const v of vents){
  assert.equal(v.y,ground(v.x,v.z))
  assert.ok(verge(v.x,v.z)>=5)
  assert.ok(fields.every(f=>Math.hypot(f.x-v.x,f.z-v.z)>=21))
 }
 for(const soft of [false,true]){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera()
  const U={t:{value:0},haze:{value:new T.Color()},tex:{value:null},day:{value:1},pale:{value:0},fog:{value:.01}}
  const air=regionalAir(scene,cam,U,soft,()=>false,{update(){},at:()=>-1e4},fields)
  const hot=mains[0]
  cam.position.set(hot.x,hot.y+1.6,hot.z-2)
  air(3,noon,false)
  assert.equal(scene.userData.hotAir.x,hot.x)
  for(const mesh of scene.children){
   assert.ok(mesh.visible)
   for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
  }
  air(3.1,noon,true)
  assert.equal(scene.userData.hotAir,null)
  assert.ok(scene.children.every(o=>!o.visible))
  cam.position.set(0,1.6,0)
  assert.equal(air(3.2,noon,false),noon)
  assert.equal(scene.userData.hotAir,null)
  assert.ok(scene.children.every(o=>!o.visible))
 }
})
test('the frozen and scorched fringes keep less wildlife in the mix',()=>{
 const levels=[]
 const mix=habitat({habitat:m=>levels.push({...m})},new Map(),{list:[]},()=>0)
 for(const p of [point(0,0),n,s,w,e]){
  mix({...p,hp:100,climate:{...noon,light:0}},.33)
 }
 const [core,ice,ash,fen,heath]=levels
 assert.ok(ice.night<core.night*.1&&ash.night<core.night*.1)
 assert.ok(fen.night>ash.night&&fen.night<core.night*.4)
 assert.ok(heath.wind>core.wind)
})
