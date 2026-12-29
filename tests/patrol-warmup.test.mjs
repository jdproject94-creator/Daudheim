import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from '../dist/lib/three.module.min.js'
import {patrolModel,patrolPost} from '../dist/patrol.js'
import {takePatrol,warmPatrols} from '../dist/patrol-warmup.js'
import {issueFor} from '../dist/field-issue.js'
import {banners,hostileTeams} from '../dist/allegiances.js'

function pose(model,team,near,rifle){
 const state={root:model.root,team,rifle,x:17,z:-19,facing:.3,phase:1.35,
  stride:1.5,walk:.4,ready:.6,pitch:.1,hit:0,duck:0,death:0,recoil:0,
  footGround:()=>0,poseNear:near}
 model.pose(state,1.13)
 model.root.updateMatrixWorld(true)
 const nodes=[]
 model.root.traverse(o=>nodes.push([o.name,o.visible,...o.matrixWorld.elements]))
 return nodes
}

test('Staged patrols cover every banner and reuse clean per-actor streams',async()=>{
 const staged=[],scene=new Group()
 await warmPatrols(async(team,group,camp)=>{
  assert.equal(team,staged.length)
  assert.equal(Boolean(camp),hostileTeams.includes(team))
  if(camp){
   const other=patrolPost(team)
   assert.notEqual(other,camp)
   const mesh=g=>g.getObjectByProperty('isMesh',true)
   assert.equal(mesh(camp).geometry,mesh(other).geometry)
  }
  staged.push(group.children.slice())
  if(team===3)assert.deepEqual(group.children.map(root=>{
   const {rifle,optic}=root.getObjectByName('weapon').userData
   return [rifle,optic]
  }),[['stk47',undefined],['val',undefined],['stk47','holo1']])
  scene.add(group)
  group.position.set(13,0,1)
  group.updateMatrixWorld(true)
  await Promise.resolve()
 })
 assert.equal(scene.children.length,0)
 assert.equal(staged.length,banners.length)
 for(const [team,actors] of staged.entries()){
  for(const [i,rifle] of (team===3?['stk47','val']:[issueFor(0,team)]).entries()){
   const model=takePatrol(team,rifle),other=takePatrol(team,rifle),fresh=patrolModel(team,rifle)
   assert.equal(model.root,actors[i])
   assert.equal(model.root.parent,null)
   assert.notEqual(other.head,model.head)
   for(const near of [false,true,false])
    assert.deepEqual(pose(model,team,near,rifle),pose(fresh,team,near,rifle))
   model.dispose();other.dispose();fresh.dispose()
  }
 }
})

test('Failed staging never leaks the incomplete actor into play',async()=>{
 const scene=new Group()
 let root
 await assert.rejects(warmPatrols(async(_,group)=>{
  root=group.children[0]
  scene.add(group)
  throw new Error('cancelled')
 }),/cancelled/)
 assert.equal(scene.children.length,0)
 const fallback=takePatrol(0)
 assert.notEqual(fallback.root,root)
 fallback.dispose()
})
