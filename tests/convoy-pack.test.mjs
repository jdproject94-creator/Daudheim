import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../dist/lib/three.module.min.js'
import {patrolModel} from '../dist/patrol.js'
import {captureFall,fallenKey,fallenLook} from '../dist/ragdoll.js'

const gait={phase:.5,hit:0,walk:.92,stride:.78,duck:0,pitch:.13,ready:.72,recoil:.21,poseNear:true}
const unit=gender=>({...gait,info:{name:'Liesel',gender},road:true,s:{team:4,members:[{},{},{},{}],cargo:{ration:3,kit:1}}})

test('Trossman convoy gear follows the pack slot through pooling, rest and fall saves',t=>{
 const actor=patrolModel(4),m=unit(0),root=actor.root
 t.after(()=>actor.dispose())
 function check(index,load,extra={}){
  actor.pose({...m,index,...extra},.5)
  assert.equal(root.getObjectsByProperty('name','Backpack').length,Number(!!root.userData.kit.pack))
  assert.equal(!!root.getObjectByName('Grain sacks'),load==='Grain sacks')
  assert.equal(!!root.getObjectByName('Supply crate'),load==='Supply crate')
 }
 const keys=new Set()
 for(const [index,name] of [[2,'Grain sacks'],[3,'Supply crate']]){
  check(index,name)
  const kit=root.userData.kit
  const load=root.getObjectByName(name)
  assert.equal(load.parent.userData.slot,'pack')
  assert.equal(load.children.length,1)
  m.s.cargo.ration=0
  check(index,name)
  m.s.cargo.kit=0
  check(index,null)
  assert.equal(root.userData.kit.pack,'tross')
  m.s.cargo={}
  check(index,null)
  m.s.cargo={ration:3,kit:1}
  check(index,name)
  const d={human:true,x:0,z:0,team:4,facing:0,name:m.info.name}
  assert.ok(captureFall(d,actor))
  keys.add(fallenKey(d))
  const saved=fallenLook(JSON.parse(JSON.stringify(d)))
  assert.deepEqual(saved.kit,kit)
  check(index,null,{seat:{},rest:1})
  assert.equal(root.userData.kit.pack,null)
  actor.dress(saved.row,saved.kit)
  assert.equal(root.getObjectByName(name).children[0].geometry,load.children[0].geometry)
  check(index,name)
 }
 assert.equal(keys.size,2)
 for(const index of [0,1]){
  check(index,null)
  assert.equal(root.userData.kit.helmet,'tross')
  assert.equal(root.userData.kit.pack,null)
 }
 check(2,'Grain sacks')
 check(2,null,{guard:true})
 check(3,'Supply crate')
 check(0,null,{s:{team:4,members:[{},{}]}})
})

test('the load clears both arms, the head and the weapon throughout the patrol gait',t=>{
 const actor=patrolModel(4),root=actor.root
 t.after(()=>actor.dispose())
 const inverse=new Matrix4(),matrix=new Matrix4(),v=new Vector3()
 for(const gender of [0,1])for(const index of [2,3]){
  const m=unit(gender)
  for(const pose of [{walk:1,ready:0},{duck:.8,ready:1},{walk:0,ready:1,reloadProgress:.4}]){
   for(let i=0;i<8;i++){
    actor.pose({...m,...pose,index,stride:i*Math.PI/4},i*.13)
    root.updateMatrixWorld(true)
    const pack=root.getObjectByName('Backpack')
    inverse.copy(pack.matrixWorld).invert()
    const load=pack.children[1].children[0].geometry
    if(!load.boundingBox)load.computeBoundingBox()
    for(const part of ['arm-1','arm1','fore-1','fore1','hand1','hand-1','mask','weapon']){
     root.getObjectByName(part).traverseVisible(o=>{
      if(!o.isMesh)return
      matrix.multiplyMatrices(inverse,o.matrixWorld)
      const pos=o.geometry.attributes.position
      for(let j=0;j<pos.count;j++)
       if(load.boundingBox.containsPoint(v.fromBufferAttribute(pos,j).applyMatrix4(matrix)))assert.fail(part+' entered the load')
     })
    }
   }
  }
 }
})
