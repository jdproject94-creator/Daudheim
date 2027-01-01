import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,PerspectiveCamera,Scene,Vector3} from '../dist/lib/three.module.min.js'
import {courtyard} from '../dist/courtyard.js'
import {tableTop} from '../dist/gazebo.js'
import {collision} from '../dist/movement.js'
import {hourSeconds} from '../dist/sector.js'
import {torStairs} from '../dist/stair-profile.js'

function square(){
 const scene=new Scene(),bar=new Group(),cam=new PerspectiveCamera()
 scene.add(bar)
 const seats=Array.from({length:3},(_,i)=>{
  const a=.18+i*2*Math.PI/3
  return {x:4.76+1.09*Math.sin(a),z:18.36+1.09*Math.cos(a),angle:a+Math.PI,bar}
 })
 const crew=courtyard(scene,seats,collision([]),torStairs)
 const p={elapsed:0,x:0,z:16,hp:100}
 crew.reset(p)
 function frame(elapsed,t){
  p.elapsed=elapsed
  crew.update(p,cam,t)
  scene.updateMatrixWorld(true)
 }
 function mugs(){
  const visible=[]
  scene.traverseVisible(o=>{if(o.name==='Courtyard Horn Helles')visible.push(o)})
  return visible
 }
 return {bar,p,crew,frame,mugs}
}

test('bottles belong to the guests and cull with the oak, including sleep mid-drink',()=>{
 const {bar,crew,frame,mugs,p}=square()
 const cups=crew.walkers.map(m=>m.cup)
 assert.deepEqual(mugs(),cups)
 bar.visible=false
 assert.equal(mugs().length,0)
 bar.visible=true
 frame(2,3.23)
 assert.ok(cups[0].getObjectByName('Horn Helles bottle').getWorldPosition(new Vector3()).y>1.14)
 frame(5*hourSeconds,3.25)
 assert.equal(mugs().length,0)
 crew.reset(p)
 assert.equal(mugs().length,0)
 frame(8*hourSeconds+1,4)
 assert.equal(mugs().length,3)
 for(const m of crew.walkers){
  assert.equal(m.mode,'in')
  assert.equal(m.cup,cups[m.i])
  assert.ok(m.cup.getWorldPosition(new Vector3()).z>50)
  assert.equal(m.cup.getObjectByName('Bottle grip').visible,false)
 }
})

test('an interrupted sip settles onto the boards before each guest carries their bottle away',()=>{
 // Individual departure windows may overlap. Start a fresh, monotonic
 // simulation for each seat so we can place its own sip across the cue.
 for(let i=0;i<3;i++){
  const {bar,crew,frame,mugs}=square()
  const m=crew.walkers[i]
  const {cup,root}=m,grip=cup.getObjectByName('Bottle grip')
  const fore=root.getObjectByName('fore-1')
  const open=fore.children.find(o=>o.isMesh)
  // The authored sleeve measures 286 mm in garment space. Include the
  // fitted sleeve scale when testing contact on the shorter guest rig.
  const sleeve=fore.children.find(o=>o.isGroup)
  const rise=4*hourSeconds+m.delay,sip=((2.9-m.i*3.7+16)%16)/(.89+m.i*.048)
  frame(4*hourSeconds-5,sip)
  let previous=Infinity
  for(let f=-30;f<=54;f++){
   frame(rise+f/30,sip)
   assert.notEqual(grip.visible,open.visible)
   if(grip.visible){
    const cuff=sleeve.localToWorld(new Vector3(0,-.286,0))
    const wrist=grip.localToWorld(new Vector3(-.064,-.004,-.049))
    assert.ok(wrist.distanceTo(cuff)<.002,'wrist lost the cup')
   }
   const base=new Box3().setFromObject(cup,true).min.y
   if(f===-30)assert.ok(base>1)
   if(f<=0){
    assert.ok(base<=previous+.0001)
    previous=base
   }
   if(f===0)assert.ok(Math.abs(base-tableTop)<.0001)
   const point=cup.getWorldPosition(new Vector3())
   if(Math.hypot(point.x-4.76,point.z-18.36)<.78)assert.ok(base>=tableTop-.0001)
  }
  assert.equal(m.mode,'out')
  assert.equal(grip.visible,false)
  assert.equal(cup.parent,root)
  assert.equal(bar.getObjectById(cup.id),undefined)
  bar.visible=false
  assert.ok(mugs().includes(cup))
 }
})
