import test from 'node:test'
import assert from 'node:assert/strict'
import {fitting} from '../dist/m01-motion.mjs'
import {kitFor} from '../dist/wardrobe.js'
import {lowMotion,lowStride} from '../dist/patrol-steps.js'
import {npcTravel} from '../dist/patrol-motion.js'
import {Vector3} from '../dist/lib/three.module.min.js'

const flat=()=>0,tau=2*Math.PI,v=new Vector3()
function setup(gender){
 const a=fitting(7,'stk47')
 a.wear(kitFor(7,1,1,1),gender)
 const m=a.m,joint=n=>a.root.getObjectByName(n)
 const boots=[1,-1].map(s=>joint('knee'+s).children.find(o=>o.isMesh&&!o.name))
 Object.assign(m,{poseNear:true,root:a.root,x:0,z:0,facing:0,ready:0,pitch:0,hit:0,recoil:0,footGround:flat,duck:1,walk:0,stride:0})
 function pose(){
  a.root.position.set(m.x,0,m.z)
  a.model.pose(m,0)
  a.root.updateMatrixWorld(true)
  return joint('hips').position.y
 }
 return {m,boots,pose,joint,dispose:a.dispose}
}
function floor(mesh,knee=false){
 const p=mesh.geometry.attributes.position,src=mesh.geometry.bindShape?.attributes.position??p
 let y=Infinity
 for(let i=0;i<p.count;i++){
  if(knee?src.getY(i)>-.12:src.getY(i)<-.35)y=Math.min(y,v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).y)
 }
 return y
}
test('Crouch has distinct supports during descent, a planted rear knee and a reversible rise',()=>{
 for(const gender of [0,1]){
  const {m,boots,pose,dispose}=setup(gender)
  const ys=[]
  for(let i=0;i<=80;i++){
   m.duck=1-Math.abs(i-40)/40
   const y=pose(),[front,rear]=boots.map(b=>floor(b))
   if(i>40)assert.ok(Math.abs(y-ys[80-i])<1e-6)
   ys.push(y)
   assert.ok(Math.abs(Math.min(front,rear))<.001)
   if(i===8)assert.ok(front>.04)
   if(i===24)assert.ok(rear>.025)
   if(i===40)assert.ok(Math.abs(floor(boots[1],true))<.002)
  }
  dispose()
 }
})
test('Grounded approach, retreat and side steps at cover speeds on both rigs',()=>{
 for(const gender of [0,1]){
  const {m,boots,pose,joint,dispose}=setup(gender)
  for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0]])for(const speed of [.68,1.12,1.78]){
   const walk=Math.min(1,.64*speed),length=1.3/lowStride(Math.abs(x),walk)
   Object.assign(m,{x:0,z:0,travelX:x,travelZ:z,walk,stride:.25*tau,ready:gender})
   let both=0,high=0,low=1,lock
   for(let i=0;i<100;i++){
    if(i){
     const px=m.x,pz=m.z
     m.x+=length*x/100;m.z+=length*z/100
     npcTravel(m,px,pz,length/speed/100)
    }
    const y=pose(),contact=boots.map(b=>floor(b))
    assert.ok(Math.abs(Math.min(...contact))<.001)
    if(Math.max(...contact)<.0001)both++
    if(i>=20&&i<=38){
     const p=joint('ankle1').getWorldPosition(v)
     lock??=p.clone()
     assert.ok(lock.distanceTo(p)<.001)
    }
    high=Math.max(high,y);low=Math.min(low,y)
   }
   assert.ok(high-low<.024&&both>=20&&both<=24)
  }
  dispose()
 }
})
test('Rigid crouch stays close to the detailed stance, and other poses opt out',()=>{
 const {m,pose,dispose}=setup(0)
 for(const walk of [0,1])for(let i=0;i<=40;i++){
  Object.assign(m,{poseNear:true,walk,duck:walk?1:i/40,stride:walk?tau*i/40:0})
  const h=pose()
  m.poseNear=false
  assert.ok(Math.abs(pose()-h)<.03)
 }
 for(const opts of [{playerBody:true},{duck:0},{rest:1},{searchProgress:.2},{tapeHand:true}])assert.equal(lowMotion({...m,...opts}),0)
 dispose()
})
