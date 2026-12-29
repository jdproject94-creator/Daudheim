import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from '../dist/lib/three.module.min.js'
import {makeMessTin,makeSpoon} from '../dist/mess-tin.js'

const downward=new Vector3(0,-1,0)
function surface(root,x,z){
 const [hit]=new Raycaster(new Vector3(x,2,z),downward).intersectObject(root)
 assert.ok(hit,'gap at '+x+', '+z)
 return hit
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b)
for(const id of ['stew','porridge']){
 test(id+' stays inside the open rim as the level drops',()=>{
  const tin=new Group(),{food}=makeMessTin(tin,[],id)
  const box=new Box3().setFromObject(tin)
  near(box.min.y,-9.4);near(box.max.y,0)
  const points=Array.from({length:24},(_,i)=>{
   const a=i*2.4+.18,r=i%2?3.94:.78
   return [Math.sin(a)*r,Math.cos(a)*r]
  })
  const rim=surface(tin,.01,4.5).point.y
  const start=points.map(([x,z])=>surface(tin,x,z).point.y)
  food.position.y=-1.8
  tin.updateMatrixWorld(true)
  points.forEach(([x,z],i)=>{
   const hit=surface(tin,x,z)
   assert.ok(food.getObjectById(hit.object.id))
   near(hit.point.y,start[i]-1.8)
  })
  near(surface(tin,.01,4.5).point.y,rim)
 })
 test(id+' spoonful rides in the concave bowl and can be hidden independently',()=>{
  const spoon=new Group(),{serving}=makeSpoon(spoon,[],id)
  const box=new Box3().setFromObject(spoon)
  near(box.min.x,-2.1);near(box.max.x,14.7)
  assert.equal(serving.visible,false)
  const bowl=spoon.children.find(o=>o.isMesh)
  assert.ok(surface(bowl,.03,.02).point.y<-.5)
  for(const x of [5.1,7.5,11])near(surface(bowl,x,0).point.y,1.30)
  serving.visible=true
  const p=serving.children[0].geometry.attributes.position
  for(let i=0;i<p.count;i++){
   const hit=surface(bowl,p.getX(i),p.getZ(i))
   assert.ok(p.getY(i)>=hit.point.y-.001,'food pierced the underside of the bowl')
  }
 })
}
