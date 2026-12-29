// Bind once per actor. Call apply() after the mixer and before updating
// skin matrices. Each rig owns its scratch state and fixed diagnostic slots.
import * as T from './lib/three.module.min.js'
import {ArmConstraintSolver} from './arm-constraints.js'
import {FingerPoseSanitizer} from './finger-pose.js'

export const ANGLE=1,STRETCH=2,PALM=4
const vec=(...a)=>new T.Vector3(...a),quat=()=>new T.Quaternion()
const clamp=T.MathUtils.clamp
const normal=s=>s.toLowerCase().replace(/mixamorig|^def[._-]|[^a-z0-9]/g,'')
const valid=q=>Number.isFinite(q.lengthSq())&&q.lengthSq()>1e-12
const strain=.015
const long=(d,l)=>Math.abs(d-l)>strain*l
const delta=(q,base)=>q.copy(base).invert()
const changed=(a,b)=>Math.abs(a.dot(b))<.9999999

// Read inverse binds without calling skeleton.pose() on a live hierarchy.
// This handles non-identity parent frames and GLBs that open mid-action.
export function bindRest(root){
 const bind=new Map(),rest=new Map()
 root.updateWorldMatrix(true,true)
 root.traverse(o=>{
  const s=o.skeleton
  if(!o.isSkinnedMesh||!s)return
  s.bones.forEach((bone,i)=>{
   const m=s.boneInverses[i]
   if(bone&&m&&!bind.has(bone)&&m.determinant()!==0)bind.set(bone,m.clone().invert())
  })
 })
 root.traverse(o=>{
  if(!o.isBone&&!bind.has(o))return
  const world=bind.get(o)||o.matrixWorld
  const parent=bind.get(o.parent)
  const matrix=parent?parent.clone().invert().multiply(world):bind.has(o)?world:o.matrix
  const p=vec(),q=quat(),s=vec()
  matrix.decompose(p,q,s)
  if(!valid(q)||!Number.isFinite(p.lengthSq()+s.lengthSq()))return
  const basis=quat().setFromRotationMatrix(new T.Matrix4().extractRotation(world)).normalize()
  rest.set(o,{p,q:q.normalize(),s,world:basis})
 })
 return rest
}
function named(nodes,side,words){
 const prefix=side>0?'left':'right',l=prefix[0]
 for(const word of words){
  for(const id of [prefix+word,l+word,word+l,word+prefix]){
   const node=nodes.get(id)
   if(node)return node
  }
 }
}
// A frame that maps +Y to a link's longitudinal axis and +X to flexion.
// Project away any non-orthogonal component of the reference X direction.
function frame(y,x=vec(1,0,0)){
 y=y.clone().normalize()
 if(y.lengthSq()<.5)y.set(0,1,0)
 if(Math.abs(y.dot(x))>.999)x=Math.abs(y.z)<.9?vec(0,0,1):vec(1,0,0)
 const z=vec().crossVectors(x,y).normalize()
 return quat().setFromRotationMatrix(new T.Matrix4().makeBasis(vec().crossVectors(y,z),y,z)).normalize()
}
function twist(q,axis){
 const a=q.x*axis.x+q.y*axis.y+q.z*axis.z
 return 2*Math.atan2(q.w<0?-a:a,Math.abs(q.w))
}
function link(entry,enforce){
 const {node,bind}=entry
 if(long(node.position.length(),bind.p.length())||
   node.scale.distanceToSquared(bind.s)>strain*strain*bind.s.lengthSq())entry.flags|=STRETCH
 if(enforce){node.position.copy(bind.p);node.scale.copy(bind.s)}
}
function armChain(upper,lower,wrist,side,socket,cuff,sanitizer){
 const a=upper.node,b=lower.node,h=wrist.node
 const U=lower.bind.p,F=wrist.bind.p
 const solver=new ArmConstraintSolver({upper:U.length(),fore:F.length(),side,anatomical:false})
 const origin=vec(),elbow=vec(),goal=vec(),reach=vec(),cross=vec()
 const axis=F.clone().normalize(),linkAxis=U.clone().normalize()
 const wristAxis=axis.clone().applyQuaternion(wrist.bind.q.clone().invert())
 const basis=frame(wristAxis),inv=basis.clone().invert()
 const y=vec(0,1,0),swingAxis=vec(),angles=new T.Euler(0,0,0,'YXZ')
 const q=quat(),relative=quat(),request=quat(),offset=quat(),orient=quat(),neutral=quat()
 // Bind flexion establishes the hinge normal. A perfectly straight arm
 // uses the avatar's forward axis to determine its flexion half-plane.
 const initial=axis.clone().applyQuaternion(lower.bind.q)
 const hinge=vec().crossVectors(linkAxis,initial)
 if(hinge.lengthSq()<1e-8)
  hinge.crossVectors(linkAxis,vec(0,0,1).applyQuaternion(upper.bind.world.clone().invert()))
 if(hinge.lengthSq()<1e-8)hinge.crossVectors(linkAxis,vec(0,1,0))
 hinge.normalize()
 const straight=quat().setFromUnitVectors(initial,linkAxis).multiply(lower.bind.q)
 const fromCanonical=frame(linkAxis.clone().negate(),hinge.clone().negate()).invert()
 const restDirection=linkAxis.clone().applyQuaternion(upper.bind.q)
 function limitTarget(p){
  a.updateWorldMatrix(true,false)
  reach.copy(p)
  if(a.parent)a.parent.worldToLocal(reach)
  if(!solver.limitWrist(a.position,reach))return false
  p.copy(reach)
  if(a.parent)a.parent.localToWorld(p)
  return true
 }
 function apply(enforce,effector){
  link(lower,enforce);link(wrist,enforce)
  if(a.scale.distanceToSquared(upper.bind.s)>strain*strain*upper.bind.s.lengthSq())upper.flags|=STRETCH
  if(enforce)a.scale.copy(upper.bind.s)
  const postIK=effector===h||effector===cuff?.node&&!!effector
  const foreTwist=twist(delta(q,straight).multiply(b.quaternion),axis)
  const handTwist=twist(delta(q,wrist.bind.q).multiply(h.quaternion),wristAxis)
  const total=foreTwist+handTwist
  const roll=clamp(total,solver.minRoll,solver.maxRoll)
  // Swing is a single signed hinge. A backwards bend must not turn
  // into a 180-degree shoulder flip or a lateral rotation at the elbow.
  const fore=goal.copy(axis).applyQuaternion(b.quaternion)
  const dot=linkAxis.dot(fore)
  const angle=Math.atan2(cross.crossVectors(linkAxis,fore).dot(hinge),dot)
  let bend=clamp(angle,solver.minBend,solver.maxBend)
  if(Math.abs(fore.dot(hinge))>1e-4||Math.abs(bend-angle)>1e-5)lower.flags|=ANGLE
  if(dot>Math.cos(solver.minBend)+1e-5)wrist.flags|=STRETCH
  if(postIK&&enforce){
   // Retain the solved endpoint and elbow plane, using the shoulder for
   // azimuth. The lower joint can now rotate only about its hinge and shaft.
   elbow.copy(U).applyQuaternion(a.quaternion)
   goal.copy(F).applyQuaternion(b.quaternion).applyQuaternion(a.quaternion).add(elbow)
   solver.solve(origin,goal,elbow)
   a.quaternion.copy(solver.upperQuaternion).multiply(fromCanonical)
   bend=solver.bendAngle
  }
  if(!socket){
   elbow.copy(linkAxis).applyQuaternion(a.quaternion)
   const swing=restDirection.angleTo(elbow)
   if(swing>solver.maxSwing+1e-6){
    upper.flags|=ANGLE
    if(enforce){
     q.setFromUnitVectors(elbow,restDirection)
     offset.identity().slerp(q,1-solver.maxSwing/swing)
     a.quaternion.premultiply(offset)
    }
   }
  }
  // On carrier exports the palm is a rigid tool socket and the cuff is
  // the actual wrist. Preserve the authored receiver-local hand orientation.
  if(socket){
   if(Math.abs(foreTwist)>solver.maxRoll*.65+1e-5)lower.flags|=ANGLE
   if(cuff){
    link(cuff,enforce)
    solver.limitRotation(cuff.node.quaternion,neutral,request,axis)
    if(changed(request,cuff.node.quaternion))cuff.flags|=ANGLE
    if(enforce)cuff.node.quaternion.copy(request)
   }
   if(enforce){
    orient.copy(b.quaternion)
    b.quaternion.setFromAxisAngle(hinge,bend).multiply(straight)
     .multiply(q.setFromAxisAngle(axis,clamp(foreTwist,solver.minRoll*.65,solver.maxRoll*.65)))
    offset.copy(b.quaternion).invert().multiply(orient)
    h.quaternion.premultiply(offset)
   }
   return
  }
  if(Math.abs(total-roll)>1e-5)lower.flags|=ANGLE
  const transfer=.65*roll-foreTwist
  offset.setFromAxisAngle(axis,transfer)
  request.copy(offset).invert().multiply(h.quaternion)
  relative.copy(inv).multiply(delta(q,wrist.bind.q).multiply(request)).multiply(basis)
  // Keep swing and roll separate. Clamping an Euler decomposition of
  // the entire wrist would feed extra twist back into the next sample.
  relative.multiply(offset.setFromAxisAngle(y,-twist(relative,y))).normalize()
  const half=Math.hypot(relative.x,relative.z)
  const angleSwing=Math.min(solver.maxWrist,2*Math.atan2(half,Math.abs(relative.w)))
  const scale=half>1e-10?(relative.w<0?-1:1)*angleSwing/half:0
  angles.set(relative.x*scale,roll*.35,relative.z*scale,'YXZ')
  sanitizer.clampWrist(q.setFromEuler(angles))
  angles.setFromQuaternion(q,'YXZ')
  swingAxis.set(angles.x,0,angles.z)
  const magnitude=swingAxis.length()
  relative.setFromAxisAngle(swingAxis.normalize(),magnitude).multiply(offset.setFromAxisAngle(y,roll*.35))
  q.copy(wrist.bind.q).multiply(basis).multiply(relative).multiply(inv).normalize()
  solver.limitRotation(q,wrist.bind.q,relative,wristAxis)
  if(changed(request,relative))wrist.flags|=ANGLE
  if(enforce){
   b.quaternion.setFromAxisAngle(hinge,bend).multiply(straight).multiply(q.setFromAxisAngle(axis,.65*roll)).normalize()
   h.quaternion.copy(relative)
  }
 }
 return {apply,limitTarget,end:h,cuff:cuff?.node}
}
function fingers(wrist,nodes,side,entry,sanitizer,socket){
 const chains=[],digitNames=['index','middle','ring','pinky','thumb']
 for(const digit of digitNames){
  const names=digit==='pinky'?['pinky','little']:[digit]
  const chain=[]
  for(let i=1;i<=4;i++){
   const labels=names.flatMap(d=>['hand'+d+i,d+i,'f'+d+'0'+i,d+'0'+i])
   const bone=named(nodes,side,labels)
   if(!bone||bone.parent!==(chain.at(-1)?.node||wrist.node))break
   chain.push(entry(bone))
  }
  if(chain.length)chains.push({digit,chain})
 }
 if(!chains.length)return
 const first=d=>chains.find(row=>row.digit===d)?.chain[0].bind.p
 const index=first('index'),little=first('pinky'),middle=first('middle')
 const width=index&&little?index.distanceTo(little):0
 const y=middle?.clone()||(width?index.clone().lerp(little,.5):vec(0,1,0))
 const length=y.length(),radial=width?index.clone().sub(little).normalize().multiplyScalar(-side):vec(1,0,0)
 const palmFrame=frame(y,radial),toPalm=palmFrame.clone().invert()
 const sizes=vec(.58*width,.435*length,.23*width)
 const center=width?index.clone().lerp(little,.5).multiplyScalar(.53):vec()
 const q=quat(),p=vec(),v=vec(),previous=vec(),end=vec(),d=vec()
 for(const {chain,digit} of chains){
  const rowCount=Math.min(3,chain.length)
  for(let i=0;i<rowCount;i++){
   const row=chain[i]
   const axis=chain[i+1]?.bind.p||chain[i].bind.p
   const ref=width&&digit!=='thumb'?radial.clone().applyQuaternion(wrist.bind.world)
    .applyQuaternion(row.bind.world.clone().invert()):vec(1,0,0)
   // The modular operative binds while cupping the rifle. Its GLB
   // supplies the open anatomical reference separately from inverse binds.
   row.neutral=socket?(i===0&&row.node.userData.fingerRest?
    quat().fromArray(row.node.userData.fingerRest).normalize():quat()):row.bind.q
   // Prefer the bone's own hinge over a slightly skewed knuckle row.
   if(Math.abs(ref.x)>.9)ref.set(Math.sign(ref.x),0,0)
   row.basis=socket?quat():frame(axis,ref)
   row.corrected=quat()
  }
 }
 // Sphere test after mapping the palm ellipsoid into unit coordinates.
 // Test the segment, not just the tip. The metacarpal is part of the palm.
 function inside(chain){
  p.setScalar(0);q.identity()
  for(let i=0;i<=3;i++){
   const r=chain[i]
   if(!r&&i!==3)break
   if(r)v.copy(r.node.position)
   else v.copy(chain[2].bind.p).multiplyScalar(.78)
   p.add(v.applyQuaternion(q))
   end.copy(p).sub(center).applyQuaternion(toPalm).divide(sizes)
   if(i>=2){
    d.subVectors(end,previous)
    const t=clamp(-previous.dot(d)/Math.max(1e-14,d.lengthSq()),0,1)
    if(previous.addScaledVector(d,t).lengthSq()<1)return i-1
   }
   previous.copy(end)
   if(r)q.multiply(r.node.quaternion)
  }
  return -1
 }
 function apply(enforce){
  for(let n=0;n<chains.length;n++){
   const {chain,digit}=chains[n]
   const count=Math.min(chain.length,3)
   for(let j=0;j<count;j++){
    const r=chain[j]
    link(r,enforce)
    r.corrected.copy(r.node.quaternion)
    sanitizer.clampLocal(r.corrected,r.neutral,r.basis,digit,j,side)
    if(changed(r.corrected,r.node.quaternion))r.flags|=ANGLE
   }
   if(width>1e-5&&length>1e-5&&count>=2){
    const hit=inside(chain)
    if(hit>=0)chain[hit].flags|=PALM
   }
   if(!enforce)continue
   for(let j=0;j<count;j++)chain[j].node.quaternion.copy(chain[j].corrected)
   if(width>1e-5&&length>1e-5&&count>=2){
    // Back off only the intruding digit, retaining the other four contacts.
    for(let attempt=0;attempt<6;attempt++){
     const hit=inside(chain)
     if(hit<0)break
     chain[hit].flags|=PALM
     for(let j=0;j<count;j++){
      const r=chain[j]
      r.node.quaternion.slerp(r.neutral,attempt===5?1:.18)
     }
    }
   }
  }
 }
 return {apply}
}

function carrier(upper,lower,wrist,cuff,side){
 const solver=new ArmConstraintSolver({upper:.326,fore:.286,side,anatomical:false})
 const p=vec(),anchor=vec().fromArray(wrist.node.userData.wrist)
 const down=vec(0,-1,0),axis=vec(-1,0,0),dir=vec(),relative=quat(),neutral=quat(),bounded=quat()
 // The patrol's lower sleeve is a sibling of the upper. The hand is a
 // child of the weapon, so its contact lives at an offset, not the origin.
 function apply(enforce){
  const a=upper.node,b=lower.node
  p.copy(anchor).applyMatrix4(wrist.node.matrixWorld)
  a.parent.worldToLocal(p)
  if(long(a.position.distanceTo(b.position),solver.upper))lower.flags|=STRETCH
  if(long(p.distanceTo(b.position),solver.fore))wrist.flags|=STRETCH
  const d=a.position.distanceTo(p)
  if(d>solver.maxReach+1e-5||d<solver.minReach-1e-5)lower.flags|=ANGLE
  relative.copy(a.quaternion).invert().multiply(b.quaternion)
  dir.copy(down).applyQuaternion(relative)
  const bend=Math.atan2(dir.z,-dir.y),roll=twist(relative,down)
  if(Math.abs(dir.x)>.001||bend<solver.minBend-1e-4||bend>solver.maxBend+1e-4||Math.abs(roll)>solver.maxRoll*.65+1e-4)
   lower.flags|=ANGLE
  if(cuff){
   solver.limitRotation(cuff.node.quaternion,neutral,bounded,down)
   if(changed(cuff.node.quaternion,bounded))cuff.flags|=ANGLE
   if(long(cuff.node.position.length(),solver.fore))cuff.flags|=STRETCH
   if(enforce){
    cuff.node.quaternion.copy(bounded)
    cuff.node.position.copy(down).multiplyScalar(solver.fore)
   }
  }
  if(enforce){
   b.position.copy(down).multiplyScalar(solver.upper).applyQuaternion(a.quaternion).add(a.position)
   b.quaternion.copy(a.quaternion).multiply(relative.setFromAxisAngle(axis,clamp(bend,solver.minBend,solver.maxBend)))
    .multiply(relative.setFromAxisAngle(down,clamp(roll,solver.minRoll*.65,solver.maxRoll*.65)))
  }
 }
 return {apply}
}
export function bindArmRig(root){
 const rest=bindRest(root),nodes=new Map(),entries=new Map(),report=[],passes=[]
 const sanitizer=new FingerPoseSanitizer()
 for(const node of rest.keys())nodes.set(normal(node.name),node)
 function entry(node){
  if(entries.has(node))return entries.get(node)
  const row={node,flags:0,bind:rest.get(node)}
  entries.set(node,row);report.push(row)
  return row
 }
 const socket=nodes.has('receiver')&&nodes.has('magazine')
 let procedural=false
 for(const side of [-1,1]){
  const a=named(nodes,side,['arm','upperarm','uparm','humerus'])
  const b=named(nodes,side,['forearm','lowerarm','elbow'])
  const h=named(nodes,side,['hand','wrist'])
  const cuff=named(nodes,side,['cuffpivot'])
  if(a&&b&&h&&b.parent===a&&h.parent===b&&rest.get(b).p.length()>1e-6&&rest.get(h).p.length()>1e-6)
   passes.push(armChain(entry(a),entry(b),entry(h),side,socket&&!!cuff,cuff&&entry(cuff),sanitizer))
  if(h){
   const fingersPass=fingers(entry(h),nodes,side,entry,sanitizer,socket)
   if(fingersPass)passes.push(fingersPass)
  }
  const arm=root.getObjectByName('arm'+side),fore=root.getObjectByName('fore'+side),hand=root.getObjectByName('hand'+side)
  if(arm&&fore&&arm.parent===fore.parent&&hand?.userData.wrist){
   const pivot=root.getObjectByName('cuffPivot'+side)
   passes.push(carrier(entry(arm),entry(fore),entry(hand),pivot&&entry(pivot),side));procedural=true
  }
 }
 function apply(enforce=true,keep=false,effector=null){
  if(procedural)root.updateWorldMatrix(true,true)
  for(let i=0;i<report.length;i++){
   const row=report[i]
   if(!keep)row.flags=0
   if(!row.bind)continue
   const o=row.node
   if(!valid(o.quaternion)){row.flags|=ANGLE;o.quaternion.copy(row.bind.q)}
   else o.quaternion.normalize()
   if(!Number.isFinite(o.position.lengthSq()+o.scale.lengthSq())){
    row.flags|=STRETCH;o.position.copy(row.bind.p);o.scale.copy(row.bind.s)
   }
  }
  for(let i=0;i<passes.length;i++)passes[i].apply(enforce,effector)
  return report
 }
 function limitTarget(end,p){
  for(let i=0;i<passes.length;i++)if(passes[i].end===end||passes[i].cuff===end)return passes[i].limitTarget(p)
  return false
 }
 return {apply,limitTarget,report,rest}
}

