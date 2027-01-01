import * as T from '../dist/lib/three.module.min.js'
import {Vector3,Raycaster} from '../dist/lib/three.module.min.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fitting} from '../dist/m01-motion.mjs'
import {uniformParts,kitFor} from '../dist/wardrobe.js'
import {catalog} from '../dist/m01-catalog.mjs'
import {mimirResident} from '../dist/mimir-suit.js'

test('Mimir slot combinations retain M01 faces and remove unissued parts',()=>{
 const a=fitting(5)
 for(const gender of [0,1])for(let bits=7;bits>=0;bits--){
  const kit=kitFor(5,bits&1,bits&2,bits&4)
  a.wear(kit,gender)
  const get=name=>a.root.getObjectByName(name)
  assert.ok(get('Visage'))
  assert.equal(!!get('Institute sleeve 1'),!!(bits&1))
  assert.equal(!!get('Clear visor'),!!(bits&2))
  assert.equal(!!get('Backpack'),!!(bits&4))
 }
 a.dispose()
})
test('M01 expedition fit across catalog faces and field poses',()=>{
 const a=fitting(5)
 for(const gender of [0,1])for(const face of catalog.face.keys()){
  a.wear(kitFor(5,1,1,1),gender,{face,hair:face+1})
  const visor=a.root.getObjectByName('Clear visor'),head=a.root.getObjectByName('Visage')
  assert.equal(head.geometry.userData.face,face)
  assert.equal(head.geometry.userData.gender,gender)
  assert.equal(visor.parent.parent,head.parent)
  assert.equal(visor.material.depthWrite,false)
  for(const clip of ['Idle','Walk','Run','Crouch','Search','Aim']){
   a.m.run=+(clip==='Run');a.m.runLength=2.02;a.m.runCarry=1
   for(const phase of [.13,.5,.81]){
    a.pose(a.m.run?'Walk':clip,phase)
    a.root.traverseVisible(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),clip+' '+o.name))
   }
  }
 }
 a.dispose()
})
test('Station reader outfit carries the same helmet and face',()=>{
 const resident=mimirResident()
 assert.ok(resident.getObjectByName('Visage'))
 assert.ok(resident.getObjectByName('Clear visor'))
})
test('Mimir backing spans the ribs on both builds without an open shell',()=>{
 const ray=new Raycaster(),origin=new Vector3(),front=new Vector3(0,0,1)
 for(const gender of [0,1])for(let slot=1;slot<=3;slot++){
  const {torso}=uniformParts({name:'Kurt',gender},kitFor(5,1,1,slot))
  torso.updateMatrixWorld(true)
  const jacket=torso.getObjectByName('Jacket'),pack=torso.getObjectByName('Backpack')
  for(const y of [.24,.34,.42])for(const x of [-.05,0,.05]){
   ray.set(origin.set(x,y,-1),front)
   const coat=ray.intersectObject(jacket)[0].distance
   const contacts=ray.intersectObject(pack)
   const overlap=contacts.at(-1).distance-coat
   assert.ok(overlap>=0&&overlap<.025,gender+'/'+slot+' at '+[x,y]+': '+overlap)
  }
 }
})


test('Both Mimir patches follow posed sleeve triangles without occlusion',()=>{
const kit=kitFor(5,1,1,1),a=fitting(5)
let checked=0
function audit(arm,s){
 const patch=arm.getObjectByName('Institute sleeve '+s)
 assert.ok(patch.geometry.index.count>=6)
 assert.equal(patch.material.alphaTest,.38, 'transparent insignia uses alpha cutout')
 const ray=new Raycaster(),dir=new Vector3(-s,0,0).transformDirection(arm.matrixWorld)
 const p=patch.geometry.attributes.position,I=patch.geometry.index.array
 for(let j=0;j<I.length;j+=3){
  const [a,b,c]=[0,1,2].map(k=>new Vector3().fromBufferAttribute(p,I[j+k]))
  for(const [u,v,w] of [[.33,.33,.34],[.8,.1,.1],[.1,.8,.1],[.1,.1,.8]]){
   const q=a.clone().multiplyScalar(u).addScaledVector(b,v).addScaledVector(c,w).applyMatrix4(patch.matrixWorld)
   ray.set(q.clone().addScaledVector(dir,-.25),dir)
   const hit=ray.intersectObject(arm,true)[0]
   assert.equal(hit?.object?.name,patch.name,'sleeve clips patch at '+[s,j,u,v])
   checked++
  }
 }
}
for(const gender of [0,1]){
 a.wear(kit,gender)
 for(const clip of ['Idle','Walk','Run','Crouch','Search','Aim']){
  for(const phase of [.13,.5,.81]){
   a.pose(clip,phase)
   for(const s of [-1,1])audit(a.root.getObjectByName('arm'+s),s)
  }
 }
 const parts=uniformParts({name:'Researcher',gender},kit)
 for(const s of [-1,1]){
  parts.arms[s].updateMatrixWorld(true)
  audit(parts.arms[s],s)
 }
}
assert.ok(checked>2000);a.dispose()

})


test('Rear jacket hem clears pelvis across both fitted bodies and seven animated clips',()=>{
const a=fitting(5),kit=kitFor(5,1,1,1),ray=new Raycaster()
let total=0,occluded=0,deepest=0,bad=[]
for(const gender of [0,1]){
 a.wear(kit,gender)
 for(const clip of ['Idle','Walk','Run','Crouch','Search','Aim','Sit']){
 for(const phase of [.13,.5,.81]){
 a.pose(clip,phase)
 const torso=a.root.getObjectByName('torso'),hips=a.root.getObjectByName('hips')
 const jacket=torso.children.find(c=>c.isMesh&&!c.name),waist=hips.children.find(c=>c.isMesh&&!c.name)
 const g=jacket.geometry,p=g.attributes.position,bind=(g.bindShape??g).attributes.position,I=g.index.array
 let hits=0,count=0,depth=0
 for(let j=0;j<I.length;j+=3){
  const ids=[I[j],I[j+1],I[j+2]],v=ids.map(i=>new Vector3().fromBufferAttribute(p,i)),r=ids.map(i=>new Vector3().fromBufferAttribute(bind,i))
  if(r.some(p=>p.y>.125||p.y<-.04))continue
  if(r.some(p=>p.z>.003))continue
  for(const [u,w,t] of [[.34,.33,.33],[.75,.125,.125],[.125,.75,.125],[.125,.125,.75]]){
   const q=v[0].clone().multiplyScalar(u).addScaledVector(v[1],w).addScaledVector(v[2],t)
   const dir=new Vector3(q.x,0,q.z).normalize().transformDirection(jacket.matrixWorld)
   const world=q.clone().applyMatrix4(jacket.matrixWorld)
   ray.set(world.clone().addScaledVector(dir,.45),dir.clone().negate())
   let hit=ray.intersectObject(waist)[0];count++;total++
   if(hit&&hit.distance<.4495){hits++;occluded++;let d=.45-hit.distance;depth=Math.max(depth,d);deepest=Math.max(deepest,d)}
  }
 }
 if(hits)bad.push([gender,clip,phase,hits,count,Math.round(depth*1000)])
 }}
}
assert.equal(occluded,0,JSON.stringify(bad));assert.ok(total>6000);a.dispose()

})


test('Mimir backpack harness stays outside the jacket and collar in sampled motion',()=>{
const a=fitting(5),kit=kitFor(5,1,1,1),ray=new T.Raycaster(),mat=new T.MeshBasicMaterial({side:T.DoubleSide})
let total=0,occluded=0,depth=0,by={}
const weights=[[.34,.33,.33],[.75,.125,.125],[.125,.75,.125],[.125,.125,.75]]
for(const gender of [0,1]){
 a.wear(kit,gender)
 for(const clip of ['Idle','Walk','Run','Crouch','Search','Aim','Sit']){
 for(const phase of [.13,.5,.81]){
 a.pose(clip,phase)
 const torso=a.root.getObjectByName('torso'),coat=torso.children.find(c=>c.isMesh&&!c.name)
 const g=coat.geometry,p=g.attributes.position,I=g.index.array
 const shell=new T.BufferGeometry();shell.setAttribute('position',p)
 shell.setIndex(Array.from(I).filter((_,j)=>{const k=j-j%3;return I[k]<672&&I[k+1]<672&&I[k+2]<672}))
 const mesh=new T.Mesh(shell,mat)
 for(let s=0;s<2;s++)for(let k=0;k<6;k++){
  const start=672+s*272+k*24,end=start+24
  for(let j=0;j<I.length;j+=3){
   const ids=[I[j],I[j+1],I[j+2]]
   if(ids.some(x=>x<start||x>=end))continue
   const v=ids.map(i=>new T.Vector3().fromBufferAttribute(p,i))
   const normal=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize()
   const mid=v[0].clone().add(v[1]).add(v[2]).multiplyScalar(1/3)
   const outward=new T.Vector3(mid.x*.38,Math.max(0,mid.y-.45)*1.1,mid.z).normalize()
   if(normal.dot(outward)<.55)continue
   for(const [u,w,t] of weights){
    const q=v[0].clone().multiplyScalar(u).addScaledVector(v[1],w).addScaledVector(v[2],t)
    ray.set(q.clone().addScaledVector(outward,.30),outward.clone().negate())
    const hit=ray.intersectObject(mesh)[0];total++
    if(hit&&hit.distance<.298){occluded++;let d=.30-hit.distance;depth=Math.max(depth,d);let key=s+'/'+k;by[key]??={count:0,depth:0};by[key].count++;by[key].depth=Math.max(by[key].depth,Math.round(d*1000))}
   }
  }
 }
 }}
}
assert.equal(occluded,0,JSON.stringify(by));assert.ok(total>4500);a.dispose()

})
