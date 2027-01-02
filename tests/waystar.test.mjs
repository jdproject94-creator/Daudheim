import test from 'node:test'
import assert from 'node:assert/strict'
import {patrolModel} from '../dist/patrol.js'
import {issued,profile,trossStyle} from '../dist/wardrobe.js'
import {trossFabric} from '../dist/tross-uniform.js'
import {waystar} from '../dist/waystar.js'
import {insignia,inkAt} from '../dist/allegiances.js'

test('Waystar keeps the two road cuts open beneath its four points',()=>{
 assert.equal(insignia[4],waystar)
 assert.ok(inkAt(4,50,40)&&inkAt(4,28,73)&&inkAt(4,72,73))
 assert.ok(!inkAt(4,43,73)&&!inkAt(4,57,73))
})

test('Three stable Trossmen issues survive pooled changes, rest and return',t=>{
 const actor=patrolModel(4),root=actor.root
 t.after(()=>actor.dispose())
 for(const gender of [0,1]){
  const choices=new Map()
  for(let j=0;j<300;j++){
   const row={team:4,gender,name:'Freight '+j,group:'Road crews',sample:true}
   const style=trossStyle(profile(row))
   assert.equal(trossStyle(profile({...row,group:'Watch'})),style)
   choices.set(style,row)
  }
  assert.deepEqual([...choices.keys()].sort(),[0,2,6])
  for(const style of [0,2,6,0]){
   const row=choices.get(style),kit=issued(row),mat=trossFabric(style)
   assert.equal(kit.body,'tross')
   for(const rest of [false,true,false]){
    actor.dress(row,rest?{...kit,helmet:null,pack:null}:kit)
    for(const part of ['Backpack','tross mask']){
     const piece=root.getObjectByName(part)
     if(rest)assert.ok(!piece)
     else assert.equal(piece.children[0].material.uuid,mat.uuid)
    }
    assert.equal(root.getObjectByName('torso').children.find(o=>o.isMesh).material.uuid,mat.uuid)
    if(!rest){
     let total=0
     root.traverseVisible(o=>{if(o.isMesh&&o.parent.name!=='weapon')total+=o.geometry.index.count/3})
     assert.ok(total<=3100,style+' / '+total)
    }
   }
  }
 }
})
