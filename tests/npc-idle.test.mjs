import test from 'node:test'
import assert from 'node:assert/strict'
import {standingIdle} from '../dist/npc-idle.js'
import {fitting} from '../dist/m01-motion.mjs'
import {kitFor} from '../dist/wardrobe.js'
import {Vector3} from '../dist/lib/three.module.min.js'
const neutral={phase:0,walk:0,stride:0,hit:0,recoil:0,ready:0,duck:0,pitch:0,x:0,z:0,facing:0}
const range=xs=>Math.max(...xs)-Math.min(...xs)
test('Standing rhythm is time based, offset per actor and yields to higher priority poses',()=>{
 const a={},b={},shift=[],chest=[]
 for(let j=0;j<600;j++){
  const t=j/30
  standingIdle(a,neutral,t)
  standingIdle(b,neutral,t,2.417)
  shift.push(Math.abs(a.x-b.x))
  chest.push(Math.abs(a.rise-b.rise))
 }
 assert.ok(Math.max(...shift)>.07&&Math.max(...chest)>.55)
 const saved={...standingIdle(a,neutral,5)}
 standingIdle(a,neutral,32)
 assert.deepEqual(standingIdle(a,neutral,5),saved)
 for(const state of [{walk:1},{ready:1},{duck:1},{run:1},{rest:1},{transit:true},{tapeHand:true},
  {playerBody:true},{death:1},{searchProgress:.3},{reloadProgress:.25},{hit:.2},{recoil:1}]){
  assert.equal(standingIdle(a,{...neutral,...state},0),null)
 }
})
test('Both rigs transfer weight over fixed boots with restrained chest motion and full sleeve contact',()=>{
 const v=new Vector3()
 for(const gender of [0,1])for(const [k,gun] of [[3,'stk47'],[4,'val'],[7,'pm']]){
  const a=fitting(k,gun),m=a.m
  a.wear(kitFor(k,1,1,1),gender)
  const joint=n=>a.root.getObjectByName(n)
  const world=(n,p=new Vector3())=>p.applyMatrix4(joint(n).matrixWorld)
  Object.assign(m,neutral,{root:a.root,phase:k*1.343,poseNear:true})
  for(const ground of [()=>0,(x,z)=>.095*x-.063*z]){
   m.footGround=ground
   const locks={},xs=[],chest=[],head=[]
   for(let i=0;i<160;i++){
    a.model.pose(m,i*.1)
    a.root.updateMatrixWorld(true)
    xs.push(joint('hips').position.x)
    chest.push(joint('torso').position.y)
    head.push(world('mask').y)
    for(const s of [-1,1]){
     const ankle=world('ankle'+s)
     locks[s]??=ankle
     assert.ok(ankle.distanceTo(locks[s])<1e-6)
     const boot=joint('knee'+s).children.find(o=>o.isMesh&&!o.name)
     let gap=Infinity
     const p=boot.geometry.attributes.position
     for(let j=0;j<p.count;j++){
      v.fromBufferAttribute(p,j).applyMatrix4(boot.matrixWorld)
      gap=Math.min(gap,v.y-ground(v.x,v.z))
     }
     assert.ok(Math.abs(gap)<1e-5,'sole error '+gap)
     const wrist=world('hand'+s,new Vector3(...joint('hand'+s).userData.wrist))
     assert.ok(world('fore'+s,new Vector3(0,-.286,0)).distanceTo(wrist)<1e-6)
    }
   }
   assert.ok(range(xs)>.075&&range(xs)<.105)
   assert.ok(range(chest)>.009&&range(chest)<.014)
   assert.ok(range(head)<.038)
  }
  a.dispose()
 }
})
test('Rigid idle tracks close height and limits sideways boot drift',()=>{
 const a=fitting(7,'stk47'),m=a.m
 a.wear(kitFor(7,1,1,1),0)
 Object.assign(m,neutral,{root:a.root,footGround:()=>0})
 const hip=a.root.getObjectByName('hips'),foot=a.root.getObjectByName('ankle1'),track=[]
 for(let i=0;i<80;i++){
  m.poseNear=true
  a.model.pose(m,i*.2)
  const height=hip.position.y
  m.poseNear=false
  a.model.pose(m,i*.2)
  track.push(foot.getWorldPosition(new Vector3()).x)
  assert.ok(Math.abs(height-hip.position.y)<.013)
 }
 assert.ok(range(track)<.004)
 a.dispose()
})
