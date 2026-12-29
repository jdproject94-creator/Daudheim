import test from 'node:test'
import assert from 'node:assert/strict'
import {patrolModel} from '../dist/patrol.js'
import {redDeer} from '../dist/red-deer.js'
import {makeBeast} from '../dist/actors.js'
import {monsterRig} from '../dist/monsterrigs.js'
import {makeHollow} from '../dist/hollow.js'
import {animateFall,captureFall} from '../dist/ragdoll.js'
import {ground} from '../dist/terrain.js'
import {Vector3} from '../dist/lib/three.module.min.js'

const land={indoors:()=>false}
const cases=[
 ...Array.from({length:9},(_,team)=>({type:'patrol',human:true,team})),
 {type:'patrol',human:true,team:3,seat:true,rifle:'stk47',optic:'holo1'},
 {type:'shambler',barrow:1},{type:'shambler',barrow:2},
 ...['hollow','dog','boar','deer','brute','pike','behemoth','lurker','static'].map(type=>({type}))
]
for(const spec of cases)test('physical handoff • '+(spec.rifle||spec.type)+' '+(spec.team??spec.barrow??''),()=>{
 const {type,human,team,seat,rifle,barrow}=spec
 const model=human?patrolModel(team,rifle):type==='hollow'?makeHollow(23):type==='deer'?redDeer():
  ['dog','boar'].includes(type)?makeBeast(type):monsterRig(type,barrow)
 const m={...spec,root:model.root,info:seat?{name:'Greta'}:null,index:0,ready:.7,phase:.4,
  recoil:.3,walk:seat?0:1,rest:seat?1:0,duck:.15,pitch:.1,hit:0,stride:.7,facing:.2,attack:.48,rush:0,poseNear:true}
 m.root.position.y=ground(0,0)
 model.pose(m,.23)
 const d={...spec,x:0,z:0,facing:0}
 assert.ok(captureFall(d,m))
 const {mesh,advance}=animateFall(d,land),get=name=>mesh.getObjectByName(name)
 const bones=mesh.skeleton.bones
 const scales=bones.map(b=>b.scale.clone())
 const segments=[]
 for(const s of [-1,1])for(const [name,other] of [
  ['arm'+s,'fore'+s],['thigh'+s,'knee'+s],['knee'+s,'foot'+s],
  ...[-1,1].flatMap(f=>[['leg'+s+'/'+f,'knee'+s+'/'+f],['knee'+s+'/'+f,'hoof'+s+'/'+f]])
 ]){
  const a=get(name),b=get(other)
  if(a&&b)segments.push([a,b,a.position.distanceTo(b.position)])
 }
 assert.ok(type==='pike'||segments.length>=4)
 const uv=mesh.geometry.attributes.uv.array.slice()
 const v=new Vector3()
 for(const t of [1/60,.3,.7,1.3,3]){
  advance(t)
  mesh.updateMatrixWorld(true);mesh.skeleton.update()
  for(const [i,b] of bones.entries()){
   assert.ok(b.scale.equals(scales[i]))
   assert.ok(Math.abs(1-b.quaternion.length())<.0001)
  }
  for(const [a,b,len] of segments)assert.ok(Math.abs(a.position.distanceTo(b.position)-len)<1e-5)
  if(human)for(const s of [-1,1]){
   const tip=(key,coord)=>new Vector3(...m.root.getObjectByName(key).userData[coord]).applyMatrix4(get(key).matrixWorld)
   assert.ok(tip('fore'+s,'to').distanceTo(tip('hand'+s,'wrist'))<.00001)
  }
  for(let j=0;j<mesh.geometry.attributes.position.count;j++){
   mesh.getVertexPosition(j,v)
   assert.ok(Number.isFinite(v.lengthSq())&&v.y>=ground(v.x,v.z)-.001)
  }
 }
 assert.deepEqual(mesh.geometry.attributes.uv.array,uv)
 assert.ok(d.pose.every(Number.isFinite))
 assert.equal(d.motion,undefined)
 const saved=animateFall(structuredClone(d),land)
 assert.ok(saved.mesh.geometry===mesh.geometry)
 if(seat){
  assert.equal(d.optic,'holo1')
  assert.ok(mesh.material.some(m=>m.name==='StK-47'))
  assert.equal(saved.mesh.getObjectByName('Visage').parent.name,'mask')
  assert.equal(saved.mesh.getObjectByName('mask').userData.appearance.face,d.face.face)
 }
 model.dispose?.()
})
