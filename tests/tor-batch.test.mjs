import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {FieldScene} from '../dist/field-scene.js'
import {drawBatches,prepareBatches,releaseBatches} from '../dist/patrol-batches.js'
import {sentry} from '../dist/vesna-crew.js'
import {barkeep} from '../dist/barkeep.js'
import {hornPatron,regulars} from '../dist/horn-patrol.js'

function shade(root){
 root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
}

// Check what the camera can actually see, including fallback groups when
// the returning operative swaps a gripping hand for a walking glove.
function checkDraw(scene,draw,root,visible=true){
 const original=new Map(),shown=new Set()
 root.traverse(o=>original.set(o,[o.visible,o.layers.mask]))
 const p=new T.Vector3(),q=new T.Vector3()
 const groups=prepareBatches(root,shade)
 try{
  draw.begin()
  scene.updateMatrixWorld()
  scene.traverseVisible(o=>{if(o.layers.isEnabled(0))shown.add(o)})
  let draws=0
  for(const {mesh,parts,position} of groups){
   if(!shown.has(mesh)){
    for(const {node} of parts)assert.equal(node.layers.mask,original.get(node)[1])
    continue
   }
   draws++
   for(const {node,first,m} of parts){
    assert.equal(node.layers.mask,0)
    assert.equal(node.material,m)
    for(let o=node;o!==scene;o=o.parent)assert.ok(o?.visible)
    const src=node.geometry.attributes.position
    for(let i=0;i<src.count;i++){
     p.fromBufferAttribute(src,i).applyMatrix4(node.matrixWorld)
     q.fromBufferAttribute(position,first+i)
     mesh.applyBoneTransform(first+i,q).applyMatrix4(mesh.matrixWorld)
     assert.ok(p.distanceToSquared(q)<1e-12)
    }
   }
  }
  assert.equal(draws>0,visible)
 }finally{draw.end()}
 for(const [o,[wasVisible,mask]] of original){
  assert.equal(o.visible,wasVisible)
  assert.equal(o.layers.mask,mask)
 }
 scene.traverseVisible(o=>assert.ok(!o.isSkinnedMesh))
 return groups
}

test('Tor guards retain the direct rig through movement, shooting and offscreen frames',t=>{
 const scene=new FieldScene(),guard=sentry(1),{root}=guard
 t.after(guard.dispose)
 scene.add(root)
 shade(root)
 const draw=drawBatches(scene,[],shade,[root])
 for(let i=0;i<5;i++){
  root.visible=i!==2
  root.position.set(-7+i,.01,14)
  root.rotation.y=.45*i
  guard.animate(i*.25,.8,false,i*.7,{root,x:root.position.x,z:14,facing:root.rotation.y,
   ready:.8,duck:i*.16,recoil:i===1?1:0,footGround:()=>0})
  checkDraw(scene,draw,root,i!==2)
 }
})

test('Emil keeps the counter animations on his own rig',t=>{
 const scene=new FieldScene(),emil=barkeep(),{root}=emil
 t.after(()=>releaseBatches(root))
 scene.add(root)
 root.position.set(12.45,.06,17.45)
 shade(root)
 const draw=drawBatches(scene,[],shade,[root])
 for(const clip of Object.keys(emil.clips)){
  emil.pose(clip,1.27)
  checkDraw(scene,draw,root)
 }
})

test('Rotating courtyard operatives respect the room, rise and walk, then release the previous outfit',t=>{
 const scene=new FieldScene(),bar=new T.Group()
 scene.add(bar)
 const seat={x:4.2,z:19.3,angle:.18,bar}
 const actor=hornPatron(scene,0,seat),{root}=actor
 t.after(()=>releaseBatches(root))
 const draw=drawBatches(scene,[],shade,[root])
 let previous
 for(const profile of [regulars[0],regulars[3]]){
  let released=0
  if(previous)for(const {mesh} of previous)mesh.geometry.addEventListener('dispose',()=>released++)
  actor.dress(profile)
  if(previous)assert.equal(released,previous.length)
  shade(root)
  const m={root,x:seat.x,z:seat.z,facing:seat.angle,phase:1,walk:0,stride:0,duck:0,ready:0,active:false}
  root.position.set(m.x,0,m.z)
  root.rotation.y=m.facing
  actor.pose(m,1,2.5,1)
  assert.equal(root.parent,bar)
  const groups=checkDraw(scene,draw,root)
  assert.notEqual(groups,previous)
  previous=groups
  bar.visible=false
  checkDraw(scene,draw,root,false)
  actor.pose(m,.55,3,.4,.5)
  assert.equal(root.parent,scene)
  checkDraw(scene,draw,root)
  Object.assign(m,{x:seat.x+.6,z:seat.z+1,active:true,walk:.85,stride:1.3,facing:1.2})
  root.position.set(m.x,0,m.z)
  root.rotation.y=m.facing
  actor.pose(m,0,4,0)
  assert.equal(root.getObjectByName('Tankard grip').visible,false)
  checkDraw(scene,draw,root)
  bar.visible=true
 }
})
