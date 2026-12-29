import test from 'node:test'
import assert from 'node:assert/strict'
import {fitting} from '../dist/m01-motion.mjs'
import {kitFor} from '../dist/wardrobe.js'
import {npcTravel} from '../dist/patrol-motion.js'
import {walkWeight} from '../dist/patrol-steps.js'
import {Vector3} from '../dist/lib/three.module.min.js'

const flat=()=>0, tau=2*Math.PI, vec=new Vector3()
const forward={walk:1,run:0,duck:0,x:0,z:0,facing:0,travelX:0,travelZ:1,footGround:flat}
function sole(mesh){
 const p=mesh.geometry.attributes.position
 let low=Infinity
 for(let i=0;i<p.count;i++)low=Math.min(low,vec.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).y)
 return low
}
test('Walk yields to other gaits, the player and scripted actions',()=>{
 assert.equal(walkWeight(forward),1)
 for(const state of [{walk:0},{run:1},{playerBody:true},{duck:1},{rest:1},{searchProgress:.3},{tapeHand:true},{facing:Math.PI/2},{facing:Math.PI}]){
  assert.equal(walkWeight({...forward,...state}),0)
 }
 const m={...forward,stride:0}
 for(const v of [3.1,1.39]){
  for(let i=0;i<30;i++){
   const w=walkWeight(m),z=m.z
   m.z+=v/60
   npcTravel(m,0,z,1/60)
   assert.ok(Math.abs(w-walkWeight(m))<.101)
  }
  assert.equal(walkWeight(m),v>2?0:1)
 }
})
test('Both rigs share support briefly, clear the ground and hold the planted boot',()=>{
 for(const gender of [0,1]){
  const a=fitting(7,'stk47'),m=a.m
  a.wear(kitFor(7,1,1,1),gender)
  const joint=n=>a.root.getObjectByName(n)
  const boots=[1,-1].map(s=>joint('knee'+s).children.find(o=>o.isMesh&&!o.name))
  for(const v of [.96,1.39,1.62]){
   Object.assign(m,forward,{stride:.25*tau,walk:Math.min(1,.64*v),poseNear:true,root:a.root,ready:0,pitch:0,hit:0,recoil:0})
   let both=0,lock
   const height=[],lateral=[]
   for(let i=0;i<100;i++){
    if(i){
     const z=m.z
     m.z+=.013
     npcTravel(m,0,z,.013/v)
    }
    a.root.position.z=m.z
    a.model.pose(m,i*.013/v)
    a.root.updateMatrixWorld(true)
    const floor=boots.map(sole)
    assert.ok(Math.abs(Math.min(...floor))<.0001,'ground contact '+i+' '+floor)
    if(Math.max(...floor)<.0001)both++
    if(i>=12&&i<=32){
     const z=joint('ankle1').getWorldPosition(vec).z
     lock??=z
     assert.ok(Math.abs(lock-z)<.0001,'sliding stance')
    }
    if(i===76)assert.ok(floor[0]>.04&&floor[0]<.08)
    height.push(joint('hips').position.y)
    lateral.push(joint('hips').position.x)
   }
   assert.ok(both>=12&&both<=17,'double support '+both)
   assert.ok(height[30]-height[5]>.025)
   assert.ok(lateral[25]-lateral[75]>.045)
   assert.ok(Math.abs(m.stride-(.25+.99)*tau)<1e-6)
  }
  a.dispose()
 }
})
