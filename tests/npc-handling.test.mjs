import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Box3} from '../dist/lib/three.module.min.js'
import {fitting} from '../dist/m01-motion.mjs'
import {kitFor} from '../dist/wardrobe.js'
import {noteNpcShot} from '../dist/npc-aim.js'
import {poseState,endVolley} from '../dist/patrol-motion.js'
import {guns} from '../dist/arsenal.js'

const v=new Vector3()
function rig(team,gender,rifle){
 const a=fitting(team,rifle),m=a.m
 a.wear(kitFor(team,1,1,1),gender)
 const joint=n=>a.root.getObjectByName(n)
 Object.assign(m,{poseNear:true,ready:1,walk:0,stride:0,hit:0,phase:.25,duck:0,pitch:0,recoil:0,
  footGround:()=>0,x:0,z:0,facing:0,root:a.root})
 function pose(t,u=0){
  m.reloadProgress=u
  a.model.pose(m,t);a.root.updateMatrixWorld(true)
  return joint('hips').position.clone()
 }
 return {...a,joint,sample:pose}
}
test('The lead boot and rear boot move in turn and remain planted through fire, reload and recovery',()=>{
 for(const rifle of ['stk47','val','pm'])for(const gender of [0,1]){
  const a=rig(3,gender,rifle),{m,joint,sample}=a
  try{
   const feet=[1,-1].map(s=>joint('ankle'+s))
   const location=()=>feet.map(o=>o.getWorldPosition(new Vector3()))
   const high=[0,0]
   for(let i=0;i<=80;i++){
    m.ready=i/80;sample(i/80)
    const lift=location().map((v,k)=>v.y-feet[k].userData.sole)
    assert.ok(Math.abs(Math.min(...lift))<1e-5)
    for(let k=0;k<2;k++)high[k]=Math.max(high[k],lift[k])
   }
   const anchor=location()
   assert.ok(high[0]>.04&&high[1]>.025)
   assert.ok(anchor[0].z-anchor[1].z>.25&&anchor[0].x-anchor[1].x>.35)
   const baseline=sample(1.1)
   noteNpcShot(m,1)
   const catchShot=sample(1.1)
   assert.ok(baseline.y-catchShot.y>.004&&baseline.z-catchShot.z>.006)
   noteNpcShot(m,1+guns[rifle].delay)
   for(let i=0;i<=90;i++){
    m.poseNear=i%4!==1
    const hip=sample(1.25+guns[rifle].reload*i/90,i/90)
    if(i===36)assert.ok(hip.z<baseline.z-.015)
    location().forEach((v,j)=>assert.ok(v.distanceTo(anchor[j])<1e-6))
    if(i%8===1)for(const side of [-1,1]){
     const boot=joint('knee'+side).children.find(o=>o.isMesh&&!o.name)
     assert.ok(Math.abs(bounds(boot).min.y)<1e-5)
    }
    for(const s of [1,-1]){
     const hand=joint('hand'+s)
     const wrist=v.fromArray(hand.userData.wrist).applyMatrix4(hand.matrixWorld)
     assert.ok(wrist.distanceTo(joint('cuffPivot'+s).getWorldPosition(new Vector3()))<1e-6)
    }
   }
  }finally{a.dispose()}
 }
})
test('A live empty exchange survives a hit and a longer cooldown cannot rewind the motion',()=>{
 const m={hp:50,x:0,z:0,rifle:'stk47',record:{loaded:0},cool:0}
 const p={x:2,z:0}
 endVolley(m)
 m.cool=.19;poseState(m,p,()=>0)
 const before=m.reloadProgress
 assert.ok(before>.87)
 m.hit=1;m.cool=.33;poseState(m,p,()=>0)
 assert.equal(m.reloadProgress,before)
 m.cool=.1;poseState(m,p,()=>0);assert.ok(m.reloadProgress>before)
 m.cool=0;poseState(m,p,()=>0);assert.equal(m.reloadProgress,0)
})
function bounds(node){
 const b=new Box3()
 node.traverseVisible(o=>{
  if(!o.isMesh)return
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i++)b.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld))
 })
 return b
}
test('KBP-9 overhand pull clears the Wolfshead mask on both rigs at full height and on one knee',()=>{
 for(const gender of [0,1]){
  const a=rig(7,gender,'pm')
  try{
   for(const duck of [0,1])for(let frame=74;frame<=91;frame++){
    a.m.duck=duck;a.sample(frame*.0234,frame/100)
    const mask=bounds(a.joint('mask')),hand=bounds(a.joint('hand1'))
    assert.ok(hand.min.z>mask.max.z+.008)
   }
  }finally{a.dispose()}
 }
})
test('Stair transfer follows surveyed courses even with an unrelated flat stride clock',()=>{
 const a=rig(3,0,'stk47')
 const {m,joint}=a
 try{
  delete m.root
  for(const clip of ['Stairs up','Stairs down']){
   a.pose(clip,.125)
   const hip=joint('hips').position.clone()
   const pitch=joint('torso').rotation.x
   m.stride+=.93
   a.model.pose(m,2.212+.29*Math.sin(Math.PI*.25))
   assert.ok(joint('hips').position.distanceTo(hip)<1e-6)
   assert.ok(Math.abs(hip.x)>.04)
   assert.ok(clip==='Stairs up'?pitch>.13:pitch<.1)
  }
 }finally{a.dispose()}
})
