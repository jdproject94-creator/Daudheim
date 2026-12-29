import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {FieldScene} from '../dist/field-scene.js'
import {drawBatches,prepareBatches,releaseBatches} from '../dist/patrol-batches.js'
import {patrolModel} from '../dist/patrol.js'
import {issueFor} from '../dist/field-issue.js'
import {groupOpaque} from '../dist/ragdoll.js'
import {batchHalos} from '../dist/scenery.js'

function shade(root){
 root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
}
function rig(team){
 const scene=new FieldScene(),root=new T.Group(),rifle=issueFor(0,team)
 const model=patrolModel(team,rifle)
 root.add(model.root);root.position.set(27,.6,-48);scene.add(root)
 const actor={root,human:true,model,team,rifle,x:27,z:-48,active:true,poseNear:true,phase:.3,
  walk:.6,death:0,ready:.85,pitch:.06,facing:.49,hit:0,recoil:.4,duck:.2,stride:.8,footGround:()=>0}
 model.pose(actor,0)
 shade(root)
 return {scene,root,actor,model,draw:drawBatches(scene,[actor],shade)}
}

test('Rigid skins reproduce the live equipped vertices through LOD, crouching and reloads for every team',()=>{
 const v=new T.Vector3(),p=new T.Vector3()
 for(let team=0;team<8;team++){
  const {scene,root,actor,model,draw}=rig(team)
  const groups=prepareBatches(model.root,shade)
  for(let i=0;i<6;i++){
   actor.poseNear=i!==2
   actor.duck=i/6;actor.reloadProgress=i/6;actor.stride+=.35
   root.rotation.y+=.59;root.position.z+=.4
   model.pose(actor,i/4)
   draw.begin();scene.updateMatrixWorld()
   let merged=0
   for(const {parts,mesh,position} of groups){
    if(!mesh.visible||!mesh.parent)continue
    merged+=parts.length
    assert.equal(mesh.parent.parent,scene)
    let count=0
    for(const {first,node} of parts){
     assert.equal(node.layers.mask,0)
     count+=node.geometry.index.count
     const a=node.geometry.attributes.position
     for(let k=0;k<a.count;k++){
      v.fromBufferAttribute(a,k).applyMatrix4(node.matrixWorld)
      p.fromBufferAttribute(position,first+k)
      mesh.applyBoneTransform(first+k,p)
      assert.ok(v.distanceTo(p)<1e-6)
     }
    }
    assert.equal(mesh.geometry.index.count,count)
   }
   assert.ok(merged>=2,'team '+team+' pose '+i)
   draw.end()
   assert.deepEqual(scene.children,[root])
   for(const {parts} of groups)for(const {node} of parts)assert.equal(node.layers.mask,1)
  }
  model.dispose()
 }
})

test('Hidden pieces and changed layers fall back without mutating the rig, even on a failed render',()=>{
 const {actor,model,draw}=rig(2)
 const groups=prepareBatches(model.root,shade),{parts,mesh}=groups[0]
 const node=parts[0].node
 node.visible=false
 draw.begin();assert.equal(mesh.parent,null);draw.end()
 node.visible=true;node.layers.set(3)
 draw.begin();assert.equal(mesh.parent,null);draw.end()
 assert.equal(node.layers.mask,8)
 node.layers.set(0)
 actor.arrival=true;draw.begin();assert.equal(mesh.parent,null);draw.end()
 actor.arrival=false
 assert.throws(()=>{try{draw.begin();throw Error('test interruption')}finally{draw.end()}},/interruption/)
 assert.equal(node.layers.mask,1)
 assert.equal(mesh.parent.parent,null)
 assert.equal(mesh.visible,false)
 let disposed=false
 mesh.geometry.addEventListener('dispose',()=>disposed=true)
 releaseBatches(model.root)
 assert.ok(disposed)
 assert.notEqual(prepareBatches(model.root,shade),groups)
 model.dispose()
})

test('Opaque fall material consolidation keeps every triangle, face order within materials, and shared positions',()=>{
 const g=new T.BufferGeometry(),a=new T.MeshLambertMaterial(),b=new T.MeshLambertMaterial()
 const pos=new T.BufferAttribute(new Float32Array(12),3)
 g.setAttribute('position',pos)
 g.setIndex([0,1,2,1,2,3,3,0,1])
 g.addGroup(0,3,0);g.addGroup(3,3,1);g.addGroup(6,3,0)
 b.transparent=true;groupOpaque(g,[a,b]);assert.equal(g.groups.length,3)
 b.transparent=false;groupOpaque(g,[a,b])
 assert.equal(g.attributes.position,pos)
 assert.deepEqual([...g.index.array],[0,1,2,3,0,1,1,2,3])
 assert.deepEqual(g.groups,[{start:0,count:6,materialIndex:0},{start:6,count:3,materialIndex:1}])
})

test('Lamp instances keep position, scale, linear colour and alpha, with separate culling for each district',()=>{
 const root=new T.Group(),sprites=[],beacon=new T.Sprite(),map=new T.Texture()
 root.add(beacon)
 for(let i=0;i<4;i++){
  const s=new T.Sprite(new T.SpriteMaterial({map,color:i%2?0xff8232:0x293447,opacity:.3+.05*i}))
  s.position.set(1+i,2,i<2?3:63);s.scale.setScalar(2+.15*i)
  root.add(s);sprites.push(s)
 }
 batchHalos(root,sprites)
 assert.equal(root.children.length,3)
 assert.equal(beacon.parent,root)
 const matrix=new T.Matrix4(),c=new T.Color()
 let index=0
 for(const o of root.children.filter(o=>o.isInstancedMesh)){
  assert.equal(o.count,2)
  for(let i=0;i<o.count;i++){
   const s=sprites[index++]
   o.getMatrixAt(i,matrix);o.getColorAt(i,c)
   assert.deepEqual(matrix.elements,s.matrix.elements.map(Math.fround))
   assert.deepEqual(c.toArray(),s.material.color.toArray().map(Math.fround))
   assert.equal(o.geometry.attributes.strength.getX(i),Math.fround(s.material.opacity))
  }
 }
 assert.equal(index,4)
})
