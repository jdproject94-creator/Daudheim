import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../dist/lib/three.module.min.js'
import {barkeep} from '../dist/barkeep.js'
import {guest} from '../dist/raben-guests.js'
import {clerkReview} from '../dist/pit-actors.js'
import {posts} from '../dist/cast-issue.js'
import {breadth} from '../dist/wardrobe.js'
import {shoulderSpan,shoulderY} from '../dist/human-frame.js'

// Check the real shoulder origins in coat space. An identity match alone
// cannot detect legacy mounts or an opaque second torso covering the coat.
function fitting(root){
 const jacket=root.getObjectByName('Jacket')
 const torso=jacket.parent,neck=torso.getObjectByName('Neck')
 const face=root.getObjectByName('Visage')
 const appearance=face.parent.userData.appearance
 const name=appearance.name
 assert.ok(neck&&neck.parent===torso&&neck.material===face.material,name+' neck')
 assert.ok(Math.abs(jacket.scale.x-breadth(appearance))<1e-6,name+' width')
 root.updateMatrixWorld(true)
 for(const s of [-1,1]){
  const upper=root.getObjectByName('arm'+s)
  const shoulder=torso.worldToLocal(upper.getWorldPosition(new Vector3()))
  assert.ok(Math.abs(shoulder.x-s*shoulderSpan(jacket.scale.x))<.007,name+' shoulder span')
  assert.ok(Math.abs(shoulder.y-shoulderY)<.012,name+' shoulder height')
  assert.ok(Math.abs(shoulder.z)<.036,name+' shoulder depth')
  const fore=root.getObjectByName('fore'+s)
  const delta=upper.getWorldPosition(new Vector3()).distanceTo(fore.getWorldPosition(new Vector3()))
  assert.ok(Math.abs(delta-.326)<.001,name+' upper arm '+delta)
 }
}
test('Barkeep and intake clerk use the shared fitted torso without a legacy shell or floating badge',()=>{
 for(const actor of [barkeep(),clerkReview()]){
  const torso=actor.root.getObjectByName('Jacket').parent.parent
  assert.ok(!torso.children.some(o=>o.isMesh),actor.root.name)
  for(const [clip,duration] of Object.entries(actor.clips)){
   for(let i=0;i<=24;i++){
    actor.pose(clip,i*duration/24)
    fitting(actor.root)
   }
  }
 }
})
test('Every stool, bench and dining seat keeps the shared shoulder frame through a sip or bite',()=>{
 for(let i=0;i<15+posts['Feast Hall'].length;i++){
  const dining=i>=15,idx=dining?[2,4,6,9,4,6][i-15]:i
  const y=dining?.47:i<3?.814:i>=12?.468:.495
  const a=guest(idx,0,y,0,0,null,dining?posts['Feast Hall'][i-15][0]:null)
  for(let j=0;j<=80;j++){
   a.pose((11.3+.91*idx)*j/80)
   fitting(a.root)
   const [fixed,upper,fore]=a.root.children
   assert.ok(Math.abs(fore.scale.y-.286)<.001,fixed.name+' forearm '+fore.scale.y)
  }
 }
})
