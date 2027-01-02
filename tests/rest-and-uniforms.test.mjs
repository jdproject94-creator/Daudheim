import assert from 'node:assert/strict'
import test from 'node:test'
import {Group,Vector3,Box3} from '../dist/lib/three.module.min.js'
import {barracks} from '../dist/barracks.js'
import {kitFor,layers,uniformParts} from '../dist/wardrobe.js'
import {patrolModel} from '../dist/patrol.js'

test('all eight heels stay planted on the mattress throughout independent breathing cycles',()=>{
 const root=new Group(),noop=()=>{},beds=[]
 const update=barracks({root,x:0,z:0,facing:0,front:0,world:(...a)=>new Vector3(...a),
  local:(x,z,rot,fn)=>fn(),wall:noop,box:(x,y,z,w,h,d)=>{if(w===2.008)beds.push([y+h/2,w,d])},
  rect:noop,flat:noop,pipe:noop,halo:noop,lights:[],canvas:()=>null})
 const crew=root.getObjectsByProperty('name','Field Operative • asleep')
 assert.equal(crew.length,4)
 const poses=new Set(),rest=crew.map(o=>o.getObjectByName("Base").geometry.attributes.position.clone())
 for(const member of crew){
  const [height,width,depth]=beds.find(([h])=>Math.abs(h-member.position.y)<1e-6)
  assert.deepEqual(member.userData.kit,{k:3,body:null,helmet:null,pack:null})
  const body=member.getObjectByName('Base'),g=body.geometry,v=g.attributes.position,foot=g.userData.heel
  // Sample the mapped faces in place, independent of the atlas dimensions.
  const color=quad=>{
   const {data,width,height}=body.material.map.image,uv=g.attributes.uv
   const abc=g.index.array.slice(quad*6,quad*6+3)
   const x=Math.floor(abc.reduce((sum,i)=>sum+uv.getX(i),0)*width/3)
   const y=Math.floor(abc.reduce((sum,i)=>sum+uv.getY(i),0)*height/3)
   const j=(y*width+x)*4
   assert.equal(data[j+3],255)
   return data.slice(j,j+3)
  }
  // Muted linen at chest, sleeve and shorts. Forearm remains exposed.
  for(const [r,g,b] of [color(96),color(334),color(183)])assert.ok(g>=r&&r>b&&g<112)
  const [r,green,b]=color(359)
  assert.ok(r>green&&green>b)
  assert.equal(foot.length,2)
  const original=rest[crew.indexOf(member)],world=j=>new Vector3().fromBufferAttribute(v,j).applyMatrix4(body.matrixWorld)
  let motion=0
  for(let n=0;n<32;n++){
   update(.25*n)
   root.updateMatrixWorld(true)
   for(const ids of foot){
    assert.ok(ids.length>20)
    const sole=ids.map(world)
    assert.ok(Math.abs(Math.min(...sole.map(p=>p.y))-height)<1e-6)
    for(const j of ids)assert.equal(original.getZ(j),v.getZ(j))
   }
   for(let j=0;j<v.count;j++)motion=Math.max(motion,Math.abs(v.getZ(j)-original.getZ(j)))
  }
  assert.ok(motion>.003&&motion<.0061)
  const box=new Box3().setFromObject(body,true)
  assert.ok(box.max.x<=width/2&&box.min.x>=-width/2)
  assert.ok(box.max.z<=depth/2&&box.min.z>=-depth/2,JSON.stringify(box))
  const head=new Box3().setFromObject(member.getObjectByName('Visage'),true)
  assert.ok(Math.abs(head.min.y-height-.095)<1e-5)
  poses.add(foot.map(ids=>v.getY(ids[0]).toFixed(2)).join('/'))
 }
 assert.equal(poses.size,4)
 update(1,{x:55,z:35});assert.ok(crew.every(o=>!o.visible))
 update(2,{x:1,z:1});assert.ok(crew.every(o=>o.visible))
})

// The expedition jacket carries two sleeve-bound patches instead of bands.
const banded=({k,body})=>![3,4,5,7,10].includes(k)&&body!=='shirt'
function checkPatch(arm,s){
 const patch=arm.getObjectByName('Institute sleeve '+s)
 assert.equal(patch.userData.patch,5)
 assert.equal(patch.userData.joint,'arm'+s)
 assert.equal(patch.parent,arm)
 assert.ok(patch.geometry.userData.sleeveBinding.length)
 assert.ok(patch.geometry.attributes.position.array.every(Number.isFinite))
}
test('Field cuts use shield pockets and issued sleeve insignia match each faction',()=>{
 for(let k=0;k<=10;k++)for(let n=1;n<=3;n++){
  const kit=kitFor(k,n,n,n),clothes=layers(kit)
  const bands=clothes.children.filter(o=>o.userData.armband!==undefined)
  const scrim=clothes.children.filter(o=>o.name.startsWith('Ghillie'))
  assert.equal(scrim.length,0)
  if(k===3){
   assert.ok(!clothes.children.some(o=>o.userData.joint?.startsWith('arm')))
   const {arms}=uniformParts({name:'Fit',team:k,sample:true},kit)
   for(const s of [-1,1])assert.ok(arms[s].children.some(o=>o.geometry?.userData.shield))
  }
  if(k!==3&&k!==4)assert.ok(clothes.children.every(o=>o.userData.slot!=='mantle'))
  if(k===5){
   assert.equal(clothes.children.filter(o=>o.userData.patch===5).length,2)
   for(const gender of [0,1]){
    const {arms}=uniformParts({name:'Fit',team:k,sample:true,gender},kit)
    for(const s of [-1,1])checkPatch(arms[s],s)
   }
  }
  if(!banded(kit)){
   assert.equal(bands.length,0)
   if(k===4)assert.equal(clothes.children.filter(o=>o.name==='Mantle').length,n===1?0:4)
   continue
  }
  assert.equal(bands.length,2)
  for(const gender of [0,1]){
   const row={name:'Fit',sample:true,team:k,gender}
   const {arms}=uniformParts(row,kit)
   for(const s of [-1,1])assert.ok(arms[s].children.some(o=>o.userData.armband===k))
  }
 }
})
test('both rigs keep cuffs attached through stride, full aim, crouch and kit changes',()=>{
 const model=patrolModel(3)
 try{
  for(const gender of [0,1])for(let k=0;k<=10;k++)for(let cut=1;cut<=3;cut++){
   const kit=kitFor(k,cut,cut,cut)
   model.dress({name:'Fit',gender,team:k,sample:true},kit)
   for(const [walk,duck,ready] of [[1,0,0],[.6,1,1],[0,0,1]]){
    model.pose({phase:.7,walk,duck,ready,stride:1.7,pitch:-.2,hit:0,recoil:0,poseNear:true},.13)
    model.root.updateMatrixWorld(true)
    let seen=0,patches=0
    model.root.traverseVisible(o=>{
     if(o.userData.patch===5)patches++
     if(o.userData.armband===undefined)return
     seen++
     assert.equal(o.userData.armband,k)
     assert.equal(o.parent.name,o.userData.joint)
     assert.ok(o.matrixWorld.elements.every(Number.isFinite))
     assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    })
    assert.equal(seen,banded(kit)?2:0)
    assert.equal(patches,k===5?2:0)
    for(const s of [-1,1]){
     const get=name=>model.root.getObjectByName(name+s)
     if(k===5)checkPatch(get('arm'),s)
     const hand=get('hand'),pivot=get('cuffPivot')
     const wrist=new Vector3().fromArray(hand.userData.wrist).applyMatrix4(hand.matrixWorld)
     const gap=wrist.distanceTo(pivot.getWorldPosition(new Vector3()))
     assert.ok(gap<1e-5,JSON.stringify({gender,k,cut,walk,duck,ready,s,gap}))
    }
   }
  }
 }finally{model.dispose()}
})
