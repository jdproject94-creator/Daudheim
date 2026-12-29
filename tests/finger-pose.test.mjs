import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Euler,Quaternion,Vector3} from '../dist/lib/three.module.min.js'
import {FingerPoseSanitizer,digits,RIFLE_GRIP,PISTOL_GRIP,RELAXED,fingerRadius} from '../dist/finger-pose.js'
import {poseGlove,gloveRig,releaseGlove} from '../dist/gloves.js'
import {patrolModel} from '../dist/patrol.js'
import {poseState} from '../dist/patrol-motion.js'
import {ArmConstraintSolver} from '../dist/arm-constraints.js'

const rad=Math.PI/180,near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const rot=(x,y=0,z=0,order='ZYX')=>new Quaternion().setFromEuler(new Euler(x*rad,y*rad,z*rad,order))
const presets=[RIFLE_GRIP,PISTOL_GRIP,RELAXED]

test('Both hands reject backward, overdriven and off-axis digit transforms',()=>{
 const clean=new FingerPoseSanitizer()
 for(const side of [-1,1])for(const name of digits)for(let j=0;j<3;j++){
  const thumb=name==='thumb',saddle=thumb&&!j
  const limit=saddle?55:(!j||thumb&&j===1)?90:105
  for(const flex of [-119,-12,0,13,85,143]){
   const q=rot(flex,0,side*32)
   clean.clamp(q,name,j,side)
   const a=new Euler().setFromQuaternion(q,'ZYX')
   near(a.x/rad,Math.max(0,Math.min(limit,flex)))
   near(a.y,0)
   near(a.z/rad,side*(saddle?20:j?0:12))
   assert.equal(clean.clamp(q,name,j,side),false)
  }
  if(saddle){
   for(const oppose of [-53,38,79]){
    const q=rot(33,side*oppose,7)
    clean.clamp(q,0,j,side)
    near(new Euler().setFromQuaternion(q,'ZYX').y/rad,side*Math.max(0,Math.min(65,oppose)))
   }
  }else if(j){
   const q=rot(77,44,11)
   clean.clamp(q,name,j,side)
   near(q.y,0);near(q.z,0)
  }
 }
})

test('Retargeted flex is local to the neutral axis and bad input falls back to bind',()=>{
 const clean=new FingerPoseSanitizer(),rest=rot(34,20,-136),axis=rot(109,36,-27)
 const transform=a=>rest.clone().multiply(axis).multiply(rot(a)).multiply(axis.clone().invert())
 for(const v of [-27,39,158]){
  const q=transform(v)
  clean.clampLocal(q,rest,axis,'ring',2,-1)
  near(q.angleTo(transform(Math.max(0,Math.min(105,v)))),0)
 }
 for(const q of [new Quaternion(0,0,0,0),new Quaternion(NaN,0,0,0)]){
  assert.equal(clean.clampLocal(q,rest,axis,'thumb',1),true)
  near(q.angleTo(rest),0)
 }
 const q=rot(80,-62,77,'YXZ')
 clean.clampWrist(q);near(q.angleTo(rot(55,-35,45,'YXZ')),0)
})

test('All cached poses and release blends stay within the limits of the 30 joints',()=>{
 const clean=new FingerPoseSanitizer(),q=new Quaternion()
 for(const side of [-1,1])for(const preset of presets)for(let i=0;i<5;i++)for(let j=0;j<3;j++){
  for(let tick=0;tick<=100;tick++){
   assert.equal(clean.sample(q,preset,i,j,side,tick/100),q)
   near(q.length(),1)
   assert.equal(clean.clamp(q,digits[i],j,side),false)
  }
 }
})

test('Crossing the distance cutoff restores shared buffers without animating the crowd',()=>{
 const a=patrolModel(3),b=patrolModel(3),ha=a.root.getObjectByName('hand1'),hb=b.root.getObjectByName('hand1')
 const ga=gloveRig(ha),gb=gloveRig(hb)
 const m={x:0,z:0,walk:0,death:0,duck:0,recoil:0,pitch:0,hit:0,stride:0,ready:1,phase:0,cool:.85,hp:100,reloadWindow:1}
 const update=x=>{poseState(m,{x,z:0},()=>0);a.pose(m,.1)}
 assert.equal(ga.geometry,gb.geometry)
 update(fingerRadius-.001)
 assert.ok(m.poseNear);assert.notEqual(ga.object.geometry,gb.geometry)
 const dynamic=ga.object.geometry
 update(fingerRadius)
 assert.equal(m.poseNear,false);assert.equal(ga.object.geometry,gb.geometry)
 const version=dynamic.attributes.position.version
 for(let x=23;x<=164;x++){m.cool=x/180;update(x)}
 assert.equal(dynamic.attributes.position.version,version)
 for(const key of presets){
  poseGlove(ha,0,key);poseGlove(hb,0,key)
  const held=ga.object.geometry
  assert.equal(held,gb.object.geometry)
  const snapshot=held.attributes.position.array.slice()
  poseGlove(ha,.6,RIFLE_GRIP)
  assert.equal(ga.object.geometry,dynamic)
  assert.deepEqual(gb.object.geometry.attributes.position.array,snapshot)
 }
 releaseGlove(ha);releaseGlove(hb)
 assert.equal(ga.object.geometry,ga.geometry);assert.equal(gb.object.geometry,gb.geometry)
 a.dispose();b.dispose()
})

test('Half-turn wrist requests preserve forearm cross sections and cannot collapse the cuff',()=>{
 const v=(...p)=>new Vector3(...p),q=new Quaternion(),down=v(0,-1,0)
 const solver=new ArmConstraintSolver().solve(v(),v(.24,-.14,.43),v(.7,-1,-.4))
 for(const angle of [Math.PI,-Math.PI]){
  solver.splitRoll(angle)
  const fore=solver.foreQuaternion
  near(Math.abs(solver.foreRoll),58.5*rad);near(Math.abs(solver.wristRoll),31.5*rad)
  const wrist=fore.clone().multiply(q.setFromAxisAngle(down,solver.wristRoll))
  for(let i=0;i<32;i++){
   const p=v(.05,0,0).applyAxisAngle(down,i*Math.PI/16)
   const a=p.clone().applyQuaternion(fore),b=p.clone().applyQuaternion(wrist)
   near(a.length(),.05);near(b.length(),.05)
   // Check actual linear skin blending at every cuff weight, including
   // the worst case halfway between the two rotated frames.
   for(let j=0;j<=65;j++)assert.ok(a.clone().lerp(b,j/100).length()>.048)
  }
 }
})

test('The support index wraps beside the middle finger while the firing index stays straight',()=>{
 for(const team of [0,1,2,3,4,5,6,7]){
  const actor=patrolModel(team)
  const tip=(side,digit)=>{
   const rig=gloveRig(actor.root.getObjectByName('hand'+side)),k=3*digit+2
   return new Vector3(0,0,rig.joints[k].len).applyMatrix4(rig.frames[k])
  }
  const index=tip(1,1),middle=tip(1,2)
  assert.ok(Math.abs(index.x-middle.x)<.005 && Math.abs(index.y-middle.y)<.005)
  assert.ok(index.y>-.012 && index.z>middle.z+.017)
  assert.ok(tip(-1,1).z>.35)
  actor.dispose()
 }
})
