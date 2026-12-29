import {test} from 'node:test'
import assert from 'node:assert/strict'
import {patrolModel} from '../dist/patrol.js'
import {NearestFilter,MeshLambertMaterial} from '../dist/lib/three.module.min.js'
import {handShell,slateHand} from '../dist/civilian-hands.js'
import {clerkHand,poseDigits} from '../dist/clerk-hand.js'
import {batch} from '../dist/body-mesh.js'

// Count connected surfaces from the triangle indices, independent of how
// close different digits happen to be during a closed grip.
function islands(count,index){
 const root=Array.from({length:count},(_,i)=>i)
 function find(i){
  while(root[i]!==i)i=root[i]
  return i
 }
 for(let i=0;i<index.length;i+=3){
  const first=find(index[i])
  root[find(index[i+1])]=first
  root[find(index[i+2])]=first
 }
 return root.map((_,i)=>find(i))
}
function check(hand){
 const visible=hand.children.filter(o=>o.isMesh)
 assert.equal(visible.length,1)
 const {geometry:g,material:m}=visible[0]
 const {position,uv}=g.attributes,spans=g.userData.fingerSpans
 assert.equal(m.map.magFilter,NearestFilter)
 assert.ok(position.array.every(Number.isFinite))
 assert.equal(spans.length,16)
 assert.equal(spans[15],position.count)
 const panel=islands(position.count,g.index.array)
 assert.equal(new Set(panel).size,4,'palm, thumb, index and one lower panel')
 assert.equal(new Set(panel.slice(spans[6])).size,1)
 for(let i=spans[6];i<position.count;i++){
  assert.ok(uv.getX(i)>=32/256&&uv.getX(i)<64/256&&uv.getY(i)<32/256)
 }
}
test('All nine patrol variants retain a joined mitt during movement, release and return',()=>{
 for(let team=0;team<9;team++){
  const actor=patrolModel(team),hands=[-1,1].map(s=>actor.root.getObjectByName('hand'+s))
  try{
   for(const gender of [0,1])for(const rifle of team===3?['stk47','val','pm','stk47']:[undefined]){
    const info={name:'Patrol '+team,gender}
    for(const u of [0,.12,.36,.5,.74,.88,1,0]){
     actor.pose({info,rifle,phase:.3,walk:1,duck:u,ready:u,pitch:0,hit:0,death:0,
      recoil:0,stride:u*6,reloadProgress:u,poseNear:u!==1},u)
     for(const hand of hands)check(hand)
    }
   }
  }finally{actor.dispose()}
 }
})
test('Bare and clothed hands retain the same four surfaces for props and rest',()=>{
 for(const side of [-1,1]){
  const map=(x,y,z)=>[x*side,y,z]
  for(const pose of ['rest','cup','loose','slate']){
   const {vertices,faces}=pose==='slate'?slateHand(side,.132,.022):handShell(map,side<0,pose)
   assert.equal(new Set(islands(vertices.length,faces)).size,4)
   assert.ok(vertices.flat().every(Number.isFinite))
  }
 }
})
test('The processing clerk keeps pinch contacts and one moving lower panel on each hand',()=>{
 const mat=new MeshLambertMaterial({vertexColors:true}),kit=batch(mat)
 for(const s of [-1,1]){
  const palm=kit.part(kit.root,'hand'+s),rig={...clerkHand(kit,palm,s,0x45777e,mat),s}
  const cloth=palm.children.find(o=>o.isMesh).geometry
  assert.equal(new Set(islands(cloth.attributes.position.count,cloth.index.array)).size,1)
  const motion={t:0,a:0,keys:0,filing:0,offer:0,pinch:0,relax:0}
  poseDigits(rig,motion)
  const original=cloth.attributes.position.array.slice()
  poseDigits(rig,{...motion,t:.43,keys:1,offer:s>0?1:0})
  assert.ok(cloth.attributes.position.array.every(Number.isFinite))
  assert.notDeepEqual(cloth.attributes.position.array,original)
  poseDigits(rig,motion)
  assert.deepEqual(cloth.attributes.position.array,original)
  for(const finger of [rig.thumb,rig.fingers[0]])assert.ok(finger.base.children.some(o=>o.isMesh))
  for(const finger of rig.fingers.slice(1))assert.ok(!finger.base.children.some(o=>o.isMesh))
 }
})

test('A sidearm slide pull is identical after a full exchange or a direct seek',t=>{
 const actor=patrolModel(3,'pm'),hand=actor.root.getObjectByName('hand1')
 t.after(actor.dispose)
 function sample(u){
  actor.pose({phase:0,stride:0,walk:0,duck:0,hit:0,death:0,recoil:0,ready:1,
   pitch:0,poseNear:true,rifle:'pm',reloadProgress:u},1)
  return hand.children[0].geometry.attributes.position.array.slice()
 }
 const direct=sample(.73)
 for(let i=0;i<=128;i++)sample(i/128)
 assert.deepEqual(sample(.73),direct)
})
