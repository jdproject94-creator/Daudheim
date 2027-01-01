import test from 'node:test'
import assert from 'node:assert/strict'
import {riverCurrent,swimDrift} from '../dist/river-current.js'
import {riverDrift} from '../dist/river-drift.js'
import {trace,reaches} from '../dist/hydrology.js'
import {water} from '../dist/terrain.js'
import {collision} from '../dist/movement.js'
import {createMovement} from '../dist/game-movement.js'
import {Scene} from '../dist/lib/three.module.min.js'

const {sample,rocks}=riverCurrent()
test('clockwise along the whole ring, faster in narrows and slower on shoals',()=>{
 let slow=0,fast=0,n=0
 trace(reaches[0],(x,z,r)=>{
  const v=sample(x,z,{})
  if(v.foam)return
  assert.ok(x*v.z-z*v.x>0)
  const speed=Math.hypot(v.x,v.z)
  if(r<15&&speed>1)fast++
  if(r>20&&speed<.8)slow++
  n++
 })
 assert.ok(n>1500&&fast>20&&slow>20)
 assert.ok(sample(530,-210,{}).z<sample(510,-210,{}).z*.2)
 assert.equal(sample(0,0,{}).z,0)
 assert.equal(sample(-1200,50,{}).x,0)
})
test('Brunnen deck stays dry above wake, short reverse flow behind pier',()=>{
 assert.equal(water(513,-194),0)
 assert.ok(sample(513,-194,{}).foam>.5)
 assert.ok(sample(513,-189,{}).z<0)
 assert.ok(sample(513,-184,{}).z>0)
 const p={x:510,z:-210}
 assert.equal(swimDrift(p,1.28,1,{}),null)
 assert.ok(swimDrift(p,1.45,1,{}).z<swimDrift(p,2,1,{}).z)
 assert.equal(swimDrift({...p,inMessel:true},2,1,{}),null)
})
test('idle drift gives no footsteps, is timestep stable and allows upstream strokes',()=>{
 const phys=collision([])
 function swim(hz,forward=0,x=510,z=-210){
  const p={x,z,y:0,vy:0,yaw:0,st:100,rest:10,stance:0,walk:0,sprint:0,ads:0,
   gait:0,stride:0,lean:0,climate:{effects:{move:0}},known:new Set(),seen:new Set()}
  const {move}=createMovement({runtime:{p,t:0,refresh:10,lastStep:0},phys,
   lab:{state:{pace:1}},stands:{floor:()=>0},land:{features:[],indoors:()=>false},
   sound:{step:()=>assert.ok(forward)},inertia:{travel(){}}})
  for(let i=0;i<4*hz;i++)move(1/hz,{forward,right:0})
  return p
 }
 const a=swim(60)
 assert.ok(a.z>-208&&a.z<-207)
 assert.equal(a.stride,0)
 assert.equal(a.gait,0)
 assert.ok(Math.abs(a.z-swim(30).z)<.01)
 assert.ok(swim(60,1).z< -210)
 assert.equal(swim(60,0,513,-194).z,-194)
})
test('one bounded batch near water, inactive inland and indoors, shoals solid',()=>{
 const scene=new Scene(),fx={uniforms:{uOnRiver:{value:false}}},walls=[]
 const update=riverDrift(scene,fx,walls),p={x:513,z:-184}
 const phys=collision(walls)
 assert.ok(rocks.length>20)
 for(const a of rocks)assert.ok(phys.player.blocked(a.x,a.z,.315,0,1.8))
 update(1,p,false)
 assert.equal(scene.children.length,1)
 const mesh=scene.children[0]
 for(let i=0;i<180;i++)update(1+i/60,p,false)
 assert.ok(mesh.visible&&fx.uniforms.uOnRiver.value)
 const g=mesh.geometry
 assert.ok(g.drawRange.count>0&&g.drawRange.count<=g.attributes.position.count)
 assert.ok(g.attributes.position.array.every(Number.isFinite))
 update(5,p,true)
 assert.ok(!mesh.visible&&!fx.uniforms.uOnRiver.value)
 update(6,{x:0,z:0},false)
 assert.ok(!mesh.visible&&!fx.uniforms.uOnRiver.value)
})
