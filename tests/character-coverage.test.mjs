import test from 'node:test'
import assert from 'node:assert/strict'
import {patrolModel} from '../dist/patrol.js'
import {posts} from '../dist/cast-issue.js'
import {issued,kitFor,profile,houses,sealed} from '../dist/wardrobe.js'
import {captureFall,animateFall,fallenLook} from '../dist/ragdoll.js'
import {ground} from '../dist/terrain.js'

function checkGear(actor,kit){
 const {head,root}=actor
 assert.deepEqual(root.userData.kit,kit)
 const hat=head.children.filter(o=>o.userData.slot==='helmet')
 assert.equal(hat.length,Number(!!kit.helmet))
 assert.equal(Boolean(head.getObjectByName('Visage')),!sealed(kit.helmet))
 assert.equal(root.getObjectsByProperty('name','Backpack').length,Number(!!kit.pack))
}
const gait={phase:.5,hit:0,walk:.92,stride:.78,duck:.58,pitch:.13,ready:.72,recoil:.21,poseNear:true}

test('The complete roster uses role-specific slots, including repeat names and relief crews',()=>{
 let count=0
 for(const [group,rows] of Object.entries(posts)){
  for(const [name,team,b,h,r] of rows){
   count++
   assert.deepEqual(issued({group,name,team}),kitFor(team,b,h,r),group+' '+name)
  }
 }
 assert.equal(count,648)
 const actor=patrolModel(3)
 try{
  for(const shift of [0,1,0]){
   const info={name:'Nils'},group=shift?'Relief pool':'Road crews'
   actor.pose({...gait,info,road:true,s:{shift}},.5)
   checkGear(actor,issued({name:info.name,team:3,group}))
  }
 }finally{actor.dispose()}
})

test('All three issued outfits on both rigs retain their slots and finite joint transforms',()=>{
 for(const [k,[name]] of houses.entries()){
  const actor=patrolModel(k<9?k:3)
  try{
   for(const gender of [0,1])for(let i=1;i<=3;i++){
    const row={name,gender,team:k,sample:true},kit=kitFor(k,i,i,i)
    actor.dress(row,kit)
    checkGear(actor,kit)
    for(const duck of [0,1]){
     actor.pose({...gait,duck},.4)
     actor.root.updateMatrixWorld(true)
     actor.root.traverseVisible(o=>{
      assert.ok(o.matrixWorld.elements.every(Number.isFinite),name+' '+o.name)
      if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
     })
    }
   }
  }finally{actor.dispose()}
 }
})

test('Physical falls keep the original face, pigments and headgear across reuse and save reload',()=>{
 for(const [team,name,covered] of [[3,'Ingo',true],[4,'Liesel',false],[7,'Swan',false]]){
  const actor=patrolModel(team)
  const row={name,team,gender:team===4?1:0,mustache:4,beard:5,toneIndex:4,sample:true}
  const kit=kitFor(team,2,covered?1:0,3)
  const p=profile(row)
  try{
   actor.dress(row,kit)
   actor.root.position.y=ground(0,0)
   actor.pose(gait,0)
   const d={human:true,x:0,z:0,team,facing:0,name}
   assert.ok(captureFall(d,actor))
   const saved=JSON.parse(JSON.stringify(d))
   actor.dress({name:'Alex',team,sample:true},kitFor(team,1,1,1))
   const look=fallenLook(saved)
   assert.deepEqual(look.kit,kit)
   const {mesh,advance}=animateFall(saved,{indoors:()=>false})
   advance(.25)
   const head=mesh.getObjectByName('mask')
   for(const key of ['gender','face','skin','eyes','hair','color','mustache','beard'])
    assert.equal(head.userData.appearance[key],p[key],key)
   assert.equal(!!head.getObjectByName('Visage'),!covered)
   assert.ok(mesh.skeleton.bones.every(b=>b.position.toArray().every(Number.isFinite)))
   mesh.skeleton.dispose()
  }finally{actor.dispose()}
 }
})
