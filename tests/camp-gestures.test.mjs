import test from 'node:test'
import assert from 'node:assert/strict'
import {patrolModel} from '../dist/patrol.js'
import {Group,Vector3} from '../dist/lib/three.module.min.js'
import {advanceRest} from '../dist/hearthside.js'

test('armed rest blends through both directions, releases the prop for an alert and preserves support wrist contact',()=>{
 for(const [team,rifle] of [[3,'val'],[1,'stk47'],[5,'pm']])for(const index of [0,1]){
  const root=new Group(),model=patrolModel(team,rifle)
  root.add(model.root)
  const m={root,model,team,rifle,index,phase:0,hp:100,ready:0,pitch:0,walk:0,stride:0,duck:0,
   x:0,z:0,death:0,recoil:0,hit:0,facing:0,poseNear:true,footGround:()=>0}
  const joint=n=>root.getObjectByName(n)
  const world=(n,pt=[0,0,0])=>new Vector3(...pt).applyMatrix4(joint(n).matrixWorld)
  const height=()=>world('hips').y
  const frame=t=>{model.pose(m,t);root.updateMatrixWorld(true)}
  frame(0)
  const standing=height()
  let prev=standing,lastWrist
  for(let j=0;j<280;j++){
   const seat=j<74||j>=111&&j<134,halt=j>=170&&j<245
   m.target=j>=134&&j<167||j>=245
   advanceRest(m,seat,1/60,halt)
   frame(j/60)
   assert.ok(Math.abs(height()-prev)<.041,rifle+' seat '+j)
   prev=height()
   const left=joint('hand1')
   assert.ok(world('fore1',[0,-.286,0]).distanceTo(world('hand1',left.userData.wrist))<.00001)
   const wrist=world('fore-1',[0,-.286,0])
   if(lastWrist)assert.ok(wrist.distanceTo(lastWrist)<.11,rifle+' wrist '+j+' '+wrist.distanceTo(lastWrist))
   lastWrist=wrist
   const held=joint(index?'Roll-up':'Enamel cup')
   if(j===72||j===242){
    assert.ok(held.visible)
    assert.ok(j===72?height()<standing-.34:Math.abs(height()-standing)<.04)
    assert.ok(world('Camp glove').distanceTo(wrist)<.001)
   }
   if(j===169||j===279)assert.ok(!held.visible&&joint('hand-1').visible)
  }
  m.rest=1;m.pause=0;m.death=1
  frame(5)
  assert.ok(!joint('Enamel cup').visible&&!joint('Roll-up').visible&&joint('hand-1').visible)
  model.dispose()
 }
})

test('both seated variants plant boots in front of the log, open each knee and settle at the same height on raised ground',async()=>{
 const {logRadius,stationRadius}=await import('../dist/log-seat.js')
 const {turnTowards}=await import('../dist/contact-choice.js')
 for(const [index,altitude,yaw] of [[0,0,0],[1,71.2,1.42],[2,-12.5,-2.48]]){
  const root=new Group(),model=patrolModel(index===1?1:3)
  root.add(model.root)
  root.position.set(-63,altitude,41)
  root.rotation.y=yaw
  const m={root,model,index,phase:.8,hp:100,ready:0,pitch:0,walk:0,stride:0,duck:0,
   x:-63,z:41,death:0,recoil:0,hit:0,facing:yaw,poseNear:false,footGround:()=>altitude,
   seat:{angle:yaw},angle:yaw,rest:0}
  const pt=name=>root.worldToLocal(root.getObjectByName(name).getWorldPosition(new Vector3()))
  let prev=0,stood=false
  for(let i=0;i<=130;i++){
   m.target=i>=80
   if(m.target)m.angle=yaw+Math.PI/2
   advanceRest(m,!m.target,1/60)
   turnTowards(m,1/60,m.target)
   root.rotation.y=m.facing
   model.pose(m,i/60);root.updateMatrixWorld(true)
   const pelvis=pt('hips')
   if(i)assert.ok(Math.abs(pelvis.z-prev)<.036,'abrupt weight transfer '+[i,prev,pelvis.z])
   prev=pelvis.z
   if(m.rest>.12)assert.ok(Math.abs(m.facing-yaw)<1e-6)
   if(m.rest===1)assert.ok(Math.abs(pelvis.z+logRadius-stationRadius)<.03)
   if(i>80&&!m.rest)stood=true
   for(const s of [-1,1]){
    const boot=pt('ankle'+s),knee=pt('knee'+s)
    const sole=root.getObjectByName('ankle'+s).userData.sole
    assert.ok(boot.y>=sole-.0001)
    assert.ok(boot.z>-.03&&boot.x*s>.125)
    if(s===(index%2?1:-1)||m.rest===1)assert.ok(Math.abs(boot.y-sole)<.0001)
    if(m.rest===1){
     assert.ok(s*knee.x>.22&&s*knee.x>s*boot.x)
     assert.ok(knee.y>.41&&knee.y<.5)
    }
   }
  }
  assert.ok(stood&&m.facing>yaw+.6)
  model.dispose()
 }
})
