import test from 'node:test'
import assert from 'node:assert/strict'
import {conditions,frontPeriod} from '../dist/sector.js'
import {caldera} from '../dist/muspelheim.js'
import {readFileSync} from 'node:fs'
import {ventX,ventZ,ventSlope,ventAxisGLSL,ashAxisGLSL} from '../dist/ash-wind.js'
import {highlands,horizonGLSL} from '../dist/highlands.js'
import {waterSurface} from '../dist/water-surface.js'
import {fallout as ambient} from '../dist/drift.js'
import {snowfall} from '../dist/ashfall.js'
import {Scene,PerspectiveCamera,BufferGeometry,Vector3} from '../dist/lib/three.module.min.js'

test('each ash front has a visible eruption before local fallout, including the forecast wrap',()=>{
 let starts=0,previous=0
 const cycle=frontPeriod*4
 for(let time=0;time<=cycle;time+=.5){
  const w=conditions(time,time),next=conditions(time+cycle,time+cycle)
  assert.equal(next.eruption,w.eruption)
  assert.ok(w.eruption>=.71*w.ashfall&&w.eruption<=1)
  if(time)assert.ok(Math.abs(w.eruption-previous)<.02)
  if(w.rain>.01)assert.equal(w.eruption,0)
  if(time&&w.ashfall>0&&!conditions(time-.5,time-.5).ashfall){
   starts++
   const warning=conditions(time-20,time-20)
   assert.ok(warning.eruption>.45)
   assert.equal(warning.ashfall,0)
   assert.ok(warning.effects.regen===0)
  }
  previous=w.eruption
 }
 assert.equal(starts,4)
})
test('sky plate is a local WebP and only becomes available after its load event',t=>{
 const file=readFileSync(new URL('../dist/muspelheim.webp',import.meta.url))
 assert.equal(file.toString('ascii',8,12),'WEBP')
 let image
 globalThis.Image=class{constructor(){image=this}}
 t.after(()=>delete globalThis.Image)
 const plate=caldera()
 assert.equal(image.src,'muspelheim.webp')
 assert.equal(plate.image,null)
 image.onload()
 assert.equal(plate.image,image)
 assert.equal(plate.version,1)
})

test('southern vent clears the nearer ridge and reflects on the same bearing',()=>{
 assert.deepEqual([ventX,ventZ],[0,1])
 const water=waterSurface({t:{value:0}},-.1).surface(new BufferGeometry(),'near')
 for(const shader of [horizonGLSL,water.material.fragmentShader])
  assert.ok(shader.includes('const vec2 ventBearing='+ventAxisGLSL))
 assert.ok(water.material.fragmentShader.includes('dot(r.xz,ventBearing)'))
 for(const soft of [true,false]){
  const {width,height,data}=highlands(soft).image
  // Include parallax at the map edges and both shoulders of the crater.
  for(let x=Math.floor(width*174/360);x<=Math.ceil(width*186/360);x++){
   let y=height-1
   while(y>0&&!data[4*(x+y*width)+3])y--
   assert.ok(y>0&&.75*y/height<ventSlope-.07)
  }
 }
})
test('the blast leaves a continuous snowless fan below the crater in both ridge resolutions',()=>{
 for(const soft of [true,false]){
  const {width,height,data}=highlands(soft).image
  function crest(angle){
   const x=Math.round((180+angle)*width/360)
   let y=height-1
   while(y>0&&!data[4*(x+y*width)+3])y--
   if(Math.abs(angle)<=17){
    for(let k=1;k<=y;k++){
     const offset=4*(x+k*width)
     assert.ok(data[offset+3]>0)
     assert.equal(data[offset+2],0)
    }
   }
   return .75*y/height
  }
  const mean=a=>Array.from({length:9},(_,i)=>crest(a+(i-4)*.5)).reduce((a,b)=>a+b)/9
  const head=mean(0)
  for(const side of [-1,1]){
   const foot=mean(15*side)
   assert.ok(foot>.11&&foot<head-.02)
   assert.ok(mean(31*side)>head+.06)
  }
  for(let a=-17;a<=17;a+=.25)assert.ok(crest(a)<ventSlope-.07)
 }
})
test('ash moves north in world space, yields to Niflmist, and respects shelter',()=>{
 const scene=new Scene(),cam=new PerspectiveCamera()
 const U={t:{value:0},air:{value:new Vector3(1,0,0)},pale:{value:0}}
 const drift=ambient(scene,U,[],true),snow=snowfall(scene,cam,true,[],U)
 const material=scene.getObjectByName('Ashfall • drifting flakes').material
 assert.ok(material.vertexShader.includes('const vec2 downwind='+ashAxisGLSL))
 assert.ok(material.vertexShader.includes('q.xz+=downwind'))
 assert.ok(material.vertexShader.includes('q.y-=fall*t'))
 for(let i=0;i<=8;i++){
  cam.rotation.y=i*Math.PI/4
  U.t.value=i*.25
  drift(cam.position,false)
  assert.equal(Math.abs(U.ashWind.value.x),0)
  assert.ok(Math.abs(U.ashWind.value.y+.403*U.t.value)<1e-6)
 }
 const p=U.ashWind.value.clone()
 U.air.value.x=0;U.pale.value=1;U.t.value+=.25
 drift(cam.position,false)
 assert.ok(U.ashWind.value.y>p.y)
 snow(48,conditions(48),false)
 assert.ok(scene.getObjectByName('Ashfall • drifting flakes').visible)
 snow(49,conditions(49),true)
 assert.ok(!scene.getObjectByName('Ashfall • drifting flakes').visible)
})
