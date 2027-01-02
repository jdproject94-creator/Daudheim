import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {playerBody} from '../dist/player-body.js'
import {fresh,stats} from '../dist/gear.js'
import {drawSlot,slotsFor} from '../dist/hotbar.js'
import {patrolModel} from '../dist/patrol.js'
function setup(){
 const p=fresh();stats(p)
 Object.assign(p,{x:0,y:0,z:0,gait:0,stance:0,ads:0,hurt:0,kick:0,sprint:0,phase:0})
 const rig=playerBody(new Scene(),new PerspectiveCamera(),()=>0,null,()=>null)
 const get=n=>rig.actor.root.getObjectByName(n)
 return {p,rig,get}
}
test('empty actionbar selection puts actual overhead player hands at cuff pivots; held and first-person paths restore',()=>{
 const {p,rig,get}=setup()
 rig.update(p,0,true)
 slotsFor(p)[4]=null
 assert.ok(drawSlot(p,4,{holster(){p.gun=p.tool=null;return true}}))
 rig.update(p,.016,true)
 assert.equal(rig.actor.unarmed,true)
 assert.equal(get('weapon').visible,false)
 for(const s of [-1,1]){
  const arm=get('arm'+s),fore=get('fore'+s),cuff=get('cuffPivot'+s),hand=get('Relaxed hand '+s)
  assert.ok(hand.visible);assert.equal(hand.parent,cuff)
  assert.ok(Math.abs(fore.position.distanceTo(arm.position)-.326)<1e-8)
  assert.deepEqual(cuff.position.toArray(),[0,-.286,0])
  assert.ok(Math.abs(arm.rotation.x)<.1)
  assert.ok(hand.geometry.attributes.position.array.every(Number.isFinite))
  assert.ok(hand.geometry.attributes.uv.array.every(Number.isFinite))
 }
 p.gun='val';rig.update(p,.032,true)
 assert.equal(rig.actor.unarmed,false)
 assert.equal(get('weapon').visible,true)
 for(const s of [-1,1])assert.equal(get('Relaxed hand '+s).visible,false)
 p.gun=null;rig.update(p,.048,false)
 assert.equal(rig.actor.unarmed,false)
 for(const s of [-1,1])assert.equal(get('Relaxed hand '+s).visible,false)
 p.tool='binoculars';rig.update(p,.064,true)
 assert.equal(rig.actor.unarmed,false)
})
test('unarmed arms alternate with actual opposite leg, remain loose through walk/sprint, and settle at a stop',()=>{
 const {p,rig,get}=setup()
 p.gun=null
 let sum=0,away=0,count=0,minArm=Infinity,maxArm=-Infinity
 for(let i=0;i<160;i++){
  p.z-=.045
  rig.update(p,i/60,true)
  if(i<40)continue
  const a=get('arm-1').rotation.x-get('arm1').rotation.x
  const legs=get('thigh1').rotation.x-get('thigh-1').rotation.x
  sum+=a*legs;away+=Math.abs(a);count++
  minArm=Math.min(minArm,get('arm-1').rotation.x)
  maxArm=Math.max(maxArm,get('arm-1').rotation.x)
 }
 assert.ok(sum/count>.015,'contralateral thigh/arm rhythm')
 assert.ok(maxArm-minArm>.55&&maxArm-minArm<.7)
 assert.ok(away/count>.25)
 p.sprint=1
 for(let i=160;i<280;i++){p.z-=.09;rig.update(p,i/60,true)}
 assert.ok(rig.actor.run>.9)
 for(const s of [-1,1]){
  assert.ok(Math.abs(get('arm'+s).rotation.x)<.9)
  assert.ok(get('Relaxed hand '+s).visible)
  assert.ok(Math.abs(get('fore'+s).position.distanceTo(get('arm'+s).position)-.326)<1e-8)
 }
 p.sprint=0
 for(let i=280;i<460;i++)rig.update(p,i/60,true)
 assert.ok(rig.actor.walk<.001)
 assert.ok(Math.abs(get('arm1').rotation.x-get('arm-1').rotation.x)<.001)
})
test('ordinary NPC poses never create the player-only relaxed hands',t=>{
 const npc=patrolModel(3);t.after(npc.dispose)
 npc.pose({phase:0,hit:0,walk:1,duck:0,pitch:0,ready:0,recoil:0,death:0,stride:1,poseNear:true},1)
 assert.equal(npc.root.getObjectByName('Relaxed hand 1'),undefined)
})
