import test from 'node:test'
import assert from 'node:assert/strict'
import {npcTravel,patrolTravel} from '../dist/patrol-motion.js'
import {fitting} from '../dist/m01-motion.mjs'
import {kitFor} from '../dist/wardrobe.js'
import {Vector3} from '../dist/lib/three.module.min.js'
const tau=2*Math.PI,flat=()=>0
const state=()=>({walk:1,stride:0,x:0,z:0,facing:0,duck:0})
function advance(m,v,fn=npcTravel,dt=1/60){
 const z=m.z;m.z+=v*dt
 fn(m,0,z,dt)
}
test('Only running NPCs lengthen their stride, preserving real distance and stops',()=>{
 for(const hz of [20,30,60,120]){
  for(const opts of [{},{duck:1},{facing:Math.PI/2},{facing:Math.PI},{rest:1},{searchProgress:.2},{footStairs:()=>({distance:0})}]){
   const m={...state(),...opts},p=state()
   const v=Object.keys(opts).length?3.4:1.78
   for(let i=0;i<hz;i++){
    advance(m,v,npcTravel,1/hz);advance(p,v,patrolTravel,1/hz)
    assert.equal(m.stride,p.stride);assert.equal(m.run,0)
   }
  }
  for(const speed of [2.63,2.89,3.48]){
   const m=state()
   for(let i=0;i<hz;i++)advance(m,speed,npcTravel,1/hz)
   const start=m.stride
   for(let i=0;i<hz;i++)advance(m,speed,npcTravel,1/hz)
   const contacts=(m.stride-start)/Math.PI
   assert.ok(contacts>2.85&&contacts<3.3)
   assert.equal(m.run,1)
   const stopped=m.stride
   for(let i=0;i<hz;i++)advance(m,0,npcTravel,1/hz)
   assert.equal(m.run,0);assert.equal(m.stride,stopped)
  }
 }
})
const vec=new Vector3()
function sole(mesh){
 let low=Infinity
 const p=mesh.geometry.attributes.position
 for(let i=0;i<p.count;i++)low=Math.min(low,vec.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).y)
 return low
}
test('Both rigs compress, toe off, fold the rear leg and leave the ground together',()=>{
 for(const gender of [0,1]){
  const a=fitting(7,'stk47'),m=a.m
  a.wear(kitFor(7,1,1,1),gender)
  Object.assign(m,state(),{poseNear:true,root:a.root,ready:0,pitch:0,hit:0,recoil:0,footGround:flat})
  const joint=n=>a.root.getObjectByName(n)
  const boots=[1,-1].map(s=>joint('knee'+s).children.find(o=>o.isMesh&&!o.name))
  for(const v of [2.63,3.48]){
   for(let i=0;i<60;i++)advance(m,v)
   const start=m.z
   m.stride=.25*tau
   const heights=[]
   let air=0,lock
   for(let i=0;i<=100;i++){
    if(i)advance(m,v,npcTravel,m.runLength/v/100)
    a.root.position.z=m.z;a.model.pose(m,i/100);a.root.updateMatrixWorld(true)
    const floor=boots.map(sole)
    assert.ok(Math.min(...floor)>-.0001,'sole penetrated ground '+floor)
    if(Math.min(...floor)>.002)air++
    if(i%50<39)assert.ok(Math.abs(floor[Math.floor(i/50)%2])<.0001,'support missed '+i+' '+floor)
    if(i>=10&&i<=17){
     const z=joint('ankle1').getWorldPosition(vec).z
     lock??=z
     assert.ok(Math.abs(lock-z)<.00001)
    }
    if(i===63)assert.ok(floor[0]>.125)
    heights.push(joint('hips').position.y)
    for(const s of [1,-1]){
     const p=n=>joint(n+s).getWorldPosition(new Vector3())
     assert.ok(Math.abs(p('thigh').distanceTo(p('knee'))-.42)<1e-6)
     assert.ok(Math.abs(p('knee').distanceTo(p('ankle'))-.367)<1e-6)
    }
   }
   assert.ok(air>=14&&air<=23)
   assert.ok(heights[0]-heights[14]>.035&&heights[42]-heights[14]>.06)
   assert.ok(Math.abs(m.z-start-m.runLength)<.00001)
  }
  a.dispose()
 }
})
test('Distant runs keep weight over the support leg and fire control stays independent',()=>{
 const a=fitting(7,'val'),m=a.m
 Object.assign(m,state(),{poseNear:false,ready:1,pitch:0,hit:0,recoil:0,cool:0})
 for(let i=0;i<30;i++)advance(m,3.1)
 assert.equal(m.runCarry,1)
 assert.equal(m.ready,1)
 const hips=a.root.getObjectByName('hips')
 function height(u){
  m.stride=tau*(u+.25)
  a.model.pose(m,0)
  return hips.position.y
 }
 const impact=height(0),down=height(.14),up=height(.43)
 assert.ok(impact-down>.015&&up-down>.055)
 m.target={hp:100}
 advance(m,3.1)
 assert.equal(m.runCarry,0)
 assert.equal(m.ready,1)
 a.dispose()
})
