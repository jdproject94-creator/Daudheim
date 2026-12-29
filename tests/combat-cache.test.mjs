import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from '../dist/lib/three.module.min.js'
import {warmRaiders,takeRaider,returnRaider} from '../dist/patrol-warmup.js'
import {captureFall,animateFall,recycleFall} from '../dist/ragdoll.js'
import {ground,groundCeiling} from '../dist/terrain.js'
import {hostileTeams,callsigns,banners,roles} from '../dist/allegiances.js'
import {issueFor} from '../dist/field-issue.js'
import {patrolModel} from '../dist/patrol.js'
import {collision} from '../dist/movement.js'
import {assetStage} from '../dist/asset-stage.js'

function deploy(model,team,name){
 const info={name,role:roles[team],faction:banners[team],hostile:true}
 const actor={root:model.root,model,team,info,rifle:issueFor(0,team),home:{raid:true},poseNear:true,
  x:0,z:0,facing:0,phase:1.3,stride:.62,ready:.9,pitch:.17,walk:.8,hit:0,duck:.25,death:0,recoil:.13,footGround:()=>0}
 model.pose(actor,.87)
 actor.root.updateMatrixWorld(true)
 return actor
}
function geometry(model){
 const out=[]
 model.root.traverse(o=>{
  if(o.isMesh)out.push([o.name,o.visible,...o.matrixWorld.elements,o.geometry.attributes.position.count])
 })
 return out
}

test('all raid outfits survive loading, reuse, conflicting names and handoff to a fall',async()=>{
 const parent=new Group(),stage=assetStage({})
 let skins=0
 for(const team of hostileTeams){
  await warmRaiders(team,root=>{
   if(root.isSkinnedMesh){skins++;assert.ok(root.skeleton.bones.length);assert.equal(root.children.length,0)}
   stage.collect(root)
  })
  for(const name of callsigns[team]){
   const m=takeRaider(team,name)
   assert.ok(m)
   assert.ok(!takeRaider(team,name))
   assert.ok(!m.root.parent)
   const fresh=patrolModel(team),control=deploy(fresh,team,name)
   const actor=deploy(m,team,name)
   assert.deepEqual(actor.info,control.info)
   assert.deepEqual(m.head.userData.appearance,fresh.head.userData.appearance)
   assert.deepEqual(m.head.userData.kit,fresh.head.userData.kit)
   assert.deepEqual(geometry(m),geometry(fresh))
   m.cargo.visible=true
   parent.add(m.root)
   assert.ok(returnRaider(m))
   assert.equal(parent.children.length,0)
   assert.ok(takeRaider(team,name)===m)
   assert.equal(m.cargo.visible,false)
   deploy(m,team,name)
   assert.deepEqual(geometry(m),geometry(fresh))
   returnRaider(m);fresh.dispose()
  }
 }
 assert.ok(skins>=2)
})
test('a recycled skeleton clears the previous head, skin, water offset and search location',()=>{
 let previous
 for(const team of [0,2,1,7]){
  const name=callsigns[team][0],model=patrolModel(team),actor=deploy(model,team,name)
  const drop={name,human:true,team,x:team,z:5,facing:0}
  assert.ok(captureFall(drop,actor))
  const {mesh,advance}=animateFall(drop,{indoors:()=>false},null,null,true)
  if(previous)assert.ok(previous===mesh)
  assert.equal(mesh.getObjectByName('mask').userData.printName,name)
  assert.equal(mesh.boundingSphere.center.x,team)
  assert.equal(mesh.position.y,0)
  advance(3)
  assert.ok(!drop.motion)
  mesh.position.y=.2
  recycleFall(mesh);previous=mesh;model.dispose()
 }
})
test('a moving gate invalidates every affected path cache including inactive centres',()=>{
 let slide
 const panel={x:0,z:0,w:.45,d:6,y:0,h:2.5,bindSlide(fn){slide=fn;slide(0,3)}}
 const phys=collision([panel])
 const destinations=[{x:6,z:0},{x:5,z:1},{x:-6,z:0},{x:-5,z:-1}]
 const route=p=>phys.route({x:-p.x,z:0},p)
 const shut=destinations.map(route)
 for(let i=0;i<4;i++)assert.deepEqual(destinations.map(route),shut)
 slide(2.4,1)
 for(const p of destinations)assert.equal(route(p),p)
 slide(0,3)
 assert.deepEqual(destinations.map(route),shut)
 // Keep the direct line blocked while changing the preferred end of the wall.
 slide(1,3.5)
 const reference=collision([{x:0,z:1,w:.45,d:3.5,y:0,h:2.5}])
 for(const p of destinations)assert.deepEqual(route(p),reference.route({x:-p.x,z:0},p))
})
test('the conservative terrain bound covers slopes, steps and the edges of the map',()=>{
 for(let i=0;i<1500;i++){
  const x=i<100?0:1700*Math.sin(i*1.5),z=i<100?-30-i:1700*Math.cos(i*.77),r=i%17*.2
  const upper=groundCeiling(x,z,r)
  for(let a=-1;a<=1;a+=.25)for(let b=-1;b<=1;b+=.25)assert.ok(ground(x+a*r,z+b*r)<=upper)
 }
})

test('prepared raid gear beyond the shell reserve matches a cold build at impact',async()=>{
 const cold=await import('../dist/ragdoll.js?cold')
 const warm=await import('../dist/ragdoll.js?prepared')
 const draws=new Set()
 for(const team of hostileTeams)for(const name of callsigns[team]){
  const model=patrolModel(team),actor=deploy(model,team,name)
  model.pose({...actor,poseNear:false,pitch:0,walk:0,ready:0,duck:0},0)
  await warm.stageFall(model,team,name,actor.rifle,o=>{if(o.isSkinnedMesh)draws.add(o.geometry)})
  model.pose(actor,1.52)
  const d={human:true,name,team,x:0,z:0,facing:0}
  const other={...d}
  assert.ok(cold.captureFall(d,actor))
  assert.ok(warm.captureFall(other,actor))
  assert.deepEqual(d,other)
  for(const headshot of [false,true]){
   const a=structuredClone({...d,headshot}),b=structuredClone(a)
   const source=cold.animateFall(a,{}),candidate=warm.animateFall(b,{})
   const x=source.mesh.geometry,y=candidate.mesh.geometry
   assert.ok(draws.has(y),name)
   assert.deepEqual(y.groups,x.groups)
   assert.deepEqual(y.index.array,x.index.array)
   for(const key in x.attributes)assert.deepEqual(y.attributes[key].array,x.attributes[key].array,name+' '+key)
   for(const age of [.2,.8,2.6]){
    source.advance(age);candidate.advance(age)
    assert.deepEqual(b,a)
   }
   source.mesh.skeleton.dispose();candidate.mesh.skeleton.dispose()
  }
  model.dispose()
 }
 assert.ok(draws.size>18)
})
