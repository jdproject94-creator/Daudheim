import test from 'node:test'
import assert from 'node:assert/strict'
import {viewer,visibleGloves} from './talon-viewer.mjs'
import {weaponInertia} from '../dist/weapon-inertia.js'
import {makeTools} from '../dist/hands9.js'
import {consumable,implementsById} from '../dist/hotbar.js'
import {Vector3} from '../dist/lib/three.module.min.js'
import {stkIronHeight} from '../dist/stk-model.js'

const cover={side:0,lift:0,kg:3.8}
function settled(gun){
 assert.equal(gun.transfer.moving,false)
 assert.equal(gun.root.position.length(),0)
 assert.equal(gun.root.quaternion.w,1)
}
test('switches retain the outgoing model until clear and settle inside 230 ms',async t=>{
 const {gun,sample,eye}=await viewer(t,null,{})
 for(const hz of [20,30,60,120,144]){
  sample({weapon:'stk47',dt:.31,cover})
  for(let i=1;i<=Math.ceil(.23*hz);i++){
   sample({weapon:'pm',dt:1/hz,cover})
   assert.equal(eye.fov,i/hz<.09?64:62)
   if(Math.abs(i/hz-.09)<.012)assert.ok(gun.root.position.y<-.48)
  }
  settled(gun)
 }
 for(const weapon of ['knife','bow','val','stk47','pm']){
  sample({weapon,dt:.09})
  assert.ok(gun.root.position.y<-.8)
  sample({weapon,dt:.14})
  settled(gun)
 }
})
test('visible gloves return after retargeting a draw and leaving binoculars or one-handed food',async t=>{
 const {gun,eye}=await viewer(t,null,{})
 const tools=makeTools(eye)
 tools.prime()
 let time=0
 function tick(id,zoom=0){
  const dt=1/30,tool=consumable(id)||Object.hasOwn(implementsById,id)?id:null
  time+=dt
  const stowing=gun.update({weapon:tool?null:id,dt,time,rounds:10,cover})
  gun.setHidden(!stowing&&!!tool)
  if(!stowing)tools.update({tool,dt,time,zoom})
 }
 tick('pm');tick('water')
 for(const id of ['porridge','knife','roast','stk47','binoculars','pm','stew','echo','stk47']){
  for(let i=0;i<15;i++)tick(id)
  assert.ok(visibleGloves(eye)>0,id+' left both hands outside the viewport')
  if(id==='binoculars'){tick(id,1);assert.equal(visibleGloves(eye),0)}
 }
})
test('reassigning the destination, reversing, swapping serials and interrupting',async t=>{
 const {gun,sample,eye}=await viewer(t,null,{})
 const put=(weapon,dt,args)=>sample({weapon,dt,...args})
 put('pm',.04);const drop=gun.root.position.y
 put('knife',.01)
 assert.ok(gun.root.position.y<drop)
 put('stk47',.02)
 assert.ok(gun.root.position.y>drop)
 put('stk47',.16);settled(gun)
 put('stk47',.05,{item:'stk47~2'})
 assert.ok(gun.root.position.y<-.04)
 put('pm',.06)
 assert.equal(eye.fov,62)
 put('val',.02)
 assert.ok(gun.root.position.y<-.1)
 put('pm',.01,{shot:true,kick:1});settled(gun)
 put(null,.06);assert.ok(gun.receiver.visible)
 put(null,.08);assert.ok(!gun.receiver.visible)
 put('stk47',.05);assert.ok(gun.root.position.y<-.3)
 put('stk47',.18);settled(gun)
 put('knife',.07);assert.ok(gun.transfer.moving)
 put('knife',.16);settled(gun)
 put('knife',.01,{blade:{phase:.43}});settled(gun)
 put('val',.16);assert.ok(gun.transfer.moving)
 put('val',.07);settled(gun)
 put('stk47',.01,{inspect:true,time:16});settled(gun)
})
test('mass and preset change follow-through, preserving the ready deadline',async t=>{
 const cfg={}, {gun,sample}=await viewer(t,null,cfg)
 function lift(inertia,kg){
  cfg.inertia=inertia
  sample({weapon:null,dt:.3})
  sample({weapon:'stk47',dt:.15,cover:{...cover,kg}})
  const x=gun.root.position.x
  sample({weapon:'stk47',dt:.08})
  settled(gun)
  return x
 }
 assert.ok(lift('heavy',3.8)>lift('balanced',3.8))
 assert.ok(lift('balanced',3.8)>lift('light',3.8))
 assert.ok(lift('heavy',3.8)>lift('heavy',.92))
})
test('moving reload follows real travel, ADS retains zero through both strides and strafe reversals',async t=>{
 const cfg={}, {gun,sample,eye}=await viewer(t,null,cfg)
 const rig=weaponInertia(gun.root,cfg),p={gun:'val',lean:0,sprint:0,gait:1},dt=1/60,point=new Vector3()
 for(const mode of ['light','balanced','heavy']){
  cfg.inertia=mode
  for(const stance of [0,1]){
   rig.reset()
   let lo=0,hi=0,swing=0
   for(let i=0;i<240;i++){
    const phase=i<120?i/120:0,ads=+(i>=120),dir=i%120<60?1:-1
    const stride=i*dt*6
    rig.travel(0,dir,0,1,!!stance,!!ads,0,false,0,false,false)
    rig.advance(dt,3.8)
    rig.pose({...p,stance,stride,ads,reload:ads?0:2*(1-phase),reloadTime:2},cover,dt)
    sample({weapon:'stk47',dt,ads,reload:phase,time:i*dt})
    rig.handling(gun,dt,ads,phase,null,i*dt)
    eye.updateMatrixWorld(true)
    const m=rig.mount
    if(!ads){
     if(phase>.35&&phase<.8)swing=Math.max(swing,Math.abs(m.position.x))
     assert.ok(m.position.length()<.06)
     continue
    }
    lo=Math.min(lo,m.rotation.z);hi=Math.max(hi,m.rotation.z)
    for(const z of [-12.68,-62.17]){
     point.set(0,stkIronHeight,z).applyMatrix4(gun.receiver.matrixWorld).project(eye)
     assert.ok(Math.hypot(point.x,point.y)<1e-6)
    }
   }
   assert.ok(swing>.003&&lo<-.01&&hi>.01)
   rig.pose({...p,ads:1},{...cover,blocked:true},dt)
   rig.handling(gun,dt,1,0,null,1)
   assert.equal(rig.mount.position.length(),0)
   assert.equal(rig.mount.quaternion.w,1)
  }
 }
})

test('the StK exchange softens both magazine travel crossings at 60 Hz',async t=>{
 const cfg={}, {gun,sample,eye}=await viewer(t,null,cfg)
 const rig=weaponInertia(gun.root,cfg),dt=1/60
 const points=[]
 for(let i=0;i<104;i++){
  const time=i*dt,phase=time/2.65
  rig.advance(dt,3.8)
  rig.pose({gun:'val',lean:0,sprint:0,ads:0,reload:2.65-time,reloadTime:2.65},cover,dt)
  sample({weapon:'stk47',rounds:0,dt,time,reload:phase})
  rig.handling(gun,dt,0,phase,null,time)
  eye.updateMatrixWorld(true)
  points.push(new Vector3(0,0,-18).applyMatrix4(gun.receiver.matrixWorld))
 }
 // Third difference of a fixed receiver point in metres per frame cubed.
 // v171 spiked above .004 at both the outgoing and incoming crossings.
 for(let i=32;i<98;i++){
  const j=points[i].clone().addScaledVector(points[i-1],-3)
    .addScaledVector(points[i-2],3).sub(points[i-3])
  assert.ok(j.length()<.0025,'frame '+i+' jerk '+j.length())
 }
})
