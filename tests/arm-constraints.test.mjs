import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Quaternion,Vector3} from '../dist/lib/three.module.min.js'
import {ArmConstraintSolver} from '../dist/arm-constraints.js'
import {fitGripPair,hinge as solveHinge,limitWrist,solveArm} from '../dist/limb-ik.js'
import {barkeep} from '../dist/barkeep.js'
import {serveBottle,welcomeView} from '../dist/homecoming.js'

const V=(...a)=>new Vector3(...a)
const Q=()=>new Quaternion()
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const rad=Math.PI/180,down=V(0,-1,0),hinge=V(-1,0,0)

test('A fixed hinge meets reachable sockets and saturates flexion and elevation without changing either link',()=>{
 const shoulder=V(.22,.51,.02),axis=V(0,-1,1).normalize()
 for(const side of [-1,1]){
  const arm=new ArmConstraintSolver({side})
  const pole=V(.62*side,-1,-.14)
  near(arm.maxReach,.98*(.326+.286))
  near(arm.maxBend,140*rad)
  for(const length of [0,.012,.33,.478,.599,1.4]){
   const goal=V(0,0,length).add(shoulder),requested=goal.clone()
   arm.solve(shoulder,goal,pole)
   assert.deepEqual(goal,requested)
   if(length===0)near(arm.bendAngle,140*rad)
   if(length>arm.maxReach)near(arm.bendAngle,arm.minBend)
   if(length>arm.minReach&&length<arm.maxReach)near(arm.wrist.distanceTo(goal),0)
   near(arm.elbow.distanceTo(shoulder),arm.upper)
   near(arm.elbow.distanceTo(arm.wrist),arm.fore)
   assert.ok(side*(arm.elbow.x-shoulder.x)>0)
   const local=arm.upperQuaternion.clone().invert().multiply(arm.foreQuaternion)
   near(local.angleTo(Q().setFromAxisAngle(hinge,arm.bendAngle)),0,1e-6)
  }
  // Sweep through the collinear guide and through the antipode of the cone.
  const previous=V()
  for(const n of [V(1,0,0),V(0,1,0)]){
   for(let i=0;i<=720;i++){
    const goal=V(0,0,.36).applyAxisAngle(n,i*.5*rad).add(shoulder)
    arm.solve(shoulder,goal,pole)
    near(arm.elbow.distanceTo(shoulder),arm.upper)
    near(arm.wrist.distanceTo(arm.elbow),arm.fore)
    assert.ok(arm.upperDirection.angleTo(axis)<=arm.maxSwing+1e-8)
    if(i)assert.ok(arm.elbow.distanceTo(previous)<.03)
    previous.copy(arm.elbow)
   }
  }
  for(let i=-30;i<=30;i++){
   const goal=pole.clone().normalize().multiplyScalar(.38).add(shoulder)
   goal.x+=i*.0001
   arm.solve(shoulder,goal,pole)
   if(i> -30)assert.ok(arm.elbow.distanceTo(previous)<.001)
   previous.copy(arm.elbow)
  }
 }
})

test('The shared point hinge stays on the upper link at coincident and unreachable endpoints',()=>{
 const a=V(0,.3,0)
 for(const b of [a,V(0,.3,2)]){
  const elbow=solveHinge(a,b,V(0,0,1),.32,.28,V())
  near(elbow.distanceTo(a),.32)
 }
})

test('Imported chains retain their own pole, scale and bind frame',()=>{
 const arm=new ArmConstraintSolver({upper:31.5,fore:28.8,anatomical:false})
 const start=V(21,-17,0),goal=V(21,21,-14),pole=V(-1,0,0)
 const elbow=arm.elbow,wrist=arm.wrist
 arm.solve(start,goal,pole)
 near(arm.wrist.distanceTo(goal),0)
 assert.ok(arm.elbow.x<start.x)
 near(arm.elbow.distanceTo(start),31.5)
 near(arm.elbow.distanceTo(goal),28.8)
 arm.solve(start,start,V())
 assert.equal(arm.elbow,elbow)
 assert.equal(arm.wrist,wrist)
 near(start.distanceTo(wrist),arm.minReach)
 near(arm.bendAngle,140*rad)
})

test('Roll is split between forearm and wrist without accumulating twist or translating the grip',()=>{
 const a=new Group(),b=new Group(),w=V(.1,.29,1.02)
 a.position.set(-.2,.5,0)
 assert.ok(limitWrist(a.position,w))
 const arm=solveArm(a,b,w,V(-.5,-1,-.2))
 const base=b.quaternion.clone()
 for(const angle of [.27,-.62,Math.PI,-Math.PI,Math.PI,0]){
  arm.applyRoll(a,b,angle)
  const total=Math.max(-Math.PI/2,Math.min(angle,Math.PI/2))
  near(arm.foreRoll,.65*total)
  near(arm.wristRoll,.35*total)
  near(b.quaternion.angleTo(base),Math.abs(arm.foreRoll),1e-6)
  near(V(0,-arm.fore,0).applyQuaternion(b.quaternion).add(b.position).distanceTo(w),0)
 }
})

test('Wrist limit works in the neutral frame, including 180-degree swings and in-place output',()=>{
 const arm=new ArmConstraintSolver(),neutral=Q().setFromAxisAngle(V(1,2,3).normalize(),.77)
 const axis=V(0,0,1),x=V(1,0,0)
 const p=arm.limitRotation(Q().set(1,0,0,0),Q(),Q())
 const n=arm.limitRotation(Q().set(-1,0,0,0),Q(),Q())
 near(p.angleTo(n),0,1e-6)
 for(const swing of [0,17,59,180])for(const twist of [-90,0,12,90]){
  const desired=neutral.clone().multiply(Q().setFromAxisAngle(x,swing*rad)).multiply(Q().setFromAxisAngle(axis,twist*rad))
  const out=arm.limitRotation(desired,neutral,desired,axis)
  const local=neutral.clone().invert().multiply(out)
  near(out.length(),1)
  near(axis.clone().applyQuaternion(local).angleTo(axis),Math.min(swing*rad,arm.maxWrist),1e-6)
  if(swing!==180)near(2*Math.atan2(local.z,local.w),Math.max(-31.5,Math.min(31.5,twist))*rad)
 }
})

test('Two-grip translation projects simultaneously to inner and outer reach circles',()=>{
 const arm=new ArmConstraintSolver(),a=V(-.2,.5,0),b=V(.2,.5,0),d=V()
 for(const [x,z] of [[0,0],[.01,.01],[.3,.14],[.06,.59],[.4,.6],[.4,1.1],[.58,.03]]){
  const left=V(-x,.5,z),right=V(x,.5,z),span=left.distanceTo(right)
  fitGripPair(a,left,b,right,d)
  left.add(d);right.add(d)
  near(left.distanceTo(right),span)
  for(const r of [a.distanceTo(left),b.distanceTo(right)])assert.ok(r>=arm.minReach-1e-8&&r<=arm.maxReach+1e-8)
  assert.equal(fitGripPair(a,left,b,right,d),false)
  near(d.length(),0)
 }
 const trigger=V(-.2,.5,.17),support=V(.2,.5,.69)
 fitGripPair(a,trigger,b,support,d)
 near(trigger.add(d).distanceTo(a),arm.minReach)
 near(support.add(d).distanceTo(b),arm.maxReach)
 const left=V(-1,.5,.3),right=V(1,.5,.3)
 fitGripPair(a,left,b,right,d)
 near(a.distanceTo(left.add(d)),b.distanceTo(right.add(d)))
})

test('Emil keeps both sleeves seated at the towel and glass through every service and ambient pose',()=>{
 const actor=barkeep(),ale=new Group(),camera=new PerspectiveCamera()
 actor.root.position.set(12.45,.06,17.45)
 const [,mitt,glass]=actor.root.children[0].children
 for(const [clip,duration] of Object.entries({...actor.clips,Serve:13.67})){
  const prior=[V(),V()]
  for(let i=0;i<duration*60;i++){
   const t=i/60
   if(clip==='Serve'){welcomeView(camera,t,72);serveBottle(ale,camera,t)}
   actor.pose(clip,t,ale)
   for(const side of [-1,1]){
    const upper=actor.root.getObjectByName('Emil upper '+side)
    const fore=actor.root.getObjectByName('Emil forearm '+side)
    const prop=side<0?mitt:glass
    const contact=(side<0?V(-.079,.021,-.025):V(.104,-.011,-.036)).applyQuaternion(prop.quaternion).add(prop.position)
    near(V(0,.326,0).applyQuaternion(upper.quaternion).add(upper.position).distanceTo(fore.position),0)
    near(V(0,.286,0).applyQuaternion(fore.quaternion).add(fore.position).distanceTo(contact),0)
    near(upper.scale.y,1);near(fore.scale.y,1)
    const last=prior[side<0?0:1]
    if(i)assert.ok(fore.position.distanceTo(last)<.016)
    last.copy(fore.position)
   }
  }
 }
})
