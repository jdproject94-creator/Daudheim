import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {FieldScene,fixedBranch} from '../dist/field-scene.js'
import {prepareBatches,drawBatches} from '../dist/patrol-batches.js'

test('rigid scenery skips repeat visits and follows moving parents and new children',()=>{
 const scene=new FieldScene(),root=new T.Group(),a=new T.Group(),other=new T.Group()
 a.position.x=2;root.add(a);scene.add(root,other)
 let visits=0
 const update=a.updateMatrixWorld
 a.updateMatrixWorld=function(force){visits++;update.call(this,force)}
 fixedBranch(root)
 scene.updateMatrixWorld();scene.updateMatrixWorld()
 assert.equal(visits,1)
 root.visible=false;other.position.z=17;other.add(root);scene.updateMatrixWorld()
 root.visible=true;scene.updateMatrixWorld()
 assert.equal(a.matrixWorld.elements[14],17)
 const b=new T.Group();b.position.y=8;root.add(b);scene.updateMatrixWorld()
 assert.equal(b.matrixWorld.elements[13],8)
 root.remove(a);scene.updateMatrixWorld(true)
 assert.equal(b.matrixWorld.elements[14],17)
})

test('batched rigid palettes match Three through motion, texture padding and visibility changes',()=>{
 const scene=new FieldScene(),root=new T.Group(),arm=new T.Group(),material=new T.MeshLambertMaterial({flatShading:true})
 scene.add(root);root.add(arm)
 for(let i=0;i<5;i++){
  const part=new T.Mesh(new T.BoxGeometry(),material)
  part.castShadow=part.receiveShadow=true
  part.position.x=.13*i;arm.add(part)
 }
 const [group]=prepareBatches(root)
 const skin=group.mesh.skeleton
 const reference=new T.Skeleton(skin.bones,skin.boneInverses)
 const draw=drawBatches(scene,[],null,[root])
 for(let i=0;i<25;i++){
  if(i===8){skin.computeBoneTexture();reference.computeBoneTexture()}
  root.position.x=i*.2;arm.rotation.y=i*.13;arm.visible=i!==10
  draw.begin();scene.updateMatrixWorld()
  assert.equal(group.mesh.visible,arm.visible)
  skin.update();reference.update()
  assert.deepEqual(skin.boneMatrices,reference.boneMatrices)
  draw.end()
 }
 scene.add(arm);draw.begin()
 assert.equal(group.mesh.visible,false)
 draw.end()
})
