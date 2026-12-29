import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Box3,Raycaster,Vector3} from '../dist/lib/three.module.min.js'
import {makePacket,makeBite} from '../dist/field-packet.js'

const face=g=>g.children.find(o=>o.isMesh)
const points=m=>{
 const a=m.geometry.attributes.position
 return Array.from({length:a.count},(_,i)=>new Vector3().fromBufferAttribute(a,i))
}

for(const id of ['ration','roast']){
 test(id+' opens into a lined pouch and keeps the tear tab on its hinge',()=>{
  const root=new Group(),{seal,open}=makePacket(root,[],id)
  const pouch=face(root),strip=face(seal)
  const closed=pouch.geometry.attributes.position.array.slice()
  const ray=new Raycaster(new Vector3(0,3,.69),new Vector3(0,-1,0))
  assert.ok(ray.intersectObject(pouch)[0].point.y>-.5)
  const hinge=new Vector3(-5.65,0,0),pinch=new Vector3(4.65,.65,0)
  for(const t of [.18,.54,1]){
   seal.rotation.z=.4*t
   seal.position.copy(hinge).sub(hinge.clone().applyQuaternion(seal.quaternion))
   open(t)
   const band=points(strip)
   assert.ok(band.some(p=>p.distanceTo(pinch)<.14))
   assert.ok(band.some(p=>strip.localToWorld(p).distanceTo(hinge)<.06))
  }
  for(const x of [-2,0,2])for(const z of [-1.33,1.33]){
   ray.ray.origin.set(x,3,z)
   assert.ok(ray.intersectObject(pouch)[0].point.y< -10)
  }
  seal.rotation.set(0,0,0);seal.position.set(0,0,0);open(0)
  assert.deepEqual(pouch.geometry.attributes.position.array,closed)
 })
 test(id+' has a shared uneven fracture and fits the food grip',()=>{
  const {root,end}=makeBite(new Group(),[],id)
  const lower=face(root),upper=face(end)
  const bounds=new Box3().setFromObject(root,true)
  assert.ok(bounds.min.y>=-1.71&&bounds.max.y>7.3&&bounds.max.y<7.66)
  assert.ok(bounds.min.x>=-2.2&&bounds.max.x<=2.2)
  const depth=id==='roast'?1.32:.71
  assert.ok(bounds.min.z>=-depth&&bounds.max.z<=depth)
  const high=new Set(points(upper).map(p=>p.toArray().join(',')))
  const cut=points(lower).filter(p=>high.has(p.toArray().join(','))).map(p=>p.y)
  assert.ok(cut.length>=68)
  assert.ok(Math.min(...cut)>2.7&&Math.max(...cut)<4.25)
  assert.ok(Math.max(...cut)-Math.min(...cut)>.61)
  assert.equal(upper.material.map,lower.material.map)
  for(const mesh of [upper,lower]){
   const {position,uv}=mesh.geometry.attributes
   assert.ok(position.array.every(Number.isFinite))
   assert.ok(uv.array.every(x=>x>=0&&x<=1))
   assert.ok(mesh.geometry.index.array.every(i=>i<position.count))
  }
 })
}
