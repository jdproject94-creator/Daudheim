import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene} from '../dist/lib/three.module.min.js'
import {ground} from '../dist/terrain.js'
import {collision} from '../dist/movement.js'
import {wildSigns,fossilSites} from '../dist/wildsigns.js'
import {stormRider} from '../dist/storm-rider.js'
import {inFrame,sighting} from '../dist/footage-sight.js'
import {loadRecorder,replaceTape} from '../dist/recorder.js'

function player(x,z){
 return {x,z,hp:100,shake:0,ads:0,yaw:0,pitch:0,elapsed:432,firstTape:2,recorder:loadRecorder(),
  cacheState:{},climate:{weather:'Clear',fog:.014,light:1,stormIndex:0}}
}
const clear={trace:(_,d)=>d,blocked:()=>false}
const cover={trace:(_,d)=>Math.min(d,1)}
const camera=()=>new PerspectiveCamera(65,1.7,.03,192)
function move(cam,p){
 cam.position.set(p.x,ground(p.x,p.z)+1.66,p.z)
 cam.rotation.set(p.pitch,p.yaw,0,'YXZ')
}

test('framing follows the live camera, aspect, zoom, range, terrain and trunk collisions',()=>{
 const p=player(100,416),cam=camera()
 move(cam,p)
 const point=cam.position.clone()
 point.z-=8
 const walls=[]
 walls.trees=new Map([[0,new Float32Array([100,412,ground(100,412),1.2,0,0])]])
 const phys=collision(walls)
 assert.equal(inFrame(cam,clear,point),true)
 assert.equal(inFrame(cam,phys,point),false)
 point.x+=4
 assert.equal(inFrame(cam,phys,point),true)
 assert.equal(inFrame(cam,phys,point,6),false)
 cam.fov=20;cam.updateProjectionMatrix()
 assert.equal(inFrame(cam,phys,point),false)
 cam.lookAt(point)
 assert.equal(inFrame(cam,phys,point),true)
 cam.rotation.y=Math.PI
 assert.equal(inFrame(cam,phys,point),false)
 cam.aspect=.7;cam.fov=65;cam.updateProjectionMatrix()
 move(cam,p)
 assert.equal(inFrame(cam,clear,point),false)
 point.y=ground(point.x,point.z)-5
 cam.lookAt(point)
 assert.equal(inFrame(cam,clear,point),true)
 assert.equal(inFrame(cam,phys,point),false)
})

test('flashes, interrupted views, unequipped recorders and repeats do not pay',()=>{
 const p=player(100,416),cam=camera()
 move(cam,p)
 const point=cam.position.clone()
 point.z-=8
 const observe=sighting('gnome',91)
 p.firstTape=1
 for(let i=0;i<12;i++)observe(p,.1,cam,clear,point)
 p.firstTape=2
 observe(p,2,cam,clear,point)
 observe(p,.1,cam,cover,point)
 observe(p,.06,cam,clear,point)
 assert.equal(p.recorder.total,0)
 observe(p,.06,cam,clear,point)
 assert.equal(p.recorder.total,90)
 p.elapsed+=30
 for(let i=0;i<12;i++)observe(p,.1,cam,clear,point)
 assert.equal(p.recorder.total,90)
 replaceTape(p)
 const same=sighting('gnome',91)
 for(let i=0;i<12;i++)same(p,.1,cam,clear,point)
 assert.equal(p.recorder.total,0)
})

function trail(gnome,turnAway=false){
 // One tree on a level patch with a clear route in either direction.
 const x=100,z=400,walls=[]
 walls.trees=new Map([[Math.floor(x/32)+2048*Math.floor(z/32),new Float32Array([x,z,ground(x,z),1.25,0,1])]])
 const cam=camera(),scene=new Scene(),signs=wildSigns(scene,{walls},cam,null,collision(walls))
 const p=player(x,z+45+(gnome?15:32))
 p.cacheState.wildSign={gnome,delay:5.8}
 const actor=scene.getObjectByName(gnome?'Heinzelmann':'White hart')
 let seen=false
 for(let i=0;i<325;i++){
  if(i>0&&i<=55)p.z-=.8
  p.elapsed+=.1
  if(seen&&turnAway)p.yaw=Math.PI
  move(cam,p)
  signs.update(p,p.elapsed,.1)
  if(actor.visible)seen=true
 }
 assert.equal(seen,true)
 assert.equal(actor.visible,false)
 return p.recorder.total
}

test('the passing gnome and stag pay once for footage, never just for spawning',()=>{
 assert.equal(trail(true,true),0)
 assert.equal(trail(true),90)
 assert.equal(trail(false),78)
})

test('all horses in one fossil herd count as one discovery across reloads',()=>{
 const [x,z]=fossilSites[0],p=player(x,z+12),cam=camera()
 const signs=wildSigns(new Scene(),{walls:[]},cam,null,clear)
 move(cam,p)
 cam.lookAt(x,ground(x,z)+3,z)
 function observe(){
  for(let i=0;i<200;i++)signs.update(p,p.elapsed+=.1,.1)
 }
 observe()
 assert.equal(p.recorder.total,48)
 signs.reset()
 p.recorder=loadRecorder(JSON.parse(JSON.stringify(p.recorder)))
 observe()
 assert.equal(p.recorder.total,48)
})

test('a storm rider sighting pays nothing even after a flash in the open',t=>{
 // The sprite renderer only needs a 2D drawing surface. Keep the actual
 // flight, projection, event timing, roll and occlusion test intact.
 const context=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})})
 const doc=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>context})}
 t.after(()=>{if(doc)globalThis.document=doc;else delete globalThis.document})
 const p=player(100,416),cam=camera(),phys={...cover}
 p.pitch=.6;p.elapsed=670;p.climate.storm=1
 move(cam,p)
 const rider=stormRider(new Scene(),cam,null,()=>0,phys)
 for(let i=0;i<25;i++)rider.update(p,p.elapsed+=.05,.05,false)
 assert.equal(p.recorder.total,0)
 phys.trace=clear.trace
 for(let i=0;i<124;i++)rider.update(p,p.elapsed+=.05,.05,false)
 assert.equal(p.recorder.total,0)
})
