import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Quaternion,Vector3} from '../dist/lib/three.module.min.js'
import {isoHeadFollow} from '../dist/iso-head-follow.js'
const axis=new Vector3(1,0,0)
const orientation=angle=>new Quaternion().setFromAxisAngle(axis,angle)
const head=()=>({quaternion:orientation(0)})
const angle=h=>h.quaternion.angleTo(orientation(0))
test('visible head follows a sudden pose change smoothly and consistently at multiple frame rates',()=>{
 const ends=[]
 for(const hz of [24,60,144]){
  const f=isoHeadFollow(),h=head()
  f.step(h,0,true)
  let previous=0
  for(let k=1;k<=hz/2;k++){
   h.quaternion.copy(orientation(1.2))
   assert.equal(f.step(h,k/hz,true),true)
   const current=angle(h)
   if(k===1&&hz===60)assert.ok(current<.26)
   assert.ok(current>=previous&&current<1.2)
   previous=current
  }
  ends.push(previous)
 }
 assert.ok(ends.every(v=>Math.abs(v-ends[0])<1e-6))
})
test('reversals remain smooth; first-person, scripted resets and mode re-entry use exact pose',()=>{
 const f=isoHeadFollow(),h=head()
 f.step(h,0,true)
 h.quaternion.copy(orientation(1.2));f.step(h,1/60,true)
 const high=angle(h)
 h.quaternion.copy(orientation(0));f.step(h,2/60,true)
 assert.ok(angle(h)>0&&angle(h)<high)
 h.quaternion.copy(orientation(.9));assert.equal(f.step(h,3/60,false),false);assert.ok(Math.abs(angle(h)-.9)<1e-6)
 h.quaternion.copy(orientation(.3));assert.equal(f.step(h,4/60,true),false);assert.ok(Math.abs(angle(h)-.3)<1e-6)
 h.quaternion.copy(orientation(.7));assert.equal(f.step(h,1,true),false);assert.ok(Math.abs(angle(h)-.7)<1e-6)
 h.quaternion.copy(orientation(.2));assert.equal(f.step(h,1.01,true,true),false);assert.ok(Math.abs(angle(h)-.2)<1e-6)
})
