import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Scene,PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {playerBody} from '../dist/player-body.js'
import {ground} from '../dist/terrain.js'
import {south,torStairs,stairClearance} from '../dist/stair-profile.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
const position=o=>o.getWorldPosition(new Vector3())
function setup(sample=()=>0,stairs=()=>null){
 const scene=new Scene(),cam=new PerspectiveCamera()
 scene.add(cam)
 const p={x:2,z:4,y:0,vy:0,hp:100,gun:'val',gear:{val:'val~1',pm:'pm',second:'bow',knife:'knife'},
  sprint:0,stance:0,kick:0,ads:0,gait:0}
 cam.position.set(2,1.67+sample(p.x,p.z),4);cam.rotation.set(-.12,.42,.03,'YXZ')
 cam.updateMatrixWorld()
 let shadow
 const rig=playerBody(scene,cam,sample,null,stairs,{playerRig:root=>{shadow=root}})
 function update(t){
  rig.update(p,t)
  if(shadow){
   assert.equal(shadow.visible,false)
   shadow.updateMatrixWorld(true)
  }
  return shadow
 }
 const find=name=>shadow.getObjectByName(name)
 return {scene,cam,p,update,find,rig}
}

test('The player shadow follows the eye and detaches for death, falls and the Pit',()=>{
 const {scene,cam,p,update}=setup()
 const saved=structuredClone(p),matrix=cam.matrixWorld.clone()
 const root=update(1)
 assert.equal(root.parent,scene)
 assert.deepEqual(root.position.toArray(),[p.x,0,p.z])
 near(root.rotation.y,cam.rotation.y+Math.PI)
 assert.deepEqual(p,saved)
 assert.ok(cam.matrixWorld.equals(matrix))
 for(const state of [{hp:0},{fall:{}},{inMessel:true}]){
  Object.assign(p,state)
  assert.equal(update(2),null)
  assert.equal(root.visible,false)
  Object.assign(p,{hp:100,fall:null,inMessel:false})
  assert.equal(update(0),root)
 }
 assert.equal(scene.children.length,2)
})

test('Crouch, walking, reload and recoil animate the shadow and keep both cuffs seated',()=>{
 const {p,update,find}=setup()
 function capture(t){
  update(t)
  for(const s of [-1,1]){
   const hand=find('hand'+s),cuff=find('cuffPivot'+s)
   const wrist=hand.localToWorld(new Vector3(...hand.userData.wrist))
   near(wrist.distanceTo(position(cuff)),0)
  }
  return {hips:find('hips').position.y,mag:find('magazine').position.clone(),ankle:position(find('ankle1'))}
 }
 const rest=capture(1)
 p.gait=1;p.z-=.21;p.stance=1
 const low=capture(1.1)
 assert.ok(low.hips<rest.hips-.1)
 assert.ok(low.ankle.distanceTo(rest.ankle)>.025)
 p.reloadTime=2;p.reload=1
 assert.ok(capture(1.2).mag.distanceTo(rest.mag)>.08)
 p.reload=0;p.kick=1
 near(capture(1.3).mag.distanceTo(rest.mag),0)
})

test('Only an active firearm casts a gun shadow and wardrobe changes survive item swaps',()=>{
 const {p,update,find}=setup()
 p.gear.val='stk47~2';p.mounts={'stk47~2':{optic:'holo1'}}
 const root=update(0),gun=find('weapon')
 assert.equal(gun.userData.optic,'holo1')
 for(const id of ['knife','second',null]){
  p.gun=id
  update(.1)
  assert.equal(gun.visible,false)
 }
 p.gear.hood='cap';p.gear.vest='shirt';p.gear.pack=null
 p.gun='pm'
 update(.2)
 assert.equal(root.userData.kit.body,'shirt')
 assert.ok(!find('Backpack / pack'))
 assert.ok(gun.visible)
 assert.equal(gun.userData.rifle,'pm')
 for(const key of ['skin','tool','consume','blade']){
  p[key]=true;update(.3)
  assert.equal(gun.visible,false,key)
  p[key]=null
 }
 p.gun='val'
 update(.4)
 assert.ok(gun.visible)
 assert.equal(gun.userData.optic,'holo1')
})

test('Long gun shadows stay raised between shots and settle after firing',()=>{
 for(const rifle of ['val','stk47']){
  const {p,update,find}=setup()
  p.gear.val=rifle
  function sample(t){
   update(t)
   const gun=find('weapon')
   return new Vector3(-.083,0,.026).applyQuaternion(gun.quaternion).add(gun.position).z
  }
  const carry=sample(1)
  assert.ok(carry>.18&&carry<.25)
  p.kick=.9;sample(1.05);p.kick=0
  const sight=sample(1.24),easing=sample(1.47)
  assert.ok(sight<carry-.1)
  assert.ok(easing>sight&&easing<carry)
  assert.ok(Math.abs(sample(1.75)-carry)<.001)
 }
})

test('Shadow boots follow Tor stair contacts in both directions and release on a jump',()=>{
 const {p,update,find}=setup(ground,torStairs)
 const foot=s=>{
  const ankle=find('ankle'+s)
  return position(ankle).y-ankle.userData.sole
 }
 let t=0
 p.x=0
 for(const direction of [-1,1]){
  for(let i=0;i<=36;i++){
   p.z=south.centerAt(6)+direction*(i-18)*.01
   update(t+=1/60)
   const {index}=torStairs(p.x,p.z)
   near(foot(-1),south.top(index))
   if(i===18)near(foot(1),south.top(index+1)+stairClearance)
  }
 }
 p.y=.6;p.vy=2
 update(t+=1/60)
 for(const s of [-1,1])near(foot(s),ground(p.x,p.z)+p.y)
})
test('Wardbore shadow follows the equipped serial and restores the previous silhouette',()=>{
 const {p,update,scene}=setup()
 const original=update(1)
 p.gear.second='wardbore';p.gun='second'
 const ward=update(1.1)
 assert.ok(ward.getObjectByName('Wardbore-12 · body').visible)
 assert.equal(original.parent,null)
 p.gun='val'
 assert.equal(update(1.2),original)
 assert.equal(ward.parent,null)
 assert.equal(original.parent,scene)
})

test('visible Wardbore walk keeps both glove sockets in the actual cuffs on both builds',()=>{
 for(const gender of [0,1]){
  const {p,rig,cam}=setup()
  p.identity={gender}
  p.gear.second='wardbore';p.gun='second'
  cam.rotation.set(0,Math.PI,0)
  for(const vest of ['vest','ion']){
   p.gear.vest=vest
   for(let i=0;i<90;i++){
    p.z+=1.35/30
    p.ads=i<45?0:1
    p.stance=i<60?0:1
    cam.position.z=p.z;cam.updateMatrixWorld()
    rig.update(p,p.z/1.35,true)
    const root=rig.actor.root
    root.updateMatrixWorld(true)
    // The isometric render pass owns root visibility between begin and end.
    assert.ok(root.getObjectByName('weapon').visible&&root.getObjectByName('Wardbore-12 · body').visible)
    for(const s of [-1,1]){
     const hand=root.getObjectByName('hand'+s)
     const wrist=hand.localToWorld(new Vector3().fromArray(hand.userData.wrist))
     const pivot=root.getObjectByName('cuffPivot'+s)
     near(wrist.distanceTo(position(pivot)),0)
     // Inspect the posed sleeve as well as its joint. The wrist must
     // remain inside the forearm mesh bounds, including during aim.
     const sleeve=pivot.parent.children.find(o=>o.isMesh&&!o.name)
     const v=sleeve.geometry.attributes.position
     const bounds=new Box3().setFromBufferAttribute(v)
     assert.ok(bounds.containsPoint(sleeve.worldToLocal(wrist)),JSON.stringify({gender,vest,i,s}))
    }
   }
  }
 }
})
