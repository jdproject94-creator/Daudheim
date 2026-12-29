import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {FieldScene} from '../dist/field-scene.js'
import {seatBatches,prepareBatches,releaseBatches} from '../dist/patrol-batches.js'
import {collision} from '../dist/movement.js'
import {aisle} from '../dist/homecoming.js'
import {tavern} from '../dist/tavern.js'
import {barkeep} from '../dist/barkeep.js'
import {courtyard} from '../dist/courtyard.js'
import {recognition} from '../dist/recognition.js'
import {patrons} from '../dist/guest-gait.js'

function room(t){
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new FieldScene(),seats=[],cam=new T.PerspectiveCamera()
 cam.position.set(12,1.65,21)
 const walls=[],bar=tavern(scene,walls,true,seats),emil=barkeep()
 scene.add(emil.root)
 const visitors=courtyard(scene,seats)
 visitors.reset({elapsed:0})
 const {staff}=recognition(scene,{},cam,[])
 const indoor=seatBatches(staff)
 t.after(()=>indoor.forEach(releaseBatches))
 return {scene,cam,bar,emil,visitors,staff,indoor,walls}
}

test('The Horn batches six indoor regulars and leaves Emil and the rotating courtyard party independent',t=>{
 const {bar,emil,visitors,staff,indoor}=room(t)
 assert.equal(indoor.length,6)
 assert.deepEqual(indoor.map(o=>o.userData.contact.name).sort(),[0,2,3,4,10,11].map(i=>patrons[i][0]).sort())
 assert.equal(visitors.walkers.length,3)
 const others=[emil.root,...visitors.walkers.map(m=>m.root)]
 for(const {root} of visitors.walkers){
  assert.equal(root.parent,bar.root)
  assert.ok(root.userData.contact.seated&&root.userData.contact.returning)
 }
 for(const root of others){
  assert.ok(staff.includes(root)&&!indoor.includes(root))
  root.traverse(o=>{if(o.isMesh)assert.ok(!o.isSkinnedMesh&&o.layers.isEnabled(0))})
 }
 const lengths=indoor.map(root=>root.children.length)
 assert.deepEqual(seatBatches(staff),indoor)
 assert.deepEqual(indoor.map(root=>root.children.length),lengths)
})

test('Seated skins follow every original vertex and stay inside the seat bound through a full drinking cycle',t=>{
 const {scene,cam,bar,indoor}=room(t)
 const source=new T.Vector3(),actual=new T.Vector3(),bound=new T.Sphere()
 const poses=new Map()
 // A rotated room also tests the inverse bind transform for nested seats.
 bar.root.position.set(2,.22,-1)
 bar.root.rotation.y=.17
 for(let age=0;age<=23;age+=.5){
  bar.update(age,cam)
  scene.updateMatrixWorld()
  for(const root of indoor){
   const groups=prepareBatches(root)
   assert.ok(groups.length>0&&root.visible)
   for(const {mesh,parts,position} of groups){
    assert.equal(mesh.parent,root)
    assert.ok(mesh.castShadow&&mesh.receiveShadow)
    assert.ok(mesh.boundingSphere.radius<=1.5)
    bound.copy(mesh.boundingSphere).applyMatrix4(mesh.matrixWorld)
    let indices=0
    for(const {node,first} of parts){
     assert.equal(node.layers.mask,0)
     indices+=node.geometry.index.count
     const a=node.geometry.attributes.position
     for(let i=0;i<a.count;i++){
      source.fromBufferAttribute(a,i).applyMatrix4(node.matrixWorld)
      actual.fromBufferAttribute(position,first+i)
      mesh.applyBoneTransform(first+i,actual).applyMatrix4(mesh.matrixWorld)
      assert.ok(actual.distanceToSquared(source)<1e-12)
      assert.ok(bound.containsPoint(actual))
     }
     if(!age)poses.set(node,node.matrixWorld.clone())
    }
    assert.equal(mesh.geometry.index.count,indices)
   }
  }
 }
 for(const root of indoor){
  const parts=prepareBatches(root).flatMap(group=>group.parts)
  assert.ok(parts.some(({node})=>!node.matrixWorld.equals(poses.get(node))))
 }
})

test('Releasing seat batches frees both GPU streams and restores all source layers for reuse',t=>{
 const {indoor}=room(t)
 for(const root of indoor){
  const groups=prepareBatches(root)
  let geometry=0,textures=0
  for(const {mesh} of groups){
   mesh.geometry.addEventListener('dispose',()=>geometry++)
   mesh.skeleton.computeBoneTexture()
   mesh.skeleton.boneTexture.addEventListener('dispose',()=>textures++)
  }
  releaseBatches(root)
  releaseBatches(root)
  assert.equal(geometry,groups.length)
  assert.equal(textures,groups.length)
  for(const {mesh,parts} of groups){
   assert.equal(mesh.parent,null)
   for(const {node} of parts)assert.equal(node.layers.mask,1)
  }
  seatBatches([root])
  assert.notEqual(prepareBatches(root),groups)
 }
})

test('All five bar stools block movement and the entrance, opening aisle and Emil remain accessible',t=>{
 const {walls}=room(t),space=collision(walls)
 for(let i=0;i<5;i++)assert.ok(space.blocked(10.734+i*1.39,19.13))
 const route=[[7.26,23],[9.74,23],[9.74,aisle.z],[aisle.x,aisle.z],[12.45,20.06]]
 for(let j=1;j<route.length;j++){
  const [x,z]=route[j-1],[a,b]=route[j]
  for(let i=0;i<=50;i++)assert.ok(!space.blocked(x+(a-x)*i/50,z+(b-z)*i/50))
 }
})
