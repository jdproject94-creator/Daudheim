import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../dist/lib/three.module.min.js'
import {fitting} from '../dist/m01-motion.mjs'
import {kitFor} from '../dist/wardrobe.js'
import {guns} from '../dist/arsenal.js'
import {noteNpcShot,npcAim} from '../dist/npc-aim.js'

const issued=['stk47','val','pm']
const sample=(m,t)=>npcAim({},m,t,1,m.rifle)
test('A shot rolls through the weapon, shoulder and head and returns to the original pose',()=>{
 const peak={}
 for(const rifle of issued){
  const m={rifle,serial:7,duck:0}
  const neutral=sample(m,1)
  noteNpcShot(m,1)
  assert.deepEqual(sample(m,1),neutral)
  assert.deepEqual(sample(m,1.34),neutral)
  const first=sample(m,1.021),top=sample(m,1.035),later=sample(m,1.067)
  assert.ok(first.push>0&&first.lift>0&&first.follow===0)
  assert.ok(top.lift>later.lift&&later.follow>top.follow&&later.shoulder>top.shoulder)
  assert.ok(sample(m,1+.19*top.period).lift<0)
  peak[rifle]=top.lift+top.shoulder
  m.duck=1
  assert.ok(sample(m,1.035).lift<top.lift)
 }
 assert.ok(peak.pm>peak.stk47&&peak.stk47>peak.val)
})
test('Additional shots preserve the previous displacement. Actor recycling clears the impulse',()=>{
 for(const rifle of issued){
  const m={serial:2,rifle,duck:0},delay=guns[rifle].delay
  const neutral=sample(m,0)
  for(let n=0;n<3;n++){
   const t=n*delay,prev=sample(m,t)
   noteNpcShot(m,t)
   assert.deepEqual(sample(m,t),prev)
  }
  assert.deepEqual(sample(m,2*delay+.36),neutral)
  assert.ok(sample(m,2*delay+.034).lift>0)
  m.serial++
  assert.deepEqual(sample(m,2*delay+.034),neutral)
  noteNpcShot(m,2*delay+.034)
  assert.deepEqual(sample(m,2*delay+.034),neutral)
 }
})
test('The player, authored interactions and mounted gunners retain their own poses',()=>{
 for(const key of ['playerBody','mounted','tapeHand','rest','transit','death','searchProgress','reloadProgress']){
  assert.equal(sample({rifle:'stk47',[key]:.4},0),null)
 }
 assert.equal(npcAim({},{},1,0,'pm'),null)
})
test('Both gloves meet full length sleeves across the raise, burst, recovery and distant pose',()=>{
 for(const rifle of issued)for(const gender of [0,1]){
  const team=gender?7:3
  const a=fitting(team,rifle),{root,m,model}=a
  a.wear(kitFor(team,1,1,1),gender)
  Object.assign(m,{root,seek:true,x:0,z:0,travelX:0,travelZ:1,facing:0,pitch:0,hit:0,recoil:0})
  const joint=n=>root.getObjectByName(n),gun=joint('weapon')
  const pos=(o,p=[0,0,0])=>new Vector3(...p).applyMatrix4(o.matrixWorld)
  try{
   for(const [walk,duck] of [[0,0],[0,1],[1,0],[1,1]]){
    Object.assign(m,{walk,duck,aimShots:undefined})
    let next=0
    for(let i=-16;i<=40;i++){
     const t=i/60
     m.ready=Math.min(1,(i+16)/14)
     m.stride=7*t;m.poseNear=i%5!==1
     if(next<3&&t>=next*guns[rifle].delay)noteNpcShot(m,next++*guns[rifle].delay)
     m.recoil=Math.max(0,1-7.4*(t-(m.aimShots?.last??-2)))
     model.pose(m,t);root.updateMatrixWorld(true)
     const dir=new Vector3(0,0,1).transformDirection(gun.matrixWorld)
     if(i===0||i===40)assert.ok(dir.z>.995)
     if(i===2)assert.ok(dir.y>.024,rifle+' '+dir.y)
     for(const side of [-1,1]){
      const upper=joint('arm'+side),lower=joint('fore'+side),hand=joint('hand'+side)
      assert.ok(pos(upper,[0,-.326,0]).distanceTo(pos(lower))<1e-6)
      assert.ok(pos(lower,[0,-.286,0]).distanceTo(pos(hand,hand.userData.wrist))<1e-6)
     }
    }
   }
  }finally{a.dispose()}
 }
})

test('Rifle buttplates settle together below the shoulder cap with a level bore',()=>{
 for(const team of [3,4,7])for(const gender of [0,1]){
  const heights=[]
  for(const rifle of ['stk47','val']){
   const a=fitting(team,rifle),{root,m,model}=a
   a.wear(kitFor(team,1,1,1),gender)
   Object.assign(m,{root,seek:true,x:0,z:0,walk:0,stride:0,ready:1,phase:.68,facing:0,pitch:0,hit:0,recoil:0,poseNear:true})
   try{
    const shoulder=root.getObjectByName('arm-1'),gun=root.getObjectByName('weapon')
    const body=gun.children.find(o=>o.isMesh&&!o.name)
    const p=body.geometry.attributes.position
    let back=Infinity
    for(let i=0;i<p.count;i++)back=Math.min(back,p.getZ(i))
    for(const duck of [0,1]){
     m.duck=duck
     model.pose(m,1)
     root.updateMatrixWorld(true)
     const v=new Vector3()
     let low=Infinity,high=-Infinity
     for(let i=0;i<p.count;i++)if(p.getZ(i)<back+.017){
      const y=v.fromBufferAttribute(p,i).applyMatrix4(body.matrixWorld).y
      low=Math.min(low,y);high=Math.max(high,y)
     }
     const above=(low+high)/2-shoulder.getWorldPosition(v).y
     assert.ok(above>.025&&above<.061,rifle+' '+above)
     if(rifle==='stk47')heights[duck]=above
     else assert.ok(Math.abs(above-heights[duck])<.005)
     assert.ok(v.set(0,0,1).transformDirection(gun.matrixWorld).z>.9999)
    }
   }finally{a.dispose()}
  }
 }
})
