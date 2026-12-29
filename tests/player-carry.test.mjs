import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {playerBody} from '../dist/player-body.js'
import {fresh} from '../dist/gear.js'

const point=(o,...xyz)=>o.localToWorld(new Vector3(...xyz))
const touching=(a,b)=>assert.ok(a.distanceTo(b)<1e-6,`separation ${a.distanceTo(b)} m`)
function setup(){
 const scene=new Scene(),cam=new PerspectiveCamera(),rig=playerBody(scene,cam,{},()=>0)
 const p={...fresh(),x:3,z:7}
 p.gear.second='bow~2';p.mag['bow~2']=1
 const find=n=>scene.getObjectByName(n)
 let time=0
 function pose(slot,delta=.04){
  p.gun=slot
  rig.update(p,time+=delta)
  for(const s of [-1,1]){
   const hand=find('hand'+s)
   assert.ok(hand.parent.visible)
   touching(point(hand,...hand.userData.wrist),point(find('cuffPivot'+s)))
  }
 }
 return {p,cam,find,pose}
}

test('the active slot owns both gloves and the wardrobe survives a player weapon swap',()=>{
 const {p,find,pose}=setup()
 p.mounts.stk47={optic:'holo1'}
 pose('val')
 const gun=find('weapon'),left=find('hand1'),right=find('hand-1')
 assert.equal(gun.userData.optic,'holo1')
 p.reload=1;p.reloadTime=2
 pose('val')
 p.reload=0
 pose('knife')
 assert.ok(!gun.visible&&find('FM-500').visible)
 p.gear.pack=null;p.gear.hood='cap';p.gear.vest='shirt'
 pose(null)
 assert.ok(!gun.visible&&!find('FM-500').visible)
 assert.ok(!find('Backpack')&&find('Visage'))
 assert.equal(find('hips').parent.userData.kit.body,'shirt')
 p.gear.pack='pack';p.gear.hood='hood'
 pose('second')
 assert.ok(find('Compound Bow').visible&&find('Backpack / pack'))
 pose('pm')
 assert.ok(gun.visible&&!find('Player grips').visible)
 assert.equal(gun.userData.rifle,'pm')
 assert.equal(left.parent,gun);assert.equal(right.parent,gun)
 p.reloadTime=1.6;p.reload=.7
 pose('pm')
 p.reload=0
 pose('val')
 assert.equal(gun.userData.optic,'holo1')
 assert.equal(find('hand1'),left);assert.equal(find('hand-1'),right)
})

test('both bow contacts follow the live string, release and nocking use the equipped serial',()=>{
 const {p,cam,find,pose}=setup()
 for(const gender of [0,1]){
  p.identity={...p.identity,gender}
  for(const pitch of [-1,-.45,0,.5,1])for(const stance of [0,1])for(const draw of [0,.45,1]){
   cam.rotation.x=pitch
   p.stance=stance;p.bowDraw=draw
   pose('second')
   const arrow=find('Nocked arrow')
   assert.ok(arrow.visible)
   assert.ok(Math.abs(arrow.position.z-(18.6+44*draw))<1e-6)
   touching(point(find('hand1'),-.083,0,.55),point(find('Compound Bow')))
   touching(point(find('hand-1'),-.083,-.099,.273),point(arrow))
  }
 }
 p.mag['bow~2']=0;p.bowDraw=0;p.kick=1
 pose('second')
 assert.ok(!find('Nocked arrow').visible&&!find('flash').visible)
 p.kick=0;p.reloadTime=1;p.reload=.55
 pose('second',.45)
 assert.ok(find('Nocked arrow').visible)
 touching(point(find('hand-1'),-.083,-.099,.273),point(find('Nocked arrow')))
 p.reload=0
 pose('second')
 assert.ok(!find('Nocked arrow').visible)
})

test('FM-500 thrust, downward stab and cut keep the hilt planted and return to guard',()=>{
 const {p,find,pose}=setup()
 pose('knife')
 const blade=find('FM-500')
 const neutral=point(blade,0,24.8,0)
 for(const stroke of [{reverse:true},{heavy:true},{direction:-1,roll:.4}]){
  for(const phase of [0,.22,.43,.7,1]){
   p.blade={...stroke,phase}
   pose('knife')
   touching(point(blade),point(find('hand-1'),-.083,-.099,.273))
   const tip=point(blade,0,24.8,0)
   if(phase===.43){
    assert.ok(tip.distanceTo(neutral)>.23)
    if(stroke.heavy)assert.ok(tip.y<point(blade).y)
   }
   if(phase===1)assert.ok(tip.distanceTo(neutral)<.025)
  }
 }
})
