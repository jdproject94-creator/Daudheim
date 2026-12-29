import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3} from '../dist/lib/three.module.min.js'
import {guest} from '../dist/raben-guests.js'
import {guestEntries} from '../dist/guest-gait.js'
import {gaitClips,stairDirection,stairFrame} from '../dist/patrol-clips.js'
import {south} from '../dist/stair-profile.js'

test('the fifteen Eighth Horn identities keep their seated rig separate from the walking preview',async()=>{
 const entries=guestEntries()
 assert.equal(entries.length,15)
 assert.equal(new Set(entries.map(e=>e.id)).size,15)
 for(const [index,entry] of entries.entries()){
  const seat=guest(index,0,index<4?.814:.495,0,0)
  const model=await entry.create(),meta=seat.root.userData.contact
  assert.equal(meta.seated,true)
  assert.equal(meta.name,entry.name)
  assert.deepEqual(model.root.userData.contact,{...meta,seated:false})
  assert.equal(seat.root.getObjectByName('hips'),undefined)
  const cup=seat.root.children[3],start=cup.position.clone()
  for(let i=0;i<40;i++)seat.pose(i*.5)
  const last=cup.position.clone()
  model.pose('Walk',.25)
  assert.ok(cup.position.equals(last))
  // The seated animation still takes the stein to the mouth.
  let distance=0
  for(let i=0;i<50;i++){
   seat.pose(i*.6);distance=Math.max(distance,start.distanceTo(cup.position))
  }
  assert.ok(distance>.15)
  for(const s of [-1,1]){
   const arm=model.root.getObjectByName('arm'+s),start=arm.rotation.x
   model.pose('Walk',.875)
   assert.ok(Math.abs(arm.rotation.x-start)>.5)
   model.pose('Walk',.25)
  }
  model.dispose?.()
 }
})

test('guest boots stay on the drawn surface in every gait and both stair directions',async()=>{
 const point=new Vector3()
 for(const entry of guestEntries()){
  const {root,pose,clips,dispose}=await entry.create()
  for(const [clip,duration] of Object.entries(gaitClips)){
   assert.equal(clips[clip],duration)
   for(let i=0;i<=24;i++){
    const u=i/24,frame=stairDirection(clip)&&stairFrame(clip,u)
    pose(clip,duration*u)
    root.updateMatrixWorld(true)
    let low=Infinity
    for(const side of [-1,1])for(const name of ['ankle','knee']){
     const mesh=root.getObjectByName(name+side).children.find(o=>o.isMesh)
     const p=mesh.geometry.attributes.position
     for(let v=0;v<p.count;v++){
      point.fromBufferAttribute(p,v).applyMatrix4(mesh.matrixWorld)
      const z=frame&&frame.z-frame.dir*point.z
      const h=frame?south.top(Math.floor((south.edge-z)/south.run))-frame.y:0
      low=Math.min(low,point.y-h)
     }
    }
    assert.ok(Math.abs(low)<.004,entry.name+' '+clip+' frame '+i+' clearance '+low)
   }
  }
  dispose?.()
 }
})
