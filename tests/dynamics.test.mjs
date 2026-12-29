import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {magazine} from '../dist/ballistics.js'
import {tavern} from '../dist/tavern.js'
import {createDynamics} from '../engine/dynamics.js'

const vec=(...args)=>new T.Vector3(...args)
const advance=(d,p,steps)=>{for(let i=0;i<steps;i++)d.update(1/60,p)}
const flat=()=>0

// Use the original baked sign, hangers and brass corners. Only canvas
// painting is stubbed. The default path must retain the static batch.
test('Eighth Horn sign hinges on its original bracket and reacts only to unobstructed triangle hits',async t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new T.Scene(),walls=[],fixedWalls=[]
 const fixed=tavern(new T.Scene(),fixedWalls)
 const bar=tavern(scene,walls,true)
 assert.equal(fixed.blade,undefined)
 assert.deepEqual(walls,fixedWalls)
 const {blade}=bar
 const start=blade.position.clone()
 const d=await createDynamics(scene,walls,bar,flat)
 t.after(()=>d.dispose())
 const ray=new T.Ray(vec(6.94,3.75,30),vec(0,0,-1)),vel=vec(0,0,-650)
 // Pass between the hangers. The AABB encloses this air gap.
 assert.equal(d.sweep(ray,7,vel,{}),false)
 ray.origin.x=6.35
 assert.equal(d.sweep(ray,4,vel,{}),false)
 const salvo={}
 assert.equal(d.sweep(ray,7,vel,salvo),true)
 assert.equal(d.sweep(ray,7,vel,salvo),false)
 d.reset()
 let impact=0
 const g={velocity:670,drag:.002},cam=new T.PerspectiveCamera()
 cam.position.set(6.94,2.86,30)
 const fire=wall=>{
  const rounds=magazine({trace:(_,len)=>Math.min(wall,len)},[],ray,null,()=>impact++,null,d.sweep)
  rounds.fire(g,0,cam)
  rounds.update(1/60)
  advance(d,cam.position,30)
 }
 fire(2)
 assert.equal(impact,1)
 assert.ok(blade.position.distanceTo(start)<.001)
 fire(Infinity)
 assert.equal(impact,1,'The sign must not consume or stop a round')
 assert.ok(Math.abs(blade.rotation.x)>.03)
 for(let i=0;i<90;i++){
  d.update(1/60,cam.position)
  const pin=blade.localToWorld(vec(0,1.05,0))
  assert.ok(pin.distanceTo(vec(6.94,3.91,25.47))<.002)
 }
 d.reset()
 assert.ok(blade.position.distanceTo(start)<.001)
 const p={x:6,z:23,climate:{wind:1}}
 advance(d,p,30)
 assert.ok(Math.abs(blade.rotation.x)>.01)
})

test('A CCD case meets a thin panel, settles at terrain height and leaves no bodies on reset',async()=>{
 const scene=new T.Scene(),blade=new T.Group(),cam=new T.PerspectiveCamera()
 blade.position.set(6.94,2.86,25.47)
 const panel={x:.169,z:0,y:0,w:.003,d:5,h:3}
 const d=await createDynamics(scene,[panel],{blade},(x,z)=>x>40?3:0)
 const spent=scene.getObjectByName('Spent cases')
 const m=new T.Matrix4(),pos=()=>{spent.getMatrixAt(0,m);return vec().setFromMatrixPosition(m)}
 try{
  cam.position.set(0,1.67,0)
  d.eject(cam,{ammo:'shells',cap:2})
  advance(d,cam.position,1)
  assert.equal(spent.count,0)
  d.eject(cam,{ammo:'rounds'})
  for(let i=0;i<120;i++){
   d.update(1/60,cam.position)
   assert.equal(spent.count,1)
   assert.ok(pos().x<panel.x,'CCD missed the panel at step '+i)
   assert.ok(pos().y>-.001)
   assert.ok(m.elements.every(Number.isFinite))
  }
  assert.ok(pos().y<.013)
  cam.position.set(80,4.67,0)
  d.eject(cam,{ammo:'ammo'})
  advance(d,cam.position,130)
  assert.equal(spent.count,1)
  assert.ok(Math.abs(pos().y-3)<.02)
  for(let i=0;i<36;i++){d.eject(cam,{ammo:'ammo'});advance(d,cam.position,2)}
  assert.equal(spent.count,24)
  advance(d,cam.position,362)
  assert.equal(spent.count,0)
  d.eject(cam,{ammo:'shells',cap:12})
  advance(d,cam.position,1)
  assert.equal(spent.count,1)
  d.reset()
  assert.equal(spent.count,0)
  assert.equal(spent.visible,false)
 }finally{d.dispose()}
 assert.equal(scene.getObjectByName('Spent cases'),undefined)
})

test('An open sliding gate releases the spent case lane without rebuilding the ground patch',async()=>{
 const scene=new T.Scene(),blade=new T.Group(),cam=new T.PerspectiveCamera()
 blade.position.set(6.94,2.86,25.47)
 const door={x:.24,z:1.5,y:0,w:.05,d:6,h:3,panel:{z:0,d:3}}
 const d=await createDynamics(scene,[door],{blade},flat)
 try{
  cam.position.set(0,1.67,0)
  const spent=scene.getObjectByName('Spent cases'),m=new T.Matrix4()
  const shot=()=>{
   d.eject(cam,{ammo:'rounds'})
   advance(d,cam.position,17)
   spent.getMatrixAt(spent.count-1,m)
   return m.elements[12]
  }
  assert.ok(shot()<door.x)
  door.panel.z=3
  assert.ok(shot()>door.x)
 }finally{d.dispose()}
})
